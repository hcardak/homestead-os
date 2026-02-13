/**
 * @fileoverview Task Management Service
 *
 * Handles all task-related operations for household task management.
 * Provides CRUD operations, real-time subscriptions, and task-specific
 * features like checklists and recurring tasks.
 *
 * @module services/tasks
 *
 * Features:
 * - Create, read, update, delete tasks
 * - Real-time task subscriptions
 * - Recurring task scheduling
 * - Checklist item management
 * - Task completion tracking
 * - Batch operations
 *
 * @example
 * // Create a new task
 * const taskId = await createTask(householdId, {
 *   title: 'Clean kitchen',
 *   priority: 'medium',
 *   category: 'cleaning'
 * }, userId);
 *
 * @example
 * // Subscribe to real-time task updates
 * const unsubscribe = subscribeToTasks(householdId, (tasks) => {
 *   console.log('Tasks updated:', tasks);
 * });
 */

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
  limit,
  startAfter,
  onSnapshot,
  serverTimestamp,
  Timestamp,
  QueryDocumentSnapshot,
  Unsubscribe,
  writeBatch,
} from "firebase/firestore";
import { getFirebaseFirestore } from "@/lib/firebase";
import type {
  Task,
  TaskStatus,
  TaskPriority,
  TaskCategory,
  TaskRecurrence,
  TaskChecklist,
} from "@/types/firestore";

// ============================================
// Types
// ============================================

export interface CreateTaskInput {
  householdId: string;
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  category?: TaskCategory;
  assigneeId?: string;
  assigneeName?: string;
  dueDate?: Date;
  isRecurring?: boolean;
  recurrence?: {
    frequency: TaskRecurrence["frequency"];
    interval: number;
    daysOfWeek: number[] | null;
    dayOfMonth: number | null;
    endDate: Date | null;
  };
  checklist?: Omit<TaskChecklist, "id" | "completedAt" | "completedBy">[];
  estimatedTime?: number;
  tags?: string[];
  notes?: string;
}

export interface UpdateTaskInput {
  title?: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  category?: TaskCategory;
  assigneeId?: string | null;
  assigneeName?: string | null;
  dueDate?: Date | null;
  isRecurring?: boolean;
  recurrence?: {
    frequency: TaskRecurrence["frequency"];
    interval: number;
    daysOfWeek: number[] | null;
    dayOfMonth: number | null;
    endDate: Date | null;
  } | null;
  checklist?: TaskChecklist[];
  estimatedTime?: number | null;
  actualTime?: number | null;
  tags?: string[];
  notes?: string | null;
  completedAt?: Timestamp | null;
  completedBy?: string | null;
}

export interface TaskFilters {
  status?: TaskStatus | TaskStatus[];
  priority?: TaskPriority | TaskPriority[];
  category?: TaskCategory;
  assigneeId?: string;
  isRecurring?: boolean;
  dueBefore?: Date;
  dueAfter?: Date;
  tags?: string[];
}

export interface PaginatedTasks {
  tasks: Task[];
  lastDoc: QueryDocumentSnapshot | null;
  hasMore: boolean;
}

// ============================================
// Helper Functions
// ============================================

function getTasksCollection(householdId: string) {
  const db = getFirebaseFirestore();
  return collection(db, "households", householdId, "tasks");
}

function getTaskRef(householdId: string, taskId: string) {
  const db = getFirebaseFirestore();
  return doc(db, "households", householdId, "tasks", taskId);
}

function taskFromSnapshot(doc: QueryDocumentSnapshot): Task {
  const data = doc.data();
  return {
    id: doc.id,
    ...data,
  } as Task;
}

