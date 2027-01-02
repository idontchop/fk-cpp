#!/usr/bin/env bash
# Deploys an image to dev or prod on this machine, then checks it through Apache.
#   FK_IMAGE=localhost:5000/fk/web@sha256:... scripts/deploy-compose.sh dv|prod
set -euo pipefail
cd "$(dirname "$0")/.."
fail() { echo "FAIL  $1" >&2; exit 1; }

# Written here as well as in the settings file, so a slip there can't put one environment in the other's place.
case "${1:-}" in
  dv) expected='dv dv.farmersandkings.com 127.0.0.1' ;;
  prod) expected='prod farmersandkings.com 127.0.0.2' ;;
  *) fail 'Name the environment: dv or prod' ;;
esac
unset FK_SECRETS FK_ENV FK_HOST FK_BIND FK_SUBNET
set -a; . "deploy/.env.$1"; set +a
[ "$FK_ENV $FK_HOST $FK_BIND" = "$expected" ] || fail "deploy/.env.$1 has the wrong name, host or address"
[[ ${FK_IMAGE:-} =~ ^localhost:5000/fk/web@sha256:[0-9a-f]{64}$ ]] || fail 'FK_IMAGE must name the image by digest'

compose() { docker compose -f deploy/compose.yaml "$@"; }
game() { curl --noproxy '*' --resolve "$FK_HOST:443:127.0.0.1" -fsS -m 15 "https://$FK_HOST$1"; } # through Apache, like a player

docker pull -q "$FK_IMAGE"
# Tried as the container's own user, because Docker mounts a file it can't read without complaint.
for login in "fk_$FK_ENV" "fk_${FK_ENV}_owner"; do
  docker run --rm --network none --mount "type=bind,src=/srv/fk/$FK_ENV/secrets/$login,dst=/password,readonly" --entrypoint test "$FK_IMAGE" -s /password -a -r /password ||
    fail "/srv/fk/$FK_ENV/secrets/$login is missing, empty, or not readable by group 10001"
done

trap 'code=$?; [ "$code" = 0 ] || compose logs --tail 100 || true; exit "$code"' EXIT
compose run --rm -T migrate # By itself first, because `up` may take the old web down before a migration fails.
compose up -d

commit=$(docker image inspect -f '{{index .Config.Labels "org.opencontainers.image.revision"}}' "$FK_IMAGE")
for attempt in $(seq 30); do
  health=$(game /api/health 2>&1) && [ "$health" = "{\"commit\":\"$commit\",\"database\":true}" ] && break
  [ "$attempt" -lt 30 ] || fail "https://$FK_HOST/api/health doesn't report $commit with a database: $health"
  sleep 2
done
[[ $(game /) == *game.js* ]] || fail "https://$FK_HOST/ isn't the game"
game /game.js >/dev/null || fail 'game.js is missing'
ports=$(docker inspect -f '{{range $port, $to := .NetworkSettings.Ports}}{{range $to}}{{$port}} {{.HostIp}}:{{.HostPort}};{{end}}{{end}}' "$(compose ps -q web)")
[ "$ports" = "8090/tcp $FK_BIND:8090;" ] || fail "web is published on $ports"
echo "https://$FK_HOST runs $commit"
