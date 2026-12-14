# Android build (Capacitor)

The web build is wrapped with Capacitor (`capacitor.config.ts`, project in `android/`).

## One-time setup

1. Install Android Studio (it bundles a JDK and the Android SDK).
2. Open Android Studio once and let it install the SDK, platform tools and an emulator image.

## Build and run

```bash
make android            # npm run build + npx cap sync android
npx cap open android    # opens the project in Android Studio
```

In Android Studio: pick a device or emulator and press Run. For a release: **Build → Generate
Signed App Bundle** (keep the keystore safe; Google Play needs the same key for every update).

## Notes

- `appId` in `capacitor.config.ts` (`com.loopgame.app`) is a placeholder and becomes permanent at
  the first Play Store upload.
- Friend links (`#play=...`) open in the browser build. Opening them in the installed app needs
  Android App Links (a verified domain), which arrives with hosting in milestone 7.
