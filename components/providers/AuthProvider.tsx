/**
 * @fileoverview Authentication Context Provider
 *
 * Provides authentication state and methods to the entire application
 * via React Context. Wraps Firebase Authentication with a clean API.
 *
 * @module components/providers/AuthProvider
 *
 * Context Value:
 * - user: User | null - Current Firebase user
 * - loading: boolean - Auth state loading indicator
 * - error: AuthError | null - Last auth error
 * - isAdmin: boolean - Whether user has admin role
 *
 * Methods:
 * - signIn(email, password) - Email/password sign in
 * - signUp(email, password, displayName) - Create account
 * - signOut() - Log out user
 * - signInWithGoogle() - Google OAuth
 * - signInWithGithub() - GitHub OAuth
 * - resetPassword(email) - Send password reset email
 *
 * @example
 * // Wrap your app
 * <AuthProvider>
 *   <App />
 * </AuthProvider>
 *
 * @example
 * // Use in components
 * const { user, signIn, signOut } = useAuthContext();
 */

"use client";

import {
  createContext,
  useContext,
  ReactNode,
  useState,
  useEffect,
  useCallback,
} from "react";
import { User, onAuthStateChanged, IdTokenResult } from "firebase/auth";
import { getFirebaseAuth } from "@/lib/firebase";
import {
  signIn as authSignIn,
  signUp as authSignUp,
  signOut as authSignOut,
  signInWithGoogle as authSignInWithGoogle,
  signInWithGithub as authSignInWithGithub,
  resetPassword as authResetPassword,
  AuthError,
} from "@/services/auth";

// User roles
export type UserRole = "user" | "admin" | "moderator";

// Extended user with claims
export interface AuthUser extends User {
  role?: UserRole;
  claims?: IdTokenResult["claims"];
}

interface AuthState {
  user: AuthUser | null;
  loading: boolean;
  error: AuthError | null;
  initialized: boolean;
}

interface AuthContextType extends AuthState {
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (
    email: string,
    password: string,
    displayName?: string
  ) => Promise<void>;
  signOut: () => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signInWithGithub: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  clearError: () => void;
  hasRole: (role: UserRole | UserRole[]) => boolean;
  isAdmin: boolean;
  refreshToken: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    loading: true,
    error: null,
    initialized: false,
  });

  // Fetch user claims and attach to user object
  const fetchUserClaims = useCallback(async (user: User): Promise<AuthUser> => {
    try {
      const tokenResult = await user.getIdTokenResult();
      const authUser = user as AuthUser;
      authUser.role = (tokenResult.claims.role as UserRole) || "user";
      authUser.claims = tokenResult.claims;
      return authUser;
    } catch {
      return user as AuthUser;
    }
  }, []);

  // Listen for auth state changes
  useEffect(() => {
    const auth = getFirebaseAuth();

    const unsubscribe = onAuthStateChanged(
      auth,
      async (user) => {
        if (user) {
          const authUser = await fetchUserClaims(user);
          setState((prev) => ({
            ...prev,
            user: authUser,
            loading: false,
            initialized: true,
          }));
        } else {
          setState((prev) => ({
            ...prev,
            user: null,
            loading: false,
            initialized: true,
          }));
        }
      },
      (error: Error & { code?: string }) => {
        setState((prev) => ({
          ...prev,
          error: { code: error.code || "unknown", message: error.message },
          loading: false,
          initialized: true,
        }));
      }
    );

    return () => unsubscribe();
  }, [fetchUserClaims]);

  // Refresh token and claims
  const refreshToken = useCallback(async () => {
    const auth = getFirebaseAuth();
    if (auth.currentUser) {
      await auth.currentUser.getIdToken(true);
      const authUser = await fetchUserClaims(auth.currentUser);
      setState((prev) => ({ ...prev, user: authUser }));
    }
  }, [fetchUserClaims]);

  // Sign in with email/password
  const handleSignIn = useCallback(async (email: string, password: string) => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      await authSignIn(email, password);
    } catch (error) {
      setState((prev) => ({
        ...prev,
        error: error as AuthError,
        loading: false,
      }));
      throw error;
    }
  }, []);

  // Sign up with email/password
  const handleSignUp = useCallback(
    async (email: string, password: string, displayName?: string) => {
      setState((prev) => ({ ...prev, loading: true, error: null }));
      try {
        await authSignUp(email, password, displayName);
      } catch (error) {
        setState((prev) => ({
          ...prev,
          error: error as AuthError,
          loading: false,
        }));
        throw error;
      }
    },
    []
  );

  // Sign out
  const handleSignOut = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      await authSignOut();
      setState((prev) => ({ ...prev, user: null, loading: false }));
    } catch (error) {
      setState((prev) => ({
        ...prev,
        error: error as AuthError,
        loading: false,
      }));
      throw error;
    }
  }, []);

  // Google sign in
  const handleSignInWithGoogle = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      await authSignInWithGoogle();
    } catch (error) {
      setState((prev) => ({
        ...prev,
        error: error as AuthError,
        loading: false,
      }));
      throw error;
    }
  }, []);

  // GitHub sign in
  const handleSignInWithGithub = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      await authSignInWithGithub();
    } catch (error) {
      setState((prev) => ({
        ...prev,
        error: error as AuthError,
        loading: false,
      }));
      throw error;
    }
  }, []);

  // Reset password
  const handleResetPassword = useCallback(async (email: string) => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      await authResetPassword(email);
      setState((prev) => ({ ...prev, loading: false }));
    } catch (error) {
      setState((prev) => ({
        ...prev,
        error: error as AuthError,
        loading: false,
      }));
      throw error;
    }
  }, []);

  // Clear error
  const clearError = useCallback(() => {
    setState((prev) => ({ ...prev, error: null }));
  }, []);

  // Check if user has specific role(s)
  const hasRole = useCallback(
    (role: UserRole | UserRole[]): boolean => {
      if (!state.user?.role) return false;
      if (Array.isArray(role)) {
        return role.includes(state.user.role);
      }
      return state.user.role === role;
    },
    [state.user?.role]
  );

  // Check if user is admin
  const isAdmin = state.user?.role === "admin";

  const value: AuthContextType = {
    ...state,
    signIn: handleSignIn,
    signUp: handleSignUp,
    signOut: handleSignOut,
    signInWithGoogle: handleSignInWithGoogle,
    signInWithGithub: handleSignInWithGithub,
    resetPassword: handleResetPassword,
    clearError,
    hasRole,
    isAdmin,
    refreshToken,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthContext(): AuthContextType {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuthContext must be used within an AuthProvider");
  }

  return context;
}
