"use client";

import { useState, useEffect, FormEvent } from "react";
import { Button, Input, Select, Textarea } from "@/components/ui";
import type {
  Task,
  TaskStatus,
  TaskPriority,
  TaskCategory,
  RecurrenceFrequency,
  TaskChecklist,
} from "@/types/firestore";
import type { CreateTaskInput } from "@/services/tasks";

// ============================================
// Types
// ============================================

interface TaskFormData {
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  category: TaskCategory;
  assigneeId: string;
  assigneeName: string;
  dueDate: string;
  dueTime: string;
  estimatedTime: string;
  tags: string;
  notes: string;
  isRecurring: boolean;
  recurrenceFrequency: RecurrenceFrequency;
  recurrenceInterval: string;
  recurrenceDaysOfWeek: number[];
  recurrenceDayOfMonth: string;
  recurrenceEndDate: string;
  checklist: { text: string; completed: boolean }[];
}

interface FormErrors {
  title?: string;
  dueDate?: string;
  estimatedTime?: string;
  recurrenceInterval?: string;
  recurrenceDayOfMonth?: string;
}

interface InitialTaskData {
  title: string;
  description?: string;
  priority: TaskPriority;
  category: TaskCategory;
  estimatedTime?: number;
  tags?: string[];
  notes?: string;
  isRecurring: boolean;
  recurrence?: {
    frequency: RecurrenceFrequency;
    interval: number;
    daysOfWeek?: number[];
    dayOfMonth?: number;
  };
  checklist?: { text: string; completed: boolean }[];
}

interface TaskFormProps {
  task?: Task | null;
  initialData?: InitialTaskData;
  householdMembers?: { id: string; name: string }[];
  onSubmit: (data: Omit<CreateTaskInput, "householdId">) => Promise<void>;
  onCancel?: () => void;
  onSaveAsTemplate?: (data: InitialTaskData) => void;
  isLoading?: boolean;
}

// ============================================
// Options
// ============================================

const statusOptions = [
  { value: "pending", label: "Pending" },
  { value: "in_progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

const priorityOptions = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" },
];

const categoryOptions = [
  { value: "cleaning", label: "Cleaning" },
  { value: "shopping", label: "Shopping" },
  { value: "repairs", label: "Repairs" },
  { value: "yard", label: "Yard Work" },
  { value: "bills", label: "Bills & Payments" },
  { value: "pets", label: "Pets" },
  { value: "other", label: "Other" },
];

const frequencyOptions = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "biweekly", label: "Bi-weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "quarterly", label: "Quarterly" },
  { value: "yearly", label: "Yearly" },
];

const daysOfWeek = [
  { value: 0, label: "Sun" },
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
  { value: 6, label: "Sat" },
];

// ============================================
// Helper Functions
// ============================================

function formatDateForInput(timestamp: { toDate: () => Date } | null): string {
  if (!timestamp) return "";
  const date = timestamp.toDate();
  return date.toISOString().split("T")[0];
}

function formatTimeForInput(timestamp: { toDate: () => Date } | null): string {
  if (!timestamp) return "";
  const date = timestamp.toDate();
  return date.toTimeString().slice(0, 5);
}

function getDefaultFormData(): TaskFormData {
  return {
    title: "",
    description: "",
    status: "pending",
    priority: "medium",
    category: "other",
    assigneeId: "",
    assigneeName: "",
    dueDate: "",
    dueTime: "",
    estimatedTime: "",
    tags: "",
    notes: "",
    isRecurring: false,
    recurrenceFrequency: "weekly",
    recurrenceInterval: "1",
    recurrenceDaysOfWeek: [],
    recurrenceDayOfMonth: "",
    recurrenceEndDate: "",
    checklist: [],
  };
}

