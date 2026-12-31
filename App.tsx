import React from 'react';
import { View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import RootNavigator from '@/navigation/RootNavigator';
import useBrowserBack from '@/navigation/useBrowserBack';
import { navTheme, colors, fontAssets } from '@/theme';

export default function App() {
  const navigation = useBrowserBack();
  const [fontsLoaded, fontError] = useFonts(fontAssets);

  if (!fontsLoaded && !fontError) {
    return <View style={{ flex: 1, backgroundColor: colors.primaryDark }} />;
  }

  return (
    <SafeAreaProvider>
      <NavigationContainer ref={navigation} theme={navTheme} documentTitle={{ enabled: false }}>
        <StatusBar style="light" />
        <RootNavigator />
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
