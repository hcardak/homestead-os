"use client";

import { SignupForm } from "@/components/auth";
import { GuestGuard } from "@/components/auth";

export default function SignupPage() {
  return (
    <GuestGuard>
      <SignupForm />
    </GuestGuard>
  );
}
