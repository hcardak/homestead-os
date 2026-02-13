"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useAuthContext } from "@/components/providers/AuthProvider";
import {
  useNotificationStore,
  selectNotifications,
  selectUnreadCount,
  selectNotificationStats,
  selectNotificationsLoading,
  selectNotificationsError,
} from "@/store/notificationStore";
import { NotificationItem } from "@/components/notifications";
import { Button, Alert } from "@/components/ui";
import type { Notification, NotificationType } from "@/types/firestore";

type FilterType = "all" | "unread" | NotificationType;

const notificationTypeLabels: Record<NotificationType, string> = {
  task_overdue: "Task Overdue",
  task_due_soon: "Task Due Soon",
  task_assigned: "Task Assigned",
  event_reminder: "Event Reminder",
  event_starting: "Event Starting",
  warranty_expiring: "Warranty Expiring",
  document_expiring: "Document Expiring",
  maintenance_due: "Maintenance Due",
  maintenance_overdue: "Maintenance Overdue",
  household_invite: "Household Invite",
  member_joined: "Member Joined",
  comment_mention: "Mentioned",
  system: "System",
};

export default function NotificationsPage() {
  const router = useRouter();
  const { user } = useAuthContext();
  const [filter, setFilter] = useState<FilterType>("all");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Store state - use stable selectors only
  const notifications = useNotificationStore(selectNotifications);
  const unreadCount = useNotificationStore(selectUnreadCount);
  const stats = useNotificationStore(selectNotificationStats);
  const isLoading = useNotificationStore(selectNotificationsLoading);
  const error = useNotificationStore(selectNotificationsError);

  // Compute grouped notifications with useMemo to avoid infinite loop
  const groupedNotifications = useMemo(() => {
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

    for (const notification of notifications) {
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
  }, [notifications]);

  // Store actions
  const {
    initialize,
    cleanup,
    markAsRead,
    markAllAsRead,
    dismiss,
    deleteAll,
    clearError,
  } = useNotificationStore();

  // Initialize store
  useEffect(() => {
    if (user?.uid) {
      initialize(user.uid);
    }

    return () => {
      cleanup();
    };
  }, [user?.uid, initialize, cleanup]);

  // Filter notifications
  const filteredNotifications = notifications.filter((n) => {
    if (filter === "all") return true;
    if (filter === "unread") return !n.readAt && n.status !== "dismissed";
    return n.type === filter;
  });

  // Get unique types in current notifications
  const availableTypes = Array.from(
    new Set(notifications.map((n) => n.type))
  ) as NotificationType[];

  const handleNotificationClick = (notification: Notification) => {
    const navigateAction = notification.actions.find(
      (a) => a.action === "navigate" && a.url
    );
    if (navigateAction?.url) {
      router.push(navigateAction.url);
    }
  };

  const handleDeleteAll = async () => {
    await deleteAll();
    setShowDeleteConfirm(false);
  };

  return (
    <div className="min-h-screen bg-cream-50">
      {/* Header */}
      <div className="border-b border-cream-200 bg-white">
        <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="font-serif text-2xl text-charcoal-900">Notifications</h1>
              <p className="mt-1 text-sm text-charcoal-500">
                {stats.total} total, {stats.unread} unread
              </p>
            </div>
            <div className="flex items-center gap-3">
              {unreadCount > 0 && (
                <Button variant="outline" size="sm" onClick={markAllAsRead}>
                  Mark all as read
                </Button>
              )}
              {notifications.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowDeleteConfirm(true)}
                  className="text-charcoal-500 hover:text-terracotta-600"
                >
                  <svg
                    className="mr-1.5 h-4 w-4"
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
                  Clear all
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="mx-auto max-w-5xl px-4 pt-4 sm:px-6 lg:px-8">
          <Alert variant="error" onClose={clearError}>{error}</Alert>
        </div>
      )}

      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 lg:flex-row">
          {/* Sidebar Filters */}
          <aside className="w-full lg:w-64">
            <div className="rounded-lg border border-cream-200 bg-white p-4 shadow-editorial">
              <h2 className="mb-3 text-sm font-medium text-charcoal-700">Filter by</h2>
              <nav className="space-y-1">
                <FilterButton
                  active={filter === "all"}
                  onClick={() => setFilter("all")}
                  count={stats.total}
                >
                  All notifications
                </FilterButton>
                <FilterButton
                  active={filter === "unread"}
                  onClick={() => setFilter("unread")}
                  count={stats.unread}
                  highlight
                >
                  Unread
                </FilterButton>

                {availableTypes.length > 0 && (
                  <>
                    <div className="my-3 border-t border-cream-200" />
                    <p className="mb-2 text-xs font-medium uppercase tracking-wide text-charcoal-400">
                      By type
                    </p>
                    {availableTypes.map((type) => (
                      <FilterButton
                        key={type}
                        active={filter === type}
                        onClick={() => setFilter(type)}
                        count={stats.byType[type] || 0}
                      >
                        {notificationTypeLabels[type]}
                      </FilterButton>
                    ))}
                  </>
                )}
              </nav>
            </div>
          </aside>

          {/* Main Content */}
          <main className="flex-1">
            <div className="overflow-hidden rounded-lg border border-cream-200 bg-white shadow-editorial">
              {isLoading ? (
                <div className="flex items-center justify-center py-16">
                  <div className="h-8 w-8 animate-spin rounded-full border-2 border-cream-300 border-t-primary-600" />
                </div>
              ) : filteredNotifications.length === 0 ? (
                <div className="py-16 text-center">
                  <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-cream-100">
                    <svg
                      className="h-8 w-8 text-charcoal-400"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                      />
                    </svg>
                  </div>
                  <h3 className="mb-1 font-serif text-lg text-charcoal-900">No notifications</h3>
                  <p className="text-sm text-charcoal-500">
                    {filter === "unread"
                      ? "You're all caught up!"
                      : filter !== "all"
                        ? `No ${notificationTypeLabels[filter as NotificationType].toLowerCase()} notifications`
                        : "You don't have any notifications yet"}
                  </p>
                </div>
              ) : filter === "all" ? (
                // Grouped view
                <div className="divide-y divide-cream-100">
                  {groupedNotifications.today.length > 0 && (
                    <NotificationGroup
                      title="Today"
                      notifications={groupedNotifications.today.filter((n) =>
                        filter === "all" ? true : n.type === filter
                      )}
                      onMarkAsRead={markAsRead}
                      onDismiss={dismiss}
                      onClick={handleNotificationClick}
                    />
                  )}
                  {groupedNotifications.yesterday.length > 0 && (
                    <NotificationGroup
                      title="Yesterday"
                      notifications={groupedNotifications.yesterday.filter((n) =>
                        filter === "all" ? true : n.type === filter
                      )}
                      onMarkAsRead={markAsRead}
                      onDismiss={dismiss}
                      onClick={handleNotificationClick}
                    />
                  )}
                  {groupedNotifications.thisWeek.length > 0 && (
                    <NotificationGroup
                      title="This Week"
                      notifications={groupedNotifications.thisWeek.filter((n) =>
                        filter === "all" ? true : n.type === filter
                      )}
                      onMarkAsRead={markAsRead}
                      onDismiss={dismiss}
                      onClick={handleNotificationClick}
                    />
                  )}
                  {groupedNotifications.older.length > 0 && (
                    <NotificationGroup
                      title="Older"
                      notifications={groupedNotifications.older.filter((n) =>
                        filter === "all" ? true : n.type === filter
                      )}
                      onMarkAsRead={markAsRead}
                      onDismiss={dismiss}
                      onClick={handleNotificationClick}
                    />
                  )}
                </div>
              ) : (
                // Flat list for filtered views
                <div className="divide-y divide-cream-100">
                  {filteredNotifications.map((notification) => (
                    <NotificationItem
                      key={notification.id}
                      notification={notification}
                      onMarkAsRead={markAsRead}
                      onDismiss={dismiss}
                      onClick={handleNotificationClick}
                    />
                  ))}
                </div>
              )}
            </div>
          </main>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal-900/50">
          <div className="mx-4 w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
            <h3 className="mb-2 font-serif text-lg text-charcoal-900">
              Clear all notifications?
            </h3>
            <p className="mb-6 text-sm text-charcoal-500">
              This will permanently delete all your notifications. This action cannot be
              undone.
            </p>
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setShowDeleteConfirm(false)}>
                Cancel
              </Button>
              <Button variant="danger" onClick={handleDeleteAll}>
                Delete all
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface FilterButtonProps {
  children: React.ReactNode;
  active: boolean;
  onClick: () => void;
  count?: number;
  highlight?: boolean;
}

