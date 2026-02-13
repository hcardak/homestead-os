"use client";

import { useState } from "react";
import { format, isValid } from "date-fns";
import { Button } from "@/components/ui";
import { ServiceHistory } from "./ServiceHistory";
import { WarrantyTracker } from "./WarrantyTracker";
import type { Appliance, ApplianceCategory, ApplianceStatus } from "@/types/firestore";
import type { AddWarrantyInput, AddServiceRecordInput } from "@/services/maintenance";

// ============================================
// Types
// ============================================

interface ApplianceDetailProps {
  appliance: Appliance;
  onEdit: () => void;
  onDelete: () => void;
  onClose: () => void;
  onAddWarranty: (warranty: AddWarrantyInput) => Promise<void>;
  onRemoveWarranty: (index: number) => Promise<void>;
  onAddServiceRecord: (record: AddServiceRecordInput) => Promise<void>;
  onRemoveServiceRecord: (recordId: string) => Promise<void>;
  isUpdating?: boolean;
  isDeleting?: boolean;
}

// ============================================
// Helper Functions
// ============================================

function getCategoryConfig(category: ApplianceCategory) {
  const configs: Record<ApplianceCategory, { label: string; icon: string }> = {
    hvac: {
      label: "HVAC",
      icon: "M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z",
    },
    kitchen: {
      label: "Kitchen",
      icon: "M3 3h18v18H3zM9 3v18M15 3v18M3 9h18M3 15h18",
    },
    laundry: {
      label: "Laundry",
      icon: "M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z",
    },
    plumbing: {
      label: "Plumbing",
      icon: "M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z",
    },
    electrical: {
      label: "Electrical",
      icon: "M13 10V3L4 14h7v7l9-11h-7z",
    },
    outdoor: {
      label: "Outdoor",
      icon: "M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z",
    },
    safety: {
      label: "Safety",
      icon: "M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z",
    },
    entertainment: {
      label: "Entertainment",
      icon: "M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z",
    },
    other: {
      label: "Other",
      icon: "M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z",
    },
  };
  return configs[category];
}

function getStatusConfig(status: ApplianceStatus) {
  const configs: Record<ApplianceStatus, { label: string; color: string }> = {
    operational: { label: "Operational", color: "bg-sage-100 text-sage-700" },
    needs_repair: { label: "Needs Repair", color: "bg-amber-100 text-amber-700" },
    out_of_service: { label: "Out of Service", color: "bg-terracotta-100 text-terracotta-700" },
    retired: { label: "Retired", color: "bg-charcoal-100 text-charcoal-500" },
  };
  return configs[status];
}

function formatDate(timestamp: { toDate: () => Date } | null): string {
  if (!timestamp) return "N/A";
  const date = timestamp.toDate();
  if (!isValid(date)) return "N/A";
  return format(date, "MMM d, yyyy");
}

function formatCurrency(amount: number | null): string {
  if (amount === null) return "N/A";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);
}

// ============================================
// Component
// ============================================

