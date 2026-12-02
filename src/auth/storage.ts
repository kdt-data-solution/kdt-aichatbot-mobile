// Wraps expo-secure-store (Keychain on iOS, Keystore-backed on Android) so the
// login token survives app restarts. Falls back to AsyncStorage on web where
// SecureStore doesn't run.
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const TOKEN_KEY = 'pn_admin_token';
const USER_KEY = 'pn_admin_user';

// Keep a delayed profile save from racing with sign-out's credential removal.
let pendingWrite: Promise<void> = Promise.resolve();
function writeSession(action: () => Promise<void>): Promise<void> {
    const operation = pendingWrite.catch(() => {}).then(action);
    pendingWrite = operation;
    return operation;
}

async function setItem(key: string, value: string) {
    if (Platform.OS === 'web') return AsyncStorage.setItem(key, value);
    return SecureStore.setItemAsync(key, value);
}
async function getItem(key: string): Promise<string | null> {
    if (Platform.OS === 'web') return AsyncStorage.getItem(key);
    return SecureStore.getItemAsync(key);
}
async function deleteItem(key: string) {
    if (Platform.OS === 'web') return AsyncStorage.removeItem(key);
    return SecureStore.deleteItemAsync(key);
}

export async function saveSession(token: string, user: unknown) {
    return writeSession(async () => {
        await setItem(TOKEN_KEY, token);
        await setItem(USER_KEY, JSON.stringify(user));
    });
}
export async function loadSession(): Promise<{ token: string; user: any } | null> {
    await pendingWrite.catch(() => {});
    const token = await getItem(TOKEN_KEY);
    const userRaw = await getItem(USER_KEY);
    if (!token) return null;
    try {
        return { token, user: userRaw ? JSON.parse(userRaw) : null };
    } catch {
        return { token, user: null };
    }
}
export async function clearSession() {
    return writeSession(async () => {
        await deleteItem(TOKEN_KEY);
        await deleteItem(USER_KEY);
    });
}
