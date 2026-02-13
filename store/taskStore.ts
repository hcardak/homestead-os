/**
 * @fileoverview Task State Store (Zustand)
 *
 * Centralized state management for task-related data and operations.
 * Uses Zustand with subscribeWithSelector middleware for optimized renders.
 *
 * @module store/taskStore
 *
 * State:
 * - tasks: Task[] - All household tasks
 * - selectedTask: Task | null - Currently selected task for detail view
 * - filters: TaskStoreFilters - Active filter state
 * - Loading states for async operations
 *
 * Features:
 * - Real-time Firestore subscription
 * - Optimistic updates for better UX
 * - Filter and sort capabilities
 * - Checklist item management
 * - Selector functions for derived state
 *
 * @example
 * // Use in a component
 * const tasks = useTaskStore(selectTasks);
 * const { createTask, updateTask } = useTaskStore();
 *
 * @example
 * // Initialize with real-time updates
 * useEffect(() => {
 *   initialize(householdId);
 *   return () => cleanup();
 * }, [householdId]);
 */

import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";
import type { Task, TaskStatus, TaskPriority, TaskCategory } from "@/types/firestore";
import type { Unsubscribe } from "firebase/firestore";
import {
  createTask,
  updateTask,
  deleteTask,
  deleteTasks,
  completeTask,
  getTasks,
  getTodaysTasks,
  getOverdueTasks,
  getUserTasks,
  subscribeToTasks,
  toggleChecklistItem,
  addChecklistItem,
  removeChecklistItem,
  type CreateTaskInput,
  type UpdateTaskInput,
  type TaskFilters,
} from "@/services/tasks";

// ============================================
// Types
// ============================================

export interface TaskStoreFilters {
  status: TaskStatus[] | null;
  priority: TaskPriority[] | null;
  category: TaskCategory | null;
  assigneeId: string | null;
  isRecurring: boolean | null;
  searchQuery: string;
}

export type TaskSortField = "dueDate" | "priority" | "createdAt" | "title";
export type TaskSortOrder = "asc" | "desc";

export interface TaskStoreState {
  // Data
  tasks: Task[];
  selectedTask: Task | null;
  todaysTasks: Task[];
  overdueTasks: Task[];

  // UI State
  isLoading: boolean;
  isCreating: boolean;
  isUpdating: boolean;
  isDeleting: boolean;
  error: string | null;

  // Filters & Sorting
  filters: TaskStoreFilters;
  sortField: TaskSortField;
  sortOrder: TaskSortOrder;

  // Pagination
  hasMore: boolean;
  isLoadingMore: boolean;

  // Subscription
  householdId: string | null;
  unsubscribe: Unsubscribe | null;
}

export interface TaskStoreActions {
  // Initialization
  initialize: (householdId: string) => void;
  cleanup: () => void;

  // CRUD Operations
  createTask: (input: Omit<CreateTaskInput, "householdId">, createdBy: string) => Promise<string | null>;
  updateTask: (taskId: string, input: UpdateTaskInput) => Promise<boolean>;
  deleteTask: (taskId: string) => Promise<boolean>;
  deleteTasks: (taskIds: string[]) => Promise<boolean>;
  completeTask: (taskId: string, completedBy: string) => Promise<string | null>;

  // Selection
  selectTask: (task: Task | null) => void;
  selectTaskById: (taskId: string) => void;

  // Filters & Sorting
  setFilters: (filters: Partial<TaskStoreFilters>) => void;
  clearFilters: () => void;
  setSort: (field: TaskSortField, order?: TaskSortOrder) => void;

  // Data Fetching
  fetchTasks: () => Promise<void>;
  fetchMoreTasks: () => Promise<void>;
  fetchTodaysTasks: () => Promise<void>;
  fetchOverdueTasks: () => Promise<void>;
  fetchUserTasks: (userId: string, includeCompleted?: boolean) => Promise<Task[]>;
  refreshTasks: () => Promise<void>;

  // Checklist Operations
  toggleChecklistItem: (taskId: string, itemId: string, completed: boolean, userId: string) => Promise<boolean>;
  addChecklistItem: (taskId: string, text: string) => Promise<boolean>;
  removeChecklistItem: (taskId: string, itemId: string) => Promise<boolean>;

  // Error Handling
  setError: (error: string | null) => void;
  clearError: () => void;
}

export type TaskStore = TaskStoreState & TaskStoreActions;

// ============================================
// Default Values
// ============================================

const defaultFilters: TaskStoreFilters = {
  status: null,
  priority: null,
  category: null,
  assigneeId: null,
  isRecurring: null,
  searchQuery: "",
};

