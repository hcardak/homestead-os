/**
 * @fileoverview Household State Store (Zustand)
 *
 * Manages household data, members, invitations, and user roles.
 * Supports multi-household architecture where users can belong to multiple households.
 *
 * @module store/householdStore
 *
 * State:
 * - households: Household[] - All households user belongs to
 * - currentHousehold: Household | null - Currently active household
 * - members: HouseholdMember[] - Members of current household
 * - invitations: HouseholdInvitation[] - Pending invitations
 * - userRole: UserRole - Current user's role in active household
 *
 * Features:
 * - Multi-household support
 * - Member management (invite, remove, change role)
 * - Role-based permission selectors
 * - Activity logging
 * - Real-time subscription to household changes
 *
 * Roles: owner > admin > member > guest
 *
 * @example
 * // Check user permissions
 * const canInvite = useHouseholdStore(selectCanInviteMembers);
 * const isOwner = useHouseholdStore(selectIsOwner);
 *
 * @example
 * // Invite a new member
 * await inviteMember(householdId, 'email@example.com', 'member');
 */

import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";
import { Unsubscribe } from "firebase/firestore";
import type {
  Household,
  HouseholdMember,
  HouseholdInvitation,
  UserRole,
  ActivityLog,
} from "@/types/firestore";
import {
  getHousehold,
  getUserHouseholds,
  createHousehold,
  updateHousehold,
  deleteHousehold,
  inviteMember,
  acceptInvitation,
  declineInvitation,
  cancelInvitation,
  removeMember,
  leaveHousehold,
  changeMemberRole,
  transferOwnership,
  getHouseholdInvitations,
  getUserInvitations,
  getRecentActivity,
  subscribeToHousehold,
  subscribeToUserHouseholds,
  subscribeToHouseholdInvitations,
  subscribeToActivity,
  hasPermission as checkPermission,
  getUserRole,
  getMembersList,
  ROLE_PERMISSIONS,
  CreateHouseholdInput,
  UpdateHouseholdInput,
  InviteMemberInput,
  AcceptInvitationInput,
} from "@/services/households";

// ============================================
// Types
// ============================================

interface HouseholdStoreState {
  // Data
  households: Household[];
  currentHousehold: Household | null;
  currentHouseholdId: string | null;
  members: HouseholdMember[];
  invitations: HouseholdInvitation[];
  pendingInvitations: HouseholdInvitation[]; // Invitations for the user
  activity: ActivityLog[];
  userRole: UserRole | null;

  // Loading states
  isLoading: boolean;
  isCreating: boolean;
  isUpdating: boolean;
  isInviting: boolean;

  // Error state
  error: string | null;
}

interface HouseholdStoreActions {
  // Initialization
  initialize: (userId: string) => void;
  cleanup: () => void;

  // Household selection
  selectHousehold: (householdId: string) => void;
  setCurrentHouseholdId: (id: string | null) => void;

  // Household CRUD
  createHousehold: (
    input: CreateHouseholdInput,
    ownerId: string,
    ownerDetails: { displayName: string; email: string; photoURL?: string | null }
  ) => Promise<string>;
  updateHousehold: (
    householdId: string,
    input: UpdateHouseholdInput,
    updatedBy: string
  ) => Promise<void>;
  deleteHousehold: (householdId: string, requestingUserId: string) => Promise<void>;

  // Member management
  inviteMember: (
    householdId: string,
    input: InviteMemberInput,
    invitedBy: string,
    invitedByName: string
  ) => Promise<string>;
  acceptInvitation: (
    householdId: string,
    invitationId: string,
    input: AcceptInvitationInput
  ) => Promise<void>;
  declineInvitation: (householdId: string, invitationId: string) => Promise<void>;
  cancelInvitation: (householdId: string, invitationId: string) => Promise<void>;
  removeMember: (
    householdId: string,
    memberId: string,
    removedBy: string
  ) => Promise<void>;
  leaveHousehold: (householdId: string, userId: string) => Promise<void>;
  changeMemberRole: (
    householdId: string,
    memberId: string,
    newRole: UserRole,
    changedBy: string
  ) => Promise<void>;
  transferOwnership: (
    householdId: string,
    newOwnerId: string,
    currentOwnerId: string
  ) => Promise<void>;

