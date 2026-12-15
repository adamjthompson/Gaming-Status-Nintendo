#!/usr/bin/env bash
# Regenerates gaming_status_nintendo/bridge/package-lock.json in the image's
# own layout: the bridge next to nxapi built from the Dockerfile's NXAPI_REF,
# with the same Node image. Run it after changing bridge/package.json or
# NXAPI_REF, then commit the lockfile; the image's `npm ci` fails if they no
# longer match. Needs Docker (or colima).
set -euo pipefail

here="$(cd "$(dirname "$0")/.." && pwd)"
app="$here/gaming_status_nintendo"
work="$(mktemp -d)"
tag="gsn-lockfile:$$"
cid=""
cleanup() {
  [[ -n "$cid" ]] && docker rm "$cid" > /dev/null 2>&1 || true
  docker rmi "$tag" > /dev/null 2>&1 || true
  rm -rf "$work"
}
trap cleanup EXIT

# The bridge stage's base image, so the lockfile is made by the same npm.
base="$(grep -E '^FROM node:[^ ]+$' "$app/Dockerfile" | tail -n1 | cut -d' ' -f2)"
[[ -n "$base" ]] || { echo "Couldn't find the bridge's base image in the Dockerfile." >&2; exit 1; }

{
  cat "$app/Dockerfile"
  cat <<EOF

FROM $base AS lockfile
COPY --from=nxapi /opt/nxapi /opt/nxapi
WORKDIR /opt/bridge
COPY bridge/package.json ./
RUN npm install --omit=dev --no-audit --no-fund
EOF
} > "$work/Dockerfile"

docker build -f "$work/Dockerfile" --target lockfile -t "$tag" "$app"
cid="$(docker create "$tag")"
docker cp "$cid:/opt/bridge/package-lock.json" "$app/bridge/package-lock.json"
echo "Updated gaming_status_nintendo/bridge/package-lock.json"
