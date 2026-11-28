import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { loadSoundPref } from '../audio/sound';
import { useAuth } from '../store/authStore';
import { useSettings } from '../store/settingsStore';
import { useColors, useThemeStore } from '../ui/theme';
export default function RootLayout() {
  const { user, ready, init } = useAuth();
  const load = useSettings((s) => s.load);
  const colors = useColors();
  const loadTheme = useThemeStore((s) => s.load);
  useEffect(() => {
    init();
    void load();
    void loadTheme();
    void loadSoundPref();
  }, []);
  if (!ready) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.gold} size="large" />
      </View>
    );
  }
  return (
    <>
      <StatusBar style={colors.dark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
        <Stack.Protected guard={!!user}>
          <Stack.Screen name="(main)" />
        </Stack.Protected>
        <Stack.Protected guard={!user}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
      </Stack>
    </>
  );
}
