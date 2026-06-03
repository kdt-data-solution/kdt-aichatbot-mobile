// Live-selling operator workspace — the "paper notebook, 10× faster" mobile UX.
//
// Two views in one screen (toggled by selectedSessionId):
//   - Sessions list (recent live sessions + start a new one)
//   - Workspace (header + fast-claim input + claim feed + bulk convert)
//
// Designed for the operator's reality: comments fly by, the operator types
// "Maria 25" → Enter → next. Bottom-sheet feedback keeps the input focused.
import React, { useCallback, useEffect, useState } from 'react';
import {
    Alert,
    FlatList,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { ScreenContainer } from '../components/ScreenContainer';
import { PrimaryButton } from '../components/PrimaryButton';
import { useToast } from '../components/Toast';
import { SkeletonRowList } from '../components/Skeleton';
import { useAuth } from '../auth/AuthContext';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';
import { radius, spacing } from '../theme/spacing';
import {
    addClaim,
    bulkConvert,
    createLiveSession,
    endSession,
    getLiveSession,
    LiveClaim,
    LivePlatform,
    LiveSession,
    listLiveSessions,
    startSession,
} from '../api/live';

export function LiveSellingScreen() {
    const { user } = useAuth();
    const [selectedSessionId, setSelectedSessionId] = useState<number | null>(null);

    // Drop any open workspace when the user switches business — a live
    // session belongs to one workspace, so the id from the prior workspace
    // is meaningless here.
    useEffect(() => { setSelectedSessionId(null); }, [user?.active_company_id]);

    return selectedSessionId === null ? (
        <SessionsList onPick={setSelectedSessionId} />
    ) : (
        <Workspace sessionId={selectedSessionId} onBack={() => setSelectedSessionId(null)} />
    );
}

// ────────────────────────────────────────────────────────────────────────────
// Sessions list
// ────────────────────────────────────────────────────────────────────────────

function SessionsList({ onPick }: { onPick: (id: number) => void }) {
    const toast = useToast();
    const { user } = useAuth();
    const [sessions, setSessions] = useState<LiveSession[] | null>(null);
    const [refreshing, setRefreshing] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [creating, setCreating] = useState(false);
    const [showNewForm, setShowNewForm] = useState(false);
    const [newTitle, setNewTitle] = useState('');
    const [newPlatform, setNewPlatform] = useState<LivePlatform>('facebook');

    const load = useCallback(async () => {
        try {
            setErrorMsg(null);
            const list = await listLiveSessions();
            setSessions(list);
        } catch (e: any) {
            setErrorMsg(e?.response?.data?.message || 'Failed to load sessions.');
            setSessions([]);
        }
    }, []);

    useEffect(() => { setSessions(null); load(); }, [load, user?.active_company_id]);

    async function onRefresh() {
        setRefreshing(true);
        await load();
        setRefreshing(false);
    }

    async function onCreate() {
        if (!newTitle.trim()) {
            toast.error('Title required', 'Give the session a title (e.g. "Friday FB Live").');
            return;
        }
        setCreating(true);
        try {
            const s = await createLiveSession({ title: newTitle.trim(), platform: newPlatform });
            setNewTitle('');
            setShowNewForm(false);
            await startSession(s.id);
            onPick(s.id);
        } catch (e: any) {
            toast.error('Could not create session', e?.response?.data?.message || 'Try again.');
        } finally {
            setCreating(false);
        }
    }

    return (
        <ScreenContainer scroll={false}>
            <ScrollView
                contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl }}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
                keyboardShouldPersistTaps="handled"
            >
                <Text style={styles.h1}>Live selling</Text>
                <Text style={styles.subtle}>Your notebook, 10× faster. Type claims as comments fly by.</Text>

                {errorMsg ? <Text style={styles.error}>{errorMsg}</Text> : null}

                {!showNewForm ? (
                    <PrimaryButton
                        label="+ Start new live session"
                        onPress={() => setShowNewForm(true)}
                        style={{ marginTop: spacing.lg }}
                    />
                ) : (
                    <View style={styles.newCard}>
                        <Text style={styles.cardTitle}>New session</Text>
                        <Text style={styles.label}>Title</Text>
                        <TextInput
                            value={newTitle}
                            onChangeText={setNewTitle}
                            placeholder="e.g. Friday FB Live"
                            placeholderTextColor={colors.placeholder}
                            style={styles.input}
                            autoFocus
                        />
                        <Text style={styles.label}>Platform</Text>
                        <View style={styles.platformRow}>
                            {(['facebook', 'tiktok', 'instagram', 'other'] as LivePlatform[]).map((p) => {
                                const active = p === newPlatform;
                                return (
                                    <Pressable
                                        key={p}
                                        onPress={() => setNewPlatform(p)}
                                        style={[styles.chip, active && styles.chipActive]}
                                    >
                                        <Text style={[styles.chipText, active && styles.chipTextActive]}>
                                            {p === 'facebook' ? 'Facebook' : p === 'tiktok' ? 'TikTok' : p === 'instagram' ? 'Instagram' : 'Other'}
                                        </Text>
                                    </Pressable>
                                );
                            })}
                        </View>
                        <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md }}>
                            <PrimaryButton
                                label="Cancel"
                                onPress={() => { setShowNewForm(false); setNewTitle(''); }}
                                variant="outline"
                                style={{ flex: 1 }}
                            />
                            <PrimaryButton
                                label={creating ? 'Starting…' : 'Start session'}
                                onPress={onCreate}
                                loading={creating}
                                style={{ flex: 1 }}
                            />
                        </View>
                    </View>
                )}

                <Text style={[styles.label, { marginTop: spacing.xl, marginBottom: spacing.sm }]}>Recent sessions</Text>

                {sessions === null ? (
                    <SkeletonRowList count={3} />
                ) : sessions.length === 0 ? (
                    <View style={styles.emptyCard}>
                        <Text style={styles.emptyTitle}>No sessions yet.</Text>
                        <Text style={styles.emptyBody}>Start one above — sessions live for as long as you need.</Text>
                    </View>
                ) : (
                    sessions.map((s) => (
                        <Pressable key={s.id} onPress={() => onPick(s.id)} style={styles.sessionRow}>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.sessionTitle}>{s.title}</Text>
                                <Text style={styles.sessionMeta}>
                                    {s.platform_label} · {s.claims_count} claim{s.claims_count === 1 ? '' : 's'}
                                </Text>
                            </View>
                            <StatusPill status={s.status} />
                        </Pressable>
                    ))
                )}
            </ScrollView>
        </ScreenContainer>
    );
}

