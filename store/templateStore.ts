import { create } from "zustand";
import type { TaskTemplate } from "@/types/firestore";
import { builtinTaskTemplates } from "@/types/firestore";
import {
  getTemplates,
  createTemplate,
  updateTemplate,
  deleteTemplate,
  recordTemplateUsage,
  initializeBuiltinTemplates,
  hasBuiltinTemplates,
  templateToTaskInput,
  type CreateTemplateInput,
  type UpdateTemplateInput,
} from "@/services/taskTemplates";

// ============================================
// Types
// ============================================

export interface TemplateStoreState {
  templates: TaskTemplate[];
  isLoading: boolean;
  isCreating: boolean;
  isDeleting: boolean;
  error: string | null;
  householdId: string | null;
}

export interface TemplateStoreActions {
  initialize: (householdId: string, userId: string) => Promise<void>;
  cleanup: () => void;
  fetchTemplates: () => Promise<void>;
  createTemplate: (input: Omit<CreateTemplateInput, "householdId">, createdBy: string) => Promise<string | null>;
  updateTemplate: (templateId: string, input: UpdateTemplateInput) => Promise<boolean>;
  deleteTemplate: (templateId: string) => Promise<boolean>;
  applyTemplate: (template: TaskTemplate) => ReturnType<typeof templateToTaskInput>;
  recordUsage: (templateId: string) => Promise<void>;
  setError: (error: string | null) => void;
  clearError: () => void;
}

export type TemplateStore = TemplateStoreState & TemplateStoreActions;

// ============================================
// Store
// ============================================

const initialState: TemplateStoreState = {
  templates: [],
  isLoading: false,
  isCreating: false,
  isDeleting: false,
  error: null,
  householdId: null,
};

export const useTemplateStore = create<TemplateStore>((set, get) => ({
  ...initialState,

  initialize: async (householdId: string, userId: string) => {
    set({ householdId, isLoading: true, error: null });

    try {
      // Check if builtin templates exist, if not initialize them
      const hasBuiltins = await hasBuiltinTemplates(householdId);
      if (!hasBuiltins) {
        await initializeBuiltinTemplates(householdId, userId, builtinTaskTemplates);
      }

      // Fetch all templates
      const templates = await getTemplates(householdId);
      set({ templates, isLoading: false });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to load templates";
      set({ error: message, isLoading: false });
    }
  },

  cleanup: () => {
    set(initialState);
  },

  fetchTemplates: async () => {
    const { householdId } = get();
    if (!householdId) {
      set({ error: "No household selected" });
      return;
    }

    set({ isLoading: true, error: null });

    try {
      const templates = await getTemplates(householdId);
      set({ templates, isLoading: false });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to fetch templates";
      set({ error: message, isLoading: false });
    }
  },

  createTemplate: async (input, createdBy) => {
    const { householdId } = get();
    if (!householdId) {
      set({ error: "No household selected" });
      return null;
    }

    set({ isCreating: true, error: null });

    try {
      const templateId = await createTemplate({ ...input, householdId }, createdBy);

      // Refresh templates
      const templates = await getTemplates(householdId);
      set({ templates, isCreating: false });

      return templateId;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to create template";
      set({ error: message, isCreating: false });
      return null;
    }
  },

  updateTemplate: async (templateId, input) => {
    const { householdId } = get();
    if (!householdId) {
      set({ error: "No household selected" });
      return false;
    }

    try {
      await updateTemplate(householdId, templateId, input);

      // Refresh templates
      const templates = await getTemplates(householdId);
      set({ templates });

      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to update template";
      set({ error: message });
      return false;
    }
  },

  deleteTemplate: async (templateId) => {
    const { householdId } = get();
    if (!householdId) {
      set({ error: "No household selected" });
      return false;
    }

    set({ isDeleting: true, error: null });

    try {
      await deleteTemplate(householdId, templateId);

      // Update local state
      set((state) => ({
        templates: state.templates.filter((t) => t.id !== templateId),
        isDeleting: false,
      }));

      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to delete template";
      set({ error: message, isDeleting: false });
      return false;
    }
  },

  applyTemplate: (template) => {
    return templateToTaskInput(template);
  },

  recordUsage: async (templateId) => {
    const { householdId } = get();
    if (!householdId) return;

    try {
      await recordTemplateUsage(householdId, templateId);

      // Update local usage count
      set((state) => ({
        templates: state.templates.map((t) =>
          t.id === templateId
            ? { ...t, usageCount: t.usageCount + 1 }
            : t
        ),
      }));
    } catch (error) {
      // Silent fail for usage tracking
      console.error("Failed to record template usage:", error);
    }
  },

  setError: (error) => {
    set({ error });
  },

  clearError: () => {
    set({ error: null });
  },
}));

// ============================================
// Selectors
// ============================================

export const selectTemplates = (state: TemplateStore) => state.templates;
export const selectBuiltinTemplates = (state: TemplateStore) =>
  state.templates.filter((t) => t.type === "builtin");
export const selectCustomTemplates = (state: TemplateStore) =>
  state.templates.filter((t) => t.type === "custom");
export const selectIsLoading = (state: TemplateStore) => state.isLoading;
export const selectError = (state: TemplateStore) => state.error;
export const selectTemplateById = (id: string) => (state: TemplateStore) =>
  state.templates.find((t) => t.id === id);
