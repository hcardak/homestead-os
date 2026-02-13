import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  Timestamp,
  writeBatch,
  serverTimestamp,
  type Unsubscribe,
} from "firebase/firestore";
import { getFirebaseFirestore } from "@/lib/firebase";
import type {
  Notification,
  NotificationType,
  NotificationChannel,
  NotificationStatus,
  NotificationPriority,
  NotificationAction,
} from "@/types/firestore";

// ============================================
// Types
// ============================================

export interface CreateNotificationInput {
  userId: string;
  householdId?: string | null;
  type: NotificationType;
  title: string;
  body: string;
  icon?: string | null;
  priority?: NotificationPriority;
  channels?: NotificationChannel[];
  entityType?: Notification["entityType"];
  entityId?: string | null;
  actions?: NotificationAction[];
  scheduledFor?: Date | null;
  expiresAt?: Date | null;
  emailData?: Notification["emailData"];
  pushData?: Notification["pushData"];
  groupKey?: string | null;
}

export interface NotificationFilters {
  status?: NotificationStatus | NotificationStatus[];
  type?: NotificationType | NotificationType[];
  unreadOnly?: boolean;
  limit?: number;
}

export interface NotificationStats {
  total: number;
  unread: number;
  byType: Partial<Record<NotificationType, number>>;
}

// ============================================
// Helpers
// ============================================

function getNotificationsCollection(userId: string) {
  const db = getFirebaseFirestore();
  return collection(db, "users", userId, "notifications");
}

function notificationFromSnapshot(
  doc: ReturnType<typeof getDoc> extends Promise<infer T> ? T : never
): Notification | null {
  if (!doc.exists()) return null;
  const data = doc.data();
  if (!data) return null;
  return {
    id: doc.id,
    ...data,
  } as Notification;
}

// ============================================
// CRUD Operations
// ============================================

export async function createNotification(
  input: CreateNotificationInput
): Promise<string> {
  const notificationsRef = getNotificationsCollection(input.userId);

  const now = Timestamp.now();
  const notificationData: Omit<Notification, "id"> = {
    userId: input.userId,
    householdId: input.householdId ?? null,
    type: input.type,
    title: input.title,
    body: input.body,
    icon: input.icon ?? null,
    priority: input.priority ?? "normal",
    status: "pending",
    channels: input.channels ?? ["in_app"],
    deliveredVia: [],
    sentAt: null,
    readAt: null,
    dismissedAt: null,
    entityType: input.entityType ?? null,
    entityId: input.entityId ?? null,
    actions: input.actions ?? [],
    scheduledFor: input.scheduledFor ? Timestamp.fromDate(input.scheduledFor) : null,
    expiresAt: input.expiresAt ? Timestamp.fromDate(input.expiresAt) : null,
    emailData: input.emailData ?? null,
    pushData: input.pushData ?? null,
    retryCount: 0,
    lastError: null,
    groupKey: input.groupKey ?? null,
    batchId: null,
    createdAt: now,
    updatedAt: now,
  };

  const docRef = await addDoc(notificationsRef, notificationData);
  return docRef.id;
}

export async function getNotification(
  userId: string,
  notificationId: string
): Promise<Notification | null> {
  const db = getFirebaseFirestore();
  const docRef = doc(db, "users", userId, "notifications", notificationId);
  const snapshot = await getDoc(docRef);
  return notificationFromSnapshot(snapshot);
}

export async function getNotifications(
  userId: string,
  filters?: NotificationFilters
): Promise<Notification[]> {
  const notificationsRef = getNotificationsCollection(userId);
  const constraints: Parameters<typeof query>[1][] = [];

  if (filters?.unreadOnly) {
    constraints.push(where("readAt", "==", null));
    constraints.push(where("status", "!=", "dismissed"));
  } else if (filters?.status) {
    if (Array.isArray(filters.status)) {
      constraints.push(where("status", "in", filters.status));
    } else {
      constraints.push(where("status", "==", filters.status));
    }
  }

  if (filters?.type) {
    if (Array.isArray(filters.type)) {
      constraints.push(where("type", "in", filters.type));
    } else {
      constraints.push(where("type", "==", filters.type));
    }
  }

  constraints.push(orderBy("createdAt", "desc"));

  if (filters?.limit) {
    constraints.push(limit(filters.limit));
  }

  const q = query(notificationsRef, ...constraints);
  const snapshot = await getDocs(q);

  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  })) as Notification[];
}

