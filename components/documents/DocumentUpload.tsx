"use client";

import { useState, useRef, useCallback } from "react";
import { Button, Input, Select, Textarea } from "@/components/ui";
import { DOCUMENT_CATEGORIES, ALLOWED_FILE_TYPES, MAX_FILE_SIZE } from "@/services/documents";
import type { DocumentCategory } from "@/types/firestore";
import type { DocumentUploadProgress } from "@/services/documents";

// ============================================
// Types
// ============================================

interface DocumentUploadProps {
  onUpload: (files: FileUploadData[]) => Promise<void>;
  folders: string[];
  isUploading: boolean;
  uploadProgress: DocumentUploadProgress[];
  onCancel?: () => void;
}

export interface FileUploadData {
  file: File;
  title: string;
  description: string;
  category: DocumentCategory;
  folder: string | null;
  tags: string[];
  expirationDate: Date | null;
}

// ============================================
// Component
// ============================================

export function DocumentUpload({
  onUpload,
  folders,
  isUploading,
  uploadProgress,
  onCancel,
}: DocumentUploadProps) {
  const [dragActive, setDragActive] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [fileData, setFileData] = useState<Map<string, Omit<FileUploadData, "file">>>(new Map());
  const [errors, setErrors] = useState<Map<string, string>>(new Map());
  const [newFolder, setNewFolder] = useState("");
  const [showNewFolder, setShowNewFolder] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Handle drag events
  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  // Validate file
  const validateFile = (file: File): string | null => {
    if (file.size > MAX_FILE_SIZE) {
      return `File exceeds ${MAX_FILE_SIZE / (1024 * 1024)}MB limit`;
    }
    if (!ALLOWED_FILE_TYPES.includes(file.type)) {
      return "File type not supported";
    }
    return null;
  };

  // Handle file selection
  const handleFiles = useCallback((files: FileList | File[]) => {
    const fileArray = Array.from(files);
    const newErrors = new Map<string, string>();
    const validFiles: File[] = [];

    for (const file of fileArray) {
      const error = validateFile(file);
      if (error) {
        newErrors.set(file.name, error);
      } else {
        validFiles.push(file);
      }
    }

    setErrors((prev) => new Map([...prev, ...newErrors]));

    // Add valid files with default metadata
    setSelectedFiles((prev) => [...prev, ...validFiles]);
    setFileData((prev) => {
      const newData = new Map(prev);
      for (const file of validFiles) {
        if (!newData.has(file.name)) {
          newData.set(file.name, {
            title: file.name.replace(/\.[^/.]+$/, ""),
            description: "",
            category: "other",
            folder: null,
            tags: [],
            expirationDate: null,
          });
        }
      }
      return newData;
    });
  }, []);

  // Handle drop
  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setDragActive(false);

      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        handleFiles(e.dataTransfer.files);
      }
    },
    [handleFiles]
  );

  // Handle file input change
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFiles(e.target.files);
    }
  };

  // Remove file
  const removeFile = (fileName: string) => {
    setSelectedFiles((prev) => prev.filter((f) => f.name !== fileName));
    setFileData((prev) => {
      const newData = new Map(prev);
      newData.delete(fileName);
      return newData;
    });
    setErrors((prev) => {
      const newErrors = new Map(prev);
      newErrors.delete(fileName);
      return newErrors;
    });
  };

  // Update file metadata
  const updateFileData = (fileName: string, updates: Partial<Omit<FileUploadData, "file">>) => {
    setFileData((prev) => {
      const newData = new Map(prev);
      const existing = newData.get(fileName);
      if (existing) {
        newData.set(fileName, { ...existing, ...updates });
      }
      return newData;
    });
  };

  // Handle upload
  const handleUpload = async () => {
    const uploadData: FileUploadData[] = selectedFiles.map((file) => {
      const data = fileData.get(file.name)!;
      return {
        file,
        ...data,
        folder: data.folder === "__new__" ? newFolder : data.folder,
      };
    });

    await onUpload(uploadData);
  };

  // Format file size
  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  // Get file icon based on type
  const getFileIcon = (type: string) => {
    if (type.startsWith("image/")) {
      return (
        <svg className="h-8 w-8 text-sage-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      );
    }
    if (type === "application/pdf") {
      return (
        <svg className="h-8 w-8 text-terracotta-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
        </svg>
      );
    }
    return (
      <svg className="h-8 w-8 text-charcoal-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
    );
  };

  // Get progress for a file
  const getFileProgress = (fileName: string): DocumentUploadProgress | undefined => {
    return uploadProgress.find((p) => p.fileName === fileName);
  };

  return (
    <div className="space-y-6">
      {/* Drop Zone */}
      <div
        className={`relative rounded-sm border-2 border-dashed p-8 text-center transition-colors ${
          dragActive
            ? "border-primary-500 bg-primary-50"
            : "border-cream-300 bg-cream-50 hover:border-cream-400"
        }`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          onChange={handleChange}
          accept={ALLOWED_FILE_TYPES.join(",")}
          className="hidden"
        />

        <svg
          className="mx-auto h-12 w-12 text-charcoal-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
          />
        </svg>

        <p className="mt-4 text-charcoal-600">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="font-medium text-primary-600 hover:text-primary-700"
          >
            Click to upload
          </button>{" "}
          or drag and drop
        </p>
        <p className="mt-1 text-sm text-charcoal-500">
          PDF, Word, Excel, images up to {MAX_FILE_SIZE / (1024 * 1024)}MB
        </p>
      </div>

      {/* Error Messages */}
      {errors.size > 0 && (
        <div className="rounded-sm border border-terracotta-200 bg-terracotta-50 p-4">
          <p className="font-medium text-terracotta-800">Some files could not be added:</p>
          <ul className="mt-2 list-disc pl-5 text-sm text-terracotta-700">
            {Array.from(errors.entries()).map(([name, error]) => (
              <li key={name}>
                {name}: {error}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Selected Files */}
      {selectedFiles.length > 0 && (
        <div className="space-y-4">
          <h3 className="font-medium text-charcoal-900">
            {selectedFiles.length} file{selectedFiles.length !== 1 ? "s" : ""} selected
          </h3>

          {selectedFiles.map((file) => {
            const data = fileData.get(file.name);
            const progress = getFileProgress(file.name);

            return (
              <div
                key={file.name}
                className="rounded-sm border border-cream-200 bg-white p-4 shadow-sm"
              >
                {/* File Header */}
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0">{getFileIcon(file.type)}</div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="truncate font-medium text-charcoal-900">{file.name}</p>
                        <p className="text-sm text-charcoal-500">{formatFileSize(file.size)}</p>
                      </div>
                      {!isUploading && (
                        <button
                          type="button"
                          onClick={() => removeFile(file.name)}
                          className="text-charcoal-400 hover:text-charcoal-600"
                        >
                          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      )}
                    </div>

                    {/* Upload Progress */}
                    {progress && (
                      <div className="mt-2">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-charcoal-600">
                            {progress.status === "uploading" && "Uploading..."}
                            {progress.status === "processing" && "Processing..."}
                            {progress.status === "complete" && "Complete"}
                            {progress.status === "error" && `Error: ${progress.error}`}
                          </span>
                          <span className="text-charcoal-500">{Math.round(progress.progress)}%</span>
                        </div>
                        <div className="mt-1 h-2 overflow-hidden rounded-full bg-cream-200">
                          <div
                            className={`h-full transition-all ${
                              progress.status === "error"
                                ? "bg-terracotta-500"
                                : progress.status === "complete"
                                ? "bg-sage-500"
                                : "bg-primary-500"
                            }`}
                            style={{ width: `${progress.progress}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* File Metadata Form */}
                {!isUploading && data && (
                  <div className="mt-4 grid gap-4 border-t border-cream-100 pt-4 sm:grid-cols-2">
                    <Input
                      label="Title"
                      value={data.title}
                      onChange={(e) => updateFileData(file.name, { title: e.target.value })}
                    />

                    <Select
                      label="Category"
                      value={data.category}
                      onChange={(e) =>
                        updateFileData(file.name, { category: e.target.value as DocumentCategory })
                      }
                      options={DOCUMENT_CATEGORIES.map((c) => ({
                        value: c.value,
                        label: c.label,
                      }))}
                    />

                    <Select
                      label="Folder"
                      value={data.folder || ""}
                      onChange={(e) => {
                        const value = e.target.value;
                        if (value === "__new__") {
                          setShowNewFolder(true);
                        }
                        updateFileData(file.name, { folder: value || null });
                      }}
                      options={[
                        { value: "", label: "No folder" },
                        ...folders.map((f) => ({ value: f, label: f })),
                        { value: "__new__", label: "+ New folder..." },
                      ]}
                    />

                    <Input
                      label="Tags"
                      value={data.tags.join(", ")}
                      onChange={(e) =>
                        updateFileData(file.name, {
                          tags: e.target.value
                            .split(",")
                            .map((t) => t.trim())
                            .filter((t) => t),
                        })
                      }
                      placeholder="tag1, tag2, tag3"
                      helperText="Separate with commas"
                    />

                    {(data.category === "insurance" ||
                      data.category === "warranty" ||
                      data.category === "contract" ||
                      data.category === "permit") && (
                      <Input
                        label="Expiration Date"
                        type="date"
                        value={data.expirationDate?.toISOString().split("T")[0] || ""}
                        onChange={(e) =>
                          updateFileData(file.name, {
                            expirationDate: e.target.value ? new Date(e.target.value) : null,
                          })
                        }
                      />
                    )}

                    <div className="sm:col-span-2">
                      <Textarea
                        label="Description"
                        value={data.description}
                        onChange={(e) => updateFileData(file.name, { description: e.target.value })}
                        rows={2}
                        placeholder="Optional description..."
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* New Folder Modal */}
      {showNewFolder && (
        <div className="rounded-sm border border-cream-200 bg-cream-50 p-4">
          <label className="block text-sm font-medium text-charcoal-700">New Folder Name</label>
          <div className="mt-1 flex gap-2">
            <Input
              value={newFolder}
              onChange={(e) => setNewFolder(e.target.value)}
              placeholder="Enter folder name"
              className="flex-1"
            />
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setShowNewFolder(false);
                setNewFolder("");
              }}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setShowNewFolder(false);
              }}
              disabled={!newFolder.trim()}
            >
              Create
            </Button>
          </div>
        </div>
      )}

      {/* Actions */}
      {selectedFiles.length > 0 && (
        <div className="flex justify-end gap-3 border-t border-cream-200 pt-4">
          {onCancel && (
            <Button variant="outline" onClick={onCancel} disabled={isUploading}>
              Cancel
            </Button>
          )}
          <Button onClick={handleUpload} disabled={isUploading || selectedFiles.length === 0}>
            {isUploading ? (
              <>
                <svg
                  className="-ml-1 mr-2 h-4 w-4 animate-spin"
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
                Uploading...
              </>
            ) : (
              <>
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
                Upload {selectedFiles.length} file{selectedFiles.length !== 1 ? "s" : ""}
              </>
            )}
          </Button>
        </div>
      )}
    </div>
  );
}
