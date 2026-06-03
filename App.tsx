// Top-level component. Three responsibilities:
//   1. Load the Raleway font family (the entire app's typography depends on it).
//   2. Wrap everything in our AuthProvider so any screen can call useAuth().
//   3. Mount the RootNavigator, which decides Login vs main drawer.
import React from 'react';
import { View, StatusBar, ActivityIndicator } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import 'react-native-gesture-handler';
import {
    useFonts,
    Raleway_300Light,
    Raleway_400Regular,
    Raleway_500Medium,
    Raleway_600SemiBold,
    Raleway_700Bold,
    Raleway_800ExtraBold,
} from '@expo-google-fonts/raleway';

import { AuthProvider } from './src/auth/AuthContext';
import { RootNavigator } from './src/navigation/RootNavigator';
import { ToastProvider } from './src/components/Toast';
import { colors } from './src/theme/colors';

export default function App() {
    const [fontsLoaded] = useFonts({
        Raleway_300Light,
        Raleway_400Regular,
        Raleway_500Medium,
        Raleway_600SemiBold,
        Raleway_700Bold,
        Raleway_800ExtraBold,
    });

    if (!fontsLoaded) {
        return (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bgFrom }}>
                <ActivityIndicator size="large" color={colors.primary} />
            </View>
        );
    }

    return (
        <SafeAreaProvider>
            <StatusBar barStyle="dark-content" backgroundColor={colors.bgFrom} />
            <ToastProvider>
                <AuthProvider>
                    <RootNavigator />
                </AuthProvider>
            </ToastProvider>
        </SafeAreaProvider>
    );
}
