# NoBiasNews Mobile App

React Native app for NoBiasNews. Built with React Navigation, Redux Toolkit, React Query-style news caching, Firebase Crashlytics/Analytics, Zod validation, and PayU CheckoutPro.

## Prerequisites

- Node.js `>= 22.11.0`
- Android Studio / Xcode as described in the [React Native environment setup](https://reactnative.dev/docs/set-up-your-environment)

## Local development

```sh
npm ci
npm start

# In another terminal
npm run android
# or
npm run ios
```

For iOS, install pods after cloning or changing native dependencies:

```sh
bundle install
bundle exec pod install
```

## Quality gates

```sh
npm run typecheck
npm run lint
npm run test:ci
npm run android:build:debug
```

These same checks run in `.github/workflows/ci.yml` on pushes and pull requests.

The TypeScript config is compatible with both the workspace TypeScript version and older VS Code-bundled versions. A local `react-native` type shim in `src/types/react-native-shim.d.ts` normalizes React Native 0.87's generated `StyleSheet`/`Animated` exports so editors do not report false `TS2339` errors.

## Configuration

Runtime configuration lives in `src/config/env.ts` and is read through `react-native-config`.

| Variable | Purpose |
| --- | --- |
| `APP_ENV` | Build environment: `development`, `test`, `staging`, `production`, or `live` |
| `GOOGLE_WEB_CLIENT_ID` | Google Sign-In web client ID |
| `API_BASE_URL` | Backend API base URL, including `/api` |
| `PAYU_ENVIRONMENT` | `1` = PayU test, `0` = PayU live/production |
| `PAYU_MERCHANT_KEY` | PayU merchant key used for auxiliary hashes |

Tracked templates: `.env.development`, `.env.test`, `.env.staging`, `.env.production`, and `.env.live`.
`live` is an alias of production for PayU; use it when you want an explicit live run.
Never put the PayU salt in the app. For private local values, copy a template to
`.env.<name>.local` and point `ENVFILE` at it; those files are Git-ignored.

Run the environment you want:

```sh
npm run android:development
npm run android:test
npm run android:staging
npm run android:production
npm run android:live

npm run ios:test
npm run ios:production
```

Build releases with `npm run android:build:test`, `npm run android:build:staging`,
`npm run android:build:production`, or `npm run android:build:live`.
Production/live builds fail fast if `PAYU_MERCHANT_KEY` is still a placeholder or
`API_BASE_URL` is not HTTPS.

## Android release signing

Release signing credentials are **not stored in source control**. Provide them either via `android/keystore.properties` (copy `android/keystore.properties.example`) or environment variables:

- `NBM_RELEASE_STORE_FILE`
- `NBM_RELEASE_STORE_PASSWORD`
- `NBM_RELEASE_KEY_ALIAS`
- `NBM_RELEASE_KEY_PASSWORD`

The release keystore is ignored by Git. Rotate any credentials that were previously committed.

## CI/CD

- **CI** (`.github/workflows/ci.yml`): typecheck, lint, tests, and Android debug build.
- **Release** (`.github/workflows/release.yml`): triggered by `v*` tags, builds a signed AAB.

Required GitHub secrets for release:

- `ENV_PRODUCTION`
- `GOOGLE_SERVICES_JSON_BASE64`
- `NBM_RELEASE_KEYSTORE_BASE64`
- `NBM_RELEASE_STORE_PASSWORD`
- `NBM_RELEASE_KEY_ALIAS`
- `NBM_RELEASE_KEY_PASSWORD`

## Payments

PayU listener setup, hash generation, and verification live in `src/features/donation/services/payuService.ts`.

All auxiliary hash commands use the backend's four-field format
(`merchantKey|hashName|var1|`, with a trailing pipe), built by
`buildPayUHashString()` in `src/features/donation/services/payuHash.ts`:

- `get_sdk_configuration` — `var1` is `default`
- `get_all_offer_details` — `var1` is `default`
- `quickPayEvent` — `var1` is `default`
- `binBaseDetails` — `var1` is the first six digits of the card (BIN), for
  example `0BPUp0|binBaseDetails|123456|`

For CheckoutPro V2 events the BIN is read from the `cardNumber` inside PayU's
`signing_string`; older events use `hashString`. If no BIN is present, `default`
is used as `var1` so the SDK still receives a hash and checkout does not stall.
Transaction hashes remain pass-through because PayU supplies their
transaction-specific strings.

## Notes

- Authentication behaviour is intentionally unchanged in this refactor: the app keeps open access and uses auth-gated modals where already implemented.
- Production logging is disabled through `devLog`; sensitive fields are redacted before logging.
