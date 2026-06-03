// One place to read app-level config. Expo exposes anything under
// `app.json > expo > extra` via `Constants.expoConfig.extra`.
import Constants from 'expo-constants';

const extra = (Constants.expoConfig?.extra ?? {}) as { apiBaseUrl?: string };

/**
 * Where the Laravel backend lives. For local development:
 *   - Same Wi-Fi as your phone: put your computer's LAN IP (run `ipconfig` on
 *     Windows or `ifconfig` on Mac/Linux). Default in app.json is a placeholder.
 *   - iOS simulator: http://localhost:8000 also works.
 *   - Android emulator: http://10.0.2.2:8000.
 *   - Production: your hosted https URL.
 */
export const API_BASE_URL =
    extra.apiBaseUrl?.replace(/\/$/, '') ?? 'http://localhost:8000';
