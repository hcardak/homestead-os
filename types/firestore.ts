/**
 * @fileoverview Firestore Database Schema Types
 *
 * Comprehensive TypeScript definitions for all Firestore collections
 * and documents in the Homestead application. Serves as the single
 * source of truth for data structures.
 *
 * @module types/firestore
 *
 * Collections:
 * - users - User profiles and preferences
 * - households - Household data, address, settings
 * - tasks - Task items with checklists and recurrence
 * - documents - Stored files with metadata
 * - events - Calendar events
 * - appliances - Appliance inventory
 * - maintenance - Maintenance schedules
 * - notifications - User notifications
 *
 * Sub-collections:
 * - invitations - Household member invitations
 * - activity - Activity/audit logs
 * - comments - Item comments
 *
 * Includes example documents for development/testing.
 *
 * @see ARCHITECTURE.md for collection paths and relationships
 */

import { Timestamp } from "firebase/firestore";

// ============================================
// Base Types
// ============================================

export interface BaseDocument {
  id: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// ============================================
// Users Collection
// Path: /users/{userId}
// ============================================

export type UserRole = "owner" | "admin" | "member" | "guest";

export interface User extends BaseDocument {
  // Auth Info
  email: string;
  displayName: string;
  photoURL: string | null;
  emailVerified: boolean;

  // Profile
  phone: string | null;
  timezone: string;
  locale: string;

  // Household Memberships
  // Map of householdId -> role
  households: Record<string, UserRole>;
  defaultHouseholdId: string | null;

  // Preferences
  preferences: {
    notifications: {
      email: boolean;
      push: boolean;
      taskReminders: boolean;
      maintenanceAlerts: boolean;
      eventReminders: boolean;
    };
    theme: "light" | "dark" | "system";
  };

  // System
  lastActiveAt: Timestamp;
  fcmTokens: string[]; // For push notifications
}

// Example User Document
export const exampleUser: Omit<User, "id"> = {
  email: "john@example.com",
  displayName: "John Doe",
  photoURL: "https://example.com/avatar.jpg",
  emailVerified: true,
  phone: "+1234567890",
  timezone: "America/New_York",
  locale: "en-US",
  households: {
    "household_abc123": "owner",
    "household_def456": "member",
  },
  defaultHouseholdId: "household_abc123",
  preferences: {
    notifications: {
      email: true,
      push: true,
      taskReminders: true,
      maintenanceAlerts: true,
      eventReminders: true,
    },
    theme: "system",
  },
  lastActiveAt: Timestamp.now(),
  fcmTokens: ["fcm_token_device_1", "fcm_token_device_2"],
  createdAt: Timestamp.now(),
  updatedAt: Timestamp.now(),
};

// ============================================
// Households Collection
// Path: /households/{householdId}
// ============================================

export type HouseholdType = "house" | "apartment" | "condo" | "townhouse" | "other";

export interface HouseholdMember {
  userId: string;
  role: UserRole;
  displayName: string;
  email: string;
  photoURL: string | null;
  joinedAt: Timestamp;
  invitedBy: string | null;
}

export interface HouseholdAddress {
  street: string;
  unit: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  coordinates: {
    latitude: number;
    longitude: number;
  } | null;
}

export interface Household extends BaseDocument {
  // Basic Info
  name: string;
  type: HouseholdType;
  description: string | null;
  photoURL: string | null;

  // Address
  address: HouseholdAddress;

  // Members (denormalized for quick access)
  members: Record<string, HouseholdMember>;
  memberIds: string[]; // Array for querying

  // Owner
  ownerId: string;

  // Property Details
  details: {
    bedrooms: number | null;
    bathrooms: number | null;
    squareFeet: number | null;
    yearBuilt: number | null;
    lotSize: number | null;
    parkingSpaces: number | null;
  };

  // Settings
  settings: {
    defaultTaskAssignment: "rotate" | "owner" | "unassigned";
    maintenanceReminderDays: number;
    allowGuestAccess: boolean;
  };

