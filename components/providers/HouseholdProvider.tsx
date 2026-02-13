"use client";

import {
  createContext,
  useContext,
  ReactNode,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from "react";
import { useAuthContext } from "./AuthProvider";
import {
  Household,
  HouseholdMember,
  HouseholdInvitation,
  UserRole,
} from "@/types/firestore";
import {
  getHousehold,
  getUserHouseholds,
  subscribeToHousehold,
  subscribeToUserHouseholds,
  subscribeToHouseholdInvitations,
  hasPermission as checkPermission,
  getUserRole,
  getMembersList,
  ROLE_PERMISSIONS,
} from "@/services/households";
import { Unsubscribe } from "firebase/firestore";

// ============================================
// Types
// ============================================

interface HouseholdState {
  households: Household[];
  currentHousehold: Household | null;
  currentHouseholdId: string | null;
  members: HouseholdMember[];
  invitations: HouseholdInvitation[];
  userRole: UserRole | null;
  loading: boolean;
  error: string | null;
}

interface HouseholdContextType extends HouseholdState {
  // Household selection
  selectHousehold: (householdId: string) => void;
  refreshHousehold: () => Promise<void>;
  refreshHouseholds: () => Promise<void>;

  // Permission checking
  hasPermission: (permission: string) => boolean;
  isOwner: boolean;
  isAdmin: boolean;
  canManageMembers: boolean;
  canInviteMembers: boolean;

  // State management
  clearError: () => void;
  setCurrentHouseholdId: (id: string | null) => void;
}

const HouseholdContext = createContext<HouseholdContextType | null>(null);

// Local storage key for persisting selected household
const HOUSEHOLD_STORAGE_KEY = "homestead_current_household";

// ============================================
// Provider Component
// ============================================

export function HouseholdProvider({ children }: { children: ReactNode }) {
  const { user } = useAuthContext();

  const [state, setState] = useState<HouseholdState>({
    households: [],
    currentHousehold: null,
    currentHouseholdId: null,
    members: [],
    invitations: [],
    userRole: null,
    loading: true,
    error: null,
  });

  // Load saved household ID from localStorage
  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedId = localStorage.getItem(HOUSEHOLD_STORAGE_KEY);
      if (savedId) {
        setState((prev) => ({ ...prev, currentHouseholdId: savedId }));
      }
    }
  }, []);

  // Subscribe to user's households
  useEffect(() => {
    if (!user?.uid) {
      setState((prev) => ({
        ...prev,
        households: [],
        currentHousehold: null,
        currentHouseholdId: null,
        members: [],
        invitations: [],
        userRole: null,
        loading: false,
      }));
      return;
    }

    setState((prev) => ({ ...prev, loading: true }));

    const unsubscribe = subscribeToUserHouseholds(
      user.uid,
      (households) => {
        setState((prev) => {
          // If no current household selected, auto-select first one
          let householdId = prev.currentHouseholdId;
          if (!householdId && households.length > 0) {
            householdId = households[0].id;
            if (typeof window !== "undefined") {
              localStorage.setItem(HOUSEHOLD_STORAGE_KEY, householdId);
            }
          }

          // If current household no longer exists, clear selection
          if (householdId && !households.find((h) => h.id === householdId)) {
            householdId = households.length > 0 ? households[0].id : null;
            if (typeof window !== "undefined") {
              if (householdId) {
                localStorage.setItem(HOUSEHOLD_STORAGE_KEY, householdId);
              } else {
                localStorage.removeItem(HOUSEHOLD_STORAGE_KEY);
              }
            }
          }

          return {
            ...prev,
            households,
            currentHouseholdId: householdId,
            loading: false,
          };
        });
      },
      (error) => {
        setState((prev) => ({
          ...prev,
          error: error.message,
          loading: false,
        }));
      }
    );

    return () => unsubscribe();
  }, [user?.uid]);

  // Subscribe to current household details
  useEffect(() => {
    if (!state.currentHouseholdId || !user?.uid) {
      setState((prev) => ({
        ...prev,
        currentHousehold: null,
        members: [],
        invitations: [],
        userRole: null,
      }));
      return;
    }

    const unsubscribes: Unsubscribe[] = [];

    // Subscribe to household
    const householdUnsub = subscribeToHousehold(
      state.currentHouseholdId,
      (household) => {
        if (household) {
          const members = getMembersList(household);
          const userRole = getUserRole(household, user.uid);

          setState((prev) => ({
            ...prev,
            currentHousehold: household,
            members,
            userRole,
          }));
        } else {
          setState((prev) => ({
            ...prev,
            currentHousehold: null,
            members: [],
            userRole: null,
          }));
        }
      },
      (error) => {
        setState((prev) => ({ ...prev, error: error.message }));
      }
    );
    unsubscribes.push(householdUnsub);

    // Subscribe to invitations
    const invitationsUnsub = subscribeToHouseholdInvitations(
      state.currentHouseholdId,
      (invitations) => {
        setState((prev) => ({ ...prev, invitations }));
      },
      (error) => {
        console.error("Error fetching invitations:", error);
      }
    );
    unsubscribes.push(invitationsUnsub);

    return () => {
      unsubscribes.forEach((unsub) => unsub());
    };
  }, [state.currentHouseholdId, user?.uid]);

  // Select a household
  const selectHousehold = useCallback((householdId: string) => {
    setState((prev) => ({ ...prev, currentHouseholdId: householdId }));
    if (typeof window !== "undefined") {
      localStorage.setItem(HOUSEHOLD_STORAGE_KEY, householdId);
    }
  }, []);

  // Refresh current household
  const refreshHousehold = useCallback(async () => {
    if (!state.currentHouseholdId) return;

    try {
      const household = await getHousehold(state.currentHouseholdId);
      if (household && user?.uid) {
        const members = getMembersList(household);
        const userRole = getUserRole(household, user.uid);

        setState((prev) => ({
          ...prev,
          currentHousehold: household,
          members,
          userRole,
        }));
      }
    } catch (error) {
      setState((prev) => ({
        ...prev,
        error: error instanceof Error ? error.message : "Failed to refresh household",
      }));
    }
  }, [state.currentHouseholdId, user?.uid]);

  // Refresh all households
  const refreshHouseholds = useCallback(async () => {
    if (!user?.uid) return;

    try {
      const households = await getUserHouseholds(user.uid);
      setState((prev) => ({ ...prev, households }));
    } catch (error) {
      setState((prev) => ({
        ...prev,
        error: error instanceof Error ? error.message : "Failed to refresh households",
      }));
    }
  }, [user?.uid]);

  // Set current household ID
  const setCurrentHouseholdId = useCallback((id: string | null) => {
    setState((prev) => ({ ...prev, currentHouseholdId: id }));
    if (typeof window !== "undefined") {
      if (id) {
        localStorage.setItem(HOUSEHOLD_STORAGE_KEY, id);
      } else {
        localStorage.removeItem(HOUSEHOLD_STORAGE_KEY);
      }
    }
  }, []);

  // Clear error
  const clearError = useCallback(() => {
    setState((prev) => ({ ...prev, error: null }));
  }, []);

  // Check permission
  const hasPermission = useCallback(
    (permission: string): boolean => {
      if (!state.currentHousehold || !user?.uid) return false;
      return checkPermission(state.currentHousehold, user.uid, permission);
    },
    [state.currentHousehold, user?.uid]
  );

  // Computed permission values
  const isOwner = state.userRole === "owner";
  const isAdmin = state.userRole === "owner" || state.userRole === "admin";
  const canManageMembers = useMemo(
    () => hasPermission("manage_members"),
    [hasPermission]
  );
  const canInviteMembers = useMemo(
    () => hasPermission("invite_members"),
    [hasPermission]
  );

  const value: HouseholdContextType = {
    ...state,
    selectHousehold,
    refreshHousehold,
    refreshHouseholds,
    hasPermission,
    isOwner,
    isAdmin,
    canManageMembers,
    canInviteMembers,
    clearError,
    setCurrentHouseholdId,
  };

  return (
    <HouseholdContext.Provider value={value}>
      {children}
    </HouseholdContext.Provider>
  );
}