export async function markAsRead(
  userId: string,
  notificationId: string
): Promise<void> {
  const db = getFirebaseFirestore();
  const docRef = doc(db, "users", userId, "notifications", notificationId);
  await updateDoc(docRef, {
    readAt: serverTimestamp(),
    status: "read",
    updatedAt: serverTimestamp(),
  });
}

export async function markAllAsRead(userId: string): Promise<void> {
  const notifications = await getNotifications(userId, { unreadOnly: true });
  const db = getFirebaseFirestore();
  const batch = writeBatch(db);

  for (const notification of notifications) {
    const docRef = doc(db, "users", userId, "notifications", notification.id);
    batch.update(docRef, {
      readAt: serverTimestamp(),
      status: "read",
      updatedAt: serverTimestamp(),
    });
  }

  await batch.commit();
}

export async function dismissNotification(
  userId: string,
  notificationId: string
): Promise<void> {
  const db = getFirebaseFirestore();
  const docRef = doc(db, "users", userId, "notifications", notificationId);
  await updateDoc(docRef, {
    dismissedAt: serverTimestamp(),
    status: "dismissed",
    updatedAt: serverTimestamp(),
  });
}

export async function deleteNotification(
  userId: string,
  notificationId: string
): Promise<void> {
  const db = getFirebaseFirestore();
  const docRef = doc(db, "users", userId, "notifications", notificationId);
  await deleteDoc(docRef);
}

export async function deleteAllNotifications(userId: string): Promise<void> {
  const notifications = await getNotifications(userId);
  const db = getFirebaseFirestore();
  const batch = writeBatch(db);

  for (const notification of notifications) {
    const docRef = doc(db, "users", userId, "notifications", notification.id);
    batch.delete(docRef);
  }

  await batch.commit();
}

// ============================================
// Real-time Subscriptions
// ============================================

export function subscribeToNotifications(
  userId: string,
  onUpdate: (notifications: Notification[]) => void,
  onError?: (error: Error) => void,
  filters?: NotificationFilters
): Unsubscribe {
  const notificationsRef = getNotificationsCollection(userId);
  const constraints: Parameters<typeof query>[1][] = [];

  if (filters?.unreadOnly) {
    constraints.push(where("readAt", "==", null));
    constraints.push(where("status", "!=", "dismissed"));
  }

  constraints.push(orderBy("createdAt", "desc"));

  if (filters?.limit) {
    constraints.push(limit(filters.limit));
  }

  const q = query(notificationsRef, ...constraints);

  return onSnapshot(
    q,
    (snapshot) => {
      const notifications = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Notification[];
      onUpdate(notifications);
    },
    (error) => {
      if (onError) {
        onError(error);
      }
    }
  );
}

export function subscribeToUnreadCount(
  userId: string,
  onUpdate: (count: number) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const notificationsRef = getNotificationsCollection(userId);
  const q = query(
    notificationsRef,
    where("readAt", "==", null),
    where("status", "in", ["pending", "sent"])
  );

  return onSnapshot(
    q,
    (snapshot) => {
      onUpdate(snapshot.size);
    },
    (error) => {
      if (onError) {
        onError(error);
      }
    }
  );
}

// ============================================
// Stats
// ============================================

export async function getNotificationStats(
  userId: string
): Promise<NotificationStats> {
  const notifications = await getNotifications(userId);

  const stats: NotificationStats = {
    total: notifications.length,
    unread: notifications.filter((n) => !n.readAt && n.status !== "dismissed").length,
    byType: {},
  };

  for (const notification of notifications) {
    stats.byType[notification.type] = (stats.byType[notification.type] || 0) + 1;
  }

  return stats;
}

