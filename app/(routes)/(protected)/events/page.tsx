"use client";

import { useState, useEffect, useMemo } from "react";
import { format } from "date-fns";
import { useAuthContext } from "@/components/providers/AuthProvider";
import {
  useEventStore,
  selectEvents,
  selectSelectedEvent,
  selectCurrentDate,
  selectCalendarViewType,
  selectEventStats,
  selectEventFilters,
  selectEventsLoading,
  selectEventCreating,
  selectEventUpdating,
  selectEventsError,
  selectIsFormOpen,
  selectEditingEvent,
  type CalendarViewType,
  type EventFilters,
} from "@/store";
import { CalendarView, EventForm, EventDetail } from "@/components/events";
import { Button, Alert } from "@/components/ui";
import { EVENT_TYPES, toCalendarEvents } from "@/services/events";
import type { EventType, HouseholdEvent } from "@/types/firestore";
import type { CreateEventInput, UpdateEventInput } from "@/services/events";

// ============================================
// Helper Functions
// ============================================

function applyEventFilters(
  events: HouseholdEvent[],
  filters: EventFilters
): HouseholdEvent[] {
  let filtered = events;

  if (filters.type) {
    filtered = filtered.filter((e) => e.type === filters.type);
  }

  if (!filters.showPrivate) {
    filtered = filtered.filter((e) => !e.isPrivate);
  }

  if (filters.tags.length > 0) {
    filtered = filtered.filter((e) =>
      filters.tags.some((tag) => e.tags.includes(tag))
    );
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
// Component
// ============================================

export default function EventsPage() {
  const { user } = useAuthContext();
  const [showMobileDetail, setShowMobileDetail] = useState(false);
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [newEventDate, setNewEventDate] = useState<Date | undefined>();

  // Event Store state - use stable selectors only
  const rawEvents = useEventStore(selectEvents);
  const selectedEvent = useEventStore(selectSelectedEvent);
  const currentDate = useEventStore(selectCurrentDate);
  const viewType = useEventStore(selectCalendarViewType);
  const stats = useEventStore(selectEventStats);
  const filters = useEventStore(selectEventFilters);
  const isLoading = useEventStore(selectEventsLoading);
  const isCreating = useEventStore(selectEventCreating);
  const isUpdating = useEventStore(selectEventUpdating);
  const error = useEventStore(selectEventsError);
  const isFormOpen = useEventStore(selectIsFormOpen);
  const editingEvent = useEventStore(selectEditingEvent);

  // Compute derived data with useMemo to avoid infinite loop
  const calendarEvents = useMemo(() => {
    const filtered = applyEventFilters(rawEvents, filters);
    return toCalendarEvents(filtered);
  }, [rawEvents, filters]);

  const allTags = useMemo(() => {
    const tags = new Set<string>();
    rawEvents.forEach((e) => e.tags.forEach((tag) => tags.add(tag)));
    return Array.from(tags).sort();
  }, [rawEvents]);

  // Event Store actions
  const {
    initialize,
    cleanup,
    createEvent,
    updateEvent,
    deleteEvent,
    selectEvent,
    selectEventById,
    updateAttendeeStatus,
    setCurrentDate,
    setViewType,
    goToToday,
    goToPrevious,
    goToNext,
    openForm,
    closeForm,
    setFilters,
    clearFilters,
    clearError,
  } = useEventStore();

  const isDeleting = useEventStore((state) => state.isDeleting);

  // TODO: Get actual household ID from user context
  const householdId = user?.uid ? "demo-household" : null;

  // Initialize store on mount
  useEffect(() => {
    if (householdId) {
      initialize(householdId);
    }

    return () => {
      cleanup();
    };
  }, [householdId, initialize, cleanup]);

  // Handlers
  const handleEventClick = (eventId: string) => {
    selectEventById(eventId);
    setShowMobileDetail(true);
  };

  const handleDateSelect = (start: Date, end: Date, allDay: boolean) => {
    setNewEventDate(start);
    openForm();
  };

  const handleEventDrop = async (eventId: string, start: Date, end: Date) => {
    await updateEvent(eventId, {
      startDate: start,
      endDate: end,
    });
  };

  const handleCloseDetail = () => {
    selectEvent(null);
    setShowMobileDetail(false);
  };

  const handleEditEvent = () => {
    if (selectedEvent) {
      openForm(selectedEvent);
      setShowMobileDetail(false);
    }
  };

  const handleDeleteEvent = async (eventId: string): Promise<boolean> => {
    const success = await deleteEvent(eventId);
    if (success) {
      setShowMobileDetail(false);
    }
    return success;
  };

  const handleFormSubmit = async (
    data: Omit<CreateEventInput, "householdId"> | UpdateEventInput
  ) => {
    if (!user?.uid) return;

    if (editingEvent) {
      await updateEvent(editingEvent.id, data as UpdateEventInput);
    } else {
      await createEvent(
        data as Omit<CreateEventInput, "householdId">,
        user.uid,
        user.displayName || "Unknown"
      );
    }
    setNewEventDate(undefined);
  };

  const handleFormCancel = () => {
    closeForm();
    setNewEventDate(undefined);
  };

  const handleTypeFilter = (type: EventType | null) => {
    setFilters({ type });
  };

  // View type label mapping
  const viewTypeLabels: Record<CalendarViewType, string> = {
    month: "Month",
    week: "Week",
    day: "Day",
    list: "List",
  };

  // Get current date label based on view type
  const getCurrentDateLabel = (): string => {
    switch (viewType) {
      case "month":
        return format(currentDate, "MMMM yyyy");
      case "week":
        return format(currentDate, "'Week of' MMM d, yyyy");
      case "day":
        return format(currentDate, "EEEE, MMMM d, yyyy");
      case "list":
        return format(currentDate, "MMMM yyyy");
      default:
        return format(currentDate, "MMMM yyyy");
    }
  };

  return (
    <div className="flex h-[calc(100vh-64px)] flex-col bg-cream-50">
      {/* Page Header */}
      <div className="border-b border-cream-200 bg-white px-4 py-4 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            {/* Mobile filters button */}
            <button
              type="button"
              onClick={() => setShowMobileFilters(true)}
              className="text-charcoal-500 lg:hidden"
            >
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
              </svg>
            </button>

            <div>
              <h1 className="font-serif text-2xl text-charcoal-900">Calendar</h1>
              <p className="mt-1 text-sm text-charcoal-500">
                {stats.total} events, {stats.today} today
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Button onClick={() => openForm()}>
              <svg
                className="-ml-1 mr-2 h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 4v16m8-8H4"
                />
              </svg>
              New Event
            </Button>
          </div>
        </div>

        {/* Calendar Navigation */}
        <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          {/* Date Navigation */}
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={goToToday}>
              Today
            </Button>
            <div className="flex items-center rounded-sm border border-cream-200">
              <button
                type="button"
                onClick={goToPrevious}
                className="p-2 text-charcoal-500 hover:bg-cream-50"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <button
                type="button"
                onClick={goToNext}
                className="p-2 text-charcoal-500 hover:bg-cream-50"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
            <span className="text-lg font-medium text-charcoal-900">{getCurrentDateLabel()}</span>
          </div>

          {/* View Type Selector */}
          <div className="flex items-center rounded-sm border border-cream-200 bg-white">
            {(["month", "week", "day", "list"] as CalendarViewType[]).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setViewType(type)}
                className={`px-3 py-1.5 text-sm font-medium transition-colors ${
                  viewType === type
                    ? "bg-primary-600 text-white"
                    : "text-charcoal-600 hover:bg-cream-50"
                }`}
              >
                {viewTypeLabels[type]}
              </button>
            ))}
          </div>
        </div>

        {/* Type Filter Pills (Desktop) */}
        <div className="mt-4 hidden flex-wrap gap-2 lg:flex">
          <button
            type="button"
            onClick={() => handleTypeFilter(null)}
            className={`rounded-full px-3 py-1 text-sm transition-colors ${
              filters.type === null
                ? "bg-charcoal-900 text-white"
                : "bg-cream-100 text-charcoal-700 hover:bg-cream-200"
            }`}
          >
            All Events
          </button>
          {EVENT_TYPES.map((eventType) => (
            <button
              key={eventType.value}
              type="button"
              onClick={() => handleTypeFilter(eventType.value)}
              className={`rounded-full px-3 py-1 text-sm transition-colors ${
                filters.type === eventType.value
                  ? "text-white"
                  : "bg-cream-100 text-charcoal-700 hover:bg-cream-200"
              }`}
              style={
                filters.type === eventType.value
                  ? { backgroundColor: eventType.color }
                  : undefined
              }
            >
              {eventType.label}
            </button>
          ))}
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="px-4 pt-4 sm:px-6">
          <Alert variant="error" onClose={clearError}>{error}</Alert>
        </div>
      )}

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Calendar */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="rounded-sm border border-cream-200 bg-white p-4 shadow-editorial">
            <CalendarView
              events={calendarEvents}
              currentDate={currentDate}
              viewType={viewType}
              onEventClick={handleEventClick}
              onDateSelect={handleDateSelect}
              onEventDrop={handleEventDrop}
              onDateChange={setCurrentDate}
              onViewChange={setViewType}
              isLoading={isLoading}
            />
          </div>
        </main>

        {/* Event Detail Sidebar (Desktop) */}
        {selectedEvent && (
          <aside className="hidden w-96 border-l border-cream-200 bg-white lg:block">
            <EventDetail
              event={selectedEvent}
              onEdit={handleEditEvent}
              onDelete={handleDeleteEvent}
              onClose={handleCloseDetail}
              onUpdateAttendeeStatus={updateAttendeeStatus}
              isUpdating={isUpdating}
              isDeleting={isDeleting}
              currentUserId={user?.uid}
            />
          </aside>
        )}
      </div>

      {/* Mobile Detail Modal */}
      {showMobileDetail && selectedEvent && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-charcoal-900/50"
            onClick={handleCloseDetail}
          />
          <div className="absolute bottom-0 left-0 right-0 max-h-[85vh] overflow-y-auto rounded-t-lg bg-white">
            <EventDetail
              event={selectedEvent}
              onEdit={handleEditEvent}
              onDelete={handleDeleteEvent}
              onClose={handleCloseDetail}
              onUpdateAttendeeStatus={updateAttendeeStatus}
              isUpdating={isUpdating}
              isDeleting={isDeleting}
              currentUserId={user?.uid}
            />
          </div>
        </div>
      )}

      {/* Mobile Filters Modal */}
      {showMobileFilters && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-charcoal-900/50"
            onClick={() => setShowMobileFilters(false)}
          />
          <div className="absolute bottom-0 left-0 right-0 max-h-[85vh] overflow-y-auto rounded-t-lg bg-white p-4">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-serif text-lg text-charcoal-900">Filters</h2>
              <button
                type="button"
                onClick={() => setShowMobileFilters(false)}
                className="text-charcoal-400"
              >
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <h3 className="mb-2 text-sm font-medium text-charcoal-700">Event Type</h3>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      handleTypeFilter(null);
                      setShowMobileFilters(false);
                    }}
                    className={`rounded-full px-3 py-1 text-sm transition-colors ${
                      filters.type === null
                        ? "bg-charcoal-900 text-white"
                        : "bg-cream-100 text-charcoal-700"
                    }`}
                  >
                    All Events
                  </button>
                  {EVENT_TYPES.map((eventType) => (
                    <button
                      key={eventType.value}
                      type="button"
                      onClick={() => {
                        handleTypeFilter(eventType.value);
                        setShowMobileFilters(false);
                      }}
                      className={`rounded-full px-3 py-1 text-sm transition-colors ${
                        filters.type === eventType.value
                          ? "text-white"
                          : "bg-cream-100 text-charcoal-700"
                      }`}
                      style={
                        filters.type === eventType.value
                          ? { backgroundColor: eventType.color }
                          : undefined
                      }
                    >
                      {eventType.label}
                    </button>
                  ))}
                </div>
              </div>

              {allTags.length > 0 && (
                <div>
                  <h3 className="mb-2 text-sm font-medium text-charcoal-700">Tags</h3>
                  <div className="flex flex-wrap gap-2">
                    {allTags.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => {
                          if (filters.tags.includes(tag)) {
                            setFilters({
                              tags: filters.tags.filter((t) => t !== tag),
                            });
                          } else {
                            setFilters({ tags: [...filters.tags, tag] });
                          }
                        }}
                        className={`rounded-full px-3 py-1 text-sm transition-colors ${
                          filters.tags.includes(tag)
                            ? "bg-primary-600 text-white"
                            : "bg-cream-100 text-charcoal-700"
                        }`}
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {(filters.type || filters.tags.length > 0) && (
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    clearFilters();
                    setShowMobileFilters(false);
                  }}
                >
                  Clear Filters
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Event Form Modal */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-charcoal-900/50"
            onClick={handleFormCancel}
          />
          <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-sm bg-white p-6 shadow-editorial">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="font-serif text-xl text-charcoal-900">
                {editingEvent ? "Edit Event" : "New Event"}
              </h2>
              <button
                type="button"
                onClick={handleFormCancel}
                className="text-charcoal-400 hover:text-charcoal-600"
              >
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <EventForm
              event={editingEvent}
              onSubmit={handleFormSubmit}
              onCancel={handleFormCancel}
              isLoading={isCreating || isUpdating}
              initialDate={newEventDate}
            />
          </div>
        </div>
      )}
    </div>
  );
}
