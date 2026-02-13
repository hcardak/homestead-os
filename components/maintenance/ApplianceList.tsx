"use client";

import { useState } from "react";
import { format, isValid, differenceInDays } from "date-fns";
import type { Appliance, ApplianceCategory, ApplianceStatus } from "@/types/firestore";

// ============================================
// Types
// ============================================

interface ApplianceListProps {
  appliances: Appliance[];
  selectedApplianceId?: string | null;
  onApplianceSelect?: (appliance: Appliance) => void;
  onApplianceDelete?: (appliance: Appliance) => void;
  isLoading?: boolean;
  emptyMessage?: string;
  showFilters?: boolean;
}

interface ApplianceFilters {
  category: ApplianceCategory | "all";
  status: ApplianceStatus | "all";
  search: string;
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
    operational: { label: "Operational", color: "bg-sage-100 text-sage-700 border-sage-200" },
    needs_repair: { label: "Needs Repair", color: "bg-amber-100 text-amber-700 border-amber-200" },
    out_of_service: { label: "Out of Service", color: "bg-terracotta-100 text-terracotta-700 border-terracotta-200" },
    retired: { label: "Retired", color: "bg-charcoal-100 text-charcoal-500 border-charcoal-200" },
  };
  return configs[status];
}

function formatPurchaseDate(timestamp: { toDate: () => Date } | null): string {
  if (!timestamp) return "Unknown";
  const date = timestamp.toDate();
  if (!isValid(date)) return "Unknown";
  return format(date, "MMM d, yyyy");
}

function getWarrantyStatus(appliance: Appliance): { label: string; color: string } | null {
  if (appliance.warranties.length === 0) return null;

  const now = new Date();
  const activeWarranties = appliance.warranties.filter(
    (w) => w.endDate.toDate() > now
  );

  if (activeWarranties.length === 0) {
    return { label: "Expired", color: "text-charcoal-400" };
  }

  // Find the warranty expiring soonest
  const soonestExpiry = activeWarranties
    .map((w) => w.endDate.toDate())
    .sort((a, b) => a.getTime() - b.getTime())[0];

  const daysUntilExpiry = differenceInDays(soonestExpiry, now);

  if (daysUntilExpiry <= 30) {
    return { label: `Expires in ${daysUntilExpiry}d`, color: "text-amber-600" };
  }

  return { label: `${activeWarranties.length} active`, color: "text-sage-600" };
}

function formatCurrency(amount: number | null): string {
  if (amount === null) return "N/A";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);
}

// ============================================
// Sub Components
// ============================================

function ApplianceListFilters({
  filters,
  onFilterChange,
}: {
  filters: ApplianceFilters;
  onFilterChange: (filters: ApplianceFilters) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-cream-200 bg-cream-50 p-4">
      {/* Search */}
      <div className="relative flex-1 min-w-[200px]">
        <svg
          className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          />
        </svg>
        <input
          type="text"
          placeholder="Search appliances..."
          value={filters.search}
          onChange={(e) => onFilterChange({ ...filters, search: e.target.value })}
          className="w-full rounded-sm border border-cream-200 bg-white py-2 pl-10 pr-3 text-sm focus:border-sage-500 focus:outline-none focus:ring-1 focus:ring-sage-500"
        />
      </div>

      {/* Category Filter */}
      <select
        value={filters.category}
        onChange={(e) =>
          onFilterChange({ ...filters, category: e.target.value as ApplianceCategory | "all" })
        }
        className="rounded-sm border border-cream-200 bg-white px-3 py-2 text-sm focus:border-sage-500 focus:outline-none focus:ring-1 focus:ring-sage-500"
      >
        <option value="all">All Categories</option>
        <option value="hvac">HVAC</option>
        <option value="kitchen">Kitchen</option>
        <option value="laundry">Laundry</option>
        <option value="plumbing">Plumbing</option>
        <option value="electrical">Electrical</option>
        <option value="outdoor">Outdoor</option>
        <option value="safety">Safety</option>
        <option value="entertainment">Entertainment</option>
        <option value="other">Other</option>
      </select>

      {/* Status Filter */}
      <select
        value={filters.status}
        onChange={(e) =>
          onFilterChange({ ...filters, status: e.target.value as ApplianceStatus | "all" })
        }
        className="rounded-sm border border-cream-200 bg-white px-3 py-2 text-sm focus:border-sage-500 focus:outline-none focus:ring-1 focus:ring-sage-500"
      >
        <option value="all">All Status</option>
        <option value="operational">Operational</option>
        <option value="needs_repair">Needs Repair</option>
        <option value="out_of_service">Out of Service</option>
        <option value="retired">Retired</option>
      </select>
    </div>
  );
}

