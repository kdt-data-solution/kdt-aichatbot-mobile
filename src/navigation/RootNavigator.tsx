// Chooses which navigator to mount based on auth state.
// While we're still checking for a saved token, render nothing (the splash
// screen is up). After: either the Auth stack or the App drawer.
//
// Also subscribes to push-notification taps and routes them — currently every
// push (order_created / payment_received) deep-links to the Orders screen.
import React, { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import {
    DrawerActions,
    NavigationContainer,
    createNavigationContainerRef,
} from '@react-navigation/native';
import { useAuth } from '../auth/AuthContext';
import { AuthStack } from './AuthStack';
import { AppDrawer } from './AppDrawer';
import { onNotificationTap } from '../notifications/push';
import { colors } from '../theme/colors';

const navRef = createNavigationContainerRef();

export function RootNavigator() {
    const { token, isLoading } = useAuth();

    useEffect(() => {
        const unsubscribe = onNotificationTap((data) => {
            if (!navRef.isReady()) return;
            // Route by notification type. All current types open Orders;
            // when we add more (e.g. inbox messages) extend the switch here.
            switch (data?.type) {
                case 'order_created':
                case 'payment_received':
                    navRef.dispatch(DrawerActions.jumpTo('Orders'));
                    break;
                default:
                    navRef.dispatch(DrawerActions.jumpTo('Dashboard'));
            }
        });
        return unsubscribe;
    }, []);

    if (isLoading) {
        return (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bgFrom }}>
                <ActivityIndicator size="large" color={colors.primary} />
            </View>
        );
    }

    return (
        <NavigationContainer ref={navRef}>
            {token ? <AppDrawer /> : <AuthStack />}
        </NavigationContainer>
    );
}
