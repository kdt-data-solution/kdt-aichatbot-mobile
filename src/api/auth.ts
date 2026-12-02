// Wraps the Laravel auth endpoints. Same endpoints the web uses:
//   - /api/v1/admin/auth/login   (existing web admin login)
//   - /api/v1/register           (public registration — same as /register page)
import { api } from './client';

export type AuthUser = {
    id: number;
    name: string;
    email: string;
    company_name?: string;
    role?: string;
    active_company_id?: number;
    active_company_name?: string;
};

export type LoginResponse = {
    token: string;
    user: AuthUser;
};

export async function login(email: string, password: string): Promise<LoginResponse> {
    const res = await api.post('/api/v1/admin/auth/login', { email, password });
    // Laravel wraps responses as { success, data: { ... } }
    return res.data.data;
}

export type RegisterPayload = {
    name: string;
    email: string;
    phone: string;
    password: string;
    password_confirmation: string;
    company_name: string;
    company_description?: string;
    agree_terms: boolean;
};

export type RegisterResponse = {
    token?: string;     // present when mail isn't configured — go straight to dashboard
    user?: AuthUser;
    message?: string;   // present when verification email is required
};

export async function register(payload: RegisterPayload): Promise<RegisterResponse> {
    const res = await api.post('/api/v1/register', payload);
    return res.data.data;
}

/** Verifies a stored token. Distinguishes rejected credentials from temporary connection failures. */
export async function verifyToken(): Promise<'valid' | 'invalid' | 'unavailable'> {
    try {
        await api.get('/api/v1/admin/tier');
        return 'valid';
    } catch (e: any) {
        return [401, 403].includes(e?.response?.status) ? 'invalid' : 'unavailable';
    }
}

/** Revoke online with a short timeout so offline sign-out still finishes. */
export async function logout(token: string, pushToken?: string | null): Promise<void> {
    const config = { timeout: 3000, headers: { Authorization: `Bearer ${token}` } };
    await Promise.allSettled([
        ...(pushToken ? [api.delete('/api/v1/admin/device-tokens', { ...config, data: { token: pushToken } })] : []),
        api.post('/api/v1/admin/auth/logout', {}, config),
    ]);
}
