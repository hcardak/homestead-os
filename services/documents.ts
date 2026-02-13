import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp,
  Timestamp,
  Unsubscribe,
} from "firebase/firestore";
import { getFirebaseFirestore } from "@/lib/firebase";
import {
  uploadFileWithProgress,
  deleteFile,
  generateUniqueFileName,
  validateFile,
  FILE_TYPES,
  type UploadProgress,
  type UploadResult,
} from "./storage";
import type { HouseholdDocument, DocumentCategory } from "@/types/firestore";

// ============================================
// Types
// ============================================

export interface CreateDocumentInput {
  householdId: string;
  title: string;
  description?: string;
  category: DocumentCategory;
  tags?: string[];
  folder?: string;
  expirationDate?: Date;
  reminderDate?: Date;
  relatedMaintenanceId?: string;
  relatedTaskId?: string;
}

export interface UpdateDocumentInput {
  title?: string;
  description?: string | null;
  category?: DocumentCategory;
  tags?: string[];
  folder?: string | null;
  expirationDate?: Date | null;
  reminderDate?: Date | null;
  relatedMaintenanceId?: string | null;
  relatedTaskId?: string | null;
}

export interface UploadDocumentInput extends CreateDocumentInput {
  file: File;
}

export interface DocumentUploadProgress {
  documentId: string | null;
  fileName: string;
  progress: number;
  status: "pending" | "uploading" | "processing" | "complete" | "error";
  error?: string;
}

export interface DocumentFilters {
  category?: DocumentCategory;
  folder?: string;
  tags?: string[];
  searchQuery?: string;
  expiringWithinDays?: number;
}

export interface DocumentStats {
  total: number;
  byCategory: Record<DocumentCategory, number>;
  expiringSoon: number;
  totalSize: number;
  folders: string[];
}

// ============================================
// Constants
// ============================================

export const DOCUMENT_CATEGORIES: { value: DocumentCategory; label: string }[] = [
  { value: "insurance", label: "Insurance" },
  { value: "warranty", label: "Warranty" },
  { value: "manual", label: "Manual" },
  { value: "receipt", label: "Receipt" },
  { value: "contract", label: "Contract" },
  { value: "permit", label: "Permit" },
  { value: "tax", label: "Tax" },
  { value: "utility", label: "Utility" },
  { value: "other", label: "Other" },
];

export const ALLOWED_FILE_TYPES = [
  ...FILE_TYPES.DOCUMENTS,
  ...FILE_TYPES.IMAGES,
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/plain",
  "text/csv",
];

export const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25MB

// ============================================
// Helper Functions
// ============================================

function getDocumentsCollection(householdId: string) {
  const db = getFirebaseFirestore();
  return collection(db, "households", householdId, "documents");
}

function getDocumentRef(householdId: string, documentId: string) {
  const db = getFirebaseFirestore();
  return doc(db, "households", householdId, "documents", documentId);
}

function getStoragePath(householdId: string, fileName: string): string {
  return `households/${householdId}/documents/${fileName}`;
}

// ============================================
// Document CRUD
// ============================================

