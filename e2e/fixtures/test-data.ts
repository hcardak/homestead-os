/**
 * Test Data Fixtures for E2E Tests
 */

export const testUsers = {
  owner: {
    email: process.env.TEST_USER_EMAIL || "owner@example.com",
    password: process.env.TEST_USER_PASSWORD || "testpassword123",
    displayName: "Test Owner",
  },
  admin: {
    email: "admin@example.com",
    password: "adminpassword123",
    displayName: "Test Admin",
  },
  member: {
    email: "member@example.com",
    password: "memberpassword123",
    displayName: "Test Member",
  },
  guest: {
    email: "guest@example.com",
    password: "guestpassword123",
    displayName: "Test Guest",
  },
};

export const testHouseholds = {
  primary: {
    name: "Test Household",
    description: "Primary test household for E2E tests",
  },
  secondary: {
    name: "Secondary Household",
    description: "Additional test household",
  },
};

export const testTasks = {
  simple: {
    title: "Simple Test Task",
    description: "A basic task for testing",
    status: "pending",
    priority: "medium",
  },
  withDueDate: {
    title: "Task with Due Date",
    description: "Task that has a due date",
    status: "pending",
    priority: "high",
    dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days from now
  },
  recurring: {
    title: "Recurring Task",
    description: "Task that repeats",
    status: "pending",
    priority: "medium",
    isRecurring: true,
    recurrencePattern: "weekly",
  },
  completed: {
    title: "Completed Task",
    description: "Task that is already done",
    status: "completed",
    priority: "low",
  },
};

export const testEvents = {
  upcoming: {
    title: "Upcoming Event",
    description: "Event happening soon",
    startDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
    endDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000 + 3600000).toISOString(),
    type: "event",
  },
  allDay: {
    title: "All Day Event",
    description: "An all-day event",
    startDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
    endDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
    isAllDay: true,
    type: "event",
  },
};

export const testDocuments = {
  pdf: {
    title: "Test PDF Document",
    fileName: "test-document.pdf",
    category: "legal",
    mimeType: "application/pdf",
  },
  image: {
    title: "Test Image",
    fileName: "test-image.jpg",
    category: "photos",
    mimeType: "image/jpeg",
  },
  expiring: {
    title: "Expiring Document",
    fileName: "expiring-doc.pdf",
    category: "insurance",
    expirationDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
  },
};

export const testMaintenance = {
  scheduled: {
    title: "HVAC Filter Change",
    description: "Replace HVAC filters",
    type: "routine",
    status: "scheduled",
    nextDueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
    frequency: "quarterly",
  },
  overdue: {
    title: "Overdue Maintenance",
    description: "This maintenance item is overdue",
    type: "routine",
    status: "overdue",
    nextDueDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
  },
};

/**
 * Generate unique test data to avoid conflicts
 */
export function generateUniqueTask(base = testTasks.simple) {
  return {
    ...base,
    title: `${base.title} - ${Date.now()}`,
  };
}

export function generateUniqueEvent(base = testEvents.upcoming) {
  return {
    ...base,
    title: `${base.title} - ${Date.now()}`,
  };
}

export function generateUniqueHousehold(base = testHouseholds.primary) {
  return {
    ...base,
    name: `${base.name} - ${Date.now()}`,
  };
}

/**
 * Test data validation helpers
 */
export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function isValidPassword(password: string): boolean {
  return password.length >= 8;
}

export function isValidTaskTitle(title: string): boolean {
  return title.trim().length > 0 && title.length <= 200;
}
