// The side drawer shown after login. Uses a custom DrawerContent with brand
// header + Feather icons + sectioned items + bottom Sign out button.
//
// Adding a new module = (1) drop a screen file in src/screens, (2) add it
// to the `<Drawer.Screen ... />` list below, and (3) add the route to
// SECTIONS in DrawerContent.tsx with a Feather icon name.
import React from 'react';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { Pressable, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { DashboardScreen } from '../screens/DashboardScreen';
import { POSScreen } from '../screens/POSScreen';
import { OrdersScreen } from '../screens/OrdersScreen';
import { LiveSellingScreen } from '../screens/LiveSellingScreen';
import { InsightsScreen } from '../screens/InsightsScreen';
import { ConversationsScreen } from '../screens/ConversationsScreen';
import { PlaceholderScreen } from '../screens/PlaceholderScreen';
import { DrawerContent } from './DrawerContent';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';
import { spacing } from '../theme/spacing';

const Drawer = createDrawerNavigator();

function HeaderMenuButton({ onPress }: { onPress: () => void }) {
    return (
        <Pressable accessibilityRole="button" accessibilityLabel="Open navigation menu" onPress={onPress} hitSlop={12} style={{ paddingHorizontal: spacing.md }}>
            <Feather name="menu" size={22} color={colors.text} />
        </Pressable>
    );
}

export function AppDrawer() {
    return (
        <Drawer.Navigator
            drawerContent={(props) => <DrawerContent {...props} />}
            screenOptions={({ navigation }) => ({
                headerStyle: {
                    backgroundColor: colors.surface,
                    borderBottomWidth: 1,
                    borderBottomColor: colors.border,
                    shadowOpacity: 0,
                    elevation: 0,
                },
                headerTintColor: colors.text,
                headerTitleStyle: { ...typography.h3, color: colors.text },
                headerLeft: () => <HeaderMenuButton onPress={() => navigation.toggleDrawer()} />,
                drawerStyle: { backgroundColor: colors.bgFrom, width: 300 },
            })}
        >
            <Drawer.Screen name="Dashboard" component={DashboardScreen} />
            <Drawer.Screen name="POS" component={POSScreen} options={{ title: 'POS Terminal' }} />
            <Drawer.Screen name="Orders" component={OrdersScreen} />
            <Drawer.Screen name="LiveSelling" component={LiveSellingScreen} options={{ title: 'Live Selling' }} />
            <Drawer.Screen name="Conversations" component={ConversationsScreen} />
            <Drawer.Screen name="Insights" component={InsightsScreen} options={{ title: 'Customer Insights' }} />
            <Drawer.Screen
                name="Payments"
                component={PlaceholderScreen}
                initialParams={{ webModule: 'payments', title: 'Payments', desc: 'Record GCash, bank, cash with proof attachments.' }}
            />
            <Drawer.Screen
                name="Customers"
                component={PlaceholderScreen}
                initialParams={{ webModule: 'customers', title: 'Customers', desc: 'Profiles, lifetime value, order history.' }}
            />
            <Drawer.Screen
                name="Inventory"
                component={PlaceholderScreen}
                initialParams={{ webModule: 'products', title: 'Products & Inventory', desc: 'SKUs, stock, costs, low-stock alerts.' }}
            />
            <Drawer.Screen
                name="Bookings"
                component={PlaceholderScreen}
                initialParams={{ webModule: 'bookings', title: 'Bookings', desc: 'Service appointments and calendar.' }}
            />
            <Drawer.Screen
                name="Suki"
                component={PlaceholderScreen}
                initialParams={{ webModule: 'loyalty', title: 'Suki Loyalty', desc: 'Stamp cards and rewards.' }}
            />
        </Drawer.Navigator>
    );
}
