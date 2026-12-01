import { create } from 'zustand';
// Tiny store controlling whether the slide-in navigation drawer is open.
export const useDrawer = create((set) => ({
  open: false,
  show: () => set({ open: true }),
  hide: () => set({ open: false }),
}));
