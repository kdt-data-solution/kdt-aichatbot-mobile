// Toast system — bottom slide-in notifications used app-wide.
//
//   const toast = useToast();
//   toast.success('Order recorded', 'POS-00012 is ready to fulfill.');
//   toast.error('Could not connect', 'Check your internet.');
//   toast.info('Working…', undefined, { duration: 0 }); // sticky
//
// One toast at a time — new toasts replace the current one (with a quick
// out / in animation). Tap to dismiss; auto-dismisses after `duration` ms
// (default 3000, 0 = sticky until manually hidden).
//
// Wire once at the app root:
//   <ToastProvider><RestOfApp /></ToastProvider>
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';
import { radius, spacing } from '../theme/spacing';
import { haptic } from '../utils/haptics';

type ToastKind = 'success' | 'error' | 'info';
type IconName = keyof typeof Feather.glyphMap;

type Toast = {
    id: number;
    kind: ToastKind;
    title: string;
    body?: string;
    action?: { label: string; onPress: () => void };
    duration: number;
};

type ShowOpts = {
    body?: string;
    action?: { label: string; onPress: () => void };
    duration?: number;     // ms; 0 = sticky
};

type Ctx = {
    show: (kind: ToastKind, title: string, opts?: ShowOpts) => void;
    success: (title: string, body?: string, opts?: Omit<ShowOpts, 'body'>) => void;
    error: (title: string, body?: string, opts?: Omit<ShowOpts, 'body'>) => void;
    info: (title: string, body?: string, opts?: Omit<ShowOpts, 'body'>) => void;
    hide: () => void;
};

const ToastCtx = createContext<Ctx | undefined>(undefined);

let nextId = 1;

