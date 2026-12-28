# Privacy and Risk

- **The app uses a third-party service.** Signing in to Nintendo Switch Online needs a value that only Nintendo's own app can make. The app gets it from [nxapi-znca-api](https://github.com/samuelthomas2774/nxapi-znca-api), a public service that isn't run by Nintendo. That service receives the secondary account's Nintendo Account id_token and Nintendo Switch Online token, and can see the data sent to and from Nintendo Switch Online. The app shows this notice and asks you to accept it before it contacts the service.
- **The API is unofficial.** Nintendo doesn't offer it to other apps and can change it at any time. When that happens, tracking stops until nxapi and this app are updated.
- **Use an account made for this.** Using a secondary account keeps your own account away from the third-party service and from automated use.

![The notice shown before sign-in, with a checkbox to agree](images/notice.png)

To report a security problem, see [SECURITY.md](https://github.com/adamjthompson/Gaming-Status-Nintendo/blob/main/SECURITY.md). Please don't open a public issue for it.