// ============================================
// Notification Builders
// ============================================

export function buildTaskOverdueNotification(
  userId: string,
  householdId: string,
  task: { id: string; title: string; dueDate: Date }
): CreateNotificationInput {
  const daysOverdue = Math.floor(
    (Date.now() - task.dueDate.getTime()) / (1000 * 60 * 60 * 24)
  );

  return {
    userId,
    householdId,
    type: "task_overdue",
    title: "Task Overdue",
    body: `Your task "${task.title}" is overdue by ${daysOverdue} day${daysOverdue === 1 ? "" : "s"}`,
    icon: "alert-circle",
    priority: "high",
    channels: ["in_app", "email"],
    entityType: "task",
    entityId: task.id,
    actions: [
      { label: "View Task", action: "navigate", url: `/tasks?id=${task.id}` },
      { label: "Mark Complete", action: "complete", data: { taskId: task.id } },
    ],
    emailData: {
      template: "task_overdue",
      subject: `Task Overdue: ${task.title}`,
      data: { taskTitle: task.title, daysOverdue },
    },
    pushData: {
      title: "Task Overdue",
      body: `"${task.title}" is overdue by ${daysOverdue} day${daysOverdue === 1 ? "" : "s"}`,
      imageUrl: null,
      clickAction: `/tasks?id=${task.id}`,
      data: { taskId: task.id, type: "task_overdue" },
    },
    groupKey: `task_overdue_${userId}`,
  };
}

export function buildEventReminderNotification(
  userId: string,
  householdId: string,
  event: { id: string; title: string; startDate: Date },
  minutesBefore: number
): CreateNotificationInput {
  const timeText =
    minutesBefore >= 1440
      ? `${Math.floor(minutesBefore / 1440)} day${minutesBefore >= 2880 ? "s" : ""}`
      : minutesBefore >= 60
        ? `${Math.floor(minutesBefore / 60)} hour${minutesBefore >= 120 ? "s" : ""}`
        : `${minutesBefore} minute${minutesBefore !== 1 ? "s" : ""}`;

  return {
    userId,
    householdId,
    type: "event_reminder",
    title: "Event Reminder",
    body: `"${event.title}" starts in ${timeText}`,
    icon: "calendar",
    priority: minutesBefore <= 30 ? "high" : "normal",
    channels: ["in_app", "push"],
    entityType: "event",
    entityId: event.id,
    actions: [
      { label: "View Event", action: "navigate", url: `/events?id=${event.id}` },
    ],
    emailData: {
      template: "event_reminder",
      subject: `Reminder: ${event.title} starts in ${timeText}`,
      data: { eventTitle: event.title, timeText, startDate: event.startDate.toISOString() },
    },
    pushData: {
      title: "Event Reminder",
      body: `"${event.title}" starts in ${timeText}`,
      imageUrl: null,
      clickAction: `/events?id=${event.id}`,
      data: { eventId: event.id, type: "event_reminder" },
    },
    groupKey: `event_reminder_${event.id}`,
  };
}

