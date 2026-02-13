"use client";

import { useState } from "react";
import { useAuthContext } from "@/components/providers/AuthProvider";
import { Button, Input, Alert, Spinner } from "@/components/ui";
import { updateUserProfile, resendVerificationEmail } from "@/services/auth";

export default function ProfilePage() {
  const { user, refreshToken } = useAuthContext();

  const [displayName, setDisplayName] = useState(user?.displayName || "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      await updateUserProfile({ displayName });
      await refreshToken();
      setSuccess("Profile updated successfully");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      await resendVerificationEmail();
      setSuccess("Verification email sent");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Profile</h1>
        <p className="mt-1 text-sm text-gray-500">
          Manage your account settings
        </p>
      </div>

      {error && (
        <Alert variant="error" onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert variant="success" onClose={() => setSuccess(null)}>
          {success}
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Profile info */}
        <div className="lg:col-span-2">
          <div className="rounded-lg border bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900">
              Profile Information
            </h2>

            <form onSubmit={handleUpdateProfile} className="mt-6 space-y-4">
              <Input
                label="Display Name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                disabled={loading}
              />

              <Input
                label="Email"
                value={user?.email || ""}
                disabled
                helperText="Email cannot be changed"
              />

              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-600">Email verified:</span>
                {user?.emailVerified ? (
                  <span className="inline-flex items-center rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-800">
                    Verified
                  </span>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center rounded-full bg-yellow-100 px-2.5 py-0.5 text-xs font-medium text-yellow-800">
                      Not verified
                    </span>
                    <button
                      type="button"
                      onClick={handleResendVerification}
                      className="text-xs text-primary-600 hover:text-primary-500"
                      disabled={loading}
                    >
                      Resend email
                    </button>
                  </div>
                )}
              </div>

              <div className="pt-4">
                <Button type="submit" disabled={loading}>
                  {loading ? (
                    <>
                      <Spinner size="sm" className="mr-2" />
                      Saving...
                    </>
                  ) : (
                    "Save Changes"
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>

        {/* Avatar */}
        <div>
          <div className="rounded-lg border bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900">Avatar</h2>
            <div className="mt-6 flex flex-col items-center">
              {user?.photoURL ? (
                <img
                  src={user.photoURL}
                  alt="Profile"
                  className="h-24 w-24 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-24 w-24 items-center justify-center rounded-full bg-primary-600 text-3xl font-medium text-white">
                  {user?.displayName?.charAt(0).toUpperCase() ||
                    user?.email?.charAt(0).toUpperCase() ||
                    "U"}
                </div>
              )}
              <p className="mt-4 text-xs text-gray-500">
                Avatar is managed through your OAuth provider
              </p>
            </div>
          </div>

          {/* Account info */}
          <div className="mt-6 rounded-lg border bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900">Account</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-gray-500">User ID</dt>
                <dd className="mt-1 truncate font-mono text-xs text-gray-900">
                  {user?.uid}
                </dd>
              </div>
              <div>
                <dt className="text-gray-500">Created</dt>
                <dd className="mt-1 text-gray-900">
                  {user?.metadata.creationTime
                    ? new Date(user.metadata.creationTime).toLocaleDateString()
                    : "N/A"}
                </dd>
              </div>
              <div>
                <dt className="text-gray-500">Last sign in</dt>
                <dd className="mt-1 text-gray-900">
                  {user?.metadata.lastSignInTime
                    ? new Date(user.metadata.lastSignInTime).toLocaleDateString()
                    : "N/A"}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}
