"use client";

import { useState } from "react";
import type { HouseholdMember, UserRole } from "@/types/firestore";
import { Button } from "@/components/ui";
import { RoleSelector } from "./RoleSelector";
import { getAssignableRoles, canManageMember } from "@/services/households";

interface MembersListProps {
  members: HouseholdMember[];
  currentUserId: string;
  currentUserRole: UserRole;
  householdOwnerId: string;
  onRemoveMember?: (memberId: string) => Promise<void>;
  onChangeRole?: (memberId: string, newRole: UserRole) => Promise<void>;
  onTransferOwnership?: (newOwnerId: string) => Promise<void>;
  isUpdating?: boolean;
}

export function MembersList({
  members,
  currentUserId,
  currentUserRole,
  householdOwnerId,
  onRemoveMember,
  onChangeRole,
  onTransferOwnership,
  isUpdating = false,
}: MembersListProps) {
  const [expandedMemberId, setExpandedMemberId] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);
  const [confirmTransfer, setConfirmTransfer] = useState<string | null>(null);

  const canManageAnyMember = currentUserRole === "owner" || currentUserRole === "admin";
  const assignableRoles = getAssignableRoles(currentUserRole);
  const isOwner = currentUserRole === "owner";

  const getRoleBadgeColor = (role: UserRole) => {
    switch (role) {
      case "owner":
        return "bg-amber-100 text-amber-800";
      case "admin":
        return "bg-blue-100 text-blue-800";
      case "member":
        return "bg-green-100 text-green-800";
      case "guest":
        return "bg-gray-100 text-gray-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const formatJoinDate = (timestamp: { toDate: () => Date }) => {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(timestamp.toDate());
  };

  const handleRemoveMember = async (memberId: string) => {
    if (onRemoveMember) {
      await onRemoveMember(memberId);
      setConfirmRemove(null);
    }
  };

  const handleTransferOwnership = async (newOwnerId: string) => {
    if (onTransferOwnership) {
      await onTransferOwnership(newOwnerId);
      setConfirmTransfer(null);
    }
  };

  return (
    <div className="divide-y divide-cream-200 rounded-lg border border-cream-200 bg-white">
      {members.map((member) => {
        const isCurrentUser = member.userId === currentUserId;
        const canManage =
          !isCurrentUser &&
          canManageAnyMember &&
          (currentUserRole === "owner" ||
            (currentUserRole === "admin" &&
              (member.role === "member" || member.role === "guest")));
        const isExpanded = expandedMemberId === member.userId;

        return (
          <div key={member.userId} className="p-4">
            <div className="flex items-center justify-between">
              {/* Member Info */}
              <div className="flex items-center gap-3">
                {/* Avatar */}
                {member.photoURL ? (
                  <img
                    src={member.photoURL}
                    alt={member.displayName}
                    className="h-10 w-10 rounded-full object-cover"
                  />
                ) : (
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-100 text-primary-600">
                    <span className="text-sm font-medium">
                      {member.displayName.charAt(0).toUpperCase()}
                    </span>
                  </div>
                )}

                {/* Name and Email */}
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-charcoal-900">
                      {member.displayName}
                    </span>
                    {isCurrentUser && (
                      <span className="text-xs text-charcoal-500">(you)</span>
                    )}
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${getRoleBadgeColor(member.role)}`}
                    >
                      {member.role}
                    </span>
                  </div>
                  <p className="text-sm text-charcoal-500">{member.email}</p>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2">
                {canManage && (
                  <button
                    onClick={() =>
                      setExpandedMemberId(isExpanded ? null : member.userId)
                    }
                    className="rounded-sm p-2 text-charcoal-500 hover:bg-cream-100 hover:text-charcoal-700"
                    aria-label="Member options"
                  >
                    <svg
                      className={`h-5 w-5 transition-transform ${isExpanded ? "rotate-180" : ""}`}
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 9l-7 7-7-7"
                      />
                    </svg>
                  </button>
                )}
              </div>
            </div>

            {/* Expanded Options */}
            {isExpanded && canManage && (
              <div className="mt-4 space-y-4 border-t border-cream-100 pt-4">
                {/* Member Details */}
                <div className="text-sm text-charcoal-500">
                  <p>Joined: {formatJoinDate(member.joinedAt)}</p>
                  {member.invitedBy && (
                    <p>
                      Invited by:{" "}
                      {members.find((m) => m.userId === member.invitedBy)?.displayName ||
                        "Unknown"}
                    </p>
                  )}
                </div>

                {/* Role Change */}
                {onChangeRole && assignableRoles.length > 0 && member.role !== "owner" && (
                  <div className="flex items-center gap-3">
                    <span className="text-sm text-charcoal-600">Change role:</span>
                    <RoleSelector
                      value={member.role}
                      onChange={(newRole) => onChangeRole(member.userId, newRole)}
                      availableRoles={assignableRoles}
                      disabled={isUpdating}
                    />
                  </div>
                )}

                {/* Transfer Ownership (Owner only, to non-owners) */}
                {isOwner && member.role !== "owner" && onTransferOwnership && (
                  <div>
                    {confirmTransfer === member.userId ? (
                      <div className="rounded-sm bg-amber-50 p-3">
                        <p className="mb-2 text-sm text-amber-800">
                          Are you sure you want to transfer ownership to{" "}
                          <strong>{member.displayName}</strong>? You will become an admin.
                        </p>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setConfirmTransfer(null)}
                            disabled={isUpdating}
                          >
                            Cancel
                          </Button>
                          <Button
                            size="sm"
                            variant="primary"
                            onClick={() => handleTransferOwnership(member.userId)}
                            disabled={isUpdating}
                          >
                            {isUpdating ? "Transferring..." : "Confirm Transfer"}
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => setConfirmTransfer(member.userId)}
                        className="text-sm text-amber-600 hover:text-amber-800"
                      >
                        Transfer ownership to this member
                      </button>
                    )}
                  </div>
                )}

                {/* Remove Member */}
                {onRemoveMember && member.role !== "owner" && (
                  <div>
                    {confirmRemove === member.userId ? (
                      <div className="rounded-sm bg-red-50 p-3">
                        <p className="mb-2 text-sm text-red-800">
                          Are you sure you want to remove{" "}
                          <strong>{member.displayName}</strong> from this household?
                        </p>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setConfirmRemove(null)}
                            disabled={isUpdating}
                          >
                            Cancel
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() => handleRemoveMember(member.userId)}
                            disabled={isUpdating}
                          >
                            {isUpdating ? "Removing..." : "Remove Member"}
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => setConfirmRemove(member.userId)}
                        className="text-sm text-red-600 hover:text-red-800"
                      >
                        Remove from household
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}

      {members.length === 0 && (
        <div className="p-8 text-center text-charcoal-500">
          No members in this household.
        </div>
      )}
    </div>
  );
}
