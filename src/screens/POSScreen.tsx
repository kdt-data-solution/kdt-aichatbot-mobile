// POS Terminal — the most layout-sensitive screen in the app.
//
// Layout strategy:
//   Phone (< 600 dp shorter edge)  → single column with a tab switcher
//                                   (Catalog ↔ Order). Cart total + Charge
//                                   button always pinned at the bottom.
//   Tablet (>= 600 dp shorter edge)→ two-column split: catalog on the left,
//                                   order panel on the right. Charge stays
//                                   at the bottom of the order column.
//
// Charge → opens the PaymentScreen overlay which creates the order + records
// the payment via /api/v1/admin/pos/orders + /api/v1/admin/pos/orders/:id/payments.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
    FlatList,
    Pressable,
    RefreshControl,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, DrawerActions } from '@react-navigation/native';
import { listProducts, lookupPromo, Product, Promo, CheckoutAttempt, CreatedOrder, checkoutRetryKey } from '../api/pos';
import { useResponsive } from '../hooks/useResponsive';
import { PrimaryButton } from '../components/PrimaryButton';
import { useToast } from '../components/Toast';
import { SkeletonTileGrid } from '../components/Skeleton';
import { haptic } from '../utils/haptics';
import { useAuth } from '../auth/AuthContext';
import { PaymentScreen } from './PaymentScreen';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';
import { radius, spacing } from '../theme/spacing';

type Line = { product: Product; qty: number };

const LOW_STOCK_THRESHOLD = 5;

