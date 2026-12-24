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
        ? "text-neutral-950 underline decoration-teal-700 decoration-2 underline-offset-4"
        : "text-neutral-600 hover:text-neutral-950"
    }`;

  return (
    <header className="no-print sticky top-0 z-40 border-b border-neutral-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href="/" className="flex items-center gap-2.5">
          <img
            src="/images/messarea-logo.jpg"
            alt="messArea logo"
            className="h-9 w-9 rounded-lg border border-neutral-200 object-cover"
          />
          <div>
            <span className="text-lg font-bold tracking-tight text-neutral-950">
              messArea
            </span>
            <span className="hidden text-xs text-neutral-500 sm:block">
              Verified Student Mess & Hostels
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          <Link href="/" className={navLinkClass("/")}>
            Home
          </Link>
          <Link href="/seats" className={navLinkClass("/seats")}>
            Browse Seats
          </Link>
          {user ? (
            <>
              <Link href={dashboardHref} className={navLinkClass(dashboardHref)}>
                Dashboard
              </Link>
              <NotificationBell />
              <div className="flex items-center gap-3 border-l border-neutral-200 pl-4">
                <div className="text-right">
                  <p className="text-xs font-semibold text-neutral-900">
                    {user.fullName}
                  </p>
                  <p className="text-[11px] capitalize text-neutral-500">
                    {user.role}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-medium text-neutral-800 hover:bg-neutral-100"
                >
                  Log out
                </button>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="rounded-lg border border-neutral-300 px-3.5 py-1.5 text-sm font-medium text-neutral-800 hover:bg-neutral-50"
              >
                Log in
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-neutral-900 px-3.5 py-1.5 text-sm font-medium text-white hover:bg-neutral-800"
              >
                Sign up
              </Link>
            </div>
          )}
        </nav>

        <div className="flex items-center gap-2 md:hidden">
          {user ? <NotificationBell /> : null}
          <button
            type="button"
            aria-label="Toggle menu"
            onClick={() => setOpen((prev) => !prev)}
            className="rounded-lg border border-neutral-200 p-2 text-neutral-700"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open ? (
        <div className="border-t border-neutral-200 bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            <Link href="/" onClick={() => setOpen(false)} className="text-sm font-medium">
              Home
            </Link>
            <Link href="/seats" onClick={() => setOpen(false)} className="text-sm font-medium">
              Browse Seats
            </Link>
            {user ? (
              <>
                <Link
                  href={dashboardHref}
                  onClick={() => setOpen(false)}
                  className="text-sm font-medium"
                >
                  Dashboard ({user.role})
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-left text-sm font-medium text-neutral-800"
                >
                  Log out
                </button>
              </>
            ) : (
              <div className="flex gap-2 pt-2">
                <Link
                  href="/login"
                  onClick={() => setOpen(false)}
                  className="flex-1 rounded-lg border border-neutral-300 py-2 text-center text-sm font-medium"
                >
                  Log in
                </Link>
                <Link
                  href="/register"
                  onClick={() => setOpen(false)}
                  className="flex-1 rounded-lg bg-neutral-900 py-2 text-center text-sm font-medium text-white"
                >
                  Sign up
                </Link>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}
