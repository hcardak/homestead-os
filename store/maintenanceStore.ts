import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";
import type {
  Appliance,
  ApplianceCategory,
  Maintenance,
  MaintenanceType,
} from "@/types/firestore";
import type { Unsubscribe } from "firebase/firestore";
import {
  // Appliance operations
  createAppliance,
  getAppliance,
  updateAppliance,
  deleteAppliance,
  addWarranty,
  removeWarranty,
  addServiceRecord,
  removeServiceRecord,
  getExpiringWarranties,
  subscribeToAppliances,
  calculateApplianceStats,
  // Maintenance operations
  createMaintenance,
  updateMaintenance,
  deleteMaintenance,
  completeMaintenance,
  skipMaintenance,
  getUpcomingMaintenance,
  getOverdueMaintenance,
  subscribeToMaintenance,
  calculateMaintenanceStats,
  // Types
  type CreateApplianceInput,
  type UpdateApplianceInput,
  type AddWarrantyInput,
  type AddServiceRecordInput,
  type CreateMaintenanceInput,
  type UpdateMaintenanceInput,
  type CompleteMaintenanceInput,
} from "@/services/maintenance";

// ============================================
// Types
// ============================================

export interface MaintenanceStoreState {
  // Appliances
  appliances: Appliance[];
  selectedAppliance: Appliance | null;
  applianceStats: {
    total: number;
    operational: number;
    needsRepair: number;
    activeWarranties: number;
    expiringWarranties: number;
    totalValue: number;
  };

  // Maintenance
  maintenanceItems: Maintenance[];
  selectedMaintenance: Maintenance | null;
  upcomingMaintenance: Maintenance[];
  overdueMaintenance: Maintenance[];
  maintenanceStats: {
    total: number;
    scheduled: number;
    overdue: number;
    totalSpent: number;
    completedThisYear: number;
  };

  // UI State
  isLoading: boolean;
  isCreating: boolean;
  isUpdating: boolean;
  isDeleting: boolean;
  error: string | null;

  // Filters
  applianceCategoryFilter: ApplianceCategory | null;
  maintenanceTypeFilter: MaintenanceType | null;

  // Subscription
  householdId: string | null;
  applianceUnsubscribe: Unsubscribe | null;
  maintenanceUnsubscribe: Unsubscribe | null;
}

export interface MaintenanceStoreActions {
  // Initialization
  initialize: (householdId: string) => void;
  cleanup: () => void;

  // Appliance CRUD
  createAppliance: (input: Omit<CreateApplianceInput, "householdId">, createdBy: string) => Promise<string | null>;
  updateAppliance: (applianceId: string, input: UpdateApplianceInput) => Promise<boolean>;
  deleteAppliance: (applianceId: string) => Promise<boolean>;
  selectAppliance: (appliance: Appliance | null) => void;
  selectApplianceById: (applianceId: string) => void;

  // Warranty operations
  addWarranty: (applianceId: string, input: AddWarrantyInput) => Promise<boolean>;
  removeWarranty: (applianceId: string, warrantyIndex: number) => Promise<boolean>;
  fetchExpiringWarranties: (daysAhead?: number) => Promise<{ appliance: Appliance; warranty: any }[]>;

  // Service record operations
  addServiceRecord: (
    applianceId: string,
    input: AddServiceRecordInput,
    performedBy: string,
    performedByName: string
  ) => Promise<boolean>;
  removeServiceRecord: (applianceId: string, recordId: string) => Promise<boolean>;

  // Maintenance CRUD
  createMaintenance: (input: Omit<CreateMaintenanceInput, "householdId">, createdBy: string) => Promise<string | null>;
  updateMaintenance: (maintenanceId: string, input: UpdateMaintenanceInput) => Promise<boolean>;
  deleteMaintenance: (maintenanceId: string) => Promise<boolean>;
  completeMaintenance: (
    maintenanceId: string,
    completedBy: string,
    completedByName: string,
    input?: CompleteMaintenanceInput
  ) => Promise<boolean>;
  skipMaintenance: (maintenanceId: string) => Promise<boolean>;
  selectMaintenance: (maintenance: Maintenance | null) => void;
  selectMaintenanceById: (maintenanceId: string) => void;

