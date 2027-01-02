#!/usr/bin/env bash
# Everything a pull request must pass: the tests, with the database ones against a throwaway MySQL, the built game matching its source, and the Compose stack.
# Needs Linux, and Docker with its Compose and buildx plugins. Node runs in the image's own base, so the machine doesn't need it. Writes the test results to junit.xml.
set -euo pipefail
cd "$(dirname "$0")/.."
fail() { echo "FAIL  $1" >&2; exit 1; }
scripts/needs-docker.sh

# The versions are pinned once, in the files that use them.
NODE=$(sed -n 's/^FROM \(node:[^ ]*\) AS base$/\1/p' deploy/Dockerfile)
MYSQL=$(sed -n 's/^ *image: \(mysql:[^ ]*\)$/\1/p' deploy/compose.test.yaml)

rm -f junit.xml
mysql=$(docker run -d --tmpfs /var/lib/mysql -e MYSQL_ALLOW_EMPTY_PASSWORD=yes "$MYSQL" --sql-mode= --default-storage-engine=MyISAM)
trap 'docker rm -f "$mysql" >/dev/null' EXIT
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
