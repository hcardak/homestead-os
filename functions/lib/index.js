"use strict";
/**
 * Cloud Functions for Firebase
 *
 * Deploy with: firebase deploy --only functions
 *
 * Setup:
 * 1. cd functions
 * 2. npm install
 * 3. Configure Firebase Admin SDK
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.onMemberRemoved = exports.cleanupExpiredInvitations = exports.onMemberJoined = exports.onInvitationCreated = exports.cleanupOldNotifications = exports.processNotificationQueue = exports.checkDueMaintenance = exports.checkExpiringWarranties = exports.checkUpcomingEvents = exports.checkOverdueTasks = exports.onFileUploaded = exports.dailyCleanup = exports.onUserDeleted = exports.onUserCreated = exports.deleteUserAccount = exports.setUserRole = exports.createUser = void 0;
const functions = require("firebase-functions");
const admin = require("firebase-admin");
// Initialize Firebase Admin
admin.initializeApp();
const db = admin.firestore();
// ============================================
// HTTP Callable Functions
// ============================================
/**
 * Create a new user with custom claims
 */
exports.createUser = functions.https.onCall(async (data, context) => {
    // Check if request is authenticated
    if (!context.auth) {
        throw new functions.https.HttpsError("unauthenticated", "Must be authenticated to create users.");
    }
    // Check if requester is admin
    if (!context.auth.token.admin) {
        throw new functions.https.HttpsError("permission-denied", "Must be an admin to create users.");
    }
    const { email, displayName, role } = data;
    try {
        // Create user in Firebase Auth
        const userRecord = await admin.auth().createUser({
            email,
            displayName,
        });
        // Set custom claims if role provided
        if (role) {
            await admin.auth().setCustomUserClaims(userRecord.uid, { role });
        }
        // Create user document in Firestore
        await db.collection("users").doc(userRecord.uid).set({
            email,
            displayName,
            role: role || "user",
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        return {
            uid: userRecord.uid,
            email: userRecord.email,
            displayName: userRecord.displayName,
        };
    }
    catch (error) {
        throw new functions.https.HttpsError("internal", error.message);
    }
});
/**
 * Set user role (admin only)
 */
exports.setUserRole = functions.https.onCall(async (data, context) => {
    var _a;
    if (!((_a = context.auth) === null || _a === void 0 ? void 0 : _a.token.admin)) {
        throw new functions.https.HttpsError("permission-denied", "Must be an admin.");
    }
    const { uid, role } = data;
    try {
        await admin.auth().setCustomUserClaims(uid, { role });
        await db.collection("users").doc(uid).update({
            role,
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        return { success: true };
    }
    catch (error) {
        throw new functions.https.HttpsError("internal", error.message);
    }
});
/**
 * Delete user account and associated data
 */
exports.deleteUserAccount = functions.https.onCall(async (data, context) => {
    var _a, _b;
    const { uid } = data;
    // Users can delete their own account, admins can delete any
    if (((_a = context.auth) === null || _a === void 0 ? void 0 : _a.uid) !== uid && !((_b = context.auth) === null || _b === void 0 ? void 0 : _b.token.admin)) {
        throw new functions.https.HttpsError("permission-denied", "Cannot delete this account.");
    }
    try {
        // Delete user data from Firestore
        await db.collection("users").doc(uid).delete();
        // Delete user from Auth
        await admin.auth().deleteUser(uid);
        return { success: true };
    }
    catch (error) {
        throw new functions.https.HttpsError("internal", error.message);
    }
});
// ============================================
// Firestore Triggers
// ============================================
/**
 * Trigger when a new user document is created
 */
exports.onUserCreated = functions.firestore
    .document("users/{userId}")
    .onCreate(async (snapshot, context) => {
    const userData = snapshot.data();
    const userId = context.params.userId;
    functions.logger.info(`New user created: ${userId}`, userData);
    // Example: Send welcome email, initialize user data, etc.
});
/**
 * Trigger when a user document is deleted
 */
exports.onUserDeleted = functions.firestore
    .document("users/{userId}")
    .onDelete(async (snapshot, context) => {
    const userId = context.params.userId;
    functions.logger.info(`User deleted: ${userId}`);
    // Example: Clean up user's files from Storage
    // const bucket = admin.storage().bucket();
    // await bucket.deleteFiles({ prefix: `users/${userId}/` });
});
// ============================================
// Scheduled Functions
// ============================================
/**
 * Daily cleanup job (runs at midnight UTC)
 */
exports.dailyCleanup = functions.pubsub
    .schedule("0 0 * * *")
    .timeZone("UTC")
    .onRun(async () => {
    functions.logger.info("Running daily cleanup...");
    // Example: Delete old temporary files, expired tokens, etc.
    return null;
});
// ============================================
// Storage Triggers
// ============================================
/**
 * Trigger when a file is uploaded to Storage
 */
exports.onFileUploaded = functions.storage
    .object()
    .onFinalize(async (object) => {
    const filePath = object.name;
    const contentType = object.contentType;
    functions.logger.info(`File uploaded: ${filePath}`, { contentType });
    // Example: Generate thumbnails, scan for viruses, etc.
});
// Helper: Create notification document
async function createNotification(data) {
    const notificationRef = db
        .collection("users")
        .doc(data.userId)
        .collection("notifications")
        .doc();
    const now = admin.firestore.FieldValue.serverTimestamp();
    await notificationRef.set(Object.assign(Object.assign({}, data), { status: "pending", deliveredVia: [], sentAt: null, readAt: null, dismissedAt: null, scheduledFor: null, expiresAt: null, retryCount: 0, lastError: null, batchId: null, createdAt: now, updatedAt: now }));
    // Queue for processing
    await queueNotificationForDelivery(notificationRef.id, data);
    return notificationRef.id;
}
// Helper: Queue notification for delivery
async function queueNotificationForDelivery(notificationId, data) {
    var _a;
    const userDoc = await db.collection("users").doc(data.userId).get();
    const userData = userDoc.data();
    if (!userData) {
        functions.logger.warn(`User ${data.userId} not found for notification`);
        return;
    }
    const batch = db.batch();
    for (const channel of data.channels) {
        // Check user preferences
        const prefs = ((_a = userData.preferences) === null || _a === void 0 ? void 0 : _a.notifications) || {};
        if (channel === "email" && !prefs.email)
            continue;
        if (channel === "push" && !prefs.push)
            continue;
        if (data.type.includes("task") && !prefs.taskReminders)
            continue;
        if (data.type.includes("maintenance") && !prefs.maintenanceAlerts)
            continue;
        if (data.type.includes("event") && !prefs.eventReminders)
            continue;
        const queueRef = db.collection("notificationQueue").doc();
        const priorityMap = {
            urgent: 100,
            high: 75,
            normal: 50,
            low: 25,
        };
        batch.set(queueRef, {
            notificationId,
            userId: data.userId,
            userEmail: userData.email || "",
            userFcmTokens: userData.fcmTokens || [],
            channel,
            status: "pending",
            attempts: 0,
            maxAttempts: 3,
            nextAttemptAt: null,
            processedAt: null,
            completedAt: null,
            lastError: null,
            errorHistory: [],
            priority: priorityMap[data.priority],
            lockedBy: null,
            lockedAt: null,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
    }
    await batch.commit();
}
// Helper: Get household members for notifications
async function getHouseholdMembers(householdId) {
    const householdDoc = await db.collection("households").doc(householdId).get();
    const householdData = householdDoc.data();
    if (!householdData || !householdData.members) {
        return [];
    }
    return Object.values(householdData.members).map((member) => ({
        userId: member.userId,
        email: member.email,
        displayName: member.displayName,
    }));
}
/**
 * Scheduled: Check for overdue tasks (runs every hour)
 */
exports.checkOverdueTasks = functions.pubsub
    .schedule("0 * * * *") // Every hour
    .timeZone("UTC")
    .onRun(async () => {
    functions.logger.info("Checking for overdue tasks...");
    const now = admin.firestore.Timestamp.now();
    const oneDayAgo = admin.firestore.Timestamp.fromMillis(now.toMillis() - 24 * 60 * 60 * 1000);
    // Find all households
    const householdsSnapshot = await db.collection("households").get();
    for (const householdDoc of householdsSnapshot.docs) {
        const householdId = householdDoc.id;
        // Find overdue tasks
        const tasksSnapshot = await db
            .collection("households")
            .doc(householdId)
            .collection("tasks")
            .where("status", "in", ["pending", "in_progress"])
            .where("dueDate", "<", now)
            .where("dueDate", ">", oneDayAgo) // Only tasks that became overdue in last 24h
            .get();
        for (const taskDoc of tasksSnapshot.docs) {
            const task = taskDoc.data();
            const assigneeId = task.assigneeId;
            if (!assigneeId)
                continue;
            // Check if notification already sent
            const existingNotification = await db
                .collection("users")
                .doc(assigneeId)
                .collection("notifications")
                .where("type", "==", "task_overdue")
                .where("entityId", "==", taskDoc.id)
                .where("createdAt", ">", oneDayAgo)
                .limit(1)
                .get();
            if (!existingNotification.empty)
                continue;
            const daysOverdue = Math.floor((now.toMillis() - task.dueDate.toMillis()) / (1000 * 60 * 60 * 24));
            await createNotification({
                userId: assigneeId,
                householdId,
                type: "task_overdue",
                title: "Task Overdue",
                body: `Your task "${task.title}" is overdue by ${daysOverdue} day${daysOverdue === 1 ? "" : "s"}`,
                icon: "alert-circle",
                priority: "high",
                channels: ["in_app", "email"],
                entityType: "task",
                entityId: taskDoc.id,
                actions: [
                    { label: "View Task", action: "navigate", url: `/tasks?id=${taskDoc.id}` },
                    { label: "Mark Complete", action: "complete", data: { taskId: taskDoc.id } },
                ],
                emailData: {
                    template: "task_overdue",
                    subject: `Task Overdue: ${task.title}`,
                    data: { taskTitle: task.title, daysOverdue, householdId },
                },
                pushData: {
                    title: "Task Overdue",
                    body: `"${task.title}" is overdue by ${daysOverdue} day${daysOverdue === 1 ? "" : "s"}`,
                    imageUrl: null,
                    clickAction: `/tasks?id=${taskDoc.id}`,
                    data: { taskId: taskDoc.id, type: "task_overdue" },
                },
                groupKey: `task_overdue_${assigneeId}`,
            });
        }
    }
    functions.logger.info("Overdue task check completed");
    return null;
});
/**
 * Scheduled: Check for upcoming events (runs every 15 minutes)
 */
exports.checkUpcomingEvents = functions.pubsub
    .schedule("*/15 * * * *") // Every 15 minutes
    .timeZone("UTC")
    .onRun(async () => {
    var _a;
    functions.logger.info("Checking for upcoming events...");
    const now = admin.firestore.Timestamp.now();
    const reminderWindows = [60, 30, 15]; // Minutes before event
    const householdsSnapshot = await db.collection("households").get();
    for (const householdDoc of householdsSnapshot.docs) {
        const householdId = householdDoc.id;
        for (const minutesBefore of reminderWindows) {
            const windowStart = admin.firestore.Timestamp.fromMillis(now.toMillis() + (minutesBefore - 7) * 60 * 1000);
            const windowEnd = admin.firestore.Timestamp.fromMillis(now.toMillis() + (minutesBefore + 8) * 60 * 1000);
            const eventsSnapshot = await db
                .collection("households")
                .doc(householdId)
                .collection("events")
                .where("startDate", ">=", windowStart)
                .where("startDate", "<=", windowEnd)
                .get();
            for (const eventDoc of eventsSnapshot.docs) {
                const event = eventDoc.data();
                // Check if this reminder time is configured
                if (!((_a = event.reminders) === null || _a === void 0 ? void 0 : _a.includes(minutesBefore)))
                    continue;
                // Get attendees
                const attendees = event.attendees || [];
                for (const attendee of attendees) {
                    if (!attendee.userId || attendee.status === "declined")
                        continue;
                    // Check if notification already sent
                    const existingNotification = await db
                        .collection("users")
                        .doc(attendee.userId)
                        .collection("notifications")
                        .where("type", "==", "event_reminder")
                        .where("entityId", "==", eventDoc.id)
                        .where("groupKey", "==", `event_reminder_${eventDoc.id}_${minutesBefore}`)
                        .limit(1)
                        .get();
                    if (!existingNotification.empty)
                        continue;
                    const timeText = minutesBefore >= 60
                        ? `${Math.floor(minutesBefore / 60)} hour${minutesBefore >= 120 ? "s" : ""}`
                        : `${minutesBefore} minute${minutesBefore !== 1 ? "s" : ""}`;
                    await createNotification({
                        userId: attendee.userId,
                        householdId,
                        type: "event_reminder",
                        title: "Event Reminder",
                        body: `"${event.title}" starts in ${timeText}`,
                        icon: "calendar",
                        priority: minutesBefore <= 30 ? "high" : "normal",
                        channels: ["in_app", "push"],
                        entityType: "event",
                        entityId: eventDoc.id,
                        actions: [
                            { label: "View Event", action: "navigate", url: `/events?id=${eventDoc.id}` },
                        ],
                        emailData: {
                            template: "event_reminder",
                            subject: `Reminder: ${event.title} starts in ${timeText}`,
                            data: { eventTitle: event.title, timeText, startDate: event.startDate.toDate().toISOString() },
                        },
                        pushData: {
                            title: "Event Reminder",
                            body: `"${event.title}" starts in ${timeText}`,
                            imageUrl: null,
                            clickAction: `/events?id=${eventDoc.id}`,
                            data: { eventId: eventDoc.id, type: "event_reminder" },
                        },
                        groupKey: `event_reminder_${eventDoc.id}_${minutesBefore}`,
                    });
                }
            }
        }
    }
    functions.logger.info("Upcoming events check completed");
    return null;
});
/**
 * Scheduled: Check for expiring warranties (runs daily at 8 AM UTC)
 */
exports.checkExpiringWarranties = functions.pubsub
    .schedule("0 8 * * *") // Daily at 8 AM UTC
    .timeZone("UTC")
    .onRun(async () => {
    functions.logger.info("Checking for expiring warranties...");
    const now = new Date();
    const checkWindows = [7, 30, 90]; // Days before expiration
    const householdsSnapshot = await db.collection("households").get();
    for (const householdDoc of householdsSnapshot.docs) {
        const householdId = householdDoc.id;
        const members = await getHouseholdMembers(householdId);
        const appliancesSnapshot = await db
            .collection("households")
            .doc(householdId)
            .collection("appliances")
            .where("status", "==", "operational")
            .get();
        for (const applianceDoc of appliancesSnapshot.docs) {
            const appliance = applianceDoc.data();
            const warranties = appliance.warranties || [];
            for (const warranty of warranties) {
                const endDate = warranty.endDate.toDate();
                const daysUntil = Math.ceil((endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
                // Check if this is within one of our check windows
                const matchingWindow = checkWindows.find((days) => daysUntil > 0 && daysUntil <= days && daysUntil > days - 1);
                if (!matchingWindow)
                    continue;
                // Notify all household members
                for (const member of members) {
                    // Check if notification already sent
                    const existingNotification = await db
                        .collection("users")
                        .doc(member.userId)
                        .collection("notifications")
                        .where("type", "==", "warranty_expiring")
                        .where("groupKey", "==", `warranty_${applianceDoc.id}_${warranty.provider}_${matchingWindow}`)
                        .limit(1)
                        .get();
                    if (!existingNotification.empty)
                        continue;
                    await createNotification({
                        userId: member.userId,
                        householdId,
                        type: "warranty_expiring",
                        title: "Warranty Expiring Soon",
                        body: `The ${warranty.provider} warranty for "${appliance.name}" expires in ${daysUntil} day${daysUntil === 1 ? "" : "s"}`,
                        icon: "shield-alert",
                        priority: daysUntil <= 7 ? "high" : "normal",
                        channels: ["in_app", "email"],
                        entityType: "appliance",
                        entityId: applianceDoc.id,
                        actions: [
                            { label: "View Appliance", action: "navigate", url: `/appliances?id=${applianceDoc.id}` },
                        ],
                        emailData: {
                            template: "warranty_expiring",
                            subject: `Warranty Expiring: ${appliance.name}`,
                            data: {
                                applianceName: appliance.name,
                                warrantyProvider: warranty.provider,
                                daysUntil,
                                expirationDate: endDate.toISOString(),
                            },
                        },
                        pushData: {
                            title: "Warranty Expiring",
                            body: `${warranty.provider} warranty for "${appliance.name}" expires in ${daysUntil} days`,
                            imageUrl: null,
                            clickAction: `/appliances?id=${applianceDoc.id}`,
                            data: { applianceId: applianceDoc.id, type: "warranty_expiring" },
                        },
                        groupKey: `warranty_${applianceDoc.id}_${warranty.provider}_${matchingWindow}`,
                    });
                }
            }
        }
    }
    functions.logger.info("Warranty check completed");
    return null;
});
/**
 * Scheduled: Check for due maintenance (runs daily at 7 AM UTC)
 */
exports.checkDueMaintenance = functions.pubsub
    .schedule("0 7 * * *") // Daily at 7 AM UTC
    .timeZone("UTC")
    .onRun(async () => {
    functions.logger.info("Checking for due maintenance...");
    const now = admin.firestore.Timestamp.now();
    const sevenDaysFromNow = admin.firestore.Timestamp.fromMillis(now.toMillis() + 7 * 24 * 60 * 60 * 1000);
    const householdsSnapshot = await db.collection("households").get();
    for (const householdDoc of householdsSnapshot.docs) {
        const householdId = householdDoc.id;
        // Find maintenance items due within 7 days or overdue
        const maintenanceSnapshot = await db
            .collection("households")
            .doc(householdId)
            .collection("maintenance")
            .where("status", "in", ["scheduled", "overdue"])
            .where("nextDueDate", "<=", sevenDaysFromNow)
            .get();
        for (const maintenanceDoc of maintenanceSnapshot.docs) {
            const maintenance = maintenanceDoc.data();
            const nextDueDate = maintenance.nextDueDate.toDate();
            const daysUntil = Math.ceil((nextDueDate.getTime() - now.toMillis()) / (1000 * 60 * 60 * 24));
            const isOverdue = daysUntil < 0;
            // Notify assignee or all members if unassigned
            let recipientIds = [];
            if (maintenance.assigneeId) {
                recipientIds = [maintenance.assigneeId];
            }
            else {
                const members = await getHouseholdMembers(householdId);
                recipientIds = members.map((m) => m.userId);
            }
            for (const userId of recipientIds) {
                // Check if notification already sent today
                const todayStart = admin.firestore.Timestamp.fromMillis(new Date().setHours(0, 0, 0, 0));
                const existingNotification = await db
                    .collection("users")
                    .doc(userId)
                    .collection("notifications")
                    .where("type", "in", ["maintenance_due", "maintenance_overdue"])
                    .where("entityId", "==", maintenanceDoc.id)
                    .where("createdAt", ">=", todayStart)
                    .limit(1)
                    .get();
                if (!existingNotification.empty)
                    continue;
                await createNotification({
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
                    entityId: maintenanceDoc.id,
                    actions: [
                        { label: "View Maintenance", action: "navigate", url: `/maintenance?id=${maintenanceDoc.id}` },
                        { label: "Mark Complete", action: "complete", data: { maintenanceId: maintenanceDoc.id } },
                    ],
                    emailData: {
                        template: isOverdue ? "maintenance_overdue" : "maintenance_due",
                        subject: `${isOverdue ? "Overdue" : "Upcoming"}: ${maintenance.title}`,
                        data: {
                            maintenanceTitle: maintenance.title,
                            daysUntil: Math.abs(daysUntil),
                            isOverdue,
                            dueDate: nextDueDate.toISOString(),
                        },
                    },
                    pushData: {
                        title: isOverdue ? "Maintenance Overdue" : "Maintenance Due",
                        body: `"${maintenance.title}" ${isOverdue ? "is overdue" : `due in ${daysUntil} days`}`,
                        imageUrl: null,
                        clickAction: `/maintenance?id=${maintenanceDoc.id}`,
                        data: { maintenanceId: maintenanceDoc.id, type: isOverdue ? "maintenance_overdue" : "maintenance_due" },
                    },
                    groupKey: `maintenance_${maintenanceDoc.id}`,
                });
            }
        }
    }
    functions.logger.info("Maintenance check completed");
    return null;
});
/**
 * Scheduled: Process notification queue (runs every minute)
 */
exports.processNotificationQueue = functions.pubsub
    .schedule("* * * * *") // Every minute
    .timeZone("UTC")
    .onRun(async () => {
    const instanceId = `instance_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const lockTimeout = 5 * 60 * 1000; // 5 minutes
    functions.logger.info(`Processing notification queue (${instanceId})...`);
    const now = admin.firestore.Timestamp.now();
    const lockExpiry = admin.firestore.Timestamp.fromMillis(now.toMillis() - lockTimeout);
    // Get pending queue items
    const queueSnapshot = await db
        .collection("notificationQueue")
        .where("status", "in", ["pending", "retry"])
        .where("lockedAt", "<", lockExpiry)
        .orderBy("lockedAt")
        .orderBy("priority", "desc")
        .limit(50)
        .get();
    for (const queueDoc of queueSnapshot.docs) {
        const queueItem = queueDoc.data();
        // Try to acquire lock
        try {
            await db.runTransaction(async (transaction) => {
                const docRef = db.collection("notificationQueue").doc(queueDoc.id);
                const doc = await transaction.get(docRef);
                const data = doc.data();
                if (!data || data.lockedBy === instanceId) {
                    return;
                }
                // Check if lock is stale
                if (data.lockedAt && data.lockedAt.toMillis() > lockExpiry.toMillis()) {
                    throw new Error("Lock not expired");
                }
                // Acquire lock
                transaction.update(docRef, {
                    lockedBy: instanceId,
                    lockedAt: admin.firestore.FieldValue.serverTimestamp(),
                    status: "processing",
                    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
                });
            });
        }
        catch (_a) {
            // Lock acquisition failed, skip this item
            continue;
        }
        // Process the notification
        try {
            let success = false;
            switch (queueItem.channel) {
                case "in_app":
                    // In-app notifications are already created, just mark as sent
                    success = true;
                    break;
                case "email":
                    // Send email via SendGrid
                    success = await sendEmailNotification(queueItem);
                    break;
                case "push":
                    // Send push notification via FCM
                    success = await sendPushNotification(queueItem);
                    break;
            }
            if (success) {
                // Mark as completed
                await db.collection("notificationQueue").doc(queueDoc.id).update({
                    status: "completed",
                    completedAt: admin.firestore.FieldValue.serverTimestamp(),
                    lockedBy: null,
                    lockedAt: null,
                    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
                });
                // Update notification's deliveredVia
                await db
                    .collection("users")
                    .doc(queueItem.userId)
                    .collection("notifications")
                    .doc(queueItem.notificationId)
                    .update({
                    deliveredVia: admin.firestore.FieldValue.arrayUnion(queueItem.channel),
                    status: "sent",
                    sentAt: admin.firestore.FieldValue.serverTimestamp(),
                    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
                });
            }
        }
        catch (error) {
            const errorMessage = error instanceof Error ? error.message : "Unknown error";
            const attempts = queueItem.attempts + 1;
            const maxAttempts = queueItem.maxAttempts || 3;
            // Update with error
            await db.collection("notificationQueue").doc(queueDoc.id).update({
                status: attempts >= maxAttempts ? "failed" : "retry",
                attempts,
                lastError: errorMessage,
                errorHistory: admin.firestore.FieldValue.arrayUnion({
                    timestamp: admin.firestore.FieldValue.serverTimestamp(),
                    error: errorMessage,
                    attempt: attempts,
                }),
                nextAttemptAt: attempts < maxAttempts
                    ? admin.firestore.Timestamp.fromMillis(now.toMillis() + Math.pow(2, attempts) * 60 * 1000)
                    : null,
                lockedBy: null,
                lockedAt: null,
                updatedAt: admin.firestore.FieldValue.serverTimestamp(),
            });
            functions.logger.error(`Failed to process notification ${queueDoc.id}:`, errorMessage);
        }
    }
    functions.logger.info("Queue processing completed");
    return null;
});
/**
 * Send email notification via SendGrid
 * Configure SENDGRID_API_KEY in Firebase Functions config
 */
async function sendEmailNotification(queueItem) {
    var _a, _b, _c;
    const { userEmail, notificationId, userId } = queueItem;
    if (!userEmail) {
        functions.logger.warn(`No email address for user ${userId}`);
        return false;
    }
    // Get the notification data
    const notificationDoc = await db
        .collection("users")
        .doc(userId)
        .collection("notifications")
        .doc(notificationId)
        .get();
    const notification = notificationDoc.data();
    if (!notification || !notification.emailData) {
        return false;
    }
    // Get SendGrid API key from environment
    const sendgridApiKey = (_a = functions.config().sendgrid) === null || _a === void 0 ? void 0 : _a.api_key;
    if (!sendgridApiKey) {
        functions.logger.warn("SendGrid API key not configured");
        // Return true to mark as completed in dev environment
        return process.env.FUNCTIONS_EMULATOR === "true";
    }
    // Dynamic import for SendGrid (add @sendgrid/mail to package.json)
    try {
        const sgMail = await Promise.resolve().then(() => require("@sendgrid/mail"));
        sgMail.setApiKey(sendgridApiKey);
        const msg = {
            to: userEmail,
            from: ((_b = functions.config().sendgrid) === null || _b === void 0 ? void 0 : _b.from_email) || "noreply@homestead.app",
            subject: notification.emailData.subject,
            templateId: getEmailTemplateId(notification.emailData.template),
            dynamicTemplateData: Object.assign(Object.assign({}, notification.emailData.data), { unsubscribeUrl: `${((_c = functions.config().app) === null || _c === void 0 ? void 0 : _c.url) || "https://homestead.app"}/unsubscribe` }),
        };
        await sgMail.send(msg);
        functions.logger.info(`Email sent to ${userEmail} for notification ${notificationId}`);
        return true;
    }
    catch (error) {
        functions.logger.error("SendGrid error:", error);
        throw error;
    }
}
/**
 * Get SendGrid template ID for notification type
 */
function getEmailTemplateId(template) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m;
    // Map notification templates to SendGrid template IDs
    // Configure these in Firebase Functions config or use environment variables
    const templateMap = {
        task_overdue: ((_b = (_a = functions.config().sendgrid) === null || _a === void 0 ? void 0 : _a.templates) === null || _b === void 0 ? void 0 : _b.task_overdue) || "d-placeholder-task-overdue",
        event_reminder: ((_d = (_c = functions.config().sendgrid) === null || _c === void 0 ? void 0 : _c.templates) === null || _d === void 0 ? void 0 : _d.event_reminder) || "d-placeholder-event-reminder",
        warranty_expiring: ((_f = (_e = functions.config().sendgrid) === null || _e === void 0 ? void 0 : _e.templates) === null || _f === void 0 ? void 0 : _f.warranty_expiring) || "d-placeholder-warranty",
        maintenance_due: ((_h = (_g = functions.config().sendgrid) === null || _g === void 0 ? void 0 : _g.templates) === null || _h === void 0 ? void 0 : _h.maintenance_due) || "d-placeholder-maintenance-due",
        maintenance_overdue: ((_k = (_j = functions.config().sendgrid) === null || _j === void 0 ? void 0 : _j.templates) === null || _k === void 0 ? void 0 : _k.maintenance_overdue) || "d-placeholder-maintenance-overdue",
        document_expiring: ((_m = (_l = functions.config().sendgrid) === null || _l === void 0 ? void 0 : _l.templates) === null || _m === void 0 ? void 0 : _m.document_expiring) || "d-placeholder-document",
    };
    return templateMap[template] || templateMap.task_overdue;
}
/**
 * Send push notification via FCM
 */
async function sendPushNotification(queueItem) {
    const { userFcmTokens, notificationId, userId } = queueItem;
    if (!userFcmTokens || userFcmTokens.length === 0) {
        functions.logger.warn(`No FCM tokens for user ${userId}`);
        return true; // Mark as success since user has no registered devices
    }
    // Get the notification data
    const notificationDoc = await db
        .collection("users")
        .doc(userId)
        .collection("notifications")
        .doc(notificationId)
        .get();
    const notification = notificationDoc.data();
    if (!notification || !notification.pushData) {
        return false;
    }
    const message = {
        tokens: userFcmTokens,
        notification: {
            title: notification.pushData.title,
            body: notification.pushData.body,
            imageUrl: notification.pushData.imageUrl || undefined,
        },
        data: Object.assign(Object.assign({}, notification.pushData.data), { notificationId, clickAction: notification.pushData.clickAction || "/" }),
        webpush: {
            fcmOptions: {
                link: notification.pushData.clickAction || "/",
            },
        },
    };
    try {
        const response = await admin.messaging().sendEachForMulticast(message);
        // Remove invalid tokens
        const tokensToRemove = [];
        response.responses.forEach((resp, idx) => {
            var _a;
            if (!resp.success) {
                const errorCode = (_a = resp.error) === null || _a === void 0 ? void 0 : _a.code;
                if (errorCode === "messaging/invalid-registration-token" ||
                    errorCode === "messaging/registration-token-not-registered") {
                    tokensToRemove.push(userFcmTokens[idx]);
                }
            }
        });
        if (tokensToRemove.length > 0) {
            await db
                .collection("users")
                .doc(userId)
                .update({
                fcmTokens: admin.firestore.FieldValue.arrayRemove(...tokensToRemove),
            });
        }
        functions.logger.info(`Push sent to ${response.successCount}/${userFcmTokens.length} devices for notification ${notificationId}`);
        return response.successCount > 0;
    }
    catch (error) {
        functions.logger.error("FCM error:", error);
        throw error;
    }
}
/**
 * Scheduled: Clean up old notifications (runs daily at 3 AM UTC)
 */
exports.cleanupOldNotifications = functions.pubsub
    .schedule("0 3 * * *") // Daily at 3 AM UTC
    .timeZone("UTC")
    .onRun(async () => {
    functions.logger.info("Cleaning up old notifications...");
    const thirtyDaysAgo = admin.firestore.Timestamp.fromMillis(Date.now() - 30 * 24 * 60 * 60 * 1000);
    // Clean up old queue items
    const oldQueueSnapshot = await db
        .collection("notificationQueue")
        .where("status", "in", ["completed", "failed"])
        .where("createdAt", "<", thirtyDaysAgo)
        .limit(500)
        .get();
    const queueBatch = db.batch();
    for (const doc of oldQueueSnapshot.docs) {
        queueBatch.delete(doc.ref);
    }
    await queueBatch.commit();
    functions.logger.info(`Cleaned up ${oldQueueSnapshot.size} old queue items`);
    // Clean up dismissed notifications older than 30 days
    const usersSnapshot = await db.collection("users").get();
    let deletedCount = 0;
    for (const userDoc of usersSnapshot.docs) {
        const oldNotificationsSnapshot = await db
            .collection("users")
            .doc(userDoc.id)
            .collection("notifications")
            .where("status", "==", "dismissed")
            .where("dismissedAt", "<", thirtyDaysAgo)
            .limit(100)
            .get();
        const notificationBatch = db.batch();
        for (const doc of oldNotificationsSnapshot.docs) {
            notificationBatch.delete(doc.ref);
            deletedCount++;
        }
        await notificationBatch.commit();
    }
    functions.logger.info(`Cleaned up ${deletedCount} old dismissed notifications`);
    return null;
});
// ============================================
// Household Management Functions
// ============================================
/**
 * Trigger: When a new invitation is created
 * Sends email notification to the invitee
 */
exports.onInvitationCreated = functions.firestore
    .document("households/{householdId}/invitations/{invitationId}")
    .onCreate(async (snapshot, context) => {
    var _a, _b, _c, _d, _e, _f, _g;
    const invitation = snapshot.data();
    const { householdId, invitationId } = context.params;
    functions.logger.info(`New invitation created: ${invitationId} for ${invitation.email}`);
    // Check if user already exists
    const existingUserQuery = await db
        .collection("users")
        .where("email", "==", invitation.email.toLowerCase())
        .limit(1)
        .get();
    const existingUser = existingUserQuery.docs[0];
    if (existingUser) {
        // Create in-app notification for existing user
        await createNotification({
            userId: existingUser.id,
            householdId,
            type: "household_invite",
            title: "Household Invitation",
            body: `${invitation.invitedByName} invited you to join "${invitation.householdName}"`,
            icon: "home",
            priority: "high",
            channels: ["in_app", "email"],
            entityType: "household",
            entityId: householdId,
            actions: [
                { label: "Accept", action: "navigate", url: `/invitations?accept=${invitationId}&household=${householdId}` },
                { label: "Decline", action: "navigate", url: `/invitations?decline=${invitationId}&household=${householdId}` },
            ],
            emailData: {
                template: "household_invite_existing",
                subject: `You're invited to join ${invitation.householdName}`,
                data: {
                    householdName: invitation.householdName,
                    invitedByName: invitation.invitedByName,
                    role: invitation.role,
                    message: invitation.message,
                    acceptUrl: `${((_a = functions.config().app) === null || _a === void 0 ? void 0 : _a.url) || "https://homestead.app"}/invitations?accept=${invitationId}&household=${householdId}`,
                },
            },
            pushData: {
                title: "Household Invitation",
                body: `${invitation.invitedByName} invited you to join "${invitation.householdName}"`,
                imageUrl: null,
                clickAction: `/invitations?accept=${invitationId}&household=${householdId}`,
                data: { householdId, invitationId, type: "household_invite" },
            },
            groupKey: `household_invite_${householdId}`,
        });
    }
    else {
        // Send invitation email to new user
        const sendgridApiKey = (_b = functions.config().sendgrid) === null || _b === void 0 ? void 0 : _b.api_key;
        if (sendgridApiKey) {
            try {
                const sgMail = await Promise.resolve().then(() => require("@sendgrid/mail"));
                sgMail.setApiKey(sendgridApiKey);
                const signupUrl = `${((_c = functions.config().app) === null || _c === void 0 ? void 0 : _c.url) || "https://homestead.app"}/signup?invite=${invitationId}&household=${householdId}&email=${encodeURIComponent(invitation.email)}`;
                await sgMail.send({
                    to: invitation.email,
                    from: ((_d = functions.config().sendgrid) === null || _d === void 0 ? void 0 : _d.from_email) || "noreply@homestead.app",
                    subject: `You're invited to join ${invitation.householdName} on Homestead`,
                    templateId: ((_f = (_e = functions.config().sendgrid) === null || _e === void 0 ? void 0 : _e.templates) === null || _f === void 0 ? void 0 : _f.household_invite_new) || "d-placeholder-invite-new",
                    dynamicTemplateData: {
                        householdName: invitation.householdName,
                        invitedByName: invitation.invitedByName,
                        role: invitation.role,
                        message: invitation.message,
                        signupUrl,
                        unsubscribeUrl: `${((_g = functions.config().app) === null || _g === void 0 ? void 0 : _g.url) || "https://homestead.app"}/unsubscribe`,
                    },
                });
                functions.logger.info(`Invitation email sent to ${invitation.email}`);
            }
            catch (error) {
                functions.logger.error("Failed to send invitation email:", error);
            }
        }
    }
    return null;
});
/**
 * Trigger: When an invitation is accepted
 * Sends notification to household members
 */
exports.onMemberJoined = functions.firestore
    .document("households/{householdId}/invitations/{invitationId}")
    .onUpdate(async (change, context) => {
    const before = change.before.data();
    const after = change.after.data();
    const { householdId } = context.params;
    // Only process when status changes to "accepted"
    if (before.status === "pending" && after.status === "accepted") {
        functions.logger.info(`Invitation accepted for household ${householdId}`);
        // Get household details
        const householdDoc = await db.collection("households").doc(householdId).get();
        const household = householdDoc.data();
        if (!household)
            return null;
        // Notify all existing members (except the new member)
        for (const memberId of household.memberIds) {
            // Skip the new member
            const memberQuery = await db
                .collection("users")
                .where("email", "==", after.email.toLowerCase())
                .limit(1)
                .get();
            if (!memberQuery.empty && memberQuery.docs[0].id === memberId) {
                continue;
            }
            await createNotification({
                userId: memberId,
                householdId,
                type: "member_joined",
                title: "New Member Joined",
                body: `${after.email} has joined "${household.name}" as ${after.role}`,
                icon: "user-plus",
                priority: "normal",
                channels: ["in_app"],
                entityType: "household",
                entityId: householdId,
                actions: [
                    { label: "View Members", action: "navigate", url: "/members" },
                ],
                emailData: null,
                pushData: null,
                groupKey: `member_joined_${householdId}`,
            });
        }
    }
    return null;
});
/**
 * Scheduled: Clean up expired invitations (runs daily at 2 AM UTC)
 */
exports.cleanupExpiredInvitations = functions.pubsub
    .schedule("0 2 * * *") // Daily at 2 AM UTC
    .timeZone("UTC")
    .onRun(async () => {
    functions.logger.info("Cleaning up expired invitations...");
    const now = admin.firestore.Timestamp.now();
    const householdsSnapshot = await db.collection("households").get();
    let cleanedCount = 0;
    for (const householdDoc of householdsSnapshot.docs) {
        const expiredInvitationsSnapshot = await db
            .collection("households")
            .doc(householdDoc.id)
            .collection("invitations")
            .where("status", "==", "pending")
            .where("expiresAt", "<", now)
            .limit(100)
            .get();
        const batch = db.batch();
        for (const invitationDoc of expiredInvitationsSnapshot.docs) {
            batch.update(invitationDoc.ref, {
                status: "expired",
                updatedAt: admin.firestore.FieldValue.serverTimestamp(),
            });
            cleanedCount++;
        }
        await batch.commit();
    }
    functions.logger.info(`Marked ${cleanedCount} invitations as expired`);
    return null;
});
/**
 * Trigger: When a member is removed from household
 * Cleans up their data access
 */
exports.onMemberRemoved = functions.firestore
    .document("households/{householdId}")
    .onUpdate(async (change, context) => {
    var _a;
    const before = change.before.data();
    const after = change.after.data();
    const { householdId } = context.params;
    if (!before || !after)
        return null;
    // Find removed members
    const beforeMemberIds = new Set(before.memberIds || []);
    const afterMemberIds = new Set(after.memberIds || []);
    const removedMemberIds = [...beforeMemberIds].filter((id) => !afterMemberIds.has(id));
    if (removedMemberIds.length === 0)
        return null;
    functions.logger.info(`Members removed from household ${householdId}:`, removedMemberIds);
    // Clean up removed members' household references
    const batch = db.batch();
    for (const memberId of removedMemberIds) {
        const userRef = db.collection("users").doc(memberId);
        const userDoc = await userRef.get();
        if (userDoc.exists) {
            const userData = userDoc.data();
            if ((_a = userData === null || userData === void 0 ? void 0 : userData.households) === null || _a === void 0 ? void 0 : _a[householdId]) {
                const updatedHouseholds = Object.assign({}, userData.households);
                delete updatedHouseholds[householdId];
                batch.update(userRef, Object.assign(Object.assign({ households: updatedHouseholds }, (userData.defaultHouseholdId === householdId
                    ? { defaultHouseholdId: null }
                    : {})), { updatedAt: admin.firestore.FieldValue.serverTimestamp() }));
            }
        }
    }
    await batch.commit();
    return null;
});
//# sourceMappingURL=index.js.map