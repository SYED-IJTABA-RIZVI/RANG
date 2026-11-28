import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp } from 'firebase/app';
import * as FirebaseAuth from 'firebase/auth';
import { getAuth, initializeAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { Platform } from 'react-native';
const cfg = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};
/** False until the user supplies their own Firebase project in .env */
export const isFirebaseConfigured = Boolean(cfg.apiKey && cfg.projectId && cfg.appId);
// Exported only under the react-native condition (resolved by Metro), absent from the default typings.
const getReactNativePersistence = FirebaseAuth.getReactNativePersistence;
let app = null;
let auth = null;
let db = null;
function init() {
  if (!isFirebaseConfigured || app) return;
  app = getApps().length ? getApp() : initializeApp(cfg);
  auth =
    Platform.OS === 'web'
      ? getAuth(app)
      : initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
  db = getFirestore(app);
}
export function getFirebaseAuth() {
  init();
  return auth;
}
export function getDb() {
  init();
  return db;
}
