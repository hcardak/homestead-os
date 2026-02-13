"use client";

// ============================================
// Push Notification Service
// ============================================

export interface PushSubscriptionData {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

export interface NotificationPayload {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  tag?: string;
  data?: Record<string, unknown>;
  actions?: Array<{
    action: string;
    title: string;
    icon?: string;
  }>;
  requireInteraction?: boolean;
}

// ============================================
// Permission Management
// ============================================

export type NotificationPermission = "granted" | "denied" | "default";

/**
 * Check if push notifications are supported
 */
export function isPushSupported(): boolean {
  if (typeof window === "undefined") return false;

  return (
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

/**
 * Get current notification permission status
 */
export function getPermissionStatus(): NotificationPermission {
  if (typeof window === "undefined") return "default";
  if (!("Notification" in window)) return "denied";

  return Notification.permission as NotificationPermission;
}

/**
 * Request notification permission
 */
export async function requestPermission(): Promise<NotificationPermission> {
  if (!isPushSupported()) {
    console.warn("[Push] Push notifications not supported");
    return "denied";
  }

  try {
    const permission = await Notification.requestPermission();
    console.log("[Push] Permission status:", permission);
    return permission as NotificationPermission;
  } catch (error) {
    console.error("[Push] Permission request failed:", error);
    return "denied";
  }
}

// ============================================
// Subscription Management
// ============================================

/**
 * Subscribe to push notifications
 */
export async function subscribeToPush(
  vapidPublicKey: string
): Promise<PushSubscriptionData | null> {
  if (!isPushSupported()) {
    console.warn("[Push] Push notifications not supported");
    return null;
  }

  const permission = getPermissionStatus();
  if (permission !== "granted") {
    console.warn("[Push] Notification permission not granted");
    return null;
  }

  try {
    const registration = await navigator.serviceWorker.ready;

    // Check for existing subscription
    const existingSubscription = await registration.pushManager.getSubscription();
    if (existingSubscription) {
      console.log("[Push] Using existing subscription");
      return formatSubscription(existingSubscription);
    }

    // Create new subscription
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(vapidPublicKey) as BufferSource,
    });

    console.log("[Push] New subscription created");
    return formatSubscription(subscription);
  } catch (error) {
    console.error("[Push] Subscription failed:", error);
    return null;
  }
}

/**
 * Unsubscribe from push notifications
 */
export async function unsubscribeFromPush(): Promise<boolean> {
  if (!isPushSupported()) return false;

  try {
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription();

    if (subscription) {
      await subscription.unsubscribe();
      console.log("[Push] Unsubscribed successfully");
      return true;
    }

    return false;
  } catch (error) {
    console.error("[Push] Unsubscribe failed:", error);
    return false;
  }
}

/**
 * Get current push subscription
 */
export async function getCurrentSubscription(): Promise<PushSubscriptionData | null> {
  if (!isPushSupported()) return null;

  try {
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription();

    if (subscription) {
      return formatSubscription(subscription);
    }

    return null;
  } catch (error) {
    console.error("[Push] Failed to get subscription:", error);
    return null;
  }
}

// ============================================
// Local Notifications
// ============================================

/**
 * Show a local notification (not push)
 */
export async function showLocalNotification(
  payload: NotificationPayload
): Promise<boolean> {
  if (!isPushSupported()) return false;

  const permission = getPermissionStatus();
  if (permission !== "granted") return false;

  try {
    const registration = await navigator.serviceWorker.ready;

    await registration.showNotification(payload.title, {
      body: payload.body,
      icon: payload.icon || "/icons/icon-192x192.png",
      badge: payload.badge || "/icons/badge-72x72.png",
      tag: payload.tag,
      data: payload.data,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      actions: payload.actions as any,
      requireInteraction: payload.requireInteraction,
      vibrate: [100, 50, 100],
    } as NotificationOptions);

    return true;
  } catch (error) {
    console.error("[Push] Failed to show notification:", error);
    return false;
  }
}

// ============================================
// Helper Functions
// ============================================

function formatSubscription(
  subscription: PushSubscription
): PushSubscriptionData {
  const json = subscription.toJSON();

  return {
    endpoint: subscription.endpoint,
    keys: {
      p256dh: json.keys?.p256dh || "",
      auth: json.keys?.auth || "",
    },
  };
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }

  return outputArray;
}

// ============================================
// Notification Presets for Homestead
// ============================================

