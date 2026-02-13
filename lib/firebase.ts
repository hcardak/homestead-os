/**
 * @fileoverview Firebase Client SDK Initialization
 *
 * Initializes and exports Firebase client-side services as singletons.
 * Handles both production and emulator environments.
 *
 * @module lib/firebase
 *
 * Exports:
 * - getFirebaseAuth() - Firebase Authentication instance
 * - getFirebaseFirestore() - Firestore database instance
 * - getFirebaseStorage() - Cloud Storage instance
 * - getFirebaseFunctions() - Cloud Functions instance
 *
 * Environment Variables Required:
 * - NEXT_PUBLIC_FIREBASE_API_KEY
 * - NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN
 * - NEXT_PUBLIC_FIREBASE_PROJECT_ID
 * - NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET
 * - NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID
 * - NEXT_PUBLIC_FIREBASE_APP_ID
 *
 * @example
 * import { getFirebaseAuth } from '@/lib/firebase';
 * const auth = getFirebaseAuth();
 */

import { initializeApp, getApps, FirebaseApp } from "firebase/app";
import { getAuth, Auth, connectAuthEmulator } from "firebase/auth";
import {
  getFirestore,
  Firestore,
  connectFirestoreEmulator,
} from "firebase/firestore";
import {
  getStorage,
  FirebaseStorage,
  connectStorageEmulator,
} from "firebase/storage";
import { getFunctions, Functions, connectFunctionsEmulator } from "firebase/functions";

// Firebase configuration from environment variables
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

// Validate required config
function validateConfig() {
  const required = ["apiKey", "authDomain", "projectId"] as const;
  const missing = required.filter(
    (key) => !firebaseConfig[key]
  );

  if (missing.length > 0) {
    throw new Error(
      `Missing required Firebase config: ${missing.join(", ")}. ` +
        "Check your environment variables."
    );
  }
}

// Initialize Firebase (singleton pattern)
let app: FirebaseApp;
let auth: Auth;
let db: Firestore;
let storage: FirebaseStorage;
let functions: Functions;

function initializeFirebase() {
  if (getApps().length === 0) {
    validateConfig();
    app = initializeApp(firebaseConfig);
  } else {
    app = getApps()[0];
  }

  return app;
}

// Get Auth instance
export function getFirebaseAuth(): Auth {
  if (!auth) {
    const app = initializeFirebase();
    auth = getAuth(app);

    // Connect to emulator in development
    if (process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATORS === "true") {
      connectAuthEmulator(auth, "http://localhost:9099", { disableWarnings: true });
    }
  }
  return auth;
}

// Get Firestore instance
export function getFirebaseFirestore(): Firestore {
  if (!db) {
    const app = initializeFirebase();
    db = getFirestore(app);

    // Connect to emulator in development
    if (process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATORS === "true") {
      connectFirestoreEmulator(db, "localhost", 8080);
    }
  }
  return db;
}

// Get Storage instance
export function getFirebaseStorage(): FirebaseStorage {
  if (!storage) {
    const app = initializeFirebase();
    storage = getStorage(app);

    // Connect to emulator in development
    if (process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATORS === "true") {
      connectStorageEmulator(storage, "localhost", 9199);
    }
  }
  return storage;
}

// Get Functions instance
export function getFirebaseFunctions(): Functions {
  if (!functions) {
    const app = initializeFirebase();
    functions = getFunctions(app);

    // Connect to emulator in development
    if (process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATORS === "true") {
      connectFunctionsEmulator(functions, "localhost", 5001);
    }
  }
  return functions;
}

// Export for direct access if needed
export { app, auth, db, storage, functions };