  // Stats (updated by Cloud Functions)
  stats: {
    totalTasks: number;
    completedTasks: number;
    pendingMaintenance: number;
    upcomingEvents: number;
  };
}

// Example Household Document
export const exampleHousehold: Omit<Household, "id"> = {
  name: "123 Main Street",
  type: "house",
  description: "Our family home",
  photoURL: "https://example.com/house.jpg",
  address: {
    street: "123 Main Street",
    unit: null,
    city: "Springfield",
    state: "IL",
    postalCode: "62701",
    country: "US",
    coordinates: {
      latitude: 39.7817,
      longitude: -89.6501,
    },
  },
  members: {
    user_123: {
      userId: "user_123",
      role: "owner",
      displayName: "John Doe",
      email: "john@example.com",
      photoURL: "https://example.com/john.jpg",
      joinedAt: Timestamp.now(),
      invitedBy: null,
    },
    user_456: {
      userId: "user_456",
      role: "member",
      displayName: "Jane Doe",
      email: "jane@example.com",
      photoURL: null,
      joinedAt: Timestamp.now(),
      invitedBy: "user_123",
    },
  },
  memberIds: ["user_123", "user_456"],
  ownerId: "user_123",
  details: {
    bedrooms: 4,
    bathrooms: 2.5,
    squareFeet: 2400,
    yearBuilt: 1995,
    lotSize: 0.25,
    parkingSpaces: 2,
  },
  settings: {
    defaultTaskAssignment: "rotate",
    maintenanceReminderDays: 7,
    allowGuestAccess: false,
  },
  stats: {
    totalTasks: 45,
    completedTasks: 38,
    pendingMaintenance: 3,
    upcomingEvents: 2,
  },
  createdAt: Timestamp.now(),
  updatedAt: Timestamp.now(),
};

// ============================================
// Tasks Collection
// Path: /households/{householdId}/tasks/{taskId}
// ============================================

export type TaskStatus = "pending" | "in_progress" | "completed" | "cancelled";
export type TaskPriority = "low" | "medium" | "high" | "urgent";
export type TaskCategory =
  | "cleaning"
  | "shopping"
  | "repairs"
  | "yard"
  | "bills"
  | "pets"
  | "other";

export type RecurrenceFrequency =
  | "daily"
  | "weekly"
  | "biweekly"
  | "monthly"
  | "quarterly"
  | "yearly";

export interface TaskRecurrence {
  frequency: RecurrenceFrequency;
  interval: number; // e.g., every 2 weeks
  daysOfWeek: number[] | null; // 0-6, Sunday = 0
  dayOfMonth: number | null;
  endDate: Timestamp | null;
  nextOccurrence: Timestamp;
}

export interface TaskChecklist {
  id: string;
  text: string;
  completed: boolean;
  completedAt: Timestamp | null;
  completedBy: string | null;
}

export interface Task extends BaseDocument {
  // Basic Info
  householdId: string;
  title: string;
  description: string | null;

  // Status & Priority
  status: TaskStatus;
  priority: TaskPriority;
  category: TaskCategory;

  // Assignment
  assigneeId: string | null;
  assigneeName: string | null;
  createdBy: string;

  // Dates
  dueDate: Timestamp | null;
  completedAt: Timestamp | null;
  completedBy: string | null;

  // Recurrence
  isRecurring: boolean;
  recurrence: TaskRecurrence | null;
  parentTaskId: string | null; // For recurring instances

  // Checklist
  checklist: TaskChecklist[];

  // Attachments
  attachments: {
    id: string;
    name: string;
    url: string;
    type: string;
    size: number;
  }[];

  // Notes & Comments
  notes: string | null;

  // Estimated time in minutes
  estimatedTime: number | null;
  actualTime: number | null;

  // Tags for filtering
  tags: string[];
}

// Example Task Document
export const exampleTask: Omit<Task, "id"> = {
  householdId: "household_abc123",
  title: "Mow the lawn",
  description: "Front and back yard, including edging",
  status: "pending",
  priority: "medium",
  category: "yard",
  assigneeId: "user_123",
  assigneeName: "John Doe",
  createdBy: "user_456",
  dueDate: Timestamp.fromDate(new Date("2024-03-15")),
  completedAt: null,
  completedBy: null,
  isRecurring: true,
  recurrence: {
    frequency: "weekly",
    interval: 1,
    daysOfWeek: [6], // Saturday
    dayOfMonth: null,
    endDate: null,
    nextOccurrence: Timestamp.fromDate(new Date("2024-03-22")),
  },
  parentTaskId: null,
  checklist: [
    {
      id: "check_1",
      text: "Mow front yard",
      completed: false,
      completedAt: null,
      completedBy: null,
    },
    {
      id: "check_2",
      text: "Mow back yard",
      completed: false,
      completedAt: null,
      completedBy: null,
    },
    {
      id: "check_3",
      text: "Edge sidewalks",
      completed: false,
      completedAt: null,
      completedBy: null,
    },
  ],
  attachments: [],
  notes: "Remember to check oil level in mower",
  estimatedTime: 90,
  actualTime: null,
  tags: ["outdoor", "weekly"],
  createdAt: Timestamp.now(),
  updatedAt: Timestamp.now(),
};

// ============================================
// Documents Collection
// Path: /households/{householdId}/documents/{documentId}
// ============================================

export type DocumentCategory =
  | "insurance"
  | "warranty"
  | "manual"
  | "receipt"
  | "contract"
  | "permit"
  | "tax"
  | "utility"
  | "other";

export interface HouseholdDocument extends BaseDocument {
  // Basic Info
  householdId: string;
  title: string;
  description: string | null;
  category: DocumentCategory;

