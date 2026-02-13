import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";
import type { HouseholdEvent, EventType, EventAttendee } from "@/types/firestore";
import type { Unsubscribe } from "firebase/firestore";
import {
  createEvent,
  getEvent,
  updateEvent,
  deleteEvent,
  addAttendee,
  removeAttendee,
  updateAttendeeStatus,
  subscribeToEvents,
  calculateCalendarStats,
  toCalendarEvents,
  type CreateEventInput,
  type UpdateEventInput,
  type CalendarStats,
  type CalendarEvent,
} from "@/services/events";

// ============================================
// Types
// ============================================

export type CalendarViewType = "month" | "week" | "day" | "list";

export interface EventFilters {
  type: EventType | null;
  searchQuery: string;
  showPrivate: boolean;
  tags: string[];
}

export interface EventStoreState {
  // Events
  events: HouseholdEvent[];
  selectedEvent: HouseholdEvent | null;

  // Calendar view
  currentDate: Date;
  viewType: CalendarViewType;

  // Stats
  stats: CalendarStats;

  // Filters
  filters: EventFilters;

  // UI State
  isLoading: boolean;
  isCreating: boolean;
  isUpdating: boolean;
  isDeleting: boolean;
  error: string | null;

  // Modal state
  isFormOpen: boolean;
  editingEvent: HouseholdEvent | null;

  // Subscription
  householdId: string | null;
  unsubscribe: Unsubscribe | null;
}

export interface EventStoreActions {
  // Initialization
  initialize: (householdId: string) => void;
  cleanup: () => void;

  // Event CRUD
  createEvent: (
    input: Omit<CreateEventInput, "householdId">,
    createdBy: string,
    createdByName: string
  ) => Promise<string | null>;
  updateEvent: (eventId: string, input: UpdateEventInput) => Promise<boolean>;
  deleteEvent: (eventId: string) => Promise<boolean>;

  // Selection
  selectEvent: (event: HouseholdEvent | null) => void;
  selectEventById: (eventId: string) => void;

  // Attendee operations
  addAttendee: (
    eventId: string,
    attendee: { userId?: string; name: string; email?: string }
  ) => Promise<boolean>;
  removeAttendee: (eventId: string, attendeeName: string) => Promise<boolean>;
  updateAttendeeStatus: (
    eventId: string,
    attendeeName: string,
    status: EventAttendee["status"]
  ) => Promise<boolean>;

  // Calendar navigation
  setCurrentDate: (date: Date) => void;
  setViewType: (viewType: CalendarViewType) => void;
  goToToday: () => void;
  goToPrevious: () => void;
  goToNext: () => void;

  // Form modal
  openForm: (event?: HouseholdEvent) => void;
  closeForm: () => void;

  // Filters
  setFilters: (filters: Partial<EventFilters>) => void;
  clearFilters: () => void;

  // Error handling
  setError: (error: string | null) => void;
  clearError: () => void;
}

export type EventStore = EventStoreState & EventStoreActions;

// ============================================
// Initial State
// ============================================

const initialFilters: EventFilters = {
  type: null,
  searchQuery: "",
  showPrivate: true,
  tags: [],
};

const initialStats: CalendarStats = {
  total: 0,
  today: 0,
  thisWeek: 0,
  thisMonth: 0,
  byType: {
    appointment: 0,
    service: 0,
    reminder: 0,
    holiday: 0,
    gathering: 0,
    travel: 0,
    other: 0,
  },
};

const initialState: EventStoreState = {
  events: [],
  selectedEvent: null,
  currentDate: new Date(),
  viewType: "month",
  stats: initialStats,
  filters: initialFilters,
  isLoading: false,
  isCreating: false,
  isUpdating: false,
  isDeleting: false,
  error: null,
  isFormOpen: false,
  editingEvent: null,
  householdId: null,
  unsubscribe: null,
};

// ============================================
// Store
// ============================================

