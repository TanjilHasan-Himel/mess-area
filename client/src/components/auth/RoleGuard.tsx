"use client";

import React, { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { Role } from "@/types";
import { DashboardSkeleton } from "@/components/ui/LoadingState";
import { TopProgressBar } from "@/components/ui/TopProgressBar";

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
      router.replace("/onboarding");
      return;
    }

    if (allowedRoles && !allowedRoles.includes(user.role)) {
      router.replace(`/dashboard/${user.role}`);
    }
  }, [user, loading, allowedRoles, requireOnboarding, router, pathname]);

  if (loading || !user) {
    return (
      <div className="min-h-[60vh]">
        <TopProgressBar active />
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <DashboardSkeleton />
        </div>
      </div>
    );
  }

  if (
    requireOnboarding &&
    !user.onboardingCompleted &&
    user.role !== "admin" &&
    !pathname.startsWith("/onboarding")
  ) {
    return (
      <div className="min-h-[60vh]">
        <TopProgressBar active />
      </div>
    );
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="min-h-[60vh]">
        <TopProgressBar active />
      </div>
    );
  }

  return <>{children}</>;
}