export function ToastProvider({ children }: { children: React.ReactNode }) {
    const [toast, setToast] = useState<Toast | null>(null);
    const translateY = useRef(new Animated.Value(120)).current;
    const opacity = useRef(new Animated.Value(0)).current;
    const dismissTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    const animateIn = useCallback(() => {
        Animated.parallel([
            Animated.timing(translateY, { toValue: 0, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
            Animated.timing(opacity,    { toValue: 1, duration: 220, useNativeDriver: true }),
        ]).start();
    }, [opacity, translateY]);

    const animateOut = useCallback((onDone?: () => void) => {
        Animated.parallel([
            Animated.timing(translateY, { toValue: 120, duration: 200, easing: Easing.in(Easing.cubic), useNativeDriver: true }),
            Animated.timing(opacity,    { toValue: 0, duration: 160, useNativeDriver: true }),
        ]).start(() => { onDone?.(); });
    }, [opacity, translateY]);

    const hide = useCallback(() => {
        if (dismissTimer.current) { clearTimeout(dismissTimer.current); dismissTimer.current = null; }
        animateOut(() => setToast(null));
    }, [animateOut]);

    const scheduleAutoDismiss = useCallback((duration: number) => {
        if (dismissTimer.current) clearTimeout(dismissTimer.current);
        if (duration > 0) {
            dismissTimer.current = setTimeout(() => {
                animateOut(() => setToast(null));
            }, duration);
        }
    }, [animateOut]);

    const show = useCallback((kind: ToastKind, title: string, opts?: ShowOpts) => {
        const next: Toast = {
            id: nextId++,
            kind,
            title,
            body: opts?.body,
            action: opts?.action,
            duration: opts?.duration ?? 3000,
        };

        // Match each toast kind to a haptic — success gets the satisfying
        // double-tap, error gets the sharp buzz, info gets a subtle selection click.
        if (kind === 'success') haptic.success();
        else if (kind === 'error') haptic.error();
        else haptic.tap();

        const present = () => {
            setToast(next);
            // Reset animation values before sliding in (Animated values are mutable refs).
            translateY.setValue(120);
            opacity.setValue(0);
            requestAnimationFrame(() => {
                animateIn();
                scheduleAutoDismiss(next.duration);
            });
        };

        if (toast) {
            // Swap: animate out, then in with new content.
            animateOut(present);
        } else {
            present();
        }
    }, [animateIn, animateOut, opacity, scheduleAutoDismiss, toast, translateY]);

    const success = useCallback((title: string, body?: string, opts?: Omit<ShowOpts, 'body'>) => show('success', title, { ...opts, body }), [show]);
    const error   = useCallback((title: string, body?: string, opts?: Omit<ShowOpts, 'body'>) => show('error',   title, { ...opts, body }), [show]);
    const info    = useCallback((title: string, body?: string, opts?: Omit<ShowOpts, 'body'>) => show('info',    title, { ...opts, body }), [show]);

    // Cleanup the dismiss timer on unmount.
    useEffect(() => () => { if (dismissTimer.current) clearTimeout(dismissTimer.current); }, []);

    return (
        <ToastCtx.Provider value={{ show, success, error, info, hide }}>
            {children}
            {toast ? (
                <ToastView toast={toast} translateY={translateY} opacity={opacity} onDismiss={hide} />
            ) : null}
        </ToastCtx.Provider>
    );
}

export function useToast(): Ctx {
    const ctx = useContext(ToastCtx);
    if (!ctx) throw new Error('useToast() called outside <ToastProvider>');
    return ctx;
}

// ── visual ──

function ToastView({ toast, translateY, opacity, onDismiss }: {
    toast: Toast;
    translateY: Animated.Value;
    opacity: Animated.Value;
    onDismiss: () => void;
}) {
    const palette = PALETTE[toast.kind];

    return (
        <SafeAreaView pointerEvents="box-none" style={styles.host} edges={['bottom']}>
            <Animated.View
                style={[
                    styles.toast,
                    { backgroundColor: palette.bg, borderColor: palette.border },
                    { transform: [{ translateY }], opacity },
                ]}
            >
                <Pressable onPress={onDismiss} style={styles.row}>
                    <View style={[styles.iconChip, { backgroundColor: palette.iconBg }]}>
                        <Feather name={palette.icon} size={14} color={palette.iconFg} />
                    </View>
                    <View style={{ flex: 1, marginLeft: spacing.sm }}>
                        <Text style={[styles.title, { color: palette.title }]} numberOfLines={2}>
                            {toast.title}
                        </Text>
                        {toast.body ? (
                            <Text style={[styles.body, { color: palette.body }]} numberOfLines={3}>
                                {toast.body}
                            </Text>
                        ) : null}
                    </View>
                    {toast.action ? (
                        <Pressable
                            onPress={() => { toast.action!.onPress(); onDismiss(); }}
                            hitSlop={8}
                            style={({ pressed }) => [styles.action, { borderColor: palette.actionBorder }, pressed && { opacity: 0.7 }]}
                        >
                            <Text style={[styles.actionText, { color: palette.actionText }]}>
                                {toast.action.label}
                            </Text>
                        </Pressable>
                    ) : (
                        <Feather name="x" size={16} color={palette.body} style={{ marginLeft: spacing.sm, opacity: 0.6 }} />
                    )}
                </Pressable>
            </Animated.View>
        </SafeAreaView>
    );
}

const PALETTE: Record<ToastKind, {
    bg: string; border: string; iconBg: string; iconFg: string; icon: IconName;
    title: string; body: string;
    actionBorder: string; actionText: string;
}> = {
    success: {
        bg: colors.lime50, border: colors.lime300,
        iconBg: colors.lime200, iconFg: colors.lime800, icon: 'check',
        title: colors.lime900, body: colors.lime800,
        actionBorder: colors.lime600, actionText: colors.lime800,
    },
    error: {
        bg: '#fef2f2', border: '#fca5a5',
        iconBg: '#fee2e2', iconFg: '#991b1b', icon: 'alert-circle',
        title: '#7f1d1d', body: '#991b1b',
        actionBorder: '#dc2626', actionText: '#991b1b',
    },
    info: {
        bg: colors.surface, border: colors.borderStrong,
        iconBg: colors.surfaceMuted, iconFg: colors.text, icon: 'info',
        title: colors.text, body: colors.textSoft,
        actionBorder: colors.borderStrong, actionText: colors.text,
    },
};

const styles = StyleSheet.create({
    host: {
        position: 'absolute',
        left: 0, right: 0, bottom: 0,
        alignItems: 'center',
        paddingHorizontal: spacing.md,
        paddingBottom: spacing.md,
        zIndex: 9999,
    },
    toast: {
        width: '100%',
        maxWidth: 520,
        borderRadius: radius.lg,
        borderWidth: 1,
        paddingVertical: spacing.sm + 2,
        paddingHorizontal: spacing.md,
        shadowColor: '#000',
        shadowOpacity: 0.12,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 8 },
        elevation: 8,
    },
    row: { flexDirection: 'row', alignItems: 'center' },
    iconChip: {
        width: 28, height: 28, borderRadius: 8,
        alignItems: 'center', justifyContent: 'center',
    },
    title: { ...typography.label, fontFamily: 'Raleway_700Bold' },
    body: { ...typography.small, marginTop: 2 },
    action: {
        paddingHorizontal: spacing.sm + 2,
        paddingVertical: 6,
        borderRadius: radius.pill,
        borderWidth: 1,
        marginLeft: spacing.sm,
    },
    actionText: { ...typography.small, fontFamily: 'Raleway_700Bold', letterSpacing: 0.4 },
});
