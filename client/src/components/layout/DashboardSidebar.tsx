"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Bell,
  Building2,
  KeyRound,
  LayoutDashboard,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import { getRoleTheme } from "@/lib/roleTheme";

export function DashboardSidebar() {
  const { user, studentProfile, unreadCount } = useAuth();
  const pathname = usePathname();
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwError, setPwError] = useState("");
  const [pwSuccess, setPwSuccess] = useState("");
  const [savingPw, setSavingPw] = useState(false);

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

  const closeModal = () => {
    setShowPasswordModal(false);
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setPwError("");
    setPwSuccess("");
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError("");
    setPwSuccess("");

    if (user.authProvider !== "google" && !currentPassword) {
      setPwError("Current password is required");
      return;
    }
    if (newPassword.length < 6) {
      setPwError("New password must be at least 6 characters");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError("Passwords do not match");
      return;
    }

    setSavingPw(true);
    try {
      const res = await apiFetch<{ message: string }>("/auth/password", {
        method: "PATCH",
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setPwSuccess(res.message || "Password updated successfully");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setPwError(
        err instanceof Error ? err.message : "Failed to update password"
      );
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <>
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

            <button
              type="button"
              onClick={() => setShowPasswordModal(true)}
              className="flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 md:mt-1 md:border-t md:border-slate-100 md:pt-2.5"
            >
              <KeyRound className="h-4 w-4" />
              <span>Change Password</span>
            </button>
          </nav>
        </div>
      </aside>

      {showPasswordModal ? (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={closeModal}
        >
          <div
            className="animate-fade-up w-full max-w-md rounded-xl border border-slate-200 bg-white p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-base font-bold text-[#141413]">
                Change Password
              </h2>
              <button
                type="button"
                aria-label="Close"
                onClick={closeModal}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {pwError ? (
              <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {pwError}
              </div>
            ) : null}

            {pwSuccess ? (
              <div className="mt-4 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
                {pwSuccess}
              </div>
            ) : null}

            <form onSubmit={handlePasswordSubmit} className="mt-4 space-y-3.5">
              {user.authProvider !== "google" ? (
                <div>
                  <label
                    htmlFor="cp-current"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Current password <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="cp-current"
                    type="password"
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                    required
                  />
                </div>
              ) : null}

              <div>
                <label
                  htmlFor="cp-new"
                  className="block text-xs font-medium text-slate-700"
                >
                  New password <span className="text-red-600">*</span>
                </label>
                <input
                  id="cp-new"
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="cp-confirm"
                  className="block text-xs font-medium text-slate-700"
                >
                  Confirm new password <span className="text-red-600">*</span>
                </label>
                <input
                  id="cp-confirm"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={savingPw}
                  className={`rounded-lg px-4 py-2 text-xs font-semibold text-white disabled:opacity-60 ${theme.solidBg} ${theme.solidHoverBg}`}
                >
                  {savingPw ? "Saving..." : "Update Password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
