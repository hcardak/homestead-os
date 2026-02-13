"use client";

import { useState, useRef, useEffect } from "react";
import type { UserRole } from "@/types/firestore";

interface RoleSelectorProps {
  value: UserRole;
  onChange: (role: UserRole) => void;
  availableRoles: UserRole[];
  disabled?: boolean;
  size?: "sm" | "md";
}

const roleDescriptions: Record<UserRole, string> = {
  owner: "Full control over the household, can delete and transfer ownership",
  admin: "Can manage members, tasks, and all household data",
  member: "Can create and manage tasks, documents, and events",
  guest: "View-only access to household data",
};

const roleColors: Record<UserRole, { bg: string; text: string; border: string }> = {
  owner: { bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-200" },
  admin: { bg: "bg-blue-50", text: "text-blue-700", border: "border-blue-200" },
  member: { bg: "bg-green-50", text: "text-green-700", border: "border-green-200" },
  guest: { bg: "bg-gray-50", text: "text-gray-700", border: "border-gray-200" },
};

export function RoleSelector({
  value,
  onChange,
  availableRoles,
  disabled = false,
  size = "sm",
}: RoleSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Close on Escape
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, []);

  const handleSelect = (role: UserRole) => {
    if (role !== value) {
      onChange(role);
    }
    setIsOpen(false);
  };

  const sizeClasses = size === "sm" ? "px-2 py-1 text-sm" : "px-3 py-2";

  // If no roles can be assigned, just show current role as text
  if (availableRoles.length === 0 || !availableRoles.includes(value)) {
    return (
      <span
        className={`inline-flex items-center rounded-full capitalize ${sizeClasses} ${roleColors[value].bg} ${roleColors[value].text}`}
      >
        {value}
      </span>
    );
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => !disabled && setIsOpen(!isOpen)}
        disabled={disabled}
        className={`inline-flex items-center gap-1.5 rounded-sm border capitalize transition-colors ${sizeClasses} ${roleColors[value].bg} ${roleColors[value].text} ${roleColors[value].border} ${disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer hover:opacity-80"}`}
      >
        {value}
        <svg
          className={`h-4 w-4 transition-transform ${isOpen ? "rotate-180" : ""}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 9l-7 7-7-7"
          />
        </svg>
      </button>

      {isOpen && (
        <div className="absolute left-0 z-50 mt-1 w-64 rounded-md border border-cream-200 bg-white shadow-lg">
          <div className="py-1">
            {availableRoles.map((role) => (
              <button
                key={role}
                onClick={() => handleSelect(role)}
                className={`flex w-full flex-col items-start px-3 py-2 text-left transition-colors hover:bg-cream-50 ${role === value ? "bg-cream-50" : ""}`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${roleColors[role].bg} ${roleColors[role].text}`}
                  >
                    {role}
                  </span>
                  {role === value && (
                    <svg
                      className="h-4 w-4 text-primary-600"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                  )}
                </div>
                <p className="mt-1 text-xs text-charcoal-500">
                  {roleDescriptions[role]}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// Role badge component for display-only use
interface RoleBadgeProps {
  role: UserRole;
  size?: "sm" | "md";
}

export function RoleBadge({ role, size = "sm" }: RoleBadgeProps) {
  const sizeClasses = size === "sm" ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-sm";

  return (
    <span
      className={`inline-flex items-center rounded-full font-medium capitalize ${sizeClasses} ${roleColors[role].bg} ${roleColors[role].text}`}
    >
      {role}
    </span>
  );
}