export async function uploadDocument(
  input: UploadDocumentInput,
  uploadedBy: string,
  uploadedByName: string,
  onProgress?: (progress: DocumentUploadProgress) => void
): Promise<string> {
  const { file, ...docInput } = input;

  // Validate file
  const validation = validateFile(file, {
    maxSizeBytes: MAX_FILE_SIZE,
    allowedTypes: ALLOWED_FILE_TYPES,
  });

  if (!validation.valid) {
    throw new Error(validation.error);
  }

  // Generate unique filename
  const uniqueFileName = generateUniqueFileName(file.name);
  const storagePath = getStoragePath(input.householdId, uniqueFileName);

  // Report initial progress
  onProgress?.({
    documentId: null,
    fileName: file.name,
    progress: 0,
    status: "uploading",
  });

  // Upload file to storage
  return new Promise((resolve, reject) => {
    uploadFileWithProgress(
      storagePath,
      file,
      { contentType: file.type },
      (progress: UploadProgress) => {
        onProgress?.({
          documentId: null,
          fileName: file.name,
          progress: progress.progress,
          status: "uploading",
        });
      },
      (error: Error) => {
        onProgress?.({
          documentId: null,
          fileName: file.name,
          progress: 0,
          status: "error",
          error: error.message,
        });
        reject(error);
      },
      async (result: UploadResult) => {
        try {
          onProgress?.({
            documentId: null,
            fileName: file.name,
            progress: 100,
            status: "processing",
          });

          // Create document record in Firestore
          const documentsRef = getDocumentsCollection(input.householdId);
          const documentData = {
            householdId: input.householdId,
            title: docInput.title,
            description: docInput.description || null,
            category: docInput.category,
            fileName: file.name,
            fileUrl: result.url,
            fileType: file.type,
            fileSize: file.size,
            storagePath: result.path,
            uploadedBy,
            uploadedByName,
            tags: docInput.tags || [],
            folder: docInput.folder || null,
            expirationDate: docInput.expirationDate
              ? Timestamp.fromDate(docInput.expirationDate)
              : null,
            reminderDate: docInput.reminderDate
              ? Timestamp.fromDate(docInput.reminderDate)
              : null,
            relatedMaintenanceId: docInput.relatedMaintenanceId || null,
            relatedTaskId: docInput.relatedTaskId || null,
            version: 1,
            previousVersionId: null,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };

          const docRef = await addDoc(documentsRef, documentData);

          onProgress?.({
            documentId: docRef.id,
            fileName: file.name,
            progress: 100,
            status: "complete",
          });

          resolve(docRef.id);
        } catch (error) {
          // Clean up uploaded file if document creation fails
          try {
            await deleteFile(result.path);
          } catch {
            // Ignore cleanup errors
          }

          const message = error instanceof Error ? error.message : "Failed to create document";
          onProgress?.({
            documentId: null,
            fileName: file.name,
            progress: 0,
            status: "error",
            error: message,
          });
          reject(error);
        }
      }
    );
  });
}

export async function uploadMultipleDocuments(
  inputs: UploadDocumentInput[],
  uploadedBy: string,
  uploadedByName: string,
  onProgress?: (progress: DocumentUploadProgress[]) => void
): Promise<string[]> {
  const results: string[] = [];
  const progressMap = new Map<string, DocumentUploadProgress>();

  for (const input of inputs) {
    progressMap.set(input.file.name, {
      documentId: null,
      fileName: input.file.name,
      progress: 0,
      status: "pending",
    });
  }

  const updateProgress = () => {
    onProgress?.(Array.from(progressMap.values()));
  };

  updateProgress();

  for (const input of inputs) {
    try {
      const docId = await uploadDocument(
        input,
        uploadedBy,
        uploadedByName,
        (progress) => {
          progressMap.set(input.file.name, progress);
          updateProgress();
        }
      );
      results.push(docId);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Upload failed";
      progressMap.set(input.file.name, {
        documentId: null,
        fileName: input.file.name,
        progress: 0,
        status: "error",
        error: message,
      });
      updateProgress();
    }
  }

  return results;
}

export async function getDocument(
  householdId: string,
  documentId: string
): Promise<HouseholdDocument | null> {
  const docRef = getDocumentRef(householdId, documentId);
  const snapshot = await getDoc(docRef);

  if (!snapshot.exists()) {
    return null;
  }

  return {
    id: snapshot.id,
    ...snapshot.data(),
  } as HouseholdDocument;
}

export async function getDocuments(
  householdId: string,
  filters?: DocumentFilters
): Promise<HouseholdDocument[]> {
  const documentsRef = getDocumentsCollection(householdId);
  let q = query(documentsRef, orderBy("createdAt", "desc"));

  if (filters?.category) {
    q = query(documentsRef, where("category", "==", filters.category), orderBy("createdAt", "desc"));
  }

  if (filters?.folder) {
    q = query(documentsRef, where("folder", "==", filters.folder), orderBy("createdAt", "desc"));
  }

  const snapshot = await getDocs(q);

  let documents = snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  })) as HouseholdDocument[];

  // Client-side filtering for complex filters
  if (filters?.searchQuery) {
    const searchLower = filters.searchQuery.toLowerCase();
    documents = documents.filter(
      (doc) =>
        doc.title.toLowerCase().includes(searchLower) ||
        doc.fileName.toLowerCase().includes(searchLower) ||
        doc.tags.some((tag) => tag.toLowerCase().includes(searchLower))
    );
  }

  if (filters?.tags && filters.tags.length > 0) {
    documents = documents.filter((doc) =>
      filters.tags!.some((tag) => doc.tags.includes(tag))
    );
  }

  if (filters?.expiringWithinDays) {
    const now = new Date();
    const futureDate = new Date(now.getTime() + filters.expiringWithinDays * 24 * 60 * 60 * 1000);
    documents = documents.filter((doc) => {
      if (!doc.expirationDate) return false;
      const expDate = doc.expirationDate.toDate();
      return expDate >= now && expDate <= futureDate;
    });
  }

  return documents;
}

