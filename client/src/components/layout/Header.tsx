"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { NotificationBell } from "./NotificationBell";

export function Header() {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const dashboardHref = user ? `/dashboard/${user.role}` : "/login";

  const handleLogout = async () => {
    await logout();
    setOpen(false);
    router.push("/login");
  };

  const navLinkClass = (href: string) =>
    `text-sm font-medium transition-colors ${
      pathname === href
        ? "text-[#141413] underline decoration-[#0f766e] decoration-2 underline-offset-8"
        : "text-slate-600 hover:text-[#141413]"
    }`;

  return (
    <header className="no-print sticky top-0 z-40 h-16 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-full max-w-6xl items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2.5">
          <img
            src="/images/messarea-logo.jpg"
            alt="messArea logo"
            className="h-8 w-8 rounded-md border border-slate-200 object-cover"
          />
          <span className="text-lg font-bold tracking-tight text-[#141413]">
            messArea
          </span>
        </Link>

        <nav className="hidden items-center gap-7 md:flex">
          <Link href="/seats" className={navLinkClass("/seats")}>
            Browse Seats
          </Link>
          {!user ? (
            <Link
              href="/register?role=manager"
              className="text-sm font-medium text-slate-600 hover:text-[#141413]"
            >
              For Managers
            </Link>
          ) : (
            <Link href={dashboardHref} className={navLinkClass(dashboardHref)}>
              Dashboard
            </Link>
          )}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              <NotificationBell />
              <div className="flex items-center gap-3 border-l border-slate-200 pl-3">
                <div className="text-right">
                  <p className="text-xs font-semibold text-[#141413]">
                    {user.fullName}
                  </p>
                  <p className="text-[11px] capitalize text-slate-500">
                    {user.role}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Log out
                </button>
              </div>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="px-3 py-1.5 text-sm font-medium text-[#0f766e] hover:text-[#115e59]"
              >
                Log in
              </Link>
              <Link
                href="/register"
                className="rounded-md bg-[#0f766e] px-4 py-2 text-sm font-semibold text-white hover:bg-[#115e59]"
              >
                Get Started
              </Link>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 md:hidden">
          {user ? <NotificationBell /> : null}
          <button
            type="button"
            aria-label="Toggle menu"
            onClick={() => setOpen((prev) => !prev)}
            className="rounded-md border border-slate-200 p-2 text-slate-700"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open ? (
        <div className="border-b border-slate-200 bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            <Link
              href="/seats"
              onClick={() => setOpen(false)}
              className="text-sm font-medium text-slate-800"
            >
              Browse Seats
            </Link>
            {user ? (
              <>
                <Link
                  href={dashboardHref}
                  onClick={() => setOpen(false)}
                  className="text-sm font-medium text-slate-800"
                >
                  Dashboard ({user.role})
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-left text-sm font-medium text-slate-800"
                >
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/register?role=manager"
                  onClick={() => setOpen(false)}
                  className="text-sm font-medium text-slate-800"
                >
                  For Managers
                </Link>
                <div className="flex gap-2 pt-2">
                  <Link
                    href="/login"
                    onClick={() => setOpen(false)}
                    className="flex-1 rounded-md border border-slate-300 py-2 text-center text-sm font-medium"
                  >
                    Log in
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setOpen(false)}
                    className="flex-1 rounded-md bg-[#0f766e] py-2 text-center text-sm font-medium text-white"
                  >
                    Get Started
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}