  // File Info
  fileName: string;
  fileUrl: string;
  fileType: string; // MIME type
  fileSize: number; // bytes
  storagePath: string; // Firebase Storage path

  // Metadata
  uploadedBy: string;
  uploadedByName: string;

  // Organization
  tags: string[];
  folder: string | null;

  // Expiration (for insurance, warranties, etc.)
  expirationDate: Timestamp | null;
  reminderDate: Timestamp | null;

  // Related items
  relatedMaintenanceId: string | null;
  relatedTaskId: string | null;

  // Versioning
  version: number;
  previousVersionId: string | null;
}

// Example Document
export const exampleDocument: Omit<HouseholdDocument, "id"> = {
  householdId: "household_abc123",
  title: "Home Insurance Policy 2024",
  description: "Annual homeowners insurance policy",
  category: "insurance",
  fileName: "home_insurance_2024.pdf",
  fileUrl: "https://storage.example.com/documents/home_insurance_2024.pdf",
  fileType: "application/pdf",
  fileSize: 2458624,
  storagePath: "households/household_abc123/documents/home_insurance_2024.pdf",
  uploadedBy: "user_123",
  uploadedByName: "John Doe",
  tags: ["insurance", "annual", "important"],
  folder: "Insurance",
  expirationDate: Timestamp.fromDate(new Date("2025-01-15")),
  reminderDate: Timestamp.fromDate(new Date("2024-12-15")),
  relatedMaintenanceId: null,
  relatedTaskId: null,
  version: 1,
  previousVersionId: null,
  createdAt: Timestamp.now(),
  updatedAt: Timestamp.now(),
};

// ============================================
// Maintenance Collection
// Path: /households/{householdId}/maintenance/{maintenanceId}
// ============================================

export type MaintenanceStatus = "scheduled" | "overdue" | "completed" | "skipped";
export type MaintenanceType =
  | "hvac"
  | "plumbing"
  | "electrical"
  | "appliance"
  | "exterior"
  | "interior"
  | "safety"
  | "seasonal"
  | "other";

export interface MaintenanceHistory {
  id: string;
  completedAt: Timestamp;
  completedBy: string;
  completedByName: string;
  notes: string | null;
  cost: number | null;
  serviceProvider: string | null;
}

export interface Maintenance extends BaseDocument {
  // Basic Info
  householdId: string;
  title: string;
  description: string | null;
  type: MaintenanceType;

  // Status
  status: MaintenanceStatus;

  // Schedule
  frequency: RecurrenceFrequency;
  interval: number;
  lastCompletedAt: Timestamp | null;
  nextDueDate: Timestamp;
  reminderDays: number; // Days before due to remind

  // Assignment
  assigneeId: string | null;
  assigneeName: string | null;
  createdBy: string;

  // Cost tracking
  estimatedCost: number | null;
  totalSpent: number;

  // Service provider
  preferredProvider: {
    name: string;
    phone: string | null;
    email: string | null;
    website: string | null;
  } | null;

  // Related items
  relatedApplianceId: string | null;
  relatedDocumentIds: string[];

  // History
  history: MaintenanceHistory[];

  // Instructions
  instructions: string | null;

  // Priority
  priority: TaskPriority;

