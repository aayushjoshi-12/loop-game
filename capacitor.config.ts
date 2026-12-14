import type { CapacitorConfig } from '@capacitor/cli';

// appId is permanent once published on Google Play / the App Store. Placeholder: confirm before
// the first store upload.
const config: CapacitorConfig = {
  appId: 'com.loopgame.app',
  appName: 'Loop',
  webDir: 'dist',
  backgroundColor: '#14161c',
  android: { backgroundColor: '#14161c' },
};

export default config;
