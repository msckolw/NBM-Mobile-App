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
| `GOOGLE_WEB_CLIENT_ID` | Google Sign-In web client ID |
| `API_BASE_URL` | Backend API base URL |
| `PAYU_MERCHANT_KEY` | PayU merchant key used for auxiliary hashes |

Environment files are present for `development`, `staging`, and `production`. Do not put signing secrets or private API keys in them.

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

Auxiliary hash commands currently using the backend's four-field format are:

- `get_sdk_configuration`
- `get_all_offer_details`
- `quickPayEvent`

`binBaseDetails` is intentionally passed through unchanged while the backend team confirms its exact hash contract. Do not change that format without coordinating with the backend.

## Notes

- Authentication behaviour is intentionally unchanged in this refactor: the app keeps open access and uses auth-gated modals where already implemented.
- Production logging is disabled through `devLog`; sensitive fields are redacted before logging.
