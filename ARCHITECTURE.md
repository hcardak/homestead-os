# Homestead - Architecture & Codebase Documentation

> A modern household management application built with Next.js 16, React 19, Firebase, and Zustand.

## Table of Contents

- [Overview](#overview)
- [Technology Stack](#technology-stack)
- [Directory Structure](#directory-structure)
- [Architecture Patterns](#architecture-patterns)
- [Key Features](#key-features)
- [Getting Started](#getting-started)

---

## Overview

**Homestead** is a PWA-enabled household management application designed to help households manage:
- Tasks and chores with recurring schedules
- Documents with expiration tracking
- Appliance maintenance and warranties
- Calendar events and reminders
- Multi-member collaboration

---

## Technology Stack

| Category | Technology |
|----------|------------|
| Framework | Next.js 16.1 (App Router) |
| UI Library | React 19 |
| Language | TypeScript 5.7 |
| State Management | Zustand 5.0 |
| Database | Firebase Firestore |
| Authentication | Firebase Auth (Email, Google, GitHub) |
| File Storage | Firebase Cloud Storage |
| Styling | Tailwind CSS 3.4 |
| Calendar | FullCalendar 6.1 |
| Date Utilities | date-fns 4.1 |
| Testing | Jest, Playwright |

---

## Directory Structure

```
homestead-nextjs/
├── app/                    # Next.js App Router
│   ├── (routes)/
│   │   ├── (auth)/         # Public auth pages
│   │   │   ├── login/
│   │   │   ├── signup/
│   │   │   └── forgot-password/
│   │   └── (protected)/    # Authenticated routes
│   │       ├── dashboard/
│   │       ├── tasks/
│   │       ├── maintenance/
│   │       ├── documents/
│   │       ├── events/
│   │       ├── household/
│   │       ├── members/
│   │       ├── notifications/
│   │       ├── profile/
│   │       ├── settings/
│   │       └── admin/
│   ├── api/                # API routes
│   ├── offline/            # Offline fallback
│   ├── layout.tsx          # Root layout
│   ├── page.tsx            # Landing page
│   └── providers.tsx       # Client providers
│
├── components/             # React components
│   ├── ui/                 # Base UI primitives
│   ├── auth/               # Authentication components
│   ├── dashboard/          # Dashboard widgets
│   ├── tasks/              # Task management
│   ├── maintenance/        # Appliance & maintenance
│   ├── documents/          # Document management
│   ├── events/             # Calendar & events
│   ├── household/          # Household management
│   ├── notifications/      # Notification UI
│   ├── pwa/                # PWA components
│   └── providers/          # Context providers
│
├── services/               # Business logic & Firebase
│   ├── auth.ts             # Authentication operations
│   ├── tasks.ts            # Task CRUD & queries
│   ├── maintenance.ts      # Appliance & maintenance
│   ├── documents.ts        # Document management
│   ├── events.ts           # Calendar events
│   ├── households.ts       # Household management
│   ├── notifications.ts    # Notification delivery
│   ├── firestore.ts        # Generic Firestore ops
│   ├── storage.ts          # Cloud Storage ops
│   └── audit.ts            # Activity logging
│
├── store/                  # Zustand state stores
│   ├── taskStore.ts        # Task state
│   ├── maintenanceStore.ts # Appliance state
│   ├── documentStore.ts    # Document state
│   ├── eventStore.ts       # Event state
│   ├── notificationStore.ts# Notification state
│   ├── householdStore.ts   # Household state
│   └── templateStore.ts    # Task templates
│
├── hooks/                  # Custom React hooks
│   ├── useAuth.ts          # Auth hook
│   ├── useLocalStorage.ts  # LocalStorage hook
│   └── useMediaQuery.ts    # Responsive hook
│
├── lib/                    # Utilities & config
│   ├── firebase.ts         # Firebase client init
│   ├── firebase-admin.ts   # Firebase admin init
│   ├── utils.ts            # Utility functions
│   ├── constants.ts        # App constants
│   ├── cache.ts            # Caching utilities
│   ├── rate-limit.ts       # Rate limiting
│   └── push-notifications.ts # FCM setup
│
├── types/                  # TypeScript definitions
│   ├── firestore.ts        # Firestore schema types
│   └── index.ts            # General types
│
├── styles/                 # Global styles
│   └── globals.css         # Tailwind + CSS vars
│
├── public/                 # Static assets
│   ├── icons/              # App icons (SVG)
│   ├── screenshots/        # App screenshots
│   ├── manifest.json       # PWA manifest
│   └── sw.js               # Service worker
│
├── __tests__/              # Unit tests
└── e2e/                    # E2E tests (Playwright)
```

---

## Architecture Patterns

### Data Flow

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  Components │ ──► │   Stores    │ ──► │  Services   │
│   (React)   │ ◄── │  (Zustand)  │ ◄── │ (Firebase)  │
└─────────────┘     └─────────────┘     └─────────────┘
       │                   │                   │
       │                   │                   ▼
       │                   │           ┌─────────────┐
       │                   └──────────►│  Firestore  │
       │                               │  (Real-time)│
       └───────────────────────────────┴─────────────┘
```

### State Management (Zustand)

Each feature domain has its own store:

```typescript
// Example: Task Store Pattern
interface TaskStore {
  // State
  tasks: Task[];
  selectedTask: Task | null;
  isLoading: boolean;
  error: string | null;

  // Actions
  initialize: (householdId: string) => void;
  cleanup: () => void;
  createTask: (data: CreateTaskInput) => Promise<string | null>;
  updateTask: (id: string, data: UpdateTaskInput) => Promise<boolean>;
  deleteTask: (id: string) => Promise<boolean>;
}

// Selectors for derived state
export const selectTasks = (state: TaskStore) => state.tasks;
export const selectPendingTasks = (state: TaskStore) =>
  state.tasks.filter(t => t.status === 'pending');
```

### Service Layer

Services abstract Firebase operations:

```typescript
// services/tasks.ts
export async function createTask(
  householdId: string,
  data: CreateTaskInput,
  userId: string
): Promise<string> {
  const tasksRef = collection(db, 'households', householdId, 'tasks');
  const docRef = await addDoc(tasksRef, {
    ...data,
    createdBy: userId,
    createdAt: serverTimestamp(),
  });
  return docRef.id;
}
```

### Authentication Flow

```
User ──► LoginForm ──► AuthService ──► Firebase Auth
                              │
                              ▼
                       AuthProvider (Context)
                              │
                              ▼
                       AuthGuard (Route Protection)
                              │
                              ▼
                       Protected Routes
```

### Multi-Household Architecture

Users can belong to multiple households:

```
User
  └── households: [householdId1, householdId2]

Household
  └── members: [{ userId, role, displayName }]
  └── tasks/
  └── documents/
  └── events/
  └── maintenance/
```

---

## Key Features

### 1. Task Management
- Create, edit, delete tasks
- Assign to household members
- Recurring task schedules
- Task templates (built-in + custom)
- Checklist support
- Priority and category filtering

### 2. Document Storage
- Upload documents to Cloud Storage
- Organize by folders and categories
- Track expiration dates (insurance, warranties)
- Tag-based organization
- Full-text search

### 3. Maintenance Tracking
- Appliance inventory management
- Warranty tracking with expiration alerts
- Service history logging
- Maintenance schedules
- Cost tracking

### 4. Calendar & Events
- FullCalendar integration
- Recurring events
- Event reminders
- Attendee management
- Multiple views (month, week, day, list)

### 5. Household Collaboration
- Invite members via email
- Role-based permissions (owner, admin, member, guest)
- Activity logging
- Real-time updates across members

### 6. Notifications
- In-app notifications
- Email notifications
- Push notifications (PWA)
- Notification preferences

### 7. PWA Features
- Installable on mobile/desktop
- Offline support
- Background sync
- Push notifications

---

## File Descriptions

### `/app` - Routes & Pages

| File | Description |
|------|-------------|
| `layout.tsx` | Root layout with fonts, metadata, PWA setup |
| `page.tsx` | Landing page with sign in/up links |
| `providers.tsx` | Client-side context providers wrapper |
| `(routes)/(auth)/layout.tsx` | Auth pages layout |
| `(routes)/(protected)/layout.tsx` | Protected pages layout with navigation |
| `(routes)/(protected)/dashboard/page.tsx` | Main dashboard with widgets |
| `(routes)/(protected)/tasks/page.tsx` | Task management interface |
| `(routes)/(protected)/documents/page.tsx` | Document browser |
| `(routes)/(protected)/events/page.tsx` | Calendar view |
| `(routes)/(protected)/maintenance/page.tsx` | Appliance management |

### `/components` - UI Components

| Directory | Description |
|-----------|-------------|
| `ui/` | Base primitives: Button, Input, Modal, Alert, etc. |
| `auth/` | AuthGuard, LoginForm, SignupForm, UserMenu |
| `dashboard/` | WelcomeHeader, QuickActions, TodaysTasks, Alerts |
| `tasks/` | TaskList, TaskForm, TaskDetail, TemplatePicker |
| `documents/` | DocumentList, DocumentUpload, FolderBrowser |
| `events/` | CalendarView, EventForm, EventDetail |
| `maintenance/` | ApplianceList, ApplianceForm, WarrantyTracker |
| `household/` | MembersList, InviteForm, HouseholdSelector |
| `notifications/` | NotificationBell, NotificationPanel |
| `pwa/` | InstallPrompt, UpdateBanner, OfflineIndicator |
| `providers/` | AuthProvider, HouseholdProvider |

### `/services` - Business Logic

| File | Description |
|------|-------------|
| `auth.ts` | Sign up, sign in, OAuth, password reset |
| `firestore.ts` | Generic CRUD, queries, real-time listeners |
| `tasks.ts` | Task operations, checklist management |
| `documents.ts` | Document upload, metadata, search |
| `events.ts` | Event CRUD, recurring events |
| `maintenance.ts` | Appliance & maintenance tracking |
| `households.ts` | Household management, invitations |
| `notifications.ts` | Notification creation & delivery |
| `storage.ts` | File upload/download operations |
| `audit.ts` | Activity logging |

### `/store` - State Management

| File | Description |
|------|-------------|
| `taskStore.ts` | Task state, filters, real-time sync |
| `documentStore.ts` | Documents, folders, upload progress |
| `eventStore.ts` | Events, calendar state |
| `maintenanceStore.ts` | Appliances, maintenance items |
| `notificationStore.ts` | Notifications, unread count |
| `householdStore.ts` | Households, members, roles |
| `templateStore.ts` | Task templates |

### `/types` - TypeScript Definitions

| File | Description |
|------|-------------|
| `firestore.ts` | Complete Firestore schema with 10+ collection types |
| `index.ts` | General app types, API responses |

### `/lib` - Utilities

| File | Description |
|------|-------------|
| `firebase.ts` | Firebase client initialization |
| `utils.ts` | cn() for Tailwind, formatDate(), etc. |
| `constants.ts` | APP_NAME, ROUTES, BREAKPOINTS |
| `cache.ts` | Client-side caching |
| `rate-limit.ts` | API rate limiting |
| `push-notifications.ts` | FCM setup |

---

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn
- Firebase project

### Installation

```bash
# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local
# Edit .env.local with your Firebase config

# Run development server
npm run dev
```

### Environment Variables

```env
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=
```

### Scripts

```bash
npm run dev          # Start dev server
npm run build        # Build for production
npm run start        # Start production server
npm run lint         # Run ESLint
npm run test         # Run unit tests
npm run test:e2e     # Run E2E tests
```

---

## Firestore Collections

| Collection | Path | Description |
|------------|------|-------------|
| users | `/users/{userId}` | User profiles and preferences |
| households | `/households/{householdId}` | Household data and settings |
| tasks | `/households/{householdId}/tasks/{taskId}` | Task items |
| documents | `/households/{householdId}/documents/{documentId}` | Stored documents |
| events | `/households/{householdId}/events/{eventId}` | Calendar events |
| appliances | `/households/{householdId}/appliances/{applianceId}` | Appliance inventory |
| maintenance | `/households/{householdId}/maintenance/{maintenanceId}` | Maintenance schedules |
| invitations | `/households/{householdId}/invitations/{invitationId}` | Member invitations |
| activity | `/households/{householdId}/activity/{activityId}` | Activity log |
| notifications | `/users/{userId}/notifications/{notificationId}` | User notifications |

---

## Contributing

1. Create a feature branch from `main`
2. Make changes following existing patterns
3. Add tests for new functionality
4. Ensure all tests pass
5. Submit a pull request

---

## License

Private - All rights reserved
