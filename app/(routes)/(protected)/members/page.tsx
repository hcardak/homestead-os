"use client";

import { useEffect, useState } from "react";
import { useAuthContext } from "@/components/providers/AuthProvider";
import {
  useHouseholdStore,
  selectCurrentHousehold,
  selectMembers,
  selectInvitations,
  selectUserRole,
  selectIsLoading,
  selectIsInviting,
  selectIsUpdating,
  selectError,
  selectCanInviteMembers,
  selectCanManageMembers,
} from "@/store/householdStore";
import {
  MembersList,
  InviteForm,
  InvitationsList,
} from "@/components/household";
import { Button, Alert } from "@/components/ui";
import { getAssignableRoles } from "@/services/households";
import type { UserRole } from "@/types/firestore";

export default function MembersPage() {
  const { user } = useAuthContext();
  const [activeTab, setActiveTab] = useState<"members" | "invitations">("members");

  // Store state
  const household = useHouseholdStore(selectCurrentHousehold);
  const members = useHouseholdStore(selectMembers);
  const invitations = useHouseholdStore(selectInvitations);
  const userRole = useHouseholdStore(selectUserRole);
  const isLoading = useHouseholdStore(selectIsLoading);
  const isInviting = useHouseholdStore(selectIsInviting);
  const isUpdating = useHouseholdStore(selectIsUpdating);
  const error = useHouseholdStore(selectError);
  const canInviteMembers = useHouseholdStore(selectCanInviteMembers);
  const canManageMembers = useHouseholdStore(selectCanManageMembers);

  // Store actions
  const {
    initialize,
    cleanup,
    inviteMember,
    cancelInvitation,
    removeMember,
    changeMemberRole,
    transferOwnership,
    clearError,
  } = useHouseholdStore();

  // Initialize store
  useEffect(() => {
    if (user?.uid) {
      initialize(user.uid);
    }

    return () => {
      cleanup();
    };
  }, [user?.uid, initialize, cleanup]);

  const handleInvite = async (email: string, role: UserRole, message?: string) => {
    if (!household || !user?.uid) return;

    await inviteMember(
      household.id,
      { email, role, message },
      user.uid,
      user.displayName || user.email || "Unknown"
    );
  };

  const handleCancelInvitation = async (invitationId: string) => {
    if (!household) return;
    await cancelInvitation(household.id, invitationId);
  };

  const handleRemoveMember = async (memberId: string) => {
    if (!household || !user?.uid) return;
    await removeMember(household.id, memberId, user.uid);
  };

  const handleChangeRole = async (memberId: string, newRole: UserRole) => {
    if (!household || !user?.uid) return;
    await changeMemberRole(household.id, memberId, newRole, user.uid);
  };

  const handleTransferOwnership = async (newOwnerId: string) => {
    if (!household || !user?.uid) return;
    await transferOwnership(household.id, newOwnerId, user.uid);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-cream-50">
        <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex items-center justify-center py-16">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-cream-300 border-t-primary-600" />
          </div>
        </div>
      </div>
    );
  }

  if (!household) {
    return (
      <div className="min-h-screen bg-cream-50">
        <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="rounded-lg border border-cream-200 bg-white p-8 text-center">
            <h2 className="font-serif text-xl text-charcoal-900">No Household Selected</h2>
            <p className="mt-2 text-charcoal-500">
              Please select or create a household to manage members.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const assignableRoles = userRole ? getAssignableRoles(userRole) : [];

  return (
    <div className="min-h-screen bg-cream-50">
      {/* Header */}
      <div className="border-b border-cream-200 bg-white">
        <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="font-serif text-2xl text-charcoal-900">Members</h1>
              <p className="mt-1 text-sm text-charcoal-500">
                Manage members of {household.name}
              </p>
            </div>
            <div className="text-sm text-charcoal-500">
              {members.length} member{members.length !== 1 ? "s" : ""}
              {invitations.length > 0 && (
                <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-amber-800">
                  {invitations.length} pending
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="mx-auto max-w-5xl px-4 pt-4 sm:px-6 lg:px-8">
          <Alert variant="error" onClose={clearError}>{error}</Alert>
        </div>
      )}

      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 lg:flex-row">
          {/* Sidebar */}
          <aside className="w-full lg:w-64">
            <nav className="space-y-1 rounded-lg border border-cream-200 bg-white p-2 shadow-editorial">
              <button
                onClick={() => setActiveTab("members")}
                className={`flex w-full items-center justify-between rounded-sm px-3 py-2 text-left text-sm transition-colors ${
                  activeTab === "members"
                    ? "bg-primary-100 font-medium text-primary-700"
                    : "text-charcoal-600 hover:bg-cream-100 hover:text-charcoal-900"
                }`}
              >
                <div className="flex items-center gap-2">
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
                    />
                  </svg>
                  <span>Members</span>
                </div>
                <span className="rounded-full bg-cream-200 px-2 py-0.5 text-xs text-charcoal-600">
                  {members.length}
                </span>
              </button>

              {canInviteMembers && (
                <button
                  onClick={() => setActiveTab("invitations")}
                  className={`flex w-full items-center justify-between rounded-sm px-3 py-2 text-left text-sm transition-colors ${
                    activeTab === "invitations"
                      ? "bg-primary-100 font-medium text-primary-700"
                      : "text-charcoal-600 hover:bg-cream-100 hover:text-charcoal-900"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                      />
                    </svg>
                    <span>Invitations</span>
                  </div>
                  {invitations.length > 0 && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">
                      {invitations.length}
                    </span>
                  )}
                </button>
              )}
            </nav>

            {/* Role Legend */}
            <div className="mt-6 rounded-lg border border-cream-200 bg-white p-4 shadow-editorial">
              <h3 className="mb-3 text-sm font-medium text-charcoal-700">Roles</h3>
              <div className="space-y-2 text-sm">
                <div className="flex items-start gap-2">
                  <span className="mt-0.5 rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">
                    Owner
                  </span>
                  <span className="text-charcoal-500">Full control</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="mt-0.5 rounded-full bg-blue-100 px-2 py-0.5 text-xs text-blue-800">
                    Admin
                  </span>
                  <span className="text-charcoal-500">Manage members</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="mt-0.5 rounded-full bg-green-100 px-2 py-0.5 text-xs text-green-800">
                    Member
                  </span>
                  <span className="text-charcoal-500">Edit access</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="mt-0.5 rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-800">
                    Guest
                  </span>
                  <span className="text-charcoal-500">View only</span>
                </div>
              </div>
            </div>
          </aside>

          {/* Main Content */}
          <main className="flex-1">
            {activeTab === "members" ? (
              <div className="space-y-6">
                <MembersList
                  members={members}
                  currentUserId={user?.uid || ""}
                  currentUserRole={userRole || "guest"}
                  householdOwnerId={household.ownerId}
                  onRemoveMember={canManageMembers ? handleRemoveMember : undefined}
                  onChangeRole={canManageMembers ? handleChangeRole : undefined}
                  onTransferOwnership={
                    userRole === "owner" ? handleTransferOwnership : undefined
                  }
                  isUpdating={isUpdating}
                />
              </div>
            ) : (
              <div className="space-y-6">
                {/* Invite Form */}
                <div className="rounded-lg border border-cream-200 bg-white p-6 shadow-editorial">
                  <h2 className="mb-4 font-serif text-lg text-charcoal-900">
                    Invite New Member
                  </h2>
                  <InviteForm
                    onInvite={handleInvite}
                    availableRoles={assignableRoles}
                    isInviting={isInviting}
                  />
                </div>

                {/* Pending Invitations */}
                <div>
                  <h2 className="mb-4 font-serif text-lg text-charcoal-900">
                    Pending Invitations
                  </h2>
                  <InvitationsList
                    invitations={invitations}
                    onCancelInvitation={handleCancelInvitation}
                    isUpdating={isUpdating}
                  />
                </div>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
