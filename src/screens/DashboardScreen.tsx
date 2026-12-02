// Dashboard — the operator's home screen.
// Hero black card with greeting + today's revenue, KPI tiles with icons,
// and a quick-action row that deep-links into POS / Live Selling / Orders.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useFocusEffect, useNavigation, DrawerActions } from '@react-navigation/native';
import { ScreenContainer } from '../components/ScreenContainer';
import { Stat } from '../components/Stat';
import { ScreenHeader } from '../components/ScreenHeader';
import { SkeletonStat, SkeletonStatRow } from '../components/Skeleton';
import { getDashboardStats, DashboardStats } from '../api/dashboard';
import { useAuth } from '../auth/AuthContext';
import { useResponsive } from '../hooks/useResponsive';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';
import { radius, spacing } from '../theme/spacing';

type IconName = keyof typeof Feather.glyphMap;

function timeBasedGreeting() {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 18) return 'Good afternoon';
    return 'Good evening';
}

function todayLabel() {
    return new Date().toLocaleDateString('en-PH', {
        weekday: 'long', month: 'short', day: 'numeric',
    });
}

export function DashboardScreen() {
    const { user } = useAuth();
    const { isTablet } = useResponsive();
    const navigation = useNavigation<any>();
    const [stats, setStats] = useState<DashboardStats>({});
    const [refreshing, setRefreshing] = useState(false);
    const [loaded, setLoaded] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const requestSequence = useRef(0);

    const load = useCallback(async () => {
        const sequence = ++requestSequence.current;
        setErrorMsg(null);
        setRefreshing(true);
        try {
            const result = await getDashboardStats();
            if (sequence !== requestSequence.current) return;
            setStats(result);
        } catch (e: any) {
            if (sequence !== requestSequence.current) return;
            setErrorMsg(e?.response?.data?.error?.message ?? 'Could not load stats.');
        } finally {
            if (sequence === requestSequence.current) {
                setRefreshing(false);
                setLoaded(true);
            }
        }
    }, []);

    useEffect(() => {
        requestSequence.current++;
        setStats({});
        setLoaded(false);
        setErrorMsg(null);
    }, [user?.active_company_id]);

    useFocusEffect(useCallback(() => {
        load();
        return () => { requestSequence.current++; };
    }, [user?.active_company_id, load]));

    const firstName = user?.name?.split(' ')[0] || 'there';

    const Quick: { icon: IconName; label: string; route: string }[] = [
        { icon: 'shopping-bag',     label: 'New sale',    route: 'POS' },
        { icon: 'radio',            label: 'Live selling', route: 'LiveSelling' },
        { icon: 'package',          label: 'Orders',       route: 'Orders' },
        { icon: 'message-circle',   label: 'Chats',        route: 'Conversations' },
    ];

    return (
        <ScreenContainer
            alwaysBounceVertical
            overScrollMode="always"
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} tintColor={colors.primary} />}
        >
            <ScreenHeader
                eyebrow={todayLabel()}
                title={timeBasedGreeting() + ','}
                highlight={firstName}
                subtitle="Today's snapshot — pull down to refresh."
            />

            {errorMsg ? (
                <View style={styles.errorCard}>
                    <Feather name="alert-circle" size={16} color={colors.danger} />
                    <Text style={styles.errorText}>{errorMsg}</Text>
                </View>
            ) : null}

            {/* Hero stat — monthly revenue, big and dark */}
            {loaded ? (
                <Stat
                    label="Monthly revenue"
                    value={stats.orders?.revenue_formatted ?? '₱0'}
                    hint="this month"
                    icon="trending-up"
                    trend="up"
                    accent
                />
            ) : (
                <SkeletonStat accent />
            )}

            {/* Quick actions */}
            <Text style={styles.sectionLabel}>Quick actions</Text>
            <View style={styles.quickRow}>
                {Quick.map((q) => (
                    <Pressable
                        key={q.route}
                        onPress={() => navigation.dispatch(DrawerActions.jumpTo(q.route))}
                        style={({ pressed }) => [styles.quickItem, pressed && { transform: [{ translateY: 1 }], backgroundColor: colors.lime50 }]}
                    >
                        <View style={styles.quickIcon}>
                            <Feather name={q.icon} size={18} color={colors.text} />
                        </View>
                        <Text style={styles.quickLabel}>{q.label}</Text>
                    </Pressable>
                ))}
            </View>

            {/* KPI grid */}
            <Text style={styles.sectionLabel}>Today at a glance</Text>
            {loaded ? (
                <>
                    <View style={styles.statsGrid}>
                        <Stat
                            label="Active chats"
                            value={stats.conversations?.active ?? 0}
                            hint={`${stats.conversations?.today ?? 0} today`}
                            icon="message-circle"
                        />
                        <Stat
                            label="Orders"
                            value={stats.orders?.total ?? 0}
                            hint={`${stats.orders?.pending ?? 0} pending`}
                            icon="package"
                        />
                    </View>
                    <View style={[styles.statsGrid, { marginTop: spacing.md }]}>
                        <Stat
                            label="Pending payments"
                            value={stats.payments?.pending ?? 0}
                            hint={`${stats.payments?.verified ?? 0} verified`}
                            icon="credit-card"
                        />
                        <Stat
                            label="Knowledge base"
                            value={stats.knowledge_base?.active_entries ?? 0}
                            hint={`${stats.knowledge_base?.categories ?? 0} categories`}
                            icon="book-open"
                        />
                    </View>
                </>
            ) : (
                <>
                    <SkeletonStatRow count={2} />
                    <View style={{ marginTop: spacing.md }}><SkeletonStatRow count={2} /></View>
                </>
            )}

            {isTablet ? (
                <View style={[styles.statsGrid, { marginTop: spacing.md }]}>
                    <Stat
                        label="API cost (MTD)"
                        value={`$${(stats.api_usage?.total_cost ?? 0).toFixed(4)}`}
                        hint="this month"
                        icon="zap"
                    />
                    <Stat
                        label="Live sessions"
                        value={stats.conversations?.total ?? 0}
                        hint="lifetime"
                        icon="radio"
                    />
                </View>
            ) : null}

            <View style={styles.footer}>
                <Text style={styles.footerText}>
                    Refreshes when you open this screen. Pull down to update.
                </Text>
            </View>
        </ScreenContainer>
    );
}

