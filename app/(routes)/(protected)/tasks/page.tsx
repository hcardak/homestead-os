"use client";

import { useState, useEffect } from "react";
import { useAuthContext } from "@/components/providers/AuthProvider";
import {
  useTaskStore,
  useTemplateStore,
  selectTasks,
  selectSelectedTask,
  selectIsLoading,
  selectError,
  selectTemplates,
} from "@/store";
import { TaskForm, TaskList, TaskDetail, TemplatePicker, SaveAsTemplate } from "@/components/tasks";
import { Button, Alert } from "@/components/ui";
import type { Task, TaskTemplate } from "@/types/firestore";
import type { CreateTaskInput } from "@/services/tasks";

// ============================================
// Types
// ============================================

type ViewMode = "list" | "create" | "edit" | "detail" | "templates" | "saveTemplate";

interface TemplateTaskData {
  title: string;
  description?: string;
  priority: "low" | "medium" | "high" | "urgent";
  category: "cleaning" | "shopping" | "repairs" | "yard" | "bills" | "pets" | "other";
  estimatedTime?: number;
  tags?: string[];
  notes?: string;
  isRecurring: boolean;
  recurrence?: {
    frequency: "daily" | "weekly" | "biweekly" | "monthly" | "quarterly" | "yearly";
    interval: number;
    daysOfWeek?: number[];
    dayOfMonth?: number;
  };
  checklist?: { text: string; completed: boolean }[];
}

// ============================================
// Component
// ============================================

