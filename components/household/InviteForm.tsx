"use client";

import { useState } from "react";
import type { UserRole } from "@/types/firestore";
import { Button } from "@/components/ui";
import { RoleSelector } from "./RoleSelector";

interface InviteFormProps {
  onInvite: (email: string, role: UserRole, message?: string) => Promise<void>;
  availableRoles: UserRole[];
  isInviting?: boolean;
}

export function InviteForm({
  onInvite,
  availableRoles,
  isInviting = false,
}: InviteFormProps) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<UserRole>(availableRoles[0] || "member");
  const [message, setMessage] = useState("");
  const [showMessage, setShowMessage] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const validateEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (!email.trim()) {
      setError("Please enter an email address");
      return;
    }

    if (!validateEmail(email.trim())) {
      setError("Please enter a valid email address");
      return;
    }

    try {
      await onInvite(email.trim().toLowerCase(), role, message.trim() || undefined);
      setEmail("");
      setMessage("");
      setShowMessage(false);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send invitation");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Email Input */}
      <div>
        <label
          htmlFor="invite-email"
          className="mb-1.5 block text-sm font-medium text-charcoal-700"
        >
          Email address
        </label>
        <input
          type="email"
          id="invite-email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter email address"
          className="w-full rounded-sm border border-cream-300 px-3 py-2 text-charcoal-900 placeholder:text-charcoal-400 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
          disabled={isInviting}
        />
      </div>

      {/* Role Selection */}
      <div>
        <label className="mb-1.5 block text-sm font-medium text-charcoal-700">
          Role
        </label>
        <div className="flex items-center gap-3">
          <RoleSelector
            value={role}
            onChange={setRole}
            availableRoles={availableRoles}
            disabled={isInviting}
            size="md"
          />
          <span className="text-sm text-charcoal-500">
            {role === "admin" && "Can manage members and all household data"}
            {role === "member" && "Can create and manage tasks, documents, events"}
            {role === "guest" && "View-only access to household data"}
          </span>
        </div>
      </div>

      {/* Optional Message */}
      <div>
        {!showMessage ? (
          <button
            type="button"
            onClick={() => setShowMessage(true)}
            className="text-sm text-primary-600 hover:text-primary-800"
          >
            + Add a personal message
          </button>
        ) : (
          <div>
            <label
              htmlFor="invite-message"
              className="mb-1.5 block text-sm font-medium text-charcoal-700"
            >
              Personal message (optional)
            </label>
            <textarea
              id="invite-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Add a message to include with the invitation..."
              rows={3}
              className="w-full rounded-sm border border-cream-300 px-3 py-2 text-charcoal-900 placeholder:text-charcoal-400 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
              disabled={isInviting}
            />
          </div>
        )}
      </div>

      {/* Error Message */}
      {error && (
        <div className="rounded-sm bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Success Message */}
      {success && (
        <div className="rounded-sm bg-green-50 px-3 py-2 text-sm text-green-700">
          Invitation sent successfully!
        </div>
      )}

      {/* Submit Button */}
      <div className="flex justify-end">
        <Button type="submit" disabled={isInviting || !email.trim()}>
          {isInviting ? (
            <span className="flex items-center gap-2">
              <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24">
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                  fill="none"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
              Sending...
            </span>
          ) : (
            "Send Invitation"
          )}
        </Button>
      </div>
    </form>
  );
}
