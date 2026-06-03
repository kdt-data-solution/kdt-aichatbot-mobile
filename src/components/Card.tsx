// A card surface used across screens.
// `tone="dark"` (default) = white/lime text on a black surface, matching the
// Aginsy nav + sidebar on the website.
// `tone="surface"` = white card with dark text, for forms on light pages.
import React from 'react';
import { View, StyleSheet, ViewStyle, ViewProps } from 'react-native';
import { colors } from '../theme/colors';
import { radius, spacing } from '../theme/spacing';

type Props = ViewProps & {
    tone?: 'dark' | 'surface';
    style?: ViewStyle;
};

export function Card({ tone = 'dark', style, children, ...rest }: Props) {
    return (
        <View
            style={[
                styles.base,
                tone === 'dark' ? styles.dark : styles.surface,
                style,
            ]}
            {...rest}
        >
            {children}
        </View>
    );
}

const styles = StyleSheet.create({
    base: {
        borderRadius: radius.xl,
        padding: spacing.lg,
        borderWidth: 1,
    },
    dark: {
        backgroundColor: colors.cardFrom,
        borderColor: colors.cardBorder,
        shadowColor: '#000',
        shadowOpacity: 0.22,
        shadowRadius: 18,
        shadowOffset: { width: 0, height: 8 },
        elevation: 4,
    },
    surface: {
        backgroundColor: colors.surface,
        borderColor: colors.border,
        shadowColor: '#000',
        shadowOpacity: 0.06,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 4 },
        elevation: 2,
    },
});
