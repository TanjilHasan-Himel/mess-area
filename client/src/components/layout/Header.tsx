"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { NotificationBell } from "./NotificationBell";
import { getRoleTheme } from "@/lib/roleTheme";

export function Header() {
  const { user, studentProfile, hasSession, loading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const showAuthSkeleton = loading && hasSession && !user;

  useEffect(() => {
    setAvatarFailed(false);
  }, [user?.avatarUrl]);

  const dashboardHref = user ? `/dashboard/${user.role}` : "/login";
  const theme = getRoleTheme(user, studentProfile);

  const handleLogout = async () => {
    await logout();
    setOpen(false);
    router.push("/login");
  };

  return (
    <header className="no-print sticky top-0 z-40 h-[76px] bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center">
          <img
            src="/images/messarea-logo.jpg"
            alt="messArea"
            className="h-14 w-14 object-contain mix-blend-multiply"
          />
        </Link>

        <div className="hidden items-center gap-5 md:flex">
          <Link
            href="/seats"
            className={`text-sm font-medium ${
              pathname === "/seats"
                ? "text-[#141413]"
                : "text-slate-600 hover:text-[#141413]"
            }`}
          >
            Explore Seats
          </Link>
          {showAuthSkeleton ? (
            <div className="flex items-center gap-3" aria-hidden="true">
              <div className="h-4 w-16 animate-pulse rounded bg-slate-200" />
              <div className="h-8 w-8 animate-pulse rounded-lg bg-slate-200" />
              <div className="h-7 w-24 animate-pulse rounded-full bg-slate-200" />
              <div className="h-4 w-12 animate-pulse rounded bg-slate-100" />
            </div>
          ) : user ? (
            <>
              <Link
                href={dashboardHref}
                className={`text-sm font-medium ${
                  pathname.startsWith("/dashboard")
                    ? theme.accentText
                    : "text-slate-600 hover:text-[#141413]"
                }`}
              >
                Dashboard
              </Link>
              <NotificationBell />
              <Link
                href={dashboardHref}
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${theme.accentBorder} ${theme.softBg} ${theme.accentText}`}
              >
                {user.avatarUrl && !avatarFailed ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.fullName}
                    onError={() => setAvatarFailed(true)}
                    className="h-5 w-5 rounded-full object-cover"
                  />
                ) : (
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-white ${theme.solidBg}`}
                  >
                    {user.fullName.charAt(0).toUpperCase()}
                  </span>
                )}
                <span>{user.fullName.split(" ")[0]}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="text-xs font-medium text-slate-600 hover:text-[#141413]"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link
                href="/register?role=manager"
                className="rounded-full px-3 py-1.5 text-sm font-medium text-[#141413] hover:bg-slate-100"
              >
                List your mess
              </Link>
              <Link
                href="/login"
                className="rounded-full border border-slate-300 px-4 py-1.5 text-sm font-medium text-[#141413] hover:bg-slate-50"
              >
                Log in
              </Link>
              <Link
                href="/register"
                className="rounded-full bg-[#0f766e] px-4 py-1.5 text-sm font-semibold text-white hover:bg-[#115e59]"
              >
                Sign up
              </Link>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 md:hidden">
          {showAuthSkeleton ? (
            <div
              className="h-8 w-8 animate-pulse rounded-lg bg-slate-200"
              aria-hidden="true"
            />
          ) : user ? (
            <NotificationBell />
          ) : null}
          <button
            type="button"
            aria-label="Menu"
            onClick={() => setOpen((prev) => !prev)}
            className="rounded-full border border-slate-200 p-2 text-slate-700"
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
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
              Explore Seats
            </Link>
            {showAuthSkeleton ? (
              <div
                className="h-8 w-32 animate-pulse rounded-lg bg-slate-100"
                aria-hidden="true"
              />
            ) : user ? (
              <>
                <Link
                  href={dashboardHref}
                  onClick={() => setOpen(false)}
                  className="text-sm font-medium text-slate-800"
                >
                  Dashboard
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-left text-sm font-medium text-slate-800"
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
                  List your mess
                </Link>
                <div className="flex gap-2 pt-2">
                  <Link
                    href="/login"
                    onClick={() => setOpen(false)}
                    className="flex-1 rounded-full border border-slate-300 py-2 text-center text-sm font-medium"
                  >
                    Log in
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setOpen(false)}
                    className="flex-1 rounded-full bg-[#0f766e] py-2 text-center text-sm font-medium text-white"
                  >
                    Sign up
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
