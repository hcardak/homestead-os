"use client";

import { useState } from "react";
import { format, isValid } from "date-fns";
import { Button, Input, Select, Textarea } from "@/components/ui";
import type { ApplianceServiceRecord } from "@/types/firestore";

// ============================================
// Types
// ============================================

interface ServiceHistoryProps {
  records: ApplianceServiceRecord[];
  onAddRecord?: (record: ServiceRecordInput) => Promise<void>;
  onDeleteRecord?: (recordId: string) => Promise<void>;
  isLoading?: boolean;
  isReadOnly?: boolean;
}

interface ServiceRecordInput {
  type: ApplianceServiceRecord["type"];
  description: string;
  date: Date;
  provider: string | null;
  cost: number | null;
  notes: string | null;
}

// ============================================
// Options
// ============================================

const serviceTypeOptions = [
  { value: "maintenance", label: "Maintenance" },
  { value: "repair", label: "Repair" },
  { value: "inspection", label: "Inspection" },
  { value: "installation", label: "Installation" },
  { value: "replacement", label: "Part Replacement" },
];

// ============================================
// Helper Functions
// ============================================

function formatDate(timestamp: { toDate: () => Date }): string {
  const date = timestamp.toDate();
  if (!isValid(date)) return "Unknown date";
  return format(date, "MMM d, yyyy");
}

function formatCurrency(amount: number | null): string {
  if (amount === null) return "N/A";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);
}

function getServiceTypeConfig(type: ApplianceServiceRecord["type"]) {
  const configs: Record<ApplianceServiceRecord["type"], { label: string; color: string; icon: string }> = {
    maintenance: {
      label: "Maintenance",
      color: "bg-sage-100 text-sage-700",
      icon: "M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z",
    },
    repair: {
      label: "Repair",
      color: "bg-amber-100 text-amber-700",
      icon: "M11.42 15.17L17.25 21A2.652 2.652 0 0021 17.25l-5.877-5.877M11.42 15.17l2.496-3.03c.317-.384.74-.626 1.208-.766M11.42 15.17l-4.655 5.653a2.548 2.548 0 11-3.586-3.586l6.837-5.63m5.108-.233c.55-.164 1.163-.188 1.743-.14a4.5 4.5 0 004.486-6.336l-3.276 3.277a3.004 3.004 0 01-2.25-2.25l3.276-3.276a4.5 4.5 0 00-6.336 4.486c.091 1.076-.071 2.264-.904 2.95l-.102.085",
    },
    inspection: {
      label: "Inspection",
      color: "bg-blue-100 text-blue-700",
      icon: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4",
    },
    installation: {
      label: "Installation",
      color: "bg-purple-100 text-purple-700",
      icon: "M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4",
    },
    replacement: {
      label: "Replacement",
      color: "bg-terracotta-100 text-terracotta-700",
      icon: "M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15",
    },
  };
  return configs[type];
}

// ============================================
// Sub Components
// ============================================

