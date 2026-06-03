// KPI tile for the dashboard. Supports an optional Feather icon (top-right
// lime chip) and a trend/hint line. Subtle border + shadow for depth.
import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';
import { radius, spacing } from '../theme/spacing';

type IconName = keyof typeof Feather.glyphMap;

type Props = {
    label: string;
    value: string | number;
    hint?: string;
    icon?: IconName;
    trend?: 'up' | 'down' | null;
    accent?: boolean;            // black card variant with lime accent — for hero stat
    onPress?: () => void;
};

export function Stat({ label, value, hint, icon, trend, accent, onPress }: Props) {
    const Content = (
        <>
            <View style={styles.row}>
                <Text style={[styles.label, accent && styles.labelAccent]}>{label}</Text>
                {icon ? (
                    <View style={[styles.iconChip, accent && styles.iconChipAccent]}>
                        <Feather
                            name={icon}
                            size={14}
                            color={accent ? colors.black : colors.lime800}
                        />
                    </View>
                ) : null}
            </View>
            <Text style={[styles.value, accent && styles.valueAccent]}>{value}</Text>
            {hint ? (
                <View style={styles.hintRow}>
                    {trend ? (
                        <Feather
                            name={trend === 'up' ? 'arrow-up-right' : 'arrow-down-right'}
                            size={12}
                            color={accent ? colors.lime300 : (trend === 'up' ? colors.lime700 : colors.danger)}
                            style={{ marginRight: 4 }}
                        />
                    ) : null}
                    <Text style={[styles.hint, accent && styles.hintAccent]}>{hint}</Text>
                </View>
            ) : null}
        </>
    );

    if (onPress) {
        return (
            <Pressable
                onPress={onPress}
                style={({ pressed }) => [
                    styles.card,
                    accent && styles.cardAccent,
                    pressed && { transform: [{ translateY: 1 }], opacity: 0.9 },
                ]}
            >
                {Content}
            </Pressable>
        );
    }
    return <View style={[styles.card, accent && styles.cardAccent]}>{Content}</View>;
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: colors.surface,
        borderRadius: radius.lg,
        padding: spacing.lg,
        borderWidth: 1,
        borderColor: colors.border,
        shadowColor: '#000',
        shadowOpacity: 0.05,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 4 },
        elevation: 2,
        gap: 4,
        flex: 1,
        minWidth: 150,
    },
    cardAccent: {
        backgroundColor: colors.black,
        borderColor: colors.lime700,
    },
    row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    iconChip: {
        width: 26, height: 26, borderRadius: 8,
        backgroundColor: colors.lime100,
        alignItems: 'center', justifyContent: 'center',
    },
    iconChipAccent: { backgroundColor: colors.lime400 },

    label: { ...typography.small, color: colors.textSoft, textTransform: 'uppercase', letterSpacing: 0.6 },
    labelAccent: { color: colors.lime300 },

    value: { ...typography.h2, color: colors.text, fontSize: 26, marginTop: 4 },
    valueAccent: { color: colors.onCard },

    hintRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
    hint: { ...typography.small, color: colors.textFaint },
    hintAccent: { color: colors.lime200 },
});
