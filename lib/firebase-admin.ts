import { initializeApp, getApps, cert, App } from "firebase-admin/app";
import { getAuth, Auth } from "firebase-admin/auth";
import { getFirestore, Firestore } from "firebase-admin/firestore";
import { getStorage, Storage } from "firebase-admin/storage";

/**
 * Firebase Admin SDK for server-side operations
 * Use this in:
 * - API routes
 * - Server Components
 * - Server Actions
 *
 * NEVER import this file in client components!
 */

let adminApp: App;
let adminAuth: Auth;
let adminDb: Firestore;
let adminStorage: Storage;

function getFirebaseAdmin(): App {
  if (getApps().length === 0) {
    // Validate required environment variables
    const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID;
    const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
    const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY;

    if (!projectId || !clientEmail || !privateKey) {
      throw new Error(
        "Missing Firebase Admin SDK environment variables. " +
          "Required: FIREBASE_ADMIN_PROJECT_ID, FIREBASE_ADMIN_CLIENT_EMAIL, FIREBASE_ADMIN_PRIVATE_KEY"
      );
    }

    adminApp = initializeApp({
      credential: cert({
        projectId,
        clientEmail,
        // Handle newline characters in private key
        privateKey: privateKey.replace(/\\n/g, "\n"),
      }),
      storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    });
  } else {
    adminApp = getApps()[0];
  }

  return adminApp;
}

// Get Admin Auth instance
export function getAdminAuth(): Auth {
  if (!adminAuth) {
    getFirebaseAdmin();
    adminAuth = getAuth();
  }
  return adminAuth;
}

// Get Admin Firestore instance
export function getAdminFirestore(): Firestore {
  if (!adminDb) {
    getFirebaseAdmin();
    adminDb = getFirestore();
  }
  return adminDb;
}

// Get Admin Storage instance
export function getAdminStorage(): Storage {
  if (!adminStorage) {
    getFirebaseAdmin();
    adminStorage = getStorage();
  }
  return adminStorage;
}

// Verify ID token (for API route authentication)
export async function verifyIdToken(idToken: string) {
  const auth = getAdminAuth();
  try {
    const decodedToken = await auth.verifyIdToken(idToken);
    return { valid: true, uid: decodedToken.uid, token: decodedToken };
  } catch {
    return { valid: false, uid: null, token: null };
  }
}

// Get user by ID
export async function getUserById(uid: string) {
  const auth = getAdminAuth();
  try {
    return await auth.getUser(uid);
  } catch {
    return null;
  }
}

// Set custom claims on user
export async function setUserClaims(
  uid: string,
  claims: Record<string, unknown>
) {
  const auth = getAdminAuth();
  await auth.setCustomUserClaims(uid, claims);
}

// Export the app getter for advanced use cases
export { getFirebaseAdmin };
