import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";
import type { HouseholdDocument, DocumentCategory } from "@/types/firestore";
import type { Unsubscribe } from "firebase/firestore";
import {
  uploadDocument,
  uploadMultipleDocuments,
  getDocument,
  updateDocument,
  deleteDocument,
  deleteMultipleDocuments,
  uploadNewVersion,
  getFolders,
  getAllTags,
  moveToFolder,
  addTagsToDocuments,
  removeTagsFromDocuments,
  subscribeToDocuments,
  calculateDocumentStats,
  type UploadDocumentInput,
  type UpdateDocumentInput,
  type DocumentUploadProgress,
  type DocumentStats,
} from "@/services/documents";

// ============================================
// Types
// ============================================

export interface DocumentFilters {
  category: DocumentCategory | null;
  folder: string | null;
  tags: string[];
  searchQuery: string;
}

export interface DocumentStoreState {
  // Documents
  documents: HouseholdDocument[];
  selectedDocument: HouseholdDocument | null;
  selectedDocuments: Set<string>;

  // Organization
  folders: string[];
  allTags: string[];

  // Stats
  stats: DocumentStats;

  // Filters
  filters: DocumentFilters;
  viewMode: "grid" | "list";
  sortBy: "name" | "date" | "size" | "category";
  sortOrder: "asc" | "desc";

  // UI State
  isLoading: boolean;
  isUploading: boolean;
  isUpdating: boolean;
  isDeleting: boolean;
  error: string | null;

  // Upload progress
  uploadProgress: DocumentUploadProgress[];

  // Subscription
  householdId: string | null;
  unsubscribe: Unsubscribe | null;
}

export interface DocumentStoreActions {
  // Initialization
  initialize: (householdId: string) => void;
  cleanup: () => void;

  // Document CRUD
  uploadDocument: (
    input: Omit<UploadDocumentInput, "householdId">,
    uploadedBy: string,
    uploadedByName: string
  ) => Promise<string | null>;
  uploadDocuments: (
    inputs: Omit<UploadDocumentInput, "householdId">[],
    uploadedBy: string,
    uploadedByName: string
  ) => Promise<string[]>;
  updateDocument: (documentId: string, input: UpdateDocumentInput) => Promise<boolean>;
  deleteDocument: (documentId: string) => Promise<boolean>;
  deleteSelectedDocuments: () => Promise<boolean>;
  uploadNewVersion: (
    documentId: string,
    file: File,
    uploadedBy: string,
    uploadedByName: string
  ) => Promise<string | null>;

  // Selection
  selectDocument: (document: HouseholdDocument | null) => void;
  selectDocumentById: (documentId: string) => void;
  toggleDocumentSelection: (documentId: string) => void;
  selectAllDocuments: () => void;
  clearDocumentSelection: () => void;

  // Folder operations
  moveToFolder: (folder: string | null) => Promise<boolean>;
  createFolder: (folderName: string) => void;

  // Tag operations
  addTags: (tags: string[]) => Promise<boolean>;
  removeTags: (tags: string[]) => Promise<boolean>;

  // Filters & View
  setFilters: (filters: Partial<DocumentFilters>) => void;
  clearFilters: () => void;
  setViewMode: (mode: "grid" | "list") => void;
  setSortBy: (field: "name" | "date" | "size" | "category") => void;
  setSortOrder: (order: "asc" | "desc") => void;

  // Error handling
  setError: (error: string | null) => void;
  clearError: () => void;
  clearUploadProgress: () => void;
}

export type DocumentStore = DocumentStoreState & DocumentStoreActions;

// ============================================
// Initial State
// ============================================

const initialFilters: DocumentFilters = {
  category: null,
  folder: null,
  tags: [],
  searchQuery: "",
};

const initialStats: DocumentStats = {
  total: 0,
  byCategory: {
    insurance: 0,
    warranty: 0,
    manual: 0,
    receipt: 0,
    contract: 0,
    permit: 0,
    tax: 0,
    utility: 0,
    other: 0,
  },
  expiringSoon: 0,
  totalSize: 0,
  folders: [],
};

