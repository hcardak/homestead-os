import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
  Timestamp,
  QueryDocumentSnapshot,
  Unsubscribe,
  writeBatch,
  arrayUnion,
  arrayRemove,
  runTransaction,
} from "firebase/firestore";
import { getFirebaseFirestore } from "@/lib/firebase";
import type {
  Household,
  HouseholdMember,
  HouseholdInvitation,
  HouseholdAddress,
  HouseholdType,
  UserRole,
  ActivityLog,
} from "@/types/firestore";

// ============================================
// Types
// ============================================

export interface CreateHouseholdInput {
  name: string;
  type: HouseholdType;
  description?: string;
  address: Omit<HouseholdAddress, "coordinates"> & {
    coordinates?: { latitude: number; longitude: number } | null;
  };
  details?: {
    bedrooms?: number;
    bathrooms?: number;
    squareFeet?: number;
    yearBuilt?: number;
    lotSize?: number;
    parkingSpaces?: number;
  };
  settings?: {
    defaultTaskAssignment?: "rotate" | "owner" | "unassigned";
    maintenanceReminderDays?: number;
    allowGuestAccess?: boolean;
  };
}

export interface UpdateHouseholdInput {
  name?: string;
  type?: HouseholdType;
  description?: string | null;
  photoURL?: string | null;
  address?: HouseholdAddress;
  details?: Partial<Household["details"]>;
  settings?: Partial<Household["settings"]>;
}

export interface InviteMemberInput {
  email: string;
  role: UserRole;
  message?: string;
}

export interface AcceptInvitationInput {
  userId: string;
  displayName: string;
  email: string;
  photoURL?: string | null;
}

// Permission definitions for each role
export const ROLE_PERMISSIONS: Record<UserRole, string[]> = {
  owner: [
    "manage_household",
    "manage_members",
    "invite_members",
    "remove_members",
    "change_roles",
    "delete_household",
    "manage_tasks",
    "manage_documents",
    "manage_maintenance",
    "manage_events",
    "manage_appliances",
    "view_all",
  ],
  admin: [
    "manage_members",
    "invite_members",
    "remove_members",
    "change_roles",
    "manage_tasks",
    "manage_documents",
    "manage_maintenance",
    "manage_events",
    "manage_appliances",
    "view_all",
  ],
  member: [
    "manage_tasks",
    "manage_documents",
    "manage_maintenance",
    "manage_events",
    "view_all",
  ],
  guest: ["view_all"],
};

// ============================================
// Helper Functions
// ============================================

function getHouseholdsCollection() {
  const db = getFirebaseFirestore();
  return collection(db, "households");
}

function getHouseholdRef(householdId: string) {
  const db = getFirebaseFirestore();
  return doc(db, "households", householdId);
}

function getInvitationsCollection(householdId: string) {
  const db = getFirebaseFirestore();
  return collection(db, "households", householdId, "invitations");
}

function getInvitationRef(householdId: string, invitationId: string) {
  const db = getFirebaseFirestore();
  return doc(db, "households", householdId, "invitations", invitationId);
}

function getActivityCollection(householdId: string) {
  const db = getFirebaseFirestore();
  return collection(db, "households", householdId, "activity");
}

function getUserRef(userId: string) {
  const db = getFirebaseFirestore();
  return doc(db, "users", userId);
}

function householdFromSnapshot(snapshot: QueryDocumentSnapshot): Household {
  const data = snapshot.data();
  return {
    id: snapshot.id,
    ...data,
  } as Household;
}

function invitationFromSnapshot(snapshot: QueryDocumentSnapshot): HouseholdInvitation {
  const data = snapshot.data();
  return {
    id: snapshot.id,
    ...data,
  } as HouseholdInvitation;
}

function generateInvitationToken(): string {
  return `inv_${Date.now()}_${Math.random().toString(36).substr(2, 16)}`;
}

// ============================================
// Permission Checking
// ============================================

/**
 * Check if a user has a specific permission in a household
 */
export function hasPermission(
  household: Household,
  userId: string,
  permission: string
): boolean {
  const member = household.members[userId];
  if (!member) return false;

  const rolePermissions = ROLE_PERMISSIONS[member.role];
  return rolePermissions.includes(permission);
}

/**
 * Check if a user can perform an action on another member
 */
