import {
  ref,
  uploadBytes,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject,
  listAll,
  getMetadata,
  updateMetadata,
  UploadTask,
  UploadMetadata,
  FullMetadata,
  ListResult,
  StorageReference,
} from "firebase/storage";
import { getFirebaseStorage } from "@/lib/firebase";

// Types
export interface UploadProgress {
  bytesTransferred: number;
  totalBytes: number;
  progress: number;
  state: "running" | "paused" | "success" | "canceled" | "error";
}

export interface UploadResult {
  url: string;
  path: string;
  metadata: FullMetadata;
}

export interface FileInfo {
  name: string;
  path: string;
  url: string;
  metadata: FullMetadata;
}

// Helper to get storage reference
function getStorageRef(path: string): StorageReference {
  const storage = getFirebaseStorage();
  return ref(storage, path);
}

// Generate unique filename
export function generateUniqueFileName(originalName: string): string {
  const timestamp = Date.now();
  const randomString = Math.random().toString(36).substring(2, 8);
  const extension = originalName.split(".").pop();
  const baseName = originalName.replace(/\.[^/.]+$/, "");
  return `${baseName}_${timestamp}_${randomString}.${extension}`;
}

// Simple upload (for small files)
export async function uploadFile(
  path: string,
  file: File | Blob,
  metadata?: UploadMetadata
): Promise<UploadResult> {
  const storageRef = getStorageRef(path);

  const snapshot = await uploadBytes(storageRef, file, metadata);
  const url = await getDownloadURL(snapshot.ref);

  return {
    url,
    path: snapshot.ref.fullPath,
    metadata: snapshot.metadata,
  };
}

// Resumable upload with progress (for large files)
export function uploadFileWithProgress(
  path: string,
  file: File | Blob,
  metadata?: UploadMetadata,
  onProgress?: (progress: UploadProgress) => void,
  onError?: (error: Error) => void,
  onComplete?: (result: UploadResult) => void
): UploadTask {
  const storageRef = getStorageRef(path);
  const uploadTask = uploadBytesResumable(storageRef, file, metadata);

  uploadTask.on(
    "state_changed",
    (snapshot) => {
      const progress: UploadProgress = {
        bytesTransferred: snapshot.bytesTransferred,
        totalBytes: snapshot.totalBytes,
        progress: (snapshot.bytesTransferred / snapshot.totalBytes) * 100,
        state: snapshot.state as UploadProgress["state"],
      };
      onProgress?.(progress);
    },
    (error) => {
      onError?.(error);
    },
    async () => {
      const url = await getDownloadURL(uploadTask.snapshot.ref);
      onComplete?.({
        url,
        path: uploadTask.snapshot.ref.fullPath,
        metadata: uploadTask.snapshot.metadata,
      });
    }
  );

  return uploadTask;
}

// Upload multiple files
export async function uploadMultipleFiles(
  basePath: string,
  files: File[],
  onFileProgress?: (fileName: string, progress: number) => void
): Promise<UploadResult[]> {
  const results: UploadResult[] = [];

  for (const file of files) {
    const uniqueName = generateUniqueFileName(file.name);
    const path = `${basePath}/${uniqueName}`;

    const result = await new Promise<UploadResult>((resolve, reject) => {
      uploadFileWithProgress(
        path,
        file,
        { contentType: file.type },
        (progress) => onFileProgress?.(file.name, progress.progress),
        reject,
        resolve
      );
    });

    results.push(result);
  }

  return results;
}

// Download URL
export async function getFileUrl(path: string): Promise<string> {
  const storageRef = getStorageRef(path);
  return getDownloadURL(storageRef);
}

// Delete file
export async function deleteFile(path: string): Promise<void> {
  const storageRef = getStorageRef(path);
  await deleteObject(storageRef);
}

// Delete multiple files
export async function deleteMultipleFiles(paths: string[]): Promise<void> {
  await Promise.all(paths.map((path) => deleteFile(path)));
}

// List files in directory
export async function listFiles(path: string): Promise<FileInfo[]> {
  const storageRef = getStorageRef(path);
  const result: ListResult = await listAll(storageRef);

  const files: FileInfo[] = await Promise.all(
    result.items.map(async (itemRef) => {
      const [url, metadata] = await Promise.all([
        getDownloadURL(itemRef),
        getMetadata(itemRef),
      ]);

      return {
        name: itemRef.name,
        path: itemRef.fullPath,
        url,
        metadata,
      };
    })
  );

  return files;
}

// Get file metadata
export async function getFileMetadata(path: string): Promise<FullMetadata> {
  const storageRef = getStorageRef(path);
  return getMetadata(storageRef);
}

// Update file metadata
export async function updateFileMetadata(
  path: string,
  metadata: Partial<UploadMetadata>
): Promise<FullMetadata> {
  const storageRef = getStorageRef(path);
  return updateMetadata(storageRef, metadata);
}

// Validate file before upload
export interface FileValidationOptions {
  maxSizeBytes?: number;
  allowedTypes?: string[];
  allowedExtensions?: string[];
}

export function validateFile(
  file: File,
  options: FileValidationOptions = {}
): { valid: boolean; error?: string } {
  const {
    maxSizeBytes = 10 * 1024 * 1024, // 10MB default
    allowedTypes,
    allowedExtensions,
  } = options;

  // Check file size
  if (file.size > maxSizeBytes) {
    const maxSizeMB = (maxSizeBytes / (1024 * 1024)).toFixed(1);
    return {
      valid: false,
      error: `File size exceeds ${maxSizeMB}MB limit.`,
    };
  }

  // Check MIME type
  if (allowedTypes && !allowedTypes.includes(file.type)) {
    return {
      valid: false,
      error: `File type "${file.type}" is not allowed.`,
    };
  }

  // Check extension
  if (allowedExtensions) {
    const extension = file.name.split(".").pop()?.toLowerCase();
    if (!extension || !allowedExtensions.includes(extension)) {
      return {
        valid: false,
        error: `File extension ".${extension}" is not allowed.`,
      };
    }
  }

  return { valid: true };
}

// Common file type presets
export const FILE_TYPES = {
  IMAGES: ["image/jpeg", "image/png", "image/gif", "image/webp"],
  DOCUMENTS: [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ],
  VIDEOS: ["video/mp4", "video/webm", "video/quicktime"],
  AUDIO: ["audio/mpeg", "audio/wav", "audio/ogg"],
} as const;
