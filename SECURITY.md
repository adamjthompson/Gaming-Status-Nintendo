# Security policy

## Reporting a problem

Please report security problems privately, through GitHub: open the
[Security tab](https://github.com/adamjthompson/Gaming-Status-Nintendo/security)
and choose **Report a vulnerability**. Don't open a public issue, pull request,
or discussion for it.

Include what you found, how to reproduce it, and which version you used.
Reports are handled on a best-effort basis. Once a fix is released, the
advisory is published, with credit to you unless you'd rather not.

## Supported versions

Only the latest release gets fixes. Update before reporting, if you can.

## What's in scope

- How the app stores the secondary Nintendo Account's sign-in and tokens.
- The web UI (port 8099), including the checks that limit who can open it
  under Docker Compose.
- What the app sends to the third-party token service and to your MQTT broker.
- The app image and the Docker Compose example.

Not in scope:

- Problems in [nxapi](https://github.com/samuelthomas2774/nxapi) or the
  [nxapi-znca-api](https://github.com/samuelthomas2774/nxapi-znca-api) token
  service themselves: report those to their maintainers. If you're not sure
  where a problem is, report it here.
- Nintendo's services, Home Assistant, and your MQTT broker.
- Setups that go against the documentation, such as putting the web UI on the
  internet.
