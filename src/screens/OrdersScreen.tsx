// Recent orders list with filter chips (All / Pending / Paid / Cancelled).
// Filters happen client-side against the already-loaded list — no extra API
// roundtrip per chip tap — so switching is instant and works offline.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { getOrders, Order } from '../api/orders';
import { ScreenContainer } from '../components/ScreenContainer';
import { ScreenHeader } from '../components/ScreenHeader';
import { SkeletonRowList } from '../components/Skeleton';
import { haptic } from '../utils/haptics';
import { useAuth } from '../auth/AuthContext';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';
import { radius, spacing } from '../theme/spacing';

type IconName = keyof typeof Feather.glyphMap;

type FilterKey = 'all' | 'pending' | 'paid' | 'cancelled';

const FILTERS: { key: FilterKey; label: string; icon: IconName }[] = [
    { key: 'all',       label: 'All',       icon: 'list' },
    { key: 'pending',   label: 'Pending',   icon: 'clock' },
    { key: 'paid',      label: 'Paid',      icon: 'check-circle' },
    { key: 'cancelled', label: 'Cancelled', icon: 'x-circle' },
];

/** Classify an order into one of our filter buckets. Payment status wins
 *  when present; otherwise fall back to the order status. */
function bucketOf(order: Order): FilterKey {
    const ps = (order.payment_status || '').toLowerCase();
    const s  = (order.status || '').toLowerCase();
    if (s === 'cancelled') return 'cancelled';
    if (ps === 'paid' || ps === 'overpaid' || (!ps && s === 'delivered')) return 'paid';
    if (ps === 'unpaid' || ps === 'partial' || s === 'pending' || s === 'confirmed' || s === 'processing') return 'pending';
    return 'all';
}

