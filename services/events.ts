import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp,
  Timestamp,
  Unsubscribe,
} from "firebase/firestore";
import {
  addDays,
  addWeeks,
  addMonths,
  addYears,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  isBefore,
  isAfter,
  parseISO,
} from "date-fns";
import { getFirebaseFirestore } from "@/lib/firebase";
import type {
  HouseholdEvent,
  EventType,
  EventAttendee,
  TaskRecurrence,
  RecurrenceFrequency,
} from "@/types/firestore";

// ============================================
// Types
// ============================================

export interface CreateEventInput {
  householdId: string;
  title: string;
  description?: string;
  type: EventType;
  startDate: Date;
  endDate: Date;
  isAllDay?: boolean;
  timezone?: string;
  isRecurring?: boolean;
  recurrence?: {
    frequency: RecurrenceFrequency;
    interval: number;
    daysOfWeek?: number[];
    dayOfMonth?: number;
    endDate?: Date;
  };
  location?: {
    name?: string;
    address?: string;
    virtual?: boolean;
    meetingUrl?: string;
  };
  attendees?: {
    userId?: string;
    name: string;
    email?: string;
  }[];
  reminders?: number[];
  color?: string;
  relatedMaintenanceId?: string;
  relatedTaskId?: string;
  notes?: string;
  isPrivate?: boolean;
  tags?: string[];
}

export interface UpdateEventInput {
  title?: string;
  description?: string | null;
  type?: EventType;
  startDate?: Date;
  endDate?: Date;
  isAllDay?: boolean;
  timezone?: string;
  isRecurring?: boolean;
  recurrence?: {
    frequency: RecurrenceFrequency;
    interval: number;
    daysOfWeek?: number[] | null;
    dayOfMonth?: number | null;
    endDate?: Date | null;
  } | null;
  location?: {
    name?: string | null;
    address?: string | null;
    virtual?: boolean;
    meetingUrl?: string | null;
  };
  attendees?: EventAttendee[];
  reminders?: number[];
  color?: string | null;
  relatedMaintenanceId?: string | null;
  relatedTaskId?: string | null;
  notes?: string | null;
  isPrivate?: boolean;
  tags?: string[];
}

export interface EventFilters {
  type?: EventType;
  startDate?: Date;
  endDate?: Date;
  isPrivate?: boolean;
  tags?: string[];
}

export interface CalendarStats {
  total: number;
  today: number;
  thisWeek: number;
  thisMonth: number;
  byType: Record<EventType, number>;
}

// ============================================
// Constants
// ============================================

export const EVENT_TYPES: { value: EventType; label: string; color: string }[] = [
  { value: "appointment", label: "Appointment", color: "#6366f1" },
  { value: "service", label: "Service", color: "#10b981" },
  { value: "reminder", label: "Reminder", color: "#f59e0b" },
  { value: "holiday", label: "Holiday", color: "#ef4444" },
  { value: "gathering", label: "Gathering", color: "#8b5cf6" },
  { value: "travel", label: "Travel", color: "#06b6d4" },
  { value: "other", label: "Other", color: "#6b7280" },
];

export const REMINDER_OPTIONS = [
  { value: 0, label: "At time of event" },
  { value: 5, label: "5 minutes before" },
  { value: 15, label: "15 minutes before" },
  { value: 30, label: "30 minutes before" },
  { value: 60, label: "1 hour before" },
  { value: 120, label: "2 hours before" },
  { value: 1440, label: "1 day before" },
  { value: 2880, label: "2 days before" },
  { value: 10080, label: "1 week before" },
];

export const DEFAULT_EVENT_COLORS = [
  "#6366f1", // Indigo
  "#10b981", // Emerald
  "#f59e0b", // Amber
  "#ef4444", // Red
  "#8b5cf6", // Violet
  "#06b6d4", // Cyan
  "#ec4899", // Pink
  "#84cc16", // Lime
  "#f97316", // Orange
  "#6b7280", // Gray
];

// ============================================
// Helper Functions
// ============================================

function getEventsCollection(householdId: string) {
  const db = getFirebaseFirestore();
  return collection(db, "households", householdId, "events");
}

function getEventRef(householdId: string, eventId: string) {
  const db = getFirebaseFirestore();
  return doc(db, "households", householdId, "events", eventId);
}

