"use client";

import { User } from "firebase/auth";

const AUTH_COOKIE = "__session";

// Set auth cookie when user signs in
export async function setAuthCookie(user: User): Promise<void> {
  const token = await user.getIdToken();

  // Set cookie with token (expires in 1 hour, will be refreshed)
  document.cookie = `${AUTH_COOKIE}=${token}; path=/; max-age=3600; SameSite=Lax; Secure`;
}

// Remove auth cookie when user signs out
export function removeAuthCookie(): void {
  document.cookie = `${AUTH_COOKIE}=; path=/; max-age=0`;
}

// Get auth cookie value
export function getAuthCookie(): string | null {
  if (typeof document === "undefined") return null;

  const cookies = document.cookie.split(";");
  for (const cookie of cookies) {
    const [name, value] = cookie.trim().split("=");
    if (name === AUTH_COOKIE) {
      return value;
    }
  }
  return null;
}
