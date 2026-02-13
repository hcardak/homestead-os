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
  onSnapshot,
  serverTimestamp,
  Timestamp,
  QueryDocumentSnapshot,
  Unsubscribe,
} from "firebase/firestore";
import { addDays, addWeeks, addMonths, addYears, isBefore, isAfter } from "date-fns";
import { getFirebaseFirestore } from "@/lib/firebase";
import type {
  Appliance,
  ApplianceCategory,
  ApplianceStatus,
  ApplianceWarranty,
  ApplianceServiceRecord,
  Maintenance,
  MaintenanceStatus,
  MaintenanceType,
  MaintenanceHistory,
  RecurrenceFrequency,
  TaskPriority,
} from "@/types/firestore";

// ============================================
// Types - Appliances
// ============================================

export interface CreateApplianceInput {
  householdId: string;
  name: string;
  category: ApplianceCategory;
  status?: ApplianceStatus;
  brand?: string;
  model?: string;
  serialNumber?: string;
  purchaseDate?: Date;
  purchasePrice?: number;
  purchaseLocation?: string;
  location?: string;
  notes?: string;
  expectedLifespan?: number;
  tags?: string[];
}

export interface UpdateApplianceInput {
  name?: string;
  category?: ApplianceCategory;
  status?: ApplianceStatus;
  brand?: string | null;
  model?: string | null;
  serialNumber?: string | null;
  purchaseDate?: Date | null;
  purchasePrice?: number | null;
  purchaseLocation?: string | null;
  location?: string | null;
  notes?: string | null;
  expectedLifespan?: number | null;
  tags?: string[];
  photoUrl?: string | null;
}

export interface AddWarrantyInput {
  provider: string;
  type: "manufacturer" | "extended" | "home_warranty";
  startDate: Date;
  endDate: Date;
  coverageDetails?: string;
  claimPhone?: string;
  claimWebsite?: string;
  policyNumber?: string;
}

export interface AddServiceRecordInput {
  date: Date;
  type: "repair" | "maintenance" | "inspection" | "installation" | "replacement";
  description: string;
  provider?: string;
  cost?: number;
  notes?: string;
}

// ============================================
// Types - Maintenance
// ============================================

export interface CreateMaintenanceInput {
  householdId: string;
  title: string;
  description?: string;
  type: MaintenanceType;
  frequency: RecurrenceFrequency;
  interval?: number;
  nextDueDate: Date;
  reminderDays?: number;
  assigneeId?: string;
  assigneeName?: string;
  estimatedCost?: number;
  preferredProvider?: {
    name: string;
    phone?: string;
    email?: string;
    website?: string;
  };
  relatedApplianceId?: string;
  instructions?: string;
  priority?: TaskPriority;
  tags?: string[];
}

export interface UpdateMaintenanceInput {
  title?: string;
  description?: string | null;
  type?: MaintenanceType;
  status?: MaintenanceStatus;
  frequency?: RecurrenceFrequency;
  interval?: number;
  nextDueDate?: Date;
  reminderDays?: number;
  assigneeId?: string | null;
  assigneeName?: string | null;
  estimatedCost?: number | null;
  preferredProvider?: {
    name: string;
    phone?: string | null;
    email?: string | null;
    website?: string | null;
  } | null;
  relatedApplianceId?: string | null;
  instructions?: string | null;
  priority?: TaskPriority;
  tags?: string[];
}

export interface CompleteMaintenanceInput {
  notes?: string;
  cost?: number;
  serviceProvider?: string;
}

// ============================================
// Helper Functions
// ============================================

function getAppliancesCollection(householdId: string) {
  const db = getFirebaseFirestore();
  return collection(db, "households", householdId, "appliances");
}

function getApplianceRef(householdId: string, applianceId: string) {
  const db = getFirebaseFirestore();
  return doc(db, "households", householdId, "appliances", applianceId);
}

function getMaintenanceCollection(householdId: string) {
  const db = getFirebaseFirestore();
  return collection(db, "households", householdId, "maintenance");
}

function getMaintenanceRef(householdId: string, maintenanceId: string) {
  const db = getFirebaseFirestore();
  return doc(db, "households", householdId, "maintenance", maintenanceId);
}

