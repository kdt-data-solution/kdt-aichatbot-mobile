// Standard wrapper for every screen: light sky-blue background, safe-area
// padding so the iOS notch / Android camera cutout never overlaps content,
// and a scroll view by default.
import React from 'react';
import { ScrollView, View, StyleSheet, ScrollViewProps, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';

type Props = ScrollViewProps & {
    scroll?: boolean;
    style?: ViewStyle;
    contentPadding?: boolean;
};

export function ScreenContainer({
    scroll = true,
    style,
    contentPadding = true,
    children,
    ...rest
}: Props) {
    const padded = contentPadding ? { padding: spacing.lg } : {};
    if (scroll) {
        return (
            <SafeAreaView style={styles.safe} edges={['top']}>
                <ScrollView
                    style={[styles.scroll, style]}
                    contentContainerStyle={padded}
                    keyboardShouldPersistTaps="handled"
                    {...rest}
                >
                    {children}
                </ScrollView>
            </SafeAreaView>
        );
    }
    return (
        <SafeAreaView style={styles.safe} edges={['top']}>
            <View style={[styles.scroll, padded, style]}>{children}</View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.bgFrom },
    scroll: { flex: 1 },
});