export async function getDocumentsByCategory(
  householdId: string,
  category: DocumentCategory
): Promise<HouseholdDocument[]> {
  return getDocuments(householdId, { category });
}

export async function getDocumentsByFolder(
  householdId: string,
  folder: string
): Promise<HouseholdDocument[]> {
  return getDocuments(householdId, { folder });
}

export async function getExpiringDocuments(
  householdId: string,
  daysAhead: number = 30
): Promise<HouseholdDocument[]> {
  return getDocuments(householdId, { expiringWithinDays: daysAhead });
}

export async function updateDocument(
  householdId: string,
  documentId: string,
  input: UpdateDocumentInput
): Promise<void> {
  const docRef = getDocumentRef(householdId, documentId);

  const updateData: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (input.title !== undefined) updateData.title = input.title;
  if (input.description !== undefined) updateData.description = input.description;
  if (input.category !== undefined) updateData.category = input.category;
  if (input.tags !== undefined) updateData.tags = input.tags;
  if (input.folder !== undefined) updateData.folder = input.folder;
  if (input.expirationDate !== undefined) {
    updateData.expirationDate = input.expirationDate
      ? Timestamp.fromDate(input.expirationDate)
      : null;
  }
  if (input.reminderDate !== undefined) {
    updateData.reminderDate = input.reminderDate
      ? Timestamp.fromDate(input.reminderDate)
      : null;
  }
  if (input.relatedMaintenanceId !== undefined) {
    updateData.relatedMaintenanceId = input.relatedMaintenanceId;
  }
  if (input.relatedTaskId !== undefined) {
    updateData.relatedTaskId = input.relatedTaskId;
  }

  await updateDoc(docRef, updateData);
}

export async function deleteDocument(
  householdId: string,
  documentId: string
): Promise<void> {
  // Get document to find storage path
  const document = await getDocument(householdId, documentId);
  if (!document) {
    throw new Error("Document not found");
  }

  // Delete from storage
  try {
    await deleteFile(document.storagePath);
  } catch (error) {
    console.error("Failed to delete file from storage:", error);
    // Continue with Firestore deletion even if storage deletion fails
  }

  // Delete from Firestore
  const docRef = getDocumentRef(householdId, documentId);
  await deleteDoc(docRef);
}

export async function deleteMultipleDocuments(
  householdId: string,
  documentIds: string[]
): Promise<void> {
  for (const documentId of documentIds) {
    await deleteDocument(householdId, documentId);
  }
}

// ============================================
// Version Management
// ============================================

export async function uploadNewVersion(
  householdId: string,
  documentId: string,
  file: File,
  uploadedBy: string,
  uploadedByName: string,
  onProgress?: (progress: DocumentUploadProgress) => void
): Promise<string> {
  // Get existing document
  const existingDoc = await getDocument(householdId, documentId);
  if (!existingDoc) {
    throw new Error("Document not found");
  }

  // Upload new document with reference to previous version
  const newDocId = await uploadDocument(
    {
      householdId,
      title: existingDoc.title,
      description: existingDoc.description || undefined,
      category: existingDoc.category,
      tags: existingDoc.tags,
      folder: existingDoc.folder || undefined,
      expirationDate: existingDoc.expirationDate?.toDate(),
      reminderDate: existingDoc.reminderDate?.toDate(),
      relatedMaintenanceId: existingDoc.relatedMaintenanceId || undefined,
      relatedTaskId: existingDoc.relatedTaskId || undefined,
      file,
    },
    uploadedBy,
    uploadedByName,
    onProgress
  );

  // Update new document with version info
  await updateDoc(getDocumentRef(householdId, newDocId), {
    version: existingDoc.version + 1,
    previousVersionId: documentId,
  });

  return newDocId;
}

