import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
  Timestamp,
  increment,
} from "firebase/firestore";
import { getFirebaseFirestore } from "@/lib/firebase";
import type {
  TaskTemplate,
  TaskTemplateType,
  TaskPriority,
  TaskCategory,
  RecurrenceFrequency,
  builtinTaskTemplates,
} from "@/types/firestore";

// ============================================
// Types
// ============================================

export interface CreateTemplateInput {
  householdId: string;
  name: string;
  description?: string;
  template: {
    title: string;
    description?: string;
    priority: TaskPriority;
    category: TaskCategory;
    estimatedTime?: number;
    tags?: string[];
    notes?: string;
    isRecurring: boolean;
    recurrence?: {
      frequency: RecurrenceFrequency;
      interval: number;
      daysOfWeek?: number[];
      dayOfMonth?: number;
    };
    checklist?: { text: string }[];
  };
  icon?: string;
  color?: string;
}

export interface UpdateTemplateInput {
  name?: string;
  description?: string;
  template?: CreateTemplateInput["template"];
  icon?: string;
  color?: string;
}

// Re-export builtin templates
export { builtinTaskTemplates } from "@/types/firestore";

// ============================================
// Helper Functions
// ============================================

function getTemplatesCollection(householdId: string) {
  const db = getFirebaseFirestore();
  return collection(db, "households", householdId, "taskTemplates");
}

function getTemplateRef(householdId: string, templateId: string) {
  const db = getFirebaseFirestore();
  return doc(db, "households", householdId, "taskTemplates", templateId);
}

// ============================================
// CRUD Operations
// ============================================

/**
 * Create a new custom template
 */
export async function createTemplate(
  input: CreateTemplateInput,
  createdBy: string
): Promise<string> {
  const templatesRef = getTemplatesCollection(input.householdId);

  const templateData = {
    householdId: input.householdId,
    name: input.name,
    description: input.description || null,
    type: "custom" as TaskTemplateType,
    template: {
      title: input.template.title,
      description: input.template.description || null,
      priority: input.template.priority,
      category: input.template.category,
      estimatedTime: input.template.estimatedTime || null,
      tags: input.template.tags || [],
      notes: input.template.notes || null,
      isRecurring: input.template.isRecurring,
      recurrence: input.template.recurrence
        ? {
            frequency: input.template.recurrence.frequency,
            interval: input.template.recurrence.interval,
            daysOfWeek: input.template.recurrence.daysOfWeek || null,
            dayOfMonth: input.template.recurrence.dayOfMonth || null,
          }
        : null,
      checklist: input.template.checklist || [],
    },
    createdBy,
    usageCount: 0,
    lastUsedAt: null,
    icon: input.icon || null,
    color: input.color || null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const docRef = await addDoc(templatesRef, templateData);
  return docRef.id;
}

/**
 * Get a single template by ID
 */
export async function getTemplate(
  householdId: string,
  templateId: string
): Promise<TaskTemplate | null> {
  const templateRef = getTemplateRef(householdId, templateId);
  const snapshot = await getDoc(templateRef);

  if (!snapshot.exists()) {
    return null;
  }

  return {
    id: snapshot.id,
    ...snapshot.data(),
  } as TaskTemplate;
}

/**
 * Get all templates for a household
 */
export async function getTemplates(householdId: string): Promise<TaskTemplate[]> {
  const templatesRef = getTemplatesCollection(householdId);
  const q = query(
    templatesRef,
    orderBy("usageCount", "desc"),
    orderBy("name", "asc")
  );

  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  })) as TaskTemplate[];
}

/**
 * Get templates by type
 */
export async function getTemplatesByType(
  householdId: string,
  type: TaskTemplateType
): Promise<TaskTemplate[]> {
  const templatesRef = getTemplatesCollection(householdId);
  const q = query(
    templatesRef,
    where("type", "==", type),
    orderBy("usageCount", "desc")
  );

  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  })) as TaskTemplate[];
}

/**
 * Update a template
 */
export async function updateTemplate(
  householdId: string,
  templateId: string,
  input: UpdateTemplateInput
): Promise<void> {
  const templateRef = getTemplateRef(householdId, templateId);

  const updateData: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (input.name !== undefined) updateData.name = input.name;
  if (input.description !== undefined) updateData.description = input.description;
  if (input.template !== undefined) {
    updateData.template = {
      title: input.template.title,
      description: input.template.description || null,
      priority: input.template.priority,
      category: input.template.category,
      estimatedTime: input.template.estimatedTime || null,
      tags: input.template.tags || [],
      notes: input.template.notes || null,
      isRecurring: input.template.isRecurring,
      recurrence: input.template.recurrence
        ? {
            frequency: input.template.recurrence.frequency,
            interval: input.template.recurrence.interval,
            daysOfWeek: input.template.recurrence.daysOfWeek || null,
            dayOfMonth: input.template.recurrence.dayOfMonth || null,
          }
        : null,
      checklist: input.template.checklist || [],
    };
  }
  if (input.icon !== undefined) updateData.icon = input.icon;
  if (input.color !== undefined) updateData.color = input.color;

  await updateDoc(templateRef, updateData);
}

/**
 * Delete a template
 */
export async function deleteTemplate(
  householdId: string,
  templateId: string
): Promise<void> {
  const templateRef = getTemplateRef(householdId, templateId);
  await deleteDoc(templateRef);
}

/**
 * Record template usage (called when applying a template)
 */
export async function recordTemplateUsage(
  householdId: string,
  templateId: string
): Promise<void> {
  const templateRef = getTemplateRef(householdId, templateId);
  await updateDoc(templateRef, {
    usageCount: increment(1),
    lastUsedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

// ============================================
// Builtin Templates Initialization
// ============================================

/**
 * Initialize builtin templates for a household
 * Called when a new household is created
 */
export async function initializeBuiltinTemplates(
  householdId: string,
  createdBy: string,
  builtinTemplates: typeof builtinTaskTemplates
): Promise<void> {
  const templatesRef = getTemplatesCollection(householdId);

  for (const template of builtinTemplates) {
    await addDoc(templatesRef, {
      ...template,
      householdId,
      createdBy,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
}

/**
 * Check if builtin templates have been initialized
 */
export async function hasBuiltinTemplates(householdId: string): Promise<boolean> {
  const templatesRef = getTemplatesCollection(householdId);
  const q = query(templatesRef, where("type", "==", "builtin"));
  const snapshot = await getDocs(q);
  return !snapshot.empty;
}

// ============================================
// Template to Task Conversion
// ============================================

/**
 * Convert a template to task input data
 */
export function templateToTaskInput(template: TaskTemplate) {
  return {
    title: template.template.title,
    description: template.template.description || undefined,
    priority: template.template.priority,
    category: template.template.category,
    estimatedTime: template.template.estimatedTime || undefined,
    tags: template.template.tags.length > 0 ? template.template.tags : undefined,
    notes: template.template.notes || undefined,
    isRecurring: template.template.isRecurring,
    recurrence: template.template.recurrence
      ? {
          frequency: template.template.recurrence.frequency,
          interval: template.template.recurrence.interval,
          daysOfWeek: template.template.recurrence.daysOfWeek || undefined,
          dayOfMonth: template.template.recurrence.dayOfMonth || undefined,
        }
      : undefined,
    checklist: template.template.checklist.map((item) => ({
      text: item.text,
      completed: false,
    })),
  };
}
