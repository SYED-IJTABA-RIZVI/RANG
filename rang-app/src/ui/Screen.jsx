import React from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from './theme';
/** Minimum breathing room (px) kept around content even when the device reports no inset. */
export const MIN_PAD = { top: 10, bottom: 12, side: 8 };
/** Screen insets with a minimum margin, for sizing things that live inside a <Screen>. */
export function useScreenInsets() {
  const i = useSafeAreaInsets();
  return {
    top: Math.max(i.top, MIN_PAD.top),
    bottom: Math.max(i.bottom, MIN_PAD.bottom),
    left: Math.max(i.left, MIN_PAD.side),
    right: Math.max(i.right, MIN_PAD.side),
  };
}
/**
 * Root container of every screen: keeps content clear of the status bar, notch, rounded corners
 * and the system gesture / navigation bar, with a minimum margin on every edge.
 */
export function Screen({ children, style }) {
  const colors = useColors();
  const p = useScreenInsets();
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.bg,
        paddingTop: p.top,
        paddingBottom: p.bottom,
        paddingLeft: p.left,
        paddingRight: p.right,
      }}
    >
      <View style={[{ flex: 1 }, style]}>{children}</View>
    </View>
  );
}
