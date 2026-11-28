import { Stack } from 'expo-router';
import React from 'react';
import { useColors } from '../../ui/theme';
export default function AuthLayout() {
  const colors = useColors();
  return (
    <Stack screenOptions={{ headerShown: false, animation: 'fade', contentStyle: { backgroundColor: colors.bg } }} />
  );
}
