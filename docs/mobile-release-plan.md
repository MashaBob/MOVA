# MOVA mobile release track

This work is isolated on the `mobile-app-foundation` branch. It does not change the production branch or Vercel deployment.

## Foundation added

- Capacitor 8.7.2 is pinned across core, Android, iOS, and CLI packages to preserve compatibility with the repository's Node 22 runbook.
- `capacitor.config.json` defines the MOVA app identity and local bundled web directory.
- The app entry has native viewport metadata and safe-area / mobile keyboard layout styles in `styles/native-app.css`.
- `tests/mobile-foundation.test.mjs` checks the app identity, pinned platform versions, staging exclusions, and entry-point metadata.
- `.gitignore` excludes generated web bundles and local native build artifacts while keeping native project source files eligible for version control.
- `npm run mobile:prepare` stages the existing browser app into `www/`, excluding repository metadata, development tools, tests, Supabase project configuration, and native platform folders.
- `npm run mobile:sync` stages the web app and synchronizes already-created native projects.
- Native projects are intentionally not generated or committed yet; they require platform build tooling and device validation.

## Current known product constraints

- The current browser app has a public portal iframe and a full authenticated learning shell. Test the full navigation, iframe sizing, login, audio, microphone, NIKA, and progress persistence inside native WebViews before store submission.
- The app currently uses Supabase Auth and remote Supabase services. Do not claim offline learning or push notifications until those features are implemented and tested.
- Stripe checkout exists in the web app. Digital course access and subscriptions must be reviewed against current Apple and Google commerce rules before enabling checkout in either native app. Do not simply expose the existing web checkout in a store build.
- No account deletion flow or public privacy policy was found in the inspected app entry points. Implement deletion through a server-verified flow that removes eligible associated data; never ship a client-side admin key. Publish an external deletion page and privacy policy before store submission.
- MOVA Kids requires a separate child-safety, age-rating, parental-consent, and data-minimization review before it is included in a public store build.

## Local build prerequisites

- Node.js 22 or newer for this Capacitor 8 track.
- Android: Android Studio, supported Android SDK, and a JDK version supported by the installed Capacitor Android package.
- iOS: macOS with a supported Xcode version and Apple signing credentials.
- Run `npm install`, `npm test`, then `npm run mobile:prepare`.
- Generate native projects with `npm run mobile:add:android` and `npm run mobile:add:ios` on the appropriate host machines.
- Before review, validate on real devices with test accounts and test payment configuration.

## Store submission blockers

1. Confirm the legal publisher identity and developer account ownership.
2. Implement and test account deletion, including the external web deletion route required by Google Play.
3. Publish a complete privacy policy and complete Apple privacy / Google Data safety declarations accurately.
4. Decide store-compliant digital purchase flows for both platforms.
5. Add app-specific mobile value beyond a basic website wrapper, then validate Apple minimum-functionality requirements.
6. Provide review credentials, screenshots, support contact, age ratings, and child-safety disclosures where applicable.

No store account, payment, signing certificate, production deployment, database migration, or store submission is performed by this branch.
