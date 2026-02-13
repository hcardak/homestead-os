import {
  createDocument,
  queryDocuments,
  queryDocumentsPaginated,
  subscribeToCollection,
  FirestoreDocument,
  PaginatedResult,
  Timestamp,
} from "./firestore";
import { Unsubscribe } from "firebase/firestore";

// ============================================
// Types
// ============================================

export type AuditAction =
  // Household actions
  | "household.created"
  | "household.updated"
  | "household.deleted"
  | "household.member_added"
  | "household.member_removed"
  | "household.member_role_changed"
  | "household.ownership_transferred"
  // Task actions
  | "task.created"
  | "task.updated"
  | "task.deleted"
  | "task.completed"
  | "task.assigned"
  | "task.status_changed"
  // Document actions
  | "document.created"
  | "document.updated"
  | "document.deleted"
  | "document.downloaded"
  // Maintenance actions
  | "maintenance.created"
  | "maintenance.updated"
  | "maintenance.deleted"
  | "maintenance.completed"
  // Event actions
  | "event.created"
  | "event.updated"
  | "event.deleted"
  // Auth actions
  | "auth.login"
  | "auth.logout"
  | "auth.password_changed"
  | "auth.email_changed"
  | "auth.profile_updated"
  // Invitation actions
  | "invitation.sent"
  | "invitation.accepted"
  | "invitation.declined"
  | "invitation.revoked"
  // Settings actions
  | "settings.updated"
  | "settings.notification_preferences_changed"
  // Admin actions
  | "admin.user_suspended"
  | "admin.user_activated"
  | "admin.role_changed"
  | "admin.data_exported"
  // Security events
  | "security.suspicious_activity"
  | "security.rate_limit_exceeded"
  | "security.unauthorized_access_attempt";

export type ResourceType =
  | "household"
  | "task"
  | "document"
  | "maintenance"
  | "event"
  | "user"
  | "invitation"
  | "settings";

export type AuditSeverity = "info" | "warning" | "critical";

export interface AuditLogEntry extends FirestoreDocument {
  householdId: string;
  userId: string;
  userEmail: string;
  userName: string;
  action: AuditAction;
  resourceType: ResourceType;
  resourceId: string;
  resourceName?: string;
  severity: AuditSeverity;
  details?: Record<string, unknown>;
  previousValue?: Record<string, unknown>;
  newValue?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
  timestamp: Timestamp;
  metadata?: {
    sessionId?: string;
    requestId?: string;
    correlationId?: string;
  };
}

export interface CreateAuditLogParams {
  householdId: string;
  userId: string;
  userEmail: string;
  userName: string;
  action: AuditAction;
  resourceType: ResourceType;
  resourceId: string;
  resourceName?: string;
  details?: Record<string, unknown>;
  previousValue?: Record<string, unknown>;
  newValue?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
  metadata?: AuditLogEntry["metadata"];
}

export interface AuditLogFilter {
  action?: AuditAction;
  resourceType?: ResourceType;
  userId?: string;
  severity?: AuditSeverity;
  startDate?: Date;
  endDate?: Date;
}

// ============================================
// Helpers
// ============================================

function getAuditCollectionPath(householdId: string): string {
  return `households/${householdId}/audit_logs`;
}

function getSeverityForAction(action: AuditAction): AuditSeverity {
  const criticalActions: AuditAction[] = [
    "household.deleted",
    "household.ownership_transferred",
    "auth.password_changed",
    "auth.email_changed",
    "admin.user_suspended",
    "admin.role_changed",
    "security.suspicious_activity",
    "security.unauthorized_access_attempt",
  ];

  const warningActions: AuditAction[] = [
    "household.member_removed",
    "household.member_role_changed",
    "document.deleted",
    "task.deleted",
    "maintenance.deleted",
    "event.deleted",
    "invitation.revoked",
    "security.rate_limit_exceeded",
  ];

  if (criticalActions.includes(action)) return "critical";
  if (warningActions.includes(action)) return "warning";
  return "info";
}

function sanitizeDetails(
  details: Record<string, unknown> | undefined
): Record<string, unknown> | undefined {
  if (!details) return undefined;

  // Remove sensitive fields
  const sensitiveFields = [
    "password",
    "token",
    "secret",
    "apiKey",
    "accessToken",
    "refreshToken",
    "creditCard",
    "ssn",
  ];

  const sanitized = { ...details };
  for (const field of sensitiveFields) {
    if (field in sanitized) {
      sanitized[field] = "[REDACTED]";
    }
  }

  return sanitized;
}

// ============================================
// CRUD Operations
// ============================================

/**
 * Create an audit log entry
 */
