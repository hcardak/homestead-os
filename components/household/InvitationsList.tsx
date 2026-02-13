"use client";

import { useState } from "react";
import type { HouseholdInvitation } from "@/types/firestore";
import { Button } from "@/components/ui";
import { RoleBadge } from "./RoleSelector";

interface InvitationsListProps {
  invitations: HouseholdInvitation[];
  onCancelInvitation?: (invitationId: string) => Promise<void>;
  isUpdating?: boolean;
}

export function InvitationsList({
  invitations,
  onCancelInvitation,
  isUpdating = false,
}: InvitationsListProps) {
  const [confirmCancel, setConfirmCancel] = useState<string | null>(null);

  const formatDate = (timestamp: { toDate: () => Date }) => {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(timestamp.toDate());
  };

  const getTimeRemaining = (expiresAt: { toMillis: () => number }) => {
    const now = Date.now();
    const expires = expiresAt.toMillis();
    const remaining = expires - now;

    if (remaining <= 0) return "Expired";

    const days = Math.floor(remaining / (1000 * 60 * 60 * 24));
    const hours = Math.floor((remaining % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));

    if (days > 0) return `${days} day${days === 1 ? "" : "s"} left`;
    if (hours > 0) return `${hours} hour${hours === 1 ? "" : "s"} left`;
    return "Expiring soon";
  };

  const handleCancel = async (invitationId: string) => {
    if (onCancelInvitation) {
      await onCancelInvitation(invitationId);
      setConfirmCancel(null);
    }
  };

  if (invitations.length === 0) {
    return (
      <div className="rounded-lg border border-cream-200 bg-white p-6 text-center text-charcoal-500">
        No pending invitations.
      </div>
    );
  }

  return (
    <div className="divide-y divide-cream-200 rounded-lg border border-cream-200 bg-white">
      {invitations.map((invitation) => (
        <div key={invitation.id} className="p-4">
          <div className="flex items-center justify-between">
            {/* Invitation Info */}
            <div className="flex items-center gap-3">
              {/* Email Icon */}
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-cream-100 text-charcoal-500">
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                  />
                </svg>
              </div>

              {/* Email and Details */}
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-medium text-charcoal-900">{invitation.email}</span>
                  <RoleBadge role={invitation.role} />
                </div>
                <div className="flex items-center gap-2 text-sm text-charcoal-500">
                  <span>Invited by {invitation.invitedByName}</span>
                  <span>•</span>
                  <span>{getTimeRemaining(invitation.expiresAt)}</span>
                </div>
              </div>
            </div>

            {/* Cancel Button */}
            {onCancelInvitation && (
              <div>
                {confirmCancel === invitation.id ? (
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setConfirmCancel(null)}
                      disabled={isUpdating}
                    >
                      Keep
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => handleCancel(invitation.id)}
                      disabled={isUpdating}
                    >
                      {isUpdating ? "Canceling..." : "Cancel"}
                    </Button>
                  </div>
                ) : (
                  <button
                    onClick={() => setConfirmCancel(invitation.id)}
                    className="rounded-sm p-2 text-charcoal-500 hover:bg-cream-100 hover:text-red-600"
                    title="Cancel invitation"
                  >
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M6 18L18 6M6 6l12 12"
                      />
                    </svg>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Message if present */}
          {invitation.message && (
            <div className="mt-3 rounded-sm bg-cream-50 px-3 py-2 text-sm text-charcoal-600">
              <span className="font-medium">Message:</span> {invitation.message}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// Component for displaying pending invitations for the current user
interface PendingInvitationsProps {
  invitations: HouseholdInvitation[];
  onAccept: (householdId: string, invitationId: string) => Promise<void>;
  onDecline: (householdId: string, invitationId: string) => Promise<void>;
  isUpdating?: boolean;
}

export function PendingInvitations({
  invitations,
  onAccept,
  onDecline,
  isUpdating = false,
}: PendingInvitationsProps) {
  const formatDate = (timestamp: { toDate: () => Date }) => {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(timestamp.toDate());
  };

  if (invitations.length === 0) {
    return null;
  }

  return (
    <div className="space-y-4">
      <h3 className="font-serif text-lg text-charcoal-900">Pending Invitations</h3>
      <div className="divide-y divide-cream-200 rounded-lg border border-cream-200 bg-white">
        {invitations.map((invitation) => (
          <div key={invitation.id} className="p-4">
            <div className="flex items-start justify-between">
              {/* Invitation Info */}
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-medium text-charcoal-900">
                    {invitation.householdName}
                  </span>
                  <RoleBadge role={invitation.role} />
                </div>
                <p className="mt-1 text-sm text-charcoal-500">
                  Invited by {invitation.invitedByName} on {formatDate(invitation.createdAt)}
                </p>
                {invitation.message && (
                  <p className="mt-2 text-sm text-charcoal-600 italic">
                    &ldquo;{invitation.message}&rdquo;
                  </p>
                )}
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onDecline(invitation.householdId, invitation.id)}
                  disabled={isUpdating}
                >
                  Decline
                </Button>
                <Button
                  size="sm"
                  onClick={() => onAccept(invitation.householdId, invitation.id)}
                  disabled={isUpdating}
                >
                  Accept
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