function calculateNextOccurrence(
  frequency: RecurrenceFrequency,
  interval: number,
  fromDate: Date
): Date {
  switch (frequency) {
    case "daily":
      return addDays(fromDate, interval);
    case "weekly":
      return addWeeks(fromDate, interval);
    case "biweekly":
      return addWeeks(fromDate, interval * 2);
    case "monthly":
      return addMonths(fromDate, interval);
    case "quarterly":
      return addMonths(fromDate, interval * 3);
    case "yearly":
      return addYears(fromDate, interval);
    default:
      return addMonths(fromDate, interval);
  }
}

function getEventTypeColor(type: EventType): string {
  return EVENT_TYPES.find((t) => t.value === type)?.color || "#6b7280";
}

// ============================================
// Event CRUD
// ============================================

export async function createEvent(
  input: CreateEventInput,
  createdBy: string,
  createdByName: string
): Promise<string> {
  const eventsRef = getEventsCollection(input.householdId);

  // Prepare attendees
  const attendees: EventAttendee[] = (input.attendees || []).map((a) => ({
    userId: a.userId || null,
    name: a.name,
    email: a.email || null,
    status: "pending" as const,
    respondedAt: null,
  }));

  // Prepare recurrence
  let recurrence: TaskRecurrence | null = null;
  if (input.isRecurring && input.recurrence) {
    const nextOccurrence = calculateNextOccurrence(
      input.recurrence.frequency,
      input.recurrence.interval,
      input.startDate
    );
    recurrence = {
      frequency: input.recurrence.frequency,
      interval: input.recurrence.interval,
      daysOfWeek: input.recurrence.daysOfWeek || null,
      dayOfMonth: input.recurrence.dayOfMonth || null,
      endDate: input.recurrence.endDate ? Timestamp.fromDate(input.recurrence.endDate) : null,
      nextOccurrence: Timestamp.fromDate(nextOccurrence),
    };
  }

  const eventData = {
    householdId: input.householdId,
    title: input.title,
    description: input.description || null,
    type: input.type,
    startDate: Timestamp.fromDate(input.startDate),
    endDate: Timestamp.fromDate(input.endDate),
    isAllDay: input.isAllDay || false,
    timezone: input.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
    isRecurring: input.isRecurring || false,
    recurrence,
    parentEventId: null,
    location: {
      name: input.location?.name || null,
      address: input.location?.address || null,
      coordinates: null,
      virtual: input.location?.virtual || false,
      meetingUrl: input.location?.meetingUrl || null,
    },
    attendees,
    createdBy,
    createdByName,
    reminders: input.reminders || [60], // Default: 1 hour before
    color: input.color || getEventTypeColor(input.type),
    relatedMaintenanceId: input.relatedMaintenanceId || null,
    relatedTaskId: input.relatedTaskId || null,
    notes: input.notes || null,
    isPrivate: input.isPrivate || false,
    tags: input.tags || [],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const docRef = await addDoc(eventsRef, eventData);
  return docRef.id;
}

export async function getEvent(
  householdId: string,
  eventId: string
): Promise<HouseholdEvent | null> {
  const eventRef = getEventRef(householdId, eventId);
  const snapshot = await getDoc(eventRef);

  if (!snapshot.exists()) {
    return null;
  }

  return {
    id: snapshot.id,
    ...snapshot.data(),
  } as HouseholdEvent;
}

export async function getEvents(
  householdId: string,
  filters?: EventFilters
): Promise<HouseholdEvent[]> {
  const eventsRef = getEventsCollection(householdId);
  let q = query(eventsRef, orderBy("startDate", "asc"));

  // Apply date range filter if provided
  if (filters?.startDate && filters?.endDate) {
    q = query(
      eventsRef,
      where("startDate", ">=", Timestamp.fromDate(filters.startDate)),
      where("startDate", "<=", Timestamp.fromDate(filters.endDate)),
      orderBy("startDate", "asc")
    );
  }

  const snapshot = await getDocs(q);

  let events = snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  })) as HouseholdEvent[];

  // Client-side filtering for additional filters
  if (filters?.type) {
    events = events.filter((e) => e.type === filters.type);
  }

  if (filters?.isPrivate !== undefined) {
    events = events.filter((e) => e.isPrivate === filters.isPrivate);
  }

  if (filters?.tags && filters.tags.length > 0) {
    events = events.filter((e) => filters.tags!.some((tag) => e.tags.includes(tag)));
  }

  return events;
}

