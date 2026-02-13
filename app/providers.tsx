"use client";

import { ReactNode } from "react";
import { AuthProvider } from "@/components/providers/AuthProvider";
import { InstallPrompt, UpdateBanner, OfflineIndicator } from "@/components/pwa";

interface ProvidersProps {
  children: ReactNode;
}

export function Providers({ children }: ProvidersProps) {
  return (
    <AuthProvider>
      {children}
      <InstallPrompt />
      <UpdateBanner />
      <OfflineIndicator />
    </AuthProvider>
  );
}