function taskToFormData(task: Task): TaskFormData {
  return {
    title: task.title,
    description: task.description || "",
    status: task.status,
    priority: task.priority,
    category: task.category,
    assigneeId: task.assigneeId || "",
    assigneeName: task.assigneeName || "",
    dueDate: formatDateForInput(task.dueDate),
    dueTime: formatTimeForInput(task.dueDate),
    estimatedTime: task.estimatedTime?.toString() || "",
    tags: task.tags.join(", "),
    notes: task.notes || "",
    isRecurring: task.isRecurring,
    recurrenceFrequency: task.recurrence?.frequency || "weekly",
    recurrenceInterval: task.recurrence?.interval?.toString() || "1",
    recurrenceDaysOfWeek: task.recurrence?.daysOfWeek || [],
    recurrenceDayOfMonth: task.recurrence?.dayOfMonth?.toString() || "",
    recurrenceEndDate: formatDateForInput(task.recurrence?.endDate || null),
    checklist: task.checklist.map((item) => ({
      text: item.text,
      completed: item.completed,
    })),
  };
}

function initialDataToFormData(data: InitialTaskData): TaskFormData {
  return {
    title: data.title,
    description: data.description || "",
    status: "pending",
    priority: data.priority,
    category: data.category,
    assigneeId: "",
    assigneeName: "",
    dueDate: "",
    dueTime: "",
    estimatedTime: data.estimatedTime?.toString() || "",
    tags: data.tags?.join(", ") || "",
    notes: data.notes || "",
    isRecurring: data.isRecurring,
    recurrenceFrequency: data.recurrence?.frequency || "weekly",
    recurrenceInterval: data.recurrence?.interval?.toString() || "1",
    recurrenceDaysOfWeek: data.recurrence?.daysOfWeek || [],
    recurrenceDayOfMonth: data.recurrence?.dayOfMonth?.toString() || "",
    recurrenceEndDate: "",
    checklist: data.checklist || [],
  };
}

// ============================================
// Component
// ============================================

