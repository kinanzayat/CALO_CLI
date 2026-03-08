# calo-cli (unofficial)

CLI scaffold for interacting with Calo endpoints discovered from `Calo_4.24.3_APKPure.xapk`.

## What this gives you

- Local config management for API URL and auth token
- Raw HTTP request command (`request`)
- GraphQL command (`graphql`)
- Quick endpoint check (`probe`)
- Built-in list of discovered endpoints (`endpoints`)

## Quick start

```bash
cd /Users/admin/calo-cli
node ./bin/calo.js help
```

Set your auth token and base API:

```bash
node ./bin/calo.js config set --api-url https://napi.calo.app --auth-token '<TOKEN>'
node ./bin/calo.js config show
```

Send a request:

```bash
node ./bin/calo.js request GET /
node ./bin/calo.js request POST /some/path --json '{"x":1}'
```

Try GraphQL:

```bash
node ./bin/calo.js graphql --query 'query { __typename }'
```

Probe common endpoints:

```bash
node ./bin/calo.js probe
```

## Notes

- This is **not** an official Calo client.
- Login flow is not implemented yet (mobile app uses Cognito/hosted auth and app-specific flows).
- Use a valid app token from your own account/session.
- Config is stored at `~/.config/calo-cli/config.json`.

## Next improvements

- Add auth flow helpers (Cognito/PKCE)
- Add known Calo API resources as first-class commands
- Add pagination helpers and output formatting
