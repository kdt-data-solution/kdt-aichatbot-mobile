// The primary CTA button — lime-on-black to match the Aginsy site identity.
import React from 'react';
import { Pressable, StyleSheet, Text, ActivityIndicator, ViewStyle } from 'react-native';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';
import { radius, spacing } from '../theme/spacing';

type Props = {
    label: string;
    onPress: () => void;
    loading?: boolean;
    disabled?: boolean;
    style?: ViewStyle;
    variant?: 'primary' | 'ghost' | 'outline';
};

export function PrimaryButton({ label, onPress, loading, disabled, style, variant = 'primary' }: Props) {
    const isPrimary = variant === 'primary';
    const isOutline = variant === 'outline';
    const isGhost = variant === 'ghost';
    return (
        <Pressable
            onPress={onPress}
            disabled={disabled || loading}
            style={({ pressed }) => [
                styles.base,
                isPrimary && styles.primary,
                isOutline && styles.outline,
                isGhost && styles.ghost,
                (disabled || loading) && styles.disabled,
                pressed && styles.pressed,
                style,
            ]}
        >
            {loading ? (
                <ActivityIndicator color={isPrimary ? '#fff' : colors.primary} />
            ) : (
                <Text
                    style={[
                        styles.label,
                        isOutline && { color: colors.primaryDeep },
                        isGhost && { color: colors.primaryDeep },
                    ]}
                >
                    {label}
                </Text>
            )}
        </Pressable>
    );
}

const styles = StyleSheet.create({
    base: {
        height: 48,
        borderRadius: radius.md,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: spacing.xl,
    },
    primary: {
        backgroundColor: colors.black,
        shadowColor: colors.black,
        shadowOpacity: 0.18,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 4 },
        elevation: 4,
    },
    outline: {
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.borderStrong,
    },
    ghost: { backgroundColor: 'transparent' },
    pressed: { opacity: 0.85, transform: [{ translateY: 1 }] },
    disabled: { opacity: 0.5 },
    label: {
        ...typography.button,
        color: '#fff',
    },
});
