"use client";

import Link from "next/link";
import { EditorialCard, CardHeader, CardContent } from "./EditorialCard";

interface Event {
  id: string;
  title: string;
  type: "appointment" | "service" | "reminder" | "gathering";
  date: Date;
  time?: string;
  location?: string;
  attendees?: { name: string; avatar?: string }[];
}

// Demo data
const demoEvents: Event[] = [
  {
    id: "1",
    title: "HVAC Annual Inspection",
    type: "service",
    date: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000),
    time: "10:00 AM - 12:00 PM",
    location: "Home",
  },
  {
    id: "2",
    title: "Neighborhood Association Meeting",
    type: "gathering",
    date: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
    time: "7:00 PM",
    location: "Community Center",
    attendees: [{ name: "John" }, { name: "Jane" }],
  },
  {
    id: "3",
    title: "Property Tax Payment Due",
    type: "reminder",
    date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  },
  {
    id: "4",
    title: "Landscaping Consultation",
    type: "appointment",
    date: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
    time: "2:00 PM",
    location: "Home",
  },
];

const typeStyles = {
  appointment: { bg: "bg-cream-100", text: "text-cream-700", icon: "M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" },
  service: { bg: "bg-sage-100", text: "text-sage-700", icon: "M11.42 15.17L17.25 21A2.652 2.652 0 0021 17.25l-5.877-5.877M11.42 15.17l2.496-3.03c.317-.384.74-.626 1.208-.766M11.42 15.17l-4.655 5.653a2.548 2.548 0 11-3.586-3.586l6.837-5.63m5.108-.233c.55-.164 1.163-.188 1.743-.14a4.5 4.5 0 004.486-6.336l-3.276 3.277a3.004 3.004 0 01-2.25-2.25l3.276-3.276a4.5 4.5 0 00-6.336 4.486c.091 1.076-.071 2.264-.904 2.95l-.102.085m-1.745 1.437L5.909 7.5H4.5L2.25 3.75l1.5-1.5L7.5 4.5v1.409l4.26 4.26m-1.745 1.437l1.745-1.437m6.615 8.206L15.75 15.75M4.867 19.125h.008v.008h-.008v-.008z" },
  reminder: { bg: "bg-terracotta-100", text: "text-terracotta-700", icon: "M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" },
  gathering: { bg: "bg-primary-100", text: "text-primary-700", icon: "M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" },
};

function formatDate(date: Date): string {
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  if (date.toDateString() === today.toDateString()) {
    return "Today";
  }
  if (date.toDateString() === tomorrow.toDateString()) {
    return "Tomorrow";
  }

  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

function getDaysUntil(date: Date): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(date);
  target.setHours(0, 0, 0, 0);
  return Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

interface UpcomingEventsProps {
  events?: Event[];
}

export function UpcomingEvents({ events = demoEvents }: UpcomingEventsProps) {
  return (
    <EditorialCard variant="default" padding="none" className="overflow-hidden">
      <div className="p-6 pb-4">
        <CardHeader
          title="Upcoming"
          subtitle="Next 14 days"
          action={
            <Link
              href="/events"
              className="text-sm font-medium text-sage-600 transition-colors hover:text-sage-700"
            >
              Calendar
            </Link>
          }
        />
      </div>

      <CardContent className="mt-0 px-6 pb-6">
        <div className="space-y-3">
          {events.map((event) => {
            const daysUntil = getDaysUntil(event.date);
            const style = typeStyles[event.type];

            return (
              <Link
                key={event.id}
                href={`/events/${event.id}`}
                className="group block rounded-sm border border-cream-200 p-4 transition-all hover:border-sage-300 hover:shadow-editorial"
              >
                <div className="flex gap-4">
                  {/* Date badge */}
                  <div className="flex flex-col items-center justify-center rounded-sm bg-cream-50 px-3 py-2 text-center">
                    <span className="text-xs font-medium uppercase tracking-wider text-charcoal-500">
                      {event.date.toLocaleDateString("en-US", { month: "short" })}
                    </span>
                    <span className="font-serif text-2xl text-charcoal-900">
                      {event.date.getDate()}
                    </span>
                  </div>

                  {/* Content */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${style.bg} ${style.text}`}
                      >
                        <svg
                          className="h-3 w-3"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth={1.5}
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d={style.icon}
                          />
                        </svg>
                        {event.type}
                      </span>
                      {daysUntil <= 1 && (
                        <span className="text-xs font-medium text-terracotta-600">
                          {formatDate(event.date)}
                        </span>
                      )}
                    </div>

                    <h4 className="mt-1 font-medium text-charcoal-900 group-hover:text-sage-700">
                      {event.title}
                    </h4>

                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-charcoal-500">
                      {event.time && (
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
                          {event.time}
                        </span>
                      )}
                      {event.location && (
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
                              d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z"
                            />
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z"
                            />
                          </svg>
                          {event.location}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </CardContent>
    </EditorialCard>
  );
}
