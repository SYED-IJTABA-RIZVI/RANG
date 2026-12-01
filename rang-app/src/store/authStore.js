// Auth store (zustand): wraps Firebase Auth and falls back to a local, on-device guest
// when Firebase is not configured or unreachable.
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
// AsyncStorage key holding the offline guest profile.
const LOCAL_KEY = 'rang.localGuest';
/** Translate Firebase auth error codes into short, user-facing messages. */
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
// Shown when an action needs Firebase but no keys are present in .env.
const NOT_CONFIGURED = 'Firebase is not configured yet. Add your keys to .env, or play as guest.';
/**
 * Auth state: `user` (null = signed out), `ready` (initial auth check finished),
 * `busy` (request in flight) and `error` (last error message for the forms).
 */
export const useAuth = create((set) => ({
  user: null,
  ready: false,
  busy: false,
  error: null,
  /** Start listening for auth changes; call once at app startup. */
  init() {
    const auth = getFirebaseAuth();
    if (!auth) {
      // No Firebase: restore the saved local guest (if any) and mark auth as ready.
      AsyncStorage.getItem(LOCAL_KEY).then((v) => {
        set({ ready: true, user: v ? JSON.parse(v) : null });
      });
      return;
    }
    // Firebase fires this on startup and on every sign-in/out; map its user to our shape.
    onAuthStateChanged(auth, (u) => {
      if (!u) return set({ user: null, ready: true });
      set({
        ready: true,
        user: {
          uid: u.uid,
          // Display name fallback chain: profile name -> Guest -> email prefix -> 'Player'.
          name: u.displayName || (u.isAnonymous ? 'Guest' : u.email?.split('@')[0] || 'Player'),
          email: u.email,
          guest: u.isAnonymous,
          since: u.metadata.creationTime ? Date.parse(u.metadata.creationTime) : undefined,
          local: false,
        },
      });
    });
  },
  /** Create an email account and store the display name on the profile. Returns success. */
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
  /** Email/password sign-in. The auth listener in init() updates `user` on success. */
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
  /** Play without an account: anonymous Firebase user, else a local on-device guest. */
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
    // Reuse the existing local guest so history stays attached to the same uid.
    const reuse = saved ? JSON.parse(saved) : user;
    await AsyncStorage.setItem(LOCAL_KEY, JSON.stringify(reuse));
    set({ busy: false, user: reuse });
  },
  /** Send a password-reset email. Returns success. */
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
  /** Sign out of Firebase and forget the local guest. */
  async signOut() {
    const auth = getFirebaseAuth();
    if (auth) await fbSignOut(auth).catch(() => undefined);
    await AsyncStorage.removeItem(LOCAL_KEY);
    set({ user: null });
  },
}));
export { isFirebaseConfigured };