export async function getEventsForMonth(
  householdId: string,
  date: Date
): Promise<HouseholdEvent[]> {
  const start = startOfMonth(date);
  const end = endOfMonth(date);

  // Extend range to include events from adjacent weeks visible in month view
  const extendedStart = startOfWeek(start);
  const extendedEnd = endOfWeek(end);

  return getEvents(householdId, {
    startDate: extendedStart,
    endDate: extendedEnd,
  });
}

export async function getEventsForWeek(
  householdId: string,
  date: Date
): Promise<HouseholdEvent[]> {
  const start = startOfWeek(date);
  const end = endOfWeek(date);

  return getEvents(householdId, {
    startDate: start,
    endDate: end,
  });
}

export async function getUpcomingEvents(
  householdId: string,
  daysAhead: number = 7
): Promise<HouseholdEvent[]> {
  const now = new Date();
  const futureDate = addDays(now, daysAhead);

  return getEvents(householdId, {
    startDate: now,
    endDate: futureDate,
  });
}

export async function getTodaysEvents(householdId: string): Promise<HouseholdEvent[]> {
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);

  return getEvents(householdId, {
    startDate: startOfDay,
    endDate: endOfDay,
  });
}

export async function updateEvent(
  householdId: string,
  eventId: string,
  input: UpdateEventInput
): Promise<void> {
  const eventRef = getEventRef(householdId, eventId);

  const updateData: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (input.title !== undefined) updateData.title = input.title;
  if (input.description !== undefined) updateData.description = input.description;
  if (input.type !== undefined) updateData.type = input.type;
  if (input.startDate !== undefined) updateData.startDate = Timestamp.fromDate(input.startDate);
  if (input.endDate !== undefined) updateData.endDate = Timestamp.fromDate(input.endDate);
  if (input.isAllDay !== undefined) updateData.isAllDay = input.isAllDay;
  if (input.timezone !== undefined) updateData.timezone = input.timezone;
  if (input.isRecurring !== undefined) updateData.isRecurring = input.isRecurring;

  if (input.recurrence !== undefined) {
    if (input.recurrence === null) {
      updateData.recurrence = null;
    } else {
      const event = await getEvent(householdId, eventId);
      const startDate = input.startDate || event?.startDate.toDate() || new Date();
      const nextOccurrence = calculateNextOccurrence(
        input.recurrence.frequency,
        input.recurrence.interval,
        startDate
      );
      updateData.recurrence = {
        frequency: input.recurrence.frequency,
        interval: input.recurrence.interval,
        daysOfWeek: input.recurrence.daysOfWeek || null,
        dayOfMonth: input.recurrence.dayOfMonth || null,
        endDate: input.recurrence.endDate ? Timestamp.fromDate(input.recurrence.endDate) : null,
        nextOccurrence: Timestamp.fromDate(nextOccurrence),
      };
    }
  }

  if (input.location !== undefined) {
    updateData.location = {
      name: input.location.name || null,
      address: input.location.address || null,
      coordinates: null,
      virtual: input.location.virtual || false,
      meetingUrl: input.location.meetingUrl || null,
    };
  }

  if (input.attendees !== undefined) updateData.attendees = input.attendees;
  if (input.reminders !== undefined) updateData.reminders = input.reminders;
  if (input.color !== undefined) updateData.color = input.color;
  if (input.relatedMaintenanceId !== undefined) updateData.relatedMaintenanceId = input.relatedMaintenanceId;
  if (input.relatedTaskId !== undefined) updateData.relatedTaskId = input.relatedTaskId;
  if (input.notes !== undefined) updateData.notes = input.notes;
  if (input.isPrivate !== undefined) updateData.isPrivate = input.isPrivate;
  if (input.tags !== undefined) updateData.tags = input.tags;

  await updateDoc(eventRef, updateData);
}

export async function deleteEvent(householdId: string, eventId: string): Promise<void> {
  const eventRef = getEventRef(householdId, eventId);
  await deleteDoc(eventRef);
}

// ============================================
// Attendee Management
// ============================================

