import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";
import type {
  Notification,
  NotificationType,
  NotificationStatus,
} from "@/types/firestore";
import type { Unsubscribe } from "firebase/firestore";
import {
  getNotifications,
  markAsRead,
  markAllAsRead,
  dismissNotification,
  deleteNotification,
  deleteAllNotifications,
  subscribeToNotifications,
  subscribeToUnreadCount,
  getNotificationStats,
  type NotificationFilters,
  type NotificationStats,
} from "@/services/notifications";

// ============================================
// Types
// ============================================

export interface NotificationStoreState {
  // Notifications
  notifications: Notification[];
  unreadCount: number;

  // Stats
  stats: NotificationStats;

  // Filters
  filters: NotificationFilters;

  // UI State
  isLoading: boolean;
  isUpdating: boolean;
  error: string | null;

  // Panel state
  isPanelOpen: boolean;

  // Subscription
  userId: string | null;
  unsubscribeNotifications: Unsubscribe | null;
  unsubscribeCount: Unsubscribe | null;
}

export interface NotificationStoreActions {
  // Initialization
  initialize: (userId: string) => void;
  cleanup: () => void;

  // Read operations
  refreshNotifications: () => Promise<void>;
  refreshStats: () => Promise<void>;

  // Mark as read
  markAsRead: (notificationId: string) => Promise<boolean>;
  markAllAsRead: () => Promise<boolean>;

  // Dismiss / Delete
  dismiss: (notificationId: string) => Promise<boolean>;
  delete: (notificationId: string) => Promise<boolean>;
  deleteAll: () => Promise<boolean>;

  // Panel
  openPanel: () => void;
  closePanel: () => void;
  togglePanel: () => void;

  // Filters
  setFilters: (filters: Partial<NotificationFilters>) => void;
  clearFilters: () => void;

  // Error handling
  setError: (error: string | null) => void;
  clearError: () => void;
}

export type NotificationStore = NotificationStoreState & NotificationStoreActions;

// ============================================
// Initial State
// ============================================

const initialFilters: NotificationFilters = {
  unreadOnly: false,
  limit: 50,
};

const initialStats: NotificationStats = {
  total: 0,
  unread: 0,
  byType: {},
};

const initialState: NotificationStoreState = {
  notifications: [],
  unreadCount: 0,
  stats: initialStats,
  filters: initialFilters,
  isLoading: false,
  isUpdating: false,
  error: null,
  isPanelOpen: false,
  userId: null,
  unsubscribeNotifications: null,
  unsubscribeCount: null,
};

// ============================================
// Store
// ============================================

