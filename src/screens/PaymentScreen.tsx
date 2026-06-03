// Payment screen — opened from POSScreen when the operator taps Charge.
// Creates the POS order and (optionally) records a payment against it in one flow.
//
// v1 keeps things minimal:
//   - pick a payment method (loaded from POS bootstrap)
//   - enter reference (e.g. GCash trace #) and notes
//   - tap Confirm → creates order, records payment, fires onDone
// File proof upload (screenshot) is intentionally deferred to v2 — adding
// expo-image-picker is a separate dependency we can wire up later.
import React, { useEffect, useState } from 'react';
import {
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
import { useToast } from '../components/Toast';
import { SkeletonChips } from '../components/Skeleton';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';
import { radius, spacing } from '../theme/spacing';
import {
    bootstrapPos,
    createPosOrder,
    CreateOrderInput,
    PaymentMethod,
    recordPayment,
} from '../api/pos';

function formatPeso(n: number) {
    return '₱' + n.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

type Props = {
    items: { product_id: number; quantity: number; unit_price: number; name: string }[];
    subtotal: number;
    discount: number;
    total: number;
    promoCode?: string;
    onCancel: () => void;
    onDone: (orderNumber: string) => void;
};

export function PaymentScreen({ items, subtotal, discount, total, promoCode, onCancel, onDone }: Props) {
    const toast = useToast();
    const [methods, setMethods] = useState<PaymentMethod[] | null>(null);
    const [methodId, setMethodId] = useState<number | null>(null);
    const [loadErr, setLoadErr] = useState<string | null>(null);

    const [walkinName, setWalkinName] = useState('');
    const [walkinPhone, setWalkinPhone] = useState('');
    const [reference, setReference] = useState('');
    const [notes, setNotes] = useState('');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        (async () => {
            try {
                const data = await bootstrapPos();
                setMethods(data.payment_methods ?? []);
                // Auto-select the first method to match web behavior.
                if (data.payment_methods?.length) setMethodId(data.payment_methods[0].id);
            } catch (e: any) {
                setLoadErr(e?.response?.data?.message || 'Could not load payment methods.');
                setMethods([]);
            }
        })();
    }, []);

    const selectedMethod = methods?.find((m) => m.id === methodId) ?? null;

    async function onConfirm() {
        if (submitting) return;
        setSubmitting(true);
        try {
            const input: CreateOrderInput = {
                items: items.map(({ product_id, quantity, unit_price }) => ({ product_id, quantity, unit_price })),
                walkin_name: walkinName.trim() || undefined,
                walkin_phone: walkinPhone.trim() || undefined,
                promo_code: promoCode,
                notes: notes.trim() || undefined,
            };
            const order = await createPosOrder(input);

            if (methodId || selectedMethod) {
                try {
                    await recordPayment(order.id, {
                        amount: total,
                        payment_method_id: methodId ?? undefined,
                        method: !methodId ? 'Cash' : undefined,
                        reference: reference.trim() || undefined,
                        notes: notes.trim() || undefined,
                    });
                } catch (e: any) {
                    // Order succeeded but payment record failed — surface but don't roll back.
                    toast.error(
                        'Order created — payment not recorded',
                        e?.response?.data?.error?.message ||
                            'You can record this payment manually from the Orders screen.',
                        { duration: 5000 },
                    );
                }
            }
            onDone(order.order_number);
        } catch (e: any) {
            toast.error('Could not create order', e?.response?.data?.error?.message || 'Try again.');
        } finally {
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
                    <Pressable onPress={onCancel} hitSlop={12}>
                        <Text style={styles.headBack}>← Back to cart</Text>
                    </Pressable>
                    <Text style={styles.headTitle}>Record payment</Text>
                </View>

                <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxl }} keyboardShouldPersistTaps="handled">
                    {/* Total card */}
                    <View style={styles.totalCard}>
                        <Text style={styles.totalLabel}>Amount due</Text>
                        <Text style={styles.totalValue}>{formatPeso(total)}</Text>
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
                            value={walkinName}
                            onChangeText={setWalkinName}
                            placeholder="Walk-in name"
                            placeholderTextColor={colors.placeholder}
                            style={styles.input}
                            autoCapitalize="words"
                        />
                        <TextInput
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
                                No payment methods configured. The order will be created as unpaid — record the payment later.
                                {loadErr ? `\n${loadErr}` : ''}
                            </Text>
                        ) : (
                            <View style={styles.methodRow}>
                                {methods.map((m) => {
                                    const active = m.id === methodId;
                                    return (
                                        <Pressable
                                            key={m.id}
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
                            value={reference}
                            onChangeText={setReference}
                            placeholder="Reference / trace # (e.g. GCash ref)"
                            placeholderTextColor={colors.placeholder}
                            style={styles.input}
                            autoCapitalize="characters"
                        />
                        <TextInput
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
                    <PrimaryButton
                        label={submitting ? 'Recording…' : `Confirm ${formatPeso(total)}`}
                        onPress={onConfirm}
                        loading={submitting}
                        disabled={items.length === 0}
                    />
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
