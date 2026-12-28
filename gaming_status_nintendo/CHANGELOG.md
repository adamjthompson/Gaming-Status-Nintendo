# Changelog

## Unreleased

A sign-in alert, and reliability and security fixes. There's nothing to change in your settings.

- **Sign-in alert:** a new **Nintendo sign-in** sensor turns on when Nintendo signs the secondary account out, so you can tell why tracking stopped. With the matching Gaming Status update, Home Assistant also shows an alert under **Settings → Repairs**. Signing out yourself doesn't turn it on.

- **A malformed request can't stop the app.** A request with an invalid address made the app exit, and tracking stopped until it started again. It now gets an error answer. Only something that could already reach the web UI could cause it.
- **Watchdog:** turn on **Watchdog** on the app's **Info** tab to have Home Assistant restart the app if it stops answering.
- **Docker Compose:** other websites can no longer show the web UI inside their own pages. The example file adds a health check and removes system rights the app doesn't need. To get those, copy the new `cap_drop`, `cap_add`, `security_opt`, and `healthcheck` lines into your file.

## 0.1.8

Security updates. No changes to how the app works.

- **The debug log no longer includes your sign-in tokens.** With **Log level** set to `debug`, the log also showed nxapi's own details, including the secondary account's session token, which signs in as that account. A debug log is now safe to share when asking for help. If you've shared one before, sign out in the app's web UI and sign in again, which replaces the token.
- **Up-to-date HTTP library.** nxapi's requests to Nintendo and the token services now use undici 6.29.2, which fixes published security problems in the version nxapi includes, such as a server's compressed response using up memory.
- **Docker:** the log warns at startup when the web UI has no protection (no `UI_ALLOWED_CLIENTS`). The Home Assistant app is unchanged.

## 0.1.7

- Friends' sensors are only updated when something changed, instead of on every poll.
- Docker example: the web UI only answers on the computer running it unless you open it up, and refuses requests for host names it doesn't recognize (set `UI_ALLOWED_HOSTS` to add one). The Home Assistant app is unchanged.

## 0.1.6

- Security: the app's image is now built from exact, checked versions of everything it includes, so a tampered download can't slip into it. No changes to how the app works.

## 0.1.5

- Clearer wording in the web UI's player list. No other changes.

## 0.1.4

- Added icon. No other changes.

## 0.1.3

- Installing and updating now download a ready-built image instead of building the app on your Home Assistant machine, so they take seconds instead of several minutes. If this update fails, uninstall the app and install it again. You'll need to sign in to the secondary account again.

## 0.1.2

- Fixed the app stopping when Nintendo rejects a sign-in. Nintendo's error codes were sent to the web UI as HTTP statuses, which crashed it.
- A Nintendo Account that isn't linked to a Nintendo Switch user now gets a clear message, and the sign-in is cleared so it isn't retried every update.

## 0.1.1

- Fixed installing in Home Assistant: the image failed to build because the Supervisor didn't read the build settings. They're now in the Dockerfile, and the image is built on Node.js 22.

## 0.1.0

- First version: signs in with a secondary Nintendo Account, tracks chosen friends, and publishes one MQTT sensor per player for Gaming Status. Built on nxapi commit 47c9d35 (Nintendo Switch Online app 3.5.0).
