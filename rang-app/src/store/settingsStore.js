import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { DEFAULT_CONFIG } from '../engine/config';
// Persisted game-rule settings (see engine/config.js for the fields).
const KEY = 'rang.config';
export const useSettings = create((set, get) => ({
  config: DEFAULT_CONFIG,
  /** Load saved settings, layering them over defaults so new fields still get a value. */
  async load() {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) set({ config: { ...DEFAULT_CONFIG, ...JSON.parse(raw) } });
  },
  /** Merge a partial change into the config and persist it. */
  update(patch) {
    const config = { ...get().config, ...patch };
    set({ config });
    AsyncStorage.setItem(KEY, JSON.stringify(config));
  },
  /** Restore default rules and clear the saved copy. */
  reset() {
    set({ config: DEFAULT_CONFIG });
    AsyncStorage.removeItem(KEY);
  },
}));
