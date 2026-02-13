"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  useNotificationStore,
  selectNotifications,
  selectUnreadCount,
  selectNotificationsLoading,
  selectGroupedNotifications,
} from "@/store/notificationStore";
import { NotificationItem } from "./NotificationItem";
import type { Notification } from "@/types/firestore";

type TabType = "all" | "unread";

export function NotificationPanel() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabType>("all");

  const notifications = useNotificationStore(selectNotifications);
  const unreadCount = useNotificationStore(selectUnreadCount);
  const isLoading = useNotificationStore(selectNotificationsLoading);
  const groupedNotifications = useNotificationStore(selectGroupedNotifications);

  const {
    markAsRead,
    markAllAsRead,
    dismiss,
    closePanel,
  } = useNotificationStore();

  const displayNotifications =
    activeTab === "unread"
      ? notifications.filter((n) => !n.readAt && n.status !== "dismissed")
      : notifications;

  const handleNotificationClick = (notification: Notification) => {
    // Find the navigate action
    const navigateAction = notification.actions.find(
      (a) => a.action === "navigate" && a.url
    );

    if (navigateAction?.url) {
      closePanel();
      router.push(navigateAction.url);
    }
  };

  const handleMarkAllAsRead = async () => {
    await markAllAsRead();
  };

  return (
    <div className="overflow-hidden rounded-lg border border-cream-200 bg-white shadow-editorial">
      {/* Header */}
      <div className="border-b border-cream-200 px-4 py-3">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-lg text-charcoal-900">Notifications</h2>
          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllAsRead}
              className="text-sm text-primary-600 hover:text-primary-800"
            >
              Mark all as read
            </button>
          )}
        </div>

        {/* Tabs */}
        <div className="mt-3 flex gap-1">
          <button
            onClick={() => setActiveTab("all")}
            className={`rounded-sm px-3 py-1.5 text-sm font-medium transition-colors ${
              activeTab === "all"
                ? "bg-primary-100 text-primary-700"
                : "text-charcoal-500 hover:bg-cream-100 hover:text-charcoal-700"
            }`}
          >
            All
          </button>
          <button
            onClick={() => setActiveTab("unread")}
            className={`flex items-center gap-1.5 rounded-sm px-3 py-1.5 text-sm font-medium transition-colors ${
              activeTab === "unread"
                ? "bg-primary-100 text-primary-700"
                : "text-charcoal-500 hover:bg-cream-100 hover:text-charcoal-700"
            }`}
          >
            Unread
            {unreadCount > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-terracotta-500 px-1 text-xs text-white">
                {unreadCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="max-h-[60vh] overflow-y-auto">
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-cream-300 border-t-primary-600" />
          </div>
        ) : displayNotifications.length === 0 ? (
          <div className="py-12 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-cream-100">
              <svg
                className="h-6 w-6 text-charcoal-400"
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
            <p className="text-sm text-charcoal-500">
              {activeTab === "unread"
                ? "No unread notifications"
                : "No notifications yet"}
            </p>
          </div>
        ) : activeTab === "all" ? (
          // Grouped view for "All" tab
          <div className="divide-y divide-cream-100">
            {groupedNotifications.today.length > 0 && (
              <NotificationGroup
                title="Today"
                notifications={groupedNotifications.today}
                onMarkAsRead={markAsRead}
                onDismiss={dismiss}
                onClick={handleNotificationClick}
              />
            )}
            {groupedNotifications.yesterday.length > 0 && (
              <NotificationGroup
                title="Yesterday"
                notifications={groupedNotifications.yesterday}
                onMarkAsRead={markAsRead}
                onDismiss={dismiss}
                onClick={handleNotificationClick}
              />
            )}
            {groupedNotifications.thisWeek.length > 0 && (
              <NotificationGroup
                title="This Week"
                notifications={groupedNotifications.thisWeek}
                onMarkAsRead={markAsRead}
                onDismiss={dismiss}
                onClick={handleNotificationClick}
              />
            )}
            {groupedNotifications.older.length > 0 && (
              <NotificationGroup
                title="Older"
                notifications={groupedNotifications.older}
                onMarkAsRead={markAsRead}
                onDismiss={dismiss}
                onClick={handleNotificationClick}
              />
            )}
          </div>
        ) : (
          // Flat list for "Unread" tab
          <div className="divide-y divide-cream-100">
            {displayNotifications.map((notification) => (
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

      {/* Footer */}
      {notifications.length > 0 && (
        <div className="border-t border-cream-200 p-2">
          <button
            onClick={() => {
              closePanel();
              router.push("/notifications");
            }}
            className="w-full rounded-sm py-2 text-center text-sm font-medium text-primary-600 hover:bg-cream-50 hover:text-primary-800"
          >
            View all notifications
          </button>
        </div>
      )}
    </div>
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
  return (
    <div>
      <div className="sticky top-0 bg-cream-50 px-4 py-2">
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