export const useEventStore = create<EventStore>()(
  subscribeWithSelector((set, get) => ({
    ...initialState,

    // ============================================
    // Initialization
    // ============================================

    initialize: (householdId: string) => {
      const { cleanup } = get();
      cleanup();

      set({ householdId, isLoading: true, error: null });

      // Subscribe to events
      const unsubscribe = subscribeToEvents(
        householdId,
        (events) => {
          const stats = calculateCalendarStats(events);
          set({
            events,
            stats,
            isLoading: false,
          });
        },
        (error) => {
          set({ error: error.message, isLoading: false });
        }
      );

      set({ unsubscribe });
    },

    cleanup: () => {
      const { unsubscribe } = get();
      if (unsubscribe) unsubscribe();
      set(initialState);
    },

    // ============================================
    // Event CRUD
    // ============================================

    createEvent: async (input, createdBy, createdByName) => {
      const { householdId } = get();
      if (!householdId) {
        set({ error: "No household selected" });
        return null;
      }

      set({ isCreating: true, error: null });

      try {
        const eventId = await createEvent({ ...input, householdId }, createdBy, createdByName);
        set({ isCreating: false, isFormOpen: false, editingEvent: null });
        return eventId;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to create event";
        set({ error: message, isCreating: false });
        return null;
      }
    },

    updateEvent: async (eventId, input) => {
      const { householdId } = get();
      if (!householdId) {
        set({ error: "No household selected" });
        return false;
      }

      set({ isUpdating: true, error: null });

      try {
        await updateEvent(householdId, eventId, input);
        set({ isUpdating: false, isFormOpen: false, editingEvent: null });
        return true;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to update event";
        set({ error: message, isUpdating: false });
        return false;
      }
    },

    deleteEvent: async (eventId) => {
      const { householdId, selectedEvent } = get();
      if (!householdId) {
        set({ error: "No household selected" });
        return false;
      }

      set({ isDeleting: true, error: null });

      try {
        await deleteEvent(householdId, eventId);
        if (selectedEvent?.id === eventId) {
          set({ selectedEvent: null });
        }
        set({ isDeleting: false });
        return true;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to delete event";
        set({ error: message, isDeleting: false });
        return false;
      }
    },

    // ============================================
    // Selection
    // ============================================

    selectEvent: (event) => {
      set({ selectedEvent: event });
    },

    selectEventById: (eventId) => {
      const { events } = get();
      const event = events.find((e) => e.id === eventId) || null;
      set({ selectedEvent: event });
    },

    // ============================================
    // Attendee Operations
    // ============================================

    addAttendee: async (eventId, attendee) => {
      const { householdId } = get();
      if (!householdId) {
        set({ error: "No household selected" });
        return false;
      }

      set({ isUpdating: true, error: null });

      try {
        await addAttendee(householdId, eventId, attendee);
        set({ isUpdating: false });
        return true;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to add attendee";
        set({ error: message, isUpdating: false });
        return false;
      }
    },

    removeAttendee: async (eventId, attendeeName) => {
      const { householdId } = get();
      if (!householdId) {
        set({ error: "No household selected" });
        return false;
      }

      set({ isUpdating: true, error: null });

      try {
        await removeAttendee(householdId, eventId, attendeeName);
        set({ isUpdating: false });
        return true;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to remove attendee";
        set({ error: message, isUpdating: false });
        return false;
      }
    },

    updateAttendeeStatus: async (eventId, attendeeName, status) => {
      const { householdId } = get();
      if (!householdId) {
        set({ error: "No household selected" });
        return false;
      }

      set({ isUpdating: true, error: null });

      try {
        await updateAttendeeStatus(householdId, eventId, attendeeName, status);
        set({ isUpdating: false });
        return true;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to update attendee status";
        set({ error: message, isUpdating: false });
        return false;
      }
    },

    // ============================================
    // Calendar Navigation
    // ============================================

    setCurrentDate: (date) => {
      set({ currentDate: date });
    },

    setViewType: (viewType) => {
      set({ viewType });
    },

    goToToday: () => {
      set({ currentDate: new Date() });
    },

    goToPrevious: () => {
      const { currentDate, viewType } = get();
      let newDate: Date;

      switch (viewType) {
        case "month":
          newDate = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
          break;
        case "week":
          newDate = new Date(currentDate.getTime() - 7 * 24 * 60 * 60 * 1000);
          break;
        case "day":
          newDate = new Date(currentDate.getTime() - 24 * 60 * 60 * 1000);
          break;
        default:
          newDate = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
      }

      set({ currentDate: newDate });
    },

    goToNext: () => {
      const { currentDate, viewType } = get();
      let newDate: Date;

      switch (viewType) {
        case "month":
          newDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1);
          break;
        case "week":
          newDate = new Date(currentDate.getTime() + 7 * 24 * 60 * 60 * 1000);
          break;
        case "day":
          newDate = new Date(currentDate.getTime() + 24 * 60 * 60 * 1000);
          break;
        default:
          newDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1);
      }

      set({ currentDate: newDate });
    },

    // ============================================
    // Form Modal
    // ============================================

    openForm: (event) => {
      set({ isFormOpen: true, editingEvent: event || null });
    },

    closeForm: () => {
      set({ isFormOpen: false, editingEvent: null });
    },

    // ============================================
    // Filters
    // ============================================

    setFilters: (filters) => {
      set((state) => ({
        filters: { ...state.filters, ...filters },
      }));
    },

    clearFilters: () => {
      set({ filters: initialFilters });
    },

    // ============================================
    // Error Handling
    // ============================================

    setError: (error) => {
      set({ error });
    },

    clearError: () => {
      set({ error: null });
    },
  }))
);

