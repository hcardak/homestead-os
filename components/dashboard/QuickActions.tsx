"use client";

import Link from "next/link";

interface QuickAction {
  id: string;
  label: string;
  description: string;
  href: string;
  icon: string;
  color: "sage" | "cream" | "terracotta" | "charcoal";
}

const defaultActions: QuickAction[] = [
  {
    id: "add-task",
    label: "Add Task",
    description: "Create a new household task",
    href: "/tasks/new",
    icon: "M12 4.5v15m7.5-7.5h-15",
    color: "sage",
  },
  {
    id: "schedule-maintenance",
    label: "Schedule Maintenance",
    description: "Set up recurring maintenance",
    href: "/maintenance/new",
    icon: "M11.42 15.17L17.25 21A2.652 2.652 0 0021 17.25l-5.877-5.877M11.42 15.17l2.496-3.03c.317-.384.74-.626 1.208-.766M11.42 15.17l-4.655 5.653a2.548 2.548 0 11-3.586-3.586l6.837-5.63m5.108-.233c.55-.164 1.163-.188 1.743-.14a4.5 4.5 0 004.486-6.336l-3.276 3.277a3.004 3.004 0 01-2.25-2.25l3.276-3.276a4.5 4.5 0 00-6.336 4.486c.091 1.076-.071 2.264-.904 2.95l-.102.085m-1.745 1.437L5.909 7.5H4.5L2.25 3.75l1.5-1.5L7.5 4.5v1.409l4.26 4.26m-1.745 1.437l1.745-1.437m6.615 8.206L15.75 15.75M4.867 19.125h.008v.008h-.008v-.008z",
    color: "cream",
  },
  {
    id: "upload-document",
    label: "Upload Document",
    description: "Store important files",
    href: "/documents/upload",
    icon: "M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5",
    color: "terracotta",
  },
  {
    id: "add-event",
    label: "Add Event",
    description: "Schedule appointments",
    href: "/events/new",
    icon: "M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5",
    color: "charcoal",
  },
];

const colorStyles = {
  sage: {
    bg: "bg-sage-50 group-hover:bg-sage-100",
    icon: "text-sage-600",
    ring: "group-hover:ring-sage-200",
  },
  cream: {
    bg: "bg-cream-100 group-hover:bg-cream-200",
    icon: "text-cream-700",
    ring: "group-hover:ring-cream-300",
  },
  terracotta: {
    bg: "bg-terracotta-50 group-hover:bg-terracotta-100",
    icon: "text-terracotta-600",
    ring: "group-hover:ring-terracotta-200",
  },
  charcoal: {
    bg: "bg-charcoal-50 group-hover:bg-charcoal-100",
    icon: "text-charcoal-600",
    ring: "group-hover:ring-charcoal-200",
  },
};

interface QuickActionsProps {
  actions?: QuickAction[];
  variant?: "grid" | "list";
}

export function QuickActions({
  actions = defaultActions,
  variant = "grid",
}: QuickActionsProps) {
  if (variant === "list") {
    return (
      <div className="space-y-2">
        {actions.map((action) => {
          const style = colorStyles[action.color];

          return (
            <Link
              key={action.id}
              href={action.href}
              className="group flex items-center gap-3 rounded-sm border border-cream-200 bg-white p-3 transition-all hover:border-sage-300 hover:shadow-editorial"
            >
              <div
                className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-sm transition-colors ${style.bg}`}
              >
                <svg
                  className={`h-5 w-5 ${style.icon}`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.5}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d={action.icon}
                  />
                </svg>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-charcoal-900 group-hover:text-sage-700">
                  {action.label}
                </p>
                <p className="text-xs text-charcoal-500">{action.description}</p>
              </div>
              <svg
                className="h-4 w-4 text-charcoal-300 transition-transform group-hover:translate-x-0.5 group-hover:text-sage-500"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M8.25 4.5l7.5 7.5-7.5 7.5"
                />
              </svg>
            </Link>
          );
        })}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      {actions.map((action) => {
        const style = colorStyles[action.color];

        return (
          <Link
            key={action.id}
            href={action.href}
            className={`group flex flex-col items-center rounded-sm border border-cream-200 bg-white p-6 text-center transition-all hover:border-transparent hover:shadow-editorial-md hover:ring-2 ${style.ring}`}
          >
            <div
              className={`flex h-12 w-12 items-center justify-center rounded-full transition-colors ${style.bg}`}
            >
              <svg
                className={`h-6 w-6 ${style.icon}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.5}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d={action.icon}
                />
              </svg>
            </div>
            <h3 className="mt-4 text-sm font-medium text-charcoal-900">
              {action.label}
            </h3>
            <p className="mt-1 text-xs text-charcoal-500 line-clamp-2">
              {action.description}
            </p>
          </Link>
        );
      })}
    </div>
  );
}
