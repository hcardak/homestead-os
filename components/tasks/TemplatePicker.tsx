"use client";

import { useState } from "react";
import { Button } from "@/components/ui";
import type { TaskTemplate } from "@/types/firestore";

// ============================================
// Types
// ============================================

interface TemplatePickerProps {
  templates: TaskTemplate[];
  onSelect: (template: TaskTemplate) => void;
  onClose?: () => void;
  onDelete?: (template: TaskTemplate) => void;
  isLoading?: boolean;
}

// ============================================
// Helper Functions
// ============================================

function getTemplateIcon(icon: string | null): string {
  const icons: Record<string, string> = {
    sparkles: "M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z",
    trash: "M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16",
    sun: "M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z",
    "shopping-cart": "M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z",
    "credit-card": "M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z",
    heart: "M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z",
    default: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2",
  };
  return icons[icon || "default"] || icons.default;
}

function getCategoryLabel(category: string): string {
  const labels: Record<string, string> = {
    cleaning: "Cleaning",
    shopping: "Shopping",
    repairs: "Repairs",
    yard: "Yard Work",
    bills: "Bills & Payments",
    pets: "Pets",
    other: "Other",
  };
  return labels[category] || category;
}

function getRecurrenceLabel(template: TaskTemplate): string {
  if (!template.template.isRecurring || !template.template.recurrence) {
    return "One-time";
  }

  const { frequency, interval } = template.template.recurrence;
  const labels: Record<string, string> = {
    daily: interval > 1 ? `Every ${interval} days` : "Daily",
    weekly: interval > 1 ? `Every ${interval} weeks` : "Weekly",
    biweekly: "Bi-weekly",
    monthly: interval > 1 ? `Every ${interval} months` : "Monthly",
    quarterly: "Quarterly",
    yearly: interval > 1 ? `Every ${interval} years` : "Yearly",
  };
  return labels[frequency] || frequency;
}

// ============================================
// Component
// ============================================

export function TemplatePicker({
  templates,
  onSelect,
  onClose,
  onDelete,
  isLoading = false,
}: TemplatePickerProps) {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  // Separate templates by type
  const builtinTemplates = templates.filter((t) => t.type === "builtin");
  const customTemplates = templates.filter((t) => t.type === "custom");

  // Filter templates
  const filterTemplates = (templateList: TaskTemplate[]) => {
    return templateList.filter((template) => {
      // Category filter
      if (selectedCategory && template.template.category !== selectedCategory) {
        return false;
      }

      // Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const matchesName = template.name.toLowerCase().includes(query);
        const matchesDescription = template.description?.toLowerCase().includes(query);
        const matchesTitle = template.template.title.toLowerCase().includes(query);
        if (!matchesName && !matchesDescription && !matchesTitle) {
          return false;
        }
      }

      return true;
    });
  };

  const filteredBuiltin = filterTemplates(builtinTemplates);
  const filteredCustom = filterTemplates(customTemplates);

  // Get unique categories
  const categories = Array.from(
    new Set(templates.map((t) => t.template.category))
  ).sort();

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-10 rounded-sm bg-cream-200" />
          <div className="grid gap-4 sm:grid-cols-2">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-32 rounded-sm bg-cream-100" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-cream-200 p-4">
        <h3 className="font-serif text-lg text-charcoal-900">Choose a Template</h3>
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

      {/* Filters */}
      <div className="space-y-3 border-b border-cream-200 bg-cream-50 p-4">
        {/* Search */}
        <div className="relative">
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
            placeholder="Search templates..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-sm border border-cream-200 bg-white py-2 pl-10 pr-3 text-sm focus:border-sage-500 focus:outline-none focus:ring-1 focus:ring-sage-500"
          />
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setSelectedCategory(null)}
            className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              selectedCategory === null
                ? "bg-charcoal-800 text-white"
                : "bg-white text-charcoal-600 hover:bg-cream-100"
            }`}
          >
            All
          </button>
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                selectedCategory === category
                  ? "bg-charcoal-800 text-white"
                  : "bg-white text-charcoal-600 hover:bg-cream-100"
              }`}
            >
              {getCategoryLabel(category)}
            </button>
          ))}
        </div>
      </div>

      {/* Template List */}
      <div className="flex-1 overflow-y-auto p-4">
        {/* Builtin Templates */}
        {filteredBuiltin.length > 0 && (
          <div className="mb-6">
            <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-charcoal-500">
              Suggested Templates
            </h4>
            <div className="grid gap-3 sm:grid-cols-2">
              {filteredBuiltin.map((template) => (
                <TemplateCard
                  key={template.id}
                  template={template}
                  onSelect={() => onSelect(template)}
                />
              ))}
            </div>
          </div>
        )}

        {/* Custom Templates */}
        {filteredCustom.length > 0 && (
          <div>
            <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-charcoal-500">
              Your Templates
            </h4>
            <div className="grid gap-3 sm:grid-cols-2">
              {filteredCustom.map((template) => (
                <TemplateCard
                  key={template.id}
                  template={template}
                  onSelect={() => onSelect(template)}
                  onDelete={onDelete ? () => onDelete(template) : undefined}
                />
              ))}
            </div>
          </div>
        )}

        {/* Empty State */}
        {filteredBuiltin.length === 0 && filteredCustom.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12 text-center">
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
            <p className="mt-3 text-charcoal-500">No templates match your search</p>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="border-t border-cream-200 bg-cream-50 p-4">
        <p className="text-center text-xs text-charcoal-500">
          Select a template to pre-fill the task form
        </p>
      </div>
    </div>
  );
}