export function OrdersScreen() {
    const { user } = useAuth();
    const activeCompanyId = user?.active_company_id;
    const [orders, setOrders] = useState<Order[]>([]);
    const [refreshing, setRefreshing] = useState(false);
    const [loaded, setLoaded] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [filter, setFilter] = useState<FilterKey>('all');
    const [page, setPage] = useState(0);
    const [totalPages, setTotalPages] = useState(1);
    const [totalItems, setTotalItems] = useState(0);
    const [loadingMore, setLoadingMore] = useState(false);
    const requestSequence = useRef(0);

    async function load(more = false) {
        if (more && (loadingMore || refreshing || page >= totalPages)) return;
        const sequence = more ? requestSequence.current : ++requestSequence.current;
        setError(null);
        if (!more) setLoadingMore(false);
        more ? setLoadingMore(true) : setRefreshing(true);
        try {
            const result = await getOrders(more ? page + 1 : 1);
            if (sequence !== requestSequence.current) return;
            setOrders((previous) => more
                ? [...previous, ...result.orders.filter((order) => !previous.some((o) => o.id === order.id))]
                : result.orders);
            setPage(result.currentPage);
            setTotalPages(result.totalPages);
            setTotalItems(result.totalItems);
        } catch (e: any) {
            if (sequence !== requestSequence.current) return;
            setError(e?.response?.data?.error?.message ?? 'Could not load orders.');
        } finally {
            if (sequence === requestSequence.current) {
                setRefreshing(false);
                setLoadingMore(false);
                setLoaded(true);
            }
        }
    }

    // Focus uses the latest pagination state without reloading on every page change.
    const loadRef = useRef(load);
    loadRef.current = load;

    useEffect(() => {
        requestSequence.current++;
        setOrders([]);
        setPage(0);
        setTotalPages(1);
        setTotalItems(0);
        setLoaded(false);
        setLoadingMore(false);
        setError(null);
    }, [activeCompanyId]);

    useFocusEffect(useCallback(() => {
        loadRef.current();
        // Discard responses from a screen/workspace that is no longer visible.
        return () => { requestSequence.current++; };
    }, [activeCompanyId]));

    // Pre-compute counts per filter so chips can show "Pending (3)" badges.
    const counts = useMemo(() => {
        const c: Record<FilterKey, number> = { all: orders.length, pending: 0, paid: 0, cancelled: 0 };
        for (const o of orders) {
            const b = bucketOf(o);
            if (b !== 'all') c[b]++;
        }
        return c;
    }, [orders]);

    const visible = useMemo(
        () => filter === 'all' ? orders : orders.filter((o) => bucketOf(o) === filter),
        [orders, filter],
    );

    return (
        <ScreenContainer scroll={false}>
            <ScreenHeader
                title="Recent orders"
                subtitle="Latest sales across web, POS, and Messenger. Pull to refresh."
                eyebrow={
                    loaded
                        ? filter === 'all'
                            ? `${orders.length} OF ${totalItems} ORDERS LOADED`
                            : `${visible.length} OF ${orders.length} LOADED · ${filter.toUpperCase()}`
                        : undefined
                }
            />

            {/* Filter chip row */}
            {loaded && orders.length > 0 ? (
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={styles.chipScroll}
                    contentContainerStyle={styles.chipRow}
                >
                    {FILTERS.map((f) => {
                        const active = filter === f.key;
                        const count = counts[f.key];
                        return (
                            <Pressable
                                key={f.key}
                                onPress={() => { haptic.tap(); setFilter(f.key); }}
                                style={({ pressed }) => [
                                    styles.chip,
                                    active && styles.chipActive,
                                    pressed && !active && styles.chipPressed,
                                ]}
                            >
                                <Feather
                                    name={f.icon}
                                    size={13}
                                    color={active ? colors.black : colors.textSoft}
                                    style={{ marginRight: 6 }}
                                />
                                <Text style={[styles.chipLabel, active && styles.chipLabelActive]}>
                                    {f.label}
                                </Text>
                                <View style={[styles.countBadge, active && styles.countBadgeActive]}>
                                    <Text style={[styles.countText, active && styles.countTextActive]}>
                                        {count}
                                    </Text>
                                </View>
                            </Pressable>
                        );
                    })}
                </ScrollView>
            ) : null}

            {error ? (
                <View style={styles.errorCard}>
                    <Feather name="alert-circle" size={14} color={colors.danger} />
                    <Text style={styles.errorText}>{error}</Text>
                </View>
            ) : null}

            {!loaded ? (
                <View style={{ marginTop: spacing.sm }}>
                    <SkeletonRowList count={6} />
                </View>
            ) : (
                <FlatList
                    style={{ flex: 1 }}
                    data={visible}
                    keyExtractor={(o) => String(o.id)}
                    alwaysBounceVertical
                    overScrollMode="always"
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load()} tintColor={colors.primary} />}
                    contentContainerStyle={{ flexGrow: 1, gap: spacing.sm, paddingBottom: spacing.xxl }}
                    ListEmptyComponent={<EmptyState filter={filter} totalLoaded={orders.length} onClear={() => setFilter('all')} />}
                    ListFooterComponent={page < totalPages ? (
                        <Pressable onPress={() => load(true)} disabled={loadingMore || refreshing} style={styles.clearBtn}>
                            {loadingMore ? <ActivityIndicator color={colors.text} /> : <Text style={styles.clearBtnText}>Load more orders</Text>}
                        </Pressable>
                    ) : null}
                    renderItem={({ item }) => <OrderRow order={item} />}
                />
            )}
        </ScreenContainer>
    );
}

function EmptyState({ filter, totalLoaded, onClear }: { filter: FilterKey; totalLoaded: number; onClear: () => void }) {
    // Two distinct empty states:
    //  - "Nothing loaded at all" — show the welcoming intro
    //  - "Filter has no matches" — show a clear-filter affordance
    if (totalLoaded === 0) {
        return (
            <View style={styles.empty}>
                <View style={styles.emptyIcon}>
                    <Feather name="package" size={28} color={colors.lime700} />
                </View>
                <Text style={styles.emptyTitle}>No recent orders</Text>
                <Text style={styles.emptyBody}>
                    When sales come in from the POS, web widget, or Messenger, they'll appear here.
                </Text>
            </View>
        );
    }
    const filterLabel = FILTERS.find(f => f.key === filter)?.label.toLowerCase() ?? filter;
    return (
        <View style={styles.empty}>
            <View style={styles.emptyIcon}>
                <Feather name="filter" size={26} color={colors.lime700} />
            </View>
            <Text style={styles.emptyTitle}>No {filterLabel} orders</Text>
            <Text style={styles.emptyBody}>Try another filter, or clear it to see everything.</Text>
            <Pressable onPress={onClear} style={({ pressed }) => [styles.clearBtn, pressed && { opacity: 0.85 }]}>
                <Text style={styles.clearBtnText}>Show all orders</Text>
            </Pressable>
        </View>
    );
}