  // Filters
  setApplianceCategoryFilter: (category: ApplianceCategory | null) => void;
  setMaintenanceTypeFilter: (type: MaintenanceType | null) => void;

  // Error handling
  setError: (error: string | null) => void;
  clearError: () => void;
}

export type MaintenanceStore = MaintenanceStoreState & MaintenanceStoreActions;

// ============================================
// Initial State
// ============================================

const initialState: MaintenanceStoreState = {
  appliances: [],
  selectedAppliance: null,
  applianceStats: {
    total: 0,
    operational: 0,
    needsRepair: 0,
    activeWarranties: 0,
    expiringWarranties: 0,
    totalValue: 0,
  },
  maintenanceItems: [],
  selectedMaintenance: null,
  upcomingMaintenance: [],
  overdueMaintenance: [],
  maintenanceStats: {
    total: 0,
    scheduled: 0,
    overdue: 0,
    totalSpent: 0,
    completedThisYear: 0,
  },
  isLoading: false,
  isCreating: false,
  isUpdating: false,
  isDeleting: false,
  error: null,
  applianceCategoryFilter: null,
  maintenanceTypeFilter: null,
  householdId: null,
  applianceUnsubscribe: null,
  maintenanceUnsubscribe: null,
};

// ============================================
// Store
// ============================================

