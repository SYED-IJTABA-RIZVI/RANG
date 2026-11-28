import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { DEFAULT_CONFIG } from '../engine/config';
const KEY = 'rang.config';
export const useSettings = create((set, get) => ({
  config: DEFAULT_CONFIG,
  async load() {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) set({ config: { ...DEFAULT_CONFIG, ...JSON.parse(raw) } });
  },
  update(patch) {
    const config = { ...get().config, ...patch };
    set({ config });
    AsyncStorage.setItem(KEY, JSON.stringify(config));
  },
  reset() {
    set({ config: DEFAULT_CONFIG });
    AsyncStorage.removeItem(KEY);
  },
}));