export async function getDocumentVersionHistory(
  householdId: string,
  documentId: string
): Promise<HouseholdDocument[]> {
  const versions: HouseholdDocument[] = [];
  let currentId: string | null = documentId;

  while (currentId) {
    const doc = await getDocument(householdId, currentId);
    if (!doc) break;
    versions.push(doc);
    currentId = doc.previousVersionId;
  }

  return versions;
}

// ============================================
// Folder Management
// ============================================

export async function getFolders(householdId: string): Promise<string[]> {
  const documents = await getDocuments(householdId);
  const folders = new Set<string>();

  for (const doc of documents) {
    if (doc.folder) {
      folders.add(doc.folder);
    }
  }

  return Array.from(folders).sort();
}

export async function moveToFolder(
  householdId: string,
  documentIds: string[],
  folder: string | null
): Promise<void> {
  for (const documentId of documentIds) {
    await updateDocument(householdId, documentId, { folder });
  }
}

// ============================================
// Tag Management
// ============================================

export async function getAllTags(householdId: string): Promise<string[]> {
  const documents = await getDocuments(householdId);
  const tags = new Set<string>();

  for (const doc of documents) {
    for (const tag of doc.tags) {
      tags.add(tag);
    }
  }

  return Array.from(tags).sort();
}

export async function addTagsToDocuments(
  householdId: string,
  documentIds: string[],
  tags: string[]
): Promise<void> {
  for (const documentId of documentIds) {
    const doc = await getDocument(householdId, documentId);
    if (doc) {
      const newTags = [...new Set([...doc.tags, ...tags])];
      await updateDocument(householdId, documentId, { tags: newTags });
    }
  }
}

export async function removeTagsFromDocuments(
  householdId: string,
  documentIds: string[],
  tags: string[]
): Promise<void> {
  for (const documentId of documentIds) {
    const doc = await getDocument(householdId, documentId);
    if (doc) {
      const newTags = doc.tags.filter((t) => !tags.includes(t));
      await updateDocument(householdId, documentId, { tags: newTags });
    }
  }
}

// ============================================
// Subscriptions
// ============================================

export function subscribeToDocuments(
  householdId: string,
  callback: (documents: HouseholdDocument[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const documentsRef = getDocumentsCollection(householdId);
  const q = query(documentsRef, orderBy("createdAt", "desc"));

  return onSnapshot(
    q,
    (snapshot) => {
      const documents = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as HouseholdDocument[];
      callback(documents);
    },
    onError
  );
}

// ============================================
// Statistics
// ============================================

export function calculateDocumentStats(documents: HouseholdDocument[]): DocumentStats {
  const now = new Date();
  const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

  const byCategory: Record<DocumentCategory, number> = {
    insurance: 0,
    warranty: 0,
    manual: 0,
    receipt: 0,
    contract: 0,
    permit: 0,
    tax: 0,
    utility: 0,
    other: 0,
  };

  const folders = new Set<string>();
  let expiringSoon = 0;
  let totalSize = 0;

  for (const doc of documents) {
    byCategory[doc.category]++;
    totalSize += doc.fileSize;

    if (doc.folder) {
      folders.add(doc.folder);
    }

    if (doc.expirationDate) {
      const expDate = doc.expirationDate.toDate();
      if (expDate >= now && expDate <= thirtyDaysFromNow) {
        expiringSoon++;
      }
    }
  }

  return {
    total: documents.length,
    byCategory,
    expiringSoon,
    totalSize,
    folders: Array.from(folders).sort(),
  };
}

// ============================================
// Permission Helpers
// ============================================

export function canUserEditDocument(
  userRole: string,
  document: HouseholdDocument,
  userId: string
): boolean {
  // Owners and admins can edit any document
  if (userRole === "owner" || userRole === "admin") {
    return true;
  }

  // Members can edit documents they uploaded
  if (userRole === "member" && document.uploadedBy === userId) {
    return true;
  }

  return false;
}

export function canUserDeleteDocument(
  userRole: string,
  document: HouseholdDocument,
  userId: string
): boolean {
  // Same rules as edit
  return canUserEditDocument(userRole, document, userId);
}

export function canUserViewDocument(userRole: string): boolean {
  // All household members can view documents
  return ["owner", "admin", "member", "guest"].includes(userRole);
}