export default function TasksPage() {
  const { user } = useAuthContext();
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [isMobileDetailOpen, setIsMobileDetailOpen] = useState(false);
  const [templateTaskData, setTemplateTaskData] = useState<TemplateTaskData | null>(null);
  const [pendingTemplateData, setPendingTemplateData] = useState<TemplateTaskData | null>(null);

  // Task Store state
  const tasks = useTaskStore(selectTasks);
  const selectedTask = useTaskStore(selectSelectedTask);
  const isLoading = useTaskStore(selectIsLoading);
  const error = useTaskStore(selectError);

  // Task Store actions
  const {
    initialize: initializeTasks,
    cleanup: cleanupTasks,
    createTask,
    updateTask,
    deleteTask,
    completeTask,
    selectTask,
    clearError,
    toggleChecklistItem,
    addChecklistItem,
    removeChecklistItem,
    isCreating,
    isUpdating,
    isDeleting,
  } = useTaskStore();

  // Template Store state
  const templates = useTemplateStore(selectTemplates);
  const templatesLoading = useTemplateStore((state) => state.isLoading);
  const templatesError = useTemplateStore((state) => state.error);

  // Template Store actions
  const {
    initialize: initializeTemplates,
    cleanup: cleanupTemplates,
    applyTemplate,
    recordUsage,
    createTemplate,
    deleteTemplate: deleteTemplateAction,
    isCreating: isCreatingTemplate,
    clearError: clearTemplatesError,
  } = useTemplateStore();

  // TODO: Get actual household ID from user context
  const householdId = user?.uid ? "demo-household" : null;

  // Initialize stores on mount
  useEffect(() => {
    if (householdId && user?.uid) {
      initializeTasks(householdId);
      initializeTemplates(householdId, user.uid);
    }

    return () => {
      cleanupTasks();
      cleanupTemplates();
    };
  }, [householdId, user?.uid, initializeTasks, cleanupTasks, initializeTemplates, cleanupTemplates]);

  // Handlers
  const handleTaskSelect = (task: Task) => {
    selectTask(task);
    setViewMode("detail");
    setIsMobileDetailOpen(true);
  };

  const handleCreateTask = async (data: Omit<CreateTaskInput, "householdId">) => {
    if (!user?.uid) return;

    const taskId = await createTask(data, user.uid);
    if (taskId) {
      setViewMode("list");
      setTemplateTaskData(null);
    }
  };

  const handleUpdateTask = async (data: Omit<CreateTaskInput, "householdId">) => {
    if (!selectedTask) return;

    const success = await updateTask(selectedTask.id, {
      title: data.title,
      description: data.description,
      status: data.status,
      priority: data.priority,
      category: data.category,
      assigneeId: data.assigneeId,
      assigneeName: data.assigneeName,
      dueDate: data.dueDate,
      isRecurring: data.isRecurring,
      recurrence: data.recurrence,
      estimatedTime: data.estimatedTime,
      tags: data.tags,
      notes: data.notes,
    });

    if (success) {
      setViewMode("detail");
    }
  };

  const handleDeleteTask = async (task: Task) => {
    const success = await deleteTask(task.id);
    if (success) {
      setViewMode("list");
      setIsMobileDetailOpen(false);
    }
  };

  const handleCompleteTask = async (task: Task) => {
    if (!user?.uid) return;
    await completeTask(task.id, user.uid);
  };

  const handleChecklistToggle = async (itemId: string, completed: boolean) => {
    if (!selectedTask || !user?.uid) return;
    await toggleChecklistItem(selectedTask.id, itemId, completed, user.uid);
  };

  const handleChecklistAdd = async (text: string) => {
    if (!selectedTask) return;
    await addChecklistItem(selectedTask.id, text);
  };

  const handleChecklistRemove = async (itemId: string) => {
    if (!selectedTask) return;
    await removeChecklistItem(selectedTask.id, itemId);
  };

  const handleCloseDetail = () => {
    selectTask(null);
    setViewMode("list");
    setIsMobileDetailOpen(false);
  };

  // Template Handlers
  const handleSelectTemplate = (template: TaskTemplate) => {
    const taskData = applyTemplate(template);
    setTemplateTaskData(taskData as TemplateTaskData);
    recordUsage(template.id);
    setViewMode("create");
  };

  const handleDeleteTemplate = async (template: TaskTemplate) => {
    await deleteTemplateAction(template.id);
  };

  const handleSaveAsTemplate = (data: TemplateTaskData) => {
    setPendingTemplateData(data);
    setViewMode("saveTemplate");
  };

  const handleConfirmSaveTemplate = async (name: string, description: string) => {
    if (!user?.uid || !pendingTemplateData) return;

    await createTemplate(
      {
        name,
        description: description || undefined,
        template: {
          title: pendingTemplateData.title,
          description: pendingTemplateData.description,
          priority: pendingTemplateData.priority,
          category: pendingTemplateData.category,
          estimatedTime: pendingTemplateData.estimatedTime,
          tags: pendingTemplateData.tags,
          notes: pendingTemplateData.notes,
          isRecurring: pendingTemplateData.isRecurring,
          recurrence: pendingTemplateData.recurrence,
          checklist: pendingTemplateData.checklist?.map((item) => ({ text: item.text })),
        },
      },
      user.uid
    );

    setPendingTemplateData(null);
    setViewMode("create");
  };

  // Task counts for header
  const pendingCount = tasks.filter((t) => t.status === "pending" || t.status === "in_progress").length;
  const completedCount = tasks.filter((t) => t.status === "completed").length;

  return (
    <div className="min-h-screen bg-cream-50">
      {/* Page Header */}
      <div className="border-b border-cream-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="font-serif text-2xl text-charcoal-900">Tasks</h1>
              <p className="mt-1 text-sm text-charcoal-500">
                {pendingCount} pending, {completedCount} completed
              </p>
            </div>

            <div className="flex items-center gap-3">
              {(viewMode !== "list" && viewMode !== "templates") && (
                <Button
                  variant="outline"
                  onClick={() => {
                    if (viewMode === "saveTemplate") {
                      setViewMode("create");
                      setPendingTemplateData(null);
                    } else {
                      setViewMode("list");
                      if (viewMode === "create" || viewMode === "edit") {
                        selectTask(null);
                        setTemplateTaskData(null);
                      }
                    }
                  }}
                >
                  <svg
                    className="-ml-1 mr-2 h-4 w-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M15 19l-7-7 7-7"
                    />
                  </svg>
                  Back
                </Button>
              )}

              {viewMode === "templates" && (
                <Button
                  variant="outline"
                  onClick={() => setViewMode("list")}
                >
                  <svg
                    className="-ml-1 mr-2 h-4 w-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                  Close
                </Button>
              )}

              {viewMode === "list" && (
                <>
                  <Button variant="outline" onClick={() => setViewMode("templates")}>
                    <svg
                      className="-ml-1 mr-2 h-4 w-4"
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
                    Templates
                  </Button>
                  <Button onClick={() => setViewMode("create")}>
                    <svg
                      className="-ml-1 mr-2 h-4 w-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 4v16m8-8H4"
                      />
                    </svg>
                    New Task
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Error Alerts */}
      {(error || templatesError) && (
        <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6 lg:px-8">
          {error && (
            <Alert variant="error" onClose={clearError}>
              {error}
            </Alert>
          )}
          {templatesError && (
            <Alert variant="error" onClose={clearTemplatesError}>
              {templatesError}
            </Alert>
          )}
        </div>
      )}

      {/* Main Content */}
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Templates View */}
        {viewMode === "templates" && (
          <div className="rounded-sm border border-cream-200 bg-white shadow-editorial">
            <TemplatePicker
              templates={templates}
              onSelect={handleSelectTemplate}
              onClose={() => setViewMode("list")}
              onDelete={handleDeleteTemplate}
              isLoading={templatesLoading}
            />
          </div>
        )}

        {/* Save as Template View */}
        {viewMode === "saveTemplate" && pendingTemplateData && (
          <SaveAsTemplate
            taskData={pendingTemplateData}
            onSave={handleConfirmSaveTemplate}
            onCancel={() => {
              setPendingTemplateData(null);
              setViewMode("create");
            }}
            isLoading={isCreatingTemplate}
          />
        )}

        {/* Create View */}
        {viewMode === "create" && (
          <div className="rounded-sm border border-cream-200 bg-white p-6 shadow-editorial">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="font-serif text-xl text-charcoal-900">
                {templateTaskData ? "Create from Template" : "Create New Task"}
              </h2>
              <div className="flex items-center gap-2">
                {!templateTaskData && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setViewMode("templates")}
                  >
                    <svg
                      className="-ml-0.5 mr-1.5 h-4 w-4"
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
                    Use Template
                  </Button>
                )}
              </div>
            </div>
            <TaskForm
              initialData={templateTaskData || undefined}
              onSubmit={handleCreateTask}
              onCancel={() => {
                setViewMode("list");
                setTemplateTaskData(null);
              }}
              onSaveAsTemplate={handleSaveAsTemplate}
              isLoading={isCreating}
            />
          </div>
        )}

        {/* Edit View */}
        {viewMode === "edit" && selectedTask && (
          <div className="rounded-sm border border-cream-200 bg-white p-6 shadow-editorial">
            <h2 className="mb-6 font-serif text-xl text-charcoal-900">Edit Task</h2>
            <TaskForm
              task={selectedTask}
              onSubmit={handleUpdateTask}
              onCancel={() => setViewMode("detail")}
              isLoading={isUpdating}
            />
          </div>
        )}

        {/* List View */}
        {viewMode === "list" && (
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Task List */}
            <div className="lg:col-span-2">
              <TaskList
                tasks={tasks}
                selectedTaskId={selectedTask?.id}
                onTaskSelect={handleTaskSelect}
                onTaskComplete={handleCompleteTask}
                onTaskDelete={handleDeleteTask}
                isLoading={isLoading}
                emptyMessage="No tasks yet. Create your first task to get started!"
                showFilters
              />
            </div>

            {/* Task Detail Sidebar (Desktop) */}
            <div className="hidden lg:block">
              {selectedTask ? (
                <div className="sticky top-6 rounded-sm border border-cream-200 bg-white shadow-editorial">
                  <TaskDetail
                    task={selectedTask}
                    onEdit={() => setViewMode("edit")}
                    onDelete={() => handleDeleteTask(selectedTask)}
                    onComplete={() => handleCompleteTask(selectedTask)}
                    onClose={handleCloseDetail}
                    onChecklistToggle={handleChecklistToggle}
                    onChecklistAdd={handleChecklistAdd}
                    onChecklistRemove={handleChecklistRemove}
                    isUpdating={isUpdating}
                    isDeleting={isDeleting}
                  />
                </div>
              ) : (
                <div className="rounded-sm border border-cream-200 bg-white p-8 text-center shadow-editorial">
                  <svg
                    className="mx-auto h-12 w-12 text-charcoal-300"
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
                  <p className="mt-3 text-charcoal-500">Select a task to view details</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Detail View (Mobile) */}
        {viewMode === "detail" && selectedTask && (
          <div className="lg:hidden">
            <div className="rounded-sm border border-cream-200 bg-white shadow-editorial">
              <TaskDetail
                task={selectedTask}
                onEdit={() => setViewMode("edit")}
                onDelete={() => handleDeleteTask(selectedTask)}
                onComplete={() => handleCompleteTask(selectedTask)}
                onClose={handleCloseDetail}
                onChecklistToggle={handleChecklistToggle}
                onChecklistAdd={handleChecklistAdd}
                onChecklistRemove={handleChecklistRemove}
                isUpdating={isUpdating}
                isDeleting={isDeleting}
              />
            </div>
          </div>
        )}
      </div>

      {/* Mobile Detail Modal */}
      {isMobileDetailOpen && selectedTask && viewMode === "list" && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-charcoal-900/50"
            onClick={handleCloseDetail}
          />
          <div className="absolute bottom-0 left-0 right-0 max-h-[80vh] overflow-y-auto rounded-t-lg bg-white">
            <TaskDetail
              task={selectedTask}
              onEdit={() => {
                setIsMobileDetailOpen(false);
                setViewMode("edit");
              }}
              onDelete={() => handleDeleteTask(selectedTask)}
              onComplete={() => handleCompleteTask(selectedTask)}
              onClose={handleCloseDetail}
              onChecklistToggle={handleChecklistToggle}
              onChecklistAdd={handleChecklistAdd}
              onChecklistRemove={handleChecklistRemove}
              isUpdating={isUpdating}
              isDeleting={isDeleting}
            />
          </div>
        </div>
      )}
    </div>
  );
}
