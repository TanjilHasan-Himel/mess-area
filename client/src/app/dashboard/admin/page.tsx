"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { Hostel } from "@/types";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { useAuth } from "@/context/AuthContext";
import { getRoleTheme } from "@/lib/roleTheme";
import { StatsCard, StatusChart } from "@/components/dashboard/StatsCard";
import { DashboardSkeleton } from "@/components/ui/LoadingState";
import { ErrorBanner } from "@/components/ui/ErrorBanner";

interface AdminUserRow {
  id: string;
  full_name: string;
  email: string;
  mobile: string | null;
  role: "student" | "manager" | "admin";
  is_blocked: boolean;
}

interface AdminPaymentRow {
  id: string;
  gateway_session_id: string;
  amount: string;
  currency: string;
  status: string;
  student_name: string;
  hostel_name: string;
  booking_status: string;
  created_at: string;
}

export default function AdminDashboardPage() {
  const { user, refreshUnreadCount } = useAuth();
  const theme = getRoleTheme(user, null, undefined, "admin");
  const [summary, setSummary] = useState<Record<string, number | string>>({});
  const [chart, setChart] = useState<{ status: string; count: number }[]>([]);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [hostels, setHostels] = useState<Hostel[]>([]);
  const [payments, setPayments] = useState<AdminPaymentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [statsRes, usersRes, hostelsRes, paymentsRes] = await Promise.all([
        apiFetch<{
          summary: Record<string, number | string>;
          chart: { status: string; count: number }[];
        }>("/stats/dashboard"),
        apiFetch<{ users: AdminUserRow[] }>("/admin/users"),
        apiFetch<{ hostels: Hostel[] }>("/admin/hostels"),
        apiFetch<{ payments: AdminPaymentRow[] }>("/admin/payments"),
      ]);
      setSummary(statsRes.summary || {});
      setChart(statsRes.chart || []);
      setUsers(usersRes.users || []);
      setHostels(hostelsRes.hostels || []);
      setPayments(paymentsRes.payments || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load admin console");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRoleChange = async (userId: string, role: string) => {
    setError("");
    try {
      await apiFetch(`/admin/users/${userId}`, {
        method: "PATCH",
        body: JSON.stringify({ role }),
      });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Role update failed");
    }
  };

  const handleBlockToggle = async (userId: string, isBlocked: boolean) => {
    setError("");
    try {
      await apiFetch(`/admin/users/${userId}`, {
        method: "PATCH",
        body: JSON.stringify({ isBlocked }),
      });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Block toggle failed");
    }
  };

  const handleVerifyHostel = async (
    hostelId: string,
    verificationStatus: "verified" | "rejected"
  ) => {
    setError("");
    try {
      await apiFetch(`/admin/hostels/${hostelId}/verify`, {
        method: "PATCH",
        body: JSON.stringify({ verificationStatus }),
      });
      await Promise.all([loadData(), refreshUnreadCount()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Hostel update failed");
    }
  };

  return (
    <RoleGuard allowedRoles={["admin"]}>
      <div className="space-y-8">
        <div className={`rounded-xl p-6 text-white ${theme.gradientBg}`}>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-white/80">
            Platform Administration
          </p>
          <h1 className="mt-1 text-2xl font-bold">Admin Control</h1>
          <p className="mt-0.5 text-xs text-white/85">
            Verify hostels, manage user roles &amp; blocks, and audit all
            SSLCommerz payments.
          </p>
        </div>

        {error ? <ErrorBanner message={error} onRetry={loadData} /> : null}

        {loading ? (
          <DashboardSkeleton />
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatsCard
                label="Total Users"
                value={summary.total_users ?? 0}
                hint={`${summary.total_students ?? 0} students · ${summary.total_managers ?? 0} managers`}
              />
              <StatsCard
                label="Hostels"
                value={summary.total_hostels ?? 0}
                hint={`${summary.pending_hostels ?? 0} pending review`}
              />
              <StatsCard label="Active Bookings" value={summary.active_bookings ?? 0} />
              <StatsCard
                label="Verified Volume"
                value={`BDT ${Number(summary.total_volume || 0).toLocaleString()}`}
              />
            </div>

            <StatusChart title="Platform Booking Distribution" items={chart} />

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-neutral-950">
                Hostels Verification
              </h2>
              <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-neutral-200 bg-neutral-50 text-neutral-600">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Hostel</th>
                      <th className="px-4 py-3 font-semibold">Manager</th>
                      <th className="px-4 py-3 font-semibold">Seats</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3 font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {hostels.map((h) => (
                      <tr key={h.id}>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-neutral-900">{h.name}</p>
                          <p className="text-neutral-500">
                            {h.area}, {h.city}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-neutral-900">{h.manager_name}</p>
                          <p className="text-neutral-500">{h.manager_email}</p>
                        </td>
                        <td className="px-4 py-3">{h.seat_count ?? 0}</td>
                        <td className="px-4 py-3 capitalize">
                          <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 font-medium">
                            {h.verification_status}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex gap-2">
                            {h.verification_status !== "verified" ? (
                              <button
                                type="button"
                                onClick={() => handleVerifyHostel(h.id, "verified")}
                                className="rounded bg-teal-700 px-2.5 py-1 font-medium text-white hover:bg-teal-800"
                              >
                                Verify
                              </button>
                            ) : null}
                            {h.verification_status !== "rejected" ? (
                              <button
                                type="button"
                                onClick={() => handleVerifyHostel(h.id, "rejected")}
                                className="rounded border border-red-200 px-2.5 py-1 font-medium text-red-700 hover:bg-red-50"
                              >
                                Reject
                              </button>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-neutral-950">All Users</h2>
              <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-neutral-200 bg-neutral-50 text-neutral-600">
                    <tr>
                      <th className="px-4 py-3 font-semibold">User</th>
                      <th className="px-4 py-3 font-semibold">Role</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3 font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-neutral-900">
                            {u.full_name}
                          </p>
                          <p className="text-neutral-500">
                            {u.email} {u.mobile ? `· ${u.mobile}` : ""}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <select
                            value={u.role}
                            onChange={(e) => handleRoleChange(u.id, e.target.value)}
                            aria-label={`Change role for ${u.full_name}`}
                            className="rounded border border-neutral-300 bg-white px-2 py-1 text-xs capitalize"
                          >
                            <option value="student">student</option>
                            <option value="manager">manager</option>
                            <option value="admin">admin</option>
                          </select>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 font-medium ${
                              u.is_blocked
                                ? "bg-red-100 text-red-800"
                                : "bg-emerald-100 text-emerald-800"
                            }`}
                          >
                            {u.is_blocked ? "Blocked" : "Active"}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => handleBlockToggle(u.id, !u.is_blocked)}
                            className={`rounded border px-2.5 py-1 font-medium ${
                              u.is_blocked
                                ? "border-neutral-300 text-neutral-800 hover:bg-neutral-50"
                                : "border-red-200 text-red-700 hover:bg-red-50"
                            }`}
                          >
                            {u.is_blocked ? "Unblock" : "Block"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-neutral-950">
                All Payments Ledger
              </h2>
              <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-neutral-200 bg-neutral-50 text-neutral-600">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Tran ID</th>
                      <th className="px-4 py-3 font-semibold">Student</th>
                      <th className="px-4 py-3 font-semibold">Hostel</th>
                      <th className="px-4 py-3 font-semibold">Amount</th>
                      <th className="px-4 py-3 font-semibold">Gateway Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {payments.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-6 text-center text-neutral-500">
                          No payments recorded yet.
                        </td>
                      </tr>
                    ) : (
                      payments.map((p) => (
                        <tr key={p.id}>
                          <td className="px-4 py-3 font-mono font-medium">
                            {p.gateway_session_id}
                          </td>
                          <td className="px-4 py-3">{p.student_name}</td>
                          <td className="px-4 py-3">{p.hostel_name}</td>
                          <td className="px-4 py-3 font-semibold">
                            {p.currency} {Number(p.amount).toLocaleString()}
                          </td>
                          <td className="px-4 py-3 capitalize">
                            <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 font-medium">
                              {p.status.replace("_", " ")}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </div>
    </RoleGuard>
  );
}