export async function createAuditLog(
  params: CreateAuditLogParams
): Promise<string> {
  const {
    householdId,
    action,
    details,
    previousValue,
    newValue,
    ...rest
  } = params;

  const entry: Omit<AuditLogEntry, "id" | "createdAt" | "updatedAt" | "timestamp"> & {
    timestamp: ReturnType<typeof import("firebase/firestore").serverTimestamp>;
  } = {
    ...rest,
    householdId,
    action,
    severity: getSeverityForAction(action),
    details: sanitizeDetails(details),
    previousValue: sanitizeDetails(previousValue),
    newValue: sanitizeDetails(newValue),
    timestamp: require("firebase/firestore").serverTimestamp(),
  };

  const collectionPath = getAuditCollectionPath(householdId);
  return createDocument(collectionPath, entry);
}

/**
 * Get audit logs for a household
 */
export async function getAuditLogs(
  householdId: string,
  filter: AuditLogFilter = {},
  pageSize: number = 50
): Promise<PaginatedResult<AuditLogEntry>> {
  const collectionPath = getAuditCollectionPath(householdId);

  const whereConditions: Array<{
    field: string;
    operator: "==" | "in" | ">=" | "<=";
    value: unknown;
  }> = [];

  if (filter.action) {
    whereConditions.push({
      field: "action",
      operator: "==",
      value: filter.action,
    });
  }

  if (filter.resourceType) {
    whereConditions.push({
      field: "resourceType",
      operator: "==",
      value: filter.resourceType,
    });
  }

  if (filter.userId) {
    whereConditions.push({
      field: "userId",
      operator: "==",
      value: filter.userId,
    });
  }

  if (filter.severity) {
    whereConditions.push({
      field: "severity",
      operator: "==",
      value: filter.severity,
    });
  }

  return queryDocumentsPaginated<AuditLogEntry>(
    collectionPath,
    {
      where: whereConditions,
      orderBy: [{ field: "timestamp", direction: "desc" }],
    },
    pageSize
  );
}

/**
 * Get recent audit logs for a household
 */
export async function getRecentAuditLogs(
  householdId: string,
  limit: number = 20
): Promise<AuditLogEntry[]> {
  const collectionPath = getAuditCollectionPath(householdId);

  return queryDocuments<AuditLogEntry>(collectionPath, {
    orderBy: [{ field: "timestamp", direction: "desc" }],
    limit,
  });
}

/**
 * Get audit logs for a specific resource
 */
export async function getResourceAuditLogs(
  householdId: string,
  resourceType: ResourceType,
  resourceId: string
): Promise<AuditLogEntry[]> {
  const collectionPath = getAuditCollectionPath(householdId);

  return queryDocuments<AuditLogEntry>(collectionPath, {
    where: [
      { field: "resourceType", operator: "==", value: resourceType },
      { field: "resourceId", operator: "==", value: resourceId },
    ],
    orderBy: [{ field: "timestamp", direction: "desc" }],
    limit: 100,
  });
}

/**
 * Get audit logs for a specific user
 */
export async function getUserAuditLogs(
  householdId: string,
  userId: string,
  limit: number = 50
): Promise<AuditLogEntry[]> {
  const collectionPath = getAuditCollectionPath(householdId);

  return queryDocuments<AuditLogEntry>(collectionPath, {
    where: [{ field: "userId", operator: "==", value: userId }],
    orderBy: [{ field: "timestamp", direction: "desc" }],
    limit,
  });
}

/**
 * Subscribe to audit logs in real-time
 */
export function subscribeToAuditLogs(
  householdId: string,
  callback: (logs: AuditLogEntry[]) => void,
  filter: AuditLogFilter = {},
  limit: number = 20,
  onError?: (error: Error) => void
): Unsubscribe {
  const collectionPath = getAuditCollectionPath(householdId);

  const whereConditions: Array<{
    field: string;
    operator: "==" | "in" | ">=" | "<=";
    value: unknown;
  }> = [];

  if (filter.action) {
    whereConditions.push({
      field: "action",
      operator: "==",
      value: filter.action,
    });
  }

  if (filter.resourceType) {
    whereConditions.push({
      field: "resourceType",
      operator: "==",
      value: filter.resourceType,
    });
  }

  if (filter.severity) {
    whereConditions.push({
      field: "severity",
      operator: "==",
      value: filter.severity,
    });
  }

  return subscribeToCollection<AuditLogEntry>(
    collectionPath,
    callback,
    {
      where: whereConditions,
      orderBy: [{ field: "timestamp", direction: "desc" }],
      limit,
    },
    onError
  );
}

// ============================================
// Convenience Functions
// ============================================

/**
 * Log a household action
 */
export async function logHouseholdAction(
  params: Omit<CreateAuditLogParams, "resourceType"> & {
    action: Extract<AuditAction, `household.${string}`>;
  }
): Promise<string> {
  return createAuditLog({
    ...params,
    resourceType: "household",
  });
}