function generateChecklistId(): string {
  return `check_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

function calculateNextOccurrence(
  recurrence: { frequency: TaskRecurrence["frequency"]; interval: number; daysOfWeek: number[] | null; dayOfMonth: number | null },
  fromDate: Date = new Date()
): Timestamp {
  const { frequency, interval, daysOfWeek, dayOfMonth } = recurrence;
  const next = new Date(fromDate);

  switch (frequency) {
    case "daily":
      next.setDate(next.getDate() + interval);
      break;
    case "weekly":
      if (daysOfWeek && daysOfWeek.length > 0) {
        // Find next occurrence based on days of week
        let daysToAdd = 1;
        while (daysToAdd <= 7 * interval) {
          const checkDate = new Date(fromDate);
          checkDate.setDate(checkDate.getDate() + daysToAdd);
          if (daysOfWeek.includes(checkDate.getDay())) {
            return Timestamp.fromDate(checkDate);
          }
          daysToAdd++;
        }
      }
      next.setDate(next.getDate() + 7 * interval);
      break;
    case "biweekly":
      next.setDate(next.getDate() + 14 * interval);
      break;
    case "monthly":
      next.setMonth(next.getMonth() + interval);
      if (dayOfMonth) {
        next.setDate(Math.min(dayOfMonth, new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate()));
      }
      break;
    case "quarterly":
      next.setMonth(next.getMonth() + 3 * interval);
      break;
    case "yearly":
      next.setFullYear(next.getFullYear() + interval);
      break;
  }

  return Timestamp.fromDate(next);
}

// ============================================
// CRUD Operations
// ============================================

/**
 * Create a new task
 */
export async function createTask(
  input: CreateTaskInput,
  createdBy: string
): Promise<string> {
  const tasksRef = getTasksCollection(input.householdId);

  // Process checklist items
  const checklist: TaskChecklist[] = (input.checklist || []).map((item) => ({
    id: generateChecklistId(),
    text: item.text,
    completed: item.completed || false,
    completedAt: null,
    completedBy: null,
  }));

  // Calculate next occurrence for recurring tasks
  let recurrence: TaskRecurrence | null = null;
  if (input.isRecurring && input.recurrence) {
    recurrence = {
      frequency: input.recurrence.frequency,
      interval: input.recurrence.interval,
      daysOfWeek: input.recurrence.daysOfWeek,
      dayOfMonth: input.recurrence.dayOfMonth,
      endDate: input.recurrence.endDate ? Timestamp.fromDate(input.recurrence.endDate) : null,
      nextOccurrence: calculateNextOccurrence(
        input.recurrence,
        input.dueDate || new Date()
      ),
    };
  }

  const taskData = {
    householdId: input.householdId,
    title: input.title,
    description: input.description || null,
    status: input.status || "pending",
    priority: input.priority || "medium",
    category: input.category || "other",
    assigneeId: input.assigneeId || null,
    assigneeName: input.assigneeName || null,
    createdBy,
    dueDate: input.dueDate ? Timestamp.fromDate(input.dueDate) : null,
    completedAt: null,
    completedBy: null,
    isRecurring: input.isRecurring || false,
    recurrence,
    parentTaskId: null,
    checklist,
    attachments: [],
    notes: input.notes || null,
    estimatedTime: input.estimatedTime || null,
    actualTime: null,
    tags: input.tags || [],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const docRef = await addDoc(tasksRef, taskData);
  return docRef.id;
}

/**
 * Get a single task by ID
 */
export async function getTask(
  householdId: string,
  taskId: string
): Promise<Task | null> {
  const taskRef = getTaskRef(householdId, taskId);
  const snapshot = await getDoc(taskRef);

  if (!snapshot.exists()) {
    return null;
  }

  return {
    id: snapshot.id,
    ...snapshot.data(),
  } as Task;
}

/**
 * Update a task
 */
export async function updateTask(
  householdId: string,
  taskId: string,
  input: UpdateTaskInput
): Promise<void> {
  const taskRef = getTaskRef(householdId, taskId);

  const updateData: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  // Only include fields that are provided
  if (input.title !== undefined) updateData.title = input.title;
  if (input.description !== undefined) updateData.description = input.description;
  if (input.status !== undefined) updateData.status = input.status;
  if (input.priority !== undefined) updateData.priority = input.priority;
  if (input.category !== undefined) updateData.category = input.category;
  if (input.assigneeId !== undefined) updateData.assigneeId = input.assigneeId;
  if (input.assigneeName !== undefined) updateData.assigneeName = input.assigneeName;
  if (input.dueDate !== undefined) {
    updateData.dueDate = input.dueDate ? Timestamp.fromDate(input.dueDate) : null;
  }
  if (input.isRecurring !== undefined) updateData.isRecurring = input.isRecurring;
  if (input.recurrence !== undefined) updateData.recurrence = input.recurrence;
  if (input.checklist !== undefined) updateData.checklist = input.checklist;
  if (input.estimatedTime !== undefined) updateData.estimatedTime = input.estimatedTime;
  if (input.actualTime !== undefined) updateData.actualTime = input.actualTime;
  if (input.tags !== undefined) updateData.tags = input.tags;
  if (input.notes !== undefined) updateData.notes = input.notes;
  if (input.completedAt !== undefined) updateData.completedAt = input.completedAt;
  if (input.completedBy !== undefined) updateData.completedBy = input.completedBy;

  await updateDoc(taskRef, updateData);
}

/**
 * Complete a task
 */
export async function completeTask(
  householdId: string,
  taskId: string,
  completedBy: string
): Promise<string | null> {
  const task = await getTask(householdId, taskId);
  if (!task) throw new Error("Task not found");

  const taskRef = getTaskRef(householdId, taskId);

  await updateDoc(taskRef, {
    status: "completed",
    completedAt: serverTimestamp(),
    completedBy,
    updatedAt: serverTimestamp(),
  });

  // If recurring, create next occurrence
  if (task.isRecurring && task.recurrence) {
    const nextTaskId = await createRecurringTaskInstance(task);
    return nextTaskId;
  }

  return null;
}

/**
 * Create next instance of a recurring task
 */
async function createRecurringTaskInstance(parentTask: Task): Promise<string> {
  if (!parentTask.recurrence) {
    throw new Error("Task is not recurring");
  }

  const nextOccurrence = calculateNextOccurrence(
    parentTask.recurrence,
    parentTask.recurrence.nextOccurrence.toDate()
  );

  // Check if we've passed the end date
  if (
    parentTask.recurrence.endDate &&
    nextOccurrence.toDate() > parentTask.recurrence.endDate.toDate()
  ) {
    throw new Error("Recurring task has ended");
  }

  const tasksRef = getTasksCollection(parentTask.householdId);

  // Reset checklist items
  const checklist = parentTask.checklist.map((item) => ({
    ...item,
    completed: false,
    completedAt: null,
    completedBy: null,
  }));

  const newTaskData = {
    householdId: parentTask.householdId,
    title: parentTask.title,
    description: parentTask.description,
    status: "pending",
    priority: parentTask.priority,
    category: parentTask.category,
    assigneeId: parentTask.assigneeId,
    assigneeName: parentTask.assigneeName,
    createdBy: parentTask.createdBy,
    dueDate: nextOccurrence,
    completedAt: null,
    completedBy: null,
    isRecurring: true,
    recurrence: {
      ...parentTask.recurrence,
      nextOccurrence,
    },
    parentTaskId: parentTask.id,
    checklist,
    attachments: [],
    notes: parentTask.notes,
    estimatedTime: parentTask.estimatedTime,
    actualTime: null,
    tags: parentTask.tags,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const docRef = await addDoc(tasksRef, newTaskData);
  return docRef.id;
}

/**
 * Delete a task
 */
export async function deleteTask(
  householdId: string,
  taskId: string
): Promise<void> {
  const taskRef = getTaskRef(householdId, taskId);
  await deleteDoc(taskRef);
}

/**
 * Delete multiple tasks
 */
export async function deleteTasks(
  householdId: string,
  taskIds: string[]
): Promise<void> {
  const db = getFirebaseFirestore();
  const batch = writeBatch(db);

  for (const taskId of taskIds) {
    const taskRef = getTaskRef(householdId, taskId);
    batch.delete(taskRef);
  }

  await batch.commit();
}

// ============================================
// Query Operations
// ============================================

/**
 * Get tasks with filters and pagination
 */
export async function getTasks(
  householdId: string,
  filters: TaskFilters = {},
  pageSize: number = 20,
  lastDocument?: QueryDocumentSnapshot
): Promise<PaginatedTasks> {
  const tasksRef = getTasksCollection(householdId);
  const constraints = [];

  // Apply filters
  if (filters.status) {
    if (Array.isArray(filters.status)) {
      constraints.push(where("status", "in", filters.status));
    } else {
      constraints.push(where("status", "==", filters.status));
    }
  }

  if (filters.priority) {
    if (Array.isArray(filters.priority)) {
      constraints.push(where("priority", "in", filters.priority));
    } else {
      constraints.push(where("priority", "==", filters.priority));
    }
  }

  if (filters.category) {
    constraints.push(where("category", "==", filters.category));
  }

  if (filters.assigneeId) {
    constraints.push(where("assigneeId", "==", filters.assigneeId));
  }

  if (filters.isRecurring !== undefined) {
    constraints.push(where("isRecurring", "==", filters.isRecurring));
  }

  if (filters.dueBefore) {
    constraints.push(where("dueDate", "<=", Timestamp.fromDate(filters.dueBefore)));
  }

  if (filters.dueAfter) {
    constraints.push(where("dueDate", ">=", Timestamp.fromDate(filters.dueAfter)));
  }

  // Default ordering
  constraints.push(orderBy("dueDate", "asc"));
  constraints.push(orderBy("createdAt", "desc"));

  // Pagination
  if (lastDocument) {
    constraints.push(startAfter(lastDocument));
  }
  constraints.push(limit(pageSize + 1));

  const q = query(tasksRef, ...constraints);
  const snapshot = await getDocs(q);

  const hasMore = snapshot.docs.length > pageSize;
  const docs = hasMore ? snapshot.docs.slice(0, -1) : snapshot.docs;
  const lastDoc = docs.length > 0 ? docs[docs.length - 1] : null;

  return {
    tasks: docs.map(taskFromSnapshot),
    lastDoc,
    hasMore,
  };
}

/**
 * Get today's tasks
 */
export async function getTodaysTasks(householdId: string): Promise<Task[]> {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const tasksRef = getTasksCollection(householdId);
  const q = query(
    tasksRef,
    where("status", "in", ["pending", "in_progress"]),
    where("dueDate", ">=", Timestamp.fromDate(today)),
    where("dueDate", "<", Timestamp.fromDate(tomorrow)),
    orderBy("dueDate", "asc"),
    orderBy("priority", "desc")
  );

  const snapshot = await getDocs(q);
  return snapshot.docs.map(taskFromSnapshot);
}

/**
 * Get overdue tasks
 */
export async function getOverdueTasks(householdId: string): Promise<Task[]> {
  const now = new Date();

  const tasksRef = getTasksCollection(householdId);
  const q = query(
    tasksRef,
    where("status", "in", ["pending", "in_progress"]),
    where("dueDate", "<", Timestamp.fromDate(now)),
    orderBy("dueDate", "asc")
  );

  const snapshot = await getDocs(q);
  return snapshot.docs.map(taskFromSnapshot);
}

/**
 * Get tasks assigned to a user
 */
export async function getUserTasks(
  householdId: string,
  userId: string,
  includeCompleted: boolean = false
): Promise<Task[]> {
  const tasksRef = getTasksCollection(householdId);

  const statusFilter = includeCompleted
    ? ["pending", "in_progress", "completed"]
    : ["pending", "in_progress"];

  const q = query(
    tasksRef,
    where("assigneeId", "==", userId),
    where("status", "in", statusFilter),
    orderBy("dueDate", "asc")
  );

  const snapshot = await getDocs(q);
  return snapshot.docs.map(taskFromSnapshot);
}

// ============================================
// Real-time Subscriptions
// ============================================

/**
 * Subscribe to tasks with filters
 */
export function subscribeToTasks(
  householdId: string,
  callback: (tasks: Task[]) => void,
  filters: TaskFilters = {},
  onError?: (error: Error) => void
): Unsubscribe {
  const tasksRef = getTasksCollection(householdId);
  const constraints = [];

  if (filters.status) {
    if (Array.isArray(filters.status)) {
      constraints.push(where("status", "in", filters.status));
    } else {
      constraints.push(where("status", "==", filters.status));
    }
  }

  if (filters.assigneeId) {
    constraints.push(where("assigneeId", "==", filters.assigneeId));
  }

  constraints.push(orderBy("dueDate", "asc"));

  const q = query(tasksRef, ...constraints);

  return onSnapshot(
    q,
    (snapshot) => {
      const tasks = snapshot.docs.map(taskFromSnapshot);
      callback(tasks);
    },
    onError
  );
}

/**
 * Subscribe to a single task
 */
export function subscribeToTask(
  householdId: string,
  taskId: string,
  callback: (task: Task | null) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const taskRef = getTaskRef(householdId, taskId);

  return onSnapshot(
    taskRef,
    (snapshot) => {
      if (snapshot.exists()) {
        callback({
          id: snapshot.id,
          ...snapshot.data(),
        } as Task);
      } else {
        callback(null);
      }
    },
    onError
  );
}

// ============================================
// Checklist Operations
// ============================================

/**
 * Toggle checklist item
 */
export async function toggleChecklistItem(
  householdId: string,
  taskId: string,
  checklistItemId: string,
  completed: boolean,
  userId: string
): Promise<void> {
  const task = await getTask(householdId, taskId);
  if (!task) throw new Error("Task not found");

  const updatedChecklist = task.checklist.map((item) =>
    item.id === checklistItemId
      ? {
          ...item,
          completed,
          completedAt: completed ? Timestamp.now() : null,
          completedBy: completed ? userId : null,
        }
      : item
  );

  await updateTask(householdId, taskId, { checklist: updatedChecklist });
}

/**
 * Add checklist item
 */
export async function addChecklistItem(
  householdId: string,
  taskId: string,
  text: string
): Promise<void> {
  const task = await getTask(householdId, taskId);
  if (!task) throw new Error("Task not found");

  const newItem: TaskChecklist = {
    id: generateChecklistId(),
    text,
    completed: false,
    completedAt: null,
    completedBy: null,
  };

  await updateTask(householdId, taskId, {
    checklist: [...task.checklist, newItem],
  });
}

/**
 * Remove checklist item
 */
export async function removeChecklistItem(
  householdId: string,
  taskId: string,
  checklistItemId: string
): Promise<void> {
  const task = await getTask(householdId, taskId);
  if (!task) throw new Error("Task not found");

  const updatedChecklist = task.checklist.filter(
    (item) => item.id !== checklistItemId
  );

  await updateTask(householdId, taskId, { checklist: updatedChecklist });
}
