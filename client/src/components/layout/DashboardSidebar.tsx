"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Building2, LayoutDashboard, ShieldCheck, Users } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export function DashboardSidebar() {
  const { user } = useAuth();
  const pathname = usePathname();

  if (!user) return null;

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
      <div className="rounded-xl border border-neutral-200 bg-white p-3">
        <div className="border-b border-neutral-100 px-3 pb-3">
          <p className="text-sm font-semibold text-neutral-900">{user.fullName}</p>
          <p className="text-xs capitalize text-neutral-500">{user.role} workspace</p>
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
                    ? "bg-neutral-900 text-white"
                    : "text-neutral-700 hover:bg-neutral-100"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}
