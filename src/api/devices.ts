// Register / unregister this device's Expo push token with the Laravel
// backend so order/payment observers can push to it.
import { api } from './client';

export async function registerDeviceToken(token: string, platform: 'ios' | 'android' | 'web', deviceName?: string) {
    const res = await api.post('/api/v1/admin/device-tokens', {
        token,
        platform,
        device_name: deviceName,
    });
    return res.data?.data;
}

export async function unregisterDeviceToken(token: string) {
    await api.delete('/api/v1/admin/device-tokens', { data: { token } });
}