function OrderRow({ order }: { order: Order }) {
    const customer = order.customer_name || order.walkin_name || 'Guest';
    return (
        <View style={styles.row}>
            <View style={styles.iconChip}>
                <Feather name="package" size={16} color={colors.lime800} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.orderNo} numberOfLines={1}>{order.order_number}</Text>
                <Text style={styles.customer} numberOfLines={1}>{customer}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.amount}>
                    ₱{order.total.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </Text>
                <StatusPill status={order.status === 'cancelled' ? order.status : (order.payment_status || order.status)} />
            </View>
        </View>
    );
}

function StatusPill({ status }: { status: string }) {
    const key = status.toLowerCase();
    const map: Record<string, { bg: string; fg: string; label: string }> = {
        paid:       { bg: colors.lime500, fg: colors.black,   label: 'Paid' },
        overpaid:   { bg: colors.lime500, fg: colors.black,   label: 'Overpaid' },
        partial:    { bg: colors.lime200, fg: colors.lime900, label: 'Partial' },
        unpaid:     { bg: colors.lime100, fg: colors.lime800, label: 'Unpaid' },
        pending:    { bg: colors.lime100, fg: colors.lime800, label: 'Pending' },
        confirmed:  { bg: colors.lime300, fg: colors.lime900, label: 'Confirmed' },
        processing: { bg: colors.lime300, fg: colors.lime900, label: 'Processing' },
        delivered:  { bg: colors.lime500, fg: colors.black,   label: 'Delivered' },
        cancelled:  { bg: colors.border,  fg: colors.textSoft, label: 'Cancelled' },
    };
    const s = map[key] ?? { bg: colors.border, fg: colors.textSoft, label: status };
    return (
        <View style={[styles.pill, { backgroundColor: s.bg }]}>
            <Text style={[styles.pillText, { color: s.fg }]}>{s.label}</Text>
        </View>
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

    // Filter chips
    chipScroll: { marginBottom: spacing.md, marginHorizontal: -spacing.lg, flexGrow: 0 },
    chipRow: { gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: 2 },
    chip: {
        flexDirection: 'row', alignItems: 'center',
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        borderRadius: radius.pill,
        borderWidth: 1,
        borderColor: colors.borderStrong,
        backgroundColor: colors.surface,
    },
    chipPressed: { backgroundColor: colors.lime50 },
    chipActive: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
    chipLabel: { ...typography.small, color: colors.textSoft, fontFamily: 'Raleway_600SemiBold' },
    chipLabelActive: { color: colors.black, fontFamily: 'Raleway_700Bold' },
    countBadge: {
        marginLeft: 6,
        minWidth: 20,
        paddingHorizontal: 6,
        paddingVertical: 1,
        borderRadius: 10,
        backgroundColor: colors.surfaceMuted,
        alignItems: 'center', justifyContent: 'center',
    },
    countBadgeActive: { backgroundColor: colors.black },
    countText: { ...typography.small, color: colors.textSoft, fontSize: 11, fontFamily: 'Raleway_700Bold' },
    countTextActive: { color: colors.primaryLight },

    // List row
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing.md,
        backgroundColor: colors.surface,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        gap: spacing.md,
    },
    iconChip: {
        width: 36, height: 36, borderRadius: 10,
        backgroundColor: colors.lime100,
        borderWidth: 1, borderColor: colors.lime200,
        alignItems: 'center', justifyContent: 'center',
    },
    orderNo: { ...typography.body, color: colors.text, fontFamily: 'Raleway_700Bold' },
    customer: { ...typography.small, color: colors.textSoft, marginTop: 2 },
    amount: { ...typography.body, color: colors.text, fontFamily: 'Raleway_700Bold' },

    pill: { paddingHorizontal: spacing.sm, paddingVertical: 3, borderRadius: radius.pill, marginTop: 4 },
    pillText: { ...typography.small, fontFamily: 'Raleway_700Bold', letterSpacing: 0.4 },

    // Empty state
    empty: { alignItems: 'center', paddingVertical: spacing.xxl, paddingHorizontal: spacing.lg },
    emptyIcon: {
        width: 64, height: 64, borderRadius: radius.lg,
        backgroundColor: colors.lime100,
        borderWidth: 1, borderColor: colors.lime200,
        alignItems: 'center', justifyContent: 'center',
        marginBottom: spacing.md,
    },
    emptyTitle: { ...typography.h3, color: colors.text, marginBottom: 4, textTransform: 'capitalize' },
    emptyBody: { ...typography.body, color: colors.textSoft, textAlign: 'center', lineHeight: 20 },
    clearBtn: {
        marginTop: spacing.lg,
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.sm + 2,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.borderStrong,
        backgroundColor: colors.surface,
    },
    clearBtnText: { ...typography.button, color: colors.text },
});