  // Tags
  tags: string[];
}

// Example Maintenance Document
export const exampleMaintenance: Omit<Maintenance, "id"> = {
  householdId: "household_abc123",
  title: "HVAC Filter Replacement",
  description: "Replace air filters in all HVAC units",
  type: "hvac",
  status: "scheduled",
  frequency: "monthly",
  interval: 3,
  lastCompletedAt: Timestamp.fromDate(new Date("2024-01-15")),
  nextDueDate: Timestamp.fromDate(new Date("2024-04-15")),
  reminderDays: 7,
  assigneeId: "user_123",
  assigneeName: "John Doe",
  createdBy: "user_123",
  estimatedCost: 45,
  totalSpent: 180,
  preferredProvider: {
    name: "Home Depot",
    phone: null,
    email: null,
    website: "https://homedepot.com",
  },
  relatedApplianceId: "appliance_hvac_1",
  relatedDocumentIds: ["doc_hvac_manual"],
  history: [
    {
      id: "history_1",
      completedAt: Timestamp.fromDate(new Date("2024-01-15")),
      completedBy: "user_123",
      completedByName: "John Doe",
      notes: "Replaced all 4 filters",
      cost: 45,
      serviceProvider: null,
    },
    {
      id: "history_2",
      completedAt: Timestamp.fromDate(new Date("2023-10-15")),
      completedBy: "user_456",
      completedByName: "Jane Doe",
      notes: null,
      cost: 45,
      serviceProvider: null,
    },
  ],
  instructions:
    "1. Turn off HVAC\n2. Remove old filter\n3. Insert new filter (arrow pointing toward duct)\n4. Turn HVAC back on",
  priority: "medium",
  tags: ["hvac", "quarterly", "diy"],
  createdAt: Timestamp.now(),
  updatedAt: Timestamp.now(),
};

// ============================================
// Appliances Collection
// Path: /households/{householdId}/appliances/{applianceId}
// ============================================

export type ApplianceCategory =
  | "hvac"
  | "kitchen"
  | "laundry"
  | "plumbing"
  | "electrical"
  | "outdoor"
  | "safety"
  | "entertainment"
  | "other";

export type ApplianceStatus = "operational" | "needs_repair" | "out_of_service" | "retired";

export interface ApplianceWarranty {
  provider: string;
  type: "manufacturer" | "extended" | "home_warranty";
  startDate: Timestamp;
  endDate: Timestamp;
  coverageDetails: string | null;
  claimPhone: string | null;
  claimWebsite: string | null;
  policyNumber: string | null;
  documentIds: string[];
}

export interface ApplianceServiceRecord {
  id: string;
  date: Timestamp;
  type: "repair" | "maintenance" | "inspection" | "installation" | "replacement";
  description: string;
  provider: string | null;
  cost: number | null;
  notes: string | null;
  documentIds: string[];
  performedBy: string;
  performedByName: string;
}

export interface Appliance extends BaseDocument {
  // Basic Info
  householdId: string;
  name: string;
  category: ApplianceCategory;
  status: ApplianceStatus;

  // Details
  brand: string | null;
  model: string | null;
  serialNumber: string | null;
  purchaseDate: Timestamp | null;
  purchasePrice: number | null;
  purchaseLocation: string | null;

  // Location in home
  location: string | null;

  // Warranty Info
  warranties: ApplianceWarranty[];

  // Service History
  serviceHistory: ApplianceServiceRecord[];

  // Related Maintenance Items
  maintenanceIds: string[];

  // Documents (manuals, receipts, etc.)
  documentIds: string[];

  // Notes
  notes: string | null;

  // Photo
  photoUrl: string | null;

  // Metadata
  createdBy: string;

  // Estimated lifespan in years
  expectedLifespan: number | null;

  // Tags
  tags: string[];
}

// Example Appliance Document
export const exampleAppliance: Omit<Appliance, "id"> = {
  householdId: "household_abc123",
  name: "Samsung Refrigerator",
  category: "kitchen",
  status: "operational",
  brand: "Samsung",
  model: "RF28R7551SR",
  serialNumber: "ABC123456789",
  purchaseDate: Timestamp.fromDate(new Date("2022-06-15")),
  purchasePrice: 2499.99,
  purchaseLocation: "Best Buy",
  location: "Kitchen",
  warranties: [
    {
      provider: "Samsung",
      type: "manufacturer",
      startDate: Timestamp.fromDate(new Date("2022-06-15")),
      endDate: Timestamp.fromDate(new Date("2023-06-15")),
      coverageDetails: "Parts and labor for manufacturing defects",
      claimPhone: "1-800-726-7864",
      claimWebsite: "https://www.samsung.com/us/support/warranty/",
      policyNumber: null,
      documentIds: [],
    },
    {
      provider: "Best Buy",
      type: "extended",
      startDate: Timestamp.fromDate(new Date("2023-06-15")),
      endDate: Timestamp.fromDate(new Date("2027-06-15")),
      coverageDetails: "Extended protection plan covering parts and labor",
      claimPhone: "1-888-237-8289",
      claimWebsite: "https://www.bestbuy.com/protection",
      policyNumber: "BP-123456",
      documentIds: ["doc_warranty_bestbuy"],
    },
  ],
  serviceHistory: [
    {
      id: "service_1",
      date: Timestamp.fromDate(new Date("2023-03-10")),
      type: "maintenance",
      description: "Replaced water filter",
      provider: null,
      cost: 45,
      notes: "Filter model: DA29-00020B",
      documentIds: [],
      performedBy: "user_123",
      performedByName: "John Doe",
    },
  ],
  maintenanceIds: ["maintenance_fridge_filter"],
  documentIds: ["doc_fridge_manual", "doc_fridge_receipt"],
  notes: "Ice maker occasionally needs reset after power outages",
  photoUrl: "https://example.com/fridge.jpg",
  createdBy: "user_123",
  expectedLifespan: 15,
  tags: ["kitchen", "refrigerator", "samsung"],
  createdAt: Timestamp.now(),
  updatedAt: Timestamp.now(),
};

// ============================================
// Events Collection
// Path: /households/{householdId}/events/{eventId}
// ============================================

export type EventType =
  | "appointment"
  | "service"
  | "reminder"
  | "holiday"
  | "gathering"
  | "travel"
  | "other";

export interface EventAttendee {
  userId: string | null; // null for external attendees
  name: string;
  email: string | null;
  status: "pending" | "accepted" | "declined" | "tentative";
  respondedAt: Timestamp | null;
}

export interface HouseholdEvent extends BaseDocument {
  // Basic Info
  householdId: string;
  title: string;
  description: string | null;
  type: EventType;

