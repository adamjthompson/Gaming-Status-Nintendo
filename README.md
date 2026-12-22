# Gaming Status Nintendo

A Home Assistant app that publishes Nintendo Switch friend presence over MQTT, so [Gaming Status](https://github.com/adamjthompson/Gaming-Status) can track Nintendo Switch and Switch 2 games. It uses [nxapi](https://github.com/samuelthomas2774/nxapi) and a secondary Nintendo Account that is friends with each player.

See [the app's documentation](gaming_status_nintendo/DOCS.md) for setup, privacy notes, and options.

## Install

In Home Assistant, go to **Settings → Apps → App store → ⋮ → Repositories** and add `https://github.com/adamjthompson/Gaming-Status-Nintendo`. Then install **Gaming Status Nintendo**.

Home Assistant Container or Core users can run it with Docker: see [docker-compose.example.yml](docker-compose.example.yml).

## For maintainers

- **Releasing:** change `version` in `gaming_status_nintendo/config.yaml`, add an entry to `gaming_status_nintendo/CHANGELOG.md`, and push to `main`. The **Build app images** workflow then publishes `ghcr.io/adamjthompson/gaming-status-nintendo-amd64` and `-aarch64` with that version's tag. Home Assistant offers the update as soon as it sees the new version, so wait for the workflow to finish before updating. A push that doesn't change the version doesn't rebuild the image; run the workflow by hand with **force** to replace one.
- **GHCR packages must stay public:** Home Assistant can't download a private image. Both packages are linked to this public repository and were public from their first build. If an install fails with an authentication or "not found" error, check **Your profile → Packages → Package settings → Change visibility**.

- **nxapi version:** `NXAPI_REF` in `gaming_status_nintendo/Dockerfile` pins the nxapi commit. Nintendo's changes break nxapi from time to time, and nxapi usually fixes it on its main branch before a release. Bump the commit and the app version together.
- **nxapi-auth client ID:** the public token service only accepts registered clients. This app is registered as a public client at [nxapi-auth.fancy.org.uk](https://nxapi-auth.fancy.org.uk/oauth/clients), and its client ID is in `NXAPI_AUTH_CLIENT_ID` in the `Dockerfile`. Keep build settings in the `Dockerfile`: the Supervisor has deprecated `build.yaml`. A public client ID is not a secret: every install shares it, and each user still signs in with their own Nintendo Account. Use a separate client ID for development, set through the app's `nxapi_auth_client_id` option or the `NXAPI_AUTH_CLIENT_ID` environment variable, and don't commit it. The service's [terms for client developers](https://github.com/samuelthomas2774/nxapi-znca-api/blob/docs/docs/public-api-terms.md) apply; the app's notice, User-Agent, token caching, and free-of-charge use are there to meet them.

## Security

To report a security problem, see [SECURITY.md](SECURITY.md). Please don't open a public issue for it.

## License

AGPL-3.0-or-later, as nxapi is. Gaming Status itself is separate and MIT-licensed; it only reads the MQTT sensors this app publishes.