function ApplianceListItem({
  appliance,
  isSelected,
  onSelect,
  onDelete,
}: {
  appliance: Appliance;
  isSelected: boolean;
  onSelect?: () => void;
  onDelete?: () => void;
}) {
  const categoryConfig = getCategoryConfig(appliance.category);
  const statusConfig = getStatusConfig(appliance.status);
  const warrantyStatus = getWarrantyStatus(appliance);

  return (
    <div
      onClick={onSelect}
      className={`group cursor-pointer border-b border-cream-100 p-4 transition-colors hover:bg-cream-50 ${
        isSelected ? "bg-cream-100" : ""
      }`}
    >
      <div className="flex items-start gap-4">
        {/* Appliance Icon */}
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

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h4 className="font-medium text-charcoal-900">{appliance.name}</h4>
              {(appliance.brand || appliance.model) && (
                <p className="mt-0.5 text-sm text-charcoal-500">
                  {[appliance.brand, appliance.model].filter(Boolean).join(" - ")}
                </p>
              )}
            </div>

            {/* Actions */}
            <div className="flex shrink-0 items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
              {onDelete && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete();
                  }}
                  className="rounded p-1 text-charcoal-400 hover:bg-terracotta-100 hover:text-terracotta-600"
                  title="Delete appliance"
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

          {/* Meta Information */}
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
            {/* Status Badge */}
            <span className={`rounded-full border px-2 py-0.5 ${statusConfig.color}`}>
              {statusConfig.label}
            </span>

            {/* Category Badge */}
            <span className="flex items-center gap-1 text-charcoal-500">
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d={categoryConfig.icon}
                />
              </svg>
              {categoryConfig.label}
            </span>

            {/* Location */}
            {appliance.location && (
              <span className="flex items-center gap-1 text-charcoal-500">
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                  />
                </svg>
                {appliance.location}
              </span>
            )}

            {/* Purchase Date */}
            {appliance.purchaseDate && (
              <span className="flex items-center gap-1 text-charcoal-500">
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                  />
                </svg>
                {formatPurchaseDate(appliance.purchaseDate)}
              </span>
            )}

            {/* Purchase Price */}
            {appliance.purchasePrice && (
              <span className="flex items-center gap-1 text-charcoal-500">
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                {formatCurrency(appliance.purchasePrice)}
              </span>
            )}

            {/* Warranty Status */}
            {warrantyStatus && (
              <span className={`flex items-center gap-1 ${warrantyStatus.color}`}>
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                  />
                </svg>
                {warrantyStatus.label}
              </span>
            )}

            {/* Service History Count */}
            {appliance.serviceHistory.length > 0 && (
              <span className="flex items-center gap-1 text-charcoal-500">
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M11.42 15.17L17.25 21A2.652 2.652 0 0021 17.25l-5.877-5.877M11.42 15.17l2.496-3.03c.317-.384.74-.626 1.208-.766M11.42 15.17l-4.655 5.653a2.548 2.548 0 11-3.586-3.586l6.837-5.63m5.108-.233c.55-.164 1.163-.188 1.743-.14a4.5 4.5 0 004.486-6.336l-3.276 3.277a3.004 3.004 0 01-2.25-2.25l3.276-3.276a4.5 4.5 0 00-6.336 4.486c.091 1.076-.071 2.264-.904 2.95l-.102.085"
                  />
                </svg>
                {appliance.serviceHistory.length} service{appliance.serviceHistory.length !== 1 ? "s" : ""}
              </span>
            )}
          </div>

          {/* Tags */}
          {appliance.tags.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {appliance.tags.slice(0, 3).map((tag) => (
                <span
                  key={tag}
                  className="rounded bg-cream-100 px-1.5 py-0.5 text-xs text-charcoal-600"
                >
                  #{tag}
                </span>
              ))}
              {appliance.tags.length > 3 && (
                <span className="text-xs text-charcoal-400">+{appliance.tags.length - 3} more</span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ApplianceListSkeleton() {
  return (
    <div className="divide-y divide-cream-100">
      {[1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="animate-pulse p-4">
          <div className="flex items-start gap-4">
            <div className="h-12 w-12 rounded-sm bg-cream-200" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-1/3 rounded bg-cream-200" />
              <div className="h-3 w-1/4 rounded bg-cream-100" />
              <div className="flex gap-2">
                <div className="h-5 w-20 rounded-full bg-cream-100" />
                <div className="h-5 w-16 rounded bg-cream-100" />
                <div className="h-5 w-24 rounded bg-cream-100" />
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12">
      <svg
        className="h-12 w-12 text-charcoal-300"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={1.5}
          d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
        />
      </svg>
      <p className="mt-3 text-charcoal-500">{message}</p>
    </div>
  );
}

// ============================================
// Main Component
// ============================================

export function ApplianceList({
  appliances,
  selectedApplianceId,
  onApplianceSelect,
  onApplianceDelete,
  isLoading = false,
  emptyMessage = "No appliances found",
  showFilters = true,
}: ApplianceListProps) {
  const [filters, setFilters] = useState<ApplianceFilters>({
    category: "all",
    status: "all",
    search: "",
  });

  // Filter appliances
  const filteredAppliances = appliances.filter((appliance) => {
    // Category filter
    if (filters.category !== "all" && appliance.category !== filters.category) {
      return false;
    }

    // Status filter
    if (filters.status !== "all" && appliance.status !== filters.status) {
      return false;
    }

    // Search filter
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      const matchesName = appliance.name.toLowerCase().includes(searchLower);
      const matchesBrand = appliance.brand?.toLowerCase().includes(searchLower);
      const matchesModel = appliance.model?.toLowerCase().includes(searchLower);
      const matchesLocation = appliance.location?.toLowerCase().includes(searchLower);
      const matchesTags = appliance.tags.some((tag) => tag.toLowerCase().includes(searchLower));

      if (!matchesName && !matchesBrand && !matchesModel && !matchesLocation && !matchesTags) {
        return false;
      }
    }

    return true;
  });

  if (isLoading) {
    return (
      <div className="rounded-sm border border-cream-200 bg-white shadow-editorial">
        {showFilters && (
          <ApplianceListFilters filters={filters} onFilterChange={setFilters} />
        )}
        <ApplianceListSkeleton />
      </div>
    );
  }

  return (
    <div className="rounded-sm border border-cream-200 bg-white shadow-editorial">
      {showFilters && (
        <ApplianceListFilters filters={filters} onFilterChange={setFilters} />
      )}

      {filteredAppliances.length === 0 ? (
        <EmptyState
          message={
            filters.search || filters.category !== "all" || filters.status !== "all"
              ? "No appliances match your filters"
              : emptyMessage
          }
        />
      ) : (
        <div className="divide-y divide-cream-100">
          {filteredAppliances.map((appliance) => (
            <ApplianceListItem
              key={appliance.id}
              appliance={appliance}
              isSelected={selectedApplianceId === appliance.id}
              onSelect={() => onApplianceSelect?.(appliance)}
              onDelete={() => onApplianceDelete?.(appliance)}
            />
          ))}
        </div>
      )}

      {/* Appliance Count */}
      {filteredAppliances.length > 0 && (
        <div className="border-t border-cream-100 bg-cream-50 px-4 py-2">
          <p className="text-xs text-charcoal-500">
            Showing {filteredAppliances.length} of {appliances.length} appliance{appliances.length !== 1 ? "s" : ""}
          </p>
        </div>
      )}
    </div>
  );
}
