"use client";

import Link from "next/link";
import { Bell } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export function NotificationBell() {
  const { user, unreadCount } = useAuth();

  if (!user) return null;

  return (
    <Link
      href="/dashboard/notifications"
      aria-label={
        unreadCount > 0
          ? `${unreadCount} unread notifications`
          : "Notifications"
      }
      className="relative inline-flex items-center justify-center rounded-lg border border-neutral-200 bg-white p-2 text-neutral-700 transition-colors hover:bg-neutral-50"
    >
      <Bell className="h-4 w-4" />
      {unreadCount > 0 ? (
        <span className="absolute -right-1.5 -top-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-teal-700 px-1 text-[10px] font-semibold text-white tabular-nums">
          {unreadCount > 9 ? "9+" : unreadCount}
        </span>
      ) : null}
    </Link>
  );
}