// ============================================
// Hook
// ============================================

export function useHouseholdContext(): HouseholdContextType {
  const context = useContext(HouseholdContext);

  if (!context) {
    throw new Error("useHouseholdContext must be used within a HouseholdProvider");
  }

  return context;
}

// ============================================
// Convenience Hooks
// ============================================

/**
 * Get just the current household
 */
export function useCurrentHousehold() {
  const { currentHousehold, loading, error } = useHouseholdContext();
  return { household: currentHousehold, loading, error };
}

/**
 * Get all households for the user
 */
export function useHouseholds() {
  const { households, loading, error } = useHouseholdContext();
  return { households, loading, error };
}

/**
 * Get members of the current household
 */
export function useHouseholdMembers() {
  const { members, loading, error } = useHouseholdContext();
  return { members, loading, error };
}

/**
 * Get user's role in the current household
 */
export function useUserRole() {
  const { userRole, isOwner, isAdmin } = useHouseholdContext();
  return { role: userRole, isOwner, isAdmin };
}

/**
 * Get permissions for the current user in current household
 */
export function usePermissions() {
  const { userRole, hasPermission } = useHouseholdContext();

  const permissions = useMemo(() => {
    if (!userRole) return [];
    return ROLE_PERMISSIONS[userRole] || [];
  }, [userRole]);

  return { permissions, hasPermission };
}
