"use client";

import { useState, useEffect } from "react";
import { useAuthContext } from "@/components/providers/AuthProvider";
import {
  useMaintenanceStore,
  selectAppliances,
  selectSelectedAppliance,
  selectApplianceStats,
  selectMaintenanceLoading,
  selectMaintenanceError,
} from "@/store";
import {
  ApplianceList,
  ApplianceForm,
  ApplianceDetail,
} from "@/components/maintenance";
import { Button, Alert } from "@/components/ui";
import type { Appliance } from "@/types/firestore";
import type { CreateApplianceInput, AddWarrantyInput, AddServiceRecordInput } from "@/services/maintenance";

// ============================================
// Types
// ============================================

type ViewMode = "list" | "create" | "edit" | "detail";

// ============================================
// Component
// ============================================

export default function MaintenancePage() {
  const { user } = useAuthContext();
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [isMobileDetailOpen, setIsMobileDetailOpen] = useState(false);

  // Maintenance Store state
  const appliances = useMaintenanceStore(selectAppliances);
  const selectedAppliance = useMaintenanceStore(selectSelectedAppliance);
  const applianceStats = useMaintenanceStore(selectApplianceStats);
  const isLoading = useMaintenanceStore(selectMaintenanceLoading);
  const error = useMaintenanceStore(selectMaintenanceError);

  // Maintenance Store actions
  const {
    initialize,
    cleanup,
    createAppliance,
    updateAppliance,
    deleteAppliance,
    selectAppliance,
    addWarranty,
    removeWarranty,
    addServiceRecord,
    removeServiceRecord,
    clearError,
    isCreating,
    isUpdating,
    isDeleting,
  } = useMaintenanceStore();

  // TODO: Get actual household ID from user context
  const householdId = user?.uid ? "demo-household" : null;

  // Initialize store on mount
  useEffect(() => {
    if (householdId) {
      initialize(householdId);
    }

    return () => {
      cleanup();
    };
  }, [householdId, initialize, cleanup]);

  // Handlers
  const handleApplianceSelect = (appliance: Appliance) => {
    selectAppliance(appliance);
    setViewMode("detail");
    setIsMobileDetailOpen(true);
  };

  const handleCreateAppliance = async (data: Omit<CreateApplianceInput, "householdId">) => {
    if (!user?.uid) return;

    const applianceId = await createAppliance(data, user.uid);
    if (applianceId) {
      setViewMode("list");
    }
  };

  const handleUpdateAppliance = async (data: Omit<CreateApplianceInput, "householdId">) => {
    if (!selectedAppliance) return;

    const success = await updateAppliance(selectedAppliance.id, {
      name: data.name,
      category: data.category,
      status: data.status,
      brand: data.brand,
      model: data.model,
      serialNumber: data.serialNumber,
      purchaseDate: data.purchaseDate,
      purchasePrice: data.purchasePrice,
      purchaseLocation: data.purchaseLocation,
      location: data.location,
      notes: data.notes,
      expectedLifespan: data.expectedLifespan,
      tags: data.tags,
    });

    if (success) {
      setViewMode("detail");
    }
  };

  const handleDeleteAppliance = async (appliance: Appliance) => {
    const success = await deleteAppliance(appliance.id);
    if (success) {
      setViewMode("list");
      setIsMobileDetailOpen(false);
    }
  };

  const handleAddWarranty = async (warranty: AddWarrantyInput) => {
    if (!selectedAppliance) return;
    await addWarranty(selectedAppliance.id, warranty);
  };

  const handleRemoveWarranty = async (index: number) => {
    if (!selectedAppliance) return;
    await removeWarranty(selectedAppliance.id, index);
  };

  const handleAddServiceRecord = async (record: AddServiceRecordInput) => {
    if (!selectedAppliance || !user?.uid) return;
    await addServiceRecord(
      selectedAppliance.id,
      record,
      user.uid,
      user.displayName || "Unknown"
    );
  };

  const handleRemoveServiceRecord = async (recordId: string) => {
    if (!selectedAppliance) return;
    await removeServiceRecord(selectedAppliance.id, recordId);
  };

  const handleCloseDetail = () => {
    selectAppliance(null);
    setViewMode("list");
    setIsMobileDetailOpen(false);
  };

  return (
    <div className="min-h-screen bg-cream-50">
      {/* Page Header */}
      <div className="border-b border-cream-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="font-serif text-2xl text-charcoal-900">Appliances & Maintenance</h1>
              <p className="mt-1 text-sm text-charcoal-500">
                {applianceStats.total} appliances, {applianceStats.activeWarranties} active warranties
              </p>
            </div>

            <div className="flex items-center gap-3">
              {viewMode !== "list" && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setViewMode("list");
                    if (viewMode === "create" || viewMode === "edit") {
                      selectAppliance(null);
                    }
                  }}
                >
                  <svg
                    className="-ml-1 mr-2 h-4 w-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M15 19l-7-7 7-7"
                    />
                  </svg>
                  Back
                </Button>
              )}

              {viewMode === "list" && (
                <Button onClick={() => setViewMode("create")}>
                  <svg
                    className="-ml-1 mr-2 h-4 w-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 4v16m8-8H4"
                    />
                  </svg>
                  Add Appliance
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Stats Bar */}
      {viewMode === "list" && (
        <div className="border-b border-cream-200 bg-white">
          <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
              <div className="rounded-sm border border-cream-200 bg-cream-50 p-3">
                <p className="text-2xl font-serif text-charcoal-900">{applianceStats.total}</p>
                <p className="text-xs text-charcoal-500">Total Appliances</p>
              </div>
              <div className="rounded-sm border border-cream-200 bg-cream-50 p-3">
                <p className="text-2xl font-serif text-sage-600">{applianceStats.operational}</p>
                <p className="text-xs text-charcoal-500">Operational</p>
              </div>
              <div className="rounded-sm border border-cream-200 bg-cream-50 p-3">
                <p className="text-2xl font-serif text-amber-600">{applianceStats.needsRepair}</p>
                <p className="text-xs text-charcoal-500">Needs Repair</p>
              </div>
              <div className="rounded-sm border border-cream-200 bg-cream-50 p-3">
                <p className="text-2xl font-serif text-charcoal-900">{applianceStats.activeWarranties}</p>
                <p className="text-xs text-charcoal-500">Active Warranties</p>
              </div>
              <div className="rounded-sm border border-cream-200 bg-cream-50 p-3">
                <p className="text-2xl font-serif text-terracotta-600">{applianceStats.expiringWarranties}</p>
                <p className="text-xs text-charcoal-500">Expiring Soon</p>
              </div>
              <div className="rounded-sm border border-cream-200 bg-cream-50 p-3">
                <p className="text-2xl font-serif text-charcoal-900">
                  ${Math.round(applianceStats.totalValue).toLocaleString()}
                </p>
                <p className="text-xs text-charcoal-500">Total Value</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Error Alerts */}
      {error && (
        <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6 lg:px-8">
          <Alert variant="error" onClose={clearError}>{error}</Alert>
        </div>
      )}

      {/* Main Content */}
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Create View */}
        {viewMode === "create" && (
          <div className="rounded-sm border border-cream-200 bg-white p-6 shadow-editorial">
            <ApplianceForm
              onSubmit={handleCreateAppliance}
              onCancel={() => setViewMode("list")}
              isLoading={isCreating}
            />
          </div>
        )}

        {/* Edit View */}
        {viewMode === "edit" && selectedAppliance && (
          <div className="rounded-sm border border-cream-200 bg-white p-6 shadow-editorial">
            <ApplianceForm
              appliance={selectedAppliance}
              onSubmit={handleUpdateAppliance}
              onCancel={() => setViewMode("detail")}
              isLoading={isUpdating}
            />
          </div>
        )}

        {/* List View */}
        {viewMode === "list" && (
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Appliance List */}
            <div className="lg:col-span-2">
              <ApplianceList
                appliances={appliances}
                selectedApplianceId={selectedAppliance?.id}
                onApplianceSelect={handleApplianceSelect}
                onApplianceDelete={handleDeleteAppliance}
                isLoading={isLoading}
                emptyMessage="No appliances yet. Add your first appliance to start tracking!"
                showFilters
              />
            </div>

            {/* Appliance Detail Sidebar (Desktop) */}
            <div className="hidden lg:block">
              {selectedAppliance ? (
                <div className="sticky top-6 rounded-sm border border-cream-200 bg-white shadow-editorial">
                  <ApplianceDetail
                    appliance={selectedAppliance}
                    onEdit={() => setViewMode("edit")}
                    onDelete={() => handleDeleteAppliance(selectedAppliance)}
                    onClose={handleCloseDetail}
                    onAddWarranty={handleAddWarranty}
                    onRemoveWarranty={handleRemoveWarranty}
                    onAddServiceRecord={handleAddServiceRecord}
                    onRemoveServiceRecord={handleRemoveServiceRecord}
                    isUpdating={isUpdating}
                    isDeleting={isDeleting}
                  />
                </div>
              ) : (
                <div className="rounded-sm border border-cream-200 bg-white p-8 text-center shadow-editorial">
                  <svg
                    className="mx-auto h-12 w-12 text-charcoal-300"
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
                  <p className="mt-3 text-charcoal-500">Select an appliance to view details</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Detail View (Mobile) */}
        {viewMode === "detail" && selectedAppliance && (
          <div className="lg:hidden">
            <div className="rounded-sm border border-cream-200 bg-white shadow-editorial">
              <ApplianceDetail
                appliance={selectedAppliance}
                onEdit={() => setViewMode("edit")}
                onDelete={() => handleDeleteAppliance(selectedAppliance)}
                onClose={handleCloseDetail}
                onAddWarranty={handleAddWarranty}
                onRemoveWarranty={handleRemoveWarranty}
                onAddServiceRecord={handleAddServiceRecord}
                onRemoveServiceRecord={handleRemoveServiceRecord}
                isUpdating={isUpdating}
                isDeleting={isDeleting}
              />
            </div>
          </div>
        )}
      </div>

      {/* Mobile Detail Modal */}
      {isMobileDetailOpen && selectedAppliance && viewMode === "list" && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-charcoal-900/50"
            onClick={handleCloseDetail}
          />
          <div className="absolute bottom-0 left-0 right-0 max-h-[80vh] overflow-y-auto rounded-t-lg bg-white">
            <ApplianceDetail
              appliance={selectedAppliance}
              onEdit={() => {
                setIsMobileDetailOpen(false);
                setViewMode("edit");
              }}
              onDelete={() => handleDeleteAppliance(selectedAppliance)}
              onClose={handleCloseDetail}
              onAddWarranty={handleAddWarranty}
              onRemoveWarranty={handleRemoveWarranty}
              onAddServiceRecord={handleAddServiceRecord}
              onRemoveServiceRecord={handleRemoveServiceRecord}
              isUpdating={isUpdating}
              isDeleting={isDeleting}
            />
          </div>
        </div>
      )}
    </div>
  );
}
