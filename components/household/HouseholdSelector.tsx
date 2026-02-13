"use client";

import { useState, useRef, useEffect } from "react";
import type { Household } from "@/types/firestore";

interface HouseholdSelectorProps {
  households: Household[];
  currentHouseholdId: string | null;
  onSelect: (householdId: string) => void;
  onCreateNew?: () => void;
}

export function HouseholdSelector({
  households,
  currentHouseholdId,
  onSelect,
  onCreateNew,
}: HouseholdSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const currentHousehold = households.find((h) => h.id === currentHouseholdId);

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

  const handleSelect = (householdId: string) => {
    onSelect(householdId);
    setIsOpen(false);
  };

  const getHouseholdIcon = (type: Household["type"]) => {
    switch (type) {
      case "house":
        return (
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
            />
          </svg>
        );
      case "apartment":
        return (
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
            />
          </svg>
        );
      case "condo":
      case "townhouse":
        return (
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M8 14v3m4-3v3m4-3v3M3 21h18M3 10h18M3 7l9-4 9 4M4 10h16v11H4V10z"
            />
          </svg>
        );
      default:
        return (
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
            />
          </svg>
        );
    }
  };

  if (households.length === 0) {
    return (
      <div className="text-sm text-charcoal-500">
        No households yet.{" "}
        {onCreateNew && (
          <button
            onClick={onCreateNew}
            className="text-primary-600 hover:text-primary-800"
          >
            Create one
          </button>
        )}
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex w-full items-center justify-between gap-2 rounded-sm border border-cream-300 bg-white px-3 py-2 text-left transition-colors hover:border-cream-400 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
      >
        <div className="flex items-center gap-2">
          {currentHousehold ? (
            <>
              <span className="text-charcoal-500">
                {getHouseholdIcon(currentHousehold.type)}
              </span>
              <span className="font-medium text-charcoal-900">
                {currentHousehold.name}
              </span>
            </>
          ) : (
            <span className="text-charcoal-500">Select a household</span>
          )}
        </div>
        <svg
          className={`h-5 w-5 text-charcoal-400 transition-transform ${isOpen ? "rotate-180" : ""}`}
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
        <div className="absolute left-0 z-50 mt-1 w-full rounded-md border border-cream-200 bg-white shadow-lg">
          <div className="max-h-64 overflow-y-auto py-1">
            {households.map((household) => (
              <button
                key={household.id}
                onClick={() => handleSelect(household.id)}
                className={`flex w-full items-center gap-3 px-3 py-2 text-left transition-colors hover:bg-cream-50 ${
                  household.id === currentHouseholdId ? "bg-cream-50" : ""
                }`}
              >
                <span className="text-charcoal-500">
                  {getHouseholdIcon(household.type)}
                </span>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-charcoal-900">
                      {household.name}
                    </span>
                    {household.id === currentHouseholdId && (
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
                  <p className="text-sm text-charcoal-500">
                    {household.address.city}, {household.address.state}
                  </p>
                </div>
              </button>
            ))}
          </div>

          {onCreateNew && (
            <div className="border-t border-cream-200 p-1">
              <button
                onClick={() => {
                  setIsOpen(false);
                  onCreateNew();
                }}
                className="flex w-full items-center gap-2 rounded-sm px-3 py-2 text-left text-primary-600 transition-colors hover:bg-cream-50"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                  />
                </svg>
                <span>Add new household</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
