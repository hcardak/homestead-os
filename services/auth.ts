/**
 * @fileoverview Authentication Service
 *
 * Provides all authentication-related operations for the Homestead application.
 * Wraps Firebase Authentication SDK with user-friendly error handling.
 *
 * @module services/auth
 *
 * Features:
 * - Email/password authentication (sign up, sign in)
 * - OAuth providers (Google, GitHub)
 * - Password management (reset, change)
 * - Email verification
 * - Profile updates (display name, photo)
 *
 * @example
 * // Sign up a new user
 * const credential = await signUp('user@example.com', 'password', 'John Doe');
 *
 * @example
 * // Sign in with Google
 * const credential = await signInWithGoogle();
 */

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  GithubAuthProvider,
  signOut as firebaseSignOut,
  sendPasswordResetEmail,
  sendEmailVerification,
  updateProfile,
  updatePassword,
  reauthenticateWithCredential,
  EmailAuthProvider,
  User,
  UserCredential,
  AuthProvider,
} from "firebase/auth";
import { getFirebaseAuth } from "@/lib/firebase";

// Auth providers
const googleProvider = new GoogleAuthProvider();
const githubProvider = new GithubAuthProvider();

// Configure Google provider
googleProvider.setCustomParameters({
  prompt: "select_account",
});

export interface AuthError {
  code: string;
  message: string;
}

function handleAuthError(error: unknown): AuthError {
  const firebaseError = error as { code?: string; message?: string };

  const errorMessages: Record<string, string> = {
    "auth/email-already-in-use": "This email is already registered.",
    "auth/invalid-email": "Invalid email address.",
    "auth/operation-not-allowed": "This sign-in method is not enabled.",
    "auth/weak-password": "Password should be at least 6 characters.",
    "auth/user-disabled": "This account has been disabled.",
    "auth/user-not-found": "No account found with this email.",
    "auth/wrong-password": "Incorrect password.",
    "auth/invalid-credential": "Invalid credentials.",
    "auth/too-many-requests": "Too many attempts. Please try again later.",
    "auth/popup-closed-by-user": "Sign-in popup was closed.",
    "auth/requires-recent-login": "Please sign in again to complete this action.",
  };

  return {
    code: firebaseError.code || "auth/unknown",
    message: errorMessages[firebaseError.code || ""] || firebaseError.message || "An error occurred.",
  };
}

// Email/Password Authentication
export async function signUp(
  email: string,
  password: string,
  displayName?: string
): Promise<UserCredential> {
  try {
    const auth = getFirebaseAuth();
    const credential = await createUserWithEmailAndPassword(auth, email, password);

    if (displayName && credential.user) {
      await updateProfile(credential.user, { displayName });
    }

    // Send verification email
    if (credential.user) {
      await sendEmailVerification(credential.user);
    }

    return credential;
  } catch (error) {
    throw handleAuthError(error);
  }
}

export async function signIn(
  email: string,
  password: string
): Promise<UserCredential> {
  try {
    const auth = getFirebaseAuth();
    return await signInWithEmailAndPassword(auth, email, password);
  } catch (error) {
    throw handleAuthError(error);
  }
}

export async function signOut(): Promise<void> {
  try {
    const auth = getFirebaseAuth();
    await firebaseSignOut(auth);
  } catch (error) {
    throw handleAuthError(error);
  }
}

// OAuth Authentication
async function signInWithProvider(provider: AuthProvider): Promise<UserCredential> {
  try {
    const auth = getFirebaseAuth();
    return await signInWithPopup(auth, provider);
  } catch (error) {
    throw handleAuthError(error);
  }
}

export function signInWithGoogle(): Promise<UserCredential> {
  return signInWithProvider(googleProvider);
}

export function signInWithGithub(): Promise<UserCredential> {
  return signInWithProvider(githubProvider);
}

// Password Management
export async function resetPassword(email: string): Promise<void> {
  try {
    const auth = getFirebaseAuth();
    await sendPasswordResetEmail(auth, email);
  } catch (error) {
    throw handleAuthError(error);
  }
}

export async function changePassword(
  currentPassword: string,
  newPassword: string
): Promise<void> {
  try {
    const auth = getFirebaseAuth();
    const user = auth.currentUser;

    if (!user || !user.email) {
      throw { code: "auth/no-user", message: "No user signed in." };
    }

    // Re-authenticate before changing password
    const credential = EmailAuthProvider.credential(user.email, currentPassword);
    await reauthenticateWithCredential(user, credential);
    await updatePassword(user, newPassword);
  } catch (error) {
    throw handleAuthError(error);
  }
}

// Profile Management
export async function updateUserProfile(data: {
  displayName?: string;
  photoURL?: string;
}): Promise<void> {
  try {
    const auth = getFirebaseAuth();
    const user = auth.currentUser;

    if (!user) {
      throw { code: "auth/no-user", message: "No user signed in." };
    }

    await updateProfile(user, data);
  } catch (error) {
    throw handleAuthError(error);
  }
}

export async function resendVerificationEmail(): Promise<void> {
  try {
    const auth = getFirebaseAuth();
    const user = auth.currentUser;

    if (!user) {
      throw { code: "auth/no-user", message: "No user signed in." };
    }

    await sendEmailVerification(user);
  } catch (error) {
    throw handleAuthError(error);
  }
}

// Get current user
export function getCurrentUser(): User | null {
  const auth = getFirebaseAuth();
  return auth.currentUser;
}
