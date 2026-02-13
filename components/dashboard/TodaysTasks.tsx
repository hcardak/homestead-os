"use client";

import { useState } from "react";
import Link from "next/link";
import { EditorialCard, CardHeader, CardContent, CardFooter } from "./EditorialCard";

interface Task {
  id: string;
  title: string;
  category: string;
  priority: "low" | "medium" | "high" | "urgent";
  assignee?: {
    name: string;
    avatar?: string;
  };
  dueTime?: string;
  completed: boolean;
}

// Demo data - replace with real data from Firestore
const demoTasks: Task[] = [
  {
    id: "1",
    title: "Replace HVAC filters",
    category: "Maintenance",
    priority: "medium",
    assignee: { name: "John" },
    dueTime: "10:00 AM",
    completed: false,
  },
  {
    id: "2",
    title: "Water indoor plants",
    category: "Garden",
    priority: "low",
    assignee: { name: "Jane" },
    completed: true,
  },
  {
    id: "3",
    title: "Schedule chimney inspection",
    category: "Maintenance",
    priority: "high",
    dueTime: "2:00 PM",
    completed: false,
  },
  {
    id: "4",
    title: "Grocery shopping",
    category: "Shopping",
    priority: "medium",
    assignee: { name: "John" },
    completed: false,
  },
];

const priorityStyles = {
  low: "bg-sage-100 text-sage-700",
  medium: "bg-cream-200 text-cream-800",
  high: "bg-terracotta-100 text-terracotta-700",
  urgent: "bg-terracotta-200 text-terracotta-800",
};

const categoryIcons: Record<string, string> = {
  Maintenance: "M11.42 15.17L17.25 21A2.652 2.652 0 0021 17.25l-5.877-5.877M11.42 15.17l2.496-3.03c.317-.384.74-.626 1.208-.766M11.42 15.17l-4.655 5.653a2.548 2.548 0 11-3.586-3.586l6.837-5.63m5.108-.233c.55-.164 1.163-.188 1.743-.14a4.5 4.5 0 004.486-6.336l-3.276 3.277a3.004 3.004 0 01-2.25-2.25l3.276-3.276a4.5 4.5 0 00-6.336 4.486c.091 1.076-.071 2.264-.904 2.95l-.102.085m-1.745 1.437L5.909 7.5H4.5L2.25 3.75l1.5-1.5L7.5 4.5v1.409l4.26 4.26m-1.745 1.437l1.745-1.437m6.615 8.206L15.75 15.75M4.867 19.125h.008v.008h-.008v-.008z",
  Garden: "M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z",
  Shopping: "M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 00-16.536-1.84M7.5 14.25L5.106 5.272M6 20.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm12.75 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z",
};

interface TodaysTasksProps {
  tasks?: Task[];
  onTaskToggle?: (taskId: string, completed: boolean) => void;
}

export function TodaysTasks({ tasks = demoTasks, onTaskToggle }: TodaysTasksProps) {
  const [localTasks, setLocalTasks] = useState(tasks);

  const completedCount = localTasks.filter((t) => t.completed).length;
  const totalCount = localTasks.length;

  const handleToggle = (taskId: string) => {
    setLocalTasks((prev) =>
      prev.map((task) =>
        task.id === taskId ? { ...task, completed: !task.completed } : task
      )
    );
    const task = localTasks.find((t) => t.id === taskId);
    if (task && onTaskToggle) {
      onTaskToggle(taskId, !task.completed);
    }
  };

  return (
    <EditorialCard variant="default" padding="none" className="overflow-hidden">
      <div className="p-6 pb-4">
        <CardHeader
          title="Today's Tasks"
          subtitle={`${completedCount} of ${totalCount} completed`}
          action={
            <Link
              href="/tasks"
              className="text-sm font-medium text-sage-600 transition-colors hover:text-sage-700"
            >
              View all
            </Link>
          }
        />

        {/* Progress bar */}
        <div className="mt-4">
          <div className="h-1 w-full overflow-hidden rounded-full bg-cream-200">
            <div
              className="h-full rounded-full bg-sage-500 transition-all duration-500"
              style={{ width: `${(completedCount / totalCount) * 100}%` }}
            />
          </div>
        </div>
      </div>

      <CardContent className="mt-0 px-6">
        <ul className="divide-y divide-cream-100">
          {localTasks.map((task) => (
            <li key={task.id} className="group py-4 first:pt-0">
              <div className="flex items-start gap-4">
                {/* Checkbox */}
                <button
                  onClick={() => handleToggle(task.id)}
                  className={`mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full border-2 transition-all ${
                    task.completed
                      ? "border-sage-500 bg-sage-500"
                      : "border-charcoal-300 group-hover:border-sage-400"
                  }`}
                >
                  {task.completed && (
                    <svg
                      className="h-3 w-3 text-white"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={3}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                  )}
                </button>

                {/* Content */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p
                      className={`text-sm font-medium transition-all ${
                        task.completed
                          ? "text-charcoal-400 line-through"
                          : "text-charcoal-900"
                      }`}
                    >
                      {task.title}
                    </p>
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                        priorityStyles[task.priority]
                      }`}
                    >
                      {task.priority}
                    </span>
                  </div>

                  <div className="mt-1 flex items-center gap-3 text-xs text-charcoal-500">
                    {/* Category */}
                    <span className="flex items-center gap-1">
                      <svg
                        className="h-3.5 w-3.5"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={1.5}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d={categoryIcons[task.category] || categoryIcons.Maintenance}
                        />
                      </svg>
                      {task.category}
                    </span>

                    {/* Due time */}
                    {task.dueTime && (
                      <span className="flex items-center gap-1">
                        <svg
                          className="h-3.5 w-3.5"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth={1.5}
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z"
                          />
                        </svg>
                        {task.dueTime}
                      </span>
                    )}

                    {/* Assignee */}
                    {task.assignee && (
                      <span className="flex items-center gap-1">
                        <svg
                          className="h-3.5 w-3.5"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth={1.5}
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z"
                          />
                        </svg>
                        {task.assignee.name}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </CardContent>

      <CardFooter className="mx-6 mb-6 mt-2 border-cream-100">
        <button className="flex w-full items-center justify-center gap-2 rounded-sm border border-dashed border-charcoal-200 py-3 text-sm text-charcoal-500 transition-colors hover:border-sage-400 hover:text-sage-600">
          <svg
            className="h-4 w-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 4.5v15m7.5-7.5h-15"
            />
          </svg>
          Add new task
        </button>
      </CardFooter>
    </EditorialCard>
  );
}
