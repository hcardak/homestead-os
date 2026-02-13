"use client";

import { useState } from "react";
import { format, formatDistanceToNow, isValid } from "date-fns";
import { Button } from "@/components/ui";
import type { Task, TaskStatus, TaskPriority, TaskCategory } from "@/types/firestore";

// ============================================
// Types
// ============================================

interface TaskDetailProps {
  task: Task;
  onEdit?: () => void;
  onDelete?: () => void;
  onComplete?: () => void;
  onClose?: () => void;
  onChecklistToggle?: (itemId: string, completed: boolean) => void;
  onChecklistAdd?: (text: string) => void;
  onChecklistRemove?: (itemId: string) => void;
  isUpdating?: boolean;
  isDeleting?: boolean;
}

// ============================================
// Helper Functions
// ============================================

function formatDate(timestamp: { toDate: () => Date } | null, includeTime = false): string {
  if (!timestamp) return "Not set";
  const date = timestamp.toDate();
  if (!isValid(date)) return "Invalid date";
  return includeTime ? format(date, "MMM d, yyyy 'at' h:mm a") : format(date, "MMM d, yyyy");
}

function formatRelativeDate(timestamp: { toDate: () => Date } | null): string {
  if (!timestamp) return "";
  const date = timestamp.toDate();
  if (!isValid(date)) return "";
  return formatDistanceToNow(date, { addSuffix: true });
}

function getPriorityConfig(priority: TaskPriority) {
  const configs = {
    urgent: { label: "Urgent", color: "bg-terracotta-100 text-terracotta-700 border-terracotta-200" },
    high: { label: "High", color: "bg-amber-100 text-amber-700 border-amber-200" },
    medium: { label: "Medium", color: "bg-cream-100 text-charcoal-700 border-cream-300" },
    low: { label: "Low", color: "bg-sage-100 text-sage-700 border-sage-200" },
  };
  return configs[priority];
}

function getCategoryConfig(category: TaskCategory) {
  const configs = {
    cleaning: { label: "Cleaning", icon: "M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" },
    shopping: { label: "Shopping", icon: "M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" },
    repairs: { label: "Repairs", icon: "M11.42 15.17L17.25 21A2.652 2.652 0 0021 17.25l-5.877-5.877M11.42 15.17l2.496-3.03c.317-.384.74-.626 1.208-.766M11.42 15.17l-4.655 5.653a2.548 2.548 0 11-3.586-3.586l6.837-5.63m5.108-.233c.55-.164 1.163-.188 1.743-.14a4.5 4.5 0 004.486-6.336l-3.276 3.277a3.004 3.004 0 01-2.25-2.25l3.276-3.276a4.5 4.5 0 00-6.336 4.486c.091 1.076-.071 2.264-.904 2.95l-.102.085" },
    yard: { label: "Yard Work", icon: "M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" },
    bills: { label: "Bills & Payments", icon: "M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" },
    pets: { label: "Pets", icon: "M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" },
    other: { label: "Other", icon: "M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" },
  };
  return configs[category];
}

function getStatusConfig(status: TaskStatus) {
  const configs = {
    pending: { label: "Pending", color: "bg-cream-100 text-charcoal-600", dotColor: "bg-cream-400" },
    in_progress: { label: "In Progress", color: "bg-blue-100 text-blue-700", dotColor: "bg-blue-500" },
    completed: { label: "Completed", color: "bg-sage-100 text-sage-700", dotColor: "bg-sage-500" },
    cancelled: { label: "Cancelled", color: "bg-charcoal-100 text-charcoal-500", dotColor: "bg-charcoal-400" },
  };
  return configs[status];
}

function getRecurrenceLabel(task: Task): string {
  if (!task.isRecurring || !task.recurrence) return "";

  const { frequency, interval, daysOfWeek, dayOfMonth } = task.recurrence;
  const frequencyLabels: Record<string, string> = {
    daily: "day",
    weekly: "week",
    biweekly: "2 weeks",
    monthly: "month",
    quarterly: "quarter",
    yearly: "year",
  };

  let label = `Every ${interval > 1 ? interval + " " : ""}${frequencyLabels[frequency]}${interval > 1 && frequency !== "biweekly" ? "s" : ""}`;

  if (frequency === "weekly" && daysOfWeek && daysOfWeek.length > 0) {
    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const days = daysOfWeek.map((d) => dayNames[d]).join(", ");
    label += ` on ${days}`;
  }

  if (frequency === "monthly" && dayOfMonth) {
    label += ` on day ${dayOfMonth}`;
  }

  return label;
}

// ============================================
// Component
// ============================================

