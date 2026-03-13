import type { ExpoConfig, ConfigContext } from "expo/config";

/**
 * Expo app config with environment variable support.
 *
 * Why: We use app.config.ts instead of app.json so we can inject
 * Supabase credentials from environment variables at build time,
 * keeping secrets out of version control.
 */
export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: "Utang Tracker",
  slug: "utang-tracker",
  version: "1.0.0",
  orientation: "portrait",
  icon: "./assets/icon.png",
  userInterfaceStyle: "light",
  splash: {
    image: "./assets/splash-icon.png",
    resizeMode: "contain",
    backgroundColor: "#ffffff",
  },
  scheme: "utang-tracker",
  ios: {
    supportsTablet: true,
    bundleIdentifier: "com.utangtracker.app",
  },
  android: {
    package: "com.utangtracker.app",
    adaptiveIcon: {
      backgroundColor: "#E6F4FE",
      foregroundImage: "./assets/android-icon-foreground.png",
      backgroundImage: "./assets/android-icon-background.png",
      monochromeImage: "./assets/android-icon-monochrome.png",
    },
  },
  web: {
    favicon: "./assets/favicon.png",
  },
  plugins: ["expo-router"],
  extra: {
    supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL,
    supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
  },
});
