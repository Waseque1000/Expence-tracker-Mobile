import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getAnalytics, isSupported } from "firebase/analytics";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "AIzaSyCV7elG24fbloYKNJZsCumT-_BFIyEOt3Q",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "carstore-c7d9e.firebaseapp.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "carstore-c7d9e",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "carstore-c7d9e.firebasestorage.app",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "500691255661",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "1:500691255661:web:3a8a36e1a02008d9265a64",
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

export const auth = getAuth(app);

export async function initAnalytics() {
  if (typeof window === "undefined") return null;
  try {
    if (await isSupported()) return getAnalytics(app);
  } catch {
    /* analytics unavailable */
  }
  return null;
}