const initialState: TaskStoreState = {
  tasks: [],
  selectedTask: null,
  todaysTasks: [],
  overdueTasks: [],
  isLoading: false,
  isCreating: false,
  isUpdating: false,
  isDeleting: false,
  error: null,
  filters: defaultFilters,
  sortField: "dueDate",
  sortOrder: "asc",
  hasMore: false,
  isLoadingMore: false,
  householdId: null,
  unsubscribe: null,
};

// ============================================
// Helper Functions
// ============================================

function buildServiceFilters(storeFilters: TaskStoreFilters): TaskFilters {
  const serviceFilters: TaskFilters = {};

  if (storeFilters.status && storeFilters.status.length > 0) {
    serviceFilters.status = storeFilters.status;
  }

  if (storeFilters.priority && storeFilters.priority.length > 0) {
    serviceFilters.priority = storeFilters.priority;
  }

  if (storeFilters.category) {
    serviceFilters.category = storeFilters.category;
  }

  if (storeFilters.assigneeId) {
    serviceFilters.assigneeId = storeFilters.assigneeId;
  }

  if (storeFilters.isRecurring !== null) {
    serviceFilters.isRecurring = storeFilters.isRecurring;
  }

  return serviceFilters;
}

function sortTasks(tasks: Task[], field: TaskSortField, order: TaskSortOrder): Task[] {
  return [...tasks].sort((a, b) => {
    let comparison = 0;

    switch (field) {
      case "dueDate": {
        const aDate = a.dueDate?.toDate().getTime() ?? Infinity;
        const bDate = b.dueDate?.toDate().getTime() ?? Infinity;
        comparison = aDate - bDate;
        break;
      }
      case "priority": {
        const priorityOrder = { urgent: 0, high: 1, medium: 2, low: 3 };
        comparison = priorityOrder[a.priority] - priorityOrder[b.priority];
        break;
      }
      case "createdAt": {
        const aDate = a.createdAt?.toDate().getTime() ?? 0;
        const bDate = b.createdAt?.toDate().getTime() ?? 0;
        comparison = aDate - bDate;
        break;
      }
      case "title":
        comparison = a.title.localeCompare(b.title);
        break;
    }

    return order === "asc" ? comparison : -comparison;
  });
}

function filterBySearchQuery(tasks: Task[], query: string): Task[] {
  if (!query.trim()) return tasks;

  const lowerQuery = query.toLowerCase();
  return tasks.filter(
    (task) =>
      task.title.toLowerCase().includes(lowerQuery) ||
      task.description?.toLowerCase().includes(lowerQuery) ||
      task.tags.some((tag) => tag.toLowerCase().includes(lowerQuery))
  );
}

// ============================================
// Store
// ============================================

