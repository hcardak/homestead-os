"use client";

import { useState } from "react";
import { Button, Input, Textarea } from "@/components/ui";
import type { CreateTemplateInput } from "@/services/taskTemplates";

// ============================================
// Types
// ============================================

interface SaveAsTemplateProps {
  taskData: Omit<CreateTemplateInput["template"], "title"> & { title: string };
  onSave: (name: string, description: string) => Promise<void>;
  onCancel: () => void;
  isLoading?: boolean;
}

// ============================================
// Component
// ============================================

export function SaveAsTemplate({
  taskData,
  onSave,
  onCancel,
  isLoading = false,
}: SaveAsTemplateProps) {
  const [name, setName] = useState(taskData.title);
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      setError("Template name is required");
      return;
    }

    setError("");
    await onSave(name.trim(), description.trim());
  };

  return (
    <div className="rounded-sm border border-cream-200 bg-white p-6 shadow-editorial">
      <div className="mb-4 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-sm bg-sage-100">
          <svg
            className="h-5 w-5 text-sage-600"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4"
            />
          </svg>
        </div>
        <div>
          <h3 className="font-serif text-lg text-charcoal-900">Save as Template</h3>
          <p className="text-sm text-charcoal-500">
            Create a reusable template from this task
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Template Name"
          name="templateName"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (error) setError("");
          }}
          error={error}
          placeholder="e.g., Weekly Grocery Run"
          required
        />

        <Textarea
          label="Description (optional)"
          name="templateDescription"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What is this template for?"
          rows={2}
        />

        {/* Preview */}
        <div className="rounded-sm border border-cream-200 bg-cream-50 p-4">
          <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-charcoal-500">
            Template Preview
          </h4>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-charcoal-500">Task Title:</span>
              <span className="font-medium text-charcoal-700">{taskData.title}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-charcoal-500">Category:</span>
              <span className="capitalize text-charcoal-700">{taskData.category}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-charcoal-500">Priority:</span>
              <span className="capitalize text-charcoal-700">{taskData.priority}</span>
            </div>
            {taskData.isRecurring && (
              <div className="flex justify-between">
                <span className="text-charcoal-500">Recurring:</span>
                <span className="capitalize text-charcoal-700">
                  {taskData.recurrence?.frequency}
                </span>
              </div>
            )}
            {taskData.checklist && taskData.checklist.length > 0 && (
              <div className="flex justify-between">
                <span className="text-charcoal-500">Checklist Items:</span>
                <span className="text-charcoal-700">{taskData.checklist.length}</span>
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Button type="button" variant="outline" onClick={onCancel} disabled={isLoading}>
            Cancel
          </Button>
          <Button type="submit" disabled={isLoading}>
            {isLoading ? "Saving..." : "Save Template"}
          </Button>
        </div>
      </form>
    </div>
  );
}
