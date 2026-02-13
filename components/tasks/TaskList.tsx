"use client";

import { useState } from "react";
import { format, isToday, isTomorrow, isPast, isValid } from "date-fns";
import type { Task, TaskStatus, TaskPriority, TaskCategory } from "@/types/firestore";

// ============================================
// Types
// ============================================

interface TaskListProps {
  tasks: Task[];
  selectedTaskId?: string | null;
  onTaskSelect?: (task: Task) => void;
  onTaskComplete?: (task: Task) => void;
  onTaskDelete?: (task: Task) => void;
  isLoading?: boolean;
  emptyMessage?: string;
  showFilters?: boolean;
}

interface TaskFilters {
  status: TaskStatus | "all";
  priority: TaskPriority | "all";
  category: TaskCategory | "all";
  search: string;
}

// ============================================
// Helper Functions
// ============================================

function formatDueDate(timestamp: { toDate: () => Date } | null): string {
  if (!timestamp) return "No due date";

  const date = timestamp.toDate();
  if (!isValid(date)) return "Invalid date";

  if (isToday(date)) return "Today";
  if (isTomorrow(date)) return "Tomorrow";

  return format(date, "MMM d, yyyy");
}

function getDueDateColor(timestamp: { toDate: () => Date } | null, status: TaskStatus): string {
  if (!timestamp || status === "completed" || status === "cancelled") {
    return "text-charcoal-500";
  }

  const date = timestamp.toDate();
  if (!isValid(date)) return "text-charcoal-500";

  if (isPast(date) && !isToday(date)) return "text-terracotta-600";
  if (isToday(date)) return "text-amber-600";
  if (isTomorrow(date)) return "text-sage-600";

  return "text-charcoal-500";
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
    yard: { label: "Yard", icon: "M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" },
    bills: { label: "Bills", icon: "M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" },
    pets: { label: "Pets", icon: "M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" },
    other: { label: "Other", icon: "M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" },
  };
  return configs[category];
}

function getStatusConfig(status: TaskStatus) {
  const configs = {
    pending: { label: "Pending", color: "bg-cream-100 text-charcoal-600" },
    in_progress: { label: "In Progress", color: "bg-blue-100 text-blue-700" },
    completed: { label: "Completed", color: "bg-sage-100 text-sage-700" },
    cancelled: { label: "Cancelled", color: "bg-charcoal-100 text-charcoal-500" },
  };
  return configs[status];
}

// ============================================
// Sub Components
// ============================================

function TaskListFilters({
  filters,
  onFilterChange,
}: {
  filters: TaskFilters;
  onFilterChange: (filters: TaskFilters) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-cream-200 bg-cream-50 p-4">
      {/* Search */}
      <div className="relative flex-1 min-w-[200px]">
        <svg
          className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          />
        </svg>
        <input
          type="text"
          placeholder="Search tasks..."
          value={filters.search}
          onChange={(e) => onFilterChange({ ...filters, search: e.target.value })}
          className="w-full rounded-sm border border-cream-200 bg-white py-2 pl-10 pr-3 text-sm focus:border-sage-500 focus:outline-none focus:ring-1 focus:ring-sage-500"
        />
      </div>

      {/* Status Filter */}
      <select
        value={filters.status}
        onChange={(e) =>
          onFilterChange({ ...filters, status: e.target.value as TaskStatus | "all" })
        }
        className="rounded-sm border border-cream-200 bg-white px-3 py-2 text-sm focus:border-sage-500 focus:outline-none focus:ring-1 focus:ring-sage-500"
      >
        <option value="all">All Status</option>
        <option value="pending">Pending</option>
        <option value="in_progress">In Progress</option>
        <option value="completed">Completed</option>
        <option value="cancelled">Cancelled</option>
      </select>

      {/* Priority Filter */}
      <select
        value={filters.priority}
        onChange={(e) =>
          onFilterChange({ ...filters, priority: e.target.value as TaskPriority | "all" })
        }
        className="rounded-sm border border-cream-200 bg-white px-3 py-2 text-sm focus:border-sage-500 focus:outline-none focus:ring-1 focus:ring-sage-500"
      >
        <option value="all">All Priority</option>
        <option value="urgent">Urgent</option>
        <option value="high">High</option>
        <option value="medium">Medium</option>
        <option value="low">Low</option>
      </select>

      {/* Category Filter */}
      <select
        value={filters.category}
        onChange={(e) =>
          onFilterChange({ ...filters, category: e.target.value as TaskCategory | "all" })
        }
        className="rounded-sm border border-cream-200 bg-white px-3 py-2 text-sm focus:border-sage-500 focus:outline-none focus:ring-1 focus:ring-sage-500"
      >
        <option value="all">All Categories</option>
        <option value="cleaning">Cleaning</option>
        <option value="shopping">Shopping</option>
        <option value="repairs">Repairs</option>
        <option value="yard">Yard Work</option>
        <option value="bills">Bills</option>
        <option value="pets">Pets</option>
        <option value="other">Other</option>
      </select>
    </div>
  );
}