function formatPeso(n: number) {
    return '₱' + n.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/** Classify a product's stock level for badge rendering. */
function stockLevel(p: Product): 'out' | 'low' | 'ok' | 'untracked' {
    if (p.track_stock === false || p.stock_quantity == null) return 'untracked';
    if (p.stock_quantity <= 0) return 'out';
    if (p.stock_quantity < LOW_STOCK_THRESHOLD) return 'low';
    return 'ok';
}

export function POSScreen() {
    const { isPhone, width } = useResponsive();
    const navigation = useNavigation<any>();
    const toast = useToast();
    const { user } = useAuth();
    const [products, setProducts] = useState<Product[]>([]);
    const [refreshing, setRefreshing] = useState(false);
    const [loaded, setLoaded] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [search, setSearch] = useState('');
    const [cart, setCart] = useState<Line[]>([]);
    const [tab, setTab] = useState<'catalog' | 'order'>('catalog');

    // Promo
    const [promoCode, setPromoCode] = useState('');
    const [appliedPromo, setAppliedPromo] = useState<Promo | null>(null);
    const [promoDiscount, setPromoDiscount] = useState(0);
    const [promoErr, setPromoErr] = useState<string | null>(null);
    const [applyingPromo, setApplyingPromo] = useState(false);

    // Payment overlay
    const [paymentOpen, setPaymentOpen] = useState(false);
    const checkout = useRef<CheckoutAttempt>({ key: checkoutRetryKey() });
    function cartLocked() {
        if (!checkout.current.input) return false;
        toast.info('Checkout in progress', 'Resume payment to resolve the saved order before changing this cart.');
        return true;
    }

    async function load() {
        setError(null);
        setRefreshing(true);
        try {
            setProducts(await listProducts());
        } catch (e: any) {
            setError(e?.response?.data?.error?.message ?? 'Could not load products.');
        } finally {
            setRefreshing(false);
            setLoaded(true);
        }
    }

    useEffect(() => { setLoaded(false); setPaymentOpen(false); checkout.current = { key: checkoutRetryKey() }; setCart([]); clearPromo(); load(); }, [user?.active_company_id]); // eslint-disable-line react-hooks/exhaustive-deps

    function addToCart(p: Product) {
        if (cartLocked() || stockLevel(p) === 'out') return;
        const quantity = cart.find(l => l.product.id === p.id)?.qty ?? 0;
        if (p.track_stock && quantity + 1 > Number(p.stock_quantity)) { toast.info('Stock limit reached'); return; }
        haptic.add();
        setCart(prev => {
            const existing = prev.find(l => l.product.id === p.id);
            if (existing) return prev.map(l => (l.product.id === p.id ? { ...l, qty: l.qty + 1 } : l));
            return [...prev, { product: p, qty: 1 }];
        });
    }
    function removeLine(id: number) {
        if (cartLocked()) return;
        haptic.tap();
        setCart(prev => prev.filter(l => l.product.id !== id));
    }
    function bumpQty(id: number, delta: number) {
        if (cartLocked()) return;
        const line = cart.find(l => l.product.id === id);
        if (line?.product.track_stock && line.qty + delta > Number(line.product.stock_quantity)) { toast.info('Stock limit reached'); return; }
        haptic.tap();
        setCart(prev =>
            prev.map(l => (l.product.id === id ? { ...l, qty: Math.max(0, l.qty + delta) } : l))
                .filter(l => l.qty > 0),
        );
    }
    function clearCart() {
        if (cartLocked()) return;
        checkout.current = { key: checkoutRetryKey() };
        setCart([]);
        clearPromo();
    }

    const subtotal = useMemo(
        () => cart.reduce((sum, l) => sum + Number(l.product.price || 0) * l.qty, 0),
        [cart],
    );
    const total = Math.max(0, subtotal - promoDiscount);
    const itemCount = cart.reduce((c, l) => c + l.qty, 0);

    // Re-validate the applied promo when the cart subtotal changes (e.g. min_subtotal).
    useEffect(() => {
        if (!appliedPromo) return;
        // If cart has shrunk to 0, clear.
        if (subtotal <= 0) { clearPromo(); return; }
        // Otherwise recompute discount client-side using the promo's own type.
        // (For exact server-side validation we'd re-call /lookup; the client compute
        // is close enough for display and the server re-validates on order create.)
        let next = appliedPromo.discount_type === 'percent'
            ? subtotal * (appliedPromo.discount_value / 100)
            : appliedPromo.discount_value;
        if (appliedPromo.max_discount && next > appliedPromo.max_discount) next = appliedPromo.max_discount;
        if (appliedPromo.min_subtotal && subtotal < appliedPromo.min_subtotal) {
            setPromoErr(`Promo needs a minimum subtotal of ${formatPeso(appliedPromo.min_subtotal)}.`);
            setPromoDiscount(0);
            return;
        }
        setPromoErr(null);
        setPromoDiscount(Math.min(next, subtotal));
    }, [subtotal, appliedPromo]);

    async function onApplyPromo() {
        if (cartLocked()) return;
        const code = promoCode.trim();
        if (!code) return;
        if (subtotal <= 0) { setPromoErr('Add items to the cart first.'); return; }
        setApplyingPromo(true);
        setPromoErr(null);
        try {
            const { promo, discount } = await lookupPromo(code, subtotal);
            setAppliedPromo(promo);
            setPromoDiscount(discount);
        } catch (e: any) {
            setPromoErr(e?.response?.data?.error?.message || 'Could not apply this promo.');
            setAppliedPromo(null);
            setPromoDiscount(0);
        } finally {
            setApplyingPromo(false);
        }
    }
    function clearPromo() {
        if (cartLocked()) return;
        setAppliedPromo(null);
        setPromoCode('');
        setPromoDiscount(0);
        setPromoErr(null);
    }

    function onChargePressed() {
        if (cart.length === 0) return;
        haptic.add();
        setPaymentOpen(true);
    }

    function onPaymentDone(order: CreatedOrder, paid: boolean) {
        setPaymentOpen(false);
        checkout.current = { key: checkoutRetryKey() };
        clearCart();
        load();
        const opts = { action: { label: 'View', onPress: () => navigation.dispatch(DrawerActions.jumpTo('Orders')) } };
        if (paid) toast.success('Payment recorded', `${order.order_number} · ${formatPeso(Number(order.total))}`, opts);
        else toast.info('Unpaid order saved', `${order.order_number} · Payment still due`, opts);
    }

    // Decide tile column count. The wider the screen, the more columns.
    const tileCols = width >= 1100 ? 5 : width >= 800 ? 4 : width >= 540 ? 3 : 2;

    // Client-side filter — searches name + SKU, case-insensitive. Fast enough
    // for a few hundred SKUs which is realistic for a small business.
    const visibleProducts = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return products;
        return products.filter(
            (p) =>
                p.name.toLowerCase().includes(q) ||
                (p.sku ?? '').toLowerCase().includes(q),
        );
    }, [products, search]);

    // Payment overlay short-circuits everything else.
    if (paymentOpen) {
        return (
            <PaymentScreen
                attempt={checkout.current}
                items={cart.map(l => ({
                    product_id: l.product.id,
                    quantity: l.qty,
                    unit_price: Number(l.product.price || 0),
                    name: l.product.name,
                }))}
                subtotal={subtotal}
                discount={promoDiscount}
                total={total}
                promoCode={appliedPromo?.code}
                onCancel={() => setPaymentOpen(false)}
                onOrderCancelled={() => {
                    checkout.current = { key: checkoutRetryKey() };
                    setPaymentOpen(false);
                    toast.info('Unpaid order cancelled', 'Your original cart is ready to edit.');
                }}
                onDone={onPaymentDone}
            />
        );
    }

    // ---- Catalog column ----
    const Catalog = (
        <View style={{ flex: 1 }}>
            <View style={styles.catalogHead}>
                <View>
                    <Text style={styles.sectionTitle}>Catalog</Text>
                    <Text style={styles.sectionSub}>
                        {loaded ? (
                            search
                                ? `${visibleProducts.length} of ${products.length} match "${search}"`
                                : 'Tap a tile to add it to the order.'
                        ) : 'Loading products…'}
                    </Text>
                </View>
            </View>

            {/* Search input */}
            {loaded && products.length > 0 ? (
                <View style={styles.searchRow}>
                    <Feather name="search" size={16} color={colors.textFaint} style={styles.searchIcon} />
                    <TextInput
                        value={search}
                        onChangeText={setSearch}
                        placeholder="Search products by name or SKU"
                        placeholderTextColor={colors.placeholder}
                        style={styles.searchInput}
                        autoCorrect={false}
                        autoCapitalize="none"
                        returnKeyType="search"
                    />
                    {search ? (
                        <Pressable onPress={() => setSearch('')} hitSlop={10} style={styles.searchClear}>
                            <Feather name="x" size={16} color={colors.textSoft} />
                        </Pressable>
                    ) : null}
                </View>
            ) : null}

            {error ? <Text style={styles.errorText}>{error}</Text> : null}
            {!loaded ? (
                <SkeletonTileGrid count={tileCols * 3} cols={tileCols} />
            ) : (
                <FlatList
                    key={`cols-${tileCols}`} /* force re-layout on rotation */
                    data={visibleProducts}
                    keyExtractor={(p) => String(p.id)}
                    numColumns={tileCols}
                    columnWrapperStyle={tileCols > 1 ? { gap: spacing.sm } : undefined}
                    contentContainerStyle={{ gap: spacing.sm, paddingBottom: spacing.xl }}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} tintColor={colors.primary} />}
                    keyboardShouldPersistTaps="handled"
                    renderItem={({ item }) => (
                        <ProductTile
                            product={item}
                            multiCol={tileCols > 1}
                            onPress={() => addToCart(item)}
                        />
                    )}
                    ListEmptyComponent={
                        products.length === 0 ? (
                            <View style={styles.emptyState}>
                                <View style={styles.emptyIcon}>
                                    <Feather name="package" size={26} color={colors.lime700} />
                                </View>
                                <Text style={styles.emptyTitle}>No products yet</Text>
                                <Text style={styles.emptyBody}>
                                    Add some in the web admin, or pull down to refresh.
                                </Text>
                            </View>
                        ) : (
                            <View style={styles.emptyState}>
                                <View style={styles.emptyIcon}>
                                    <Feather name="search" size={24} color={colors.lime700} />
                                </View>
                                <Text style={styles.emptyTitle}>No matches</Text>
                                <Text style={styles.emptyBody}>
                                    Nothing matches "{search}". Try a shorter or different term.
                                </Text>
                                <Pressable onPress={() => setSearch('')} style={({ pressed }) => [styles.emptyClearBtn, pressed && { opacity: 0.85 }]}>
                                    <Text style={styles.emptyClearText}>Clear search</Text>
                                </Pressable>
                            </View>
                        )
                    }
                />
            )}
        </View>
    );

    // ---- Order column ----
    const Order = (
        <View style={{ flex: 1 }}>
            <View style={styles.orderHeader}>
                <View>
                    <Text style={styles.sectionTitle}>Order</Text>
                    <Text style={styles.sectionSub}>{itemCount} {itemCount === 1 ? 'item' : 'items'}</Text>
                </View>
                {cart.length > 0 ? (
                    <Pressable onPress={clearCart} hitSlop={8}><Text style={styles.clearBtn}>Clear</Text></Pressable>
                ) : null}
            </View>
            <FlatList
                data={cart}
                keyExtractor={(l) => String(l.product.id)}
                contentContainerStyle={{ paddingBottom: spacing.md, gap: spacing.sm }}
                ListEmptyComponent={<Text style={styles.emptyText}>Tap a tile in the catalog to add it.</Text>}
                renderItem={({ item }) => (
                    <View style={styles.line}>
                        <View style={{ flex: 1, minWidth: 0 }}>
                            <Text style={styles.lineName} numberOfLines={1}>{item.product.name}</Text>
                            <Text style={styles.linePrice}>
                                {formatPeso(Number(item.product.price))} × {item.qty} = {formatPeso(Number(item.product.price) * item.qty)}
                            </Text>
                        </View>
                        <View style={styles.qtyBox}>
                            <Pressable onPress={() => bumpQty(item.product.id, -1)} style={styles.qtyBtn}>
                                <Text style={styles.qtyBtnText}>−</Text>
                            </Pressable>
                            <Text style={styles.qtyValue}>{item.qty}</Text>
                            <Pressable onPress={() => bumpQty(item.product.id, +1)} style={styles.qtyBtn}>
                                <Text style={styles.qtyBtnText}>+</Text>
                            </Pressable>
                        </View>
                        <Pressable onPress={() => removeLine(item.product.id)} hitSlop={8}>
                            <Text style={styles.removeX}>✕</Text>
                        </Pressable>
                    </View>
                )}
            />

            {/* Promo input */}
            {cart.length > 0 ? (
                <View style={styles.promoBox}>
                    {!appliedPromo ? (
                        <View style={styles.promoRow}>
                            <TextInput
                                value={promoCode}
                                onChangeText={setPromoCode}
                                placeholder="Promo code"
                                placeholderTextColor={colors.placeholder}
                                autoCapitalize="characters"
                                autoCorrect={false}
                                style={styles.promoInput}
                            />
                            <Pressable onPress={onApplyPromo} disabled={!promoCode.trim() || applyingPromo} style={styles.promoBtn}>
                                <Text style={styles.promoBtnText}>{applyingPromo ? '…' : 'Apply'}</Text>
                            </Pressable>
                        </View>
                    ) : (
                        <View style={styles.promoApplied}>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.promoAppliedCode}>{appliedPromo.code}</Text>
                                <Text style={styles.promoAppliedSummary}>{appliedPromo.summary}</Text>
                            </View>
                            <Text style={styles.promoAppliedAmt}>−{formatPeso(promoDiscount)}</Text>
                            <Pressable onPress={clearPromo} hitSlop={8}>
                                <Text style={styles.removeX}>✕</Text>
                            </Pressable>
                        </View>
                    )}
                    {promoErr ? <Text style={styles.promoErr}>{promoErr}</Text> : null}
                </View>
            ) : null}

            {/* Totals */}
            {promoDiscount > 0 ? (
                <View style={styles.subtotalRow}>
                    <Text style={styles.subtotalLabel}>Subtotal</Text>
                    <Text style={styles.subtotalValue}>{formatPeso(subtotal)}</Text>
                </View>
            ) : null}
            <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Total</Text>
                <Text style={styles.totalValue}>{formatPeso(total)}</Text>
            </View>
            <PrimaryButton
                label={checkout.current.input ? 'Resume payment' : `Charge ${formatPeso(total)}`}
                disabled={user?.role === 'viewer' || cart.length === 0}
                onPress={onChargePressed}
                style={{ marginTop: spacing.sm }}
            />
        </View>
    );

    // ---- Layout: phone vs tablet ----
    if (isPhone) {
        return (
            <SafeAreaView style={styles.safe} edges={['top']}>
                <View style={styles.tabsRow}>
                    <Pressable onPress={() => setTab('catalog')} style={[styles.tabBtn, tab === 'catalog' && styles.tabBtnActive]}>
                        <Text style={[styles.tabText, tab === 'catalog' && styles.tabTextActive]}>Catalog</Text>
                    </Pressable>
                    <Pressable onPress={() => setTab('order')} style={[styles.tabBtn, tab === 'order' && styles.tabBtnActive]}>
                        <Text style={[styles.tabText, tab === 'order' && styles.tabTextActive]}>
                            Order {itemCount > 0 ? `(${itemCount})` : ''}
                        </Text>
                    </Pressable>
                </View>
                <View style={{ flex: 1, padding: spacing.lg }}>{tab === 'catalog' ? Catalog : Order}</View>
            </SafeAreaView>
        );
    }

    // Tablet: two columns side by side.
    return (
        <SafeAreaView style={styles.safe} edges={['top']}>
            <View style={styles.split}>
                <View style={[styles.column, { flex: 1.4 }]}>{Catalog}</View>
                <View style={[styles.column, styles.columnRight, { flex: 1 }]}>{Order}</View>
            </View>
        </SafeAreaView>
    );
}