// ============================================
// Helper Functions
// ============================================

function applyFilters(events: HouseholdEvent[], filters: EventFilters): HouseholdEvent[] {
  let filtered = [...events];

  if (filters.type) {
    filtered = filtered.filter((e) => e.type === filters.type);
  }

  if (!filters.showPrivate) {
    filtered = filtered.filter((e) => !e.isPrivate);
  }

  if (filters.tags.length > 0) {
    filtered = filtered.filter((e) => filters.tags.some((tag) => e.tags.includes(tag)));
  }

  if (filters.searchQuery) {
    const search = filters.searchQuery.toLowerCase();
    filtered = filtered.filter(
      (e) =>
        e.title.toLowerCase().includes(search) ||
        e.description?.toLowerCase().includes(search) ||
        e.location.name?.toLowerCase().includes(search)
    );
  }

  return filtered;
}

// ============================================
// Selectors
// ============================================

export const selectEvents = (state: EventStore) => state.events;
export const selectSelectedEvent = (state: EventStore) => state.selectedEvent;
export const selectCurrentDate = (state: EventStore) => state.currentDate;
export const selectViewType = (state: EventStore) => state.viewType;
export const selectStats = (state: EventStore) => state.stats;
export const selectFilters = (state: EventStore) => state.filters;
export const selectIsLoading = (state: EventStore) => state.isLoading;
export const selectIsCreating = (state: EventStore) => state.isCreating;
export const selectIsUpdating = (state: EventStore) => state.isUpdating;
export const selectError = (state: EventStore) => state.error;
export const selectIsFormOpen = (state: EventStore) => state.isFormOpen;
export const selectEditingEvent = (state: EventStore) => state.editingEvent;

export const selectFilteredEvents = (state: EventStore) => {
  return applyFilters(state.events, state.filters);
};

export const selectCalendarEvents = (state: EventStore) => {
  const filtered = applyFilters(state.events, state.filters);
  return toCalendarEvents(filtered);
};

export const selectEventsByDate = (date: Date) => (state: EventStore) => {
  const dayStart = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const dayEnd = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59);

  return state.events.filter((e) => {
    const eventDate = e.startDate.toDate();
    return eventDate >= dayStart && eventDate <= dayEnd;
  });
};

export const selectEventById = (id: string) => (state: EventStore) =>
  state.events.find((e) => e.id === id);

export const selectUpcomingEvents = (limit: number = 5) => (state: EventStore) => {
  const now = new Date();
  return state.events
    .filter((e) => e.startDate.toDate() >= now)
    .sort((a, b) => a.startDate.toMillis() - b.startDate.toMillis())
    .slice(0, limit);
};

export const selectTodaysEvents = (state: EventStore) => {
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);

  return state.events.filter((e) => {
    const eventDate = e.startDate.toDate();
    return eventDate >= startOfDay && eventDate <= endOfDay;
  });
};

export const selectEventTypes = (state: EventStore) => {
  const types = new Set<EventType>();
  state.events.forEach((e) => types.add(e.type));
  return Array.from(types);
};

export const selectAllTags = (state: EventStore) => {
  const tags = new Set<string>();
  state.events.forEach((e) => e.tags.forEach((tag) => tags.add(tag)));
  return Array.from(tags).sort();
};
