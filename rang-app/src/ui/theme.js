// Theme system: two colour palettes (dark/light), a persisted mode (dark | light | system)
// and hooks that hand components the right palette.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { create } from 'zustand';
// Dark palette (default): deep green table room with gold accents.
const dark = {
  dark: true,
  bg: '#0b2a1f',
  felt: '#14573f',
  feltDark: '#0d3d2c',
  panel: '#0f1f1a',
  panelAlt: '#17332a',
  border: '#25483a',
  gold: '#f2c14e',
  goldDark: '#b88a1e',
  onGold: '#2a1d00',
  text: '#f4f1e8',
  muted: '#9db8ab',
  red: '#e05a5a',
  blue: '#5aa9e0',
  green: '#4cc38a',
  danger: '#d9534f',
  seatBg: 'rgba(8,24,18,0.72)',
  scrim: 'rgba(0,0,0,0.55)',
  onFelt: '#f4f1e8',
  ink: '#e9eef0',
};
// Light palette: same keys as `dark` so components never care which one is active.
const light = {
  dark: false,
  bg: '#f4efe2',
  felt: '#3f9b6e',
  feltDark: '#2d7a54',
  panel: '#ffffff',
  panelAlt: '#ebe4d0',
  border: '#d8cfb5',
  gold: '#b27b0a',
  goldDark: '#8a5f06',
  onGold: '#ffffff',
  text: '#1f2a24',
  muted: '#5b6b62',
  red: '#c0392b',
  blue: '#1f6fb5',
  green: '#23895a',
  danger: '#c0392b',
  seatBg: 'rgba(255,255,255,0.88)',
  scrim: 'rgba(30,25,10,0.45)',
  onFelt: '#ffffff',
  ink: '#1f2a24',
};
// AsyncStorage key for the saved theme mode.
const KEY = 'rang.theme';
/** Theme preference store: `mode` is 'dark' | 'light' | 'system'. */
export const useThemeStore = create((set) => ({
  mode: 'dark',
  // Update immediately, persist in the background.
  setMode(mode) {
    set({ mode });
    void AsyncStorage.setItem(KEY, mode);
  },
  // Restore the saved mode at startup, ignoring unknown values.
  async load() {
    const v = await AsyncStorage.getItem(KEY);
    if (v === 'light' || v === 'dark' || v === 'system') set({ mode: v });
  },
}));
/** Current palette, following the saved choice (or the device setting for "system"). */
export function useColors() {
  const mode = useThemeStore((s) => s.mode);
  const system = useColorScheme();
  // 'system' follows the device; treat an unknown scheme as dark.
  const isDark = mode === 'system' ? system !== 'light' : mode === 'dark';
  return isDark ? dark : light;
}
/** Build a StyleSheet from the current palette, memoised per palette. */
export function useStyles(make) {
  const c = useColors();
  const s = useMemo(() => make(c), [c]);
  return { c, s };
}
/** Red for hearts/diamonds, ink for spades/clubs, adjusted for the active palette. */
export const suitColor = (suit, c) => (suit === 'H' || suit === 'D' ? c.red : c.ink);
// Card image aspect ratio (height / width) from the PNG assets (240 x 334).
export const CARD_RATIO = 334 / 240;
// Shared corner radii (px).
export const radius = { sm: 8, md: 14, lg: 22 };
