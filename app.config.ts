import type { ExpoConfig } from 'expo/config';

/**
 * Çevrim içi özellikler için adresler. Boş bırakılırsa ilgili özellik tamamen kapalıdır;
 * oyun gömülü listelerle internet olmadan tam çalışır.
 *  - DAILY_BASE_URL: `<url>/daily/YYYY-MM-DD.json` dosyalarının kökü
 *  - WORDLIST_VERSION_URL: `version.json` adresi (bkz. README, "Online güncelleme")
 */
const DAILY_BASE_URL = process.env.KZ_DAILY_BASE_URL ?? '';
const WORDLIST_VERSION_URL =
  process.env.KZ_WORDLIST_VERSION_URL ??
  'https://raw.githubusercontent.com/psmemin1-cell/games/main/kelime-zinciri/online/wordlist/version.json';

const config: ExpoConfig = {
  name: 'Kelime Zinciri',
  slug: 'kelime-zinciri',
  version: '1.1.0',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: 'kelimezinciri',
  userInterfaceStyle: 'automatic',
  backgroundColor: '#F4EFE6',
  android: {
    package: 'com.psmemin1cell.kelimezinciri',
    versionCode: 2,
    adaptiveIcon: {
      backgroundColor: '#123B3F',
      foregroundImage: './assets/images/adaptive-icon.png',
      monochromeImage: './assets/images/adaptive-icon-mono.png',
    },
    // Yalnızca INTERNET istenir. VIBRATE (expo-haptics) ve ACCESS_NETWORK_STATE (expo-network)
    // kurulumda verilen "normal" izinlerdir, kullanıcıya istem göstermez (bkz. DECISIONS.md).
    permissions: ['INTERNET'],
    blockedPermissions: [
      'android.permission.SYSTEM_ALERT_WINDOW',
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
      'android.permission.RECORD_AUDIO',
      'android.permission.CAMERA',
      'android.permission.READ_MEDIA_IMAGES',
      'android.permission.READ_MEDIA_VIDEO',
      'android.permission.READ_MEDIA_AUDIO',
      'android.permission.ACCESS_WIFI_STATE',
    ],
    softwareKeyboardLayoutMode: 'pan',
    predictiveBackGestureEnabled: false,
  },
  ios: { supportsTablet: false },
  web: { output: 'single', favicon: './assets/images/favicon.png' },
  plugins: [
    'expo-router',
    [
      'expo-splash-screen',
      {
        backgroundColor: '#F4EFE6',
        image: './assets/images/splash-icon.png',
        imageWidth: 160,
        dark: { backgroundColor: '#111517', image: './assets/images/splash-icon.png' },
      },
    ],
    [
      'expo-build-properties',
      {
        android: {
          enableMinifyInReleaseBuilds: true,
          enableShrinkResourcesInReleaseBuilds: true,
        },
      },
    ],
  ],
  experiments: { typedRoutes: false, reactCompiler: true },
  extra: {
    dailyBaseUrl: DAILY_BASE_URL,
    wordlistVersionUrl: WORDLIST_VERSION_URL,
  },
};

export default config;
