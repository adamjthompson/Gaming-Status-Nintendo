# Changelog

## 0.1.7

- Friends' sensors are only updated when something changed, instead of on every poll.
- Docker example: the web UI only answers on the computer running it unless you open it up, and refuses requests for host names it doesn't recognise (set `UI_ALLOWED_HOSTS` to add one). The Home Assistant app is unchanged.

## 0.1.6

- Security: the app's image is now built from exact, checked versions of everything it includes, so a tampered download can't slip into it. No changes to how the app works.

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