/**
 * Log a task action
 */
export async function logTaskAction(
  params: Omit<CreateAuditLogParams, "resourceType"> & {
    action: Extract<AuditAction, `task.${string}`>;
  }
): Promise<string> {
  return createAuditLog({
    ...params,
    resourceType: "task",
  });
}

/**
 * Log a document action
 */
export async function logDocumentAction(
  params: Omit<CreateAuditLogParams, "resourceType"> & {
    action: Extract<AuditAction, `document.${string}`>;
  }
): Promise<string> {
  return createAuditLog({
    ...params,
    resourceType: "document",
  });
}

/**
 * Log a maintenance action
 */
export async function logMaintenanceAction(
  params: Omit<CreateAuditLogParams, "resourceType"> & {
    action: Extract<AuditAction, `maintenance.${string}`>;
  }
): Promise<string> {
  return createAuditLog({
    ...params,
    resourceType: "maintenance",
  });
}

/**
 * Log an event action
 */
export async function logEventAction(
  params: Omit<CreateAuditLogParams, "resourceType"> & {
    action: Extract<AuditAction, `event.${string}`>;
  }
): Promise<string> {
  return createAuditLog({
    ...params,
    resourceType: "event",
  });
}

/**
 * Log an auth action
 */
export async function logAuthAction(
  params: Omit<CreateAuditLogParams, "resourceType"> & {
    action: Extract<AuditAction, `auth.${string}`>;
  }
): Promise<string> {
  return createAuditLog({
    ...params,
    resourceType: "user",
  });
}

/**
 * Log a security event
 */
export async function logSecurityEvent(
  params: Omit<CreateAuditLogParams, "resourceType"> & {
    action: Extract<AuditAction, `security.${string}`>;
  }
): Promise<string> {
  return createAuditLog({
    ...params,
    resourceType: "user",
  });
}

// ============================================
// Audit Log Analytics
// ============================================

export interface AuditSummary {
  totalLogs: number;
  byAction: Record<string, number>;
  byUser: Record<string, number>;
  byResourceType: Record<string, number>;
  bySeverity: Record<AuditSeverity, number>;
  recentCritical: AuditLogEntry[];
}

/**
 * Get audit summary for a household
 */
export async function getAuditSummary(
  householdId: string,
  daysBack: number = 30
): Promise<AuditSummary> {
  const collectionPath = getAuditCollectionPath(householdId);
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - daysBack);

  // Get all logs for the period
  const logs = await queryDocuments<AuditLogEntry>(collectionPath, {
    orderBy: [{ field: "timestamp", direction: "desc" }],
    limit: 1000,
  });

  // Calculate summary
  const byAction: Record<string, number> = {};
  const byUser: Record<string, number> = {};
  const byResourceType: Record<string, number> = {};
  const bySeverity: Record<AuditSeverity, number> = {
    info: 0,
    warning: 0,
    critical: 0,
  };
  const recentCritical: AuditLogEntry[] = [];

  for (const log of logs) {
    byAction[log.action] = (byAction[log.action] || 0) + 1;
    byUser[log.userId] = (byUser[log.userId] || 0) + 1;
    byResourceType[log.resourceType] = (byResourceType[log.resourceType] || 0) + 1;
    bySeverity[log.severity]++;

    if (log.severity === "critical" && recentCritical.length < 10) {
      recentCritical.push(log);
    }
  }

  return {
    totalLogs: logs.length,
    byAction,
    byUser,
    byResourceType,
    bySeverity,
    recentCritical,
  };
}

// ============================================
// Audit Log Export
// ============================================

export interface ExportOptions {
  format: "json" | "csv";
  filter?: AuditLogFilter;
  limit?: number;
}

/**
 * Export audit logs
 */
export async function exportAuditLogs(
  householdId: string,
  options: ExportOptions
): Promise<string> {
  const { data } = await getAuditLogs(
    householdId,
    options.filter,
    options.limit || 1000
  );

  if (options.format === "json") {
    return JSON.stringify(data, null, 2);
  }

  // CSV format
  const headers = [
    "timestamp",
    "action",
    "resourceType",
    "resourceId",
    "resourceName",
    "userId",
    "userName",
    "userEmail",
    "severity",
    "details",
  ];

  const rows = data.map((log) => [
    log.timestamp?.toDate?.()?.toISOString() || "",
    log.action,
    log.resourceType,
    log.resourceId,
    log.resourceName || "",
    log.userId,
    log.userName,
    log.userEmail,
    log.severity,
    JSON.stringify(log.details || {}),
  ]);

  const csvContent = [
    headers.join(","),
    ...rows.map((row) =>
      row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")
    ),
  ].join("\n");

  return csvContent;
}
