/**
 * @fileoverview Generic Firestore Service
 *
 * Provides a type-safe abstraction layer over Firebase Firestore operations.
 * Used as the foundation for all domain-specific services (tasks, documents, etc.).
 *
 * @module services/firestore
 *
 * Features:
 * - Generic CRUD operations with TypeScript generics
 * - Flexible query building (where, orderBy, limit, pagination)
 * - Real-time subscription support
 * - Batch operations for atomic writes
 * - Automatic timestamp handling
 *
 * @example
 * // Fetch a single document
 * const task = await getDocument<Task>('households/abc/tasks', 'task123');
 *
 * @example
 * // Query with filters
 * const tasks = await getDocuments<Task>('households/abc/tasks', [
 *   { field: 'status', operator: '==', value: 'pending' },
 *   { field: 'priority', operator: '==', value: 'high' }
 * ]);
 *
 * @example
 * // Subscribe to real-time updates
 * const unsubscribe = subscribeToQuery<Task>(
 *   'households/abc/tasks',
 *   (tasks) => console.log(tasks),
 *   [{ field: 'status', operator: '==', value: 'pending' }]
 * );
 */

import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  startAfter,
  DocumentData,
  QueryConstraint,
  DocumentReference,
  CollectionReference,
  QueryDocumentSnapshot,
  WithFieldValue,
  UpdateData,
  WhereFilterOp,
  OrderByDirection,
  onSnapshot,
  Unsubscribe,
  serverTimestamp,
  increment,
  arrayUnion,
  arrayRemove,
  Timestamp,
} from "firebase/firestore";
import { getFirebaseFirestore } from "@/lib/firebase";