export const notificationPresets = {
  taskDue: (taskTitle: string, dueTime: string): NotificationPayload => ({
    title: "Task Due Soon",
    body: `"${taskTitle}" is due ${dueTime}`,
    icon: "/icons/icon-192x192.png",
    tag: "task-due",
    data: { type: "task-due", url: "/dashboard/tasks" },
    actions: [
      { action: "view", title: "View Task" },
      { action: "dismiss", title: "Dismiss" },
    ],
  }),

  taskAssigned: (taskTitle: string, assignerName: string): NotificationPayload => ({
    title: "New Task Assigned",
    body: `${assignerName} assigned "${taskTitle}" to you`,
    icon: "/icons/icon-192x192.png",
    tag: "task-assigned",
    data: { type: "task-assigned", url: "/dashboard/tasks" },
    actions: [
      { action: "view", title: "View Task" },
      { action: "dismiss", title: "Dismiss" },
    ],
  }),

  maintenanceDue: (itemTitle: string): NotificationPayload => ({
    title: "Maintenance Reminder",
    body: `"${itemTitle}" is due for maintenance`,
    icon: "/icons/icon-192x192.png",
    tag: "maintenance-due",
    data: { type: "maintenance-due", url: "/dashboard/maintenance" },
    actions: [
      { action: "view", title: "View" },
      { action: "snooze", title: "Remind Later" },
    ],
  }),

  documentExpiring: (docTitle: string, daysLeft: number): NotificationPayload => ({
    title: "Document Expiring",
    body: `"${docTitle}" expires in ${daysLeft} day${daysLeft > 1 ? "s" : ""}`,
    icon: "/icons/icon-192x192.png",
    tag: "document-expiring",
    data: { type: "document-expiring", url: "/dashboard/documents" },
    actions: [
      { action: "view", title: "View Document" },
      { action: "dismiss", title: "Dismiss" },
    ],
  }),

  eventReminder: (eventTitle: string, timeUntil: string): NotificationPayload => ({
    title: "Event Reminder",
    body: `"${eventTitle}" starts ${timeUntil}`,
    icon: "/icons/icon-192x192.png",
    tag: "event-reminder",
    data: { type: "event-reminder", url: "/dashboard/calendar" },
    actions: [
      { action: "view", title: "View Event" },
      { action: "dismiss", title: "Dismiss" },
    ],
  }),

  householdInvitation: (householdName: string, inviterName: string): NotificationPayload => ({
    title: "Household Invitation",
    body: `${inviterName} invited you to join "${householdName}"`,
    icon: "/icons/icon-192x192.png",
    tag: "household-invitation",
    requireInteraction: true,
    data: { type: "household-invitation", url: "/dashboard" },
    actions: [
      { action: "accept", title: "Accept" },
      { action: "decline", title: "Decline" },
    ],
  }),

  memberJoined: (memberName: string, householdName: string): NotificationPayload => ({
    title: "New Member",
    body: `${memberName} joined "${householdName}"`,
    icon: "/icons/icon-192x192.png",
    tag: "member-joined",
    data: { type: "member-joined", url: "/dashboard/members" },
  }),
};

// ============================================
// React Hook for Push Notifications
// ============================================

import { useState, useEffect, useCallback } from "react";

export interface UsePushNotificationsReturn {
  isSupported: boolean;
  permission: NotificationPermission;
  subscription: PushSubscriptionData | null;
  isLoading: boolean;
  requestPermission: () => Promise<NotificationPermission>;
  subscribe: (vapidKey: string) => Promise<PushSubscriptionData | null>;
  unsubscribe: () => Promise<boolean>;
  showNotification: (payload: NotificationPayload) => Promise<boolean>;
}

export function usePushNotifications(): UsePushNotificationsReturn {
  const [isSupported, setIsSupported] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>("default");
  const [subscription, setSubscription] = useState<PushSubscriptionData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const supported = isPushSupported();
    setIsSupported(supported);

    if (supported) {
      setPermission(getPermissionStatus());

      getCurrentSubscription().then((sub) => {
        setSubscription(sub);
        setIsLoading(false);
      });
    } else {
      setIsLoading(false);
    }
  }, []);

  const handleRequestPermission = useCallback(async () => {
    const result = await requestPermission();
    setPermission(result);
    return result;
  }, []);

  const handleSubscribe = useCallback(async (vapidKey: string) => {
    setIsLoading(true);
    const sub = await subscribeToPush(vapidKey);
    setSubscription(sub);
    setIsLoading(false);
    return sub;
  }, []);

  const handleUnsubscribe = useCallback(async () => {
    setIsLoading(true);
    const success = await unsubscribeFromPush();
    if (success) {
      setSubscription(null);
    }
    setIsLoading(false);
    return success;
  }, []);

  return {
    isSupported,
    permission,
    subscription,
    isLoading,
    requestPermission: handleRequestPermission,
    subscribe: handleSubscribe,
    unsubscribe: handleUnsubscribe,
    showNotification: showLocalNotification,
  };
}