export function TaskDetail({
  task,
  onEdit,
  onDelete,
  onComplete,
  onClose,
  onChecklistToggle,
  onChecklistAdd,
  onChecklistRemove,
  isUpdating = false,
  isDeleting = false,
}: TaskDetailProps) {
  const [newChecklistItem, setNewChecklistItem] = useState("");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const priorityConfig = getPriorityConfig(task.priority);
  const categoryConfig = getCategoryConfig(task.category);
  const statusConfig = getStatusConfig(task.status);
  const recurrenceLabel = getRecurrenceLabel(task);

  const isCompleted = task.status === "completed";
  const completedChecklistCount = task.checklist.filter((item) => item.completed).length;
  const totalChecklistCount = task.checklist.length;

  const handleAddChecklistItem = () => {
    if (!newChecklistItem.trim()) return;
    onChecklistAdd?.(newChecklistItem.trim());
    setNewChecklistItem("");
  };

  const handleDelete = () => {
    if (showDeleteConfirm) {
      onDelete?.();
      setShowDeleteConfirm(false);
    } else {
      setShowDeleteConfirm(true);
    }
  };

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex items-start justify-between border-b border-cream-200 p-6">
        <div className="flex-1 pr-4">
          <div className="flex items-center gap-2">
            {/* Status Dot */}
            <span className={`h-2.5 w-2.5 rounded-full ${statusConfig.dotColor}`} />
            <span className={`rounded-full px-2 py-0.5 text-xs ${statusConfig.color}`}>
              {statusConfig.label}
            </span>
          </div>
          <h2 className={`mt-2 font-serif text-2xl ${isCompleted ? "text-charcoal-400 line-through" : "text-charcoal-900"}`}>
            {task.title}
          </h2>
        </div>

        {/* Close Button */}
        {onClose && (
          <button
            onClick={onClose}
            className="rounded p-1 text-charcoal-400 hover:bg-cream-100 hover:text-charcoal-600"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6">
        {/* Description */}
        {task.description && (
          <div className="mb-6">
            <h3 className="mb-2 text-sm font-medium text-charcoal-500">Description</h3>
            <p className="whitespace-pre-wrap text-charcoal-700">{task.description}</p>
          </div>
        )}

        {/* Meta Grid */}
        <div className="mb-6 grid grid-cols-2 gap-4">
          {/* Priority */}
          <div>
            <h3 className="mb-1.5 text-sm font-medium text-charcoal-500">Priority</h3>
            <span className={`inline-block rounded-full border px-3 py-1 text-sm ${priorityConfig.color}`}>
              {priorityConfig.label}
            </span>
          </div>

          {/* Category */}
          <div>
            <h3 className="mb-1.5 text-sm font-medium text-charcoal-500">Category</h3>
            <span className="inline-flex items-center gap-1.5 text-charcoal-700">
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={categoryConfig.icon} />
              </svg>
              {categoryConfig.label}
            </span>
          </div>

          {/* Due Date */}
          <div>
            <h3 className="mb-1.5 text-sm font-medium text-charcoal-500">Due Date</h3>
            <p className="text-charcoal-700">{formatDate(task.dueDate, true)}</p>
            {task.dueDate && (
              <p className="text-xs text-charcoal-400">{formatRelativeDate(task.dueDate)}</p>
            )}
          </div>

          {/* Assignee */}
          <div>
            <h3 className="mb-1.5 text-sm font-medium text-charcoal-500">Assigned To</h3>
            <p className="text-charcoal-700">{task.assigneeName || "Unassigned"}</p>
          </div>

          {/* Estimated Time */}
          {task.estimatedTime && (
            <div>
              <h3 className="mb-1.5 text-sm font-medium text-charcoal-500">Estimated Time</h3>
              <p className="text-charcoal-700">{task.estimatedTime} minutes</p>
            </div>
          )}

          {/* Actual Time */}
          {task.actualTime && (
            <div>
              <h3 className="mb-1.5 text-sm font-medium text-charcoal-500">Actual Time</h3>
              <p className="text-charcoal-700">{task.actualTime} minutes</p>
            </div>
          )}
        </div>

        {/* Recurring Info */}
        {task.isRecurring && recurrenceLabel && (
          <div className="mb-6 rounded-sm border border-cream-200 bg-cream-50 p-4">
            <div className="flex items-center gap-2">
              <svg className="h-5 w-5 text-sage-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
              <span className="font-medium text-charcoal-700">Recurring Task</span>
            </div>
            <p className="mt-1 text-sm text-charcoal-600">{recurrenceLabel}</p>
            {task.recurrence?.endDate && (
              <p className="mt-1 text-xs text-charcoal-500">
                Ends {formatDate(task.recurrence.endDate)}
              </p>
            )}
          </div>
        )}

        {/* Checklist */}
        {(totalChecklistCount > 0 || onChecklistAdd) && (
          <div className="mb-6">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-medium text-charcoal-500">Checklist</h3>
              {totalChecklistCount > 0 && (
                <span className="text-xs text-charcoal-400">
                  {completedChecklistCount} of {totalChecklistCount} completed
                </span>
              )}
            </div>

            {/* Progress Bar */}
            {totalChecklistCount > 0 && (
              <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-cream-200">
                <div
                  className="h-full bg-sage-500 transition-all"
                  style={{ width: `${(completedChecklistCount / totalChecklistCount) * 100}%` }}
                />
              </div>
            )}

            {/* Checklist Items */}
            <ul className="space-y-2">
              {task.checklist.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center gap-3 rounded-sm border border-cream-200 bg-white p-3"
                >
                  <button
                    onClick={() => onChecklistToggle?.(item.id, !item.completed)}
                    disabled={isUpdating}
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                      item.completed
                        ? "border-sage-500 bg-sage-500 text-white"
                        : "border-cream-300 hover:border-sage-400"
                    }`}
                  >
                    {item.completed && (
                      <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </button>
                  <span
                    className={`flex-1 ${
                      item.completed ? "text-charcoal-400 line-through" : "text-charcoal-700"
                    }`}
                  >
                    {item.text}
                  </span>
                  {onChecklistRemove && (
                    <button
                      onClick={() => onChecklistRemove(item.id)}
                      disabled={isUpdating}
                      className="text-charcoal-300 hover:text-terracotta-500"
                    >
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  )}
                </li>
              ))}
            </ul>

            {/* Add Checklist Item */}
            {onChecklistAdd && (
              <div className="mt-3 flex gap-2">
                <input
                  type="text"
                  value={newChecklistItem}
                  onChange={(e) => setNewChecklistItem(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddChecklistItem();
                    }
                  }}
                  placeholder="Add item..."
                  className="flex-1 rounded-sm border border-cream-200 px-3 py-2 text-sm focus:border-sage-500 focus:outline-none focus:ring-1 focus:ring-sage-500"
                />
                <Button size="sm" variant="outline" onClick={handleAddChecklistItem} disabled={isUpdating}>
                  Add
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Tags */}
        {task.tags.length > 0 && (
          <div className="mb-6">
            <h3 className="mb-2 text-sm font-medium text-charcoal-500">Tags</h3>
            <div className="flex flex-wrap gap-2">
              {task.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-cream-100 px-3 py-1 text-sm text-charcoal-600"
                >
                  #{tag}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Notes */}
        {task.notes && (
          <div className="mb-6">
            <h3 className="mb-2 text-sm font-medium text-charcoal-500">Notes</h3>
            <p className="whitespace-pre-wrap text-charcoal-700">{task.notes}</p>
          </div>
        )}

        {/* Completion Info */}
        {isCompleted && task.completedAt && (
          <div className="mb-6 rounded-sm border border-sage-200 bg-sage-50 p-4">
            <div className="flex items-center gap-2 text-sage-700">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              <span className="font-medium">Completed</span>
            </div>
            <p className="mt-1 text-sm text-sage-600">
              {formatDate(task.completedAt, true)}
              {task.completedBy && ` by ${task.completedBy}`}
            </p>
          </div>
        )}

        {/* Metadata */}
        <div className="border-t border-cream-200 pt-4 text-xs text-charcoal-400">
          <p>Created {formatDate(task.createdAt, true)}</p>
          <p>Last updated {formatRelativeDate(task.updatedAt)}</p>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="flex items-center justify-between border-t border-cream-200 p-4">
        <div>
          {showDeleteConfirm ? (
            <div className="flex items-center gap-2">
              <span className="text-sm text-terracotta-600">Delete this task?</span>
              <Button size="sm" variant="outline" onClick={() => setShowDeleteConfirm(false)}>
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleDelete}
                disabled={isDeleting}
                className="bg-terracotta-500 hover:bg-terracotta-600"
              >
                {isDeleting ? "Deleting..." : "Delete"}
              </Button>
            </div>
          ) : (
            onDelete && (
              <Button
                size="sm"
                variant="outline"
                onClick={handleDelete}
                className="text-terracotta-600 hover:bg-terracotta-50"
              >
                Delete
              </Button>
            )
          )}
        </div>

        <div className="flex gap-2">
          {onEdit && (
            <Button size="sm" variant="outline" onClick={onEdit}>
              Edit
            </Button>
          )}
          {onComplete && !isCompleted && (
            <Button size="sm" onClick={onComplete} disabled={isUpdating}>
              {isUpdating ? "Completing..." : "Mark Complete"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