function TaskListItem({
  task,
  isSelected,
  onSelect,
  onComplete,
  onDelete,
}: {
  task: Task;
  isSelected: boolean;
  onSelect?: () => void;
  onComplete?: () => void;
  onDelete?: () => void;
}) {
  const priorityConfig = getPriorityConfig(task.priority);
  const categoryConfig = getCategoryConfig(task.category);
  const statusConfig = getStatusConfig(task.status);
  const isCompleted = task.status === "completed";
  const dueDateColor = getDueDateColor(task.dueDate, task.status);

  const completedChecklistCount = task.checklist.filter((item) => item.completed).length;
  const totalChecklistCount = task.checklist.length;

  return (
    <div
      onClick={onSelect}
      className={`group cursor-pointer border-b border-cream-100 p-4 transition-colors hover:bg-cream-50 ${
        isSelected ? "bg-cream-100" : ""
      }`}
    >
      <div className="flex items-start gap-3">
        {/* Completion Checkbox */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onComplete?.();
          }}
          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
            isCompleted
              ? "border-sage-500 bg-sage-500 text-white"
              : "border-cream-300 hover:border-sage-400"
          }`}
        >
          {isCompleted && (
            <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
            </svg>
          )}
        </button>

        {/* Task Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h4
              className={`font-medium ${
                isCompleted ? "text-charcoal-400 line-through" : "text-charcoal-900"
              }`}
            >
              {task.title}
            </h4>

            {/* Actions */}
            <div className="flex shrink-0 items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
              {onDelete && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete();
                  }}
                  className="rounded p-1 text-charcoal-400 hover:bg-terracotta-100 hover:text-terracotta-600"
                  title="Delete task"
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                    />
                  </svg>
                </button>
              )}
            </div>
          </div>

          {/* Description Preview */}
          {task.description && (
            <p className="mt-1 line-clamp-1 text-sm text-charcoal-500">{task.description}</p>
          )}

          {/* Meta Information */}
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
            {/* Priority Badge */}
            <span className={`rounded-full border px-2 py-0.5 ${priorityConfig.color}`}>
              {priorityConfig.label}
            </span>

            {/* Category Badge */}
            <span className="flex items-center gap-1 text-charcoal-500">
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d={categoryConfig.icon}
                />
              </svg>
              {categoryConfig.label}
            </span>

            {/* Due Date */}
            {task.dueDate && (
              <span className={`flex items-center gap-1 ${dueDateColor}`}>
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                  />
                </svg>
                {formatDueDate(task.dueDate)}
              </span>
            )}

            {/* Recurring Badge */}
            {task.isRecurring && (
              <span className="flex items-center gap-1 text-charcoal-500">
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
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

            {/* Checklist Progress */}
            {totalChecklistCount > 0 && (
              <span className="flex items-center gap-1 text-charcoal-500">
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"
                  />
                </svg>
                {completedChecklistCount}/{totalChecklistCount}
              </span>
            )}

            {/* Assignee */}
            {task.assigneeName && (
              <span className="flex items-center gap-1 text-charcoal-500">
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                  />
                </svg>
                {task.assigneeName}
              </span>
            )}
          </div>

          {/* Tags */}
          {task.tags.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {task.tags.slice(0, 3).map((tag) => (
                <span
                  key={tag}
                  className="rounded bg-cream-100 px-1.5 py-0.5 text-xs text-charcoal-600"
                >
                  #{tag}
                </span>
              ))}
              {task.tags.length > 3 && (
                <span className="text-xs text-charcoal-400">+{task.tags.length - 3} more</span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function TaskListSkeleton() {
  return (
    <div className="divide-y divide-cream-100">
      {[1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="animate-pulse p-4">
          <div className="flex items-start gap-3">
            <div className="h-5 w-5 rounded-full bg-cream-200" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-3/4 rounded bg-cream-200" />
              <div className="h-3 w-1/2 rounded bg-cream-100" />
              <div className="flex gap-2">
                <div className="h-5 w-16 rounded-full bg-cream-100" />
                <div className="h-5 w-20 rounded bg-cream-100" />
                <div className="h-5 w-24 rounded bg-cream-100" />
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12">
      <svg
        className="h-12 w-12 text-charcoal-300"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={1.5}
          d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
        />
      </svg>
      <p className="mt-3 text-charcoal-500">{message}</p>
    </div>
  );
}

// ============================================
// Main Component
// ============================================

export function TaskList({
  tasks,
  selectedTaskId,
  onTaskSelect,
  onTaskComplete,
  onTaskDelete,
  isLoading = false,
  emptyMessage = "No tasks found",
  showFilters = true,
}: TaskListProps) {
  const [filters, setFilters] = useState<TaskFilters>({
    status: "all",
    priority: "all",
    category: "all",
    search: "",
  });

  // Filter tasks
  const filteredTasks = tasks.filter((task) => {
    // Status filter
    if (filters.status !== "all" && task.status !== filters.status) {
      return false;
    }

    // Priority filter
    if (filters.priority !== "all" && task.priority !== filters.priority) {
      return false;
    }

    // Category filter
    if (filters.category !== "all" && task.category !== filters.category) {
      return false;
    }

    // Search filter
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      const matchesTitle = task.title.toLowerCase().includes(searchLower);
      const matchesDescription = task.description?.toLowerCase().includes(searchLower);
      const matchesTags = task.tags.some((tag) => tag.toLowerCase().includes(searchLower));

      if (!matchesTitle && !matchesDescription && !matchesTags) {
        return false;
      }
    }

    return true;
  });

  if (isLoading) {
    return (
      <div className="rounded-sm border border-cream-200 bg-white shadow-editorial">
        {showFilters && (
          <TaskListFilters filters={filters} onFilterChange={setFilters} />
        )}
        <TaskListSkeleton />
      </div>
    );
  }

  return (
    <div className="rounded-sm border border-cream-200 bg-white shadow-editorial">
      {showFilters && (
        <TaskListFilters filters={filters} onFilterChange={setFilters} />
      )}

      {filteredTasks.length === 0 ? (
        <EmptyState
          message={
            filters.search || filters.status !== "all" || filters.priority !== "all" || filters.category !== "all"
              ? "No tasks match your filters"
              : emptyMessage
          }
        />
      ) : (
        <div className="divide-y divide-cream-100">
          {filteredTasks.map((task) => (
            <TaskListItem
              key={task.id}
              task={task}
              isSelected={selectedTaskId === task.id}
              onSelect={() => onTaskSelect?.(task)}
              onComplete={() => onTaskComplete?.(task)}
              onDelete={() => onTaskDelete?.(task)}
            />
          ))}
        </div>
      )}

      {/* Task Count */}
      {filteredTasks.length > 0 && (
        <div className="border-t border-cream-100 bg-cream-50 px-4 py-2">
          <p className="text-xs text-charcoal-500">
            Showing {filteredTasks.length} of {tasks.length} task{tasks.length !== 1 ? "s" : ""}
          </p>
        </div>
      )}
    </div>
  );
}
