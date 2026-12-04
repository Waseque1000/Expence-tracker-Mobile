import { Platform } from "react-native";
import { getApp, getApps, initializeApp } from "firebase/app";
import {
  getAuth,
  initializeAuth,
  type Auth,
  type Persistence,
} from "firebase/auth";
import { getFirestore, initializeFirestore } from "firebase/firestore";
import AsyncStorage from "@react-native-async-storage/async-storage";

const firebaseConfig = {
  apiKey:
    process.env.EXPO_PUBLIC_FIREBASE_API_KEY ||
    "AIzaSyCV7elG24fbloYKNJZsCumT-_BFIyEOt3Q",
  authDomain:
    process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN ||
    "carstore-c7d9e.firebaseapp.com",
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || "carstore-c7d9e",
  storageBucket:
    process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET ||
    "carstore-c7d9e.firebasestorage.app",
  messagingSenderId:
    process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "500691255661",
  appId:
    process.env.EXPO_PUBLIC_FIREBASE_APP_ID ||
    "1:500691255661:web:3a8a36e1a02008d9265a64",
};

export const app =
  getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

function createAuth(): Auth {
  try {
    // Metro resolves firebase/auth to index.rn.js which exports getReactNativePersistence
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const authModule = require("firebase/auth") as {
      getReactNativePersistence?: (storage: typeof AsyncStorage) => Persistence;
    };
    if (typeof authModule.getReactNativePersistence === "function") {
      return initializeAuth(app, {
        persistence: authModule.getReactNativePersistence(AsyncStorage),
      });
    }
  } catch {
    // Fallback if already initialized (e.g. Fast Refresh)
  }
  return getAuth(app);
}

export const auth = createAuth();

export const db =
  Platform.OS === "web"
    ? getFirestore(app)
    : initializeFirestore(app, {
        experimentalAutoDetectLongPolling: true,
      });