export const useNotificationStore = create<NotificationStore>()(
  subscribeWithSelector((set, get) => ({
    ...initialState,

    // ============================================
    // Initialization
    // ============================================

    initialize: (userId: string) => {
      const { cleanup } = get();
      cleanup();

      set({ userId, isLoading: true, error: null });

      // Subscribe to notifications
      const unsubscribeNotifications = subscribeToNotifications(
        userId,
        (notifications) => {
          set({
            notifications,
            isLoading: false,
          });
        },
        (error) => {
          set({ error: error.message, isLoading: false });
        },
        { limit: 50 }
      );

      // Subscribe to unread count
      const unsubscribeCount = subscribeToUnreadCount(
        userId,
        (count) => {
          set({ unreadCount: count });
        },
        (error) => {
          console.error("Failed to subscribe to unread count:", error);
        }
      );

      set({ unsubscribeNotifications, unsubscribeCount });

      // Load initial stats
      getNotificationStats(userId).then((stats) => {
        set({ stats });
      });
    },

    cleanup: () => {
      const { unsubscribeNotifications, unsubscribeCount } = get();
      if (unsubscribeNotifications) unsubscribeNotifications();
      if (unsubscribeCount) unsubscribeCount();
      set(initialState);
    },

    // ============================================
    // Read Operations
    // ============================================

    refreshNotifications: async () => {
      const { userId, filters } = get();
      if (!userId) return;

      set({ isLoading: true, error: null });

      try {
        const notifications = await getNotifications(userId, filters);
        set({ notifications, isLoading: false });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to load notifications";
        set({ error: message, isLoading: false });
      }
    },

    refreshStats: async () => {
      const { userId } = get();
      if (!userId) return;

      try {
        const stats = await getNotificationStats(userId);
        set({ stats });
      } catch (error) {
        console.error("Failed to refresh stats:", error);
      }
    },

    // ============================================
    // Mark as Read
    // ============================================

    markAsRead: async (notificationId) => {
      const { userId } = get();
      if (!userId) {
        set({ error: "Not authenticated" });
        return false;
      }

      set({ isUpdating: true, error: null });

      try {
        await markAsRead(userId, notificationId);
        set({ isUpdating: false });
        return true;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to mark as read";
        set({ error: message, isUpdating: false });
        return false;
      }
    },

    markAllAsRead: async () => {
      const { userId } = get();
      if (!userId) {
        set({ error: "Not authenticated" });
        return false;
      }

      set({ isUpdating: true, error: null });

      try {
        await markAllAsRead(userId);
        set({ isUpdating: false });
        return true;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to mark all as read";
        set({ error: message, isUpdating: false });
        return false;
      }
    },

    // ============================================
    // Dismiss / Delete
    // ============================================

    dismiss: async (notificationId) => {
      const { userId } = get();
      if (!userId) {
        set({ error: "Not authenticated" });
        return false;
      }

      set({ isUpdating: true, error: null });

      try {
        await dismissNotification(userId, notificationId);
        set({ isUpdating: false });
        return true;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to dismiss notification";
        set({ error: message, isUpdating: false });
        return false;
      }
    },

    delete: async (notificationId) => {
      const { userId } = get();
      if (!userId) {
        set({ error: "Not authenticated" });
        return false;
      }

      set({ isUpdating: true, error: null });

      try {
        await deleteNotification(userId, notificationId);
        set({ isUpdating: false });
        return true;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to delete notification";
        set({ error: message, isUpdating: false });
        return false;
      }
    },

    deleteAll: async () => {
      const { userId } = get();
      if (!userId) {
        set({ error: "Not authenticated" });
        return false;
      }

      set({ isUpdating: true, error: null });

      try {
        await deleteAllNotifications(userId);
        set({ isUpdating: false });
        return true;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to delete all notifications";
        set({ error: message, isUpdating: false });
        return false;
      }
    },

    // ============================================
    // Panel
    // ============================================

    openPanel: () => {
      set({ isPanelOpen: true });
    },

    closePanel: () => {
      set({ isPanelOpen: false });
    },

    togglePanel: () => {
      set((state) => ({ isPanelOpen: !state.isPanelOpen }));
    },

    // ============================================
    // Filters
    // ============================================

    setFilters: (filters) => {
      set((state) => ({
        filters: { ...state.filters, ...filters },
      }));
    },

    clearFilters: () => {
      set({ filters: initialFilters });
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

export const selectNotifications = (state: NotificationStore) => state.notifications;
export const selectUnreadCount = (state: NotificationStore) => state.unreadCount;
export const selectNotificationStats = (state: NotificationStore) => state.stats;
export const selectNotificationFilters = (state: NotificationStore) => state.filters;
export const selectNotificationsLoading = (state: NotificationStore) => state.isLoading;
export const selectNotificationsUpdating = (state: NotificationStore) => state.isUpdating;
export const selectNotificationsError = (state: NotificationStore) => state.error;
export const selectIsPanelOpen = (state: NotificationStore) => state.isPanelOpen;

export const selectUnreadNotifications = (state: NotificationStore) =>
  state.notifications.filter((n) => !n.readAt && n.status !== "dismissed");

export const selectNotificationsByType = (type: NotificationType) => (state: NotificationStore) =>
  state.notifications.filter((n) => n.type === type);

export const selectNotificationsByStatus = (status: NotificationStatus) => (state: NotificationStore) =>
  state.notifications.filter((n) => n.status === status);

export const selectNotificationById = (id: string) => (state: NotificationStore) =>
  state.notifications.find((n) => n.id === id);

export const selectRecentNotifications = (limit: number = 5) => (state: NotificationStore) =>
  state.notifications.slice(0, limit);

export const selectHasUnread = (state: NotificationStore) => state.unreadCount > 0;

export const selectGroupedNotifications = (state: NotificationStore) => {
  const groups: Record<string, Notification[]> = {
    today: [],
    yesterday: [],
    thisWeek: [],
    older: [],
  };

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterdayStart = new Date(todayStart.getTime() - 24 * 60 * 60 * 1000);
  const weekStart = new Date(todayStart.getTime() - 7 * 24 * 60 * 60 * 1000);

  for (const notification of state.notifications) {
    const createdAt = notification.createdAt.toDate();

    if (createdAt >= todayStart) {
      groups.today.push(notification);
    } else if (createdAt >= yesterdayStart) {
      groups.yesterday.push(notification);
    } else if (createdAt >= weekStart) {
      groups.thisWeek.push(notification);
    } else {
      groups.older.push(notification);
    }
  }

  return groups;
};
