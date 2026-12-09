ARG BUILD_FROM=node:22-bookworm-slim

# --- nxapi, built from a pinned commit -------------------------------------
# The npm release lags behind Nintendo's changes, so nxapi is built from git.
# .git is removed afterwards: nxapi runs `git` at startup when it finds one,
# and the final image has no git.
FROM node:22-bookworm AS nxapi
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
FROM ${BUILD_FROM}
ARG NXAPI_AUTH_CLIENT_ID=""
ENV NODE_ENV=production \
    GSN_NXAPI_AUTH_CLIENT_ID=${NXAPI_AUTH_CLIENT_ID} \
    GSN_DATA_DIR=/data

COPY --from=nxapi /opt/nxapi /opt/nxapi

WORKDIR /opt/bridge
COPY bridge/package.json ./
RUN npm install --omit=dev --no-audit --no-fund
COPY bridge/src ./src
COPY bridge/public ./public

CMD ["node", "src/main.js"]
