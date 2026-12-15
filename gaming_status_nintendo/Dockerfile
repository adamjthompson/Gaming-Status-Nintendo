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
FROM node:22-bookworm@sha256:a9d1a8d55c021ed343f07bf360b214da01a663c00e1ea1ab925e64b296611a31 AS nxapi
ARG NXAPI_REF
WORKDIR /opt/nxapi
RUN test -n "$NXAPI_REF" \
    && git init -q . \
    && git remote add origin https://github.com/samuelthomas2774/nxapi.git \
    && git fetch -q --depth 1 origin "$NXAPI_REF" \
    && git checkout -q FETCH_HEAD \
    && npm ci --no-audit --no-fund \
    && npx tsc \
    && npm prune --omit=dev --no-audit --no-fund \
    && rm -rf .git src

# --- the bridge ---------------------------------------------------------------
FROM node:22-bookworm-slim@sha256:bb1bfa8eeb0ecbb463fc52f1b689d147b73f53cc57ab6cf0d22eb27504e27070
ARG NXAPI_AUTH_CLIENT_ID
ENV NODE_ENV=production \
    GSN_NXAPI_AUTH_CLIENT_ID=${NXAPI_AUTH_CLIENT_ID} \
    GSN_DATA_DIR=/data

COPY --from=nxapi /opt/nxapi /opt/nxapi

WORKDIR /opt/bridge
# Installed exactly as locked, with each package checked against its hash.
# Regenerate package-lock.json in this same layout (the bridge next to the
# built /opt/nxapi) whenever package.json or NXAPI_REF changes; npm ci fails
# if they no longer match.
COPY bridge/package.json bridge/package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund
COPY bridge/src ./src
COPY bridge/public ./public

CMD ["node", "src/main.js"]
