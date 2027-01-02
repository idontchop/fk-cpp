#!/usr/bin/env bash
# Builds fk/web for the current commit, pushes it to the server's own registry, and writes its digest to deploy-web-image.txt. A commit that already has an image keeps it.
set -euo pipefail
cd "$(dirname "$0")/.."

COMMIT=$(git rev-parse --verify HEAD) IMAGE=localhost:5000/fk/web BUILDER=fk-images
url=http://127.0.0.1:5000/v2/fk/web/manifests/$COMMIT
registry() { curl --noproxy '*' -sS -I -H 'Accept: application/vnd.oci.image.index.v1+json, application/vnd.oci.image.manifest.v1+json' "$@" "$url"; }

status=$(registry -o /dev/null -w '%{http_code}')
case "$status" in
  200) echo "Reusing $IMAGE:$COMMIT" ;;
  404)
    docker buildx inspect "$BUILDER" >/dev/null 2>&1 ||
      docker buildx create --name "$BUILDER" --driver docker-container --driver-opt network=host --buildkitd-config deploy/buildkitd.toml
    docker buildx build --builder "$BUILDER" -f deploy/Dockerfile --build-arg COMMIT="$COMMIT" -t "$IMAGE:$COMMIT" --sbom=true --provenance=mode=min --push . ;;
  *) echo "The registry answered $status for $IMAGE:$COMMIT" >&2; exit 1 ;;
esac

digest=$(registry -f | tr -d '\r' | sed -n 's/^docker-content-digest: *//Ip')
[[ $digest =~ ^sha256:[0-9a-f]{64}$ ]] || { echo "The registry gave no digest for $IMAGE:$COMMIT" >&2; exit 1; }
echo "$IMAGE@$digest" | tee deploy-web-image.txt
