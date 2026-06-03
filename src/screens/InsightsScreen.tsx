// Customer insights — VIP / at-risk / new-this-month KPI tiles.
import React, { useEffect, useState } from 'react';
import { RefreshControl, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { api } from '../api/client';
import { ScreenContainer } from '../components/ScreenContainer';
import { ScreenHeader } from '../components/ScreenHeader';
import { Stat } from '../components/Stat';
import { SkeletonStatRow } from '../components/Skeleton';
import { useAuth } from '../auth/AuthContext';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';
import { radius, spacing } from '../theme/spacing';

type Insights = {
    vip_count?: number;
    at_risk_count?: number;
    new_this_month?: number;
};

export function InsightsScreen() {
    const { user } = useAuth();
    const [data, setData] = useState<Insights>({});
    const [refreshing, setRefreshing] = useState(false);
    const [loaded, setLoaded] = useState(false);
    const [error, setError] = useState<string | null>(null);

    async function load() {
        setError(null);
        setRefreshing(true);
        try {
            const res = await api.get('/api/v1/admin/insights/dashboard');
            setData(res.data?.data ?? {});
        } catch (e: any) {
            setError(e?.response?.data?.error?.message ?? 'Could not load insights.');
        } finally {
            setRefreshing(false);
            setLoaded(true);
        }
    }

    useEffect(() => { setLoaded(false); load(); }, [user?.active_company_id]);

    return (
        <ScreenContainer
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} tintColor={colors.primary} />}
        >
            <ScreenHeader
                eyebrow="CUSTOMERS"
                title="Customer"
                highlight="Insights"
                subtitle="Auto-segmented from order history. Pull down to refresh."
            />

            {error ? (
                <View style={styles.errorCard}>
                    <Feather name="alert-circle" size={14} color={colors.danger} />
                    <Text style={styles.errorText}>{error}</Text>
                </View>
            ) : null}

            {!loaded ? (
                <>
                    <SkeletonStatRow count={2} />
                    <View style={{ marginTop: spacing.md }}><SkeletonStatRow count={1} /></View>
                </>
            ) : (
                <>
                    <View style={styles.grid}>
                        <Stat
                            label="VIP customers"
                            value={data.vip_count ?? 0}
                            hint="Top by lifetime value"
                            icon="award"
                        />
                        <Stat
                            label="At-risk"
                            value={data.at_risk_count ?? 0}
                            hint="Time to re-engage"
                            icon="alert-triangle"
                            trend="down"
                        />
                    </View>
                    <View style={[styles.grid, { marginTop: spacing.md }]}>
                        <Stat
                            label="New this month"
                            value={data.new_this_month ?? 0}
                            hint="First-time buyers"
                            icon="user-plus"
                            trend="up"
                        />
                    </View>
                </>
            )}
        </ScreenContainer>
    );
}

const styles = StyleSheet.create({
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
    grid: { flexDirection: 'row', gap: spacing.md },
});