export const useTaskStore = create<TaskStore>()(
  subscribeWithSelector((set, get) => ({
    ...initialState,

    // ============================================
    // Initialization
    // ============================================

    initialize: (householdId: string) => {
      const { cleanup } = get();

      // Cleanup previous subscription
      cleanup();

      set({ householdId, isLoading: true, error: null });

      // Subscribe to real-time updates
      const serviceFilters = buildServiceFilters(get().filters);
      const unsubscribe = subscribeToTasks(
        householdId,
        (tasks) => {
          const { filters, sortField, sortOrder } = get();
          let processedTasks = filterBySearchQuery(tasks, filters.searchQuery);
          processedTasks = sortTasks(processedTasks, sortField, sortOrder);

          set({
            tasks: processedTasks,
            isLoading: false,
          });
        },
        serviceFilters,
        (error) => {
          set({ error: error.message, isLoading: false });
        }
      );

      set({ unsubscribe });
    },

    cleanup: () => {
      const { unsubscribe } = get();
      if (unsubscribe) {
        unsubscribe();
      }
      set({ ...initialState });
    },

    // ============================================
    // CRUD Operations
    // ============================================

    createTask: async (input, createdBy) => {
      const { householdId } = get();
      if (!householdId) {
        set({ error: "No household selected" });
        return null;
      }

      set({ isCreating: true, error: null });

      try {
        const taskId = await createTask(
          { ...input, householdId },
          createdBy
        );
        set({ isCreating: false });
        return taskId;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to create task";
        set({ error: message, isCreating: false });
        return null;
      }
    },

    updateTask: async (taskId, input) => {
      const { householdId } = get();
      if (!householdId) {
        set({ error: "No household selected" });
        return false;
      }

      set({ isUpdating: true, error: null });

      try {
        await updateTask(householdId, taskId, input);
        set({ isUpdating: false });
        return true;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to update task";
        set({ error: message, isUpdating: false });
        return false;
      }
    },

    deleteTask: async (taskId) => {
      const { householdId, selectedTask } = get();
      if (!householdId) {
        set({ error: "No household selected" });
        return false;
      }

      set({ isDeleting: true, error: null });

      try {
        await deleteTask(householdId, taskId);

        // Clear selection if deleted task was selected
        if (selectedTask?.id === taskId) {
          set({ selectedTask: null });
        }

        set({ isDeleting: false });
        return true;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to delete task";
        set({ error: message, isDeleting: false });
        return false;
      }
    },

    deleteTasks: async (taskIds) => {
      const { householdId, selectedTask } = get();
      if (!householdId) {
        set({ error: "No household selected" });
        return false;
      }

      set({ isDeleting: true, error: null });

      try {
        await deleteTasks(householdId, taskIds);

        // Clear selection if deleted task was selected
        if (selectedTask && taskIds.includes(selectedTask.id)) {
          set({ selectedTask: null });
        }

        set({ isDeleting: false });
        return true;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to delete tasks";
        set({ error: message, isDeleting: false });
        return false;
      }
    },

    completeTask: async (taskId, completedBy) => {
      const { householdId } = get();
      if (!householdId) {
        set({ error: "No household selected" });
        return null;
      }

      set({ isUpdating: true, error: null });

      try {
        const nextTaskId = await completeTask(householdId, taskId, completedBy);
        set({ isUpdating: false });
        return nextTaskId;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to complete task";
        set({ error: message, isUpdating: false });
        return null;
      }
    },

    // ============================================
    // Selection
    // ============================================

    selectTask: (task) => {
      set({ selectedTask: task });
    },

    selectTaskById: (taskId) => {
      const { tasks } = get();
      const task = tasks.find((t) => t.id === taskId) || null;
      set({ selectedTask: task });
    },

    // ============================================
    // Filters & Sorting
    // ============================================

    setFilters: (newFilters) => {
      const { filters, householdId, sortField, sortOrder } = get();
      const updatedFilters = { ...filters, ...newFilters };

      set({ filters: updatedFilters });

      // Re-initialize subscription with new filters if householdId exists
      if (householdId) {
        const { unsubscribe } = get();
        if (unsubscribe) {
          unsubscribe();
        }

        set({ isLoading: true });

        const serviceFilters = buildServiceFilters(updatedFilters);
        const newUnsubscribe = subscribeToTasks(
          householdId,
          (tasks) => {
            let processedTasks = filterBySearchQuery(tasks, updatedFilters.searchQuery);
            processedTasks = sortTasks(processedTasks, sortField, sortOrder);

            set({
              tasks: processedTasks,
              isLoading: false,
            });
          },
          serviceFilters,
          (error) => {
            set({ error: error.message, isLoading: false });
          }
        );

        set({ unsubscribe: newUnsubscribe });
      }
    },

    clearFilters: () => {
      const { setFilters } = get();
      setFilters(defaultFilters);
    },

    setSort: (field, order) => {
      const { sortOrder, tasks } = get();
      const newOrder = order ?? (field === get().sortField ? (sortOrder === "asc" ? "desc" : "asc") : "asc");

      const sortedTasks = sortTasks(tasks, field, newOrder);

      set({
        sortField: field,
        sortOrder: newOrder,
        tasks: sortedTasks,
      });
    },

    // ============================================
    // Data Fetching
    // ============================================

    fetchTasks: async () => {
      const { householdId, filters } = get();
      if (!householdId) {
        set({ error: "No household selected" });
        return;
      }

      set({ isLoading: true, error: null });

      try {
        const serviceFilters = buildServiceFilters(filters);
        const result = await getTasks(householdId, serviceFilters);

        let processedTasks = filterBySearchQuery(result.tasks, filters.searchQuery);
        processedTasks = sortTasks(processedTasks, get().sortField, get().sortOrder);

        set({
          tasks: processedTasks,
          hasMore: result.hasMore,
          isLoading: false,
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to fetch tasks";
        set({ error: message, isLoading: false });
      }
    },

    fetchMoreTasks: async () => {
      const { householdId, filters, tasks, hasMore, isLoadingMore } = get();
      if (!householdId || !hasMore || isLoadingMore) return;

      set({ isLoadingMore: true, error: null });

      try {
        const serviceFilters = buildServiceFilters(filters);
        const result = await getTasks(householdId, serviceFilters, 20);

        let processedTasks = filterBySearchQuery(
          [...tasks, ...result.tasks],
          filters.searchQuery
        );
        processedTasks = sortTasks(processedTasks, get().sortField, get().sortOrder);

        set({
          tasks: processedTasks,
          hasMore: result.hasMore,
          isLoadingMore: false,
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to fetch more tasks";
        set({ error: message, isLoadingMore: false });
      }
    },

    fetchTodaysTasks: async () => {
      const { householdId } = get();
      if (!householdId) {
        set({ error: "No household selected" });
        return;
      }

      try {
        const tasks = await getTodaysTasks(householdId);
        set({ todaysTasks: tasks });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to fetch today's tasks";
        set({ error: message });
      }
    },

    fetchOverdueTasks: async () => {
      const { householdId } = get();
      if (!householdId) {
        set({ error: "No household selected" });
        return;
      }

      try {
        const tasks = await getOverdueTasks(householdId);
        set({ overdueTasks: tasks });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to fetch overdue tasks";
        set({ error: message });
      }
    },

    fetchUserTasks: async (userId, includeCompleted = false) => {
      const { householdId } = get();
      if (!householdId) {
        set({ error: "No household selected" });
        return [];
      }

      try {
        return await getUserTasks(householdId, userId, includeCompleted);
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to fetch user tasks";
        set({ error: message });
        return [];
      }
    },

    refreshTasks: async () => {
      const { fetchTasks, fetchTodaysTasks, fetchOverdueTasks } = get();
      await Promise.all([fetchTasks(), fetchTodaysTasks(), fetchOverdueTasks()]);
    },

    // ============================================
    // Checklist Operations
    // ============================================

    toggleChecklistItem: async (taskId, itemId, completed, userId) => {
      const { householdId } = get();
      if (!householdId) {
        set({ error: "No household selected" });
        return false;
      }

      try {
        await toggleChecklistItem(householdId, taskId, itemId, completed, userId);
        return true;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to toggle checklist item";
        set({ error: message });
        return false;
      }
    },

    addChecklistItem: async (taskId, text) => {
      const { householdId } = get();
      if (!householdId) {
        set({ error: "No household selected" });
        return false;
      }

      try {
        await addChecklistItem(householdId, taskId, text);
        return true;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to add checklist item";
        set({ error: message });
        return false;
      }
    },

    removeChecklistItem: async (taskId, itemId) => {
      const { householdId } = get();
      if (!householdId) {
        set({ error: "No household selected" });
        return false;
      }

      try {
        await removeChecklistItem(householdId, taskId, itemId);
        return true;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to remove checklist item";
        set({ error: message });
        return false;
      }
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
  }))
);

// ============================================
// Selectors
// ============================================

export const selectTasks = (state: TaskStore) => state.tasks;
export const selectSelectedTask = (state: TaskStore) => state.selectedTask;
export const selectTodaysTasks = (state: TaskStore) => state.todaysTasks;
export const selectOverdueTasks = (state: TaskStore) => state.overdueTasks;
export const selectIsLoading = (state: TaskStore) => state.isLoading;
export const selectError = (state: TaskStore) => state.error;
export const selectFilters = (state: TaskStore) => state.filters;

export const selectTasksByStatus = (status: TaskStatus) => (state: TaskStore) =>
  state.tasks.filter((task) => task.status === status);

export const selectTasksByPriority = (priority: TaskPriority) => (state: TaskStore) =>
  state.tasks.filter((task) => task.priority === priority);

export const selectTasksByCategory = (category: TaskCategory) => (state: TaskStore) =>
  state.tasks.filter((task) => task.category === category);

export const selectTaskById = (taskId: string) => (state: TaskStore) =>
  state.tasks.find((task) => task.id === taskId);

export const selectPendingTasks = (state: TaskStore) =>
  state.tasks.filter((task) => task.status === "pending" || task.status === "in_progress");

export const selectCompletedTasks = (state: TaskStore) =>
  state.tasks.filter((task) => task.status === "completed");

export const selectRecurringTasks = (state: TaskStore) =>
  state.tasks.filter((task) => task.isRecurring);

export const selectTaskCounts = (state: TaskStore) => ({
  total: state.tasks.length,
  pending: state.tasks.filter((t) => t.status === "pending").length,
  inProgress: state.tasks.filter((t) => t.status === "in_progress").length,
  completed: state.tasks.filter((t) => t.status === "completed").length,
  overdue: state.overdueTasks.length,
  today: state.todaysTasks.length,
});
