import { Stack } from 'expo-router';
import React from 'react';
import { useColors } from '../../ui/theme';
// Stack navigator for the signed-out screens (login / register), with a fade transition.
export default function AuthLayout() {
  const colors = useColors();
  return (
    <Stack screenOptions={{ headerShown: false, animation: 'fade', contentStyle: { backgroundColor: colors.bg } }} />
  );
}
