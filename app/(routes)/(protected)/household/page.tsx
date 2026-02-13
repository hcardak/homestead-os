"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthContext } from "@/components/providers/AuthProvider";
import {
  useHouseholdStore,
  selectCurrentHousehold,
  selectUserRole,
  selectIsLoading,
  selectIsUpdating,
  selectError,
} from "@/store/householdStore";
import { HouseholdSelector } from "@/components/household";
import { Button, Alert } from "@/components/ui";
import type { HouseholdType } from "@/types/firestore";

const householdTypes: { value: HouseholdType; label: string }[] = [
  { value: "house", label: "House" },
  { value: "apartment", label: "Apartment" },
  { value: "condo", label: "Condo" },
  { value: "townhouse", label: "Townhouse" },
  { value: "other", label: "Other" },
];

export default function HouseholdSettingsPage() {
  const router = useRouter();
  const { user } = useAuthContext();

  // Store state
  const household = useHouseholdStore(selectCurrentHousehold);
  const households = useHouseholdStore((state) => state.households);
  const userRole = useHouseholdStore(selectUserRole);
  const isLoading = useHouseholdStore(selectIsLoading);
  const isUpdating = useHouseholdStore(selectIsUpdating);
  const error = useHouseholdStore(selectError);

  // Store actions
  const {
    initialize,
    cleanup,
    selectHousehold,
    updateHousehold,
    deleteHousehold,
    leaveHousehold,
    clearError,
  } = useHouseholdStore();

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    type: "house" as HouseholdType,
    description: "",
    street: "",
    unit: "",
    city: "",
    state: "",
    postalCode: "",
    country: "US",
    defaultTaskAssignment: "unassigned" as "rotate" | "owner" | "unassigned",
    maintenanceReminderDays: 7,
    allowGuestAccess: false,
  });
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Initialize store
  useEffect(() => {
    if (user?.uid) {
      initialize(user.uid);
    }

    return () => {
      cleanup();
    };
  }, [user?.uid, initialize, cleanup]);

  // Populate form when household loads
  useEffect(() => {
    if (household) {
      setFormData({
        name: household.name,
        type: household.type,
        description: household.description || "",
        street: household.address.street,
        unit: household.address.unit || "",
        city: household.address.city,
        state: household.address.state,
        postalCode: household.address.postalCode,
        country: household.address.country,
        defaultTaskAssignment: household.settings.defaultTaskAssignment,
        maintenanceReminderDays: household.settings.maintenanceReminderDays,
        allowGuestAccess: household.settings.allowGuestAccess,
      });
    }
  }, [household]);

  const canEdit = userRole === "owner" || userRole === "admin";
  const isOwner = userRole === "owner";

  const handleSave = async () => {
    if (!household || !user?.uid) return;

    try {
      await updateHousehold(
        household.id,
        {
          name: formData.name,
          type: formData.type,
          description: formData.description || null,
          address: {
            street: formData.street,
            unit: formData.unit || null,
            city: formData.city,
            state: formData.state,
            postalCode: formData.postalCode,
            country: formData.country,
            coordinates: household.address.coordinates,
          },
          settings: {
            defaultTaskAssignment: formData.defaultTaskAssignment,
            maintenanceReminderDays: formData.maintenanceReminderDays,
            allowGuestAccess: formData.allowGuestAccess,
          },
        },
        user.uid
      );
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      // Error is handled in store
    }
  };

  const handleDelete = async () => {
    if (!household || !user?.uid) return;

    try {
      await deleteHousehold(household.id, user.uid);
      router.push("/dashboard");
    } catch (err) {
      // Error is handled in store
    }
  };

  const handleLeave = async () => {
    if (!household || !user?.uid) return;

    try {
      await leaveHousehold(household.id, user.uid);
      router.push("/dashboard");
    } catch (err) {
      // Error is handled in store
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-cream-50">
        <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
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
        <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="rounded-lg border border-cream-200 bg-white p-8 text-center">
            <h2 className="font-serif text-xl text-charcoal-900">No Household Selected</h2>
            <p className="mt-2 text-charcoal-500">
              Please select or create a household to manage settings.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream-50">
      {/* Header */}
      <div className="border-b border-cream-200 bg-white">
        <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 lg:px-8">
          <h1 className="font-serif text-2xl text-charcoal-900">Household Settings</h1>
          <p className="mt-1 text-sm text-charcoal-500">
            Manage settings for {household.name}
          </p>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="mx-auto max-w-3xl px-4 pt-4 sm:px-6 lg:px-8">
          <Alert variant="error" onClose={clearError}>{error}</Alert>
        </div>
      )}

      {/* Success Alert */}
      {saveSuccess && (
        <div className="mx-auto max-w-3xl px-4 pt-4 sm:px-6 lg:px-8">
          <Alert variant="success">Settings saved successfully!</Alert>
        </div>
      )}

      <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Household Selector */}
        {households.length > 1 && (
          <div className="mb-6">
            <label className="mb-1.5 block text-sm font-medium text-charcoal-700">
              Current Household
            </label>
            <HouseholdSelector
              households={households}
              currentHouseholdId={household.id}
              onSelect={selectHousehold}
            />
          </div>
        )}

        <div className="space-y-6">
          {/* Basic Info */}
          <section className="rounded-lg border border-cream-200 bg-white p-6 shadow-editorial">
            <h2 className="mb-4 font-serif text-lg text-charcoal-900">Basic Information</h2>
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-charcoal-700">
                  Household Name
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  disabled={!canEdit}
                  className="w-full rounded-sm border border-cream-300 px-3 py-2 text-charcoal-900 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 disabled:bg-cream-50 disabled:text-charcoal-500"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-charcoal-700">
                  Type
                </label>
                <select
                  value={formData.type}
                  onChange={(e) =>
                    setFormData({ ...formData, type: e.target.value as HouseholdType })
                  }
                  disabled={!canEdit}
                  className="w-full rounded-sm border border-cream-300 px-3 py-2 text-charcoal-900 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 disabled:bg-cream-50 disabled:text-charcoal-500"
                >
                  {householdTypes.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-charcoal-700">
                  Description (optional)
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  disabled={!canEdit}
                  rows={3}
                  className="w-full rounded-sm border border-cream-300 px-3 py-2 text-charcoal-900 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 disabled:bg-cream-50 disabled:text-charcoal-500"
                />
              </div>
            </div>
          </section>

          {/* Address */}
          <section className="rounded-lg border border-cream-200 bg-white p-6 shadow-editorial">
            <h2 className="mb-4 font-serif text-lg text-charcoal-900">Address</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-sm font-medium text-charcoal-700">
                  Street Address
                </label>
                <input
                  type="text"
                  value={formData.street}
                  onChange={(e) => setFormData({ ...formData, street: e.target.value })}
                  disabled={!canEdit}
                  className="w-full rounded-sm border border-cream-300 px-3 py-2 text-charcoal-900 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 disabled:bg-cream-50 disabled:text-charcoal-500"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-charcoal-700">
                  Unit/Apt (optional)
                </label>
                <input
                  type="text"
                  value={formData.unit}
                  onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                  disabled={!canEdit}
                  className="w-full rounded-sm border border-cream-300 px-3 py-2 text-charcoal-900 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 disabled:bg-cream-50 disabled:text-charcoal-500"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-charcoal-700">
                  City
                </label>
                <input
                  type="text"
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  disabled={!canEdit}
                  className="w-full rounded-sm border border-cream-300 px-3 py-2 text-charcoal-900 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 disabled:bg-cream-50 disabled:text-charcoal-500"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-charcoal-700">
                  State
                </label>
                <input
                  type="text"
                  value={formData.state}
                  onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                  disabled={!canEdit}
                  className="w-full rounded-sm border border-cream-300 px-3 py-2 text-charcoal-900 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 disabled:bg-cream-50 disabled:text-charcoal-500"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-charcoal-700">
                  Postal Code
                </label>
                <input
                  type="text"
                  value={formData.postalCode}
                  onChange={(e) => setFormData({ ...formData, postalCode: e.target.value })}
                  disabled={!canEdit}
                  className="w-full rounded-sm border border-cream-300 px-3 py-2 text-charcoal-900 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 disabled:bg-cream-50 disabled:text-charcoal-500"
                />
              </div>
            </div>
          </section>

          {/* Preferences */}
          <section className="rounded-lg border border-cream-200 bg-white p-6 shadow-editorial">
            <h2 className="mb-4 font-serif text-lg text-charcoal-900">Preferences</h2>
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-charcoal-700">
                  Default Task Assignment
                </label>
                <select
                  value={formData.defaultTaskAssignment}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      defaultTaskAssignment: e.target.value as "rotate" | "owner" | "unassigned",
                    })
                  }
                  disabled={!canEdit}
                  className="w-full rounded-sm border border-cream-300 px-3 py-2 text-charcoal-900 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 disabled:bg-cream-50 disabled:text-charcoal-500"
                >
                  <option value="unassigned">Unassigned</option>
                  <option value="rotate">Rotate among members</option>
                  <option value="owner">Assign to owner</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-charcoal-700">
                  Maintenance Reminder (days before due)
                </label>
                <input
                  type="number"
                  min="1"
                  max="30"
                  value={formData.maintenanceReminderDays}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      maintenanceReminderDays: parseInt(e.target.value) || 7,
                    })
                  }
                  disabled={!canEdit}
                  className="w-full rounded-sm border border-cream-300 px-3 py-2 text-charcoal-900 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 disabled:bg-cream-50 disabled:text-charcoal-500"
                />
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="allowGuestAccess"
                  checked={formData.allowGuestAccess}
                  onChange={(e) =>
                    setFormData({ ...formData, allowGuestAccess: e.target.checked })
                  }
                  disabled={!canEdit}
                  className="h-4 w-4 rounded border-cream-300 text-primary-600 focus:ring-primary-500"
                />
                <label htmlFor="allowGuestAccess" className="text-sm text-charcoal-700">
                  Allow guest access (guests can view but not edit)
                </label>
              </div>
            </div>
          </section>

          {/* Save Button */}
          {canEdit && (
            <div className="flex justify-end">
              <Button onClick={handleSave} disabled={isUpdating}>
                {isUpdating ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          )}

          {/* Danger Zone */}
          <section className="rounded-lg border border-red-200 bg-red-50 p-6">
            <h2 className="mb-4 font-serif text-lg text-red-900">Danger Zone</h2>
            <div className="space-y-4">
              {/* Leave Household (for non-owners) */}
              {!isOwner && (
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-charcoal-900">Leave Household</p>
                    <p className="text-sm text-charcoal-500">
                      Remove yourself from this household
                    </p>
                  </div>
                  {showLeaveConfirm ? (
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setShowLeaveConfirm(false)}
                      >
                        Cancel
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={handleLeave}
                        disabled={isUpdating}
                      >
                        {isUpdating ? "Leaving..." : "Leave"}
                      </Button>
                    </div>
                  ) : (
                    <Button variant="outline" onClick={() => setShowLeaveConfirm(true)}>
                      Leave Household
                    </Button>
                  )}
                </div>
              )}

              {/* Delete Household (owner only) */}
              {isOwner && (
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-charcoal-900">Delete Household</p>
                    <p className="text-sm text-charcoal-500">
                      Permanently delete this household and all its data
                    </p>
                  </div>
                  {showDeleteConfirm ? (
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setShowDeleteConfirm(false)}
                      >
                        Cancel
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={handleDelete}
                        disabled={isUpdating}
                      >
                        {isUpdating ? "Deleting..." : "Delete"}
                      </Button>
                    </div>
                  ) : (
                    <Button variant="danger" onClick={() => setShowDeleteConfirm(true)}>
                      Delete Household
                    </Button>
                  )}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
