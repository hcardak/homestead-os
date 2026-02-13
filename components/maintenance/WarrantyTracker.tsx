"use client";

import { useState } from "react";
import { format, isValid, differenceInDays, isPast } from "date-fns";
import { Button, Input, Select, Textarea } from "@/components/ui";
import type { ApplianceWarranty } from "@/types/firestore";
import type { AddWarrantyInput } from "@/services/maintenance";

// ============================================
// Types
// ============================================

interface WarrantyTrackerProps {
  warranties: ApplianceWarranty[];
  onAddWarranty?: (warranty: AddWarrantyInput) => Promise<void>;
  onDeleteWarranty?: (index: number) => Promise<void>;
  isLoading?: boolean;
  isReadOnly?: boolean;
}

// ============================================
// Options
// ============================================

const warrantyTypeOptions = [
  { value: "manufacturer", label: "Manufacturer Warranty" },
  { value: "extended", label: "Extended Warranty" },
  { value: "home_warranty", label: "Home Warranty" },
];

// ============================================
// Helper Functions
// ============================================

function formatDate(timestamp: { toDate: () => Date }): string {
  const date = timestamp.toDate();
  if (!isValid(date)) return "Unknown";
  return format(date, "MMM d, yyyy");
}

function getWarrantyStatusInfo(warranty: ApplianceWarranty): {
  status: "active" | "expiring" | "expired";
  label: string;
  color: string;
  daysRemaining: number | null;
} {
  const now = new Date();
  const endDate = warranty.endDate.toDate();

  if (isPast(endDate)) {
    return {
      status: "expired",
      label: "Expired",
      color: "bg-charcoal-100 text-charcoal-500 border-charcoal-200",
      daysRemaining: null,
    };
  }

  const daysRemaining = differenceInDays(endDate, now);

  if (daysRemaining <= 30) {
    return {
      status: "expiring",
      label: `Expires in ${daysRemaining} day${daysRemaining !== 1 ? "s" : ""}`,
      color: "bg-amber-100 text-amber-700 border-amber-200",
      daysRemaining,
    };
  }

  return {
    status: "active",
    label: "Active",
    color: "bg-sage-100 text-sage-700 border-sage-200",
    daysRemaining,
  };
}

function getWarrantyTypeLabel(type: ApplianceWarranty["type"]): string {
  const labels: Record<ApplianceWarranty["type"], string> = {
    manufacturer: "Manufacturer",
    extended: "Extended",
    home_warranty: "Home Warranty",
  };
  return labels[type];
}

// ============================================
// Sub Components
// ============================================

