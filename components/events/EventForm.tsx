"use client";

import { useState, useEffect } from "react";
import { format } from "date-fns";
import { Button, Input, Select, Textarea } from "@/components/ui";
import { EVENT_TYPES, REMINDER_OPTIONS, DEFAULT_EVENT_COLORS } from "@/services/events";
import type { HouseholdEvent, EventType, RecurrenceFrequency } from "@/types/firestore";
import type { CreateEventInput, UpdateEventInput } from "@/services/events";

// ============================================
// Types
// ============================================

interface EventFormProps {
  event?: HouseholdEvent | null;
  onSubmit: (data: Omit<CreateEventInput, "householdId"> | UpdateEventInput) => Promise<void>;
  onCancel: () => void;
  isLoading?: boolean;
  initialDate?: Date;
}

interface FormData {
  title: string;
  description: string;
  type: EventType;
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
  isAllDay: boolean;
  isRecurring: boolean;
  recurrenceFrequency: RecurrenceFrequency;
  recurrenceInterval: string;
  recurrenceEndDate: string;
  locationName: string;
  locationAddress: string;
  isVirtual: boolean;
  meetingUrl: string;
  attendees: string;
  reminders: number[];
  color: string;
  notes: string;
  isPrivate: boolean;
  tags: string;
}

// ============================================
// Component
// ============================================

