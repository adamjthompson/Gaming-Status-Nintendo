# check=skip=SecretsUsedInArgOrEnv
# (NXAPI_AUTH_CLIENT_ID is a public client ID, not a secret.)

# Build settings live here, not in build.yaml, which the Supervisor has
# deprecated. The Supervisor passes its own BUILD_FROM (an Alpine image with
# no Node.js), so the base images are named directly instead.

# nxapi is built from this exact commit. Nintendo changes break nxapi from
# time to time, and fixes often land on nxapi's main branch before a release,
# so bump this (and the app version in config.yaml) when nxapi publishes a fix.
# 47c9d35 = "Coral 3.5.0", 2026-09-09.
ARG NXAPI_REF=47c9d35d9d51d33e62dd6d3733b616e0ad31b02b

# undici, the HTTP client nxapi uses for every request, at a release with
# the security fixes nxapi's own lockfile (undici 6.21.2) doesn't have yet.
# npm update takes the newest release within nxapi's own range (^6.15.0),
# so nxapi's package.json, which the bridge's lockfile records, is
# unchanged. The build stops if that isn't exactly this version: when a newer
# 6.x comes out, check it and bump this. Drop this once nxapi updates it.
ARG UNDICI_VERSION=6.29.2

# The public client ID registered for this app at
# https://nxapi-auth.fancy.org.uk. Required by the public token service.
# Every install shares it. Test with a separate development ID through the
# app's nxapi_auth_client_id option, not by changing this.
ARG NXAPI_AUTH_CLIENT_ID=tJOd0TY15_uS4hcJumgYdw

# --- nxapi, built from a pinned commit -------------------------------------
# The npm release lags behind Nintendo's changes, so nxapi is built from git.
# .git is removed afterwards: nxapi runs `git` at startup when it finds one,
# and the final image has no git.
# Base images are pinned by digest (the tag is for reading): a re-pushed tag
# can't change what's built. Bump the digests to pick up Node and Debian
# security fixes; Dependabot opens a pull request when they change.
FROM node:26-bookworm@sha256:b355f0cc26c413eda7a4e04be3d14a992b5aa37ee2a5d772f626f01f77c47255 AS nxapi
ARG NXAPI_REF
ARG UNDICI_VERSION
WORKDIR /opt/nxapi
RUN test -n "$NXAPI_REF" \
    && git init -q . \
    && git remote add origin https://github.com/samuelthomas2774/nxapi.git \
    && git fetch -q --depth 1 origin "$NXAPI_REF" \
    && git checkout -q FETCH_HEAD \
    && npm ci --no-audit --no-fund \
    && test -n "$UNDICI_VERSION" \
    && npm update --no-audit --no-fund undici \
    && test "$(node -p 'require("undici/package.json").version')" = "$UNDICI_VERSION" \
    && npx tsc \
    && npm prune --omit=dev --no-audit --no-fund \
    && rm -rf .git src

# --- the bridge ---------------------------------------------------------------
FROM node:26-bookworm-slim@sha256:4a5807762790d6e489c993634938788d597859e636be4c5219f4f3690119ba2f
ARG NXAPI_AUTH_CLIENT_ID
ENV NODE_ENV=production \
    GSN_NXAPI_AUTH_CLIENT_ID=${NXAPI_AUTH_CLIENT_ID} \
    GSN_DATA_DIR=/data

COPY --from=nxapi /opt/nxapi /opt/nxapi

WORKDIR /opt/bridge
# Installed exactly as locked, with each package checked against its hash.
# Run scripts/update-lockfile.sh whenever package.json or NXAPI_REF changes
# (it regenerates package-lock.json in this same layout); npm ci fails if
# they no longer match.
COPY bridge/package.json bridge/package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund
COPY bridge/src ./src
COPY bridge/public ./public

CMD ["node", "src/main.js"]
