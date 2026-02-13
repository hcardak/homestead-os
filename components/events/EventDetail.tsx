"use client";

import { useState } from "react";
import { format } from "date-fns";
import { Button } from "@/components/ui";
import { EVENT_TYPES, REMINDER_OPTIONS } from "@/services/events";
import type { HouseholdEvent, EventAttendee } from "@/types/firestore";

// ============================================
// Types
// ============================================

interface EventDetailProps {
  event: HouseholdEvent;
  onEdit?: () => void;
  onDelete?: (eventId: string) => Promise<boolean>;
  onClose?: () => void;
  onUpdateAttendeeStatus?: (
    eventId: string,
    attendeeName: string,
    status: EventAttendee["status"]
  ) => Promise<boolean>;
  isUpdating?: boolean;
  isDeleting?: boolean;
  currentUserId?: string;
}

// ============================================
// Helper Functions
// ============================================

function getAttendeeStatusColor(status: EventAttendee["status"]): string {
  switch (status) {
    case "accepted":
      return "bg-sage-100 text-sage-800";
    case "declined":
      return "bg-terracotta-100 text-terracotta-800";
    case "tentative":
      return "bg-amber-100 text-amber-800";
    default:
      return "bg-charcoal-100 text-charcoal-800";
  }
}

function getAttendeeStatusLabel(status: EventAttendee["status"]): string {
  switch (status) {
    case "accepted":
      return "Accepted";
    case "declined":
      return "Declined";
    case "tentative":
      return "Maybe";
    default:
      return "Pending";
  }
}

function formatReminderTime(minutes: number): string {
  const option = REMINDER_OPTIONS.find((r) => r.value === minutes);
  return option?.label || `${minutes} minutes before`;
}

// ============================================
// Component
// ============================================

