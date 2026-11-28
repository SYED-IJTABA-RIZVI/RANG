import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInAnonymously,
  signInWithEmailAndPassword,
  signOut as fbSignOut,
  updateProfile,
} from 'firebase/auth';
import { create } from 'zustand';
import { getFirebaseAuth, isFirebaseConfigured } from '../firebase/client';
const LOCAL_KEY = 'rang.localGuest';
function friendly(e) {
  const code = e?.code ?? '';
  const map = {
    'auth/invalid-email': 'That email address looks invalid.',
    'auth/email-already-in-use': 'An account with this email already exists.',
    'auth/weak-password': 'Password must be at least 6 characters.',
    'auth/invalid-credential': 'Wrong email or password.',
    'auth/user-not-found': 'Wrong email or password.',
    'auth/wrong-password': 'Wrong email or password.',
    'auth/network-request-failed': 'Network error. Check your connection.',
    'auth/operation-not-allowed': 'This sign-in method is not enabled in Firebase.',
  };
  return map[code] ?? e?.message ?? 'Something went wrong.';
}
const NOT_CONFIGURED = 'Firebase is not configured yet. Add your keys to .env, or play as guest.';
export const useAuth = create((set) => ({
  user: null,
  ready: false,
  busy: false,
  error: null,
  init() {
    const auth = getFirebaseAuth();
    if (!auth) {
      AsyncStorage.getItem(LOCAL_KEY).then((v) => {
        set({ ready: true, user: v ? JSON.parse(v) : null });
      });
      return;
    }
    onAuthStateChanged(auth, (u) => {
      if (!u) return set({ user: null, ready: true });
      set({
        ready: true,
        user: {
          uid: u.uid,
          name: u.displayName || (u.isAnonymous ? 'Guest' : u.email?.split('@')[0] || 'Player'),
          email: u.email,
          guest: u.isAnonymous,
          since: u.metadata.creationTime ? Date.parse(u.metadata.creationTime) : undefined,
          local: false,
        },
      });
    });
  },
  async register(name, email, password) {
    const auth = getFirebaseAuth();
    if (!auth) return (set({ error: NOT_CONFIGURED }), false);
    if (!name.trim()) return (set({ error: 'Please enter your name.' }), false);
    set({ busy: true, error: null });
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(cred.user, { displayName: name.trim() });
      set((s) => ({ busy: false, user: s.user ? { ...s.user, name: name.trim() } : s.user }));
      return true;
    } catch (e) {
      set({ busy: false, error: friendly(e) });
      return false;
    }
  },
  async login(email, password) {
    const auth = getFirebaseAuth();
    if (!auth) return (set({ error: NOT_CONFIGURED }), false);
    set({ busy: true, error: null });
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      set({ busy: false });
      return true;
    } catch (e) {
      set({ busy: false, error: friendly(e) });
      return false;
    }
  },
  async guest() {
    set({ busy: true, error: null });
    const auth = getFirebaseAuth();
    if (auth) {
      try {
        await signInAnonymously(auth);
        set({ busy: false });
        return;
      } catch {
        // Anonymous provider disabled / offline: fall through to local guest.
      }
    }
    const now = Date.now();
    const user = { uid: `local-${now}`, name: 'Guest', email: null, guest: true, since: now, local: true };
    const saved = await AsyncStorage.getItem(LOCAL_KEY);
    const reuse = saved ? JSON.parse(saved) : user;
    await AsyncStorage.setItem(LOCAL_KEY, JSON.stringify(reuse));
    set({ busy: false, user: reuse });
  },
  async resetPassword(email) {
    const auth = getFirebaseAuth();
    if (!auth) return (set({ error: NOT_CONFIGURED }), false);
    if (!email.trim()) return (set({ error: 'Enter your email first.' }), false);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      set({ error: null });
      return true;
    } catch (e) {
      set({ error: friendly(e) });
      return false;
    }
  },
  async signOut() {
    const auth = getFirebaseAuth();
    if (auth) await fbSignOut(auth).catch(() => undefined);
    await AsyncStorage.removeItem(LOCAL_KEY);
    set({ user: null });
  },
}));
export { isFirebaseConfigured };