// ============================================
// Template Card Component
// ============================================

function TemplateCard({
  template,
  onSelect,
  onDelete,
}: {
  template: TaskTemplate;
  onSelect: () => void;
  onDelete?: () => void;
}) {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (showDeleteConfirm) {
      onDelete?.();
      setShowDeleteConfirm(false);
    } else {
      setShowDeleteConfirm(true);
    }
  };

  const cancelDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowDeleteConfirm(false);
  };

  return (
    <button
      onClick={onSelect}
      className="group relative flex flex-col rounded-sm border border-cream-200 bg-white p-4 text-left transition-all hover:border-sage-300 hover:shadow-md"
    >
      {/* Delete Button (Custom templates only) */}
      {onDelete && template.type === "custom" && (
        <div className="absolute right-2 top-2">
          {showDeleteConfirm ? (
            <div className="flex items-center gap-1 rounded bg-white p-1 shadow-sm">
              <button
                onClick={cancelDelete}
                className="rounded px-2 py-0.5 text-xs text-charcoal-500 hover:bg-cream-100"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                className="rounded bg-terracotta-500 px-2 py-0.5 text-xs text-white hover:bg-terracotta-600"
              >
                Delete
              </button>
            </div>
          ) : (
            <button
              onClick={handleDelete}
              className="rounded p-1 text-charcoal-300 opacity-0 transition-opacity hover:bg-terracotta-50 hover:text-terracotta-500 group-hover:opacity-100"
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
      )}

      {/* Icon & Name */}
      <div className="flex items-start gap-3">
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm"
          style={{ backgroundColor: template.color || "#E8E4E1" }}
        >
          <svg
            className="h-5 w-5 text-white"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d={getTemplateIcon(template.icon)} />
          </svg>
        </div>
        <div className="min-w-0 flex-1">
          <h5 className="font-medium text-charcoal-900">{template.name}</h5>
          {template.description && (
            <p className="mt-0.5 line-clamp-1 text-xs text-charcoal-500">{template.description}</p>
          )}
        </div>
      </div>

      {/* Meta */}
      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded bg-cream-100 px-2 py-0.5 text-charcoal-600">
          {getCategoryLabel(template.template.category)}
        </span>
        <span className="text-charcoal-400">{getRecurrenceLabel(template)}</span>
        {template.template.checklist.length > 0 && (
          <span className="text-charcoal-400">
            {template.template.checklist.length} items
          </span>
        )}
      </div>

      {/* Usage Count */}
      {template.usageCount > 0 && (
        <p className="mt-2 text-xs text-charcoal-400">
          Used {template.usageCount} time{template.usageCount !== 1 ? "s" : ""}
        </p>
      )}
    </button>
  );
}
