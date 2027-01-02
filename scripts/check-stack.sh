#!/usr/bin/env bash
# Builds the image, runs the whole stack with a throwaway MySQL, and checks that it behaves as web/README.md says. Needs Docker with Compose, and removes what it made.
#   scripts/check-stack.sh [image]     with an image, checks that one instead of building
# Run one at a time on a machine, because the project, address and network are always the same.
set -euo pipefail
cd "$(dirname "$0")/.."
export MSYS_NO_PATHCONV=1 # Git Bash on Windows would rewrite the container's paths

PROJECT=fk-check BROKEN=fk/web:check-broken COMMIT=$(git rev-parse HEAD) BUILT=
TEMP=$(mktemp -d); if command -v cygpath >/dev/null; then TEMP=$(cygpath -m "$TEMP"); fi
export FK_ENV=dv FK_IMAGE=${1:-fk/web:check} FK_BIND=${FK_BIND:-127.0.0.3} FK_SUBNET=${FK_SUBNET:-172.31.99.0/28} FK_SECRETS=$TEMP
compose() { docker compose -p "$PROJECT" -f deploy/compose.yaml -f deploy/compose.test.yaml "$@"; }
sql() { compose exec -T mysql mysql -uroot --batch --raw "$@"; }
pass() { echo "ok    $1"; }
fail() { echo "FAIL  $1" >&2; exit 1; }
# Without buildx, Docker falls back to a builder that ignores Dockerfile.dockerignore.
for plugin in compose buildx; do docker "$plugin" version >/dev/null 2>&1 || fail "Docker's $plugin plugin is missing on this machine"; done
wait_for() { local what=$1; shift; for _ in $(seq 60); do if "$@" >/dev/null 2>&1; then return; fi; sleep 1; done; fail "$what took over a minute"; }
healthy() { curl -fsS "http://$FK_BIND:8090/api/health"; }
clean() {
  local code=$?
  if [ "$code" != 0 ]; then compose logs --tail 100 || true; fi
  compose down --volumes --timeout 5 >/dev/null 2>&1 || true
  docker image rm "$BROKEN" ${BUILT:+"$BUILT"} >/dev/null 2>&1 || true
  rm -rf "$TEMP"; exit "$code"
}
trap clean EXIT
touch "$TEMP/fk_dv" "$TEMP/fk_dv_owner" # Compose wants them to exist before the first start

if [ $# = 0 ]; then docker build -f deploy/Dockerfile --build-arg COMMIT="$COMMIT" -t "$FK_IMAGE" .; BUILT=$FK_IMAGE; fi

compose up -d mysql
wait_for 'starting MySQL' compose exec -T mysql mysqladmin ping -h 127.0.0.1 --silent
sql < deploy/create-databases.sql | awk -F '\t' -v dir="$TEMP" '$1 ~ /^fk_/ { printf "%s\n", $3 > (dir "/" $1) }'
chmod 644 "$TEMP"/fk_* # readable by the container's user; on the server its group is enough

compose up -d web
wait_for 'the first start' healthy
[ "$(sql -N -e "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'fk_dv'")" -gt 1 ] || fail 'the first start made no tables'
pass 'starts on an empty database'
if [ $# = 0 ]; then healthy | grep "\"commit\":\"$COMMIT\"" > /dev/null || fail "health doesn't report the commit"; pass 'health reports the commit'; fi
curl -fsS "http://$FK_BIND:8090/" | grep game.js > /dev/null || fail "/ isn't the game"
curl -fsS -o /dev/null "http://$FK_BIND:8090/game.js" || fail 'game.js is missing'
pass 'serves the game'

web=$(compose ps -q web)
[ "$(docker inspect -f '{{range $port, $to := .NetworkSettings.Ports}}{{range $to}}{{$port}} {{.HostIp}}:{{.HostPort}};{{end}}{{end}}' "$web")" = "8090/tcp $FK_BIND:8090;" ] || fail 'published somewhere else too'
pass "published only on $FK_BIND"
[ "$(compose exec -T web id -u)" != 0 ] || fail 'web runs as root'
[ "$(compose exec -T web ls /run/secrets)" = database ] || fail 'web has more than its own password'
pass "web isn't root and has only its own password"

sql fk_dv -e "INSERT INTO account (id, created_at, last_seen_at) VALUES (UUID_TO_BIN(UUID()), NOW(3), NOW(3))"
compose up -d --force-recreate web
wait_for 'replacing web' healthy
[ "$(compose ps -q web)" != "$web" ] || fail "web wasn't replaced"
[ "$(sql -N fk_dv -e 'SELECT COUNT(*) FROM account')" = 1 ] || fail 'replacing web lost the data'
compose logs migrate | grep 'Nothing to apply' > /dev/null || fail "migrate didn't run again"
pass 'replacing web keeps the data'

web=$(compose ps -q web) started=$SECONDS
compose stop web
[ $((SECONDS - started)) -lt 15 ] || fail 'web had to be killed'
[ "$(docker inspect -f '{{.State.ExitCode}}' "$web")" = 0 ] || fail 'web stopped with an error'
pass 'web stops cleanly'

number=$(printf '%03d' $(($(ls web/server/migrations/*.sql | wc -l) + 1)))
printf 'FROM %s\nUSER root\nRUN echo "CREATE TABLE oops;" > server/migrations/%s-broken.sql\nUSER 10001:10001\n' "$FK_IMAGE" "$number" | docker build -t "$BROKEN" -
if FK_IMAGE=$BROKEN compose up -d web; then fail 'a failed migration was ignored'; fi
[ -z "$(docker ps -q --filter "ancestor=$BROKEN")" ] || fail 'web started after a failed migration'
compose logs migrate | grep 'broken.sql, statement 1' > /dev/null || fail "the log doesn't name the failed migration"
pass 'a failed migration keeps the new web from starting'
compose up -d web
wait_for 'going back' healthy
pass 'the image before it still starts'
