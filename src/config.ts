// One place to read app-level config. Expo exposes anything under
// `app.json > expo > extra` via `Constants.expoConfig.extra`.
import Constants from 'expo-constants';

const extra = (Constants.expoConfig?.extra ?? {}) as { apiBaseUrl?: string };

// Expo inlines EXPO_PUBLIC_* at bundle time. Local overrides are development
// only, so a release cannot accidentally ship with an emulator/LAN HTTP URL.
// Example: EXPO_PUBLIC_API_URL=http://192.168.1.10:8000 npx expo start
const developmentUrl = __DEV__ ? process.env.EXPO_PUBLIC_API_URL?.trim() : undefined;
const productionUrl = extra.apiBaseUrl?.trim() || 'https://negosyopro.com';

export const API_BASE_URL = (developmentUrl || productionUrl).replace(/\/+$/, '');

if (!__DEV__ && !API_BASE_URL.startsWith('https://')) {
    throw new Error('Release builds require an HTTPS API URL.');
}
