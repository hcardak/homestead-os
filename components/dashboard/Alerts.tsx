"use client";

import { useState } from "react";
import Link from "next/link";
import { EditorialCard, CardHeader, CardContent } from "./EditorialCard";

type AlertType = "maintenance" | "document" | "payment" | "weather" | "system";
type AlertSeverity = "info" | "warning" | "urgent";

interface Alert {
  id: string;
  type: AlertType;
  severity: AlertSeverity;
  title: string;
  description: string;
  action?: {
    label: string;
    href: string;
  };
  createdAt: Date;
  dismissible: boolean;
}

// Demo data
const demoAlerts: Alert[] = [
  {
    id: "1",
    type: "maintenance",
    severity: "warning",
    title: "Furnace filter overdue",
    description: "Last replaced 95 days ago. Recommended every 90 days.",
    action: { label: "Mark complete", href: "/maintenance/1" },
    createdAt: new Date(),
    dismissible: false,
  },
  {
    id: "2",
    type: "document",
    severity: "urgent",
    title: "Insurance expiring soon",
    description: "Home insurance policy expires in 14 days.",
    action: { label: "View document", href: "/documents/insurance" },
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
    dismissible: false,
  },
  {
    id: "3",
    type: "weather",
    severity: "info",
    title: "Frost advisory tonight",
    description: "Consider protecting sensitive plants.",
    createdAt: new Date(),
    dismissible: true,
  },
];

const severityStyles = {
  info: {
    container: "border-cream-300 bg-cream-50",
    icon: "text-charcoal-500",
    iconBg: "bg-cream-100",
  },
  warning: {
    container: "border-primary-200 bg-primary-50",
    icon: "text-primary-600",
    iconBg: "bg-primary-100",
  },
  urgent: {
    container: "border-terracotta-200 bg-terracotta-50",
    icon: "text-terracotta-600",
    iconBg: "bg-terracotta-100",
  },
};

const typeIcons: Record<AlertType, string> = {
  maintenance: "M11.42 15.17L17.25 21A2.652 2.652 0 0021 17.25l-5.877-5.877M11.42 15.17l2.496-3.03c.317-.384.74-.626 1.208-.766M11.42 15.17l-4.655 5.653a2.548 2.548 0 11-3.586-3.586l6.837-5.63m5.108-.233c.55-.164 1.163-.188 1.743-.14a4.5 4.5 0 004.486-6.336l-3.276 3.277a3.004 3.004 0 01-2.25-2.25l3.276-3.276a4.5 4.5 0 00-6.336 4.486c.091 1.076-.071 2.264-.904 2.95l-.102.085m-1.745 1.437L5.909 7.5H4.5L2.25 3.75l1.5-1.5L7.5 4.5v1.409l4.26 4.26m-1.745 1.437l1.745-1.437m6.615 8.206L15.75 15.75M4.867 19.125h.008v.008h-.008v-.008z",
  document: "M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z",
  payment: "M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z",
  weather: "M2.25 15a4.5 4.5 0 004.5 4.5H18a3.75 3.75 0 001.332-7.257 3 3 0 00-3.758-3.848 5.25 5.25 0 00-10.233 2.33A4.502 4.502 0 002.25 15z",
  system: "M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z",
};

interface AlertsProps {
  alerts?: Alert[];
  onDismiss?: (alertId: string) => void;
}

export function Alerts({ alerts = demoAlerts, onDismiss }: AlertsProps) {
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(new Set());

  const visibleAlerts = alerts.filter((alert) => !dismissedIds.has(alert.id));
  const urgentCount = visibleAlerts.filter((a) => a.severity === "urgent").length;

  const handleDismiss = (alertId: string) => {
    setDismissedIds((prev) => new Set([...prev, alertId]));
    onDismiss?.(alertId);
  };

  if (visibleAlerts.length === 0) {
    return (
      <EditorialCard variant="filled" padding="md">
        <div className="flex items-center gap-3 text-sage-600">
          <svg
            className="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.5}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <span className="text-sm font-medium">All caught up. No alerts.</span>
        </div>
      </EditorialCard>
    );
  }

  return (
    <EditorialCard variant="default" padding="none" className="overflow-hidden">
      <div className="p-6 pb-4">
        <CardHeader
          title="Alerts"
          subtitle={
            urgentCount > 0
              ? `${urgentCount} requiring attention`
              : `${visibleAlerts.length} notifications`
          }
          action={
            <span className="flex items-center gap-1.5">
              {urgentCount > 0 && (
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-terracotta-500 text-xs font-medium text-white">
                  {urgentCount}
                </span>
              )}
            </span>
          }
        />
      </div>

      <CardContent className="mt-0 px-6 pb-6">
        <div className="space-y-3">
          {visibleAlerts.map((alert) => {
            const style = severityStyles[alert.severity];

            return (
              <div
                key={alert.id}
                className={`relative rounded-sm border p-4 ${style.container}`}
              >
                {alert.dismissible && (
                  <button
                    onClick={() => handleDismiss(alert.id)}
                    className="absolute right-3 top-3 text-charcoal-400 transition-colors hover:text-charcoal-600"
                  >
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
                        d="M6 18L18 6M6 6l12 12"
                      />
                    </svg>
                  </button>
                )}

                <div className="flex gap-3">
                  <div
                    className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full ${style.iconBg}`}
                  >
                    <svg
                      className={`h-4 w-4 ${style.icon}`}
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={1.5}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d={typeIcons[alert.type]}
                      />
                    </svg>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-medium text-charcoal-900">
                        {alert.title}
                      </h4>
                      {alert.severity === "urgent" && (
                        <span className="inline-flex items-center rounded-full bg-terracotta-200 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-terracotta-700">
                          Urgent
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-sm text-charcoal-600">
                      {alert.description}
                    </p>
                    {alert.action && (
                      <Link
                        href={alert.action.href}
                        className="mt-2 inline-flex text-sm font-medium text-sage-600 transition-colors hover:text-sage-700"
                      >
                        {alert.action.label}
                        <svg
                          className="ml-1 h-4 w-4"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth={2}
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3"
                          />
                        </svg>
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </EditorialCard>
  );
}
