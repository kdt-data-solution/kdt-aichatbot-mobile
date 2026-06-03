// Aginsy lime/black palette, mirroring resources/views/welcome.blade.php :root
// --g-* tokens. The whole web stack (landing + admin) uses these — mobile now
// matches identically.
//
// Existing token names are preserved (bgFrom, primary, cardFrom…) so consumers
// don't need to change; the values now reference lime + black + warm-grey
// instead of sky + navy.  New lime-scale tokens are exposed at the bottom.
export const colors = {
    // Page surfaces — warm off-white (--g-bg, --g-bg-soft)
    bgFrom: '#f5f5f4',
    bgTo: '#fafaf9',
    surface: '#ffffff',
    surfaceMuted: '#f7fee7', // very-light lime tint (lime-50) — subtle highlight

    // Card surfaces — solid black (matches the .nav and Aginsy sidebar)
    cardFrom: '#0a0a0a',
    cardTo: '#262626',
    cardBorder: 'rgba(163, 230, 53, 0.35)', // lime-400 @ 35%

    // Text on light page
    text: '#0a0a0a',       // --g-text
    textSoft: '#525252',   // --g-text-soft
    textFaint: '#737373',  // --g-text-faint
    placeholder: '#a8a29e',

    // Text on dark / lime cards
    onCard: '#ffffff',
    onCardSoft: '#bef264',  // lime-300
    onCardFaint: '#d9f99d', // lime-200

    // Brand — lime scale
    primary: '#84cc16',      // lime-500   (was sky-500)
    primaryDark: '#65a30d',  // lime-600
    primaryDeep: '#4d7c0f',  // lime-700
    primaryLight: '#a3e635', // lime-400
    primaryIce: '#ecfccb',   // lime-100

    // Borders — warm neutral, matching --g-border
    border: '#e7e5e4',
    borderStrong: '#d6d3d1',
    borderOnCard: 'rgba(163, 230, 53, 0.28)',

    // States — lime + warm tints (matches site)
    success: 'rgba(132, 204, 22, 0.18)',
    successText: '#3f6212',
    warn: 'rgba(251, 191, 36, 0.18)',
    warnText: '#92400e',
    info: 'rgba(10, 10, 10, 0.65)',
    infoText: '#ffffff',
    danger: '#b91c1c',
    dangerSoft: 'rgba(254, 226, 226, 0.6)',

    // Brand-black + transparent helpers
    black: '#0a0a0a',
    overlay: 'rgba(10, 10, 10, 0.55)',

    // ---- Full lime scale, for new screens that want explicit shades ----
    lime50:  '#f7fee7',
    lime100: '#ecfccb',
    lime200: '#d9f99d',
    lime300: '#bef264',
    lime400: '#a3e635',
    lime500: '#84cc16',
    lime600: '#65a30d',
    lime700: '#4d7c0f',
    lime800: '#3f6212',
    lime900: '#365314',
};

export type AppColors = typeof colors;