  // Refresh data
  refreshHousehold: () => Promise<void>;
  refreshHouseholds: (userId: string) => Promise<void>;
  refreshInvitations: (householdId: string) => Promise<void>;
  refreshPendingInvitations: (email: string) => Promise<void>;
  refreshActivity: (householdId: string) => Promise<void>;

  // Permissions
  hasPermission: (permission: string) => boolean;

  // Error handling
  clearError: () => void;
}

export type HouseholdStore = HouseholdStoreState & HouseholdStoreActions;

// Storage key for persisting selected household
const HOUSEHOLD_STORAGE_KEY = "homestead_current_household";

// ============================================
// Store
// ============================================

// Store subscriptions for cleanup
let householdsUnsubscribe: Unsubscribe | null = null;
let householdUnsubscribe: Unsubscribe | null = null;
let invitationsUnsubscribe: Unsubscribe | null = null;
let activityUnsubscribe: Unsubscribe | null = null;
let currentUserId: string | null = null;

export const useHouseholdStore = create<HouseholdStore>()(
  subscribeWithSelector((set, get) => ({
    // Initial state
    households: [],
    currentHousehold: null,
    currentHouseholdId: null,
    members: [],
    invitations: [],
    pendingInvitations: [],
    activity: [],
    userRole: null,
    isLoading: true,
    isCreating: false,
    isUpdating: false,
    isInviting: false,
    error: null,

    // Initialize the store
    initialize: (userId: string) => {
      // Cleanup existing subscriptions
      get().cleanup();
      currentUserId = userId;

      set({ isLoading: true, error: null });

      // Load saved household ID from localStorage
      let savedHouseholdId: string | null = null;
      if (typeof window !== "undefined") {
        savedHouseholdId = localStorage.getItem(HOUSEHOLD_STORAGE_KEY);
      }

      // Subscribe to user's households
      householdsUnsubscribe = subscribeToUserHouseholds(
        userId,
        (households) => {
          const state = get();
          let householdId = state.currentHouseholdId || savedHouseholdId;

          // Auto-select first household if none selected
          if (!householdId && households.length > 0) {
            householdId = households[0].id;
            if (typeof window !== "undefined") {
              localStorage.setItem(HOUSEHOLD_STORAGE_KEY, householdId);
            }
          }

          // If current household no longer exists, select first available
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

          set({
            households,
            currentHouseholdId: householdId,
            isLoading: false,
          });

          // Subscribe to selected household details
          if (householdId) {
            get().selectHousehold(householdId);
          }
        },
        (error) => {
          set({ error: error.message, isLoading: false });
        }
      );
    },

    // Cleanup subscriptions
    cleanup: () => {
      if (householdsUnsubscribe) {
        householdsUnsubscribe();
        householdsUnsubscribe = null;
      }
      if (householdUnsubscribe) {
        householdUnsubscribe();
        householdUnsubscribe = null;
      }
      if (invitationsUnsubscribe) {
        invitationsUnsubscribe();
        invitationsUnsubscribe = null;
      }
      if (activityUnsubscribe) {
        activityUnsubscribe();
        activityUnsubscribe = null;
      }
      currentUserId = null;

      set({
        households: [],
        currentHousehold: null,
        currentHouseholdId: null,
        members: [],
        invitations: [],
        activity: [],
        userRole: null,
        isLoading: false,
        error: null,
      });
    },

    // Select a household
    selectHousehold: (householdId: string) => {
      // Cleanup existing subscriptions
      if (householdUnsubscribe) {
        householdUnsubscribe();
        householdUnsubscribe = null;
      }
      if (invitationsUnsubscribe) {
        invitationsUnsubscribe();
        invitationsUnsubscribe = null;
      }
      if (activityUnsubscribe) {
        activityUnsubscribe();
        activityUnsubscribe = null;
      }

      // Save to localStorage
      if (typeof window !== "undefined") {
        localStorage.setItem(HOUSEHOLD_STORAGE_KEY, householdId);
      }

      set({ currentHouseholdId: householdId, isLoading: true });

      // Subscribe to household
      householdUnsubscribe = subscribeToHousehold(
        householdId,
        (household) => {
          if (household && currentUserId) {
            const members = getMembersList(household);
            const userRole = getUserRole(household, currentUserId);

            set({
              currentHousehold: household,
              members,
              userRole,
              isLoading: false,
            });
          } else {
            set({
              currentHousehold: null,
              members: [],
              userRole: null,
              isLoading: false,
            });
          }
        },
        (error) => {
          set({ error: error.message, isLoading: false });
        }
      );

      // Subscribe to invitations
      invitationsUnsubscribe = subscribeToHouseholdInvitations(
        householdId,
        (invitations) => {
          set({ invitations });
        }
      );

      // Subscribe to activity
      activityUnsubscribe = subscribeToActivity(householdId, (activity) => {
        set({ activity });
      });
    },

    // Set current household ID
    setCurrentHouseholdId: (id: string | null) => {
      if (typeof window !== "undefined") {
        if (id) {
          localStorage.setItem(HOUSEHOLD_STORAGE_KEY, id);
        } else {
          localStorage.removeItem(HOUSEHOLD_STORAGE_KEY);
        }
      }

      if (id) {
        get().selectHousehold(id);
      } else {
        set({
          currentHouseholdId: null,
          currentHousehold: null,
          members: [],
          invitations: [],
          activity: [],
          userRole: null,
        });
      }
    },

    // Create household
    createHousehold: async (input, ownerId, ownerDetails) => {
      set({ isCreating: true, error: null });
      try {
        const householdId = await createHousehold(input, ownerId, ownerDetails);
        // Refresh will happen via subscription
        set({ isCreating: false });
        return householdId;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to create household";
        set({ error: message, isCreating: false });
        throw error;
      }
    },

    // Update household
    updateHousehold: async (householdId, input, updatedBy) => {
      set({ isUpdating: true, error: null });
      try {
        await updateHousehold(householdId, input, updatedBy);
        set({ isUpdating: false });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to update household";
        set({ error: message, isUpdating: false });
        throw error;
      }
    },

    // Delete household
    deleteHousehold: async (householdId, requestingUserId) => {
      set({ isUpdating: true, error: null });
      try {
        await deleteHousehold(householdId, requestingUserId);
        set({ isUpdating: false });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to delete household";
        set({ error: message, isUpdating: false });
        throw error;
      }
    },

    // Invite member
    inviteMember: async (householdId, input, invitedBy, invitedByName) => {
      set({ isInviting: true, error: null });
      try {
        const invitationId = await inviteMember(householdId, input, invitedBy, invitedByName);
        set({ isInviting: false });
        return invitationId;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to send invitation";
        set({ error: message, isInviting: false });
        throw error;
      }
    },

    // Accept invitation
    acceptInvitation: async (householdId, invitationId, input) => {
      set({ isUpdating: true, error: null });
      try {
        await acceptInvitation(householdId, invitationId, input);
        set({ isUpdating: false });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to accept invitation";
        set({ error: message, isUpdating: false });
        throw error;
      }
    },

    // Decline invitation
    declineInvitation: async (householdId, invitationId) => {
      set({ isUpdating: true, error: null });
      try {
        await declineInvitation(householdId, invitationId);
        // Remove from pending invitations locally
        set((state) => ({
          pendingInvitations: state.pendingInvitations.filter(
            (inv) => inv.id !== invitationId
          ),
          isUpdating: false,
        }));
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to decline invitation";
        set({ error: message, isUpdating: false });
        throw error;
      }
    },

    // Cancel invitation
    cancelInvitation: async (householdId, invitationId) => {
      set({ isUpdating: true, error: null });
      try {
        await cancelInvitation(householdId, invitationId);
        set({ isUpdating: false });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to cancel invitation";
        set({ error: message, isUpdating: false });
        throw error;
      }
    },

    // Remove member
    removeMember: async (householdId, memberId, removedBy) => {
      set({ isUpdating: true, error: null });
      try {
        await removeMember(householdId, memberId, removedBy);
        set({ isUpdating: false });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to remove member";
        set({ error: message, isUpdating: false });
        throw error;
      }
    },

    // Leave household
    leaveHousehold: async (householdId, userId) => {
      set({ isUpdating: true, error: null });
      try {
        await leaveHousehold(householdId, userId);
        set({ isUpdating: false });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to leave household";
        set({ error: message, isUpdating: false });
        throw error;
      }
    },

    // Change member role
    changeMemberRole: async (householdId, memberId, newRole, changedBy) => {
      set({ isUpdating: true, error: null });
      try {
        await changeMemberRole(householdId, memberId, newRole, changedBy);
        set({ isUpdating: false });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to change role";
        set({ error: message, isUpdating: false });
        throw error;
      }
    },

    // Transfer ownership
    transferOwnership: async (householdId, newOwnerId, currentOwnerId) => {
      set({ isUpdating: true, error: null });
      try {
        await transferOwnership(householdId, newOwnerId, currentOwnerId);
        set({ isUpdating: false });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to transfer ownership";
        set({ error: message, isUpdating: false });
        throw error;
      }
    },

    // Refresh current household
    refreshHousehold: async () => {
      const { currentHouseholdId } = get();
      if (!currentHouseholdId) return;

      try {
        const household = await getHousehold(currentHouseholdId);
        if (household && currentUserId) {
          const members = getMembersList(household);
          const userRole = getUserRole(household, currentUserId);

          set({ currentHousehold: household, members, userRole });
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to refresh";
        set({ error: message });
      }
    },

    // Refresh all households
    refreshHouseholds: async (userId) => {
      try {
        const households = await getUserHouseholds(userId);
        set({ households });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to refresh households";
        set({ error: message });
      }
    },

    // Refresh invitations
    refreshInvitations: async (householdId) => {
      try {
        const invitations = await getHouseholdInvitations(householdId);
        set({ invitations });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to refresh invitations";
        set({ error: message });
      }
    },

    // Refresh pending invitations for user
    refreshPendingInvitations: async (email) => {
      try {
        const pendingInvitations = await getUserInvitations(email);
        set({ pendingInvitations });
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Failed to refresh pending invitations";
        set({ error: message });
      }
    },

    // Refresh activity
    refreshActivity: async (householdId) => {
      try {
        const activity = await getRecentActivity(householdId);
        set({ activity });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to refresh activity";
        set({ error: message });
      }
    },

    // Check permission
    hasPermission: (permission) => {
      const { currentHousehold } = get();
      if (!currentHousehold || !currentUserId) return false;
      return checkPermission(currentHousehold, currentUserId, permission);
    },

    // Clear error
    clearError: () => {
      set({ error: null });
    },
  }))
);

// ============================================
// Selectors
// ============================================

export const selectHouseholds = (state: HouseholdStore) => state.households;
export const selectCurrentHousehold = (state: HouseholdStore) => state.currentHousehold;
export const selectCurrentHouseholdId = (state: HouseholdStore) => state.currentHouseholdId;
export const selectMembers = (state: HouseholdStore) => state.members;
export const selectInvitations = (state: HouseholdStore) => state.invitations;
export const selectPendingInvitations = (state: HouseholdStore) => state.pendingInvitations;
export const selectActivity = (state: HouseholdStore) => state.activity;
export const selectUserRole = (state: HouseholdStore) => state.userRole;
export const selectIsLoading = (state: HouseholdStore) => state.isLoading;
export const selectIsCreating = (state: HouseholdStore) => state.isCreating;
export const selectIsUpdating = (state: HouseholdStore) => state.isUpdating;
export const selectIsInviting = (state: HouseholdStore) => state.isInviting;
export const selectError = (state: HouseholdStore) => state.error;

// Derived selectors
export const selectIsOwner = (state: HouseholdStore) => state.userRole === "owner";
export const selectIsAdmin = (state: HouseholdStore) =>
  state.userRole === "owner" || state.userRole === "admin";

export const selectCanManageMembers = (state: HouseholdStore) => {
  if (!state.currentHousehold || !currentUserId) return false;
  return checkPermission(state.currentHousehold, currentUserId, "manage_members");
};

export const selectCanInviteMembers = (state: HouseholdStore) => {
  if (!state.currentHousehold || !currentUserId) return false;
  return checkPermission(state.currentHousehold, currentUserId, "invite_members");
};

export const selectMemberById = (memberId: string) => (state: HouseholdStore) =>
  state.members.find((m) => m.userId === memberId);

export const selectHouseholdById = (householdId: string) => (state: HouseholdStore) =>
  state.households.find((h) => h.id === householdId);

export const selectMembersByRole = (role: UserRole) => (state: HouseholdStore) =>
  state.members.filter((m) => m.role === role);

export const selectMemberCount = (state: HouseholdStore) => state.members.length;

export const selectUserPermissions = (state: HouseholdStore) => {
  if (!state.userRole) return [];
  return ROLE_PERMISSIONS[state.userRole] || [];
};