const initialState: DocumentStoreState = {
  documents: [],
  selectedDocument: null,
  selectedDocuments: new Set(),
  folders: [],
  allTags: [],
  stats: initialStats,
  filters: initialFilters,
  viewMode: "grid",
  sortBy: "date",
  sortOrder: "desc",
  isLoading: false,
  isUploading: false,
  isUpdating: false,
  isDeleting: false,
  error: null,
  uploadProgress: [],
  householdId: null,
  unsubscribe: null,
};

// ============================================
// Store
// ============================================

export const useDocumentStore = create<DocumentStore>()(
  subscribeWithSelector((set, get) => ({
    ...initialState,

    // ============================================
    // Initialization
    // ============================================

    initialize: (householdId: string) => {
      const { cleanup } = get();
      cleanup();

      set({ householdId, isLoading: true, error: null });

      // Subscribe to documents
      const unsubscribe = subscribeToDocuments(
        householdId,
        async (documents) => {
          const stats = calculateDocumentStats(documents);

          // Extract folders and tags
          const folders = new Set<string>();
          const allTags = new Set<string>();

          for (const doc of documents) {
            if (doc.folder) folders.add(doc.folder);
            for (const tag of doc.tags) allTags.add(tag);
          }

          set({
            documents,
            stats,
            folders: Array.from(folders).sort(),
            allTags: Array.from(allTags).sort(),
            isLoading: false,
          });
        },
        (error) => {
          set({ error: error.message, isLoading: false });
        }
      );

      set({ unsubscribe });
    },

    cleanup: () => {
      const { unsubscribe } = get();
      if (unsubscribe) unsubscribe();
      set({
        ...initialState,
        selectedDocuments: new Set(),
      });
    },

    // ============================================
    // Document CRUD
    // ============================================

    uploadDocument: async (input, uploadedBy, uploadedByName) => {
      const { householdId } = get();
      if (!householdId) {
        set({ error: "No household selected" });
        return null;
      }

      set({ isUploading: true, error: null, uploadProgress: [] });

      try {
        const documentId = await uploadDocument(
          { ...input, householdId },
          uploadedBy,
          uploadedByName,
          (progress) => {
            set({ uploadProgress: [progress] });
          }
        );
        set({ isUploading: false });
        return documentId;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to upload document";
        set({ error: message, isUploading: false });
        return null;
      }
    },

    uploadDocuments: async (inputs, uploadedBy, uploadedByName) => {
      const { householdId } = get();
      if (!householdId) {
        set({ error: "No household selected" });
        return [];
      }

      set({ isUploading: true, error: null, uploadProgress: [] });

      try {
        const documentIds = await uploadMultipleDocuments(
          inputs.map((input) => ({ ...input, householdId })),
          uploadedBy,
          uploadedByName,
          (progress) => {
            set({ uploadProgress: progress });
          }
        );
        set({ isUploading: false });
        return documentIds;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to upload documents";
        set({ error: message, isUploading: false });
        return [];
      }
    },

    updateDocument: async (documentId, input) => {
      const { householdId } = get();
      if (!householdId) {
        set({ error: "No household selected" });
        return false;
      }

      set({ isUpdating: true, error: null });

      try {
        await updateDocument(householdId, documentId, input);
        set({ isUpdating: false });
        return true;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to update document";
        set({ error: message, isUpdating: false });
        return false;
      }
    },

    deleteDocument: async (documentId) => {
      const { householdId, selectedDocument } = get();
      if (!householdId) {
        set({ error: "No household selected" });
        return false;
      }

      set({ isDeleting: true, error: null });

      try {
        await deleteDocument(householdId, documentId);
        if (selectedDocument?.id === documentId) {
          set({ selectedDocument: null });
        }
        set({ isDeleting: false });
        return true;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to delete document";
        set({ error: message, isDeleting: false });
        return false;
      }
    },

    deleteSelectedDocuments: async () => {
      const { householdId, selectedDocuments, selectedDocument } = get();
      if (!householdId) {
        set({ error: "No household selected" });
        return false;
      }

      if (selectedDocuments.size === 0) {
        return true;
      }

      set({ isDeleting: true, error: null });

      try {
        await deleteMultipleDocuments(householdId, Array.from(selectedDocuments));
        if (selectedDocument && selectedDocuments.has(selectedDocument.id)) {
          set({ selectedDocument: null });
        }
        set({ isDeleting: false, selectedDocuments: new Set() });
        return true;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to delete documents";
        set({ error: message, isDeleting: false });
        return false;
      }
    },

    uploadNewVersion: async (documentId, file, uploadedBy, uploadedByName) => {
      const { householdId } = get();
      if (!householdId) {
        set({ error: "No household selected" });
        return null;
      }

      set({ isUploading: true, error: null, uploadProgress: [] });

      try {
        const newDocId = await uploadNewVersion(
          householdId,
          documentId,
          file,
          uploadedBy,
          uploadedByName,
          (progress) => {
            set({ uploadProgress: [progress] });
          }
        );
        set({ isUploading: false });
        return newDocId;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to upload new version";
        set({ error: message, isUploading: false });
        return null;
      }
    },

    // ============================================
    // Selection
    // ============================================

    selectDocument: (document) => {
      set({ selectedDocument: document });
    },

    selectDocumentById: (documentId) => {
      const { documents } = get();
      const document = documents.find((d) => d.id === documentId) || null;
      set({ selectedDocument: document });
    },

    toggleDocumentSelection: (documentId) => {
      const { selectedDocuments } = get();
      const newSelection = new Set(selectedDocuments);
      if (newSelection.has(documentId)) {
        newSelection.delete(documentId);
      } else {
        newSelection.add(documentId);
      }
      set({ selectedDocuments: newSelection });
    },

    selectAllDocuments: () => {
      const { documents, filters } = get();
      const filteredDocs = applyFilters(documents, filters);
      set({ selectedDocuments: new Set(filteredDocs.map((d) => d.id)) });
    },

    clearDocumentSelection: () => {
      set({ selectedDocuments: new Set() });
    },

    // ============================================
    // Folder Operations
    // ============================================

    moveToFolder: async (folder) => {
      const { householdId, selectedDocuments } = get();
      if (!householdId) {
        set({ error: "No household selected" });
        return false;
      }

      if (selectedDocuments.size === 0) {
        return true;
      }

      set({ isUpdating: true, error: null });

      try {
        await moveToFolder(householdId, Array.from(selectedDocuments), folder);
        set({ isUpdating: false, selectedDocuments: new Set() });
        return true;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to move documents";
        set({ error: message, isUpdating: false });
        return false;
      }
    },

    createFolder: (folderName) => {
      const { folders } = get();
      if (!folders.includes(folderName)) {
        set({ folders: [...folders, folderName].sort() });
      }
    },

    // ============================================
    // Tag Operations
    // ============================================

    addTags: async (tags) => {
      const { householdId, selectedDocuments } = get();
      if (!householdId) {
        set({ error: "No household selected" });
        return false;
      }

      if (selectedDocuments.size === 0) {
        return true;
      }

      set({ isUpdating: true, error: null });

      try {
        await addTagsToDocuments(householdId, Array.from(selectedDocuments), tags);
        set({ isUpdating: false });
        return true;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to add tags";
        set({ error: message, isUpdating: false });
        return false;
      }
    },

    removeTags: async (tags) => {
      const { householdId, selectedDocuments } = get();
      if (!householdId) {
        set({ error: "No household selected" });
        return false;
      }

      if (selectedDocuments.size === 0) {
        return true;
      }

      set({ isUpdating: true, error: null });

      try {
        await removeTagsFromDocuments(householdId, Array.from(selectedDocuments), tags);
        set({ isUpdating: false });
        return true;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to remove tags";
        set({ error: message, isUpdating: false });
        return false;
      }
    },

    // ============================================
    // Filters & View
    // ============================================

    setFilters: (filters) => {
      set((state) => ({
        filters: { ...state.filters, ...filters },
      }));
    },

    clearFilters: () => {
      set({ filters: initialFilters });
    },

    setViewMode: (mode) => {
      set({ viewMode: mode });
    },

    setSortBy: (field) => {
      set({ sortBy: field });
    },

    setSortOrder: (order) => {
      set({ sortOrder: order });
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

    clearUploadProgress: () => {
      set({ uploadProgress: [] });
    },
  }))
);

// ============================================
// Helper Functions
// ============================================

function applyFilters(
  documents: HouseholdDocument[],
  filters: DocumentFilters
): HouseholdDocument[] {
  let filtered = [...documents];

  if (filters.category) {
    filtered = filtered.filter((d) => d.category === filters.category);
  }

  if (filters.folder) {
    filtered = filtered.filter((d) => d.folder === filters.folder);
  }

  if (filters.tags.length > 0) {
    filtered = filtered.filter((d) =>
      filters.tags.some((tag) => d.tags.includes(tag))
    );
  }

  if (filters.searchQuery) {
    const search = filters.searchQuery.toLowerCase();
    filtered = filtered.filter(
      (d) =>
        d.title.toLowerCase().includes(search) ||
        d.fileName.toLowerCase().includes(search) ||
        d.tags.some((t) => t.toLowerCase().includes(search))
    );
  }

  return filtered;
}

function applySorting(
  documents: HouseholdDocument[],
  sortBy: "name" | "date" | "size" | "category",
  sortOrder: "asc" | "desc"
): HouseholdDocument[] {
  const sorted = [...documents];

  sorted.sort((a, b) => {
    let comparison = 0;

    switch (sortBy) {
      case "name":
        comparison = a.title.localeCompare(b.title);
        break;
      case "date":
        comparison = a.createdAt.toMillis() - b.createdAt.toMillis();
        break;
      case "size":
        comparison = a.fileSize - b.fileSize;
        break;
      case "category":
        comparison = a.category.localeCompare(b.category);
        break;
    }

    return sortOrder === "asc" ? comparison : -comparison;
  });

  return sorted;
}

// ============================================
// Selectors
// ============================================

export const selectDocuments = (state: DocumentStore) => state.documents;
export const selectSelectedDocument = (state: DocumentStore) => state.selectedDocument;
export const selectSelectedDocuments = (state: DocumentStore) => state.selectedDocuments;
export const selectFolders = (state: DocumentStore) => state.folders;
export const selectAllTags = (state: DocumentStore) => state.allTags;
export const selectStats = (state: DocumentStore) => state.stats;
export const selectFilters = (state: DocumentStore) => state.filters;
export const selectViewMode = (state: DocumentStore) => state.viewMode;
export const selectIsLoading = (state: DocumentStore) => state.isLoading;
export const selectIsUploading = (state: DocumentStore) => state.isUploading;
export const selectUploadProgress = (state: DocumentStore) => state.uploadProgress;
export const selectError = (state: DocumentStore) => state.error;

export const selectFilteredDocuments = (state: DocumentStore) => {
  const filtered = applyFilters(state.documents, state.filters);
  return applySorting(filtered, state.sortBy, state.sortOrder);
};

export const selectDocumentsByCategory = (category: DocumentCategory) => (state: DocumentStore) =>
  state.documents.filter((d) => d.category === category);

export const selectDocumentsByFolder = (folder: string | null) => (state: DocumentStore) =>
  state.documents.filter((d) => d.folder === folder);

export const selectDocumentById = (id: string) => (state: DocumentStore) =>
  state.documents.find((d) => d.id === id);

export const selectExpiringDocuments = (state: DocumentStore) => {
  const now = new Date();
  const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

  return state.documents.filter((doc) => {
    if (!doc.expirationDate) return false;
    const expDate = doc.expirationDate.toDate();
    return expDate >= now && expDate <= thirtyDaysFromNow;
  });
};

export const selectRecentDocuments = (limit: number = 5) => (state: DocumentStore) =>
  [...state.documents]
    .sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis())
    .slice(0, limit);

export const selectHasSelection = (state: DocumentStore) => state.selectedDocuments.size > 0;
export const selectSelectionCount = (state: DocumentStore) => state.selectedDocuments.size;
