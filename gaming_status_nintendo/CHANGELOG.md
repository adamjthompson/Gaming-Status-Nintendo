# Changelog

## 0.1.1

- Fixed installing in Home Assistant: the image failed to build because the Supervisor didn't read the build settings. They're now in the Dockerfile, and the image is built on Node.js 22.

## 0.1.0

- First version: signs in with a secondary Nintendo Account, tracks chosen friends, and publishes one MQTT sensor per player for Gaming Status. Built on nxapi commit 47c9d35 (Nintendo Switch Online app 3.5.0).