export function ApplianceDetail({
  appliance,
  onEdit,
  onDelete,
  onClose,
  onAddWarranty,
  onRemoveWarranty,
  onAddServiceRecord,
  onRemoveServiceRecord,
  isUpdating = false,
  isDeleting = false,
}: ApplianceDetailProps) {
  const [activeTab, setActiveTab] = useState<"info" | "warranties" | "history">("info");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const categoryConfig = getCategoryConfig(appliance.category);
  const statusConfig = getStatusConfig(appliance.status);

  // Calculate total service cost
  const totalServiceCost = appliance.serviceHistory.reduce(
    (sum, record) => sum + (record.cost || 0),
    0
  );

  const handleServiceRecordAdd = async (record: {
    type: "repair" | "maintenance" | "inspection" | "installation" | "replacement";
    description: string;
    date: Date;
    provider: string | null;
    cost: number | null;
    notes: string | null;
  }) => {
    await onAddServiceRecord({
      type: record.type,
      description: record.description,
      date: record.date,
      provider: record.provider || undefined,
      cost: record.cost || undefined,
      notes: record.notes || undefined,
    });
  };

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="border-b border-cream-200 p-4">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-3">
            {/* Category Icon */}
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-sm bg-sage-100">
              {appliance.photoUrl ? (
                <img
                  src={appliance.photoUrl}
                  alt={appliance.name}
                  className="h-full w-full rounded-sm object-cover"
                />
              ) : (
                <svg
                  className="h-6 w-6 text-sage-600"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d={categoryConfig.icon}
                  />
                </svg>
              )}
            </div>

            <div>
              <h2 className="font-serif text-xl text-charcoal-900">{appliance.name}</h2>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-sm">
                <span className={`rounded-full px-2 py-0.5 text-xs ${statusConfig.color}`}>
                  {statusConfig.label}
                </span>
                <span className="text-charcoal-500">{categoryConfig.label}</span>
                {appliance.location && (
                  <>
                    <span className="text-charcoal-300">|</span>
                    <span className="text-charcoal-500">{appliance.location}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            className="rounded-full p-1 text-charcoal-400 hover:bg-cream-100 hover:text-charcoal-600"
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
        </div>

        {/* Tabs */}
        <div className="mt-4 flex gap-1 border-b border-cream-100">
          <button
            onClick={() => setActiveTab("info")}
            className={`border-b-2 px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === "info"
                ? "border-sage-600 text-sage-600"
                : "border-transparent text-charcoal-500 hover:text-charcoal-700"
            }`}
          >
            Details
          </button>
          <button
            onClick={() => setActiveTab("warranties")}
            className={`border-b-2 px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === "warranties"
                ? "border-sage-600 text-sage-600"
                : "border-transparent text-charcoal-500 hover:text-charcoal-700"
            }`}
          >
            Warranties ({appliance.warranties.length})
          </button>
          <button
            onClick={() => setActiveTab("history")}
            className={`border-b-2 px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === "history"
                ? "border-sage-600 text-sage-600"
                : "border-transparent text-charcoal-500 hover:text-charcoal-700"
            }`}
          >
            Service ({appliance.serviceHistory.length})
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {/* Details Tab */}
        {activeTab === "info" && (
          <div className="space-y-6">
            {/* Brand & Model */}
            {(appliance.brand || appliance.model) && (
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-charcoal-500">
                  Brand & Model
                </h3>
                <p className="mt-1 text-charcoal-900">
                  {[appliance.brand, appliance.model].filter(Boolean).join(" - ")}
                </p>
                {appliance.serialNumber && (
                  <p className="mt-1 text-xs text-charcoal-500">
                    Serial: {appliance.serialNumber}
                  </p>
                )}
              </div>
            )}

            {/* Purchase Information */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-charcoal-500">
                  Purchase Date
                </h3>
                <p className="mt-1 text-charcoal-900">{formatDate(appliance.purchaseDate)}</p>
              </div>
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-charcoal-500">
                  Purchase Price
                </h3>
                <p className="mt-1 text-charcoal-900">{formatCurrency(appliance.purchasePrice)}</p>
              </div>
            </div>

            {appliance.purchaseLocation && (
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-charcoal-500">
                  Purchase Location
                </h3>
                <p className="mt-1 text-charcoal-900">{appliance.purchaseLocation}</p>
              </div>
            )}

            {/* Stats */}
            <div className="rounded-sm border border-cream-200 bg-cream-50 p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-charcoal-500">
                Service Summary
              </h3>
              <div className="mt-2 grid grid-cols-2 gap-4">
                <div>
                  <p className="text-2xl font-serif text-charcoal-900">
                    {appliance.serviceHistory.length}
                  </p>
                  <p className="text-xs text-charcoal-500">Service Records</p>
                </div>
                <div>
                  <p className="text-2xl font-serif text-charcoal-900">
                    {formatCurrency(totalServiceCost)}
                  </p>
                  <p className="text-xs text-charcoal-500">Total Spent</p>
                </div>
              </div>
            </div>

            {/* Notes */}
            {appliance.notes && (
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-charcoal-500">
                  Notes
                </h3>
                <p className="mt-1 whitespace-pre-wrap text-charcoal-700">{appliance.notes}</p>
              </div>
            )}

            {/* Tags */}
            {appliance.tags.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-charcoal-500">
                  Tags
                </h3>
                <div className="mt-2 flex flex-wrap gap-1">
                  {appliance.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-cream-100 px-2 py-0.5 text-xs text-charcoal-600"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Warranties Tab */}
        {activeTab === "warranties" && (
          <WarrantyTracker
            warranties={appliance.warranties}
            onAddWarranty={onAddWarranty}
            onDeleteWarranty={onRemoveWarranty}
            isLoading={isUpdating}
          />
        )}

        {/* Service History Tab */}
        {activeTab === "history" && (
          <ServiceHistory
            records={appliance.serviceHistory}
            onAddRecord={handleServiceRecordAdd}
            onDeleteRecord={onRemoveServiceRecord}
            isLoading={isUpdating}
          />
        )}
      </div>

      {/* Footer Actions */}
      <div className="border-t border-cream-200 bg-cream-50 p-4">
        {showDeleteConfirm ? (
          <div className="space-y-3">
            <p className="text-sm text-charcoal-700">
              Are you sure you want to delete this appliance? This action cannot be undone.
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowDeleteConfirm(false)}
                disabled={isDeleting}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={onDelete}
                disabled={isDeleting}
              >
                {isDeleting ? "Deleting..." : "Delete Appliance"}
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex justify-between">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowDeleteConfirm(true)}
              disabled={isUpdating || isDeleting}
            >
              <svg
                className="-ml-0.5 mr-1.5 h-4 w-4 text-terracotta-600"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                />
              </svg>
              Delete
            </Button>
            <Button size="sm" onClick={onEdit} disabled={isUpdating || isDeleting}>
              <svg
                className="-ml-0.5 mr-1.5 h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                />
              </svg>
              Edit
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
