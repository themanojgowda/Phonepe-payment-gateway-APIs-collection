# PhonePe Flutter app (Standard + Custom Checkout)

Flutter app that integrates the PhonePe Payment Gateway mobile SDK
([`phonepe_payment_sdk`](https://pub.dev/packages/phonepe_payment_sdk)) for both products:

| Mode | PhonePe docs | `startTransaction` `paymentMode` | Backend order API |
| --- | --- | --- | --- |
| **Standard Checkout** | [Flutter SDK setup](https://developer.phonepe.com/payment-gateway/mobile-app-integration/standard-checkout-mobile/flutter/sdk-setup) | `PAY_PAGE` | `POST /checkout/v2/sdk/order` |
| **Custom Checkout** | [Flutter SDK](https://developer.phonepe.com/payment-gateway-custom-checkout/mobile-app-integration/flutter-sdk/introduction) | `UPI_INTENT`, `UPI_COLLECT`, `NET_BANKING` | `POST /payments/v2/sdk/order` |

## Architecture

```
Flutter app ──► merchant backend (phonepe-test-app/server)  ──► PhonePe
  X-Mobile-Api-Key      holds client secret, picks SANDBOX/PRODUCTION,
                        creates the order token, checks order status
```

The app never sees PhonePe credentials. Per payment it:

1. `GET /api/mobile/config` → SDK `environment` + `merchantId` → `PhonePePaymentSdk.init`
2. `POST /api/mobile/orders` → `{ merchantOrderId, orderId, sdkRequest }`
3. `PhonePePaymentSdk.startTransaction(sdkRequest, appSchema)`
4. `GET /api/mobile/orders/:id/status` until `COMPLETED` / `FAILED`. The SDK result
   (`SUCCESS`/`FAILURE`/`INTERRUPTED`) is **not** trusted; the server status is the source of truth.

Code: [`lib/services/payment_flow.dart`](lib/services/payment_flow.dart) (orchestration, unit tested),
[`lib/services/backend_client.dart`](lib/services/backend_client.dart),
[`lib/services/phonepe_gateway.dart`](lib/services/phonepe_gateway.dart),
[`lib/screens/home_screen.dart`](lib/screens/home_screen.dart).

## Run locally (sandbox)

```bash
# 1. backend (phonepe-test-app/server/.env needs SANDBOX_CLIENT_*, SANDBOX_MERCHANT_ID)
cd ../phonepe-test-app/server && npm install && npm run dev

# 2. app (debug builds default to http://10.0.2.2:4000 on Android, http://localhost:4000 on iOS)
cd ../../phonepe-flutter-app
flutter pub get
flutter run --dart-define=MOBILE_API_KEY=<same as server MOBILE_API_KEY, if set>
```

Tests: `flutter test` · Lint: `flutter analyze`.

## Test devices (Android emulator + iOS simulator)

`tool/test-devices.sh [android|ios|both]` boots an Android emulator (an AVD from Android Studio; choose with
`ANDROID_AVD=<name>`) and creates/boots an iOS simulator (`PhonePe Test iPhone`), then runs the app on each. It forwards `API_BASE_URL` / `MOBILE_API_KEY`
as `--dart-define`s, e.g. `API_BASE_URL=https://<backend> MOBILE_API_KEY=<key> tool/test-devices.sh both`.
Requires Flutter, Android Studio and (for iOS) a full Xcode install.

A ready-made GitHub Actions workflow is in `ci/flutter-app.workflow.yml` (copy it to `.github/workflows/flutter-app.yml`; pushing workflow files needs a token with the `workflow` scope). It analyzes, tests and builds an installable Android debug APK and an iOS
simulator app on every push touching this folder (artifacts are attached to the run). Optionally set the repo variable
`API_BASE_URL` and secret `MOBILE_API_KEY` so those builds point at your deployed backend. Sandbox UPI-intent flows
need a real device with a UPI app; emulators are good for Standard Checkout PayPage and UPI collect/net banking.

## Android build note (vendored plugin)

Current Flutter requires AGP 9, which rejects `phonepe_payment_sdk` 3.0.3's stock Android build file. The plugin
(MIT) is therefore vendored in `third_party/phonepe_payment_sdk` with two edits (`proguard-android-optimize.txt`,
`compileSdk 36`) and wired in through `dependency_overrides` in `pubspec.yaml`. Drop the override once PhonePe
publishes a fixed release.

## Verified

Standard Checkout was exercised end to end on an Android emulator against the PhonePe sandbox: order token from the
backend -> PhonePe PayPage -> Net Banking (sandbox "temp bank", Success) -> status `COMPLETED` -> "Payment successful".

iOS: `flutter build ios --simulator` succeeds (Xcode 26.5, CocoaPods 1.17) and the app launches on the
`PhonePe Test iPhone` simulator (iOS 26.5) and reaches the backend; the PayPage flow itself was only driven on Android.

## Native configuration (already applied, per PhonePe docs)

- Android: PhonePe maven repo in `android/build.gradle.kts`; `MainActivity` extends `FlutterFragmentActivity`; `INTERNET` permission.
- iOS: `LSApplicationQueriesSchemes` (`ppemerchantsdkv1-3`, `paytmmp`, `gpay`) and a `CFBundleURLTypes` scheme
  (`phonepepgapp`) in `ios/Runner/Info.plist`. The plugin registers itself as an application delegate, so no extra
  `AppDelegate` code is needed. `IOS_URL_SCHEME` must equal this scheme.

## Go-live checklist

1. **Backend** (Render blueprint at the repo root, `render.yaml`): set `DEFAULT_ENV=production`, `PROD_CLIENT_ID`,
   `PROD_CLIENT_VERSION`, `PROD_CLIENT_SECRET`, `PROD_MERCHANT_ID`, and a strong `MOBILE_API_KEY`
   (`openssl rand -hex 32`). In production the mobile endpoints refuse to run without `MOBILE_API_KEY`.
   Configure the PhonePe webhook (`<backend>/webhook`) with `PROD_WEBHOOK_USERNAME/PASSWORD`.
2. **App identity**: replace `com.example.phonepe_pg_app` (Android `applicationId` / `namespace` / `MainActivity` package)
   and `com.example.phonepePgApp` (iOS bundle id) with your own, and share them with PhonePe if they allowlist apps.
3. **Android signing**: create `android/key.properties` (git-ignored) with `storeFile`, `storePassword`, `keyAlias`,
   `keyPassword`, then:
   ```bash
   flutter build appbundle --release \
     --dart-define=API_BASE_URL=https://<your-backend> \
     --dart-define=MOBILE_API_KEY=<key>
   ```
4. **iOS**: set your team/signing in Xcode, then `flutter build ipa --release` with the same `--dart-define`s.
5. Release builds enforce an `https` `API_BASE_URL` and a non-empty `MOBILE_API_KEY`; SDK logging is disabled
   automatically in production (`enableLogging` comes from the server).
6. Smoke test a ₹1 payment on a **release build on a real device** (UPI intent cannot be exercised on emulators),
   then refund it (`Flutter SDK · … · Refund` in the web test app or the Postman collections).

> The scaffold targets the Flutter/Dart version it was generated with (`sdk: ^3.14.3`, `package:material_ui`).
> The Android build and sandbox payment were verified on an emulator; iOS was not built (no Xcode in the authoring
> environment), so build and smoke-test iOS and a release build on real devices before releasing.

## Postman / web test app

- `Phonepe-APIs/phonepe-flutter-standard-checkout.collection.json`
- `Phonepe-APIs/phonepe-flutter-custom-checkout.collection.json`
- Web test app flows **Flutter SDK · Standard Checkout** / **Custom Checkout** (shows the exact `startTransaction` request).
