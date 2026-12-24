"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Bell, Building2, LayoutDashboard, ShieldCheck, Users } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { getRoleTheme } from "@/lib/roleTheme";

export function DashboardSidebar() {
  const { user, studentProfile, unreadCount } = useAuth();
  const pathname = usePathname();
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    setAvatarFailed(false);
  }, [user?.avatarUrl]);

  if (!user) return null;

  const theme = getRoleTheme(user, studentProfile);

  const links = [
    ...(user.role === "student"
      ? [{ href: "/dashboard/student", label: "Student Home", icon: LayoutDashboard }]
      : []),
    ...(user.role === "manager"
      ? [{ href: "/dashboard/manager", label: "Hostel & Seats", icon: Building2 }]
      : []),
    ...(user.role === "admin"
      ? [{ href: "/dashboard/admin", label: "Admin Control", icon: ShieldCheck }]
      : []),
    { href: "/dashboard/notifications", label: "Notifications", icon: Bell },
    { href: "/seats", label: "Browse All Seats", icon: Users },
  ];

  return (
    <aside className="no-print w-full shrink-0 md:w-60">
      <div className="rounded-xl border border-slate-200 bg-white p-3">
        <div className="flex items-center gap-3 border-b border-slate-100 px-2 pb-3">
          {user.avatarUrl && !avatarFailed ? (
            <img
              src={user.avatarUrl}
              alt={user.fullName}
              onError={() => setAvatarFailed(true)}
              className="h-10 w-10 shrink-0 rounded-full border border-slate-200 object-cover"
            />
          ) : (
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white ${theme.gradientBg}`}
            >
              {user.fullName.charAt(0).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-[#141413]">
              {user.fullName}
            </p>
            <span
              className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${theme.badgeClass}`}
            >
              {user.role}
            </span>
          </div>
        </div>

        <nav className="mt-2 flex flex-row gap-1 overflow-x-auto md:flex-col">
          {links.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? `${theme.gradientBg} text-white`
                    : "text-slate-700 hover:bg-slate-100"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="flex-1">{item.label}</span>
                {item.href === "/dashboard/notifications" && unreadCount > 0 ? (
                  <span
                    className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold tabular-nums ${
                      active
                        ? "bg-white text-[#141413]"
                        : "bg-teal-700 text-white"
                    }`}
                  >
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}
