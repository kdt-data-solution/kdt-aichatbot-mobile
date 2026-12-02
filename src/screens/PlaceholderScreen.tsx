// Polished "coming soon" screen for modules not yet ported to mobile.
// Mirrors the landing-page card style: lime icon chip, eyebrow, headline,
// description, and a small "available on web" hint.
import React from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { API_BASE_URL } from '../config';
import { useToast } from '../components/Toast';
import { Feather } from '@expo/vector-icons';
import { ScreenContainer } from '../components/ScreenContainer';
import { typography } from '../theme/typography';
import { colors } from '../theme/colors';
import { radius, spacing } from '../theme/spacing';

type IconName = keyof typeof Feather.glyphMap;

// Mapping route title → icon so each placeholder feels distinct.
const ICONS: Record<string, IconName> = {
    Payments: 'credit-card',
    Customers: 'users',
    'Products & Inventory': 'box',
    Bookings: 'calendar',
    'Suki Loyalty': 'award',
};

export function PlaceholderScreen({ route }: any) {
    const toast = useToast();
    const title: string = route?.params?.title ?? 'Coming soon';
    const desc: string =
        route?.params?.desc ?? 'This module is queued for the next iteration.';
    const icon = ICONS[title] ?? 'clock';

    return (
        <ScreenContainer>
            <View style={styles.hero}>
                <View style={styles.iconChip}>
                    <Feather name={icon} size={28} color={colors.lime700} />
                </View>
                <View style={styles.eyebrow}>
                    <Text style={styles.eyebrowText}>AVAILABLE ON WEB</Text>
                </View>
                <Text style={styles.title}>{title}</Text>
                <Text style={styles.desc}>{desc}</Text>

                <View style={styles.checklistCard}>
                    <Text style={styles.checklistTitle}>What's already live</Text>
                    <Checklist icon="check-circle" text="Open the web admin to use this module." />
                    <Checklist icon="check-circle" text="Web admin has the full feature." />
                    <Checklist icon="clock" text="Mobile screen is in the queue." dimmed />
                </View>

                <Pressable
                    accessibilityRole="link"
                    accessibilityLabel={`Open ${title} in web admin`}
                    onPress={() => Linking.openURL(`${API_BASE_URL}/admin/${route?.params?.webModule ?? ''}`).catch(() => toast.error('Could not open web admin', 'Try again when your connection is available.'))}
                    style={({ pressed }) => [styles.webBtn, pressed && { opacity: 0.85 }]}
                >
                    <Feather name="external-link" size={14} color={colors.text} style={{ marginRight: spacing.sm }} />
                    <Text style={styles.webBtnText}>Open on web admin</Text>
                </Pressable>
            </View>
        </ScreenContainer>
    );
}

function Checklist({ icon, text, dimmed }: { icon: IconName; text: string; dimmed?: boolean }) {
    return (
        <View style={styles.checklistRow}>
            <Feather
                name={icon}
                size={14}
                color={dimmed ? colors.textFaint : colors.lime600}
                style={{ marginRight: spacing.sm }}
            />
            <Text style={[styles.checklistText, dimmed && { color: colors.textFaint }]}>{text}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    hero: { alignItems: 'center', paddingVertical: spacing.lg },
    iconChip: {
        width: 64, height: 64, borderRadius: radius.lg,
        backgroundColor: colors.lime100,
        borderWidth: 1, borderColor: colors.lime200,
        alignItems: 'center', justifyContent: 'center',
        marginBottom: spacing.lg,
    },
    eyebrow: {
        paddingHorizontal: spacing.sm + 2,
        paddingVertical: 4,
        borderRadius: radius.pill,
        backgroundColor: colors.lime100,
        borderWidth: 1, borderColor: colors.lime300,
        marginBottom: spacing.md,
    },
    eyebrowText: {
        ...typography.small,
        color: colors.lime800,
        fontFamily: 'Raleway_700Bold',
        letterSpacing: 1.2,
    },
    title: { ...typography.h1, fontSize: 28, color: colors.text, textAlign: 'center', marginBottom: spacing.sm },
    desc: { ...typography.body, color: colors.textSoft, textAlign: 'center', marginBottom: spacing.xl, paddingHorizontal: spacing.md, lineHeight: 22 },

    checklistCard: {
        width: '100%',
        backgroundColor: colors.surface,
        borderRadius: radius.lg,
        padding: spacing.lg,
        borderWidth: 1,
        borderColor: colors.border,
        gap: spacing.sm,
        marginBottom: spacing.lg,
    },
    checklistTitle: {
        ...typography.small,
        color: colors.textSoft,
        textTransform: 'uppercase',
        letterSpacing: 0.8,
        marginBottom: spacing.xs,
    },
    checklistRow: { flexDirection: 'row', alignItems: 'center' },
    checklistText: { ...typography.body, color: colors.text, flex: 1 },

    webBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: spacing.lg,
        height: 44,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.borderStrong,
        backgroundColor: colors.surface,
    },
    webBtnText: { ...typography.button, color: colors.text },
});
