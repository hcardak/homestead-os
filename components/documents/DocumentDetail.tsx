"use client";

import { useState } from "react";
import { format } from "date-fns";
import { Button, Input, Select, Textarea } from "@/components/ui";
import { DOCUMENT_CATEGORIES } from "@/services/documents";
import type { HouseholdDocument, DocumentCategory } from "@/types/firestore";
import type { UpdateDocumentInput } from "@/services/documents";

// ============================================
// Types
// ============================================

interface DocumentDetailProps {
  document: HouseholdDocument;
  folders: string[];
  allTags: string[];
  onEdit?: (documentId: string, input: UpdateDocumentInput) => Promise<boolean>;
  onDelete?: (documentId: string) => Promise<boolean>;
  onUploadNewVersion?: (documentId: string, file: File) => Promise<void>;
  onClose?: () => void;
  isUpdating?: boolean;
  isDeleting?: boolean;
}

// ============================================
// Helper Functions
// ============================================

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getFileIcon(fileType: string) {
  const iconClass = "h-16 w-16";

  if (fileType.startsWith("image/")) {
    return (
      <svg className={`${iconClass} text-sage-600`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
    );
  }
  if (fileType === "application/pdf") {
    return (
      <svg className={`${iconClass} text-terracotta-600`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
      </svg>
    );
  }
  return (
    <svg className={`${iconClass} text-charcoal-500`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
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

// ============================================
// Component
// ============================================

export function DocumentDetail({
  document,
  folders,
  allTags,
  onEdit,
  onDelete,
  onUploadNewVersion,
  onClose,
  isUpdating,
  isDeleting,
}: DocumentDetailProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [editData, setEditData] = useState({
    title: document.title,
    description: document.description || "",
    category: document.category,
    folder: document.folder || "",
    tags: document.tags.join(", "),
    expirationDate: document.expirationDate
      ? format(document.expirationDate.toDate(), "yyyy-MM-dd")
      : "",
  });

  const handleSave = async () => {
    if (!onEdit) return;

    const success = await onEdit(document.id, {
      title: editData.title,
      description: editData.description || null,
      category: editData.category,
      folder: editData.folder || null,
      tags: editData.tags
        .split(",")
        .map((t) => t.trim())
        .filter((t) => t),
      expirationDate: editData.expirationDate ? new Date(editData.expirationDate) : null,
    });

    if (success) {
      setIsEditing(false);
    }
  };

  const handleDelete = async () => {
    if (!onDelete) return;
    await onDelete(document.id);
  };

  const handleDownload = () => {
    window.open(document.fileUrl, "_blank");
  };

  const isExpired = document.expirationDate && document.expirationDate.toDate() < new Date();
  const isExpiringSoon =
    document.expirationDate &&
    !isExpired &&
    document.expirationDate.toDate() <= new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="border-b border-cream-200 p-4">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-4">
            {getFileIcon(document.fileType)}
            <div>
              {isEditing ? (
                <Input
                  value={editData.title}
                  onChange={(e) => setEditData({ ...editData, title: e.target.value })}
                  className="font-medium"
                />
              ) : (
                <h2 className="font-serif text-xl text-charcoal-900">{document.title}</h2>
              )}
              <p className="mt-1 text-sm text-charcoal-500">{document.fileName}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span
                  className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${getCategoryColor(
                    document.category
                  )}`}
                >
                  {DOCUMENT_CATEGORIES.find((c) => c.value === document.category)?.label}
                </span>
                {isExpired && (
                  <span className="inline-block rounded-full bg-terracotta-100 px-2 py-0.5 text-xs font-medium text-terracotta-800">
                    Expired
                  </span>
                )}
                {isExpiringSoon && (
                  <span className="inline-block rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                    Expiring soon
                  </span>
                )}
                {document.version > 1 && (
                  <span className="inline-block rounded-full bg-charcoal-100 px-2 py-0.5 text-xs font-medium text-charcoal-700">
                    v{document.version}
                  </span>
                )}
              </div>
            </div>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="text-charcoal-400 hover:text-charcoal-600"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {/* Edit Form */}
        {isEditing ? (
          <div className="space-y-4">
            <Textarea
              label="Description"
              value={editData.description}
              onChange={(e) => setEditData({ ...editData, description: e.target.value })}
              rows={3}
            />

            <Select
              label="Category"
              value={editData.category}
              onChange={(e) =>
                setEditData({ ...editData, category: e.target.value as DocumentCategory })
              }
              options={DOCUMENT_CATEGORIES.map((c) => ({ value: c.value, label: c.label }))}
            />

            <Select
              label="Folder"
              value={editData.folder}
              onChange={(e) => setEditData({ ...editData, folder: e.target.value })}
              options={[
                { value: "", label: "No folder" },
                ...folders.map((f) => ({ value: f, label: f })),
              ]}
            />

            <Input
              label="Tags"
              value={editData.tags}
              onChange={(e) => setEditData({ ...editData, tags: e.target.value })}
              placeholder="tag1, tag2, tag3"
              helperText="Separate with commas"
            />

            <Input
              label="Expiration Date"
              type="date"
              value={editData.expirationDate}
              onChange={(e) => setEditData({ ...editData, expirationDate: e.target.value })}
            />
          </div>
        ) : (
          <div className="space-y-6">
            {/* Description */}
            {document.description && (
              <div>
                <h3 className="text-sm font-medium text-charcoal-500">Description</h3>
                <p className="mt-1 text-charcoal-700">{document.description}</p>
              </div>
            )}

            {/* Details Grid */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <h3 className="text-sm font-medium text-charcoal-500">File Size</h3>
                <p className="mt-1 text-charcoal-700">{formatFileSize(document.fileSize)}</p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-charcoal-500">File Type</h3>
                <p className="mt-1 text-charcoal-700">{document.fileType}</p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-charcoal-500">Uploaded</h3>
                <p className="mt-1 text-charcoal-700">
                  {format(document.createdAt.toDate(), "MMM d, yyyy 'at' h:mm a")}
                </p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-charcoal-500">Uploaded By</h3>
                <p className="mt-1 text-charcoal-700">{document.uploadedByName}</p>
              </div>
              {document.folder && (
                <div>
                  <h3 className="text-sm font-medium text-charcoal-500">Folder</h3>
                  <p className="mt-1 text-charcoal-700">{document.folder}</p>
                </div>
              )}
              {document.expirationDate && (
                <div>
                  <h3 className="text-sm font-medium text-charcoal-500">Expiration Date</h3>
                  <p
                    className={`mt-1 ${
                      isExpired
                        ? "text-terracotta-600"
                        : isExpiringSoon
                        ? "text-amber-600"
                        : "text-charcoal-700"
                    }`}
                  >
                    {format(document.expirationDate.toDate(), "MMM d, yyyy")}
                  </p>
                </div>
              )}
            </div>

            {/* Tags */}
            {document.tags.length > 0 && (
              <div>
                <h3 className="text-sm font-medium text-charcoal-500">Tags</h3>
                <div className="mt-2 flex flex-wrap gap-2">
                  {document.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-cream-100 px-2.5 py-1 text-sm text-charcoal-700"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Version Info */}
            {document.version > 1 && (
              <div>
                <h3 className="text-sm font-medium text-charcoal-500">Version</h3>
                <p className="mt-1 text-charcoal-700">
                  Version {document.version}
                  {document.previousVersionId && (
                    <span className="text-charcoal-500"> (updated from previous version)</span>
                  )}
                </p>
              </div>
            )}

            {/* Preview (for images) */}
            {document.fileType.startsWith("image/") && (
              <div>
                <h3 className="text-sm font-medium text-charcoal-500">Preview</h3>
                <div className="mt-2 overflow-hidden rounded-sm border border-cream-200">
                  <img
                    src={document.fileUrl}
                    alt={document.title}
                    className="max-h-64 w-full object-contain"
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Delete Confirmation */}
      {showDeleteConfirm && (
        <div className="border-t border-cream-200 bg-terracotta-50 p-4">
          <p className="text-sm text-terracotta-800">
            Are you sure you want to delete this document? This action cannot be undone.
          </p>
          <div className="mt-3 flex gap-2">
            <Button variant="danger" size="sm" onClick={handleDelete} disabled={isDeleting}>
              {isDeleting ? "Deleting..." : "Delete"}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowDeleteConfirm(false)}
              disabled={isDeleting}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="border-t border-cream-200 p-4">
        {isEditing ? (
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setIsEditing(false);
                setEditData({
                  title: document.title,
                  description: document.description || "",
                  category: document.category,
                  folder: document.folder || "",
                  tags: document.tags.join(", "),
                  expirationDate: document.expirationDate
                    ? format(document.expirationDate.toDate(), "yyyy-MM-dd")
                    : "",
                });
              }}
              disabled={isUpdating}
            >
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={isUpdating}>
              {isUpdating ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            <Button onClick={handleDownload}>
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
                  d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                />
              </svg>
              Download
            </Button>
            {onEdit && (
              <Button variant="outline" onClick={() => setIsEditing(true)}>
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
                    d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                  />
                </svg>
                Edit
              </Button>
            )}
            {onDelete && !showDeleteConfirm && (
              <Button variant="ghost" onClick={() => setShowDeleteConfirm(true)}>
                <svg
                  className="-ml-1 mr-2 h-4 w-4 text-terracotta-600"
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
                Delete
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