// ────────────────────────────────────────────────────────────────────────────
// Workspace (active session)
// ────────────────────────────────────────────────────────────────────────────

function Workspace({ sessionId, onBack }: { sessionId: number; onBack: () => void }) {
    const toast = useToast();
    const [session, setSession] = useState<LiveSession | null>(null);
    const [claims, setClaims] = useState<LiveClaim[]>([]);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    // Single-row input — operator types "Maria 25" or "Maria 25 2"
    const [entry, setEntry] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const load = useCallback(async () => {
        try {
            setErrorMsg(null);
            const detail = await getLiveSession(sessionId);
            setSession(detail.session);
            setClaims(detail.claims);
        } catch (e: any) {
            setErrorMsg(e?.response?.data?.message || 'Failed to load session.');
        } finally {
            setLoading(false);
        }
    }, [sessionId]);

    useEffect(() => { load(); }, [load]);

    // Light polling so claims added via web/extension appear here within a few
    // seconds. Reverb broadcasting would be more efficient but requires more
    // setup; polling is fine for the operator workspace.
    useEffect(() => {
        if (session?.status !== 'active') return;
        const t = setInterval(load, 5000);
        return () => clearInterval(t);
    }, [session?.status, load]);

    async function onSubmit() {
        const raw = entry.trim();
        if (!raw) return;
        // Split on first whitespace → name + rest. "Maria 25" → name="Maria", body="25".
        const idx = raw.search(/\s/);
        const name = idx === -1 ? raw : raw.slice(0, idx).trim();
        const body = idx === -1 ? '' : raw.slice(idx + 1).trim();
        if (!body) {
            toast.error('Add the code', 'Type "Maria 25" — name then the product code.');
            return;
        }
        setSubmitting(true);
        try {
            const res = await addClaim(sessionId, { author_name: name, body });
            setEntry('');
            const newClaims = res.created.items;
            if (newClaims.length > 0) {
                setClaims((prev) => [...newClaims, ...prev]);
                const c = newClaims[0];
                toast.success(`${c.customer_name} claimed ${c.product_name}`, c.quantity > 1 ? `Quantity ${c.quantity}` : undefined, { duration: 2200 });
            } else {
                toast.info('Comment saved', 'No product matched — set product manually if needed.');
                load(); // pull comment-only updates
            }
        } catch (e: any) {
            toast.error('Could not add claim', e?.response?.data?.message || 'Try again.');
        } finally {
            setSubmitting(false);
        }
    }

    async function onEnd() {
        if (!session) return;
        Alert.alert('End session?', `"${session.title}" will be marked ended.`, [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'End',
                style: 'destructive',
                onPress: async () => {
                    try {
                        const s = await endSession(sessionId);
                        setSession(s);
                        toast.success('Session ended', s.title);
                    } catch (e: any) {
                        toast.error('Could not end', e?.response?.data?.message || 'Try again.');
                    }
                },
            },
        ]);
    }

    async function onBulkConvert() {
        Alert.alert('Convert all claims?', 'Pending claims with a matched product become draft orders.', [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Convert',
                onPress: async () => {
                    try {
                        const r = await bulkConvert(sessionId);
                        toast.success(
                            `${r.created} order${r.created === 1 ? '' : 's'} created`,
                            r.skipped ? `${r.skipped} skipped — missing product or already converted.` : undefined,
                        );
                        load();
                    } catch (e: any) {
                        toast.error('Could not convert', e?.response?.data?.message || 'Try again.');
                    }
                },
            },
        ]);
    }

    if (loading) {
        return (
            <ScreenContainer>
                <View style={{ gap: spacing.md, paddingTop: spacing.md }}>
                    <SkeletonRowList count={4} />
                </View>
            </ScreenContainer>
        );
    }

    return (
        <ScreenContainer scroll={false} contentPadding={false}>
            <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >
                {/* Header */}
                <View style={styles.workspaceHead}>
                    <Pressable onPress={onBack} hitSlop={12} style={styles.backBtn}>
                        <Text style={styles.backText}>← Sessions</Text>
                    </Pressable>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.workspaceTitle} numberOfLines={1}>{session?.title}</Text>
                        <Text style={styles.workspaceMeta}>
                            {session?.platform_label} · {claims.length} claim{claims.length === 1 ? '' : 's'}
                        </Text>
                    </View>
                    {session?.status === 'active' ? (
                        <Pressable onPress={onEnd} style={[styles.headBtn, styles.headBtnGhost]}>
                            <Text style={styles.headBtnGhostText}>End</Text>
                        </Pressable>
                    ) : (
                        <StatusPill status={session?.status ?? 'ended'} />
                    )}
                </View>

                {/* Fast-claim input */}
                <View style={styles.entryCard}>
                    <Text style={styles.entryHint}>
                        Type <Text style={styles.entryHintCode}>Maria 25</Text> or <Text style={styles.entryHintCode}>John 26 2</Text>
                    </Text>
                    <View style={styles.entryRow}>
                        <TextInput
                            value={entry}
                            onChangeText={setEntry}
                            placeholder="name code [qty]"
                            placeholderTextColor={colors.placeholder}
                            style={styles.entryInput}
                            autoCorrect={false}
                            autoCapitalize="words"
                            onSubmitEditing={onSubmit}
                            returnKeyType="send"
                            blurOnSubmit={false}
                            editable={session?.status !== 'ended'}
                        />
                        <PrimaryButton
                            label={submitting ? '…' : 'Add'}
                            onPress={onSubmit}
                            loading={submitting}
                            disabled={!entry.trim() || session?.status === 'ended'}
                            style={{ paddingHorizontal: spacing.lg, height: 48 }}
                        />
                    </View>
                </View>

                {errorMsg ? <Text style={[styles.error, { marginHorizontal: spacing.lg }]}>{errorMsg}</Text> : null}

                {/* Claim feed */}
                <View style={styles.feedHead}>
                    <Text style={styles.feedHeadTitle}>Claim feed</Text>
                    {claims.some((c) => c.status === 'pending' && c.product_id && !c.order_id) ? (
                        <Pressable onPress={onBulkConvert} hitSlop={8}>
                            <Text style={styles.feedAction}>Convert all →</Text>
                        </Pressable>
                    ) : null}
                </View>

                <FlatList
                    data={claims}
                    keyExtractor={(c) => String(c.id)}
                    contentContainerStyle={{ padding: spacing.lg, paddingTop: 0, paddingBottom: spacing.xxl }}
                    refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={colors.primary} />}
                    ListEmptyComponent={
                        <View style={styles.emptyCard}>
                            <Text style={styles.emptyTitle}>No claims yet.</Text>
                            <Text style={styles.emptyBody}>Type a name + code above — claims appear here in real time.</Text>
                        </View>
                    }
                    renderItem={({ item }) => <ClaimRow claim={item} />}
                />
            </KeyboardAvoidingView>
        </ScreenContainer>
    );
}

