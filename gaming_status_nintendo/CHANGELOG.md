# Changelog

## 0.1.2

- Fixed the app stopping when Nintendo rejects a sign-in. Nintendo's error codes were sent to the web UI as HTTP statuses, which crashed it.
- A Nintendo Account that isn't linked to a Nintendo Switch user now gets a clear message, and the sign-in is cleared so it isn't retried every update.

## 0.1.1

- Fixed installing in Home Assistant: the image failed to build because the Supervisor didn't read the build settings. They're now in the Dockerfile, and the image is built on Node.js 22.

## 0.1.0

- First version: signs in with a secondary Nintendo Account, tracks chosen friends, and publishes one MQTT sensor per player for Gaming Status. Built on nxapi commit 47c9d35 (Nintendo Switch Online app 3.5.0).
