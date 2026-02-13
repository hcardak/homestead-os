/**
 * @fileoverview Route Protection Component
 *
 * Higher-order component that protects routes from unauthenticated access.
 * Redirects to login page if user is not authenticated.
 *
 * @module components/auth/AuthGuard
 *
 * Props:
 * - children: ReactNode - Protected content to render
 * - fallback?: ReactNode - Optional custom loading component
 *
 * Behavior:
 * - Shows loading spinner while checking auth state
 * - Redirects to /login if not authenticated
 * - Renders children if authenticated
 *
 * @example
 * // Wrap protected routes in layout
 * <AuthGuard>
 *   <ProtectedContent />
 * </AuthGuard>
 *
 * @example
 * // With custom fallback
 * <AuthGuard fallback={<CustomLoader />}>
 *   <Dashboard />
 * </AuthGuard>
 */

"use client";

import { ReactNode, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuthContext, UserRole } from "@/components/providers/AuthProvider";
import { Spinner } from "@/components/ui";

interface AuthGuardProps {
  children: ReactNode;
  fallback?: ReactNode;
}

// Loading spinner component
function LoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="text-center">
        <Spinner size="lg" className="mx-auto text-primary-600" />
        <p className="mt-4 text-sm text-gray-500">Loading...</p>
      </div>
    </div>
  );
}

// Requires authentication
export function AuthGuard({ children, fallback }: AuthGuardProps) {
  const { user, loading, initialized } = useAuthContext();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (initialized && !loading && !user) {
      router.push(`/login?redirect=${encodeURIComponent(pathname)}`);
    }
  }, [user, loading, initialized, router, pathname]);

  if (!initialized || loading) {
    return fallback || <LoadingScreen />;
  }

  if (!user) {
    return fallback || <LoadingScreen />;
  }

  return <>{children}</>;
}

// Requires specific role(s)
interface RoleGuardProps extends AuthGuardProps {
  roles: UserRole | UserRole[];
  unauthorized?: ReactNode;
}

export function RoleGuard({
  children,
  roles,
  fallback,
  unauthorized,
}: RoleGuardProps) {
  const { user, loading, initialized, hasRole } = useAuthContext();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (initialized && !loading && !user) {
      router.push(`/login?redirect=${encodeURIComponent(pathname)}`);
    }
  }, [user, loading, initialized, router, pathname]);

  if (!initialized || loading) {
    return fallback || <LoadingScreen />;
  }

  if (!user) {
    return fallback || <LoadingScreen />;
  }

  if (!hasRole(roles)) {
    return (
      unauthorized || (
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900">Access Denied</h1>
            <p className="mt-2 text-gray-600">
              You don&apos;t have permission to access this page.
            </p>
            <button
              onClick={() => router.back()}
              className="mt-4 text-primary-600 hover:text-primary-500"
            >
              Go back
            </button>
          </div>
        </div>
      )
    );
  }

  return <>{children}</>;
}

// Admin-only guard (convenience wrapper)
export function AdminGuard({ children, fallback, unauthorized }: AuthGuardProps & { unauthorized?: ReactNode }) {
  return (
    <RoleGuard roles="admin" fallback={fallback} unauthorized={unauthorized}>
      {children}
    </RoleGuard>
  );
}

// Guest-only (redirect if authenticated)
interface GuestGuardProps {
  children: ReactNode;
  redirectTo?: string;
}

export function GuestGuard({ children, redirectTo = "/dashboard" }: GuestGuardProps) {
  const { user, loading, initialized } = useAuthContext();
  const router = useRouter();

  useEffect(() => {
    if (initialized && !loading && user) {
      router.push(redirectTo);
    }
  }, [user, loading, initialized, router, redirectTo]);

  if (!initialized || loading) {
    return <LoadingScreen />;
  }

  if (user) {
    return <LoadingScreen />;
  }

  return <>{children}</>;
}