export function canManageMember(
  household: Household,
  actorId: string,
  targetId: string,
  action: "remove" | "change_role"
): boolean {
  // Can't manage yourself
  if (actorId === targetId) return false;

  const actor = household.members[actorId];
  const target = household.members[targetId];

  if (!actor || !target) return false;

  // Owner can manage everyone
  if (actor.role === "owner") return true;

  // Admin can only manage members and guests
  if (actor.role === "admin") {
    return target.role === "member" || target.role === "guest";
  }

  return false;
}

/**
 * Get the roles a user can assign to others
 */
export function getAssignableRoles(userRole: UserRole): UserRole[] {
  switch (userRole) {
    case "owner":
      return ["admin", "member", "guest"];
    case "admin":
      return ["member", "guest"];
    default:
      return [];
  }
}

// ============================================
// Household CRUD Operations
// ============================================

/**
 * Create a new household
 */
export async function createHousehold(
  input: CreateHouseholdInput,
  ownerId: string,
  ownerDetails: { displayName: string; email: string; photoURL?: string | null }
): Promise<string> {
  const db = getFirebaseFirestore();
  const householdsRef = getHouseholdsCollection();

  // Create the owner member entry
  const ownerMember: HouseholdMember = {
    userId: ownerId,
    role: "owner",
    displayName: ownerDetails.displayName,
    email: ownerDetails.email,
    photoURL: ownerDetails.photoURL || null,
    joinedAt: Timestamp.now(),
    invitedBy: null,
  };

  const householdData = {
    name: input.name,
    type: input.type,
    description: input.description || null,
    photoURL: null,
    address: {
      street: input.address.street,
      unit: input.address.unit || null,
      city: input.address.city,
      state: input.address.state,
      postalCode: input.address.postalCode,
      country: input.address.country,
      coordinates: input.address.coordinates || null,
    },
    members: {
      [ownerId]: ownerMember,
    },
    memberIds: [ownerId],
    ownerId,
    details: {
      bedrooms: input.details?.bedrooms || null,
      bathrooms: input.details?.bathrooms || null,
      squareFeet: input.details?.squareFeet || null,
      yearBuilt: input.details?.yearBuilt || null,
      lotSize: input.details?.lotSize || null,
      parkingSpaces: input.details?.parkingSpaces || null,
    },
    settings: {
      defaultTaskAssignment: input.settings?.defaultTaskAssignment || "unassigned",
      maintenanceReminderDays: input.settings?.maintenanceReminderDays || 7,
      allowGuestAccess: input.settings?.allowGuestAccess || false,
    },
    stats: {
      totalTasks: 0,
      completedTasks: 0,
      pendingMaintenance: 0,
      upcomingEvents: 0,
    },
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  // Create household and update user in a transaction
  const householdId = await runTransaction(db, async (transaction) => {
    // Create the household
    const householdRef = doc(householdsRef);
    transaction.set(householdRef, householdData);

    // Update user's households map
    const userRef = getUserRef(ownerId);
    transaction.update(userRef, {
      [`households.${householdRef.id}`]: "owner",
      defaultHouseholdId: householdRef.id,
      updatedAt: serverTimestamp(),
    });

    return householdRef.id;
  });

  return householdId;
}

/**
 * Get a household by ID
 */
export async function getHousehold(householdId: string): Promise<Household | null> {
  const householdRef = getHouseholdRef(householdId);
  const snapshot = await getDoc(householdRef);

  if (!snapshot.exists()) {
    return null;
  }

  return {
    id: snapshot.id,
    ...snapshot.data(),
  } as Household;
}

/**
 * Get all households for a user
 */
export async function getUserHouseholds(userId: string): Promise<Household[]> {
  const householdsRef = getHouseholdsCollection();
  const q = query(
    householdsRef,
    where("memberIds", "array-contains", userId),
    orderBy("name", "asc")
  );

  const snapshot = await getDocs(q);
  return snapshot.docs.map(householdFromSnapshot);
}

/**
 * Update a household
 */
export async function updateHousehold(
  householdId: string,
  input: UpdateHouseholdInput,
  updatedBy: string
): Promise<void> {
  const householdRef = getHouseholdRef(householdId);

  const updateData: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (input.name !== undefined) updateData.name = input.name;
  if (input.type !== undefined) updateData.type = input.type;
  if (input.description !== undefined) updateData.description = input.description;
  if (input.photoURL !== undefined) updateData.photoURL = input.photoURL;
  if (input.address !== undefined) updateData.address = input.address;

  // Handle nested details updates
  if (input.details) {
    for (const [key, value] of Object.entries(input.details)) {
      if (value !== undefined) {
        updateData[`details.${key}`] = value;
      }
    }
  }

  // Handle nested settings updates
  if (input.settings) {
    for (const [key, value] of Object.entries(input.settings)) {
      if (value !== undefined) {
        updateData[`settings.${key}`] = value;
      }
    }
  }

  await updateDoc(householdRef, updateData);

  // Log activity
  await logActivity(householdId, {
    userId: updatedBy,
    userName: "", // Will be filled by the caller
    action: "settings_updated",
    entityType: "household",
    entityId: householdId,
    entityTitle: input.name || "Household",
    metadata: { changes: Object.keys(input) },
  });
}

/**
 * Delete a household
 * Only the owner can delete a household
 */
export async function deleteHousehold(
  householdId: string,
  requestingUserId: string
): Promise<void> {
  const db = getFirebaseFirestore();
  const household = await getHousehold(householdId);

  if (!household) {
    throw new Error("Household not found");
  }

  if (household.ownerId !== requestingUserId) {
    throw new Error("Only the owner can delete a household");
  }

  await runTransaction(db, async (transaction) => {
    // Remove household from all members' user documents
    for (const memberId of household.memberIds) {
      const userRef = getUserRef(memberId);
      transaction.update(userRef, {
        [`households.${householdId}`]: null,
        updatedAt: serverTimestamp(),
      });
    }

    // Delete the household document
    const householdRef = getHouseholdRef(householdId);
    transaction.delete(householdRef);
  });
}

// ============================================
// Member Management
// ============================================

/**
 * Send an invitation to join a household
 */
export async function inviteMember(
  householdId: string,
  input: InviteMemberInput,
  invitedBy: string,
  invitedByName: string
): Promise<string> {
  const household = await getHousehold(householdId);
  if (!household) {
    throw new Error("Household not found");
  }

  // Check if user already a member
  const existingMember = Object.values(household.members).find(
    (m) => m.email.toLowerCase() === input.email.toLowerCase()
  );
  if (existingMember) {
    throw new Error("User is already a member of this household");
  }

  // Check for existing pending invitation
  const invitationsRef = getInvitationsCollection(householdId);
  const existingInviteQuery = query(
    invitationsRef,
    where("email", "==", input.email.toLowerCase()),
    where("status", "==", "pending"),
    limit(1)
  );
  const existingInvites = await getDocs(existingInviteQuery);

  if (!existingInvites.empty) {
    throw new Error("An invitation has already been sent to this email");
  }

  // Create invitation
  const expiresAt = Timestamp.fromMillis(
    Date.now() + 7 * 24 * 60 * 60 * 1000 // 7 days
  );

  const invitationData = {
    householdId,
    householdName: household.name,
    email: input.email.toLowerCase(),
    role: input.role,
    invitedBy,
    invitedByName,
    status: "pending",
    expiresAt,
    acceptedAt: null,
    message: input.message || null,
    token: generateInvitationToken(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const docRef = await addDoc(invitationsRef, invitationData);
  return docRef.id;
}

/**
 * Get pending invitations for a household
 */
export async function getHouseholdInvitations(
  householdId: string
): Promise<HouseholdInvitation[]> {
  const invitationsRef = getInvitationsCollection(householdId);
  const q = query(
    invitationsRef,
    where("status", "==", "pending"),
    orderBy("createdAt", "desc")
  );

  const snapshot = await getDocs(q);
  return snapshot.docs.map(invitationFromSnapshot);
}

/**
 * Get invitations for a user by email
 */
export async function getUserInvitations(email: string): Promise<HouseholdInvitation[]> {
  const db = getFirebaseFirestore();
  const householdsRef = getHouseholdsCollection();

  // We need to query across all households
  // This is a limitation - in production, you might want a separate top-level invitations collection
  const householdsSnapshot = await getDocs(householdsRef);
  const invitations: HouseholdInvitation[] = [];

  for (const householdDoc of householdsSnapshot.docs) {
    const invitationsRef = collection(db, "households", householdDoc.id, "invitations");
    const q = query(
      invitationsRef,
      where("email", "==", email.toLowerCase()),
      where("status", "==", "pending")
    );

    const invitationsSnapshot = await getDocs(q);
    invitations.push(...invitationsSnapshot.docs.map(invitationFromSnapshot));
  }

  // Filter out expired invitations
  const now = Timestamp.now();
  return invitations.filter((inv) => inv.expiresAt.toMillis() > now.toMillis());
}

/**
 * Accept an invitation
 */
export async function acceptInvitation(
  householdId: string,
  invitationId: string,
  input: AcceptInvitationInput
): Promise<void> {
  const db = getFirebaseFirestore();
  const invitationRef = getInvitationRef(householdId, invitationId);
  const invitationSnapshot = await getDoc(invitationRef);

  if (!invitationSnapshot.exists()) {
    throw new Error("Invitation not found");
  }

  const invitation = {
    id: invitationSnapshot.id,
    ...invitationSnapshot.data(),
  } as HouseholdInvitation;

  // Validate invitation
  if (invitation.status !== "pending") {
    throw new Error("Invitation is no longer valid");
  }

  if (invitation.expiresAt.toMillis() < Date.now()) {
    throw new Error("Invitation has expired");
  }

  if (invitation.email.toLowerCase() !== input.email.toLowerCase()) {
    throw new Error("Email does not match invitation");
  }

  // Create member entry
  const newMember: HouseholdMember = {
    userId: input.userId,
    role: invitation.role,
    displayName: input.displayName,
    email: input.email,
    photoURL: input.photoURL || null,
    joinedAt: Timestamp.now(),
    invitedBy: invitation.invitedBy,
  };

  await runTransaction(db, async (transaction) => {
    // Update invitation status
    transaction.update(invitationRef, {
      status: "accepted",
      acceptedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // Add member to household
    const householdRef = getHouseholdRef(householdId);
    transaction.update(householdRef, {
      [`members.${input.userId}`]: newMember,
      memberIds: arrayUnion(input.userId),
      updatedAt: serverTimestamp(),
    });

    // Update user's households map
    const userRef = getUserRef(input.userId);
    transaction.update(userRef, {
      [`households.${householdId}`]: invitation.role,
      updatedAt: serverTimestamp(),
    });
  });

  // Log activity
  await logActivity(householdId, {
    userId: input.userId,
    userName: input.displayName,
    action: "member_joined",
    entityType: "member",
    entityId: input.userId,
    entityTitle: input.displayName,
    metadata: { role: invitation.role, invitedBy: invitation.invitedByName },
  });
}

/**
 * Decline an invitation
 */
export async function declineInvitation(
  householdId: string,
  invitationId: string
): Promise<void> {
  const invitationRef = getInvitationRef(householdId, invitationId);

  await updateDoc(invitationRef, {
    status: "declined",
    updatedAt: serverTimestamp(),
  });
}

/**
 * Cancel/revoke an invitation
 */
export async function cancelInvitation(
  householdId: string,
  invitationId: string
): Promise<void> {
  const invitationRef = getInvitationRef(householdId, invitationId);
  await deleteDoc(invitationRef);
}

/**
 * Remove a member from a household
 */
export async function removeMember(
  householdId: string,
  memberId: string,
  removedBy: string
): Promise<void> {
  const db = getFirebaseFirestore();
  const household = await getHousehold(householdId);

  if (!household) {
    throw new Error("Household not found");
  }

  const member = household.members[memberId];
  if (!member) {
    throw new Error("Member not found in household");
  }

  // Cannot remove the owner
  if (member.role === "owner") {
    throw new Error("Cannot remove the owner from the household");
  }

  // Check permissions
  if (!canManageMember(household, removedBy, memberId, "remove")) {
    throw new Error("You do not have permission to remove this member");
  }

  await runTransaction(db, async (transaction) => {
    // Remove member from household
    const householdRef = getHouseholdRef(householdId);

    // Create updated members object without the removed member
    const updatedMembers = { ...household.members };
    delete updatedMembers[memberId];

    transaction.update(householdRef, {
      members: updatedMembers,
      memberIds: arrayRemove(memberId),
      updatedAt: serverTimestamp(),
    });

    // Update user's households map
    const userRef = getUserRef(memberId);

    // We need to delete the specific household key
    transaction.update(userRef, {
      [`households.${householdId}`]: null,
      updatedAt: serverTimestamp(),
    });
  });

  // Log activity
  await logActivity(householdId, {
    userId: removedBy,
    userName: household.members[removedBy]?.displayName || "Unknown",
    action: "member_left",
    entityType: "member",
    entityId: memberId,
    entityTitle: member.displayName,
    metadata: { reason: "removed" },
  });
}

/**
 * Member leaves household voluntarily
 */
export async function leaveHousehold(
  householdId: string,
  userId: string
): Promise<void> {
  const db = getFirebaseFirestore();
  const household = await getHousehold(householdId);

  if (!household) {
    throw new Error("Household not found");
  }

  const member = household.members[userId];
  if (!member) {
    throw new Error("You are not a member of this household");
  }

  // Owner cannot leave - must transfer ownership or delete household
  if (member.role === "owner") {
    throw new Error("Owner cannot leave the household. Transfer ownership first or delete the household.");
  }

  await runTransaction(db, async (transaction) => {
    // Remove member from household
    const householdRef = getHouseholdRef(householdId);

    const updatedMembers = { ...household.members };
    delete updatedMembers[userId];

    transaction.update(householdRef, {
      members: updatedMembers,
      memberIds: arrayRemove(userId),
      updatedAt: serverTimestamp(),
    });

    // Update user's households map
    const userRef = getUserRef(userId);
    transaction.update(userRef, {
      [`households.${householdId}`]: null,
      updatedAt: serverTimestamp(),
    });
  });

  // Log activity
  await logActivity(householdId, {
    userId,
    userName: member.displayName,
    action: "member_left",
    entityType: "member",
    entityId: userId,
    entityTitle: member.displayName,
    metadata: { reason: "left" },
  });
}

/**
 * Change a member's role
 */
export async function changeMemberRole(
  householdId: string,
  memberId: string,
  newRole: UserRole,
  changedBy: string
): Promise<void> {
  const db = getFirebaseFirestore();
  const household = await getHousehold(householdId);

  if (!household) {
    throw new Error("Household not found");
  }

  const member = household.members[memberId];
  if (!member) {
    throw new Error("Member not found in household");
  }

  const actor = household.members[changedBy];
  if (!actor) {
    throw new Error("You are not a member of this household");
  }

  // Cannot change owner's role (must transfer ownership instead)
  if (member.role === "owner") {
    throw new Error("Cannot change owner's role. Use transfer ownership instead.");
  }

  // Check if actor can assign this role
  const assignableRoles = getAssignableRoles(actor.role);
  if (!assignableRoles.includes(newRole)) {
    throw new Error(`You cannot assign the ${newRole} role`);
  }

  // Check permissions
  if (!canManageMember(household, changedBy, memberId, "change_role")) {
    throw new Error("You do not have permission to change this member's role");
  }

  await runTransaction(db, async (transaction) => {
    // Update member's role in household
    const householdRef = getHouseholdRef(householdId);
    transaction.update(householdRef, {
      [`members.${memberId}.role`]: newRole,
      updatedAt: serverTimestamp(),
    });

    // Update user's households map
    const userRef = getUserRef(memberId);
    transaction.update(userRef, {
      [`households.${householdId}`]: newRole,
      updatedAt: serverTimestamp(),
    });
  });
}

/**
 * Transfer ownership to another member
 */
export async function transferOwnership(
  householdId: string,
  newOwnerId: string,
  currentOwnerId: string
): Promise<void> {
  const db = getFirebaseFirestore();
  const household = await getHousehold(householdId);

  if (!household) {
    throw new Error("Household not found");
  }

  // Verify current owner
  if (household.ownerId !== currentOwnerId) {
    throw new Error("Only the current owner can transfer ownership");
  }

  // Verify new owner is a member
  const newOwner = household.members[newOwnerId];
  if (!newOwner) {
    throw new Error("New owner must be an existing member");
  }

  await runTransaction(db, async (transaction) => {
    const householdRef = getHouseholdRef(householdId);

    // Update household
    transaction.update(householdRef, {
      ownerId: newOwnerId,
      [`members.${newOwnerId}.role`]: "owner",
      [`members.${currentOwnerId}.role`]: "admin", // Demote to admin
      updatedAt: serverTimestamp(),
    });

    // Update new owner's user document
    const newOwnerRef = getUserRef(newOwnerId);
    transaction.update(newOwnerRef, {
      [`households.${householdId}`]: "owner",
      updatedAt: serverTimestamp(),
    });

    // Update old owner's user document
    const oldOwnerRef = getUserRef(currentOwnerId);
    transaction.update(oldOwnerRef, {
      [`households.${householdId}`]: "admin",
      updatedAt: serverTimestamp(),
    });
  });
}

// ============================================
// Activity Logging
// ============================================

/**
 * Log an activity in a household
 */
export async function logActivity(
  householdId: string,
  activity: Omit<ActivityLog, "id" | "householdId" | "createdAt" | "updatedAt">
): Promise<string> {
  const activityRef = getActivityCollection(householdId);

  const activityData = {
    householdId,
    ...activity,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const docRef = await addDoc(activityRef, activityData);
  return docRef.id;
}

/**
 * Get recent activity for a household
 */
export async function getRecentActivity(
  householdId: string,
  limitCount: number = 50
): Promise<ActivityLog[]> {
  const activityRef = getActivityCollection(householdId);
  const q = query(
    activityRef,
    orderBy("createdAt", "desc"),
    limit(limitCount)
  );

  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  })) as ActivityLog[];
}

// ============================================
// Real-time Subscriptions
// ============================================

/**
 * Subscribe to household updates
 */
export function subscribeToHousehold(
  householdId: string,
  callback: (household: Household | null) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const householdRef = getHouseholdRef(householdId);

  return onSnapshot(
    householdRef,
    (snapshot) => {
      if (snapshot.exists()) {
        callback({
          id: snapshot.id,
          ...snapshot.data(),
        } as Household);
      } else {
        callback(null);
      }
    },
    onError
  );
}

/**
 * Subscribe to user's households
 */
export function subscribeToUserHouseholds(
  userId: string,
  callback: (households: Household[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const householdsRef = getHouseholdsCollection();
  const q = query(
    householdsRef,
    where("memberIds", "array-contains", userId),
    orderBy("name", "asc")
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const households = snapshot.docs.map(householdFromSnapshot);
      callback(households);
    },
    onError
  );
}

/**
 * Subscribe to household invitations
 */
export function subscribeToHouseholdInvitations(
  householdId: string,
  callback: (invitations: HouseholdInvitation[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const invitationsRef = getInvitationsCollection(householdId);
  const q = query(
    invitationsRef,
    where("status", "==", "pending"),
    orderBy("createdAt", "desc")
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const invitations = snapshot.docs.map(invitationFromSnapshot);
      callback(invitations);
    },
    onError
  );
}

/**
 * Subscribe to activity feed
 */
export function subscribeToActivity(
  householdId: string,
  callback: (activities: ActivityLog[]) => void,
  limitCount: number = 20,
  onError?: (error: Error) => void
): Unsubscribe {
  const activityRef = getActivityCollection(householdId);
  const q = query(
    activityRef,
    orderBy("createdAt", "desc"),
    limit(limitCount)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const activities = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as ActivityLog[];
      callback(activities);
    },
    onError
  );
}

// ============================================
// Utility Functions
// ============================================

/**
 * Get members list as array
 */
export function getMembersList(household: Household): HouseholdMember[] {
  return Object.values(household.members).sort((a, b) => {
    // Sort by role priority: owner > admin > member > guest
    const roleOrder: Record<UserRole, number> = {
      owner: 0,
      admin: 1,
      member: 2,
      guest: 3,
    };
    return roleOrder[a.role] - roleOrder[b.role];
  });
}

/**
 * Get member count by role
 */
export function getMemberCountByRole(household: Household): Record<UserRole, number> {
  const counts: Record<UserRole, number> = {
    owner: 0,
    admin: 0,
    member: 0,
    guest: 0,
  };

  for (const member of Object.values(household.members)) {
    counts[member.role]++;
  }

  return counts;
}

/**
 * Check if user is a member of the household
 */
export function isMember(household: Household, userId: string): boolean {
  return household.memberIds.includes(userId);
}

/**
 * Get user's role in the household
 */
export function getUserRole(household: Household, userId: string): UserRole | null {
  const member = household.members[userId];
  return member?.role || null;
}
