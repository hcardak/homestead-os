"use client";

import { Suspense } from "react";
import { LoginForm } from "@/components/auth";
import { GuestGuard } from "@/components/auth";

function LoginContent() {
  return (
    <GuestGuard>
      <LoginForm />
    </GuestGuard>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="text-center">Loading...</div>}>
      <LoginContent />
    </Suspense>
  );
}