const styles = StyleSheet.create({
    sectionLabel: {
        ...typography.small,
        color: colors.textSoft,
        textTransform: 'uppercase',
        letterSpacing: 1,
        marginTop: spacing.xl,
        marginBottom: spacing.sm,
    },

    quickRow: { flexDirection: 'row', gap: spacing.sm },
    quickItem: {
        flex: 1,
        alignItems: 'center',
        gap: 6,
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.xs,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.lg,
        shadowColor: '#000',
        shadowOpacity: 0.04,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 2 },
        elevation: 1,
    },
    quickIcon: {
        width: 40, height: 40, borderRadius: radius.md,
        backgroundColor: colors.lime100,
        alignItems: 'center', justifyContent: 'center',
        borderWidth: 1, borderColor: colors.lime200,
    },
    quickLabel: { ...typography.small, color: colors.text, fontFamily: 'Raleway_600SemiBold' },

    statsGrid: { flexDirection: 'row', gap: spacing.md },

    errorCard: {
        flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
        backgroundColor: colors.dangerSoft,
        borderColor: 'rgba(185, 28, 28, 0.25)',
        borderWidth: 1,
        padding: spacing.md,
        borderRadius: radius.md,
        marginBottom: spacing.md,
    },
    errorText: { ...typography.small, color: colors.danger, flex: 1 },

    footer: {
        marginTop: spacing.xl,
        padding: spacing.md,
        borderRadius: radius.md,
        backgroundColor: colors.lime50,
        borderWidth: 1,
        borderColor: colors.lime200,
        alignItems: 'center',
    },
    footerText: { ...typography.small, color: colors.lime800 },
});
