import { httpsCallable, HttpsCallableResult } from "firebase/functions";
import { getFirebaseFunctions } from "@/lib/firebase";

// Generic callable function wrapper with error handling
async function callFunction<TData, TResult>(
  functionName: string,
  data?: TData
): Promise<TResult> {
  const functions = getFirebaseFunctions();
  const callable = httpsCallable<TData, TResult>(functions, functionName);

  try {
    const result: HttpsCallableResult<TResult> = await callable(data as TData);
    return result.data;
  } catch (error) {
    const firebaseError = error as { code?: string; message?: string };
    throw new Error(
      firebaseError.message || `Function ${functionName} failed`
    );
  }
}

// ============================================
// Cloud Functions Placeholders
// ============================================
// These are example function calls. Create corresponding
// Cloud Functions in your /functions directory.

// User Management Functions
export interface CreateUserData {
  email: string;
  displayName: string;
  role?: string;
}

export interface UserResult {
  uid: string;
  email: string;
  displayName: string;
}

export async function createUser(data: CreateUserData): Promise<UserResult> {
  return callFunction<CreateUserData, UserResult>("createUser", data);
}

export async function deleteUserAccount(uid: string): Promise<void> {
  return callFunction<{ uid: string }, void>("deleteUserAccount", { uid });
}

// Email Functions
export interface SendEmailData {
  to: string;
  subject: string;
  template: string;
  data?: Record<string, unknown>;
}

export async function sendEmail(data: SendEmailData): Promise<{ success: boolean }> {
  return callFunction<SendEmailData, { success: boolean }>("sendEmail", data);
}

// Data Processing Functions
export interface ProcessDataRequest {
  type: string;
  payload: unknown;
}

export interface ProcessDataResult {
  success: boolean;
  processedAt: string;
  result?: unknown;
}

export async function processData(
  data: ProcessDataRequest
): Promise<ProcessDataResult> {
  return callFunction<ProcessDataRequest, ProcessDataResult>("processData", data);
}

// Analytics Functions
export interface AnalyticsQuery {
  startDate: string;
  endDate: string;
  metrics: string[];
}

export interface AnalyticsResult {
  data: Record<string, number>[];
  summary: Record<string, number>;
}

export async function getAnalytics(
  query: AnalyticsQuery
): Promise<AnalyticsResult> {
  return callFunction<AnalyticsQuery, AnalyticsResult>("getAnalytics", query);
}

// Webhook/Integration Functions
export async function syncExternalData(
  source: string
): Promise<{ synced: number; errors: number }> {
  return callFunction<{ source: string }, { synced: number; errors: number }>(
    "syncExternalData",
    { source }
  );
}

// Admin Functions (requires admin claims)
export async function setUserRole(
  uid: string,
  role: string
): Promise<{ success: boolean }> {
  return callFunction<{ uid: string; role: string }, { success: boolean }>(
    "setUserRole",
    { uid, role }
  );
}

// Export the generic caller for custom functions
export { callFunction };