  // Timing
  startDate: Timestamp;
  endDate: Timestamp;
  isAllDay: boolean;
  timezone: string;

  // Recurrence
  isRecurring: boolean;
  recurrence: TaskRecurrence | null;
  parentEventId: string | null;

  // Location
  location: {
    name: string | null;
    address: string | null;
    coordinates: {
      latitude: number;
      longitude: number;
    } | null;
    virtual: boolean;
    meetingUrl: string | null;
  };

  // Attendees
  attendees: EventAttendee[];
  createdBy: string;
  createdByName: string;

  // Reminders (minutes before)
  reminders: number[];

  // Color for calendar display
  color: string | null;

  // Related items
  relatedMaintenanceId: string | null;
  relatedTaskId: string | null;

  // Notes
  notes: string | null;

  // Visibility
  isPrivate: boolean;

  // Tags
  tags: string[];
}

// Example Event Document
export const exampleEvent: Omit<HouseholdEvent, "id"> = {
  householdId: "household_abc123",
  title: "HVAC Annual Inspection",
  description: "Annual maintenance inspection by ABC Heating & Cooling",
  type: "service",
  startDate: Timestamp.fromDate(new Date("2024-03-20T10:00:00")),
  endDate: Timestamp.fromDate(new Date("2024-03-20T12:00:00")),
  isAllDay: false,
  timezone: "America/New_York",
  isRecurring: true,
  recurrence: {
    frequency: "yearly",
    interval: 1,
    daysOfWeek: null,
    dayOfMonth: null,
    endDate: null,
    nextOccurrence: Timestamp.fromDate(new Date("2025-03-20T10:00:00")),
  },
  parentEventId: null,
  location: {
    name: "Home",
    address: "123 Main Street, Springfield, IL 62701",
    coordinates: {
      latitude: 39.7817,
      longitude: -89.6501,
    },
    virtual: false,
    meetingUrl: null,
  },
  attendees: [
    {
      userId: "user_123",
      name: "John Doe",
      email: "john@example.com",
      status: "accepted",
      respondedAt: Timestamp.now(),
    },
    {
      userId: null,
      name: "ABC Heating & Cooling",
      email: "service@abchvac.com",
      status: "accepted",
      respondedAt: null,
    },
  ],
  createdBy: "user_123",
  createdByName: "John Doe",
  reminders: [1440, 60], // 1 day and 1 hour before
  color: "#4CAF50",
  relatedMaintenanceId: "maintenance_hvac_annual",
  relatedTaskId: null,
  notes: "Service provider will call 30 mins before arrival",
  isPrivate: false,
  tags: ["hvac", "annual", "service"],
  createdAt: Timestamp.now(),
  updatedAt: Timestamp.now(),
};

// ============================================
// Subcollections & Related
// ============================================

// Invitations Subcollection
// Path: /households/{householdId}/invitations/{invitationId}
export interface HouseholdInvitation extends BaseDocument {
  householdId: string;
  householdName: string;
  email: string;
  role: UserRole;
  invitedBy: string;
  invitedByName: string;
  status: "pending" | "accepted" | "declined" | "expired";
  expiresAt: Timestamp;
  acceptedAt: Timestamp | null;
  message: string | null;
}

// Activity Log Subcollection
// Path: /households/{householdId}/activity/{activityId}
export interface ActivityLog extends BaseDocument {
  householdId: string;
  userId: string;
  userName: string;
  action:
    | "task_created"
    | "task_completed"
    | "task_assigned"
    | "maintenance_completed"
    | "document_uploaded"
    | "event_created"
    | "member_joined"
    | "member_left"
    | "settings_updated";
  entityType: "task" | "maintenance" | "document" | "event" | "member" | "household";
  entityId: string;
  entityTitle: string;
  metadata: Record<string, unknown>;
}

// Comments Subcollection (for tasks, maintenance, events)
// Path: /households/{householdId}/tasks/{taskId}/comments/{commentId}
export interface Comment extends BaseDocument {
  parentId: string;
  parentType: "task" | "maintenance" | "event";
  userId: string;
  userName: string;
  userPhotoURL: string | null;
  text: string;
  mentions: string[]; // User IDs mentioned
  attachments: {
    id: string;
    name: string;
    url: string;
    type: string;
  }[];
  isEdited: boolean;
  editedAt: Timestamp | null;
}

// ============================================
// Task Templates Collection
// Path: /households/{householdId}/taskTemplates/{templateId}
// ============================================

export type TaskTemplateType = "builtin" | "custom";

export interface TaskTemplate extends BaseDocument {
  // Basic Info
  householdId: string;
  name: string;
  description: string | null;
  type: TaskTemplateType;

