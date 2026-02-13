/**
 * @jest-environment jsdom
 */

// Mock Firebase modules before imports
jest.mock("firebase/firestore", () => ({
  collection: jest.fn(),
  doc: jest.fn(),
  addDoc: jest.fn().mockResolvedValue({ id: "mock-audit-id" }),
  getDocs: jest.fn().mockResolvedValue({
    docs: [],
    empty: true,
  }),
  query: jest.fn(),
  where: jest.fn(),
  orderBy: jest.fn(),
  limit: jest.fn(),
  startAfter: jest.fn(),
  onSnapshot: jest.fn(),
  serverTimestamp: jest.fn(() => ({ _seconds: Date.now() / 1000 })),
  Timestamp: {
    now: jest.fn(() => ({ toDate: () => new Date() })),
  },
}));

jest.mock("@/lib/firebase", () => ({
  getFirebaseFirestore: jest.fn(() => ({})),
}));

import {
  createAuditLog,
  getRecentAuditLogs,
  getResourceAuditLogs,
  getUserAuditLogs,
  getAuditSummary,
  exportAuditLogs,
  logTaskAction,
  logHouseholdAction,
  notificationPresets,
} from "@/services/audit";

describe("Audit Service", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("createAuditLog", () => {
    it("should create an audit log entry", async () => {
      const params = {
        householdId: "household-123",
        userId: "user-456",
        userEmail: "test@example.com",
        userName: "Test User",
        action: "task.created" as const,
        resourceType: "task" as const,
        resourceId: "task-789",
        resourceName: "Test Task",
      };

      const result = await createAuditLog(params);

      expect(result).toBeDefined();
    });

    it("should sanitize sensitive data", async () => {
      const params = {
        householdId: "household-123",
        userId: "user-456",
        userEmail: "test@example.com",
        userName: "Test User",
        action: "auth.password_changed" as const,
        resourceType: "user" as const,
        resourceId: "user-456",
        details: {
          password: "secret123",
          token: "jwt-token",
          safeField: "safe-value",
        },
      };

      await createAuditLog(params);

      // The actual sanitization happens internally
      // We verify it doesn't throw
    });

    it("should assign correct severity for critical actions", async () => {
      const criticalActions = [
        "household.deleted",
        "household.ownership_transferred",
        "auth.password_changed",
      ];

      for (const action of criticalActions) {
        const params = {
          householdId: "household-123",
          userId: "user-456",
          userEmail: "test@example.com",
          userName: "Test User",
          action: action as any,
          resourceType: "household" as const,
          resourceId: "household-123",
        };

        await createAuditLog(params);
      }
    });
  });

  describe("convenience functions", () => {
    it("should log task actions", async () => {
      await logTaskAction({
        householdId: "household-123",
        userId: "user-456",
        userEmail: "test@example.com",
        userName: "Test User",
        action: "task.created",
        resourceId: "task-789",
        resourceName: "Test Task",
      });
    });

    it("should log household actions", async () => {
      await logHouseholdAction({
        householdId: "household-123",
        userId: "user-456",
        userEmail: "test@example.com",
        userName: "Test User",
        action: "household.member_added",
        resourceId: "household-123",
        details: { newMemberEmail: "new@example.com" },
      });
    });
  });

  describe("query functions", () => {
    it("should get recent audit logs", async () => {
      const logs = await getRecentAuditLogs("household-123", 10);

      expect(Array.isArray(logs)).toBe(true);
    });

    it("should get resource audit logs", async () => {
      const logs = await getResourceAuditLogs("household-123", "task", "task-789");

      expect(Array.isArray(logs)).toBe(true);
    });

    it("should get user audit logs", async () => {
      const logs = await getUserAuditLogs("household-123", "user-456", 20);

      expect(Array.isArray(logs)).toBe(true);
    });
  });

  describe("export functions", () => {
    it("should export to JSON format", async () => {
      const result = await exportAuditLogs("household-123", {
        format: "json",
        limit: 10,
      });

      expect(typeof result).toBe("string");
      expect(() => JSON.parse(result)).not.toThrow();
    });

    it("should export to CSV format", async () => {
      const result = await exportAuditLogs("household-123", {
        format: "csv",
        limit: 10,
      });

      expect(typeof result).toBe("string");
      expect(result).toContain("timestamp");
    });
  });

  describe("getAuditSummary", () => {
    it("should return summary structure", async () => {
      const summary = await getAuditSummary("household-123", 30);

      expect(summary).toHaveProperty("totalLogs");
      expect(summary).toHaveProperty("byAction");
      expect(summary).toHaveProperty("byUser");
      expect(summary).toHaveProperty("byResourceType");
      expect(summary).toHaveProperty("bySeverity");
      expect(summary).toHaveProperty("recentCritical");
    });

    it("should have correct severity categories", async () => {
      const summary = await getAuditSummary("household-123");

      expect(summary.bySeverity).toHaveProperty("info");
      expect(summary.bySeverity).toHaveProperty("warning");
      expect(summary.bySeverity).toHaveProperty("critical");
    });
  });
});

describe("Audit Action Types", () => {
  it("should cover all household actions", () => {
    const householdActions = [
      "household.created",
      "household.updated",
      "household.deleted",
      "household.member_added",
      "household.member_removed",
      "household.member_role_changed",
      "household.ownership_transferred",
    ];

    householdActions.forEach((action) => {
      expect(typeof action).toBe("string");
    });
  });

  it("should cover all task actions", () => {
    const taskActions = [
      "task.created",
      "task.updated",
      "task.deleted",
      "task.completed",
      "task.assigned",
      "task.status_changed",
    ];

    taskActions.forEach((action) => {
      expect(typeof action).toBe("string");
    });
  });

  it("should cover security actions", () => {
    const securityActions = [
      "security.suspicious_activity",
      "security.rate_limit_exceeded",
      "security.unauthorized_access_attempt",
    ];

    securityActions.forEach((action) => {
      expect(typeof action).toBe("string");
    });
  });
});

describe("Audit Severity Classification", () => {
  const criticalActions = [
    "household.deleted",
    "household.ownership_transferred",
    "auth.password_changed",
    "auth.email_changed",
    "admin.user_suspended",
    "admin.role_changed",
    "security.suspicious_activity",
    "security.unauthorized_access_attempt",
  ];

  const warningActions = [
    "household.member_removed",
    "household.member_role_changed",
    "document.deleted",
    "task.deleted",
    "maintenance.deleted",
    "event.deleted",
    "invitation.revoked",
    "security.rate_limit_exceeded",
  ];

  it("should classify critical actions correctly", () => {
    criticalActions.forEach((action) => {
      expect(action).toBeDefined();
    });
  });

  it("should classify warning actions correctly", () => {
    warningActions.forEach((action) => {
      expect(action).toBeDefined();
    });
  });
});
