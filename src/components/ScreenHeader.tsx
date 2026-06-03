// Reusable hero-style screen header. Mirrors the landing-page pattern:
// eyebrow pill → bold title with optional lime highlight → subtitle.
//
//   <ScreenHeader
//     eyebrow="TODAY"
//     title="Hello,"
//     highlight={firstName}
//     subtitle="Today's snapshot — pull down to refresh."
//   />
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';
import { radius, spacing } from '../theme/spacing';

type Props = {
    eyebrow?: string;
    title: string;
    highlight?: string;          // word(s) to render in lime
    subtitle?: string;
    right?: React.ReactNode;     // optional trailing slot (chip / action)
};

export function ScreenHeader({ eyebrow, title, highlight, subtitle, right }: Props) {
    return (
        <View style={styles.wrap}>
            {(eyebrow || right) ? (
                <View style={styles.topRow}>
                    {eyebrow ? (
                        <View style={styles.eyebrow}>
                            <Text style={styles.eyebrowText}>{eyebrow}</Text>
                        </View>
                    ) : <View />}
                    {right ?? null}
                </View>
            ) : null}
            <Text style={styles.title}>
                {title}
                {highlight ? <Text style={styles.highlight}>{title.endsWith(' ') ? '' : ' '}{highlight}</Text> : null}
            </Text>
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
    );
}

const styles = StyleSheet.create({
    wrap: { marginBottom: spacing.lg },
    topRow: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        marginBottom: spacing.md,
    },
    eyebrow: {
        alignSelf: 'flex-start',
        paddingHorizontal: spacing.sm + 2,
        paddingVertical: 4,
        borderRadius: radius.pill,
        backgroundColor: colors.lime100,
        borderWidth: 1,
        borderColor: colors.lime300,
    },
    eyebrowText: {
        ...typography.small,
        color: colors.lime800,
        fontFamily: 'Raleway_700Bold',
        letterSpacing: 1,
        textTransform: 'uppercase',
    },
    title: {
        ...typography.h1,
        color: colors.text,
        fontSize: 30,
        letterSpacing: -0.5,
    },
    highlight: { color: colors.lime600 },
    subtitle: {
        ...typography.body,
        color: colors.textSoft,
        marginTop: spacing.xs,
        lineHeight: 20,
    },
});
