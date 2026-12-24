"use client";

import React, { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { Role } from "@/types";
import { LoadingState } from "@/components/ui/LoadingState";

export function RoleGuard({
  allowedRoles,
  requireOnboarding = true,
  children,
}: {
  allowedRoles?: Role[];
  requireOnboarding?: boolean;
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (loading) return;

    if (!user) {
      router.replace(`/login?callbackUrl=${encodeURIComponent(pathname)}`);
      return;
    }

    if (
      requireOnboarding &&
      !user.onboardingCompleted &&
      user.role !== "admin" &&
      !pathname.startsWith("/onboarding")
    ) {
      router.replace(`/onboarding/${user.role}`);
      return;
    }

    if (allowedRoles && !allowedRoles.includes(user.role)) {
      router.replace(`/dashboard/${user.role}`);
    }
  }, [user, loading, allowedRoles, requireOnboarding, router, pathname]);

  if (loading || !user) {
    return <LoadingState label="Checking your session..." />;
  }

  if (
    requireOnboarding &&
    !user.onboardingCompleted &&
    user.role !== "admin" &&
    !pathname.startsWith("/onboarding")
  ) {
    return <LoadingState label="Redirecting to onboarding..." />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <LoadingState label="Redirecting to your dashboard..." />;
  }

  return <>{children}</>;
}
