# APK Findings (Calo 4.24.3)

Source file:
- `/Users/admin/Downloads/Calo_4.24.3_APKPure.xapk`

Main APK:
- `com.calo.webapp.apk` (from the XAPK)

## Confirmed from `resources.arsc` strings

### Hosts / URLs

- `api.calo.app`
- `napi.calo.app`
- `https://api.calo.app` (host token present)
- `https://napi.calo.app`
- `https://auth.calo.app`
- `https://auth.calo.app/waf`
- `https://cdn.calo.app`
- `https://go.calo.app`
- `https://calo.go.link`
- `wss://ws.api.calo.app`
- `wss://im7pbrf69j.execute-api.us-east-1.amazonaws.com/prod`
- `wss://calo-3bfqm79d.livekit.cloud`
- `https://lr139tohna.execute-api.us-east-1.amazonaws.com/prod`
- `https://calo-market.europe-west1.firebasedatabase.app`
- `https://calo-mobile.firebaseio.com`

### Config keys present

- `REACT_APP_API_URL`
- `REACT_APP_AWS_USER_POOL`
- `REACT_APP_AWS_USER_POOL_CLIENT`
- `LIVEKIT_URL`
- `ONESIGNAL_APP_ID`
- `SENTRY_KEY`
- `STATSIG_CLIENT_API_KEY`
- `SEGMENT_KEY_ANDROID`
- `CHECKOUT_PUBLIC_KEY`
- `GET_ADDRESS_IO_API_KEY`
- `GOOGLE_MAPS_API_KEY`

## Commands used

```bash
# unpack xapk
unzip -o Calo_4.24.3_APKPure.xapk

# inspect apk files
unzip -l com.calo.webapp.apk

# extract/scan resources strings
unzip -p com.calo.webapp.apk resources.arsc | strings -n 6 | rg -i 'calo|https|api|cognito|aws_|graphql|livekit|sentry|segment|onesignal'

# verify JS bundle format
file index.android.bundle
# -> Hermes JavaScript bytecode, version 96
```