  // Template Data (task fields to pre-fill)
  template: {
    title: string;
    description: string | null;
    priority: TaskPriority;
    category: TaskCategory;
    estimatedTime: number | null;
    tags: string[];
    notes: string | null;
    isRecurring: boolean;
    recurrence: {
      frequency: RecurrenceFrequency;
      interval: number;
      daysOfWeek: number[] | null;
      dayOfMonth: number | null;
    } | null;
    checklist: { text: string }[];
  };

  // Metadata
  createdBy: string;
  usageCount: number;
  lastUsedAt: Timestamp | null;

  // Organization
  icon: string | null;
  color: string | null;
}

// ============================================
// Notifications Collection
// Path: /users/{userId}/notifications/{notificationId}
// Also: /notificationQueue/{queueId} (for processing)
// ============================================

export type NotificationType =
  | "task_overdue"
  | "task_due_soon"
  | "task_assigned"
  | "event_reminder"
  | "event_starting"
  | "warranty_expiring"
  | "document_expiring"
  | "maintenance_due"
  | "maintenance_overdue"
  | "household_invite"
  | "member_joined"
  | "comment_mention"
  | "system";

export type NotificationChannel = "in_app" | "email" | "push";

export type NotificationStatus = "pending" | "sent" | "read" | "failed" | "dismissed";

export type NotificationPriority = "low" | "normal" | "high" | "urgent";

export interface NotificationAction {
  label: string;
  action: "navigate" | "dismiss" | "complete" | "custom";
  url?: string;
  data?: Record<string, unknown>;
}

export interface Notification extends BaseDocument {
  // Recipient
  userId: string;
  householdId: string | null;

  // Content
  type: NotificationType;
  title: string;
  body: string;
  icon: string | null;

  // Priority & Status
  priority: NotificationPriority;
  status: NotificationStatus;

  // Delivery
  channels: NotificationChannel[];
  deliveredVia: NotificationChannel[];
  sentAt: Timestamp | null;
  readAt: Timestamp | null;
  dismissedAt: Timestamp | null;

  // Related Entity
  entityType: "task" | "event" | "document" | "maintenance" | "appliance" | "household" | "user" | null;
  entityId: string | null;

  // Actions
  actions: NotificationAction[];

  // Scheduling
  scheduledFor: Timestamp | null;
  expiresAt: Timestamp | null;

  // Email specific
  emailData: {
    template: string;
    subject: string;
    data: Record<string, unknown>;
  } | null;

  // Push specific
  pushData: {
    title: string;
    body: string;
    imageUrl: string | null;
    clickAction: string | null;
    data: Record<string, unknown>;
  } | null;

  // Retry tracking
  retryCount: number;
  lastError: string | null;

  // Grouping
  groupKey: string | null;
  batchId: string | null;
}

// Example Notification Document
export const exampleNotification: Omit<Notification, "id"> = {
  userId: "user_123",
  householdId: "household_abc123",
  type: "task_overdue",
  title: "Task Overdue",
  body: "Your task 'Mow the lawn' is overdue by 2 days",
  icon: "alert-circle",
  priority: "high",
  status: "pending",
  channels: ["in_app", "email"],
  deliveredVia: [],
  sentAt: null,
  readAt: null,
  dismissedAt: null,
  entityType: "task",
  entityId: "task_xyz789",
  actions: [
    { label: "View Task", action: "navigate", url: "/tasks/task_xyz789" },
    { label: "Mark Complete", action: "complete", data: { taskId: "task_xyz789" } },
    { label: "Dismiss", action: "dismiss" },
  ],
  scheduledFor: null,
  expiresAt: Timestamp.fromDate(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)),
  emailData: {
    template: "task_overdue",
    subject: "Task Overdue: Mow the lawn",
    data: { taskTitle: "Mow the lawn", daysOverdue: 2 },
  },
  pushData: {
    title: "Task Overdue",
    body: "Your task 'Mow the lawn' is overdue by 2 days",
    imageUrl: null,
    clickAction: "/tasks/task_xyz789",
    data: { taskId: "task_xyz789", type: "task_overdue" },
  },
  retryCount: 0,
  lastError: null,
  groupKey: "task_overdue_user_123",
  batchId: null,
  createdAt: Timestamp.now(),
  updatedAt: Timestamp.now(),
};

