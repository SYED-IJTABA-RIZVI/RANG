import { Stack } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import { AppDrawer } from '../../ui/Drawer';
import { useColors } from '../../ui/theme';
export default function MainLayout() {
  const colors = useColors();
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
          contentStyle: { backgroundColor: colors.bg },
        }}
      />
      <AppDrawer />
    </View>
  );
}
