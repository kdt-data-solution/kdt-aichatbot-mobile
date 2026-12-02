// Custom drawer content. Three sections, top to bottom:
//   1. Black brand header with the OWNER's name + email + a tappable
//      "active workspace" chip that opens the workspace switcher modal.
//   2. Navigation items grouped by section.
//   3. Bottom sign-out button.
//
// The workspace switcher lists every workspace the user belongs to, lets
// them switch, and offers "+ New workspace" to create one.
import React, { useState } from 'react';
import {
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { DrawerContentScrollView, DrawerContentComponentProps } from '@react-navigation/drawer';
import { Feather } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../auth/AuthContext';
import { createWorkspace } from '../api/workspaces';
import { useToast } from '../components/Toast';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';
import { radius, spacing } from '../theme/spacing';

type IconName = keyof typeof Feather.glyphMap;

type Item = { route: string; label: string; icon: IconName };
type Section = { title: string; items: Item[] };

const SECTIONS: Section[] = [
    {
        title: 'Operations',
        items: [
            { route: 'Dashboard',     label: 'Dashboard',         icon: 'grid' },
            { route: 'POS',           label: 'POS Terminal',      icon: 'shopping-bag' },
            { route: 'Orders',        label: 'Orders',            icon: 'package' },
            { route: 'LiveSelling',   label: 'Live Selling',      icon: 'radio' },
            { route: 'Conversations', label: 'Conversations',     icon: 'message-circle' },
            { route: 'Payments',      label: 'Payments',          icon: 'credit-card' },
        ],
    },
    {
        title: 'Catalog & Customers',
        items: [
            { route: 'Inventory', label: 'Inventory',         icon: 'box' },
            { route: 'Customers', label: 'Customers',         icon: 'users' },
            { route: 'Insights',  label: 'Customer Insights', icon: 'trending-up' },
            { route: 'Bookings',  label: 'Bookings',          icon: 'calendar' },
            { route: 'Suki',      label: 'Suki Loyalty',      icon: 'award' },
        ],
    },
];

export function DrawerContent(props: DrawerContentComponentProps) {
    const { user, signOut, workspaces, activeWorkspace, switchWorkspace, refreshWorkspaces } = useAuth();
    const [switcherOpen, setSwitcherOpen] = useState(false);
    const currentRoute = props.state.routes[props.state.index]?.name;

    const initials =
        (user?.name || '?')
            .split(/\s+/)
            .map(s => s[0])
            .filter(Boolean)
            .slice(0, 2)
            .join('')
            .toUpperCase();

    const workspaceLabel = activeWorkspace?.name ?? user?.active_company_name ?? user?.company_name ?? 'Workspace';

    return (
        <View style={styles.drawer}>
            {/* Black brand header */}
            <SafeAreaView style={styles.headerSafe} edges={['top']}>
                <View style={styles.header}>
                    <View style={styles.brandRow}>
                        <View style={styles.brandChip}>
                            <Feather name="zap" size={18} color={colors.black} />
                        </View>
                        <View style={{ flex: 1, marginLeft: spacing.md }}>
                            <Text style={styles.brandName}>NegosyoPro</Text>
                            <Text style={styles.brandSub}>AI Sales OS</Text>
                        </View>
                    </View>

                    {/* Owner identity */}
                    <View style={styles.userRow}>
                        <View style={styles.avatar}>
                            <Text style={styles.avatarText}>{initials}</Text>
                        </View>
                        <View style={{ flex: 1, marginLeft: spacing.sm, minWidth: 0 }}>
                            <Text style={styles.userName} numberOfLines={1}>
                                {user?.name || 'Welcome'}
                            </Text>
                            {user?.email ? (
                                <Text style={styles.userEmail} numberOfLines={1}>{user.email}</Text>
                            ) : null}
                        </View>
                    </View>

                    {/* Workspace switcher chip — tap to open modal */}
                    <Pressable
                        onPress={() => { refreshWorkspaces(); setSwitcherOpen(true); }}
                        style={({ pressed }) => [styles.workspaceChip, pressed && { opacity: 0.85 }]}
                    >
                        <Feather name="briefcase" size={14} color={colors.lime400} />
                        <View style={{ flex: 1, marginLeft: spacing.sm, minWidth: 0 }}>
                            <Text style={styles.workspaceLabel}>WORKSPACE</Text>
                            <Text style={styles.workspaceName} numberOfLines={1}>{workspaceLabel}</Text>
                        </View>
                        <Feather name="chevron-down" size={16} color={colors.lime300} />
                    </Pressable>
                </View>
            </SafeAreaView>

            {/* Body — sections */}
            <DrawerContentScrollView
                {...props}
                contentContainerStyle={styles.body}
                showsVerticalScrollIndicator={false}
            >
                {SECTIONS.map((section) => (
                    <View key={section.title} style={styles.section}>
                        <Text style={styles.sectionTitle}>{section.title}</Text>
                        {section.items.map((item) => {
                            const active = item.route === currentRoute;
                            return (
                                <Pressable
                                    key={item.route}
                                    onPress={() => props.navigation.navigate(item.route as never)}
                                    style={({ pressed }) => [
                                        styles.itemRow,
                                        active && styles.itemRowActive,
                                        pressed && !active && styles.itemRowPressed,
                                    ]}
                                >
                                    {active ? <View style={styles.activeBar} /> : null}
                                    <Feather
                                        name={item.icon}
                                        size={18}
                                        color={active ? colors.black : colors.textSoft}
                                        style={{ marginRight: spacing.md }}
                                    />
                                    <Text style={[styles.itemLabel, active && styles.itemLabelActive]}>
                                        {item.label}
                                    </Text>
                                </Pressable>
                            );
                        })}
                    </View>
                ))}
            </DrawerContentScrollView>

            {/* Footer — sign out */}
            <SafeAreaView edges={['bottom']} style={styles.footerSafe}>
                <Pressable onPress={signOut} style={({ pressed }) => [styles.signOutBtn, pressed && { opacity: 0.7 }]}>
                    <Feather name="log-out" size={16} color={colors.text} style={{ marginRight: spacing.sm }} />
                    <Text style={styles.signOutText}>Sign out</Text>
                </Pressable>
                <Text style={styles.versionText}>v0.1.0  ·  negosyopro.com</Text>
            </SafeAreaView>

            {/* Workspace switcher modal */}
            <WorkspaceSwitcher
                visible={switcherOpen}
                workspaces={workspaces}
                activeId={activeWorkspace?.id ?? null}
                onClose={() => setSwitcherOpen(false)}
                onSwitch={async (id) => {
                    await switchWorkspace(id);
                    setSwitcherOpen(false);
                }}
                onCreated={async () => { await refreshWorkspaces(); }}
            />
        </View>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// Workspace switcher modal
// ─────────────────────────────────────────────────────────────────────────────

type SwitcherProps = {
    visible: boolean;
    workspaces: { id: number; name: string; slug: string; role: string; is_active: boolean }[];
    activeId: number | null;
    onClose: () => void;
    onSwitch: (id: number) => Promise<void> | void;
    onCreated: () => Promise<void> | void;
};

function WorkspaceSwitcher({ visible, workspaces, activeId, onClose, onSwitch, onCreated }: SwitcherProps) {
    const toast = useToast();
    const [creating, setCreating] = useState(false);
    const [newName, setNewName] = useState('');
    const [busy, setBusy] = useState(false);

    async function onCreate() {
        const name = newName.trim();
        if (!name) { toast.error('Name required'); return; }
        setBusy(true);
        try {
            await createWorkspace({ name, switch: true });
            await onCreated();
            toast.success('Workspace created', `Switched to ${name}`);
            setNewName('');
            setCreating(false);
            onClose();
        } catch (e: any) {
            toast.error('Could not create', e?.response?.data?.error?.message || e?.message || 'Try again.');
        } finally {
            setBusy(false);
        }
    }

    return (
        <Modal animationType="fade" transparent visible={visible} onRequestClose={onClose}>
            <Pressable style={styles.modalBackdrop} onPress={onClose}>
                <Pressable style={styles.modalCard} onPress={() => {}}>
                    <View style={styles.modalHead}>
                        <Text style={styles.modalTitle}>Switch workspace</Text>
                        <Pressable onPress={onClose} hitSlop={10}>
                            <Feather name="x" size={20} color={colors.textSoft} />
                        </Pressable>
                    </View>
                    <Text style={styles.modalSub}>
                        Each workspace has its own AI agent, products, orders, conversations, payments, and knowledge base — fully isolated.
                    </Text>

                    <ScrollView style={{ maxHeight: 360 }} contentContainerStyle={{ paddingVertical: spacing.xs }}>
                        {workspaces.map((w) => {
                            const active = w.id === activeId;
                            return (
                                <Pressable
                                    key={w.id}
                                    onPress={async () => {
                                        if (active || busy) return;
                                        setBusy(true);
                                        try { await onSwitch(w.id); }
                                        finally { setBusy(false); }
                                    }}
                                    style={({ pressed }) => [
                                        styles.wsRow,
                                        active && styles.wsRowActive,
                                        pressed && !active && { backgroundColor: colors.lime50 },
                                    ]}
                                >
                                    <View style={[styles.wsChip, active && styles.wsChipActive]}>
                                        <Text style={[styles.wsChipText, active && styles.wsChipTextActive]}>
                                            {(w.name || '?').slice(0, 1).toUpperCase()}
                                        </Text>
                                    </View>
                                    <View style={{ flex: 1, marginLeft: spacing.md, minWidth: 0 }}>
                                        <Text style={styles.wsName} numberOfLines={1}>{w.name}</Text>
                                        <Text style={styles.wsMeta}>
                                            {w.role}{w.slug ? ` · ${w.slug}` : ''}
                                        </Text>
                                    </View>
                                    {active ? (
                                        <View style={styles.activePill}>
                                            <Feather name="check" size={12} color={colors.black} style={{ marginRight: 4 }} />
                                            <Text style={styles.activePillText}>ACTIVE</Text>
                                        </View>
                                    ) : (
                                        <Feather name="chevron-right" size={16} color={colors.textFaint} />
                                    )}
                                </Pressable>
                            );
                        })}
                    </ScrollView>

                    <View style={styles.modalDivider} />

                    {!creating ? (
                        <Pressable
                            onPress={() => setCreating(true)}
                            style={({ pressed }) => [styles.newWorkspaceBtn, pressed && { opacity: 0.85 }]}
                        >
                            <Feather name="plus" size={16} color={colors.text} style={{ marginRight: spacing.sm }} />
                            <Text style={styles.newWorkspaceText}>New workspace</Text>
                        </Pressable>
                    ) : (
                        <View style={{ gap: spacing.sm }}>
                            <TextInput
                                value={newName}
                                onChangeText={setNewName}
                                placeholder="Workspace name (e.g. Bo's Coffee)"
                                placeholderTextColor={colors.placeholder}
                                style={styles.newInput}
                                autoFocus
                                returnKeyType="done"
                                onSubmitEditing={onCreate}
                            />
                            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                                <Pressable
                                    onPress={() => { setCreating(false); setNewName(''); }}
                                    style={({ pressed }) => [styles.cancelBtn, pressed && { opacity: 0.85 }]}
                                >
                                    <Text style={styles.cancelBtnText}>Cancel</Text>
                                </Pressable>
                                <Pressable
                                    onPress={onCreate}
                                    disabled={busy || !newName.trim()}
                                    style={({ pressed }) => [styles.createBtn, (busy || !newName.trim()) && { opacity: 0.5 }, pressed && { opacity: 0.85 }]}
                                >
                                    <Text style={styles.createBtnText}>{busy ? 'Creating…' : 'Create + switch'}</Text>
                                </Pressable>
                            </View>
                        </View>
                    )}
                </Pressable>
            </Pressable>
        </Modal>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// Styles
// ─────────────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
    drawer: { flex: 1, backgroundColor: colors.bgFrom },

    // Header
    headerSafe: { backgroundColor: colors.black },
    header: { padding: spacing.lg, gap: spacing.md },
    brandRow: { flexDirection: 'row', alignItems: 'center' },
    brandChip: {
        width: 36, height: 36, borderRadius: 10,
        backgroundColor: colors.primaryLight,
        alignItems: 'center', justifyContent: 'center',
    },
    brandName: { ...typography.h3, color: colors.onCard },
    brandSub: { ...typography.small, color: colors.primaryLight, marginTop: 2, letterSpacing: 0.6, textTransform: 'uppercase' },

    userRow: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.04)',
        padding: spacing.sm,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
    },
    avatar: {
        width: 36, height: 36, borderRadius: 18,
        backgroundColor: colors.lime900,
        alignItems: 'center', justifyContent: 'center',
        borderWidth: 1, borderColor: colors.primary,
    },
    avatarText: { ...typography.label, color: colors.primaryLight, fontFamily: 'Raleway_700Bold' },
    userName: { ...typography.label, color: colors.onCard },
    userEmail: { ...typography.small, color: colors.lime200, marginTop: 1 },

    workspaceChip: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.lime900,
        borderRadius: radius.md,
        paddingHorizontal: spacing.sm + 2,
        paddingVertical: spacing.sm,
        borderWidth: 1,
        borderColor: colors.lime700,
    },
    workspaceLabel: {
        fontSize: 9,
        color: colors.lime300,
        letterSpacing: 1.2,
        fontFamily: 'Raleway_700Bold',
        marginBottom: 1,
    },
    workspaceName: { ...typography.label, color: colors.primaryLight, fontFamily: 'Raleway_700Bold' },

    // Body
    body: { paddingVertical: spacing.md, paddingHorizontal: spacing.sm },
    section: { marginBottom: spacing.lg },
    sectionTitle: {
        ...typography.small,
        color: colors.textFaint,
        textTransform: 'uppercase',
        letterSpacing: 1,
        paddingHorizontal: spacing.sm,
        marginBottom: spacing.xs,
    },

    itemRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: spacing.sm,
        paddingVertical: spacing.sm + 2,
        borderRadius: radius.md,
        marginVertical: 1,
        position: 'relative',
    },
    itemRowActive: { backgroundColor: colors.lime100 },
    itemRowPressed: { backgroundColor: colors.surfaceMuted },
    activeBar: {
        position: 'absolute',
        left: -spacing.sm,
        top: spacing.xs,
        bottom: spacing.xs,
        width: 3,
        backgroundColor: colors.primary,
        borderTopRightRadius: 2,
        borderBottomRightRadius: 2,
    },
    itemLabel: { ...typography.label, color: colors.text },
    itemLabelActive: { color: colors.black, fontFamily: 'Raleway_700Bold' },

    // Footer
    footerSafe: { borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surface },
    signOutBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginHorizontal: spacing.lg,
        marginTop: spacing.md,
        height: 44,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.borderStrong,
        backgroundColor: colors.surface,
    },
    signOutText: { ...typography.button, color: colors.text },
    versionText: {
        ...typography.small,
        color: colors.textFaint,
        textAlign: 'center',
        marginTop: spacing.sm,
        marginBottom: spacing.sm,
    },

    // Modal
    modalBackdrop: {
        flex: 1,
        backgroundColor: 'rgba(10,10,10,0.55)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: spacing.lg,
    },
    modalCard: {
        width: '100%',
        maxWidth: 460,
        backgroundColor: colors.surface,
        borderRadius: radius.xl,
        padding: spacing.lg,
        borderWidth: 1,
        borderColor: colors.border,
        gap: spacing.sm,
    },
    modalHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    modalTitle: { ...typography.h3, color: colors.text },
    modalSub: { ...typography.small, color: colors.textSoft, lineHeight: 18 },
    modalDivider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.sm },

    wsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: spacing.sm + 2,
        paddingHorizontal: spacing.sm,
        borderRadius: radius.md,
    },
    wsRowActive: { backgroundColor: colors.lime50, borderWidth: 1, borderColor: colors.lime300 },
    wsChip: {
        width: 38, height: 38, borderRadius: radius.md,
        backgroundColor: colors.lime100,
        borderWidth: 1, borderColor: colors.lime200,
        alignItems: 'center', justifyContent: 'center',
    },
    wsChipActive: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
    wsChipText: { ...typography.h3, color: colors.lime800 },
    wsChipTextActive: { color: colors.black },
    wsName: { ...typography.label, color: colors.text, fontFamily: 'Raleway_700Bold' },
    wsMeta: { ...typography.small, color: colors.textFaint, marginTop: 2, textTransform: 'capitalize' },
    activePill: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: colors.primaryLight,
        paddingHorizontal: spacing.sm,
        paddingVertical: 3,
        borderRadius: radius.pill,
    },
    activePillText: { fontSize: 10, color: colors.black, fontFamily: 'Raleway_700Bold', letterSpacing: 0.6 },

    newWorkspaceBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        height: 44,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.borderStrong,
        backgroundColor: colors.surface,
    },
    newWorkspaceText: { ...typography.button, color: colors.text },

    newInput: {
        height: 44,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.borderStrong,
        backgroundColor: colors.surface,
        paddingHorizontal: spacing.md,
        ...typography.body,
        color: colors.text,
    },
    cancelBtn: {
        flex: 1, height: 44, borderRadius: radius.md,
        borderWidth: 1, borderColor: colors.borderStrong,
        backgroundColor: colors.surface,
        alignItems: 'center', justifyContent: 'center',
    },
    cancelBtnText: { ...typography.button, color: colors.text },
    createBtn: {
        flex: 1.5, height: 44, borderRadius: radius.md,
        backgroundColor: colors.black,
        alignItems: 'center', justifyContent: 'center',
    },
    createBtnText: { ...typography.button, color: colors.primaryLight },
});
