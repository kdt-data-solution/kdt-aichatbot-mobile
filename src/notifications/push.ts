// Expo push helpers — permission flow + token registration + tap handler.
//
// Flow:
//   1. App boots → notification handler set so foreground notifications show
//      a system banner.
//   2. User signs in → AuthContext calls `registerForPushAsync()`, gets the
//      device's ExponentPushToken, POSTs it to the backend at
//      /api/v1/admin/device-tokens.
//   3. Backend stores it in `device_tokens` for that company.
//   4. When an order/payment lands, the Order/Payment observer calls
//      ExpoPushService → Expo Push API → device buzzes.
//   5. User taps the notification → `addNotificationResponseReceivedListener`
//      hands the payload to our handler which jumps to the right screen.
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';

// Always show foreground notifications as banners + sound. Without this,
// foreground notifications are silent (Expo's default).
Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
    }),
});

/**
 * Asks permission, sets up the Android notification channel, and returns the
 * device's ExponentPushToken — or `null` if permission denied / running on
 * a simulator with no Play Services.
 */
export async function registerForPushAsync(): Promise<string | null> {
    // Emulators without Play Services can't get a real token. We still try —
    // it works on Android Studio emulators with Play Store installed.
    if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
            name: 'Default',
            importance: Notifications.AndroidImportance.MAX,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: '#84cc16',
        });
    }

    const { status: existing } = await Notifications.getPermissionsAsync();
    let finalStatus = existing;
    if (existing !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
    }
    if (finalStatus !== 'granted') return null;

    try {
        const result = await Notifications.getExpoPushTokenAsync();
        return result.data; // 'ExponentPushToken[xxxxx]'
    } catch {
        // Common on emulators without Play Services. Silent fail — push is
        // best-effort, the rest of the app keeps working.
        return null;
    }
}

export function platformLabel(): 'ios' | 'android' | 'web' {
    if (Platform.OS === 'ios') return 'ios';
    if (Platform.OS === 'android') return 'android';
    return 'web';
}

export function deviceLabel(): string | undefined {
    const parts = [Device.brand, Device.modelName].filter(Boolean);
    return parts.length ? parts.join(' ') : undefined;
}

/**
 * Subscribe to "user tapped a push notification" — returns the unsubscribe fn.
 * We use the `type` field on the notification payload to decide where to go:
 *   type='order_created'    → jump to Orders
 *   type='payment_received' → jump to Orders (could deep-link to the order)
 */
export function onNotificationTap(handler: (data: any) => void) {
    const sub = Notifications.addNotificationResponseReceivedListener((res) => {
        const data = res.notification.request.content.data ?? {};
        handler(data);
    });
    return () => sub.remove();
}
