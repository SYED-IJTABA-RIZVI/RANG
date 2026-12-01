// Root layout (Expo Router): runs once at startup. It boots auth/settings/theme/sound preferences
// and decides which route group the user can see (auth screens vs the main app).
import { router, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { loadSoundPref } from '../audio/sound';
import { useAuth } from '../store/authStore';
import { useSettings } from '../store/settingsStore';
import { useColors, useThemeStore } from '../ui/theme';
/** Wraps the whole app: loading spinner -> protected route groups. Stack.Protected guards flip with auth state (signed in -> (main), signed out -> (auth)) and Expo Router redirects automatically. */
export default function RootLayout() {
  const { user, ready, init } = useAuth();
  const load = useSettings((s) => s.load);
  const colors = useColors();
  const loadTheme = useThemeStore((s) => s.load);
  // One-time startup: begin listening for auth changes and load saved preferences.
  useEffect(() => {
    init();
    void load();
    void loadTheme();
    void loadSoundPref();
  }, []);
  // After logout the guard hides (main), but the URL is still e.g. "/" or "/profile", which does not exist
  // in (auth) and shows as an unmatched route. Send the user to the login screen on sign-in -> sign-out.
  const prevUser = useRef(user);
  useEffect(() => {
    if (prevUser.current && !user) router.replace('/login');
    prevUser.current = user;
  }, [user]);
  // Hold the UI until the first auth check finishes, so we do not flash the login screen.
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
