"use client";

import { useEffect } from "react";

export function ServiceWorkerRegistration() {
  useEffect(() => {
    // Disable service worker in development to prevent caching issues
    if (process.env.NODE_ENV === "development") {
      // Unregister any existing service workers in development
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.getRegistrations().then((registrations) => {
          registrations.forEach((registration) => {
            registration.unregister();
            console.log("[PWA] Service worker unregistered in development");
          });
        });
      }
      return;
    }

    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      // Register service worker only in production
      registerServiceWorker();
    }
  }, []);

  return null;
}

async function registerServiceWorker() {
  try {
    const registration = await navigator.serviceWorker.register("/sw.js", {
      scope: "/",
      updateViaCache: "none",
    });

    console.log("[PWA] Service worker registered:", registration.scope);

    // Check for updates on page load
    registration.update();

    // Listen for updates
    registration.addEventListener("updatefound", () => {
      const newWorker = registration.installing;

      if (newWorker) {
        newWorker.addEventListener("statechange", () => {
          if (
            newWorker.state === "installed" &&
            navigator.serviceWorker.controller
          ) {
            // New update available
            console.log("[PWA] New version available");
            dispatchUpdateEvent();
          }
        });
      }
    });

    // Handle controller change (new SW activated)
    // Only reload if there was already a controller (not first load)
    let refreshing = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (refreshing) return;
      if (navigator.serviceWorker.controller) {
        console.log("[PWA] Controller changed, reloading...");
        refreshing = true;
        window.location.reload();
      }
    });
  } catch (error) {
    console.error("[PWA] Service worker registration failed:", error);
  }
}

function dispatchUpdateEvent() {
  window.dispatchEvent(new CustomEvent("sw-update-available"));
}

// Utility functions for communicating with service worker
export const serviceWorkerUtils = {
  /**
   * Skip waiting and activate new service worker
   */
  skipWaiting: async () => {
    const registration = await navigator.serviceWorker.ready;
    registration.waiting?.postMessage({ type: "SKIP_WAITING" });
  },

  /**
   * Get current service worker version
   */
  getVersion: async (): Promise<string | null> => {
    const registration = await navigator.serviceWorker.ready;

    return new Promise((resolve) => {
      const messageChannel = new MessageChannel();
      messageChannel.port1.onmessage = (event) => {
        resolve(event.data.version);
      };

      registration.active?.postMessage(
        { type: "GET_VERSION" },
        [messageChannel.port2]
      );

      // Timeout after 1 second
      setTimeout(() => resolve(null), 1000);
    });
  },

  /**
   * Clear all caches
   */
  clearCache: async () => {
    const registration = await navigator.serviceWorker.ready;
    registration.active?.postMessage({ type: "CLEAR_CACHE" });
  },

  /**
   * Prefetch URLs for offline access
   */
  cacheUrls: async (urls: string[]) => {
    const registration = await navigator.serviceWorker.ready;
    registration.active?.postMessage({ type: "CACHE_URLS", urls });
  },

  /**
   * Check if service worker is supported
   */
  isSupported: () => {
    return typeof window !== "undefined" && "serviceWorker" in navigator;
  },

  /**
   * Check if app is running as PWA
   */
  isStandalone: () => {
    if (typeof window === "undefined") return false;

    return (
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true ||
      document.referrer.includes("android-app://")
    );
  },
};
