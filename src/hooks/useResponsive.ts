// Tiny hook to tell screens whether they're on a phone, tablet, or wide tablet.
// Uses RN's `useWindowDimensions` which re-renders on rotation / split-screen.
import { useWindowDimensions } from 'react-native';

export type Breakpoint = 'phone' | 'tablet' | 'wide';

export function useResponsive() {
    const { width, height } = useWindowDimensions();
    const shorter = Math.min(width, height);
    const longer = Math.max(width, height);

    // Industry-standard cutoffs. iPhone Mini ~375, iPad Mini portrait ~744,
    // iPad Pro 12.9 landscape ~1366.
    let bp: Breakpoint;
    if (shorter < 600) bp = 'phone';
    else if (shorter < 900) bp = 'tablet';
    else bp = 'wide';

    return {
        width,
        height,
        breakpoint: bp,
        isPhone: bp === 'phone',
        isTablet: bp !== 'phone',          // tablet OR wide
        isLandscape: width > height,
        shorter,
        longer,
    };
}