export const useMaintenanceStore = create<MaintenanceStore>()(
  subscribeWithSelector((set, get) => ({
    ...initialState,

    // ============================================
    // Initialization
    // ============================================

    initialize: (householdId: string) => {
      const { cleanup } = get();
      cleanup();

      set({ householdId, isLoading: true, error: null });

      // Subscribe to appliances
      const applianceUnsubscribe = subscribeToAppliances(
        householdId,
        (appliances) => {
          const stats = calculateApplianceStats(appliances);
          set({
            appliances,
            applianceStats: stats,
            isLoading: false,
          });
        },
        (error) => {
          set({ error: error.message, isLoading: false });
        }
      );

      // Subscribe to maintenance
      const maintenanceUnsubscribe = subscribeToMaintenance(
        householdId,
        (items) => {
          const stats = calculateMaintenanceStats(items);
          const now = new Date();
          const upcoming = items.filter(
            (m) => m.status === "scheduled" || m.status === "overdue"
          );
          const overdue = items.filter(
            (m) => m.status === "overdue" ||
              (m.status === "scheduled" && m.nextDueDate.toDate() < now)
          );

          set({
            maintenanceItems: items,
            maintenanceStats: stats,
            upcomingMaintenance: upcoming.slice(0, 10),
            overdueMaintenance: overdue,
            isLoading: false,
          });
        },
        (error) => {
          set({ error: error.message, isLoading: false });
        }
      );

      set({ applianceUnsubscribe, maintenanceUnsubscribe });
    },

    cleanup: () => {
      const { applianceUnsubscribe, maintenanceUnsubscribe } = get();
      if (applianceUnsubscribe) applianceUnsubscribe();
      if (maintenanceUnsubscribe) maintenanceUnsubscribe();
      set(initialState);
    },

    // ============================================
    // Appliance CRUD
    // ============================================

    createAppliance: async (input, createdBy) => {
      const { householdId } = get();
      if (!householdId) {
        set({ error: "No household selected" });
        return null;
      }

      set({ isCreating: true, error: null });

      try {
        const applianceId = await createAppliance({ ...input, householdId }, createdBy);
        set({ isCreating: false });
        return applianceId;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to create appliance";
        set({ error: message, isCreating: false });
        return null;
      }
    },

    updateAppliance: async (applianceId, input) => {
      const { householdId } = get();
      if (!householdId) {
        set({ error: "No household selected" });
        return false;
      }

      set({ isUpdating: true, error: null });

      try {
        await updateAppliance(householdId, applianceId, input);
        set({ isUpdating: false });
        return true;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to update appliance";
        set({ error: message, isUpdating: false });
        return false;
      }
    },

    deleteAppliance: async (applianceId) => {
      const { householdId, selectedAppliance } = get();
      if (!householdId) {
        set({ error: "No household selected" });
        return false;
      }

      set({ isDeleting: true, error: null });

      try {
        await deleteAppliance(householdId, applianceId);
        if (selectedAppliance?.id === applianceId) {
          set({ selectedAppliance: null });
        }
        set({ isDeleting: false });
        return true;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to delete appliance";
        set({ error: message, isDeleting: false });
        return false;
      }
    },

    selectAppliance: (appliance) => {
      set({ selectedAppliance: appliance });
    },

    selectApplianceById: (applianceId) => {
      const { appliances } = get();
      const appliance = appliances.find((a) => a.id === applianceId) || null;
      set({ selectedAppliance: appliance });
    },

    // ============================================
    // Warranty Operations
    // ============================================

    addWarranty: async (applianceId, input) => {
      const { householdId } = get();
      if (!householdId) {
        set({ error: "No household selected" });
        return false;
      }

      set({ isUpdating: true, error: null });

      try {
        await addWarranty(householdId, applianceId, input);
        set({ isUpdating: false });
        return true;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to add warranty";
        set({ error: message, isUpdating: false });
        return false;
      }
    },

    removeWarranty: async (applianceId, warrantyIndex) => {
      const { householdId } = get();
      if (!householdId) {
        set({ error: "No household selected" });
        return false;
      }

      set({ isUpdating: true, error: null });

      try {
        await removeWarranty(householdId, applianceId, warrantyIndex);
        set({ isUpdating: false });
        return true;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to remove warranty";
        set({ error: message, isUpdating: false });
        return false;
      }
    },

    fetchExpiringWarranties: async (daysAhead = 30) => {
      const { householdId } = get();
      if (!householdId) {
        set({ error: "No household selected" });
        return [];
      }

      try {
        return await getExpiringWarranties(householdId, daysAhead);
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to fetch expiring warranties";
        set({ error: message });
        return [];
      }
    },

    // ============================================
    // Service Record Operations
    // ============================================

    addServiceRecord: async (applianceId, input, performedBy, performedByName) => {
      const { householdId } = get();
      if (!householdId) {
        set({ error: "No household selected" });
        return false;
      }

      set({ isUpdating: true, error: null });

      try {
        await addServiceRecord(householdId, applianceId, input, performedBy, performedByName);
        set({ isUpdating: false });
        return true;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to add service record";
        set({ error: message, isUpdating: false });
        return false;
      }
    },

    removeServiceRecord: async (applianceId, recordId) => {
      const { householdId } = get();
      if (!householdId) {
        set({ error: "No household selected" });
        return false;
      }

      set({ isUpdating: true, error: null });

      try {
        await removeServiceRecord(householdId, applianceId, recordId);
        set({ isUpdating: false });
        return true;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to remove service record";
        set({ error: message, isUpdating: false });
        return false;
      }
    },

    // ============================================
    // Maintenance CRUD
    // ============================================

    createMaintenance: async (input, createdBy) => {
      const { householdId } = get();
      if (!householdId) {
        set({ error: "No household selected" });
        return null;
      }

      set({ isCreating: true, error: null });

      try {
        const maintenanceId = await createMaintenance({ ...input, householdId }, createdBy);
        set({ isCreating: false });
        return maintenanceId;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to create maintenance item";
        set({ error: message, isCreating: false });
        return null;
      }
    },

    updateMaintenance: async (maintenanceId, input) => {
      const { householdId } = get();
      if (!householdId) {
        set({ error: "No household selected" });
        return false;
      }

      set({ isUpdating: true, error: null });

      try {
        await updateMaintenance(householdId, maintenanceId, input);
        set({ isUpdating: false });
        return true;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to update maintenance item";
        set({ error: message, isUpdating: false });
        return false;
      }
    },

    deleteMaintenance: async (maintenanceId) => {
      const { householdId, selectedMaintenance } = get();
      if (!householdId) {
        set({ error: "No household selected" });
        return false;
      }

      set({ isDeleting: true, error: null });

      try {
        await deleteMaintenance(householdId, maintenanceId);
        if (selectedMaintenance?.id === maintenanceId) {
          set({ selectedMaintenance: null });
        }
        set({ isDeleting: false });
        return true;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to delete maintenance item";
        set({ error: message, isDeleting: false });
        return false;
      }
    },

    completeMaintenance: async (maintenanceId, completedBy, completedByName, input = {}) => {
      const { householdId } = get();
      if (!householdId) {
        set({ error: "No household selected" });
        return false;
      }

      set({ isUpdating: true, error: null });

      try {
        await completeMaintenance(householdId, maintenanceId, completedBy, completedByName, input);
        set({ isUpdating: false });
        return true;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to complete maintenance";
        set({ error: message, isUpdating: false });
        return false;
      }
    },

    skipMaintenance: async (maintenanceId) => {
      const { householdId } = get();
      if (!householdId) {
        set({ error: "No household selected" });
        return false;
      }

      set({ isUpdating: true, error: null });

      try {
        await skipMaintenance(householdId, maintenanceId);
        set({ isUpdating: false });
        return true;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to skip maintenance";
        set({ error: message, isUpdating: false });
        return false;
      }
    },

    selectMaintenance: (maintenance) => {
      set({ selectedMaintenance: maintenance });
    },

    selectMaintenanceById: (maintenanceId) => {
      const { maintenanceItems } = get();
      const maintenance = maintenanceItems.find((m) => m.id === maintenanceId) || null;
      set({ selectedMaintenance: maintenance });
    },

    // ============================================
    // Filters
    // ============================================

    setApplianceCategoryFilter: (category) => {
      set({ applianceCategoryFilter: category });
    },

    setMaintenanceTypeFilter: (type) => {
      set({ maintenanceTypeFilter: type });
    },

    // ============================================
    // Error Handling
    // ============================================

    setError: (error) => {
      set({ error });
    },

    clearError: () => {
      set({ error: null });
    },
  }))
);

