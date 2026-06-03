// Single axios instance shared by every API call in the app.
// It reads the Laravel base URL from src/config.ts and attaches the bearer
// token (set by AuthContext after login) to every request.
import axios from 'axios';
import { API_BASE_URL } from '../config';

export const api = axios.create({
    baseURL: API_BASE_URL,
    timeout: 15000,
    headers: { Accept: 'application/json' },
});

/** Set or clear the bearer token used for every subsequent request. */
export function setAuthToken(token: string | null) {
    if (token) {
        api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    } else {
        delete api.defaults.headers.common['Authorization'];
    }
}
