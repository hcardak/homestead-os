"use client";

import { ForgotPasswordForm } from "@/components/auth";
import { GuestGuard } from "@/components/auth";

export default function ForgotPasswordPage() {
  return (
    <GuestGuard>
      <ForgotPasswordForm />
    </GuestGuard>
  );
}
