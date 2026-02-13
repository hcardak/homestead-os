"use client";

import { useState } from "react";
import { format } from "date-fns";
import { Button, Input, Select } from "@/components/ui";
import { DOCUMENT_CATEGORIES } from "@/services/documents";
import type { HouseholdDocument, DocumentCategory } from "@/types/firestore";

// ============================================
// Types
// ============================================

interface DocumentListProps {
  documents: HouseholdDocument[];
  selectedDocuments: Set<string>;
  viewMode: "grid" | "list";
  isLoading?: boolean;
  onDocumentSelect?: (document: HouseholdDocument) => void;
  onDocumentToggle?: (documentId: string) => void;
  onSelectAll?: () => void;
  onClearSelection?: () => void;
  onViewModeChange?: (mode: "grid" | "list") => void;
  onSearchChange?: (query: string) => void;
  onCategoryFilter?: (category: DocumentCategory | null) => void;
  searchQuery?: string;
  categoryFilter?: DocumentCategory | null;
  emptyMessage?: string;
}

// ============================================
// Helper Functions
// ============================================

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getFileIcon(fileType: string, className: string = "h-8 w-8") {
  if (fileType.startsWith("image/")) {
    return (
      <svg className={`${className} text-sage-600`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
    );
  }
  if (fileType === "application/pdf") {
    return (
      <svg className={`${className} text-terracotta-600`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
      </svg>
    );
  }
  if (fileType.includes("spreadsheet") || fileType.includes("excel")) {
    return (
      <svg className={`${className} text-sage-700`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
      </svg>
    );
  }
  if (fileType.includes("word") || fileType.includes("document")) {
    return (
      <svg className={`${className} text-primary-600`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
    );
  }
  return (
    <svg className={`${className} text-charcoal-500`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
    </svg>
  );
}

function getCategoryColor(category: DocumentCategory): string {
  const colors: Record<DocumentCategory, string> = {
    insurance: "bg-primary-100 text-primary-800",
    warranty: "bg-sage-100 text-sage-800",
    manual: "bg-charcoal-100 text-charcoal-800",
    receipt: "bg-amber-100 text-amber-800",
    contract: "bg-purple-100 text-purple-800",
    permit: "bg-blue-100 text-blue-800",
    tax: "bg-terracotta-100 text-terracotta-800",
    utility: "bg-teal-100 text-teal-800",
    other: "bg-gray-100 text-gray-800",
  };
  return colors[category];
}

function isExpiringSoon(document: HouseholdDocument): boolean {
  if (!document.expirationDate) return false;
  const now = new Date();
  const expDate = document.expirationDate.toDate();
  const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  return expDate >= now && expDate <= thirtyDaysFromNow;
}

function isExpired(document: HouseholdDocument): boolean {
  if (!document.expirationDate) return false;
  return document.expirationDate.toDate() < new Date();
}

// ============================================
// Component
// ============================================

export function DocumentList({
  documents,
  selectedDocuments,
  viewMode,
  isLoading,
  onDocumentSelect,
  onDocumentToggle,
  onSelectAll,
  onClearSelection,
  onViewModeChange,
  onSearchChange,
  onCategoryFilter,
  searchQuery = "",
  categoryFilter,
  emptyMessage = "No documents found",
}: DocumentListProps) {
  // Loading state
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <svg
          className="h-8 w-8 animate-spin text-primary-600"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          />
        </svg>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-4">
        {/* Search */}
        <div className="flex-1">
          <Input
            placeholder="Search documents..."
            value={searchQuery}
            onChange={(e) => onSearchChange?.(e.target.value)}
            className="max-w-sm"
          />
        </div>

        {/* Category Filter */}
        <Select
          value={categoryFilter || ""}
          onChange={(e) => onCategoryFilter?.(e.target.value as DocumentCategory || null)}
          options={[
            { value: "", label: "All categories" },
            ...DOCUMENT_CATEGORIES.map((c) => ({ value: c.value, label: c.label })),
          ]}
          className="w-40"
        />

        {/* View Toggle */}
        <div className="flex rounded-md border border-cream-300 bg-white">
          <button
            type="button"
            onClick={() => onViewModeChange?.("grid")}
            className={`p-2 ${
              viewMode === "grid"
                ? "bg-cream-100 text-charcoal-900"
                : "text-charcoal-500 hover:text-charcoal-700"
            }`}
            title="Grid view"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => onViewModeChange?.("list")}
            className={`p-2 ${
              viewMode === "list"
                ? "bg-cream-100 text-charcoal-900"
                : "text-charcoal-500 hover:text-charcoal-700"
            }`}
            title="List view"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
            </svg>
          </button>
        </div>
      </div>

      {/* Selection Actions */}
      {selectedDocuments.size > 0 && (
        <div className="flex items-center gap-4 rounded-sm bg-primary-50 px-4 py-2">
          <span className="text-sm font-medium text-primary-700">
            {selectedDocuments.size} selected
          </span>
          <button
            type="button"
            onClick={onClearSelection}
            className="text-sm text-primary-600 hover:text-primary-800"
          >
            Clear selection
          </button>
          <button
            type="button"
            onClick={onSelectAll}
            className="text-sm text-primary-600 hover:text-primary-800"
          >
            Select all
          </button>
        </div>
      )}

      {/* Empty State */}
      {documents.length === 0 && (
        <div className="rounded-sm border border-cream-200 bg-white py-12 text-center">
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
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
          <p className="mt-3 text-charcoal-500">{emptyMessage}</p>
        </div>
      )}

      {/* Grid View */}
      {viewMode === "grid" && documents.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {documents.map((doc) => (
            <div
              key={doc.id}
              className={`group relative cursor-pointer rounded-sm border bg-white p-4 transition-all hover:shadow-md ${
                selectedDocuments.has(doc.id)
                  ? "border-primary-500 ring-2 ring-primary-200"
                  : "border-cream-200"
              }`}
              onClick={() => onDocumentSelect?.(doc)}
            >
              {/* Selection Checkbox */}
              <div className="absolute left-3 top-3">
                <input
                  type="checkbox"
                  checked={selectedDocuments.has(doc.id)}
                  onChange={(e) => {
                    e.stopPropagation();
                    onDocumentToggle?.(doc.id);
                  }}
                  className="h-4 w-4 rounded border-cream-300 text-primary-600 focus:ring-primary-500"
                />
              </div>

              {/* File Icon */}
              <div className="mb-3 flex justify-center pt-4">
                {getFileIcon(doc.fileType, "h-12 w-12")}
              </div>

              {/* Title */}
              <h3 className="truncate text-center font-medium text-charcoal-900" title={doc.title}>
                {doc.title}
              </h3>

              {/* File Name */}
              <p className="mt-1 truncate text-center text-xs text-charcoal-500" title={doc.fileName}>
                {doc.fileName}
              </p>

              {/* Category Badge */}
              <div className="mt-3 flex justify-center">
                <span
                  className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${getCategoryColor(
                    doc.category
                  )}`}
                >
                  {DOCUMENT_CATEGORIES.find((c) => c.value === doc.category)?.label}
                </span>
              </div>

              {/* Expiration Warning */}
              {isExpired(doc) && (
                <div className="mt-2 flex justify-center">
                  <span className="text-xs font-medium text-terracotta-600">Expired</span>
                </div>
              )}
              {!isExpired(doc) && isExpiringSoon(doc) && (
                <div className="mt-2 flex justify-center">
                  <span className="text-xs font-medium text-amber-600">Expiring soon</span>
                </div>
              )}

              {/* Metadata */}
              <div className="mt-3 flex items-center justify-between text-xs text-charcoal-500">
                <span>{formatFileSize(doc.fileSize)}</span>
                <span>{format(doc.createdAt.toDate(), "MMM d, yyyy")}</span>
              </div>

              {/* Tags */}
              {doc.tags.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {doc.tags.slice(0, 3).map((tag) => (
                    <span
                      key={tag}
                      className="rounded bg-cream-100 px-1.5 py-0.5 text-xs text-charcoal-600"
                    >
                      {tag}
                    </span>
                  ))}
                  {doc.tags.length > 3 && (
                    <span className="text-xs text-charcoal-400">+{doc.tags.length - 3}</span>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* List View */}
      {viewMode === "list" && documents.length > 0 && (
        <div className="overflow-hidden rounded-sm border border-cream-200 bg-white">
          <table className="min-w-full divide-y divide-cream-200">
            <thead className="bg-cream-50">
              <tr>
                <th className="w-10 px-4 py-3">
                  <input
                    type="checkbox"
                    checked={selectedDocuments.size === documents.length && documents.length > 0}
                    onChange={(e) => {
                      if (e.target.checked) {
                        onSelectAll?.();
                      } else {
                        onClearSelection?.();
                      }
                    }}
                    className="h-4 w-4 rounded border-cream-300 text-primary-600 focus:ring-primary-500"
                  />
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-charcoal-500">
                  Name
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-charcoal-500">
                  Category
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-charcoal-500">
                  Folder
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-charcoal-500">
                  Size
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-charcoal-500">
                  Date
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-charcoal-500">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-200">
              {documents.map((doc) => (
                <tr
                  key={doc.id}
                  className={`cursor-pointer hover:bg-cream-50 ${
                    selectedDocuments.has(doc.id) ? "bg-primary-50" : ""
                  }`}
                  onClick={() => onDocumentSelect?.(doc)}
                >
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      checked={selectedDocuments.has(doc.id)}
                      onChange={(e) => {
                        e.stopPropagation();
                        onDocumentToggle?.(doc.id);
                      }}
                      className="h-4 w-4 rounded border-cream-300 text-primary-600 focus:ring-primary-500"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {getFileIcon(doc.fileType, "h-6 w-6")}
                      <div className="min-w-0">
                        <p className="truncate font-medium text-charcoal-900">{doc.title}</p>
                        <p className="truncate text-xs text-charcoal-500">{doc.fileName}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${getCategoryColor(
                        doc.category
                      )}`}
                    >
                      {DOCUMENT_CATEGORIES.find((c) => c.value === doc.category)?.label}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-charcoal-600">
                    {doc.folder || "-"}
                  </td>
                  <td className="px-4 py-3 text-sm text-charcoal-600">
                    {formatFileSize(doc.fileSize)}
                  </td>
                  <td className="px-4 py-3 text-sm text-charcoal-600">
                    {format(doc.createdAt.toDate(), "MMM d, yyyy")}
                  </td>
                  <td className="px-4 py-3">
                    {isExpired(doc) ? (
                      <span className="inline-flex items-center rounded-full bg-terracotta-100 px-2 py-0.5 text-xs font-medium text-terracotta-800">
                        Expired
                      </span>
                    ) : isExpiringSoon(doc) ? (
                      <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                        Expiring soon
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-full bg-sage-100 px-2 py-0.5 text-xs font-medium text-sage-800">
                        Active
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