// Types
export interface FirestoreDocument {
  id: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface QueryOptions {
  where?: Array<{
    field: string;
    operator: WhereFilterOp;
    value: unknown;
  }>;
  orderBy?: Array<{
    field: string;
    direction?: OrderByDirection;
  }>;
  limit?: number;
  startAfter?: QueryDocumentSnapshot;
}

export interface PaginatedResult<T> {
  data: T[];
  lastDoc: QueryDocumentSnapshot | null;
  hasMore: boolean;
}

// Helper to convert Firestore doc to typed object
function docToObject<T extends FirestoreDocument>(
  doc: QueryDocumentSnapshot
): T {
  return {
    id: doc.id,
    ...doc.data(),
  } as T;
}

// Collection reference helper
export function getCollectionRef(
  collectionPath: string
): CollectionReference<DocumentData> {
  const db = getFirebaseFirestore();
  return collection(db, collectionPath);
}

// Document reference helper
export function getDocRef(
  collectionPath: string,
  docId: string
): DocumentReference<DocumentData> {
  const db = getFirebaseFirestore();
  return doc(db, collectionPath, docId);
}

// CRUD Operations

// Create document with auto-generated ID
export async function createDocument<T extends DocumentData>(
  collectionPath: string,
  data: WithFieldValue<T>
): Promise<string> {
  const colRef = getCollectionRef(collectionPath);
  const docRef = await addDoc(colRef, {
    ...data,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return docRef.id;
}

// Create or set document with specific ID
export async function setDocument<T extends DocumentData>(
  collectionPath: string,
  docId: string,
  data: WithFieldValue<T>,
  merge: boolean = false
): Promise<void> {
  const docRef = getDocRef(collectionPath, docId);
  await setDoc(
    docRef,
    {
      ...data,
      updatedAt: serverTimestamp(),
      ...(merge ? {} : { createdAt: serverTimestamp() }),
    },
    { merge }
  );
}

// Read single document
export async function getDocument<T extends FirestoreDocument>(
  collectionPath: string,
  docId: string
): Promise<T | null> {
  const docRef = getDocRef(collectionPath, docId);
  const snapshot = await getDoc(docRef);

  if (!snapshot.exists()) {
    return null;
  }

  return {
    id: snapshot.id,
    ...snapshot.data(),
  } as T;
}

// Read multiple documents with query
export async function queryDocuments<T extends FirestoreDocument>(
  collectionPath: string,
  options: QueryOptions = {}
): Promise<T[]> {
  const colRef = getCollectionRef(collectionPath);
  const constraints: QueryConstraint[] = [];

  // Add where clauses
  if (options.where) {
    for (const w of options.where) {
      constraints.push(where(w.field, w.operator, w.value));
    }
  }

  // Add orderBy clauses
  if (options.orderBy) {
    for (const o of options.orderBy) {
      constraints.push(orderBy(o.field, o.direction || "asc"));
    }
  }

  // Add pagination
  if (options.startAfter) {
    constraints.push(startAfter(options.startAfter));
  }

  if (options.limit) {
    constraints.push(limit(options.limit));
  }

  const q = query(colRef, ...constraints);
  const snapshot = await getDocs(q);

  return snapshot.docs.map((doc) => docToObject<T>(doc));
}

// Paginated query
export async function queryDocumentsPaginated<T extends FirestoreDocument>(
  collectionPath: string,
  options: QueryOptions = {},
  pageSize: number = 10
): Promise<PaginatedResult<T>> {
  const colRef = getCollectionRef(collectionPath);
  const constraints: QueryConstraint[] = [];

  if (options.where) {
    for (const w of options.where) {
      constraints.push(where(w.field, w.operator, w.value));
    }
  }

  if (options.orderBy) {
    for (const o of options.orderBy) {
      constraints.push(orderBy(o.field, o.direction || "asc"));
    }
  }

  if (options.startAfter) {
    constraints.push(startAfter(options.startAfter));
  }

  // Request one extra to check if there are more
  constraints.push(limit(pageSize + 1));

  const q = query(colRef, ...constraints);
  const snapshot = await getDocs(q);

  const hasMore = snapshot.docs.length > pageSize;
  const docs = hasMore ? snapshot.docs.slice(0, -1) : snapshot.docs;
  const lastDoc = docs.length > 0 ? docs[docs.length - 1] : null;

  return {
    data: docs.map((doc) => docToObject<T>(doc)),
    lastDoc,
    hasMore,
  };
}

// Update document
export async function updateDocument<T extends DocumentData>(
  collectionPath: string,
  docId: string,
  data: UpdateData<T>
): Promise<void> {
  const docRef = getDocRef(collectionPath, docId);
  await updateDoc(docRef, {
    ...data,
    updatedAt: serverTimestamp(),
  });
}

// Delete document
export async function deleteDocument(
  collectionPath: string,
  docId: string
): Promise<void> {
  const docRef = getDocRef(collectionPath, docId);
  await deleteDoc(docRef);
}

// Real-time listeners

// Subscribe to single document
export function subscribeToDocument<T extends FirestoreDocument>(
  collectionPath: string,
  docId: string,
  callback: (data: T | null) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const docRef = getDocRef(collectionPath, docId);

  return onSnapshot(
    docRef,
    (snapshot) => {
      if (snapshot.exists()) {
        callback({
          id: snapshot.id,
          ...snapshot.data(),
        } as T);
      } else {
        callback(null);
      }
    },
    onError
  );
}

// Subscribe to collection/query
export function subscribeToCollection<T extends FirestoreDocument>(
  collectionPath: string,
  callback: (data: T[]) => void,
  options: QueryOptions = {},
  onError?: (error: Error) => void
): Unsubscribe {
  const colRef = getCollectionRef(collectionPath);
  const constraints: QueryConstraint[] = [];

  if (options.where) {
    for (const w of options.where) {
      constraints.push(where(w.field, w.operator, w.value));
    }
  }

  if (options.orderBy) {
    for (const o of options.orderBy) {
      constraints.push(orderBy(o.field, o.direction || "asc"));
    }
  }

  if (options.limit) {
    constraints.push(limit(options.limit));
  }

  const q = query(colRef, ...constraints);

  return onSnapshot(
    q,
    (snapshot) => {
      const data = snapshot.docs.map((doc) => docToObject<T>(doc));
      callback(data);
    },
    onError
  );
}

// Field value helpers
export { serverTimestamp, increment, arrayUnion, arrayRemove, Timestamp };
