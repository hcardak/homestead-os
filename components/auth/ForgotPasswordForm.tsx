"use client";

import { useState, FormEvent } from "react";
import Link from "next/link";
import { Button, Input, Alert, Spinner } from "@/components/ui";
import { useAuthContext } from "@/components/providers/AuthProvider";

export function ForgotPasswordForm() {
  const { resetPassword, error, loading, clearError } = useAuthContext();

  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [success, setSuccess] = useState(false);

  const validateEmail = (): boolean => {
    if (!email) {
      setEmailError("Email is required");
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setEmailError("Please enter a valid email");
      return false;
    }
    setEmailError("");
    return true;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    clearError();

    if (!validateEmail()) return;

    try {
      await resetPassword(email);
      setSuccess(true);
    } catch {
      // Error is handled by AuthContext
    }
  };

  if (success) {
    return (
      <div className="w-full max-w-md space-y-6 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
          <svg
            className="h-8 w-8 text-green-600"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
            />
          </svg>
        </div>
        <h2 className="text-2xl font-bold text-gray-900">Check your email</h2>
        <p className="text-gray-600">
          We&apos;ve sent password reset instructions to <strong>{email}</strong>.
        </p>
        <div className="space-y-3">
          <Button
            variant="outline"
            onClick={() => setSuccess(false)}
            className="w-full"
          >
            Send again
          </Button>
          <Link href="/login">
            <Button variant="secondary" className="w-full">
              Back to login
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md space-y-8">
      <div className="text-center">
        <h1 className="text-3xl font-bold tracking-tight text-gray-900">
          Forgot password?
        </h1>
        <p className="mt-2 text-sm text-gray-600">
          No worries, we&apos;ll send you reset instructions.
        </p>
      </div>

      {error && (
        <Alert variant="error" onClose={clearError}>
          {error.message}
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <Input
          label="Email address"
          type="email"
          name="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={emailError}
          disabled={loading}
        />

        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? (
            <>
              <Spinner size="sm" className="mr-2" />
              Sending...
            </>
          ) : (
            "Reset password"
          )}
        </Button>
      </form>

      <p className="text-center text-sm text-gray-600">
        <Link
          href="/login"
          className="font-medium text-primary-600 hover:text-primary-500"
        >
          Back to login
        </Link>
      </p>
    </div>
  );
}