export async function addAttendee(
  householdId: string,
  eventId: string,
  attendee: { userId?: string; name: string; email?: string }
): Promise<void> {
  const event = await getEvent(householdId, eventId);
  if (!event) throw new Error("Event not found");

  const newAttendee: EventAttendee = {
    userId: attendee.userId || null,
    name: attendee.name,
    email: attendee.email || null,
    status: "pending",
    respondedAt: null,
  };

  await updateEvent(householdId, eventId, {
    attendees: [...event.attendees, newAttendee],
  });
}

export async function removeAttendee(
  householdId: string,
  eventId: string,
  attendeeName: string
): Promise<void> {
  const event = await getEvent(householdId, eventId);
  if (!event) throw new Error("Event not found");

  const updatedAttendees = event.attendees.filter((a) => a.name !== attendeeName);
  await updateEvent(householdId, eventId, { attendees: updatedAttendees });
}

export async function updateAttendeeStatus(
  householdId: string,
  eventId: string,
  attendeeName: string,
  status: EventAttendee["status"]
): Promise<void> {
  const event = await getEvent(householdId, eventId);
  if (!event) throw new Error("Event not found");

  const updatedAttendees = event.attendees.map((a) =>
    a.name === attendeeName
      ? { ...a, status, respondedAt: Timestamp.now() }
      : a
  );
  await updateEvent(householdId, eventId, { attendees: updatedAttendees });
}

// ============================================
// Subscriptions
// ============================================

export function subscribeToEvents(
  householdId: string,
  callback: (events: HouseholdEvent[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const eventsRef = getEventsCollection(householdId);
  const q = query(eventsRef, orderBy("startDate", "asc"));

  return onSnapshot(
    q,
    (snapshot) => {
      const events = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as HouseholdEvent[];
      callback(events);
    },
    onError
  );
}

export function subscribeToUpcomingEvents(
  householdId: string,
  daysAhead: number,
  callback: (events: HouseholdEvent[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const eventsRef = getEventsCollection(householdId);
  const now = new Date();
  const futureDate = addDays(now, daysAhead);

  const q = query(
    eventsRef,
    where("startDate", ">=", Timestamp.fromDate(now)),
    where("startDate", "<=", Timestamp.fromDate(futureDate)),
    orderBy("startDate", "asc")
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const events = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as HouseholdEvent[];
      callback(events);
    },
    onError
  );
}

// ============================================
// Statistics
// ============================================

export function calculateCalendarStats(events: HouseholdEvent[]): CalendarStats {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
  const weekStart = startOfWeek(now);
  const weekEnd = endOfWeek(now);
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);

  const byType: Record<EventType, number> = {
    appointment: 0,
    service: 0,
    reminder: 0,
    holiday: 0,
    gathering: 0,
    travel: 0,
    other: 0,
  };

  let today = 0;
  let thisWeek = 0;
  let thisMonth = 0;

  for (const event of events) {
    const startDate = event.startDate.toDate();
    byType[event.type]++;

    if (startDate >= startOfToday && startDate <= endOfToday) {
      today++;
    }
    if (startDate >= weekStart && startDate <= weekEnd) {
      thisWeek++;
    }
    if (startDate >= monthStart && startDate <= monthEnd) {
      thisMonth++;
    }
  }

  return {
    total: events.length,
    today,
    thisWeek,
    thisMonth,
    byType,
  };
}

// ============================================
// Calendar Helpers
// ============================================

export interface CalendarEvent {
  id: string;
  title: string;
  start: Date;
  end: Date;
  allDay: boolean;
  color: string;
  extendedProps: {
    type: EventType;
    description: string | null;
    location: HouseholdEvent["location"];
    attendees: EventAttendee[];
    isRecurring: boolean;
    isPrivate: boolean;
  };
}

export function toCalendarEvent(event: HouseholdEvent): CalendarEvent {
  return {
    id: event.id,
    title: event.title,
    start: event.startDate.toDate(),
    end: event.endDate.toDate(),
    allDay: event.isAllDay,
    color: event.color || getEventTypeColor(event.type),
    extendedProps: {
      type: event.type,
      description: event.description,
      location: event.location,
      attendees: event.attendees,
      isRecurring: event.isRecurring,
      isPrivate: event.isPrivate,
    },
  };
}

export function toCalendarEvents(events: HouseholdEvent[]): CalendarEvent[] {
  return events.map(toCalendarEvent);
}