export function EventForm({
  event,
  onSubmit,
  onCancel,
  isLoading,
  initialDate,
}: EventFormProps) {
  const isEditing = !!event;
  const defaultDate = initialDate || new Date();

  const [formData, setFormData] = useState<FormData>({
    title: "",
    description: "",
    type: "appointment",
    startDate: format(defaultDate, "yyyy-MM-dd"),
    startTime: "09:00",
    endDate: format(defaultDate, "yyyy-MM-dd"),
    endTime: "10:00",
    isAllDay: false,
    isRecurring: false,
    recurrenceFrequency: "weekly",
    recurrenceInterval: "1",
    recurrenceEndDate: "",
    locationName: "",
    locationAddress: "",
    isVirtual: false,
    meetingUrl: "",
    attendees: "",
    reminders: [60],
    color: DEFAULT_EVENT_COLORS[0],
    notes: "",
    isPrivate: false,
    tags: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  // Initialize form with event data if editing
  useEffect(() => {
    if (event) {
      const startDate = event.startDate.toDate();
      const endDate = event.endDate.toDate();

      setFormData({
        title: event.title,
        description: event.description || "",
        type: event.type,
        startDate: format(startDate, "yyyy-MM-dd"),
        startTime: format(startDate, "HH:mm"),
        endDate: format(endDate, "yyyy-MM-dd"),
        endTime: format(endDate, "HH:mm"),
        isAllDay: event.isAllDay,
        isRecurring: event.isRecurring,
        recurrenceFrequency: event.recurrence?.frequency || "weekly",
        recurrenceInterval: String(event.recurrence?.interval || 1),
        recurrenceEndDate: event.recurrence?.endDate
          ? format(event.recurrence.endDate.toDate(), "yyyy-MM-dd")
          : "",
        locationName: event.location.name || "",
        locationAddress: event.location.address || "",
        isVirtual: event.location.virtual,
        meetingUrl: event.location.meetingUrl || "",
        attendees: event.attendees.map((a) => a.name).join(", "),
        reminders: event.reminders,
        color: event.color || DEFAULT_EVENT_COLORS[0],
        notes: event.notes || "",
        isPrivate: event.isPrivate,
        tags: event.tags.join(", "),
      });
    }
  }, [event]);

  // Validation
  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.title.trim()) {
      newErrors.title = "Title is required";
    }

    if (!formData.startDate) {
      newErrors.startDate = "Start date is required";
    }

    if (!formData.endDate) {
      newErrors.endDate = "End date is required";
    }

    // Validate end date is after start date
    const start = new Date(`${formData.startDate}T${formData.startTime}`);
    const end = new Date(`${formData.endDate}T${formData.endTime}`);
    if (end < start) {
      newErrors.endDate = "End date must be after start date";
    }

    if (formData.isVirtual && formData.meetingUrl && !isValidUrl(formData.meetingUrl)) {
      newErrors.meetingUrl = "Please enter a valid URL";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const isValidUrl = (string: string): boolean => {
    try {
      new URL(string);
      return true;
    } catch {
      return false;
    }
  };

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validate()) return;

    const startDateTime = formData.isAllDay
      ? new Date(`${formData.startDate}T00:00:00`)
      : new Date(`${formData.startDate}T${formData.startTime}`);

    const endDateTime = formData.isAllDay
      ? new Date(`${formData.endDate}T23:59:59`)
      : new Date(`${formData.endDate}T${formData.endTime}`);

    const submitData: Omit<CreateEventInput, "householdId"> = {
      title: formData.title.trim(),
      description: formData.description.trim() || undefined,
      type: formData.type,
      startDate: startDateTime,
      endDate: endDateTime,
      isAllDay: formData.isAllDay,
      isRecurring: formData.isRecurring,
      recurrence: formData.isRecurring
        ? {
            frequency: formData.recurrenceFrequency,
            interval: parseInt(formData.recurrenceInterval) || 1,
            endDate: formData.recurrenceEndDate
              ? new Date(formData.recurrenceEndDate)
              : undefined,
          }
        : undefined,
      location: {
        name: formData.locationName.trim() || undefined,
        address: formData.locationAddress.trim() || undefined,
        virtual: formData.isVirtual,
        meetingUrl: formData.meetingUrl.trim() || undefined,
      },
      attendees: formData.attendees
        .split(",")
        .map((name) => name.trim())
        .filter((name) => name)
        .map((name) => ({ name })),
      reminders: formData.reminders,
      color: formData.color,
      notes: formData.notes.trim() || undefined,
      isPrivate: formData.isPrivate,
      tags: formData.tags
        .split(",")
        .map((tag) => tag.trim())
        .filter((tag) => tag),
    };

    await onSubmit(submitData);
  };

  // Toggle reminder
  const toggleReminder = (minutes: number) => {
    setFormData((prev) => ({
      ...prev,
      reminders: prev.reminders.includes(minutes)
        ? prev.reminders.filter((r) => r !== minutes)
        : [...prev.reminders, minutes],
    }));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Basic Info */}
      <div className="space-y-4">
        <h3 className="font-medium text-charcoal-900">Event Details</h3>

        <Input
          label="Title"
          value={formData.title}
          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          error={errors.title}
          required
        />

        <Textarea
          label="Description"
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          rows={3}
          placeholder="Add a description..."
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Event Type"
            value={formData.type}
            onChange={(e) => {
              const type = e.target.value as EventType;
              const typeColor = EVENT_TYPES.find((t) => t.value === type)?.color;
              setFormData({
                ...formData,
                type,
                color: typeColor || formData.color,
              });
            }}
            options={EVENT_TYPES.map((t) => ({ value: t.value, label: t.label }))}
          />

          <div>
            <label className="mb-1 block text-sm font-medium text-charcoal-700">
              Color
            </label>
            <div className="flex flex-wrap gap-2">
              {DEFAULT_EVENT_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setFormData({ ...formData, color })}
                  className={`h-8 w-8 rounded-full border-2 transition-all ${
                    formData.color === color
                      ? "border-charcoal-900 scale-110"
                      : "border-transparent hover:scale-105"
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Date & Time */}
      <div className="space-y-4 border-t border-cream-200 pt-6">
        <h3 className="font-medium text-charcoal-900">Date & Time</h3>

        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="isAllDay"
            checked={formData.isAllDay}
            onChange={(e) => setFormData({ ...formData, isAllDay: e.target.checked })}
            className="h-4 w-4 rounded border-cream-300 text-primary-600 focus:ring-primary-500"
          />
          <label htmlFor="isAllDay" className="text-sm text-charcoal-700">
            All-day event
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Start Date"
            type="date"
            value={formData.startDate}
            onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
            error={errors.startDate}
            required
          />
          {!formData.isAllDay && (
            <Input
              label="Start Time"
              type="time"
              value={formData.startTime}
              onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
            />
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="End Date"
            type="date"
            value={formData.endDate}
            onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
            error={errors.endDate}
            required
          />
          {!formData.isAllDay && (
            <Input
              label="End Time"
              type="time"
              value={formData.endTime}
              onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
            />
          )}
        </div>
      </div>

      {/* Recurrence */}
      <div className="space-y-4 border-t border-cream-200 pt-6">
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="isRecurring"
            checked={formData.isRecurring}
            onChange={(e) => setFormData({ ...formData, isRecurring: e.target.checked })}
            className="h-4 w-4 rounded border-cream-300 text-primary-600 focus:ring-primary-500"
          />
          <label htmlFor="isRecurring" className="font-medium text-charcoal-900">
            Repeat
          </label>
        </div>

        {formData.isRecurring && (
          <div className="ml-6 space-y-4">
            <div className="flex items-center gap-2">
              <span className="text-sm text-charcoal-700">Every</span>
              <Input
                type="number"
                min="1"
                value={formData.recurrenceInterval}
                onChange={(e) =>
                  setFormData({ ...formData, recurrenceInterval: e.target.value })
                }
                className="w-20"
              />
              <Select
                value={formData.recurrenceFrequency}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    recurrenceFrequency: e.target.value as RecurrenceFrequency,
                  })
                }
                options={[
                  { value: "daily", label: "day(s)" },
                  { value: "weekly", label: "week(s)" },
                  { value: "biweekly", label: "2 weeks" },
                  { value: "monthly", label: "month(s)" },
                  { value: "quarterly", label: "quarter(s)" },
                  { value: "yearly", label: "year(s)" },
                ]}
                className="w-32"
              />
            </div>

            <Input
              label="End Repeat (optional)"
              type="date"
              value={formData.recurrenceEndDate}
              onChange={(e) =>
                setFormData({ ...formData, recurrenceEndDate: e.target.value })
              }
            />
          </div>
        )}
      </div>

      {/* Location */}
      <div className="space-y-4 border-t border-cream-200 pt-6">
        <h3 className="font-medium text-charcoal-900">Location</h3>

        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="isVirtual"
            checked={formData.isVirtual}
            onChange={(e) => setFormData({ ...formData, isVirtual: e.target.checked })}
            className="h-4 w-4 rounded border-cream-300 text-primary-600 focus:ring-primary-500"
          />
          <label htmlFor="isVirtual" className="text-sm text-charcoal-700">
            Virtual meeting
          </label>
        </div>

        {formData.isVirtual ? (
          <Input
            label="Meeting URL"
            type="url"
            value={formData.meetingUrl}
            onChange={(e) => setFormData({ ...formData, meetingUrl: e.target.value })}
            placeholder="https://zoom.us/j/..."
            error={errors.meetingUrl}
          />
        ) : (
          <>
            <Input
              label="Location Name"
              value={formData.locationName}
              onChange={(e) => setFormData({ ...formData, locationName: e.target.value })}
              placeholder="e.g., Home, Office, Coffee Shop"
            />
            <Input
              label="Address"
              value={formData.locationAddress}
              onChange={(e) =>
                setFormData({ ...formData, locationAddress: e.target.value })
              }
              placeholder="Enter address..."
            />
          </>
        )}
      </div>

      {/* Attendees */}
      <div className="space-y-4 border-t border-cream-200 pt-6">
        <h3 className="font-medium text-charcoal-900">Attendees</h3>
        <Input
          label="Invite People"
          value={formData.attendees}
          onChange={(e) => setFormData({ ...formData, attendees: e.target.value })}
          placeholder="John, Jane, Service Provider"
          helperText="Separate names with commas"
        />
      </div>

      {/* Reminders */}
      <div className="space-y-4 border-t border-cream-200 pt-6">
        <h3 className="font-medium text-charcoal-900">Reminders</h3>
        <div className="flex flex-wrap gap-2">
          {REMINDER_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => toggleReminder(option.value)}
              className={`rounded-full px-3 py-1 text-sm transition-colors ${
                formData.reminders.includes(option.value)
                  ? "bg-primary-600 text-white"
                  : "bg-cream-100 text-charcoal-700 hover:bg-cream-200"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {/* Additional Options */}
      <div className="space-y-4 border-t border-cream-200 pt-6">
        <h3 className="font-medium text-charcoal-900">Additional Options</h3>

        <Textarea
          label="Notes"
          value={formData.notes}
          onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
          rows={2}
          placeholder="Add any notes..."
        />

        <Input
          label="Tags"
          value={formData.tags}
          onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
          placeholder="meeting, important, quarterly"
          helperText="Separate tags with commas"
        />

        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="isPrivate"
            checked={formData.isPrivate}
            onChange={(e) => setFormData({ ...formData, isPrivate: e.target.checked })}
            className="h-4 w-4 rounded border-cream-300 text-primary-600 focus:ring-primary-500"
          />
          <label htmlFor="isPrivate" className="text-sm text-charcoal-700">
            Private event (only visible to you)
          </label>
        </div>
      </div>

      {/* Actions */}
      <div className="flex justify-end gap-3 border-t border-cream-200 pt-6">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isLoading}>
          Cancel
        </Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? (
            <>
              <svg
                className="-ml-1 mr-2 h-4 w-4 animate-spin"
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
              Saving...
            </>
          ) : isEditing ? (
            "Update Event"
          ) : (
            "Create Event"
          )}
        </Button>
      </div>
    </form>
  );
}
