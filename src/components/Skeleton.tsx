// Skeleton loaders — shimmering placeholders shown while initial data loads.
// Replaces ActivityIndicator everywhere. The base <Skeleton/> is a sized
// rounded block that pulses opacity; the variants below assemble those blocks
// into common shapes (stat tile, list row, catalog tile).
//
// Usage:
//   {!loaded ? <SkeletonRowList count={5} /> : <ActualList />}
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View, ViewStyle } from 'react-native';
import { colors } from '../theme/colors';
import { radius, spacing } from '../theme/spacing';

type Props = {
    width?: number | `${number}%`;
    height?: number;
    radius?: number;
    style?: ViewStyle;
};

export function Skeleton({ width = '100%', height = 14, radius: r = 6, style }: Props) {
    const opacity = useRef(new Animated.Value(0.55)).current;

    useEffect(() => {
        const loop = Animated.loop(
            Animated.sequence([
                Animated.timing(opacity, { toValue: 1.0, duration: 700, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
                Animated.timing(opacity, { toValue: 0.55, duration: 700, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
            ]),
        );
        loop.start();
        return () => loop.stop();
    }, [opacity]);

    return (
        <Animated.View
            style={[
                {
                    width: width as any,
                    height,
                    borderRadius: r,
                    backgroundColor: colors.surfaceMuted,
                    opacity,
                },
                style,
            ]}
        />
    );
}

// ── Variants ──────────────────────────────────────────────────────────────────

/** A KPI tile placeholder. Matches the layout of <Stat />. */
export function SkeletonStat({ accent }: { accent?: boolean }) {
    return (
        <View style={[styles.statCard, accent && styles.statCardAccent]}>
            <View style={styles.statHeader}>
                <Skeleton width={'40%'} height={10} />
                <Skeleton width={26} height={26} radius={8} />
            </View>
            <Skeleton width={'55%'} height={22} style={{ marginTop: 8 }} />
            <Skeleton width={'30%'} height={10} style={{ marginTop: 6 }} />
        </View>
    );
}

/** Row of N stat tiles, side-by-side. */
export function SkeletonStatRow({ count = 2 }: { count?: number }) {
    return (
        <View style={styles.row}>
            {Array.from({ length: count }).map((_, i) => <SkeletonStat key={i} />)}
        </View>
    );
}

/** A list row (Orders, Live sessions). */
export function SkeletonRow() {
    return (
        <View style={styles.listRow}>
            <View style={{ flex: 1 }}>
                <Skeleton width={'55%'} height={14} />
                <Skeleton width={'35%'} height={10} style={{ marginTop: 8 }} />
            </View>
            <View style={{ alignItems: 'flex-end' }}>
                <Skeleton width={70} height={14} />
                <Skeleton width={50} height={10} style={{ marginTop: 8 }} />
            </View>
        </View>
    );
}

export function SkeletonRowList({ count = 5 }: { count?: number }) {
    return (
        <View style={{ gap: spacing.sm }}>
            {Array.from({ length: count }).map((_, i) => <SkeletonRow key={i} />)}
        </View>
    );
}

/** A POS catalog tile placeholder. */
export function SkeletonTile() {
    return (
        <View style={styles.tile}>
            <Skeleton width={'70%'} height={12} />
            <Skeleton width={'45%'} height={16} style={{ marginTop: 10 }} />
            <Skeleton width={'35%'} height={9} style={{ marginTop: 6 }} />
        </View>
    );
}

/** A grid of N skeleton tiles in `cols` columns. */
export function SkeletonTileGrid({ count = 6, cols = 2 }: { count?: number; cols?: number }) {
    const rows: number[][] = [];
    for (let i = 0; i < count; i += cols) {
        rows.push(Array.from({ length: cols }).map((_, j) => i + j));
    }
    return (
        <View style={{ gap: spacing.sm }}>
            {rows.map((r, ri) => (
                <View key={ri} style={{ flexDirection: 'row', gap: spacing.sm }}>
                    {r.map((_, ci) => <View key={ci} style={{ flex: 1 }}><SkeletonTile /></View>)}
                </View>
            ))}
        </View>
    );
}

/** A horizontal row of chip placeholders (payment methods, filter chips). */
export function SkeletonChips({ count = 3 }: { count?: number }) {
    return (
        <View style={{ flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' }}>
            {Array.from({ length: count }).map((_, i) => (
                <Skeleton key={i} width={90} height={32} radius={16} />
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    row: { flexDirection: 'row', gap: spacing.md },
    statCard: {
        flex: 1,
        minWidth: 150,
        backgroundColor: colors.surface,
        borderRadius: radius.lg,
        padding: spacing.lg,
        borderWidth: 1,
        borderColor: colors.border,
    },
    statCardAccent: {
        backgroundColor: colors.surface,
        borderColor: colors.lime300,
    },
    statHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    listRow: {
        flexDirection: 'row',
        padding: spacing.md,
        backgroundColor: colors.surface,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        gap: spacing.md,
        alignItems: 'center',
    },
    tile: {
        backgroundColor: colors.surface,
        borderColor: colors.border,
        borderWidth: 1,
        borderRadius: radius.md,
        padding: spacing.md,
        minHeight: 78,
        justifyContent: 'space-between',
    },
});