function WarrantyCard({
  warranty,
  index,
  onDelete,
  isReadOnly,
}: {
  warranty: ApplianceWarranty;
  index: number;
  onDelete?: () => void;
  isReadOnly?: boolean;
}) {
  const statusInfo = getWarrantyStatusInfo(warranty);
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className="rounded-sm border border-cream-200 bg-white p-4 transition-shadow hover:shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          {/* Header */}
          <div className="flex items-center gap-2 flex-wrap">
            <h4 className="font-medium text-charcoal-900">{warranty.provider}</h4>
            <span className={`rounded-full border px-2 py-0.5 text-xs ${statusInfo.color}`}>
              {statusInfo.label}
            </span>
          </div>

          {/* Type */}
          <p className="mt-0.5 text-xs text-charcoal-500">
            {getWarrantyTypeLabel(warranty.type)}
          </p>

          {/* Dates */}
          <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-charcoal-500">
            <span className="flex items-center gap-1">
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
              {formatDate(warranty.startDate)} - {formatDate(warranty.endDate)}
            </span>

            {warranty.policyNumber && (
              <span className="flex items-center gap-1">
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M7 20l4-16m2 16l4-16M6 9h14M4 15h14"
                  />
                </svg>
                {warranty.policyNumber}
              </span>
            )}
          </div>

          {/* Expanded Details */}
          {isExpanded && (
            <div className="mt-3 space-y-2 border-t border-cream-100 pt-3 text-xs">
              {warranty.coverageDetails && (
                <div>
                  <span className="font-medium text-charcoal-600">Coverage:</span>
                  <p className="mt-0.5 text-charcoal-500">{warranty.coverageDetails}</p>
                </div>
              )}

              {(warranty.claimPhone || warranty.claimWebsite) && (
                <div>
                  <span className="font-medium text-charcoal-600">Claims:</span>
                  <div className="mt-0.5 flex flex-wrap gap-3 text-charcoal-500">
                    {warranty.claimPhone && (
                      <a
                        href={`tel:${warranty.claimPhone}`}
                        className="flex items-center gap-1 hover:text-sage-600"
                      >
                        <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                          />
                        </svg>
                        {warranty.claimPhone}
                      </a>
                    )}
                    {warranty.claimWebsite && (
                      <a
                        href={warranty.claimWebsite}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 hover:text-sage-600"
                      >
                        <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                          />
                        </svg>
                        Website
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-start gap-1">
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="rounded p-1 text-charcoal-400 hover:bg-cream-100 hover:text-charcoal-600"
            title={isExpanded ? "Show less" : "Show more"}
          >
            <svg
              className={`h-4 w-4 transition-transform ${isExpanded ? "rotate-180" : ""}`}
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

          {!isReadOnly && onDelete && (
            <button
              onClick={onDelete}
              className="rounded p-1 text-charcoal-400 hover:bg-terracotta-100 hover:text-terracotta-600"
              title="Delete warranty"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                />
              </svg>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function AddWarrantyForm({
  onAdd,
  onCancel,
  isLoading,
}: {
  onAdd: (warranty: AddWarrantyInput) => Promise<void>;
  onCancel: () => void;
  isLoading: boolean;
}) {
  const [formData, setFormData] = useState({
    provider: "",
    type: "manufacturer" as ApplianceWarranty["type"],
    startDate: "",
    endDate: "",
    coverageDetails: "",
    claimPhone: "",
    claimWebsite: "",
    policyNumber: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.provider.trim()) {
      newErrors.provider = "Provider is required";
    }
    if (!formData.startDate) {
      newErrors.startDate = "Start date is required";
    }
    if (!formData.endDate) {
      newErrors.endDate = "End date is required";
    }
    if (formData.startDate && formData.endDate) {
      const start = new Date(formData.startDate);
      const end = new Date(formData.endDate);
      if (end <= start) {
        newErrors.endDate = "End date must be after start date";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validate()) return;

    await onAdd({
      provider: formData.provider.trim(),
      type: formData.type,
      startDate: new Date(formData.startDate),
      endDate: new Date(formData.endDate),
      coverageDetails: formData.coverageDetails.trim() || undefined,
      claimPhone: formData.claimPhone.trim() || undefined,
      claimWebsite: formData.claimWebsite.trim() || undefined,
      policyNumber: formData.policyNumber.trim() || undefined,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-sm border border-cream-200 bg-cream-50 p-4">
      <h4 className="text-sm font-semibold text-charcoal-700">Add Warranty</h4>

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Provider"
          name="provider"
          value={formData.provider}
          onChange={(e) => {
            setFormData((prev) => ({ ...prev, provider: e.target.value }));
            if (errors.provider) setErrors((prev) => ({ ...prev, provider: "" }));
          }}
          placeholder="e.g., Samsung, Best Buy"
          error={errors.provider}
          required
        />

        <Select
          label="Warranty Type"
          name="type"
          value={formData.type}
          onChange={(e) =>
            setFormData((prev) => ({
              ...prev,
              type: e.target.value as ApplianceWarranty["type"],
            }))
          }
          options={warrantyTypeOptions}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Start Date"
          name="startDate"
          type="date"
          value={formData.startDate}
          onChange={(e) => {
            setFormData((prev) => ({ ...prev, startDate: e.target.value }));
            if (errors.startDate) setErrors((prev) => ({ ...prev, startDate: "" }));
          }}
          error={errors.startDate}
          required
        />

        <Input
          label="End Date"
          name="endDate"
          type="date"
          value={formData.endDate}
          onChange={(e) => {
            setFormData((prev) => ({ ...prev, endDate: e.target.value }));
            if (errors.endDate) setErrors((prev) => ({ ...prev, endDate: "" }));
          }}
          error={errors.endDate}
          required
        />
      </div>

      <Input
        label="Policy Number (optional)"
        name="policyNumber"
        value={formData.policyNumber}
        onChange={(e) => setFormData((prev) => ({ ...prev, policyNumber: e.target.value }))}
        placeholder="e.g., BP-123456"
      />

      <Textarea
        label="Coverage Details (optional)"
        name="coverageDetails"
        value={formData.coverageDetails}
        onChange={(e) => setFormData((prev) => ({ ...prev, coverageDetails: e.target.value }))}
        placeholder="What's covered under this warranty?"
        rows={2}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Claim Phone (optional)"
          name="claimPhone"
          value={formData.claimPhone}
          onChange={(e) => setFormData((prev) => ({ ...prev, claimPhone: e.target.value }))}
          placeholder="e.g., 1-800-123-4567"
        />

        <Input
          label="Claim Website (optional)"
          name="claimWebsite"
          value={formData.claimWebsite}
          onChange={(e) => setFormData((prev) => ({ ...prev, claimWebsite: e.target.value }))}
          placeholder="e.g., https://example.com/warranty"
        />
      </div>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isLoading}>
          Cancel
        </Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? "Adding..." : "Add Warranty"}
        </Button>
      </div>
    </form>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-8 text-center">
      <svg
        className="h-10 w-10 text-charcoal-300"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={1.5}
          d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
        />
      </svg>
      <p className="mt-2 text-sm text-charcoal-500">No warranties registered</p>
      <p className="mt-1 text-xs text-charcoal-400">
        Add warranties to track coverage and expiration dates
      </p>
    </div>
  );
}

// ============================================
// Main Component
// ============================================

export function WarrantyTracker({
  warranties,
  onAddWarranty,
  onDeleteWarranty,
  isLoading = false,
  isReadOnly = false,
}: WarrantyTrackerProps) {
  const [isAddingWarranty, setIsAddingWarranty] = useState(false);

  // Sort warranties: active first, then by end date
  const sortedWarranties = [...warranties].sort((a, b) => {
    const aExpired = isPast(a.endDate.toDate());
    const bExpired = isPast(b.endDate.toDate());

    if (aExpired !== bExpired) {
      return aExpired ? 1 : -1;
    }

    return a.endDate.toDate().getTime() - b.endDate.toDate().getTime();
  });

  const handleAddWarranty = async (warranty: AddWarrantyInput) => {
    if (onAddWarranty) {
      await onAddWarranty(warranty);
      setIsAddingWarranty(false);
    }
  };

  // Count active warranties
  const activeCount = warranties.filter(
    (w) => !isPast(w.endDate.toDate())
  ).length;

  // Count expiring soon (within 30 days)
  const expiringCount = warranties.filter((w) => {
    const endDate = w.endDate.toDate();
    if (isPast(endDate)) return false;
    return differenceInDays(endDate, new Date()) <= 30;
  }).length;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-serif text-lg text-charcoal-900">Warranty Information</h3>
          {warranties.length > 0 && (
            <p className="text-xs text-charcoal-500">
              {activeCount} active{expiringCount > 0 && `, ${expiringCount} expiring soon`}
            </p>
          )}
        </div>
        {!isReadOnly && onAddWarranty && !isAddingWarranty && (
          <Button variant="outline" size="sm" onClick={() => setIsAddingWarranty(true)}>
            <svg className="mr-1 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Add Warranty
          </Button>
        )}
      </div>

      {/* Add Warranty Form */}
      {isAddingWarranty && (
        <AddWarrantyForm
          onAdd={handleAddWarranty}
          onCancel={() => setIsAddingWarranty(false)}
          isLoading={isLoading}
        />
      )}

      {/* Warranties List */}
      {sortedWarranties.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="space-y-3">
          {sortedWarranties.map((warranty, index) => (
            <WarrantyCard
              key={`${warranty.provider}-${index}`}
              warranty={warranty}
              index={index}
              onDelete={onDeleteWarranty ? () => onDeleteWarranty(index) : undefined}
              isReadOnly={isReadOnly}
            />
          ))}
        </div>
      )}
    </div>
  );
}
