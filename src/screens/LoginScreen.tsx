// Login — the first screen new users see. Hero-style to mirror the landing
// page: "Fastest Way" pill, headline with lime highlight on "Sales Agent",
// black sign-in CTA, and a trust strip at the bottom.
import React, { useState } from 'react';
import {
    KeyboardAvoidingView,
    Linking,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PrimaryButton } from '../components/PrimaryButton';
import { API_BASE_URL } from '../config';
import { useAuth } from '../auth/AuthContext';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';
import { radius, spacing } from '../theme/spacing';

export function LoginScreen() {
    const { signIn } = useAuth();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    async function onSubmit() {
        if (loading) return;
        setError(null);
        setLoading(true);
        try {
            await signIn(email.trim(), password);
            // RootNavigator swaps the stack automatically once `token` is set.
        } catch (e: any) {
            const msg =
                e?.response?.data?.error?.message ||
                e?.response?.data?.message ||
                'Login failed. Check your email and password and try again.';
            setError(msg);
        } finally {
            setLoading(false);
        }
    }

    return (
        <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
            <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >
                <ScrollView
                    contentContainerStyle={styles.scroll}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    {/* Top lime glow patch */}
                    <View style={styles.glow} />

                    {/* Brand */}
                    <View style={styles.brandRow}>
                        <View style={styles.brandChip}>
                            <Feather name="zap" size={18} color={colors.black} />
                        </View>
                        <Text style={styles.brandText}>NegosyoPro AI</Text>
                    </View>

                    {/* Eyebrow badges */}
                    <View style={styles.badges}>
                        <View style={styles.badgeDark}>
                            <Text style={styles.badgeDarkText}>Fastest Way</Text>
                        </View>
                        <View style={styles.badgeLight}>
                            <Text style={styles.badgeLightText}>to Manage Your Business</Text>
                        </View>
                    </View>

                    {/* Hero headline */}
                    <Text style={styles.title}>
                        Your AI{'‑'}Powered{'\n'}
                        <Text style={styles.titleHighlight}>Sales Agent</Text>{'\n'}
                        That Never Sleeps.
                    </Text>
                    <Text style={styles.subtitle}>
                        Sign in to check sales, take POS payments, and view orders. Open the web admin for Live Selling and Suki Loyalty.
                    </Text>

                    {/* Form card */}
                    <View style={styles.card}>
                        <Text style={styles.cardTitle}>Welcome back</Text>
                        <Text style={styles.cardSub}>Use the same email + password as the web admin.</Text>

                        {error ? (
                            <View style={styles.errorBox}>
                                <Feather name="alert-circle" size={14} color={colors.danger} style={{ marginRight: 6 }} />
                                <Text style={styles.errorText}>{error}</Text>
                            </View>
                        ) : null}

                        <Text style={styles.fieldLabel}>Email</Text>
                        <View style={styles.fieldRow}>
                            <Feather name="mail" size={16} color={colors.textFaint} style={styles.fieldIcon} />
                            <TextInput
                                style={styles.input}
                                accessibilityLabel="Email"
                                value={email}
                                onChangeText={setEmail}
                                placeholder="you@example.com"
                                placeholderTextColor={colors.placeholder}
                                autoCapitalize="none"
                                autoComplete="email"
                                keyboardType="email-address"
                                returnKeyType="next"
                            />
                        </View>

                        <Text style={styles.fieldLabel}>Password</Text>
                        <View style={styles.fieldRow}>
                            <Feather name="lock" size={16} color={colors.textFaint} style={styles.fieldIcon} />
                            <TextInput
                                style={[styles.input, { paddingRight: 44 }]}
                                accessibilityLabel="Password"
                                value={password}
                                onChangeText={setPassword}
                                placeholder="Enter your password"
                                placeholderTextColor={colors.placeholder}
                                secureTextEntry={!showPassword}
                                autoCapitalize="none"
                                returnKeyType="go"
                                onSubmitEditing={onSubmit}
                            />
                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel={showPassword ? "Hide password" : "Show password"}
                                onPress={() => setShowPassword(s => !s)}
                                hitSlop={10}
                                style={styles.eye}
                            >
                                <Feather name={showPassword ? 'eye-off' : 'eye'} size={16} color={colors.textFaint} />
                            </Pressable>
                        </View>

                        <PrimaryButton
                            label="Sign in →"
                            onPress={onSubmit}
                            loading={loading}
                            disabled={!email || !password}
                            style={{ marginTop: spacing.lg }}
                        />
                        <Pressable accessibilityRole="link" onPress={() => Linking.openURL(`${API_BASE_URL}/admin/forgot-password`).catch(() => setError('Could not open password recovery.'))} style={{ paddingVertical: spacing.md, alignItems: 'center' }}>
                            <Text style={styles.cardSub}>Forgot password?</Text>
                        </Pressable>
                        <Pressable accessibilityRole="link" onPress={() => Linking.openURL(`${API_BASE_URL}/register`).catch(() => setError('Could not open registration.'))} style={{ paddingVertical: spacing.sm, alignItems: 'center' }}>
                            <Text style={styles.cardSub}>Create an account on web</Text>
                        </Pressable>
                    </View>

                    {/* Trust strip */}
                    <View style={styles.trustStrip}>
                        <Text style={styles.trustLabel}>Trusted by Filipino MSMEs</Text>
                        <View style={styles.trustRow}>
                            <View style={styles.trustItem}>
                                <Feather name="coffee" size={14} color={colors.lime700} />
                                <Text style={styles.trustText}>Sari-sari</Text>
                            </View>
                            <View style={styles.trustItem}>
                                <Feather name="scissors" size={14} color={colors.lime700} />
                                <Text style={styles.trustText}>Salons</Text>
                            </View>
                            <View style={styles.trustItem}>
                                <Feather name="shopping-bag" size={14} color={colors.lime700} />
                                <Text style={styles.trustText}>FB Live</Text>
                            </View>
                        </View>
                    </View>

                    <Text style={styles.footerText}>
                        {API_BASE_URL.replace(/^https?:\/\//, '')}  ·  Built in the Philippines
                    </Text>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.bgFrom },
    scroll: {
        flexGrow: 1,
        padding: spacing.lg,
        paddingTop: spacing.xl,
    },

    glow: {
        position: 'absolute',
        top: -120, right: -80,
        width: 320, height: 320,
        borderRadius: 200,
        backgroundColor: colors.lime200,
        opacity: 0.55,
    },

    // Brand
    brandRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.xl },
    brandChip: {
        width: 32, height: 32, borderRadius: 9,
        backgroundColor: colors.primaryLight,
        alignItems: 'center', justifyContent: 'center',
    },
    brandText: { ...typography.h3, color: colors.text },

    // Hero badges
    badges: { flexDirection: 'row', alignSelf: 'flex-start', alignItems: 'center', gap: 0, marginBottom: spacing.lg },
    badgeDark: {
        backgroundColor: colors.black,
        paddingHorizontal: spacing.md,
        paddingVertical: 5,
        borderRadius: radius.pill,
        marginRight: -6,
        zIndex: 1,
    },
    badgeDarkText: { ...typography.small, color: colors.onCard, fontFamily: 'Raleway_700Bold' },
    badgeLight: {
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        paddingHorizontal: spacing.md,
        paddingVertical: 5,
        borderRadius: radius.pill,
    },
    badgeLightText: { ...typography.small, color: colors.text },

    // Hero text
    title: {
        ...typography.h1,
        fontSize: 32,
        lineHeight: 38,
        letterSpacing: -0.6,
        color: colors.text,
        marginBottom: spacing.sm,
    },
    titleHighlight: { color: colors.lime600 },
    subtitle: {
        ...typography.body,
        color: colors.textSoft,
        marginBottom: spacing.xl,
        lineHeight: 20,
    },

    // Form
    card: {
        backgroundColor: colors.surface,
        padding: spacing.xl,
        borderRadius: radius.xl,
        borderWidth: 1,
        borderColor: colors.border,
        shadowColor: '#000',
        shadowOpacity: 0.06,
        shadowRadius: 20,
        shadowOffset: { width: 0, height: 10 },
        elevation: 4,
    },
    cardTitle: { ...typography.h3, color: colors.text },
    cardSub: { ...typography.small, color: colors.textSoft, marginTop: 2, marginBottom: spacing.md },

    errorBox: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: colors.dangerSoft,
        borderColor: 'rgba(185,28,28,0.22)',
        borderWidth: 1,
        padding: spacing.sm,
        borderRadius: radius.sm,
        marginBottom: spacing.sm,
    },
    errorText: { ...typography.small, color: colors.danger, flex: 1 },

    fieldLabel: {
        ...typography.small,
        color: colors.text,
        marginTop: spacing.sm,
        marginBottom: 6,
        textTransform: 'uppercase',
        letterSpacing: 0.6,
        fontFamily: 'Raleway_600SemiBold',
    },
    fieldRow: { position: 'relative', justifyContent: 'center' },
    fieldIcon: { position: 'absolute', left: 14, zIndex: 1 },
    input: {
        height: 48,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.borderStrong,
        backgroundColor: colors.surface,
        paddingLeft: 40,
        paddingRight: spacing.md,
        ...typography.body,
        color: colors.text,
    },
    eye: { position: 'absolute', right: 12, padding: 4 },

    // Trust strip
    trustStrip: {
        marginTop: spacing.xl,
        alignItems: 'center',
    },
    trustLabel: { ...typography.small, color: colors.textFaint, marginBottom: spacing.sm, textTransform: 'uppercase', letterSpacing: 1 },
    trustRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.lg },
    trustItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    trustText: { ...typography.small, color: colors.text },

    footerText: {
        ...typography.small,
        color: colors.textFaint,
        textAlign: 'center',
        marginTop: spacing.xl,
        fontStyle: 'italic',
    },
});
