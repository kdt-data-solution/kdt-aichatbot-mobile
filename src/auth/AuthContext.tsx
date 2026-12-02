// Provides the current user + workspaces + login/logout to every screen via
// React Context. The workspaces concept lives here because it's effectively
// part of the session — every API call is implicitly scoped to the active
// workspace, and switching workspaces requires re-fetching all loaded data.
//
// In any screen you can do:
//     const { user, activeWorkspace, workspaces, switchWorkspace } = useAuth();
import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { setAuthToken } from '../api/client';
import { login as apiLogin, register as apiRegister, RegisterPayload, verifyToken, logout as apiLogout } from '../api/auth';
import { registerDeviceToken } from '../api/devices';
import { listWorkspaces, switchWorkspace as apiSwitchWorkspace, Workspace } from '../api/workspaces';
import { registerForPushAsync, platformLabel, deviceLabel } from '../notifications/push';
import { saveSession, loadSession, clearSession } from './storage';

type User = {
    id: number;
    name: string;
    email: string;
    company_name?: string;
    role?: string;
    active_company_id?: number;
    active_company_name?: string;
};

type SignUpResult = { signedIn: boolean; message?: string };

type AuthState = {
    user: User | null;
    token: string | null;
    isLoading: boolean;

    // Multi-workspace
    workspaces: Workspace[];
    activeWorkspace: Workspace | null;
    /** Switch the active workspace. Re-fetches the list afterward and
     *  updates the user record. Callers should reload their own screen
     *  data after this resolves (Dashboard / Orders / POS etc). */
    switchWorkspace: (workspaceId: number) => Promise<void>;
    /** Pull the workspace list from the server again. */
    refreshWorkspaces: () => Promise<void>;

    signIn: (email: string, password: string) => Promise<void>;
    signUp: (payload: RegisterPayload) => Promise<SignUpResult>;
    signOut: () => Promise<void>;
};

const AuthCtx = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [token, setToken] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
    // Track the Expo push token registered with the backend so we can
    // unregister it precisely on sign-out.
    const tokenRef = useRef<string | null>(null);
    const pushTokenRef = useRef<string | null>(null);

    // Register this device for push notifications. Fire-and-forget — never
    // blocks the sign-in flow; if push fails (no Play Services on emulator,
    // permission denied, network blip) we silently move on.
    async function registerThisDevice() {
        try {
            const expoToken = await registerForPushAsync();
            if (!expoToken) return;
            await registerDeviceToken(expoToken, platformLabel(), deviceLabel());
            pushTokenRef.current = expoToken;
        } catch {
            /* push is best-effort */
        }
    }

    async function refreshWorkspaces() {
        try {
            const { workspaces: ws, active_company_id } = await listWorkspaces();
            setWorkspaces(ws);
            setUser((prev) => prev
                ? {
                    ...prev,
                    active_company_id,
                    active_company_name: ws.find((w) => w.id === active_company_id)?.name ?? prev.active_company_name,
                    role: ws.find((w) => w.id === active_company_id)?.role === 'owner' ? 'admin' : (ws.find((w) => w.id === active_company_id)?.role ?? prev.role),
                }
                : prev,
            );
        } catch { /* tolerate failure — UI can fall back to cached state */ }
    }

    // On first mount: try to load any saved token + user from secure storage.
    // If found, verify it's still valid against the backend.
    useEffect(() => {
        (async () => {
            try {
                const saved = await loadSession();
                if (saved) {
                    setAuthToken(saved.token);
                    const validity = await verifyToken();
                    if (validity !== 'invalid') {
                        // A network outage does not revoke a valid cached session.
                        tokenRef.current = saved.token;
                        setUser(saved.user);
                        setToken(saved.token);
                        refreshWorkspaces();
                        if (validity === 'valid') registerThisDevice();
                    } else {
                        setAuthToken(null);
                        await clearSession();
                    }
                }
            } finally {
                setIsLoading(false);
            }
        })().catch(() => { setAuthToken(null); });
    }, []);

    async function signIn(email: string, password: string) {
        const res = await apiLogin(email, password);
        const { token: newToken, user: newUser } = res;
        tokenRef.current = newToken;
        setAuthToken(newToken);
        await saveSession(newToken, newUser);
        setToken(newToken);
        setUser(newUser);
        // The login response already carries workspaces, but we re-fetch to
        // get a normalized list (and the server-confirmed is_active flag).
        refreshWorkspaces();
        registerThisDevice();
    }

    async function signUp(payload: RegisterPayload): Promise<SignUpResult> {
        const res = await apiRegister(payload);
        if (res.token && res.user) {
            tokenRef.current = res.token;
            setAuthToken(res.token);
            await saveSession(res.token, res.user);
            setToken(res.token);
            setUser(res.user);
            refreshWorkspaces();
            registerThisDevice();
            return { signedIn: true };
        }
        return {
            signedIn: false,
            message: res.message || 'Account created. Please check your email to verify, then sign in.',
        };
    }

    async function signOut() {
        const oldToken = tokenRef.current;
        const oldPushToken = pushTokenRef.current;
        tokenRef.current = null;
        pushTokenRef.current = null;
        setAuthToken(null);
        setToken(null);
        setUser(null);
        setWorkspaces([]);
        await Promise.allSettled([
            clearSession(),
            ...(oldToken ? [apiLogout(oldToken, oldPushToken)] : []),
        ]);
    }

    async function switchWorkspace(workspaceId: number) {
        const { active_company_id, workspace } = await apiSwitchWorkspace(workspaceId);
        // Optimistically update the local state so screens that call useAuth()
        // re-render against the new active workspace immediately.
        setWorkspaces((prev) =>
            prev.map((w) => ({ ...w, is_active: w.id === active_company_id })),
        );
        setUser((prev) => prev
            ? { ...prev, active_company_id, active_company_name: workspace.name, role: workspace.role === 'owner' ? 'admin' : workspace.role }
            : prev,
        );
    }

    useEffect(() => {
        if (token && user) saveSession(token, user).catch(() => {});
    }, [token, user]);

    const activeWorkspace = workspaces.find((w) => w.is_active) ?? null;

    return (
        <AuthCtx.Provider
            value={{
                user,
                token,
                isLoading,
                workspaces,
                activeWorkspace,
                switchWorkspace,
                refreshWorkspaces,
                signIn,
                signUp,
                signOut,
            }}
        >
            {children}
        </AuthCtx.Provider>
    );
}

export function useAuth(): AuthState {
    const ctx = useContext(AuthCtx);
    if (!ctx) throw new Error('useAuth() called outside <AuthProvider>');
    return ctx;
}