function FilterButton({ children, active, onClick, count, highlight }: FilterButtonProps) {
  return (
    <button
      onClick={onClick}
      className={`flex w-full items-center justify-between rounded-sm px-3 py-2 text-left text-sm transition-colors ${
        active
          ? "bg-primary-100 font-medium text-primary-700"
          : "text-charcoal-600 hover:bg-cream-100 hover:text-charcoal-900"
      }`}
    >
      <span>{children}</span>
      {count !== undefined && count > 0 && (
        <span
          className={`rounded-full px-2 py-0.5 text-xs ${
            highlight
              ? "bg-terracotta-500 text-white"
              : active
                ? "bg-primary-200 text-primary-700"
                : "bg-cream-200 text-charcoal-600"
          }`}
        >
          {count}
        </span>
      )}
    </button>
  );
}

interface NotificationGroupProps {
  title: string;
  notifications: Notification[];
  onMarkAsRead: (id: string) => void;
  onDismiss: (id: string) => void;
  onClick: (notification: Notification) => void;
}

function NotificationGroup({
  title,
  notifications,
  onMarkAsRead,
  onDismiss,
  onClick,
}: NotificationGroupProps) {
  if (notifications.length === 0) return null;

  return (
    <div>
      <div className="sticky top-0 z-10 bg-cream-50 px-4 py-2">
        <span className="text-xs font-medium uppercase tracking-wide text-charcoal-500">
          {title}
        </span>
      </div>
      <div className="divide-y divide-cream-100">
        {notifications.map((notification) => (
          <NotificationItem
            key={notification.id}
            notification={notification}
            onMarkAsRead={onMarkAsRead}
            onDismiss={onDismiss}
            onClick={onClick}
          />
        ))}
      </div>
    </div>
  );
}