// ============================================
// Notification Queue Collection
// Path: /notificationQueue/{queueId}
// Used by Cloud Functions for processing
// ============================================

export type QueueStatus = "pending" | "processing" | "completed" | "failed" | "retry";

export interface NotificationQueueItem extends BaseDocument {
  // Target
  notificationId: string;
  userId: string;
  userEmail: string;
  userFcmTokens: string[];

  // Delivery
  channel: NotificationChannel;
  status: QueueStatus;

  // Processing
  attempts: number;
  maxAttempts: number;
  nextAttemptAt: Timestamp | null;
  processedAt: Timestamp | null;
  completedAt: Timestamp | null;

  // Error tracking
  lastError: string | null;
  errorHistory: {
    timestamp: Timestamp;
    error: string;
    attempt: number;
  }[];

  // Priority for queue ordering
  priority: number;

  // Lock for concurrent processing
  lockedBy: string | null;
  lockedAt: Timestamp | null;
}

// ============================================
// Notification Preferences (Extended)
// Base exists in User.preferences.notifications
// ============================================

export interface NotificationPreferences {
  // Master toggles (existing)
  email: boolean;
  push: boolean;
  taskReminders: boolean;
  maintenanceAlerts: boolean;
  eventReminders: boolean;

  // Timing preferences
  quietHoursEnabled: boolean;
  quietHoursStart: string; // "22:00"
  quietHoursEnd: string; // "08:00"
  timezone: string;

  // Frequency limits
  emailDigestFrequency: "immediate" | "hourly" | "daily" | "weekly";
  maxEmailsPerDay: number;
  maxPushPerHour: number;

  // Per-type settings
  typeSettings: Partial<
    Record<
      NotificationType,
      {
        enabled: boolean;
        channels: NotificationChannel[];
        advanceNotice: number; // minutes before for reminders
      }
    >
  >;

  // Unsubscribe tokens (for email)
  unsubscribeToken: string | null;
}

// Default notification preferences
export const defaultNotificationPreferences: NotificationPreferences = {
  email: true,
  push: true,
  taskReminders: true,
  maintenanceAlerts: true,
  eventReminders: true,
  quietHoursEnabled: false,
  quietHoursStart: "22:00",
  quietHoursEnd: "08:00",
  timezone: "America/New_York",
  emailDigestFrequency: "immediate",
  maxEmailsPerDay: 50,
  maxPushPerHour: 10,
  typeSettings: {
    task_overdue: { enabled: true, channels: ["in_app", "email"], advanceNotice: 0 },
    task_due_soon: { enabled: true, channels: ["in_app", "push"], advanceNotice: 1440 },
    event_reminder: { enabled: true, channels: ["in_app", "push"], advanceNotice: 60 },
    warranty_expiring: { enabled: true, channels: ["in_app", "email"], advanceNotice: 10080 },
    maintenance_due: { enabled: true, channels: ["in_app", "email"], advanceNotice: 1440 },
  },
  unsubscribeToken: null,
};