// ---- Product tile ----
function ProductTile({ product, multiCol, onPress }: { product: Product; multiCol: boolean; onPress: () => void }) {
    const lvl = stockLevel(product);
    const out = lvl === 'out';
    const low = lvl === 'low';
    return (
        <Pressable
            onPress={out ? undefined : onPress}
            disabled={out}
            style={({ pressed }) => [
                styles.tile,
                multiCol && { flex: 1 },
                low && styles.tileLow,
                out && styles.tileOut,
                pressed && !out && { opacity: 0.8, transform: [{ translateY: 1 }] },
            ]}
        >
            {(low || out) ? (
                <View style={[styles.stockBadge, out ? styles.stockBadgeOut : styles.stockBadgeLow]}>
                    <Text style={[styles.stockBadgeText, out ? styles.stockBadgeTextOut : styles.stockBadgeTextLow]}>
                        {out ? 'OUT OF STOCK' : 'LOW STOCK'}
                    </Text>
                </View>
            ) : null}
            <Text style={[styles.tileName, out && styles.tileNameOut]} numberOfLines={2}>{product.name}</Text>
            <Text style={[styles.tilePrice, out && styles.tilePriceOut]}>
                {formatPeso(Number(product.price))}
            </Text>
            {product.stock_quantity != null ? (
                <Text style={[styles.tileStock, low && styles.tileStockLow, out && styles.tileStockOut]}>
                    {product.stock_quantity}{product.unit ? ' ' + product.unit : ''} left
                </Text>
            ) : null}
        </Pressable>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.bgFrom },
    sectionTitle: { ...typography.h2, color: colors.text },
    sectionSub: { ...typography.body, color: colors.textSoft, marginBottom: spacing.sm },
    errorText: { ...typography.small, color: colors.danger, marginBottom: spacing.sm },
    emptyText: { ...typography.body, color: colors.textFaint, padding: spacing.xl, textAlign: 'center' },

    catalogHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },

    // Search row
    searchRow: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.borderStrong,
        borderRadius: radius.md,
        paddingLeft: spacing.md,
        marginBottom: spacing.sm,
        height: 44,
    },
    searchIcon: { marginRight: 8 },
    searchInput: {
        flex: 1,
        ...typography.body,
        color: colors.text,
        paddingVertical: 0,
        height: '100%',
    },
    searchClear: { padding: 8, marginRight: 4 },

    // Tile grid
    tile: {
        backgroundColor: colors.surface,
        borderColor: colors.border,
        borderWidth: 1,
        borderRadius: radius.md,
        padding: spacing.md,
        minHeight: 78,
        justifyContent: 'space-between',
        shadowColor: '#000',
        shadowOpacity: 0.04,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 2 },
        elevation: 1,
        position: 'relative',
    },
    tileLow: { borderColor: '#fbbf24', backgroundColor: '#fffbeb' },
    tileOut: { borderColor: colors.border, backgroundColor: colors.surfaceMuted, opacity: 0.7 },
    tileName: { ...typography.label, color: colors.text, marginTop: 2 },
    tileNameOut: { color: colors.textFaint },
    tilePrice: { ...typography.h3, color: colors.primaryDeep, marginTop: spacing.xs },
    tilePriceOut: { color: colors.textFaint },
    tileStock: { ...typography.small, color: colors.textFaint, marginTop: 2 },
    tileStockLow: { color: '#92400e', fontFamily: 'Raleway_700Bold' },
    tileStockOut: { color: colors.danger, fontFamily: 'Raleway_700Bold' },

    // Stock badge (overlay)
    stockBadge: {
        position: 'absolute',
        top: 6, right: 6,
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: radius.pill,
        borderWidth: 1,
    },
    stockBadgeLow: { backgroundColor: '#fef3c7', borderColor: '#fbbf24' },
    stockBadgeOut: { backgroundColor: colors.dangerSoft, borderColor: 'rgba(185,28,28,0.35)' },
    stockBadgeText: { fontSize: 9, fontFamily: 'Raleway_700Bold', letterSpacing: 0.6 },
    stockBadgeTextLow: { color: '#92400e' },
    stockBadgeTextOut: { color: colors.danger },

    // Branded empty states for the search no-results / no-products screens
    emptyState: { alignItems: 'center', paddingVertical: spacing.xl, paddingHorizontal: spacing.lg },
    emptyIcon: {
        width: 56, height: 56, borderRadius: radius.lg,
        backgroundColor: colors.lime100,
        borderWidth: 1, borderColor: colors.lime200,
        alignItems: 'center', justifyContent: 'center',
        marginBottom: spacing.md,
    },
    emptyTitle: { ...typography.h3, color: colors.text, marginBottom: 4 },
    emptyBody: { ...typography.body, color: colors.textSoft, textAlign: 'center', lineHeight: 20 },
    emptyClearBtn: {
        marginTop: spacing.md,
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.sm + 2,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.borderStrong,
        backgroundColor: colors.surface,
    },
    emptyClearText: { ...typography.button, color: colors.text },

    // Order list
    orderHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    clearBtn: { ...typography.label, color: colors.primaryDeep },
    line: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        padding: spacing.sm,
        backgroundColor: colors.surface,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
    },
    lineName: { ...typography.body, color: colors.text, fontFamily: 'Raleway_600SemiBold' },
    linePrice: { ...typography.small, color: colors.textSoft },
    qtyBox: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    qtyBtn: {
        width: 30,
        height: 30,
        borderRadius: radius.sm,
        backgroundColor: colors.primaryIce,
        alignItems: 'center',
        justifyContent: 'center',
    },
    qtyBtnText: { ...typography.h3, color: colors.primaryDeep, lineHeight: 22 },
    qtyValue: { ...typography.body, color: colors.text, minWidth: 18, textAlign: 'center' },
    removeX: { ...typography.body, color: colors.textFaint, paddingHorizontal: spacing.xs },

    // Promo
    promoBox: { marginTop: spacing.sm, gap: spacing.xs },
    promoRow: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center' },
    promoInput: {
        flex: 1,
        height: 42,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.borderStrong,
        backgroundColor: colors.surface,
        paddingHorizontal: spacing.md,
        ...typography.body,
        color: colors.text,
    },
    promoBtn: {
        paddingHorizontal: spacing.lg,
        height: 42,
        borderRadius: radius.md,
        backgroundColor: colors.primaryLight,
        alignItems: 'center',
        justifyContent: 'center',
    },
    promoBtnText: { ...typography.button, color: colors.text },
    promoApplied: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        backgroundColor: colors.lime50,
        borderColor: colors.lime300,
        borderWidth: 1,
        borderRadius: radius.md,
        padding: spacing.sm,
    },
    promoAppliedCode: { ...typography.label, color: colors.lime900, fontFamily: 'Raleway_700Bold' },
    promoAppliedSummary: { ...typography.small, color: colors.lime700, marginTop: 2 },
    promoAppliedAmt: { ...typography.h3, color: colors.lime800 },
    promoErr: { ...typography.small, color: colors.danger, marginTop: spacing.xs },

    subtotalRow: {
        flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between',
        paddingTop: spacing.sm,
    },
    subtotalLabel: { ...typography.body, color: colors.textSoft },
    subtotalValue: { ...typography.body, color: colors.textSoft },

    totalRow: {
        flexDirection: 'row',
        alignItems: 'baseline',
        justifyContent: 'space-between',
        paddingTop: spacing.md,
        borderTopWidth: 1,
        borderTopColor: colors.border,
    },
    totalLabel: { ...typography.h3, color: colors.text },
    totalValue: { ...typography.h1, color: colors.text },

    // Phone tabs
    tabsRow: {
        flexDirection: 'row',
        padding: spacing.md,
        gap: spacing.sm,
        backgroundColor: colors.surface,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    tabBtn: {
        flex: 1,
        padding: spacing.md,
        borderRadius: radius.md,
        backgroundColor: colors.surfaceMuted,
        alignItems: 'center',
    },
    tabBtnActive: { backgroundColor: colors.primaryLight },
    tabText: { ...typography.button, color: colors.textSoft },
    tabTextActive: { color: colors.text },

    // Tablet split
    split: { flex: 1, flexDirection: 'row' },
    column: { flex: 1, padding: spacing.lg },
    columnRight: { borderLeftWidth: 1, borderLeftColor: colors.border, backgroundColor: 'rgba(255,255,255,0.55)' },
});
