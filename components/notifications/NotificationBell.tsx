"use client";

import { useEffect, useRef, useState } from "react";
import { useAuthContext } from "@/components/providers/AuthProvider";
import {
  useNotificationStore,
  selectUnreadCount,
  selectIsPanelOpen,
} from "@/store/notificationStore";
import { NotificationPanel } from "./NotificationPanel";

export function NotificationBell() {
  const { user } = useAuthContext();
  const bellRef = useRef<HTMLButtonElement>(null);
  const [panelPosition, setPanelPosition] = useState<"left" | "right">("right");

  const unreadCount = useNotificationStore(selectUnreadCount);
  const isPanelOpen = useNotificationStore(selectIsPanelOpen);
  const { initialize, cleanup, togglePanel, closePanel } = useNotificationStore();

  // Initialize notification store when user logs in
  useEffect(() => {
    if (user?.uid) {
      initialize(user.uid);
    }

    return () => {
      cleanup();
    };
  }, [user?.uid, initialize, cleanup]);

  // Calculate panel position based on bell position
  useEffect(() => {
    if (bellRef.current) {
      const rect = bellRef.current.getBoundingClientRect();
      const screenCenter = window.innerWidth / 2;
      setPanelPosition(rect.left > screenCenter ? "right" : "left");
    }
  }, [isPanelOpen]);

  // Close panel when clicking outside
  useEffect(() => {
    if (!isPanelOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      const panel = document.getElementById("notification-panel");
      const bell = bellRef.current;

      if (
        panel &&
        !panel.contains(target) &&
        bell &&
        !bell.contains(target)
      ) {
        closePanel();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isPanelOpen, closePanel]);

  // Close panel on escape key
  useEffect(() => {
    if (!isPanelOpen) return;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closePanel();
      }
    };

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isPanelOpen, closePanel]);

  if (!user) return null;

  return (
    <div className="relative">
      <button
        ref={bellRef}
        onClick={togglePanel}
        className="relative rounded-full p-2 text-charcoal-600 hover:bg-cream-100 hover:text-charcoal-900 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ""}`}
      >
        <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
          />
        </svg>

        {/* Badge */}
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-terracotta-600 px-1.5 text-xs font-medium text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {/* Panel */}
      {isPanelOpen && (
        <div
          id="notification-panel"
          className={`absolute top-full z-50 mt-2 w-96 max-w-[calc(100vw-2rem)] ${
            panelPosition === "right" ? "right-0" : "left-0"
          }`}
        >
          <NotificationPanel />
        </div>
      )}
    </div>
  );
}
