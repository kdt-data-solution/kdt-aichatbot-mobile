// Payment screen — opened from POSScreen when the operator taps Charge.
// Creates the POS order and (optionally) records a payment against it in one flow.
//
// v1 keeps things minimal:
//   - pick a payment method (loaded from POS bootstrap)
//   - enter reference (e.g. GCash trace #) and notes
//   - tap Confirm → creates order, records payment, fires onDone
// File proof upload (screenshot) is intentionally deferred to v2 — adding
// expo-image-picker is a separate dependency we can wire up later.
import React, { useEffect, useRef, useState } from 'react';
import {
    Alert,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PrimaryButton } from '../components/PrimaryButton';
import { SkeletonChips } from '../components/Skeleton';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';
import { radius, spacing } from '../theme/spacing';
import {
    bootstrapPos,
    cancelPosOrder,
    CheckoutAttempt,
    CreatedOrder,
    checkoutRetryKey,
    createPosOrder,
    CreateOrderInput,
    PaymentMethod,
    recordPayment,
} from '../api/pos';

function formatPeso(n: number) {
    return '₱' + n.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

type Props = {
    attempt: CheckoutAttempt;
    items: { product_id: number; quantity: number; unit_price: number; name: string }[];
    subtotal: number;
    discount: number;
    total: number;
    promoCode?: string;
    onCancel: () => void;
    onOrderCancelled: () => void;
    onDone: (order: CreatedOrder, paid: boolean) => void;
};

export function PaymentScreen({ attempt, items, subtotal, discount, total, promoCode, onCancel, onOrderCancelled, onDone }: Props) {
    const [methods, setMethods] = useState<PaymentMethod[] | null>(null);
    const [methodId, setMethodId] = useState<number | null>(attempt.paymentInput?.payment_method_id ?? null);
    const [loadErr, setLoadErr] = useState<string | null>(null);

    const [walkinName, setWalkinName] = useState(attempt.input?.walkin_name ?? '');
    const [walkinPhone, setWalkinPhone] = useState(attempt.input?.walkin_phone ?? '');
    const [reference, setReference] = useState(attempt.paymentInput?.reference ?? '');
    const [notes, setNotes] = useState(attempt.input?.notes ?? '');
    const [submitting, setSubmitting] = useState(false);
    const [cancelling, setCancelling] = useState(false);
    const busy = useRef(false);
    const [order, setOrder] = useState(attempt.order ?? null);
    const [paymentErr, setPaymentErr] = useState<string | null>(null);
    const [uncertain, setUncertain] = useState(!!attempt.paymentInput);

    useEffect(() => {
        (async () => {
            try {
                const data = await bootstrapPos();
                setMethods(data.payment_methods ?? []);
                // Auto-select the first method to match web behavior.
                if (data.payment_methods?.length) setMethodId(attempt.paymentInput?.payment_method_id ?? data.payment_methods[0].id);
            } catch (e: any) {
                setLoadErr(e?.response?.data?.message || 'Could not load payment methods.');
                setMethods([]);
            }
        })();
    }, []);

    const selectedMethod = methods?.find((m) => m.id === methodId) ?? null;
    const canCancelOrder = !!order && Number(order.amount_paid) === 0 && !['paid', 'overpaid'].includes(order.payment_status);

    function confirmCancelOrder() {
        if (busy.current || !canCancelOrder) return;
        Alert.alert(
            'Cancel unpaid order?',
            `Cancel ${order.order_number} and return to your editable cart? Recorded or pending payments prevent cancellation.`,
            [
                { text: 'Keep order', style: 'cancel' },
                { text: 'Cancel unpaid order', style: 'destructive', onPress: cancelUnpaidOrder },
            ],
        );
    }

    async function cancelUnpaidOrder() {
        if (busy.current || !canCancelOrder) return;
        busy.current = true;
        setSubmitting(true);
        setCancelling(true);
        setPaymentErr(null);
        try {
            await cancelPosOrder(order.id);
            onOrderCancelled();
        } catch (e: any) {
            setPaymentErr(e?.response?.data?.error?.message || e?.response?.data?.message || 'Cancellation was not confirmed. Your checkout is retained; try again.');
        } finally {
            busy.current = false;
            setSubmitting(false);
            setCancelling(false);
        }
    }

    async function onConfirm() {
        if (busy.current || methods === null || loadErr) return;
        busy.current = true;
        setSubmitting(true);
        setPaymentErr(null);
        try {
            const input: CreateOrderInput = attempt.input ?? {
                items: items.map(({ product_id, quantity, unit_price }) => ({ product_id, quantity, unit_price })),
                walkin_name: walkinName.trim() || undefined,
                walkin_phone: walkinPhone.trim() || undefined,
                promo_code: promoCode,
                notes: notes.trim() || undefined,
            };
            attempt.input = input;
            const savedOrder = attempt.order ?? await createPosOrder(input, attempt.key);
            attempt.order = savedOrder;
            setOrder(savedOrder);
            if (methodId || attempt.paymentInput) {
                attempt.paymentKey ??= checkoutRetryKey();
                attempt.paymentInput ??= {
                    amount: Math.max(0, Number(savedOrder.total) - Number(savedOrder.amount_paid)),
                    payment_method_id: methodId,
                    reference: reference.trim() || undefined,
                    notes: notes.trim() || undefined,
                };
                await recordPayment(savedOrder.id, attempt.paymentInput, attempt.paymentKey);
                onDone(savedOrder, true);
            } else {
                onDone(savedOrder, false);
            }
        } catch (e: any) {
            const message = e?.response?.data?.error?.message || e?.response?.data?.message ||
                (attempt.order ? 'Payment was not confirmed. Retry this payment to check the same order safely.' : 'Order was not confirmed. Retry to check this same checkout safely.');
            if (e?.response && e.response.status >= 400 && e.response.status < 500) {
                attempt.paymentInput = undefined;
                attempt.paymentKey = undefined;
                if (!attempt.order) { attempt.input = undefined; attempt.key = checkoutRetryKey(); }
                setUncertain(false);
            } else {
                setUncertain(true);
            }
            setPaymentErr(message);
            // Stay on this order; only a confirmed payment may finish the paid flow.
        } finally {
            busy.current = false;
            setSubmitting(false);
        }
    }

    return (
        <SafeAreaView style={styles.safe} edges={['top']}>
            <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >
                {/* Header */}
                <View style={styles.head}>
                    <Pressable onPress={onCancel} disabled={submitting} accessibilityRole="button" hitSlop={12}>
                        <Text style={styles.headBack}>← Back to cart</Text>
                    </Pressable>
                    <Text style={styles.headTitle}>Record payment</Text>
                </View>

                <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxl }} keyboardShouldPersistTaps="handled">
                    {/* Total card */}
                    <View style={styles.totalCard}>
                        <Text style={styles.totalLabel}>Amount due</Text>
                        <Text style={styles.totalValue}>{formatPeso(order ? Number(order.total) - Number(order.amount_paid) : total)}</Text>
                        {order ? <Text style={styles.totalNote}>{order.order_number} · Saved order</Text> : null}
                        {discount > 0 ? (
                            <Text style={styles.totalNote}>
                                Subtotal {formatPeso(subtotal)} − discount {formatPeso(discount)}
                            </Text>
                        ) : null}
                        {promoCode ? (
                            <View style={styles.promoBadge}>
                                <Text style={styles.promoBadgeText}>PROMO {promoCode}</Text>
                            </View>
                        ) : null}
                    </View>

                    {/* Order summary */}
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Order</Text>
                        {items.map((l, i) => (
                            <View key={i} style={styles.summaryLine}>
                                <Text style={styles.summaryName} numberOfLines={1}>
                                    {l.name} {l.quantity > 1 ? `×${l.quantity}` : ''}
                                </Text>
                                <Text style={styles.summaryAmt}>{formatPeso(l.quantity * l.unit_price)}</Text>
                            </View>
                        ))}
                    </View>

                    {/* Customer (optional) */}
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Customer (optional)</Text>
                        <TextInput
                            editable={!attempt.input}
                            accessibilityLabel="Customer name"
                            value={walkinName}
                            onChangeText={setWalkinName}
                            placeholder="Walk-in name"
                            placeholderTextColor={colors.placeholder}
                            style={styles.input}
                            autoCapitalize="words"
                        />
                        <TextInput
                            editable={!attempt.input}
                            accessibilityLabel="Customer phone"
                            value={walkinPhone}
                            onChangeText={setWalkinPhone}
                            placeholder="Phone (optional)"
                            placeholderTextColor={colors.placeholder}
                            style={styles.input}
                            keyboardType="phone-pad"
                        />
                    </View>

                    {/* Payment method */}
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Payment method</Text>
                        {methods === null ? (
                            <SkeletonChips count={3} />
                        ) : methods.length === 0 ? (
                            <Text style={styles.muted}>
                                No payment methods configured. Save this order as unpaid, then record payment in web admin.
                                {loadErr ? `\n${loadErr}` : ''}
                            </Text>
                        ) : (
                            <View style={styles.methodRow}>
                                {methods.map((m) => {
                                    const active = m.id === methodId;
                                    return (
                                        <Pressable
                                            key={m.id}
                                            disabled={submitting || uncertain}
                                            accessibilityRole="radio"
                                            accessibilityState={{ selected: active }}
                                            onPress={() => setMethodId(m.id)}
                                            style={[styles.methodChip, active && styles.methodChipActive]}
                                        >
                                            <Text style={[styles.methodChipText, active && styles.methodChipTextActive]}>
                                                {m.label}
                                            </Text>
                                        </Pressable>
                                    );
                                })}
                            </View>
                        )}

                        {selectedMethod && selectedMethod.account_number ? (
                            <View style={styles.methodInfo}>
                                <Text style={styles.methodInfoText}>
                                    Send to {selectedMethod.account_name || selectedMethod.label} ·{' '}
                                    <Text style={styles.methodInfoStrong}>{selectedMethod.account_number}</Text>
                                </Text>
                            </View>
                        ) : null}

                        <TextInput
                            editable={!submitting && !uncertain}
                            accessibilityLabel="Payment reference"
                            value={reference}
                            onChangeText={setReference}
                            placeholder="Reference / trace # (e.g. GCash ref)"
                            placeholderTextColor={colors.placeholder}
                            style={styles.input}
                            autoCapitalize="characters"
                        />
                        <TextInput
                            editable={!submitting && !uncertain}
                            accessibilityLabel="Payment notes"
                            value={notes}
                            onChangeText={setNotes}
                            placeholder="Notes (optional)"
                            placeholderTextColor={colors.placeholder}
                            style={[styles.input, { height: 80, textAlignVertical: 'top', paddingTop: spacing.sm }]}
                            multiline
                        />
                    </View>
                </ScrollView>

                {/* Sticky confirm */}
                <View style={styles.footer}>
                    {paymentErr ? <Text accessibilityRole="alert" style={{ color: colors.danger, marginBottom: spacing.sm }}>{paymentErr}{order ? ` Order ${order.order_number} is retained for retry.` : ''}</Text> : null}
                    {uncertain ? <Text style={styles.muted}>Retry with the same details to confirm the previous attempt.</Text> : null}
                    <PrimaryButton
                        label={submitting ? (cancelling ? 'Cancelling…' : 'Recording…') : loadErr ? 'Payment methods unavailable' : attempt.paymentInput ? 'Retry payment' : methods?.length === 0 ? 'Save unpaid order' : order ? 'Retry payment' : `Confirm ${formatPeso(total)}`}
                        onPress={onConfirm}
                        loading={submitting}
                        disabled={items.length === 0 || methods === null || !!loadErr}
                    />
                    {canCancelOrder ? (
                        <Pressable accessibilityRole="button" onPress={confirmCancelOrder} disabled={submitting} style={{ paddingVertical: spacing.md, alignItems: 'center' }}>
                            <Text style={{ ...typography.label, color: colors.danger }}>Cancel unpaid order</Text>
                        </Pressable>
                    ) : null}
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.bgFrom },

    head: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.md,
        backgroundColor: colors.surface,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    headBack: { ...typography.label, color: colors.text },
    headTitle: { ...typography.h3, color: colors.text, flex: 1, textAlign: 'center', marginRight: 96 },

    totalCard: {
        backgroundColor: colors.black,
        borderRadius: radius.xl,
        padding: spacing.xl,
        alignItems: 'center',
        position: 'relative',
    },
    totalLabel: { ...typography.label, color: colors.primaryLight, textTransform: 'uppercase' },
    totalValue: { ...typography.h1, fontSize: 40, color: colors.onCard, marginTop: spacing.xs },
    totalNote: { ...typography.small, color: colors.onCardFaint, marginTop: spacing.sm },
    promoBadge: {
        position: 'absolute',
        top: spacing.md,
        right: spacing.md,
        backgroundColor: colors.primaryLight,
        paddingHorizontal: spacing.sm,
        paddingVertical: 4,
        borderRadius: radius.pill,
    },
    promoBadgeText: { ...typography.small, color: colors.black, fontFamily: 'Raleway_700Bold', letterSpacing: 0.5 },

    section: {
        backgroundColor: colors.surface,
        borderRadius: radius.lg,
        padding: spacing.lg,
        borderWidth: 1,
        borderColor: colors.border,
        gap: spacing.sm,
    },
    sectionTitle: { ...typography.label, color: colors.textSoft, textTransform: 'uppercase', marginBottom: spacing.xs },

    summaryLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4 },
    summaryName: { ...typography.body, color: colors.text, flex: 1, marginRight: spacing.md },
    summaryAmt: { ...typography.body, color: colors.text, fontFamily: 'Raleway_600SemiBold' },

    input: {
        height: 46,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.borderStrong,
        backgroundColor: colors.surface,
        paddingHorizontal: spacing.md,
        ...typography.body,
        color: colors.text,
    },

    methodRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
    methodChip: {
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        borderRadius: radius.pill,
        borderWidth: 1,
        borderColor: colors.borderStrong,
        backgroundColor: colors.surface,
    },
    methodChipActive: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
    methodChipText: { ...typography.button, color: colors.textSoft },
    methodChipTextActive: { color: colors.text },

    methodInfo: {
        backgroundColor: colors.lime50,
        padding: spacing.sm,
        borderRadius: radius.sm,
        borderWidth: 1,
        borderColor: colors.lime200,
    },
    methodInfoText: { ...typography.small, color: colors.lime800 },
    methodInfoStrong: { fontFamily: 'Raleway_700Bold', color: colors.lime900 },

    muted: { ...typography.small, color: colors.textFaint },

    footer: {
        padding: spacing.lg,
        backgroundColor: colors.surface,
        borderTopWidth: 1,
        borderTopColor: colors.border,
    },
});