// Built-in Templates
export const builtinTaskTemplates: Omit<TaskTemplate, "id" | "householdId" | "createdAt" | "updatedAt" | "createdBy">[] = [
  {
    name: "Weekly Cleaning",
    description: "Regular weekly house cleaning routine",
    type: "builtin",
    template: {
      title: "Weekly House Cleaning",
      description: "Complete weekly cleaning routine for the house",
      priority: "medium",
      category: "cleaning",
      estimatedTime: 120,
      tags: ["cleaning", "weekly", "routine"],
      notes: null,
      isRecurring: true,
      recurrence: {
        frequency: "weekly",
        interval: 1,
        daysOfWeek: [6], // Saturday
        dayOfMonth: null,
      },
      checklist: [
        { text: "Vacuum all floors" },
        { text: "Mop hard floors" },
        { text: "Clean bathrooms" },
        { text: "Dust surfaces" },
        { text: "Change bed linens" },
        { text: "Empty trash cans" },
      ],
    },
    usageCount: 0,
    lastUsedAt: null,
    icon: "sparkles",
    color: "#6B9080",
  },
  {
    name: "Trash Day",
    description: "Weekly trash and recycling collection",
    type: "builtin",
    template: {
      title: "Take Out Trash & Recycling",
      description: "Prepare and take out trash and recycling bins for collection",
      priority: "high",
      category: "other",
      estimatedTime: 15,
      tags: ["trash", "weekly", "routine"],
      notes: "Check collection schedule for holidays",
      isRecurring: true,
      recurrence: {
        frequency: "weekly",
        interval: 1,
        daysOfWeek: [2], // Tuesday
        dayOfMonth: null,
      },
      checklist: [
        { text: "Collect trash from all rooms" },
        { text: "Take trash bin to curb" },
        { text: "Take recycling bin to curb" },
      ],
    },
    usageCount: 0,
    lastUsedAt: null,
    icon: "trash",
    color: "#5C6B73",
  },
  {
    name: "Lawn Care",
    description: "Regular lawn maintenance",
    type: "builtin",
    template: {
      title: "Lawn Maintenance",
      description: "Mow lawn and maintain yard",
      priority: "medium",
      category: "yard",
      estimatedTime: 90,
      tags: ["yard", "outdoor", "lawn"],
      notes: "Check weather forecast before scheduling",
      isRecurring: true,
      recurrence: {
        frequency: "weekly",
        interval: 1,
        daysOfWeek: [6], // Saturday
        dayOfMonth: null,
      },
      checklist: [
        { text: "Mow front yard" },
        { text: "Mow back yard" },
        { text: "Edge sidewalks and driveway" },
        { text: "Trim around obstacles" },
        { text: "Blow off walkways" },
      ],
    },
    usageCount: 0,
    lastUsedAt: null,
    icon: "sun",
    color: "#A4C3B2",
  },
  {
    name: "Grocery Shopping",
    description: "Weekly grocery shopping trip",
    type: "builtin",
    template: {
      title: "Weekly Grocery Shopping",
      description: "Shop for weekly groceries and household items",
      priority: "medium",
      category: "shopping",
      estimatedTime: 60,
      tags: ["shopping", "groceries", "weekly"],
      notes: null,
      isRecurring: true,
      recurrence: {
        frequency: "weekly",
        interval: 1,
        daysOfWeek: [0], // Sunday
        dayOfMonth: null,
      },
      checklist: [
        { text: "Review meal plan for the week" },
        { text: "Check pantry and fridge" },
        { text: "Make shopping list" },
        { text: "Check for coupons/deals" },
        { text: "Go shopping" },
        { text: "Put away groceries" },
      ],
    },
    usageCount: 0,
    lastUsedAt: null,
    icon: "shopping-cart",
    color: "#CCB7AE",
  },
  {
    name: "Monthly Bills",
    description: "Monthly bill payment reminder",
    type: "builtin",
    template: {
      title: "Pay Monthly Bills",
      description: "Review and pay monthly household bills",
      priority: "high",
      category: "bills",
      estimatedTime: 30,
      tags: ["bills", "monthly", "finance"],
      notes: "Set up autopay where possible",
      isRecurring: true,
      recurrence: {
        frequency: "monthly",
        interval: 1,
        daysOfWeek: null,
        dayOfMonth: 1,
      },
      checklist: [
        { text: "Review utility bills" },
        { text: "Pay electricity" },
        { text: "Pay water/sewer" },
        { text: "Pay internet/cable" },
        { text: "Review credit card statements" },
        { text: "Update budget tracker" },
      ],
    },
    usageCount: 0,
    lastUsedAt: null,
    icon: "credit-card",
    color: "#8B635C",
  },
  {
    name: "Pet Care",
    description: "Daily pet care routine",
    type: "builtin",
    template: {
      title: "Daily Pet Care",
      description: "Daily feeding and care for pets",
      priority: "high",
      category: "pets",
      estimatedTime: 20,
      tags: ["pets", "daily", "routine"],
      notes: null,
      isRecurring: true,
      recurrence: {
        frequency: "daily",
        interval: 1,
        daysOfWeek: null,
        dayOfMonth: null,
      },
      checklist: [
        { text: "Morning feeding" },
        { text: "Fresh water" },
        { text: "Evening feeding" },
        { text: "Clean litter box / pickup" },
      ],
    },
    usageCount: 0,
    lastUsedAt: null,
    icon: "heart",
    color: "#E8998D",
  },
];
