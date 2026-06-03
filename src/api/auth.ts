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

/** Verifies a stored token. Returns true if the backend still accepts it. */
export async function verifyToken(): Promise<boolean> {
    try {
        await api.get('/api/v1/admin/tier');
        return true;
    } catch {
        return false;
    }
}