export function EventDetail({
  event,
  onEdit,
  onDelete,
  onClose,
  onUpdateAttendeeStatus,
  isUpdating,
  isDeleting,
  currentUserId,
}: EventDetailProps) {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const eventType = EVENT_TYPES.find((t) => t.value === event.type);
  const startDate = event.startDate.toDate();
  const endDate = event.endDate.toDate();

  const handleDelete = async () => {
    if (onDelete) {
      const success = await onDelete(event.id);
      if (success && onClose) {
        onClose();
      }
    }
  };

  // Check if current user is an attendee
  const currentUserAttendee = event.attendees.find(
    (a) => a.userId === currentUserId
  );

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div
        className="border-b border-cream-200 p-4"
        style={{ borderTopColor: event.color || eventType?.color }}
      >
        <div
          className="mb-3 h-1 w-full rounded"
          style={{ backgroundColor: event.color || eventType?.color }}
        />
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h2 className="font-serif text-xl text-charcoal-900">{event.title}</h2>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span
                className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium"
                style={{
                  backgroundColor: `${eventType?.color}20`,
                  color: eventType?.color,
                }}
              >
                {eventType?.label}
              </span>
              {event.isRecurring && (
                <span className="inline-flex items-center rounded-full bg-charcoal-100 px-2.5 py-0.5 text-xs font-medium text-charcoal-700">
                  <svg
                    className="mr-1 h-3 w-3"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                    />
                  </svg>
                  Recurring
                </span>
              )}
              {event.isPrivate && (
                <span className="inline-flex items-center rounded-full bg-charcoal-100 px-2.5 py-0.5 text-xs font-medium text-charcoal-700">
                  <svg
                    className="mr-1 h-3 w-3"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                    />
                  </svg>
                  Private
                </span>
              )}
            </div>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="text-charcoal-400 hover:text-charcoal-600"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4">
        <div className="space-y-6">
          {/* Date & Time */}
          <div className="flex items-start gap-3">
            <svg
              className="h-5 w-5 text-charcoal-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
            <div>
              <p className="font-medium text-charcoal-900">
                {event.isAllDay
                  ? format(startDate, "EEEE, MMMM d, yyyy")
                  : format(startDate, "EEEE, MMMM d, yyyy")}
              </p>
              {!event.isAllDay && (
                <p className="text-sm text-charcoal-600">
                  {format(startDate, "h:mm a")} - {format(endDate, "h:mm a")}
                </p>
              )}
              {event.isAllDay && (
                <p className="text-sm text-charcoal-500">All day</p>
              )}
              {!isSameDay(startDate, endDate) && (
                <p className="text-sm text-charcoal-600">
                  to {format(endDate, "EEEE, MMMM d, yyyy")}
                  {!event.isAllDay && ` at ${format(endDate, "h:mm a")}`}
                </p>
              )}
            </div>
          </div>

          {/* Location */}
          {(event.location.name || event.location.address || event.location.meetingUrl) && (
            <div className="flex items-start gap-3">
              <svg
                className="h-5 w-5 text-charcoal-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                {event.location.virtual ? (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
                  />
                ) : (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                  />
                )}
              </svg>
              <div>
                {event.location.name && (
                  <p className="font-medium text-charcoal-900">{event.location.name}</p>
                )}
                {event.location.address && (
                  <p className="text-sm text-charcoal-600">{event.location.address}</p>
                )}
                {event.location.meetingUrl && (
                  <a
                    href={event.location.meetingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-flex items-center text-sm text-primary-600 hover:text-primary-700"
                  >
                    Join Meeting
                    <svg className="ml-1 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                      />
                    </svg>
                  </a>
                )}
              </div>
            </div>
          )}

          {/* Description */}
          {event.description && (
            <div className="flex items-start gap-3">
              <svg
                className="h-5 w-5 text-charcoal-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M4 6h16M4 12h16M4 18h7"
                />
              </svg>
              <p className="text-charcoal-700">{event.description}</p>
            </div>
          )}

          {/* Attendees */}
          {event.attendees.length > 0 && (
            <div className="flex items-start gap-3">
              <svg
                className="h-5 w-5 text-charcoal-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                />
              </svg>
              <div className="flex-1">
                <p className="mb-2 text-sm font-medium text-charcoal-900">
                  {event.attendees.length} attendee{event.attendees.length !== 1 ? "s" : ""}
                </p>
                <div className="space-y-2">
                  {event.attendees.map((attendee) => (
                    <div
                      key={attendee.name}
                      className="flex items-center justify-between rounded-sm bg-cream-50 px-3 py-2"
                    >
                      <div className="flex items-center gap-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-charcoal-200 text-sm font-medium text-charcoal-700">
                          {attendee.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-charcoal-900">
                            {attendee.name}
                          </p>
                          {attendee.email && (
                            <p className="text-xs text-charcoal-500">{attendee.email}</p>
                          )}
                        </div>
                      </div>
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${getAttendeeStatusColor(
                          attendee.status
                        )}`}
                      >
                        {getAttendeeStatusLabel(attendee.status)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* RSVP buttons for current user */}
                {currentUserAttendee && onUpdateAttendeeStatus && (
                  <div className="mt-3 flex gap-2">
                    <Button
                      variant={currentUserAttendee.status === "accepted" ? "primary" : "outline"}
                      size="sm"
                      onClick={() =>
                        onUpdateAttendeeStatus(event.id, currentUserAttendee.name, "accepted")
                      }
                      disabled={isUpdating}
                    >
                      Accept
                    </Button>
                    <Button
                      variant={currentUserAttendee.status === "tentative" ? "primary" : "outline"}
                      size="sm"
                      onClick={() =>
                        onUpdateAttendeeStatus(event.id, currentUserAttendee.name, "tentative")
                      }
                      disabled={isUpdating}
                    >
                      Maybe
                    </Button>
                    <Button
                      variant={currentUserAttendee.status === "declined" ? "danger" : "outline"}
                      size="sm"
                      onClick={() =>
                        onUpdateAttendeeStatus(event.id, currentUserAttendee.name, "declined")
                      }
                      disabled={isUpdating}
                    >
                      Decline
                    </Button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Reminders */}
          {event.reminders.length > 0 && (
            <div className="flex items-start gap-3">
              <svg
                className="h-5 w-5 text-charcoal-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                />
              </svg>
              <div>
                <p className="text-sm font-medium text-charcoal-900">Reminders</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {event.reminders.map((minutes) => (
                    <span
                      key={minutes}
                      className="rounded-full bg-cream-100 px-2 py-0.5 text-xs text-charcoal-600"
                    >
                      {formatReminderTime(minutes)}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Notes */}
          {event.notes && (
            <div className="flex items-start gap-3">
              <svg
                className="h-5 w-5 text-charcoal-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                />
              </svg>
              <div>
                <p className="text-sm font-medium text-charcoal-900">Notes</p>
                <p className="mt-1 text-sm text-charcoal-600">{event.notes}</p>
              </div>
            </div>
          )}

          {/* Tags */}
          {event.tags.length > 0 && (
            <div className="flex items-start gap-3">
              <svg
                className="h-5 w-5 text-charcoal-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
                />
              </svg>
              <div className="flex flex-wrap gap-1">
                {event.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-cream-100 px-2 py-0.5 text-xs text-charcoal-600"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Created by */}
          <div className="border-t border-cream-200 pt-4">
            <p className="text-xs text-charcoal-500">
              Created by {event.createdByName} on{" "}
              {format(event.createdAt.toDate(), "MMM d, yyyy")}
            </p>
          </div>
        </div>
      </div>

      {/* Delete Confirmation */}
      {showDeleteConfirm && (
        <div className="border-t border-cream-200 bg-terracotta-50 p-4">
          <p className="text-sm text-terracotta-800">
            Are you sure you want to delete this event? This action cannot be undone.
          </p>
          <div className="mt-3 flex gap-2">
            <Button variant="danger" size="sm" onClick={handleDelete} disabled={isDeleting}>
              {isDeleting ? "Deleting..." : "Delete"}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowDeleteConfirm(false)}
              disabled={isDeleting}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="border-t border-cream-200 p-4">
        <div className="flex flex-wrap gap-2">
          {onEdit && (
            <Button onClick={onEdit}>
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
                  d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                />
              </svg>
              Edit
            </Button>
          )}
          {onDelete && !showDeleteConfirm && (
            <Button variant="ghost" onClick={() => setShowDeleteConfirm(true)}>
              <svg
                className="-ml-1 mr-2 h-4 w-4 text-terracotta-600"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                />
              </svg>
              Delete
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

// Helper function
function isSameDay(date1: Date, date2: Date): boolean {
  return (
    date1.getFullYear() === date2.getFullYear() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getDate() === date2.getDate()
  );
}
