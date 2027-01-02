#!/usr/bin/env bash
# Everything a pull request must pass: the tests, with the database ones against a throwaway MySQL, the built game matching its source, and the Compose stack.
# Needs only Linux and Docker. Node and Docker's Compose and buildx plugins come from images, so the machine needs neither. Writes the test results to junit.xml.
set -euo pipefail
cd "$(dirname "$0")/.."
fail() { echo "FAIL  $1" >&2; exit 1; }

# The versions are pinned once, in the files that use them.
NODE=$(sed -n 's/^FROM \(node:[^ ]*\) AS base$/\1/p' deploy/Dockerfile)
MYSQL=$(sed -n 's/^ *image: \(mysql:[^ ]*\)$/\1/p' deploy/compose.test.yaml)

DOCKER=docker:29.10.2-cli@sha256:cc8dfc3346c62e18fef4a763004e6a4a09edbe23c2796b5a531bc416fea27439

rm -f junit.xml
mysql= DOCKER_CONFIG=$(mktemp -d)
export DOCKER_CONFIG # Docker looks for plugins here
trap '[ -z "$mysql" ] || docker rm -f "$mysql" >/dev/null; rm -rf "$DOCKER_CONFIG"' EXIT
plugins=$(docker create "$DOCKER")
docker cp "$plugins:/usr/local/libexec/docker/cli-plugins" "$DOCKER_CONFIG/cli-plugins"
docker rm "$plugins" >/dev/null
docker compose version; docker buildx version

mysql=$(docker run -d --tmpfs /var/lib/mysql -e MYSQL_ALLOW_EMPTY_PASSWORD=yes "$MYSQL" --sql-mode= --default-storage-engine=MyISAM)
# It shares MySQL's network, because the tests sign in from 127.0.0.1.
in_node() { docker run --rm --network "container:$mysql" --user "$(id -u):$(id -g)" -e HOME=/tmp -e TEST_MYSQL_PORT=3306 -v "$PWD:/repo" -w /repo/web "$NODE" "$@"; }

in_node npm ci --no-audit --no-fund
in_node npm run build
git diff --exit-code --stat -- hayward_modern.html || fail "hayward_modern.html doesn't match its source: run npm run build in web/ and commit it"

for attempt in $(seq 60); do
  if docker exec "$mysql" mysqladmin ping -h 127.0.0.1 --silent >/dev/null 2>&1; then break; fi
  [ "$attempt" -lt 60 ] || { docker logs --tail 50 "$mysql"; fail 'MySQL took over a minute to start'; }
  sleep 1
done
in_node node --test --test-reporter=spec --test-reporter-destination=stdout --test-reporter=junit --test-reporter-destination=../junit.xml

# Builds of different branches can share the worker, and only one of these fits on a machine. The script inherits the lock, so it lasts until its cleanup ends.
flock /tmp/fk-check-stack.lock scripts/check-stack.sh
