"use client";

import { useState, useEffect, useCallback } from "react";
import { User, onAuthStateChanged } from "firebase/auth";
import { getFirebaseAuth } from "@/lib/firebase";
import {
  signIn,
  signUp,
  signOut,
  signInWithGoogle,
  signInWithGithub,
  resetPassword,
  AuthError,
} from "@/services/auth";

interface AuthState {
  user: User | null;
  loading: boolean;
  error: AuthError | null;
}

interface UseAuthReturn extends AuthState {
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, displayName?: string) => Promise<void>;
  signOut: () => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signInWithGithub: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  clearError: () => void;
}

export function useAuth(): UseAuthReturn {
  const [state, setState] = useState<AuthState>({
    user: null,
    loading: true,
    error: null,
  });

  useEffect(() => {
    const auth = getFirebaseAuth();
    const unsubscribe = onAuthStateChanged(
      auth,
      (user) => {
        setState((prev) => ({ ...prev, user, loading: false }));
      },
      (error: Error & { code?: string }) => {
        setState((prev) => ({
          ...prev,
          error: { code: error.code || "unknown", message: error.message },
          loading: false,
        }));
      }
    );

    return () => unsubscribe();
  }, []);

  const handleSignIn = useCallback(async (email: string, password: string) => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      await signIn(email, password);
    } catch (error) {
      setState((prev) => ({ ...prev, error: error as AuthError, loading: false }));
      throw error;
    }
  }, []);

  const handleSignUp = useCallback(
    async (email: string, password: string, displayName?: string) => {
      setState((prev) => ({ ...prev, loading: true, error: null }));
      try {
        await signUp(email, password, displayName);
      } catch (error) {
        setState((prev) => ({ ...prev, error: error as AuthError, loading: false }));
        throw error;
      }
    },
    []
  );

  const handleSignOut = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      await signOut();
    } catch (error) {
      setState((prev) => ({ ...prev, error: error as AuthError, loading: false }));
      throw error;
    }
  }, []);

  const handleSignInWithGoogle = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      await signInWithGoogle();
    } catch (error) {
      setState((prev) => ({ ...prev, error: error as AuthError, loading: false }));
      throw error;
    }
  }, []);

  const handleSignInWithGithub = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      await signInWithGithub();
    } catch (error) {
      setState((prev) => ({ ...prev, error: error as AuthError, loading: false }));
      throw error;
    }
  }, []);

  const handleResetPassword = useCallback(async (email: string) => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      await resetPassword(email);
      setState((prev) => ({ ...prev, loading: false }));
    } catch (error) {
      setState((prev) => ({ ...prev, error: error as AuthError, loading: false }));
      throw error;
    }
  }, []);

  const clearError = useCallback(() => {
    setState((prev) => ({ ...prev, error: null }));
  }, []);

  return {
    ...state,
    signIn: handleSignIn,
    signUp: handleSignUp,
    signOut: handleSignOut,
    signInWithGoogle: handleSignInWithGoogle,
    signInWithGithub: handleSignInWithGithub,
    resetPassword: handleResetPassword,
    clearError,
  };
}
