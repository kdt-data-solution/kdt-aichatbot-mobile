// Raleway font weights. The actual files are loaded via @expo-google-fonts/raleway
// in App.tsx so any Text component can just set `fontFamily: typography.weights.700`.
//
// Why named weights instead of letting Text pick? React Native doesn't reliably
// map `fontWeight: '700'` to a specific font file on Android — you have to
// reference the exact font name. This is the standard Expo pattern.

export const typography = {
    weights: {
        300: 'Raleway_300Light',
        400: 'Raleway_400Regular',
        500: 'Raleway_500Medium',
        600: 'Raleway_600SemiBold',
        700: 'Raleway_700Bold',
        800: 'Raleway_800ExtraBold',
    } as const,

    // Convenience presets so screens stay terse.
    h1: { fontFamily: 'Raleway_800ExtraBold', fontSize: 28, letterSpacing: -0.4 },
    h2: { fontFamily: 'Raleway_700Bold',      fontSize: 22, letterSpacing: -0.3 },
    h3: { fontFamily: 'Raleway_700Bold',      fontSize: 18, letterSpacing: -0.2 },
    label: { fontFamily: 'Raleway_600SemiBold', fontSize: 13, letterSpacing: 0.2 },
    body: { fontFamily: 'Raleway_400Regular', fontSize: 14, lineHeight: 20 },
    small: { fontFamily: 'Raleway_500Medium', fontSize: 12 },
    button: { fontFamily: 'Raleway_700Bold', fontSize: 14, letterSpacing: 0.3 },
};