function ClaimRow({ claim }: { claim: LiveClaim }) {
    const isOrdered = !!claim.order_id;
    const unmatched = !claim.product_id;
    return (
        <View style={[styles.claimRow, isOrdered && styles.claimRowOrdered, unmatched && styles.claimRowUnmatched]}>
            <View style={{ flex: 1 }}>
                <Text style={styles.claimCustomer}>{claim.customer_name}</Text>
                <Text style={styles.claimProduct} numberOfLines={1}>
                    {claim.product_name}
                    {claim.quantity > 1 ? ` ×${claim.quantity}` : ''}
                </Text>
                {claim.order_number ? (
                    <Text style={styles.claimOrder}>Order {claim.order_number}</Text>
                ) : null}
            </View>
            <View style={styles.claimRight}>
                {claim.line_total !== null ? (
                    <Text style={styles.claimTotal}>₱{claim.line_total.toFixed(2)}</Text>
                ) : null}
                <ClaimStatusPill status={claim.status} />
            </View>
        </View>
    );
}

function StatusPill({ status }: { status: LiveSession['status'] }) {
    const label = status === 'active' ? 'LIVE' : status === 'scheduled' ? 'Scheduled' : 'Ended';
    const bg = status === 'active' ? colors.lime400 : status === 'scheduled' ? colors.lime100 : colors.border;
    const fg = status === 'active' ? colors.lime900 : status === 'scheduled' ? colors.lime800 : colors.textSoft;
    return (
        <View style={[styles.pill, { backgroundColor: bg }]}>
            <Text style={[styles.pillText, { color: fg }]}>{label}</Text>
        </View>
    );
}