// ============================================
// Selectors
// ============================================

export const selectAppliances = (state: MaintenanceStore) => state.appliances;
export const selectSelectedAppliance = (state: MaintenanceStore) => state.selectedAppliance;
export const selectApplianceStats = (state: MaintenanceStore) => state.applianceStats;

export const selectMaintenanceItems = (state: MaintenanceStore) => state.maintenanceItems;
export const selectSelectedMaintenance = (state: MaintenanceStore) => state.selectedMaintenance;
export const selectUpcomingMaintenance = (state: MaintenanceStore) => state.upcomingMaintenance;
export const selectOverdueMaintenance = (state: MaintenanceStore) => state.overdueMaintenance;
export const selectMaintenanceStats = (state: MaintenanceStore) => state.maintenanceStats;

export const selectIsLoading = (state: MaintenanceStore) => state.isLoading;
export const selectError = (state: MaintenanceStore) => state.error;

export const selectFilteredAppliances = (state: MaintenanceStore) => {
  const { appliances, applianceCategoryFilter } = state;
  if (!applianceCategoryFilter) return appliances;
  return appliances.filter((a) => a.category === applianceCategoryFilter);
};

export const selectFilteredMaintenance = (state: MaintenanceStore) => {
  const { maintenanceItems, maintenanceTypeFilter } = state;
  if (!maintenanceTypeFilter) return maintenanceItems;
  return maintenanceItems.filter((m) => m.type === maintenanceTypeFilter);
};

export const selectApplianceById = (id: string) => (state: MaintenanceStore) =>
  state.appliances.find((a) => a.id === id);

export const selectMaintenanceById = (id: string) => (state: MaintenanceStore) =>
  state.maintenanceItems.find((m) => m.id === id);

export const selectAppliancesWithExpiringWarranties = (state: MaintenanceStore) => {
  const now = new Date();
  const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

  return state.appliances.filter((appliance) =>
    appliance.warranties.some((warranty) => {
      const endDate = warranty.endDate.toDate();
      return endDate > now && endDate <= thirtyDaysFromNow;
    })
  );
};