function ServiceRecordItem({
  record,
  onDelete,
  isReadOnly,
}: {
  record: ApplianceServiceRecord;
  onDelete?: () => void;
  isReadOnly?: boolean;
}) {
  const typeConfig = getServiceTypeConfig(record.type);

  return (
    <div className="group relative border-l-2 border-cream-200 py-4 pl-6">
      {/* Timeline dot */}
      <div className="absolute -left-2 top-5 h-4 w-4 rounded-full border-2 border-cream-200 bg-white" />

      <div className="flex items-start justify-between">
        <div className="flex-1">
          {/* Header */}
          <div className="flex items-center gap-2">
            <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${typeConfig.color}`}>
              {typeConfig.label}
            </span>
            <span className="text-xs text-charcoal-400">{formatDate(record.date)}</span>
          </div>

          {/* Description */}
          <p className="mt-1 text-sm text-charcoal-900">{record.description}</p>

          {/* Details */}
          <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-charcoal-500">
            {record.provider && (
              <span className="flex items-center gap-1">
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                  />
                </svg>
                {record.provider}
              </span>
            )}
            {record.cost !== null && (
              <span className="flex items-center gap-1">
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                {formatCurrency(record.cost)}
              </span>
            )}
            <span className="flex items-center gap-1">
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                />
              </svg>
              {record.performedByName}
            </span>
          </div>

          {/* Notes */}
          {record.notes && (
            <p className="mt-2 text-xs italic text-charcoal-400">"{record.notes}"</p>
          )}
        </div>

        {/* Delete button */}
        {!isReadOnly && onDelete && (
          <button
            onClick={onDelete}
            className="rounded p-1 text-charcoal-400 opacity-0 transition-opacity hover:bg-terracotta-100 hover:text-terracotta-600 group-hover:opacity-100"
            title="Delete record"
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
  );
}

function AddRecordForm({
  onAdd,
  onCancel,
  isLoading,
}: {
  onAdd: (record: ServiceRecordInput) => Promise<void>;
  onCancel: () => void;
  isLoading: boolean;
}) {
  const [formData, setFormData] = useState({
    type: "maintenance" as ApplianceServiceRecord["type"],
    description: "",
    date: new Date().toISOString().split("T")[0],
    provider: "",
    cost: "",
    notes: "",
  });
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.description.trim()) {
      setError("Description is required");
      return;
    }

    await onAdd({
      type: formData.type,
      description: formData.description.trim(),
      date: new Date(formData.date),
      provider: formData.provider.trim() || null,
      cost: formData.cost ? parseFloat(formData.cost) : null,
      notes: formData.notes.trim() || null,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-sm border border-cream-200 bg-cream-50 p-4">
      <h4 className="text-sm font-semibold text-charcoal-700">Add Service Record</h4>

      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          label="Type"
          name="type"
          value={formData.type}
          onChange={(e) =>
            setFormData((prev) => ({
              ...prev,
              type: e.target.value as ApplianceServiceRecord["type"],
            }))
          }
          options={serviceTypeOptions}
        />

        <Input
          label="Date"
          name="date"
          type="date"
          value={formData.date}
          onChange={(e) => setFormData((prev) => ({ ...prev, date: e.target.value }))}
          required
        />
      </div>

      <Input
        label="Description"
        name="description"
        value={formData.description}
        onChange={(e) => {
          setFormData((prev) => ({ ...prev, description: e.target.value }));
          if (error) setError("");
        }}
        placeholder="What was done?"
        error={error}
        required
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Service Provider (optional)"
          name="provider"
          value={formData.provider}
          onChange={(e) => setFormData((prev) => ({ ...prev, provider: e.target.value }))}
          placeholder="e.g., ABC Repairs"
        />

        <Input
          label="Cost (optional)"
          name="cost"
          type="number"
          step="0.01"
          min="0"
          value={formData.cost}
          onChange={(e) => setFormData((prev) => ({ ...prev, cost: e.target.value }))}
          placeholder="0.00"
        />
      </div>

      <Textarea
        label="Notes (optional)"
        name="notes"
        value={formData.notes}
        onChange={(e) => setFormData((prev) => ({ ...prev, notes: e.target.value }))}
        placeholder="Any additional notes..."
        rows={2}
      />

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isLoading}>
          Cancel
        </Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? "Adding..." : "Add Record"}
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
          d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
        />
      </svg>
      <p className="mt-2 text-sm text-charcoal-500">No service records yet</p>
      <p className="mt-1 text-xs text-charcoal-400">
        Add records to track maintenance and repairs
      </p>
    </div>
  );
}

// ============================================
// Main Component
// ============================================

export function ServiceHistory({
  records,
  onAddRecord,
  onDeleteRecord,
  isLoading = false,
  isReadOnly = false,
}: ServiceHistoryProps) {
  const [isAddingRecord, setIsAddingRecord] = useState(false);

  // Sort records by date (newest first)
  const sortedRecords = [...records].sort(
    (a, b) => b.date.toDate().getTime() - a.date.toDate().getTime()
  );

  const handleAddRecord = async (record: ServiceRecordInput) => {
    if (onAddRecord) {
      await onAddRecord(record);
      setIsAddingRecord(false);
    }
  };

  // Calculate total spent
  const totalSpent = records.reduce((sum, record) => sum + (record.cost || 0), 0);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-serif text-lg text-charcoal-900">Service History</h3>
          {records.length > 0 && (
            <p className="text-xs text-charcoal-500">
              {records.length} record{records.length !== 1 ? "s" : ""} | Total spent:{" "}
              {formatCurrency(totalSpent)}
            </p>
          )}
        </div>
        {!isReadOnly && onAddRecord && !isAddingRecord && (
          <Button variant="outline" size="sm" onClick={() => setIsAddingRecord(true)}>
            <svg className="mr-1 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Add Record
          </Button>
        )}
      </div>

      {/* Add Record Form */}
      {isAddingRecord && (
        <AddRecordForm
          onAdd={handleAddRecord}
          onCancel={() => setIsAddingRecord(false)}
          isLoading={isLoading}
        />
      )}

      {/* Records List */}
      {sortedRecords.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="ml-2">
          {sortedRecords.map((record) => (
            <ServiceRecordItem
              key={record.id}
              record={record}
              onDelete={onDeleteRecord ? () => onDeleteRecord(record.id) : undefined}
              isReadOnly={isReadOnly}
            />
          ))}
        </div>
      )}
    </div>
  );
}