function ClaimStatusPill({ status }: { status: LiveClaim['status'] }) {
    const map: Record<LiveClaim['status'], { label: string; bg: string; fg: string }> = {
        pending:   { label: 'Pending',   bg: colors.lime100, fg: colors.lime800 },
        contacted: { label: 'Contacted', bg: colors.lime200, fg: colors.lime900 },
        reserved:  { label: 'Reserved',  bg: colors.lime300, fg: colors.lime900 },
        paid:      { label: 'Paid',      bg: colors.lime500, fg: colors.black },
        cancelled: { label: 'Cancelled', bg: colors.border, fg: colors.textSoft },
        expired:   { label: 'Expired',   bg: colors.border, fg: colors.textSoft },
    };
    const s = map[status];
    return (
        <View style={[styles.pill, { backgroundColor: s.bg }]}>
            <Text style={[styles.pillText, { color: s.fg }]}>{s.label}</Text>
        </View>
    );
}

// ────────────────────────────────────────────────────────────────────────────
// Styles
// ────────────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },

    h1: { ...typography.h1, color: colors.text },
    subtle: { ...typography.body, color: colors.textSoft, marginTop: spacing.xs },

    error: { ...typography.small, color: colors.danger, marginTop: spacing.sm },

    label: { ...typography.label, color: colors.text, marginBottom: spacing.xs, textTransform: 'uppercase' },

    // New-session form
    newCard: {
        marginTop: spacing.lg,
        backgroundColor: colors.surface,
        borderRadius: radius.lg,
        padding: spacing.lg,
        borderWidth: 1,
        borderColor: colors.border,
    },
    cardTitle: { ...typography.h3, color: colors.text, marginBottom: spacing.md },
    input: {
        height: 46,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.borderStrong,
        backgroundColor: colors.surface,
        paddingHorizontal: spacing.md,
        ...typography.body,
        color: colors.text,
        marginBottom: spacing.md,
    },
    platformRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
    chip: {
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        borderRadius: radius.pill,
        borderWidth: 1,
        borderColor: colors.borderStrong,
        backgroundColor: colors.surface,
    },
    chipActive: { backgroundColor: colors.black, borderColor: colors.black },
    chipText: { ...typography.small, color: colors.textSoft },
    chipTextActive: { color: colors.primaryLight },

    // Session row
    sessionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.lg,
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.md,
        marginBottom: spacing.sm,
    },
    sessionTitle: { ...typography.h3, color: colors.text },
    sessionMeta: { ...typography.small, color: colors.textFaint, marginTop: 2 },

    emptyCard: {
        backgroundColor: colors.surface,
        borderRadius: radius.lg,
        padding: spacing.xl,
        borderWidth: 1,
        borderColor: colors.border,
        alignItems: 'center',
    },
    emptyTitle: { ...typography.h3, color: colors.text },
    emptyBody: { ...typography.body, color: colors.textSoft, textAlign: 'center', marginTop: spacing.xs },

    // Workspace
    workspaceHead: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.md,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
        backgroundColor: colors.surface,
    },
    backBtn: { paddingVertical: 4 },
    backText: { ...typography.label, color: colors.text },
    workspaceTitle: { ...typography.h3, color: colors.text },
    workspaceMeta: { ...typography.small, color: colors.textFaint, marginTop: 2 },
    headBtn: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.md },
    headBtnGhost: { borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.surface },
    headBtnGhostText: { ...typography.button, color: colors.text },

    // Entry card
    entryCard: {
        padding: spacing.lg,
        backgroundColor: colors.lime50,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    entryHint: { ...typography.small, color: colors.textSoft, marginBottom: spacing.sm },
    entryHintCode: {
        fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace' }),
        color: colors.lime800,
        backgroundColor: colors.lime200,
        paddingHorizontal: 4,
        borderRadius: 4,
    },
    entryRow: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center' },
    entryInput: {
        flex: 1,
        height: 48,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.borderStrong,
        backgroundColor: colors.surface,
        paddingHorizontal: spacing.md,
        fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace' }),
        fontSize: 15,
        color: colors.text,
    },

    feedHead: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: spacing.lg, paddingVertical: spacing.md,
    },
    feedHeadTitle: { ...typography.label, color: colors.textSoft, textTransform: 'uppercase' },
    feedAction: { ...typography.label, color: colors.lime700 },

    claimRow: {
        flexDirection: 'row', alignItems: 'center', gap: spacing.md,
        backgroundColor: colors.surface,
        borderWidth: 1, borderColor: colors.border,
        borderRadius: radius.lg,
        paddingHorizontal: spacing.lg, paddingVertical: spacing.md,
        marginBottom: spacing.sm,
    },
    claimRowOrdered: { borderColor: colors.lime400, backgroundColor: colors.lime50 },
    claimRowUnmatched: { borderColor: '#fde68a', backgroundColor: '#fffbeb' },
    claimCustomer: { ...typography.h3, color: colors.text },
    claimProduct: { ...typography.body, color: colors.textSoft, marginTop: 2 },
    claimOrder: { ...typography.small, color: colors.lime700, marginTop: 2 },
    claimRight: { alignItems: 'flex-end', gap: spacing.xs },
    claimTotal: { ...typography.h3, color: colors.text },

    pill: { paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: radius.pill },
    pillText: { ...typography.small, fontFamily: 'Raleway_700Bold', letterSpacing: 0.5 },
});
