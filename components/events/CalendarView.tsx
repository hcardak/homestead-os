"use client";

import { useRef, useEffect } from "react";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import listPlugin from "@fullcalendar/list";
import interactionPlugin from "@fullcalendar/interaction";
import type { EventClickArg, DateSelectArg, EventDropArg } from "@fullcalendar/core";
import type { CalendarEvent } from "@/services/events";
import type { CalendarViewType } from "@/store/eventStore";

// ============================================
// Types
// ============================================

interface CalendarViewProps {
  events: CalendarEvent[];
  currentDate: Date;
  viewType: CalendarViewType;
  onEventClick?: (eventId: string) => void;
  onDateSelect?: (start: Date, end: Date, allDay: boolean) => void;
  onEventDrop?: (eventId: string, start: Date, end: Date) => void;
  onDateChange?: (date: Date) => void;
  onViewChange?: (view: CalendarViewType) => void;
  isLoading?: boolean;
}

// ============================================
// Component
// ============================================

export function CalendarView({
  events,
  currentDate,
  viewType,
  onEventClick,
  onDateSelect,
  onEventDrop,
  onDateChange,
  onViewChange,
  isLoading,
}: CalendarViewProps) {
  const calendarRef = useRef<FullCalendar>(null);

  // Sync current date with calendar
  useEffect(() => {
    if (calendarRef.current) {
      const calendarApi = calendarRef.current.getApi();
      calendarApi.gotoDate(currentDate);
    }
  }, [currentDate]);

  // Sync view type with calendar
  useEffect(() => {
    if (calendarRef.current) {
      const calendarApi = calendarRef.current.getApi();
      const fcViewType = mapViewType(viewType);
      if (calendarApi.view.type !== fcViewType) {
        calendarApi.changeView(fcViewType);
      }
    }
  }, [viewType]);

  // Map our view types to FullCalendar view types
  const mapViewType = (type: CalendarViewType): string => {
    switch (type) {
      case "month":
        return "dayGridMonth";
      case "week":
        return "timeGridWeek";
      case "day":
        return "timeGridDay";
      case "list":
        return "listWeek";
      default:
        return "dayGridMonth";
    }
  };

  // Map FullCalendar view types back to our types
  const mapFCViewType = (fcType: string): CalendarViewType => {
    switch (fcType) {
      case "dayGridMonth":
        return "month";
      case "timeGridWeek":
        return "week";
      case "timeGridDay":
        return "day";
      case "listWeek":
      case "listMonth":
        return "list";
      default:
        return "month";
    }
  };

  // Handle event click
  const handleEventClick = (info: EventClickArg) => {
    onEventClick?.(info.event.id);
  };

  // Handle date selection for creating new events
  const handleDateSelect = (info: DateSelectArg) => {
    onDateSelect?.(info.start, info.end, info.allDay);
  };

  // Handle event drag and drop
  const handleEventDrop = (info: EventDropArg) => {
    if (info.event.start && info.event.end) {
      onEventDrop?.(info.event.id, info.event.start, info.event.end);
    }
  };

  // Handle date navigation
  const handleDatesSet = (info: { start: Date; end: Date; view: { type: string } }) => {
    // Get the middle of the visible range as the "current" date
    const midDate = new Date((info.start.getTime() + info.end.getTime()) / 2);
    onDateChange?.(midDate);

    // Update view type if it changed
    const newViewType = mapFCViewType(info.view.type);
    if (newViewType !== viewType) {
      onViewChange?.(newViewType);
    }
  };

  // Transform events for FullCalendar
  const calendarEvents = events.map((event) => ({
    id: event.id,
    title: event.title,
    start: event.start,
    end: event.end,
    allDay: event.allDay,
    backgroundColor: event.color,
    borderColor: event.color,
    extendedProps: event.extendedProps,
  }));

  return (
    <div className="calendar-container relative">
      {/* Loading overlay */}
      {isLoading && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/50">
          <svg
            className="h-8 w-8 animate-spin text-primary-600"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
        </div>
      )}

      <FullCalendar
        ref={calendarRef}
        plugins={[dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin]}
        initialView={mapViewType(viewType)}
        initialDate={currentDate}
        events={calendarEvents}
        headerToolbar={false} // We use custom header
        editable={true}
        selectable={true}
        selectMirror={true}
        dayMaxEvents={3}
        weekends={true}
        eventClick={handleEventClick}
        select={handleDateSelect}
        eventDrop={handleEventDrop}
        datesSet={handleDatesSet}
        height="auto"
        eventTimeFormat={{
          hour: "numeric",
          minute: "2-digit",
          meridiem: "short",
        }}
        slotMinTime="06:00:00"
        slotMaxTime="22:00:00"
        allDaySlot={true}
        nowIndicator={true}
        eventDisplay="block"
        eventClassNames="cursor-pointer"
        dayCellClassNames="hover:bg-cream-50"
        eventContent={(eventInfo) => (
          <div className="overflow-hidden p-1">
            <div className="truncate text-xs font-medium">
              {eventInfo.event.title}
            </div>
            {!eventInfo.event.allDay && eventInfo.timeText && (
              <div className="truncate text-xs opacity-75">{eventInfo.timeText}</div>
            )}
          </div>
        )}
      />

      {/* Custom styles */}
      <style jsx global>{`
        .calendar-container .fc {
          --fc-border-color: #e8e4df;
          --fc-button-bg-color: #f5f3f0;
          --fc-button-border-color: #e8e4df;
          --fc-button-text-color: #3d3d3d;
          --fc-button-hover-bg-color: #e8e4df;
          --fc-button-hover-border-color: #d4cfc8;
          --fc-button-active-bg-color: #d4cfc8;
          --fc-today-bg-color: #faf9f7;
          --fc-page-bg-color: #ffffff;
          --fc-neutral-bg-color: #f5f3f0;
          --fc-list-event-hover-bg-color: #faf9f7;
          font-family: inherit;
        }

        .calendar-container .fc-theme-standard td,
        .calendar-container .fc-theme-standard th {
          border-color: var(--fc-border-color);
        }

        .calendar-container .fc-col-header-cell {
          background-color: var(--fc-neutral-bg-color);
          padding: 8px;
        }

        .calendar-container .fc-col-header-cell-cushion {
          color: #6b6b6b;
          font-weight: 500;
          text-transform: uppercase;
          font-size: 0.75rem;
          letter-spacing: 0.05em;
        }

        .calendar-container .fc-daygrid-day-number {
          color: #3d3d3d;
          font-weight: 500;
          padding: 8px;
        }

        .calendar-container .fc-daygrid-day.fc-day-today .fc-daygrid-day-number {
          background-color: #6366f1;
          color: white;
          border-radius: 50%;
          width: 28px;
          height: 28px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .calendar-container .fc-event {
          border-radius: 4px;
          border: none;
          font-size: 0.75rem;
        }

        .calendar-container .fc-event:hover {
          opacity: 0.9;
        }

        .calendar-container .fc-daygrid-event {
          margin: 1px 2px;
        }

        .calendar-container .fc-timegrid-event {
          border-radius: 4px;
        }

        .calendar-container .fc-list-event:hover td {
          background-color: var(--fc-list-event-hover-bg-color);
        }

        .calendar-container .fc-list-day-cushion {
          background-color: var(--fc-neutral-bg-color);
        }

        .calendar-container .fc-timegrid-slot {
          height: 40px;
        }

        .calendar-container .fc-timegrid-slot-label {
          font-size: 0.75rem;
          color: #6b6b6b;
        }

        .calendar-container .fc-more-link {
          color: #6366f1;
          font-weight: 500;
        }

        .calendar-container .fc-popover {
          border-radius: 8px;
          box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);
        }

        .calendar-container .fc-popover-header {
          background-color: var(--fc-neutral-bg-color);
          padding: 8px 12px;
        }
      `}</style>
    </div>
  );
}