function generateId(): string {
  return `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

function calculateNextDueDate(
  frequency: RecurrenceFrequency,
  interval: number,
  fromDate: Date
): Date {
  switch (frequency) {
    case "daily":
      return addDays(fromDate, interval);
    case "weekly":
      return addWeeks(fromDate, interval);
    case "biweekly":
      return addWeeks(fromDate, interval * 2);
    case "monthly":
      return addMonths(fromDate, interval);
    case "quarterly":
      return addMonths(fromDate, interval * 3);
    case "yearly":
      return addYears(fromDate, interval);
    default:
      return addMonths(fromDate, interval);
  }
}

function determineMaintenanceStatus(nextDueDate: Timestamp): MaintenanceStatus {
  const now = new Date();
  const dueDate = nextDueDate.toDate();

  if (isBefore(dueDate, now)) {
    return "overdue";
  }
  return "scheduled";
}

// ============================================
// Appliance CRUD
// ============================================

export async function createAppliance(
  input: CreateApplianceInput,
  createdBy: string
): Promise<string> {
  const appliancesRef = getAppliancesCollection(input.householdId);

  const applianceData = {
    householdId: input.householdId,
    name: input.name,
    category: input.category,
    status: input.status || "operational",
    brand: input.brand || null,
    model: input.model || null,
    serialNumber: input.serialNumber || null,
    purchaseDate: input.purchaseDate ? Timestamp.fromDate(input.purchaseDate) : null,
    purchasePrice: input.purchasePrice || null,
    purchaseLocation: input.purchaseLocation || null,
    location: input.location || null,
    warranties: [],
    serviceHistory: [],
    maintenanceIds: [],
    documentIds: [],
    notes: input.notes || null,
    photoUrl: null,
    createdBy,
    expectedLifespan: input.expectedLifespan || null,
    tags: input.tags || [],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const docRef = await addDoc(appliancesRef, applianceData);
  return docRef.id;
}

export async function getAppliance(
  householdId: string,
  applianceId: string
): Promise<Appliance | null> {
  const applianceRef = getApplianceRef(householdId, applianceId);
  const snapshot = await getDoc(applianceRef);

  if (!snapshot.exists()) {
    return null;
  }

  return {
    id: snapshot.id,
    ...snapshot.data(),
  } as Appliance;
}

export async function getAppliances(householdId: string): Promise<Appliance[]> {
  const appliancesRef = getAppliancesCollection(householdId);
  const q = query(appliancesRef, orderBy("name", "asc"));
  const snapshot = await getDocs(q);

  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  })) as Appliance[];
}

export async function getAppliancesByCategory(
  householdId: string,
  category: ApplianceCategory
): Promise<Appliance[]> {
  const appliancesRef = getAppliancesCollection(householdId);
  const q = query(
    appliancesRef,
    where("category", "==", category),
    orderBy("name", "asc")
  );
  const snapshot = await getDocs(q);

  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  })) as Appliance[];
}

export async function updateAppliance(
  householdId: string,
  applianceId: string,
  input: UpdateApplianceInput
): Promise<void> {
  const applianceRef = getApplianceRef(householdId, applianceId);

  const updateData: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (input.name !== undefined) updateData.name = input.name;
  if (input.category !== undefined) updateData.category = input.category;
  if (input.status !== undefined) updateData.status = input.status;
  if (input.brand !== undefined) updateData.brand = input.brand;
  if (input.model !== undefined) updateData.model = input.model;
  if (input.serialNumber !== undefined) updateData.serialNumber = input.serialNumber;
  if (input.purchaseDate !== undefined) {
    updateData.purchaseDate = input.purchaseDate
      ? Timestamp.fromDate(input.purchaseDate)
      : null;
  }
  if (input.purchasePrice !== undefined) updateData.purchasePrice = input.purchasePrice;
  if (input.purchaseLocation !== undefined) updateData.purchaseLocation = input.purchaseLocation;
  if (input.location !== undefined) updateData.location = input.location;
  if (input.notes !== undefined) updateData.notes = input.notes;
  if (input.expectedLifespan !== undefined) updateData.expectedLifespan = input.expectedLifespan;
  if (input.tags !== undefined) updateData.tags = input.tags;
  if (input.photoUrl !== undefined) updateData.photoUrl = input.photoUrl;

  await updateDoc(applianceRef, updateData);
}

export async function deleteAppliance(
  householdId: string,
  applianceId: string
): Promise<void> {
  const applianceRef = getApplianceRef(householdId, applianceId);
  await deleteDoc(applianceRef);
}

// ============================================
// Appliance Warranty Operations
// ============================================

export async function addWarranty(
  householdId: string,
  applianceId: string,
  input: AddWarrantyInput
): Promise<void> {
  const appliance = await getAppliance(householdId, applianceId);
  if (!appliance) throw new Error("Appliance not found");

  const newWarranty: ApplianceWarranty = {
    provider: input.provider,
    type: input.type,
    startDate: Timestamp.fromDate(input.startDate),
    endDate: Timestamp.fromDate(input.endDate),
    coverageDetails: input.coverageDetails || null,
    claimPhone: input.claimPhone || null,
    claimWebsite: input.claimWebsite || null,
    policyNumber: input.policyNumber || null,
    documentIds: [],
  };

  const applianceRef = getApplianceRef(householdId, applianceId);
  await updateDoc(applianceRef, {
    warranties: [...appliance.warranties, newWarranty],
    updatedAt: serverTimestamp(),
  });
}

export async function removeWarranty(
  householdId: string,
  applianceId: string,
  warrantyIndex: number
): Promise<void> {
  const appliance = await getAppliance(householdId, applianceId);
  if (!appliance) throw new Error("Appliance not found");

  const updatedWarranties = appliance.warranties.filter((_, i) => i !== warrantyIndex);

  const applianceRef = getApplianceRef(householdId, applianceId);
  await updateDoc(applianceRef, {
    warranties: updatedWarranties,
    updatedAt: serverTimestamp(),
  });
}

export async function getExpiringWarranties(
  householdId: string,
  daysAhead: number = 30
): Promise<{ appliance: Appliance; warranty: ApplianceWarranty }[]> {
  const appliances = await getAppliances(householdId);
  const now = new Date();
  const futureDate = addDays(now, daysAhead);
  const expiring: { appliance: Appliance; warranty: ApplianceWarranty }[] = [];

  for (const appliance of appliances) {
    for (const warranty of appliance.warranties) {
      const endDate = warranty.endDate.toDate();
      if (isAfter(endDate, now) && isBefore(endDate, futureDate)) {
        expiring.push({ appliance, warranty });
      }
    }
  }

  return expiring.sort((a, b) =>
    a.warranty.endDate.toDate().getTime() - b.warranty.endDate.toDate().getTime()
  );
}

// ============================================
// Appliance Service History Operations
// ============================================

export async function addServiceRecord(
  householdId: string,
  applianceId: string,
  input: AddServiceRecordInput,
  performedBy: string,
  performedByName: string
): Promise<void> {
  const appliance = await getAppliance(householdId, applianceId);
  if (!appliance) throw new Error("Appliance not found");

  const newRecord: ApplianceServiceRecord = {
    id: generateId(),
    date: Timestamp.fromDate(input.date),
    type: input.type,
    description: input.description,
    provider: input.provider || null,
    cost: input.cost || null,
    notes: input.notes || null,
    documentIds: [],
    performedBy,
    performedByName,
  };

  const applianceRef = getApplianceRef(householdId, applianceId);
  await updateDoc(applianceRef, {
    serviceHistory: [...appliance.serviceHistory, newRecord],
    updatedAt: serverTimestamp(),
  });
}

export async function removeServiceRecord(
  householdId: string,
  applianceId: string,
  recordId: string
): Promise<void> {
  const appliance = await getAppliance(householdId, applianceId);
  if (!appliance) throw new Error("Appliance not found");

  const updatedHistory = appliance.serviceHistory.filter((r) => r.id !== recordId);

  const applianceRef = getApplianceRef(householdId, applianceId);
  await updateDoc(applianceRef, {
    serviceHistory: updatedHistory,
    updatedAt: serverTimestamp(),
  });
}

// ============================================
// Maintenance CRUD
// ============================================

export async function createMaintenance(
  input: CreateMaintenanceInput,
  createdBy: string
): Promise<string> {
  const maintenanceRef = getMaintenanceCollection(input.householdId);

  const maintenanceData = {
    householdId: input.householdId,
    title: input.title,
    description: input.description || null,
    type: input.type,
    status: "scheduled" as MaintenanceStatus,
    frequency: input.frequency,
    interval: input.interval || 1,
    lastCompletedAt: null,
    nextDueDate: Timestamp.fromDate(input.nextDueDate),
    reminderDays: input.reminderDays || 7,
    assigneeId: input.assigneeId || null,
    assigneeName: input.assigneeName || null,
    createdBy,
    estimatedCost: input.estimatedCost || null,
    totalSpent: 0,
    preferredProvider: input.preferredProvider
      ? {
          name: input.preferredProvider.name,
          phone: input.preferredProvider.phone || null,
          email: input.preferredProvider.email || null,
          website: input.preferredProvider.website || null,
        }
      : null,
    relatedApplianceId: input.relatedApplianceId || null,
    relatedDocumentIds: [],
    history: [],
    instructions: input.instructions || null,
    priority: input.priority || "medium",
    tags: input.tags || [],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const docRef = await addDoc(maintenanceRef, maintenanceData);
  return docRef.id;
}

export async function getMaintenance(
  householdId: string,
  maintenanceId: string
): Promise<Maintenance | null> {
  const maintenanceRef = getMaintenanceRef(householdId, maintenanceId);
  const snapshot = await getDoc(maintenanceRef);

  if (!snapshot.exists()) {
    return null;
  }

  return {
    id: snapshot.id,
    ...snapshot.data(),
  } as Maintenance;
}

export async function getAllMaintenance(householdId: string): Promise<Maintenance[]> {
  const maintenanceRef = getMaintenanceCollection(householdId);
  const q = query(maintenanceRef, orderBy("nextDueDate", "asc"));
  const snapshot = await getDocs(q);

  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  })) as Maintenance[];
}

export async function getUpcomingMaintenance(
  householdId: string,
  daysAhead: number = 30
): Promise<Maintenance[]> {
  const now = new Date();
  const futureDate = addDays(now, daysAhead);

  const maintenanceRef = getMaintenanceCollection(householdId);
  const q = query(
    maintenanceRef,
    where("status", "in", ["scheduled", "overdue"]),
    where("nextDueDate", "<=", Timestamp.fromDate(futureDate)),
    orderBy("nextDueDate", "asc")
  );

  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  })) as Maintenance[];
}

export async function getOverdueMaintenance(householdId: string): Promise<Maintenance[]> {
  const now = new Date();

  const maintenanceRef = getMaintenanceCollection(householdId);
  const q = query(
    maintenanceRef,
    where("status", "==", "scheduled"),
    where("nextDueDate", "<", Timestamp.fromDate(now)),
    orderBy("nextDueDate", "asc")
  );

  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  })) as Maintenance[];
}

export async function updateMaintenance(
  householdId: string,
  maintenanceId: string,
  input: UpdateMaintenanceInput
): Promise<void> {
  const maintenanceRef = getMaintenanceRef(householdId, maintenanceId);

  const updateData: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (input.title !== undefined) updateData.title = input.title;
  if (input.description !== undefined) updateData.description = input.description;
  if (input.type !== undefined) updateData.type = input.type;
  if (input.status !== undefined) updateData.status = input.status;
  if (input.frequency !== undefined) updateData.frequency = input.frequency;
  if (input.interval !== undefined) updateData.interval = input.interval;
  if (input.nextDueDate !== undefined) {
    updateData.nextDueDate = Timestamp.fromDate(input.nextDueDate);
  }
  if (input.reminderDays !== undefined) updateData.reminderDays = input.reminderDays;
  if (input.assigneeId !== undefined) updateData.assigneeId = input.assigneeId;
  if (input.assigneeName !== undefined) updateData.assigneeName = input.assigneeName;
  if (input.estimatedCost !== undefined) updateData.estimatedCost = input.estimatedCost;
  if (input.preferredProvider !== undefined) updateData.preferredProvider = input.preferredProvider;
  if (input.relatedApplianceId !== undefined) updateData.relatedApplianceId = input.relatedApplianceId;
  if (input.instructions !== undefined) updateData.instructions = input.instructions;
  if (input.priority !== undefined) updateData.priority = input.priority;
  if (input.tags !== undefined) updateData.tags = input.tags;

  await updateDoc(maintenanceRef, updateData);
}

export async function completeMaintenance(
  householdId: string,
  maintenanceId: string,
  completedBy: string,
  completedByName: string,
  input: CompleteMaintenanceInput = {}
): Promise<void> {
  const maintenance = await getMaintenance(householdId, maintenanceId);
  if (!maintenance) throw new Error("Maintenance item not found");

  const now = new Date();
  const historyEntry: MaintenanceHistory = {
    id: generateId(),
    completedAt: Timestamp.fromDate(now),
    completedBy,
    completedByName,
    notes: input.notes || null,
    cost: input.cost || null,
    serviceProvider: input.serviceProvider || null,
  };

  // Calculate next due date
  const nextDueDate = calculateNextDueDate(
    maintenance.frequency,
    maintenance.interval,
    now
  );

  const maintenanceRef = getMaintenanceRef(householdId, maintenanceId);
  await updateDoc(maintenanceRef, {
    status: "scheduled",
    lastCompletedAt: Timestamp.fromDate(now),
    nextDueDate: Timestamp.fromDate(nextDueDate),
    totalSpent: maintenance.totalSpent + (input.cost || 0),
    history: [...maintenance.history, historyEntry],
    updatedAt: serverTimestamp(),
  });
}

export async function skipMaintenance(
  householdId: string,
  maintenanceId: string
): Promise<void> {
  const maintenance = await getMaintenance(householdId, maintenanceId);
  if (!maintenance) throw new Error("Maintenance item not found");

  const now = new Date();
  const nextDueDate = calculateNextDueDate(
    maintenance.frequency,
    maintenance.interval,
    now
  );

  const maintenanceRef = getMaintenanceRef(householdId, maintenanceId);
  await updateDoc(maintenanceRef, {
    status: "scheduled",
    nextDueDate: Timestamp.fromDate(nextDueDate),
    updatedAt: serverTimestamp(),
  });
}

export async function deleteMaintenance(
  householdId: string,
  maintenanceId: string
): Promise<void> {
  const maintenanceRef = getMaintenanceRef(householdId, maintenanceId);
  await deleteDoc(maintenanceRef);
}

// ============================================
// Subscriptions
// ============================================

export function subscribeToAppliances(
  householdId: string,
  callback: (appliances: Appliance[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const appliancesRef = getAppliancesCollection(householdId);
  const q = query(appliancesRef, orderBy("name", "asc"));

  return onSnapshot(
    q,
    (snapshot) => {
      const appliances = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Appliance[];
      callback(appliances);
    },
    onError
  );
}

export function subscribeToMaintenance(
  householdId: string,
  callback: (items: Maintenance[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const maintenanceRef = getMaintenanceCollection(householdId);
  const q = query(maintenanceRef, orderBy("nextDueDate", "asc"));

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Maintenance[];

      // Update status based on due dates
      const updatedItems = items.map((item) => ({
        ...item,
        status:
          item.status === "completed" || item.status === "skipped"
            ? item.status
            : determineMaintenanceStatus(item.nextDueDate),
      }));

      callback(updatedItems);
    },
    onError
  );
}

// ============================================
// Statistics
// ============================================

export function calculateMaintenanceStats(maintenanceItems: Maintenance[]) {
  const now = new Date();

  const scheduled = maintenanceItems.filter((m) => m.status === "scheduled");
  const overdue = maintenanceItems.filter(
    (m) => m.status === "scheduled" && isBefore(m.nextDueDate.toDate(), now)
  );
  const totalSpent = maintenanceItems.reduce((sum, m) => sum + m.totalSpent, 0);
  const completedThisYear = maintenanceItems.reduce((count, m) => {
    const thisYear = now.getFullYear();
    const completedInYear = m.history.filter(
      (h) => h.completedAt.toDate().getFullYear() === thisYear
    );
    return count + completedInYear.length;
  }, 0);

  return {
    total: maintenanceItems.length,
    scheduled: scheduled.length,
    overdue: overdue.length,
    totalSpent,
    completedThisYear,
  };
}

export function calculateApplianceStats(appliances: Appliance[]) {
  const now = new Date();

  const operational = appliances.filter((a) => a.status === "operational");
  const needsRepair = appliances.filter((a) => a.status === "needs_repair");

  let activeWarranties = 0;
  let expiringWarranties = 0;
  const thirtyDaysFromNow = addDays(now, 30);

  for (const appliance of appliances) {
    for (const warranty of appliance.warranties) {
      const endDate = warranty.endDate.toDate();
      if (isAfter(endDate, now)) {
        activeWarranties++;
        if (isBefore(endDate, thirtyDaysFromNow)) {
          expiringWarranties++;
        }
      }
    }
  }

  const totalValue = appliances.reduce(
    (sum, a) => sum + (a.purchasePrice || 0),
    0
  );

  return {
    total: appliances.length,
    operational: operational.length,
    needsRepair: needsRepair.length,
    activeWarranties,
    expiringWarranties,
    totalValue,
  };
}