export function TaskForm({
  task,
  initialData,
  householdMembers = [],
  onSubmit,
  onCancel,
  onSaveAsTemplate,
  isLoading = false,
}: TaskFormProps) {
  const [formData, setFormData] = useState<TaskFormData>(getDefaultFormData);
  const [errors, setErrors] = useState<FormErrors>({});
  const [newChecklistItem, setNewChecklistItem] = useState("");

  const isEditing = !!task;

  // Initialize form with task data if editing, or initialData from template
  useEffect(() => {
    if (task) {
      setFormData(taskToFormData(task));
    } else if (initialData) {
      setFormData(initialDataToFormData(initialData));
    } else {
      setFormData(getDefaultFormData());
    }
  }, [task, initialData]);

  // Validation
  const validate = (): boolean => {
    const newErrors: FormErrors = {};

    if (!formData.title.trim()) {
      newErrors.title = "Title is required";
    } else if (formData.title.length > 200) {
      newErrors.title = "Title must be less than 200 characters";
    }

    if (formData.estimatedTime && isNaN(parseInt(formData.estimatedTime))) {
      newErrors.estimatedTime = "Must be a valid number";
    }

    if (formData.isRecurring) {
      const interval = parseInt(formData.recurrenceInterval);
      if (isNaN(interval) || interval < 1) {
        newErrors.recurrenceInterval = "Must be at least 1";
      }

      if (formData.recurrenceFrequency === "monthly" && formData.recurrenceDayOfMonth) {
        const day = parseInt(formData.recurrenceDayOfMonth);
        if (isNaN(day) || day < 1 || day > 31) {
          newErrors.recurrenceDayOfMonth = "Must be between 1 and 31";
        }
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle form submission
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!validate()) return;

    // Build due date
    let dueDate: Date | undefined;
    if (formData.dueDate) {
      const [year, month, day] = formData.dueDate.split("-").map(Number);
      dueDate = new Date(year, month - 1, day);

      if (formData.dueTime) {
        const [hours, minutes] = formData.dueTime.split(":").map(Number);
        dueDate.setHours(hours, minutes);
      }
    }

    // Build recurrence
    let recurrence: CreateTaskInput["recurrence"] | undefined;
    if (formData.isRecurring) {
      recurrence = {
        frequency: formData.recurrenceFrequency,
        interval: parseInt(formData.recurrenceInterval) || 1,
        daysOfWeek:
          formData.recurrenceFrequency === "weekly" && formData.recurrenceDaysOfWeek.length > 0
            ? formData.recurrenceDaysOfWeek
            : null,
        dayOfMonth:
          formData.recurrenceFrequency === "monthly" && formData.recurrenceDayOfMonth
            ? parseInt(formData.recurrenceDayOfMonth)
            : null,
        endDate: formData.recurrenceEndDate ? new Date(formData.recurrenceEndDate) : null,
      };
    }

    // Build checklist
    const checklist = formData.checklist.map((item) => ({
      text: item.text,
      completed: item.completed,
    }));

    // Parse tags
    const tags = formData.tags
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);

    const submitData: Omit<CreateTaskInput, "householdId"> = {
      title: formData.title.trim(),
      description: formData.description.trim() || undefined,
      status: formData.status,
      priority: formData.priority,
      category: formData.category,
      assigneeId: formData.assigneeId || undefined,
      assigneeName: formData.assigneeName || undefined,
      dueDate,
      isRecurring: formData.isRecurring,
      recurrence,
      checklist: checklist.length > 0 ? checklist : undefined,
      estimatedTime: formData.estimatedTime ? parseInt(formData.estimatedTime) : undefined,
      tags: tags.length > 0 ? tags : undefined,
      notes: formData.notes.trim() || undefined,
    };

    await onSubmit(submitData);
  };

  // Handle input changes
  const handleChange = (
    field: keyof TaskFormData,
    value: string | boolean | number[] | { text: string; completed: boolean }[]
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  // Handle assignee selection
  const handleAssigneeChange = (assigneeId: string) => {
    const member = householdMembers.find((m) => m.id === assigneeId);
    setFormData((prev) => ({
      ...prev,
      assigneeId,
      assigneeName: member?.name || "",
    }));
  };

  // Checklist management
  const addChecklistItem = () => {
    if (!newChecklistItem.trim()) return;
    setFormData((prev) => ({
      ...prev,
      checklist: [...prev.checklist, { text: newChecklistItem.trim(), completed: false }],
    }));
    setNewChecklistItem("");
  };

  const removeChecklistItem = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      checklist: prev.checklist.filter((_, i) => i !== index),
    }));
  };

  const toggleChecklistItem = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      checklist: prev.checklist.map((item, i) =>
        i === index ? { ...item, completed: !item.completed } : item
      ),
    }));
  };

  // Days of week selection
  const toggleDayOfWeek = (day: number) => {
    setFormData((prev) => ({
      ...prev,
      recurrenceDaysOfWeek: prev.recurrenceDaysOfWeek.includes(day)
        ? prev.recurrenceDaysOfWeek.filter((d) => d !== day)
        : [...prev.recurrenceDaysOfWeek, day].sort((a, b) => a - b),
    }));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Basic Info Section */}
      <div className="space-y-4">
        <h3 className="font-serif text-lg text-charcoal-900">Task Details</h3>

        <Input
          label="Title"
          name="title"
          value={formData.title}
          onChange={(e) => handleChange("title", e.target.value)}
          error={errors.title}
          placeholder="Enter task title..."
          required
        />

        <Textarea
          label="Description"
          name="description"
          value={formData.description}
          onChange={(e) => handleChange("description", e.target.value)}
          placeholder="Add a description..."
          rows={3}
        />

        <div className="grid gap-4 sm:grid-cols-3">
          <Select
            label="Status"
            name="status"
            value={formData.status}
            onChange={(e) => handleChange("status", e.target.value as TaskStatus)}
            options={statusOptions}
          />

          <Select
            label="Priority"
            name="priority"
            value={formData.priority}
            onChange={(e) => handleChange("priority", e.target.value as TaskPriority)}
            options={priorityOptions}
          />

          <Select
            label="Category"
            name="category"
            value={formData.category}
            onChange={(e) => handleChange("category", e.target.value as TaskCategory)}
            options={categoryOptions}
          />
        </div>
      </div>

      {/* Assignment & Schedule Section */}
      <div className="space-y-4 border-t border-cream-200 pt-6">
        <h3 className="font-serif text-lg text-charcoal-900">Assignment & Schedule</h3>

        <div className="grid gap-4 sm:grid-cols-2">
          {householdMembers.length > 0 && (
            <Select
              label="Assign To"
              name="assigneeId"
              value={formData.assigneeId}
              onChange={(e) => handleAssigneeChange(e.target.value)}
              options={[
                { value: "", label: "Unassigned" },
                ...householdMembers.map((m) => ({ value: m.id, label: m.name })),
              ]}
            />
          )}

          <Input
            label="Estimated Time (minutes)"
            name="estimatedTime"
            type="number"
            min="1"
            value={formData.estimatedTime}
            onChange={(e) => handleChange("estimatedTime", e.target.value)}
            error={errors.estimatedTime}
            placeholder="e.g., 30"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Due Date"
            name="dueDate"
            type="date"
            value={formData.dueDate}
            onChange={(e) => handleChange("dueDate", e.target.value)}
            error={errors.dueDate}
          />

          <Input
            label="Due Time"
            name="dueTime"
            type="time"
            value={formData.dueTime}
            onChange={(e) => handleChange("dueTime", e.target.value)}
          />
        </div>
      </div>

      {/* Recurrence Section */}
      <div className="space-y-4 border-t border-cream-200 pt-6">
        <div className="flex items-center gap-3">
          <input
            type="checkbox"
            id="isRecurring"
            checked={formData.isRecurring}
            onChange={(e) => handleChange("isRecurring", e.target.checked)}
            className="h-4 w-4 rounded border-cream-300 text-sage-600 focus:ring-sage-500"
          />
          <label htmlFor="isRecurring" className="font-serif text-lg text-charcoal-900">
            Recurring Task
          </label>
        </div>

        {formData.isRecurring && (
          <div className="ml-7 space-y-4 rounded-sm border border-cream-200 bg-cream-50 p-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Select
                label="Frequency"
                name="recurrenceFrequency"
                value={formData.recurrenceFrequency}
                onChange={(e) =>
                  handleChange("recurrenceFrequency", e.target.value as RecurrenceFrequency)
                }
                options={frequencyOptions}
              />

              <Input
                label="Every"
                name="recurrenceInterval"
                type="number"
                min="1"
                value={formData.recurrenceInterval}
                onChange={(e) => handleChange("recurrenceInterval", e.target.value)}
                error={errors.recurrenceInterval}
                helperText={`${formData.recurrenceFrequency}(s)`}
              />
            </div>

            {formData.recurrenceFrequency === "weekly" && (
              <div>
                <label className="mb-2 block text-sm font-medium text-charcoal-700">
                  Days of Week
                </label>
                <div className="flex flex-wrap gap-2">
                  {daysOfWeek.map((day) => (
                    <button
                      key={day.value}
                      type="button"
                      onClick={() => toggleDayOfWeek(day.value)}
                      className={`rounded-sm px-3 py-1.5 text-sm font-medium transition-colors ${
                        formData.recurrenceDaysOfWeek.includes(day.value)
                          ? "bg-sage-500 text-white"
                          : "bg-white text-charcoal-600 hover:bg-cream-100"
                      } border border-cream-200`}
                    >
                      {day.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {formData.recurrenceFrequency === "monthly" && (
              <Input
                label="Day of Month"
                name="recurrenceDayOfMonth"
                type="number"
                min="1"
                max="31"
                value={formData.recurrenceDayOfMonth}
                onChange={(e) => handleChange("recurrenceDayOfMonth", e.target.value)}
                error={errors.recurrenceDayOfMonth}
                placeholder="e.g., 15"
              />
            )}

            <Input
              label="End Date (optional)"
              name="recurrenceEndDate"
              type="date"
              value={formData.recurrenceEndDate}
              onChange={(e) => handleChange("recurrenceEndDate", e.target.value)}
            />
          </div>
        )}
      </div>

      {/* Checklist Section */}
      <div className="space-y-4 border-t border-cream-200 pt-6">
        <h3 className="font-serif text-lg text-charcoal-900">Checklist</h3>

        {formData.checklist.length > 0 && (
          <ul className="space-y-2">
            {formData.checklist.map((item, index) => (
              <li key={index} className="flex items-center gap-3 rounded-sm border border-cream-200 bg-white p-3">
                <input
                  type="checkbox"
                  checked={item.completed}
                  onChange={() => toggleChecklistItem(index)}
                  className="h-4 w-4 rounded border-cream-300 text-sage-600 focus:ring-sage-500"
                />
                <span
                  className={`flex-1 ${
                    item.completed ? "text-charcoal-400 line-through" : "text-charcoal-700"
                  }`}
                >
                  {item.text}
                </span>
                <button
                  type="button"
                  onClick={() => removeChecklistItem(index)}
                  className="text-charcoal-400 hover:text-terracotta-500"
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="flex gap-2">
          <Input
            name="newChecklistItem"
            value={newChecklistItem}
            onChange={(e) => setNewChecklistItem(e.target.value)}
            placeholder="Add a checklist item..."
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addChecklistItem();
              }
            }}
          />
          <Button type="button" variant="outline" onClick={addChecklistItem}>
            Add
          </Button>
        </div>
      </div>

      {/* Tags & Notes Section */}
      <div className="space-y-4 border-t border-cream-200 pt-6">
        <h3 className="font-serif text-lg text-charcoal-900">Tags & Notes</h3>

        <Input
          label="Tags"
          name="tags"
          value={formData.tags}
          onChange={(e) => handleChange("tags", e.target.value)}
          placeholder="Enter tags separated by commas..."
          helperText="e.g., outdoor, weekly, important"
        />

        <Textarea
          label="Notes"
          name="notes"
          value={formData.notes}
          onChange={(e) => handleChange("notes", e.target.value)}
          placeholder="Add any additional notes..."
          rows={3}
        />
      </div>

      {/* Form Actions */}
      <div className="flex items-center justify-between border-t border-cream-200 pt-6">
        <div>
          {onSaveAsTemplate && !isEditing && formData.title.trim() && (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                const templateData: InitialTaskData = {
                  title: formData.title.trim(),
                  description: formData.description.trim() || undefined,
                  priority: formData.priority,
                  category: formData.category,
                  estimatedTime: formData.estimatedTime ? parseInt(formData.estimatedTime) : undefined,
                  tags: formData.tags
                    .split(",")
                    .map((tag) => tag.trim())
                    .filter(Boolean),
                  notes: formData.notes.trim() || undefined,
                  isRecurring: formData.isRecurring,
                  recurrence: formData.isRecurring
                    ? {
                        frequency: formData.recurrenceFrequency,
                        interval: parseInt(formData.recurrenceInterval) || 1,
                        daysOfWeek:
                          formData.recurrenceFrequency === "weekly" && formData.recurrenceDaysOfWeek.length > 0
                            ? formData.recurrenceDaysOfWeek
                            : undefined,
                        dayOfMonth:
                          formData.recurrenceFrequency === "monthly" && formData.recurrenceDayOfMonth
                            ? parseInt(formData.recurrenceDayOfMonth)
                            : undefined,
                      }
                    : undefined,
                  checklist: formData.checklist.length > 0 ? formData.checklist : undefined,
                };
                onSaveAsTemplate(templateData);
              }}
              disabled={isLoading}
            >
              <svg
                className="-ml-0.5 mr-1.5 h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4"
                />
              </svg>
              Save as Template
            </Button>
          )}
        </div>
        <div className="flex gap-3">
          {onCancel && (
            <Button type="button" variant="outline" onClick={onCancel} disabled={isLoading}>
              Cancel
            </Button>
          )}
          <Button type="submit" disabled={isLoading}>
            {isLoading ? (isEditing ? "Saving..." : "Creating...") : isEditing ? "Save Changes" : "Create Task"}
          </Button>
        </div>
      </div>
    </form>
  );
}