export function buildWarrantyExpiringNotification(
  userId: string,
  householdId: string,
  appliance: { id: string; name: string },
  warranty: { provider: string; endDate: Date }
): CreateNotificationInput {
  const daysUntil = Math.ceil(
    (warranty.endDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
  );

  return {
    userId,
    householdId,
    type: "warranty_expiring",
    title: "Warranty Expiring Soon",
    body: `The ${warranty.provider} warranty for "${appliance.name}" expires in ${daysUntil} day${daysUntil === 1 ? "" : "s"}`,
    icon: "shield-alert",
    priority: daysUntil <= 7 ? "high" : "normal",
    channels: ["in_app", "email"],
    entityType: "appliance",
    entityId: appliance.id,
    actions: [
      { label: "View Appliance", action: "navigate", url: `/appliances?id=${appliance.id}` },
    ],
    emailData: {
      template: "warranty_expiring",
      subject: `Warranty Expiring: ${appliance.name}`,
      data: {
        applianceName: appliance.name,
        warrantyProvider: warranty.provider,
        daysUntil,
        expirationDate: warranty.endDate.toISOString(),
      },
    },
    pushData: {
      title: "Warranty Expiring",
      body: `${warranty.provider} warranty for "${appliance.name}" expires in ${daysUntil} days`,
      imageUrl: null,
      clickAction: `/appliances?id=${appliance.id}`,
      data: { applianceId: appliance.id, type: "warranty_expiring" },
    },
    groupKey: `warranty_expiring_${appliance.id}`,
  };
}

export function buildMaintenanceDueNotification(
  userId: string,
  householdId: string,
  maintenance: { id: string; title: string; nextDueDate: Date }
): CreateNotificationInput {
  const daysUntil = Math.ceil(
    (maintenance.nextDueDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
  );
  const isOverdue = daysUntil < 0;

  return {
    userId,
    householdId,
    type: isOverdue ? "maintenance_overdue" : "maintenance_due",
    title: isOverdue ? "Maintenance Overdue" : "Maintenance Due Soon",
    body: isOverdue
      ? `"${maintenance.title}" is overdue by ${Math.abs(daysUntil)} day${Math.abs(daysUntil) === 1 ? "" : "s"}`
      : `"${maintenance.title}" is due in ${daysUntil} day${daysUntil === 1 ? "" : "s"}`,
    icon: isOverdue ? "alert-triangle" : "wrench",
    priority: isOverdue || daysUntil <= 3 ? "high" : "normal",
    channels: ["in_app", "email"],
    entityType: "maintenance",
    entityId: maintenance.id,
    actions: [
      { label: "View Maintenance", action: "navigate", url: `/maintenance?id=${maintenance.id}` },
      { label: "Mark Complete", action: "complete", data: { maintenanceId: maintenance.id } },
    ],
    emailData: {
      template: isOverdue ? "maintenance_overdue" : "maintenance_due",
      subject: `${isOverdue ? "Overdue" : "Upcoming"}: ${maintenance.title}`,
      data: {
        maintenanceTitle: maintenance.title,
        daysUntil: Math.abs(daysUntil),
        isOverdue,
        dueDate: maintenance.nextDueDate.toISOString(),
      },
    },
    pushData: {
      title: isOverdue ? "Maintenance Overdue" : "Maintenance Due",
      body: `"${maintenance.title}" ${isOverdue ? "is overdue" : `due in ${daysUntil} days`}`,
      imageUrl: null,
      clickAction: `/maintenance?id=${maintenance.id}`,
      data: { maintenanceId: maintenance.id, type: isOverdue ? "maintenance_overdue" : "maintenance_due" },
    },
    groupKey: `maintenance_${maintenance.id}`,
  };
}

export function buildDocumentExpiringNotification(
  userId: string,
  householdId: string,
  document: { id: string; title: string; expirationDate: Date }
): CreateNotificationInput {
  const daysUntil = Math.ceil(
    (document.expirationDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
  );

  return {
    userId,
    householdId,
    type: "document_expiring",
    title: "Document Expiring Soon",
    body: `"${document.title}" expires in ${daysUntil} day${daysUntil === 1 ? "" : "s"}`,
    icon: "file-warning",
    priority: daysUntil <= 7 ? "high" : "normal",
    channels: ["in_app", "email"],
    entityType: "document",
    entityId: document.id,
    actions: [
      { label: "View Document", action: "navigate", url: `/documents?id=${document.id}` },
    ],
    emailData: {
      template: "document_expiring",
      subject: `Document Expiring: ${document.title}`,
      data: {
        documentTitle: document.title,
        daysUntil,
        expirationDate: document.expirationDate.toISOString(),
      },
    },
    pushData: {
      title: "Document Expiring",
      body: `"${document.title}" expires in ${daysUntil} days`,
      imageUrl: null,
      clickAction: `/documents?id=${document.id}`,
      data: { documentId: document.id, type: "document_expiring" },
    },
    groupKey: `document_expiring_${document.id}`,
  };
}
