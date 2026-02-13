"use client";

import { useState, useEffect, useMemo } from "react";
import { useAuthContext } from "@/components/providers/AuthProvider";
import {
  useDocumentStore,
  selectDocuments,
  selectSelectedDocument,
  selectSelectedDocuments,
  selectFolders,
  selectAllTags,
  selectDocumentStats,
  selectDocumentFilters,
  selectViewMode,
  selectDocumentsLoading,
  selectIsUploading,
  selectUploadProgress,
  selectDocumentsError,
  selectHasSelection,
  selectSelectionCount,
  type DocumentFilters,
} from "@/store";
import {
  DocumentUpload,
  DocumentList,
  FolderBrowser,
  DocumentDetail,
} from "@/components/documents";
import type { FileUploadData } from "@/components/documents";
import { Button, Alert } from "@/components/ui";
import type { DocumentCategory, HouseholdDocument } from "@/types/firestore";
import type { UpdateDocumentInput } from "@/services/documents";

// ============================================
// Helper Functions
// ============================================

function applyFilters(
  documents: HouseholdDocument[],
  filters: DocumentFilters
): HouseholdDocument[] {
  let filtered = documents;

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
// Types
// ============================================

type ViewMode = "browse" | "upload";

// ============================================
// Component
// ============================================

export default function DocumentsPage() {
  const { user } = useAuthContext();
  const [pageView, setPageView] = useState<ViewMode>("browse");
  const [showMobileSidebar, setShowMobileSidebar] = useState(false);
  const [showMobileDetail, setShowMobileDetail] = useState(false);

  // Document Store state - use stable selectors only
  const rawDocuments = useDocumentStore(selectDocuments);
  const selectedDocument = useDocumentStore(selectSelectedDocument);
  const selectedDocuments = useDocumentStore(selectSelectedDocuments);
  const folders = useDocumentStore(selectFolders);
  const allTags = useDocumentStore(selectAllTags);
  const stats = useDocumentStore(selectDocumentStats);
  const filters = useDocumentStore(selectDocumentFilters);
  const viewMode = useDocumentStore(selectViewMode);
  const isLoading = useDocumentStore(selectDocumentsLoading);
  const isUploading = useDocumentStore(selectIsUploading);
  const uploadProgress = useDocumentStore(selectUploadProgress);
  const error = useDocumentStore(selectDocumentsError);
  const hasSelection = useDocumentStore(selectHasSelection);
  const selectionCount = useDocumentStore(selectSelectionCount);
  const sortBy = useDocumentStore((state) => state.sortBy);
  const sortOrder = useDocumentStore((state) => state.sortOrder);

  // Compute filtered documents with useMemo to avoid infinite loop
  const documents = useMemo(() => {
    const filtered = applyFilters(rawDocuments, filters);
    return applySorting(filtered, sortBy, sortOrder);
  }, [rawDocuments, filters, sortBy, sortOrder]);

  // Document Store actions and UI state
  const {
    initialize,
    cleanup,
    uploadDocument,
    uploadDocuments,
    updateDocument,
    deleteDocument,
    deleteSelectedDocuments,
    selectDocument,
    toggleDocumentSelection,
    selectAllDocuments,
    clearDocumentSelection,
    moveToFolder,
    createFolder,
    addTags,
    setFilters,
    clearFilters,
    setViewMode,
    clearError,
  } = useDocumentStore();

  const isUpdating = useDocumentStore((state) => state.isUpdating);
  const isDeleting = useDocumentStore((state) => state.isDeleting);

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
  const handleUpload = async (files: FileUploadData[]) => {
    if (!user?.uid) return;

    if (files.length === 1) {
      const file = files[0];
      await uploadDocument(
        {
          file: file.file,
          title: file.title,
          description: file.description || undefined,
          category: file.category,
          folder: file.folder || undefined,
          tags: file.tags,
          expirationDate: file.expirationDate || undefined,
        },
        user.uid,
        user.displayName || "Unknown"
      );
    } else {
      await uploadDocuments(
        files.map((file) => ({
          file: file.file,
          title: file.title,
          description: file.description || undefined,
          category: file.category,
          folder: file.folder || undefined,
          tags: file.tags,
          expirationDate: file.expirationDate || undefined,
        })),
        user.uid,
        user.displayName || "Unknown"
      );
    }

    setPageView("browse");
  };

  const handleDocumentSelect = (doc: typeof selectedDocument) => {
    if (doc) {
      selectDocument(doc);
      setShowMobileDetail(true);
    }
  };

  const handleDocumentEdit = async (
    documentId: string,
    input: UpdateDocumentInput
  ): Promise<boolean> => {
    return updateDocument(documentId, input);
  };

  const handleDocumentDelete = async (documentId: string): Promise<boolean> => {
    const success = await deleteDocument(documentId);
    if (success) {
      setShowMobileDetail(false);
    }
    return success;
  };

  const handleCloseDetail = () => {
    selectDocument(null);
    setShowMobileDetail(false);
  };

  const handleFolderSelect = (folder: string | null) => {
    setFilters({ folder, category: null });
  };

  const handleCategorySelect = (category: DocumentCategory | null) => {
    setFilters({ category, folder: null });
  };

  const handleTagSelect = (tag: string) => {
    setFilters({ tags: [...filters.tags, tag] });
  };

  const handleTagDeselect = (tag: string) => {
    setFilters({ tags: filters.tags.filter((t) => t !== tag) });
  };

  const handleBulkMoveToFolder = async (folder: string | null) => {
    await moveToFolder(folder);
  };

  const handleBulkDelete = async () => {
    if (confirm(`Delete ${selectionCount} selected documents?`)) {
      await deleteSelectedDocuments();
    }
  };

  return (
    <div className="flex h-[calc(100vh-64px)] bg-cream-50">
      {/* Sidebar - Folder Browser */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 transform border-r border-cream-200 bg-white pt-16 transition-transform lg:static lg:z-0 lg:translate-x-0 lg:pt-0 ${
          showMobileSidebar ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-full flex-col">
          <div className="flex-1 overflow-y-auto p-4">
            <FolderBrowser
              folders={folders}
              allTags={allTags}
              stats={stats}
              selectedFolder={filters.folder}
              selectedCategory={filters.category}
              selectedTags={filters.tags}
              onFolderSelect={handleFolderSelect}
              onCategorySelect={handleCategorySelect}
              onTagSelect={handleTagSelect}
              onTagDeselect={handleTagDeselect}
              onCreateFolder={createFolder}
            />
          </div>
        </div>
      </aside>

      {/* Mobile sidebar backdrop */}
      {showMobileSidebar && (
        <div
          className="fixed inset-0 z-30 bg-charcoal-900/50 lg:hidden"
          onClick={() => setShowMobileSidebar(false)}
        />
      )}

      {/* Main Content */}
      <main className="flex flex-1 flex-col overflow-hidden">
        {/* Page Header */}
        <div className="border-b border-cream-200 bg-white px-4 py-4 sm:px-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              {/* Mobile menu button */}
              <button
                type="button"
                onClick={() => setShowMobileSidebar(true)}
                className="text-charcoal-500 lg:hidden"
              >
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>

              <div>
                <h1 className="font-serif text-2xl text-charcoal-900">Document Vault</h1>
                <p className="mt-1 text-sm text-charcoal-500">
                  {stats.total} documents, {stats.expiringSoon} expiring soon
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {pageView === "upload" ? (
                <Button variant="outline" onClick={() => setPageView("browse")}>
                  Cancel
                </Button>
              ) : (
                <Button onClick={() => setPageView("upload")}>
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
                      d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
                    />
                  </svg>
                  Upload
                </Button>
              )}
            </div>
          </div>

          {/* Bulk Actions Bar */}
          {hasSelection && pageView === "browse" && (
            <div className="mt-4 flex items-center gap-4 rounded-sm bg-primary-50 px-4 py-2">
              <span className="text-sm font-medium text-primary-700">
                {selectionCount} selected
              </span>
              <div className="flex gap-2">
                <select
                  onChange={(e) => {
                    if (e.target.value) {
                      handleBulkMoveToFolder(e.target.value === "__none__" ? null : e.target.value);
                    }
                    e.target.value = "";
                  }}
                  className="rounded-sm border border-cream-300 bg-white px-2 py-1 text-sm"
                  defaultValue=""
                >
                  <option value="" disabled>
                    Move to folder...
                  </option>
                  <option value="__none__">Remove from folder</option>
                  {folders.map((folder) => (
                    <option key={folder} value={folder}>
                      {folder}
                    </option>
                  ))}
                </select>
                <Button variant="ghost" size="sm" onClick={handleBulkDelete}>
                  <svg
                    className="h-4 w-4 text-terracotta-600"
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
                </Button>
                <button
                  type="button"
                  onClick={clearDocumentSelection}
                  className="text-sm text-primary-600 hover:text-primary-800"
                >
                  Clear
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Error Alert */}
        {error && (
          <div className="px-4 pt-4 sm:px-6">
            <Alert variant="error" onClose={clearError}>{error}</Alert>
          </div>
        )}

        {/* Content Area */}
        <div className="flex flex-1 overflow-hidden">
          {/* Document List / Upload */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6">
            {pageView === "upload" ? (
              <div className="mx-auto max-w-3xl rounded-sm border border-cream-200 bg-white p-6 shadow-editorial">
                <h2 className="mb-6 font-serif text-xl text-charcoal-900">Upload Documents</h2>
                <DocumentUpload
                  onUpload={handleUpload}
                  folders={folders}
                  isUploading={isUploading}
                  uploadProgress={uploadProgress}
                  onCancel={() => setPageView("browse")}
                />
              </div>
            ) : (
              <DocumentList
                documents={documents}
                selectedDocuments={selectedDocuments}
                viewMode={viewMode}
                isLoading={isLoading}
                onDocumentSelect={handleDocumentSelect}
                onDocumentToggle={toggleDocumentSelection}
                onSelectAll={selectAllDocuments}
                onClearSelection={clearDocumentSelection}
                onViewModeChange={setViewMode}
                onSearchChange={(query) => setFilters({ searchQuery: query })}
                onCategoryFilter={(category) => setFilters({ category })}
                searchQuery={filters.searchQuery}
                categoryFilter={filters.category}
                emptyMessage={
                  filters.category || filters.folder || filters.searchQuery
                    ? "No documents match your filters"
                    : "No documents yet. Upload your first document to get started!"
                }
              />
            )}
          </div>

          {/* Document Detail Sidebar (Desktop) */}
          {selectedDocument && pageView === "browse" && (
            <aside className="hidden w-96 border-l border-cream-200 bg-white lg:block">
              <DocumentDetail
                document={selectedDocument}
                folders={folders}
                allTags={allTags}
                onEdit={handleDocumentEdit}
                onDelete={handleDocumentDelete}
                onClose={handleCloseDetail}
                isUpdating={isUpdating}
                isDeleting={isDeleting}
              />
            </aside>
          )}
        </div>
      </main>

      {/* Mobile Detail Modal */}
      {showMobileDetail && selectedDocument && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-charcoal-900/50"
            onClick={handleCloseDetail}
          />
          <div className="absolute bottom-0 left-0 right-0 max-h-[85vh] overflow-y-auto rounded-t-lg bg-white">
            <DocumentDetail
              document={selectedDocument}
              folders={folders}
              allTags={allTags}
              onEdit={handleDocumentEdit}
              onDelete={handleDocumentDelete}
              onClose={handleCloseDetail}
              isUpdating={isUpdating}
              isDeleting={isDeleting}
            />
          </div>
        </div>
      )}
    </div>
  );
}
