"use client";

import { useState } from "react";
import { Button, Input } from "@/components/ui";
import { DOCUMENT_CATEGORIES } from "@/services/documents";
import type { DocumentCategory } from "@/types/firestore";
import type { DocumentStats } from "@/services/documents";

// ============================================
// Types
// ============================================

interface FolderBrowserProps {
  folders: string[];
  allTags: string[];
  stats: DocumentStats;
  selectedFolder: string | null;
  selectedCategory: DocumentCategory | null;
  selectedTags: string[];
  onFolderSelect: (folder: string | null) => void;
  onCategorySelect: (category: DocumentCategory | null) => void;
  onTagSelect: (tag: string) => void;
  onTagDeselect: (tag: string) => void;
  onCreateFolder?: (name: string) => void;
}

// ============================================
// Component
// ============================================

export function FolderBrowser({
  folders,
  allTags,
  stats,
  selectedFolder,
  selectedCategory,
  selectedTags,
  onFolderSelect,
  onCategorySelect,
  onTagSelect,
  onTagDeselect,
  onCreateFolder,
}: FolderBrowserProps) {
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [expandedSections, setExpandedSections] = useState({
    folders: true,
    categories: true,
    tags: false,
  });

  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  const handleCreateFolder = () => {
    if (newFolderName.trim() && onCreateFolder) {
      onCreateFolder(newFolderName.trim());
      setNewFolderName("");
      setIsCreatingFolder(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* All Documents */}
      <div>
        <button
          type="button"
          onClick={() => {
            onFolderSelect(null);
            onCategorySelect(null);
          }}
          className={`flex w-full items-center gap-3 rounded-sm px-3 py-2 text-left transition-colors ${
            selectedFolder === null && selectedCategory === null
              ? "bg-primary-100 text-primary-900"
              : "hover:bg-cream-100 text-charcoal-700"
          }`}
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
          </svg>
          <span className="flex-1 font-medium">All Documents</span>
          <span className="text-sm text-charcoal-500">{stats.total}</span>
        </button>
      </div>

      {/* Folders Section */}
      <div>
        <button
          type="button"
          onClick={() => toggleSection("folders")}
          className="flex w-full items-center justify-between px-3 py-2 text-xs font-semibold uppercase tracking-wider text-charcoal-500"
        >
          <span>Folders</span>
          <svg
            className={`h-4 w-4 transition-transform ${expandedSections.folders ? "rotate-180" : ""}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {expandedSections.folders && (
          <div className="mt-1 space-y-1">
            {/* Unfiled Documents */}
            <button
              type="button"
              onClick={() => onFolderSelect("")}
              className={`flex w-full items-center gap-3 rounded-sm px-3 py-2 text-left text-sm transition-colors ${
                selectedFolder === ""
                  ? "bg-primary-100 text-primary-900"
                  : "hover:bg-cream-100 text-charcoal-600"
              }`}
            >
              <svg className="h-4 w-4 text-charcoal-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
              </svg>
              <span className="flex-1">Unfiled</span>
            </button>

            {/* Folder List */}
            {folders.map((folder) => (
              <button
                key={folder}
                type="button"
                onClick={() => onFolderSelect(folder)}
                className={`flex w-full items-center gap-3 rounded-sm px-3 py-2 text-left text-sm transition-colors ${
                  selectedFolder === folder
                    ? "bg-primary-100 text-primary-900"
                    : "hover:bg-cream-100 text-charcoal-600"
                }`}
              >
                <svg className="h-4 w-4 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                </svg>
                <span className="flex-1 truncate">{folder}</span>
              </button>
            ))}

            {/* Create Folder */}
            {isCreatingFolder ? (
              <div className="px-3 py-2">
                <div className="flex items-center gap-2">
                  <Input
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    placeholder="Folder name"
                    className="flex-1 text-sm"
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleCreateFolder();
                      if (e.key === "Escape") {
                        setIsCreatingFolder(false);
                        setNewFolderName("");
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleCreateFolder}
                    className="text-primary-600 hover:text-primary-800"
                    disabled={!newFolderName.trim()}
                  >
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsCreatingFolder(false);
                      setNewFolderName("");
                    }}
                    className="text-charcoal-400 hover:text-charcoal-600"
                  >
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setIsCreatingFolder(true)}
                className="flex w-full items-center gap-3 rounded-sm px-3 py-2 text-left text-sm text-charcoal-500 hover:bg-cream-100 hover:text-charcoal-700"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                <span>New folder</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Categories Section */}
      <div>
        <button
          type="button"
          onClick={() => toggleSection("categories")}
          className="flex w-full items-center justify-between px-3 py-2 text-xs font-semibold uppercase tracking-wider text-charcoal-500"
        >
          <span>Categories</span>
          <svg
            className={`h-4 w-4 transition-transform ${expandedSections.categories ? "rotate-180" : ""}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {expandedSections.categories && (
          <div className="mt-1 space-y-1">
            {DOCUMENT_CATEGORIES.map((category) => {
              const count = stats.byCategory[category.value] || 0;
              return (
                <button
                  key={category.value}
                  type="button"
                  onClick={() => onCategorySelect(category.value)}
                  className={`flex w-full items-center gap-3 rounded-sm px-3 py-2 text-left text-sm transition-colors ${
                    selectedCategory === category.value
                      ? "bg-primary-100 text-primary-900"
                      : "hover:bg-cream-100 text-charcoal-600"
                  }`}
                >
                  <CategoryIcon category={category.value} />
                  <span className="flex-1">{category.label}</span>
                  <span className="text-xs text-charcoal-400">{count}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Tags Section */}
      {allTags.length > 0 && (
        <div>
          <button
            type="button"
            onClick={() => toggleSection("tags")}
            className="flex w-full items-center justify-between px-3 py-2 text-xs font-semibold uppercase tracking-wider text-charcoal-500"
          >
            <span>Tags</span>
            <svg
              className={`h-4 w-4 transition-transform ${expandedSections.tags ? "rotate-180" : ""}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {expandedSections.tags && (
            <div className="mt-2 flex flex-wrap gap-2 px-3">
              {allTags.map((tag) => {
                const isSelected = selectedTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => {
                      if (isSelected) {
                        onTagDeselect(tag);
                      } else {
                        onTagSelect(tag);
                      }
                    }}
                    className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                      isSelected
                        ? "bg-primary-600 text-white"
                        : "bg-cream-100 text-charcoal-600 hover:bg-cream-200"
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Quick Stats */}
      <div className="border-t border-cream-200 pt-4">
        <p className="px-3 text-xs font-semibold uppercase tracking-wider text-charcoal-500">
          Quick Stats
        </p>
        <div className="mt-2 space-y-2 px-3">
          <div className="flex items-center justify-between text-sm">
            <span className="text-charcoal-600">Total Documents</span>
            <span className="font-medium text-charcoal-900">{stats.total}</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-charcoal-600">Expiring Soon</span>
            <span className={`font-medium ${stats.expiringSoon > 0 ? "text-amber-600" : "text-charcoal-900"}`}>
              {stats.expiringSoon}
            </span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-charcoal-600">Total Size</span>
            <span className="font-medium text-charcoal-900">
              {formatStorageSize(stats.totalSize)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================
// Helper Components
// ============================================

function CategoryIcon({ category }: { category: DocumentCategory }) {
  const iconClass = "h-4 w-4";

  switch (category) {
    case "insurance":
      return (
        <svg className={`${iconClass} text-primary-500`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
        </svg>
      );
    case "warranty":
      return (
        <svg className={`${iconClass} text-sage-500`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
        </svg>
      );
    case "manual":
      return (
        <svg className={`${iconClass} text-charcoal-500`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
        </svg>
      );
    case "receipt":
      return (
        <svg className={`${iconClass} text-amber-500`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2zM10 8.5a.5.5 0 11-1 0 .5.5 0 011 0zm5 5a.5.5 0 11-1 0 .5.5 0 011 0z" />
        </svg>
      );
    case "contract":
      return (
        <svg className={`${iconClass} text-purple-500`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      );
    case "permit":
      return (
        <svg className={`${iconClass} text-blue-500`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2" />
        </svg>
      );
    case "tax":
      return (
        <svg className={`${iconClass} text-terracotta-500`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
        </svg>
      );
    case "utility":
      return (
        <svg className={`${iconClass} text-teal-500`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
      );
    default:
      return (
        <svg className={`${iconClass} text-gray-500`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
        </svg>
      );
  }
}

function formatStorageSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}
