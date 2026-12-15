import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * App configuration. Secrets never live here: anything private comes from EAS
 * environment variables at build time. `EXPO_PUBLIC_*` values are bundled into
 * the app and must only be public (the Supabase anon key is public by design;
 * Row Level Security protects the data).
 */
const IS_DEV = process.env.APP_VARIANT === 'development';
const EAS_PROJECT_ID = process.env.EAS_PROJECT_ID;

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: IS_DEV ? 'Habita237 (Dev)' : 'Habita237',
  slug: 'habita237',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: 'habita237',
  userInterfaceStyle: 'light',
  ios: {
    bundleIdentifier: IS_DEV ? 'cm.habita237.app.dev' : 'cm.habita237.app',
    supportsTablet: false,
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    package: IS_DEV ? 'cm.habita237.app.dev' : 'cm.habita237.app',
    adaptiveIcon: {
      backgroundColor: '#0B6E4F',
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
  },
  web: {
    output: 'single',
    favicon: './assets/images/favicon.png',
  },
  plugins: [
    'expo-router',
    [
      'expo-splash-screen',
      {
        backgroundColor: '#0B6E4F',
        image: './assets/images/splash-icon.png',
        imageWidth: 96,
      },
    ],
    'expo-localization',
    'expo-sharing',
    [
      'expo-location',
      {
        locationWhenInUsePermission:
          'Habita237 uses your location to show homes and hotels near you. / Habita237 utilise votre position pour afficher les logements et hôtels proches de vous.',
      },
    ],
    [
      'expo-image-picker',
      {
        photosPermission:
          'Habita237 needs your photos to add pictures to your listing. / Habita237 a besoin de vos photos pour illustrer votre annonce.',
        cameraPermission:
          'Habita237 uses the camera to photograph your property. / Habita237 utilise l’appareil photo pour photographier votre bien.',
      },
    ],
    [
      'expo-notifications',
      {
        color: '#0B6E4F',
      },
    ],
    [
      'react-native-maps',
      {
        // Android map tiles need a Google Maps key in release builds (Expo Go works without it).
        androidGoogleMapsApiKey: process.env.GOOGLE_MAPS_ANDROID_API_KEY,
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
  runtimeVersion: { policy: 'appVersion' },
  ...(EAS_PROJECT_ID
    ? {
        updates: { url: `https://u.expo.dev/${EAS_PROJECT_ID}` },
        extra: { eas: { projectId: EAS_PROJECT_ID } },
      }
    : {}),
});
