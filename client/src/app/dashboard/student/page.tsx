"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Pencil, X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Booking, NotificationItem, Seat, StudentPaymentRecord } from "@/types";
import { getRoleTheme } from "@/lib/roleTheme";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { StatsCard, StatusChart } from "@/components/dashboard/StatsCard";
import { SeatCard } from "@/components/seats/SeatCard";
import { ReceiptModal } from "@/components/bookings/ReceiptModal";
import { ImageUploadField } from "@/components/ui/ImageUploadField";
import { LoadingState } from "@/components/ui/LoadingState";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorBanner } from "@/components/ui/ErrorBanner";

type HistoryTab = "notifications" | "payments" | "past" | "favorites";

export default function StudentDashboardPage() {
  const { user, studentProfile, refreshUser } = useAuth();
  const theme = getRoleTheme(user, studentProfile);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    fullName: "",
    mobile: "",
    avatarUrl: "",
    institution: "",
    city: "",
    area: "",
    presentAddress: "",
    permanentAddress: "",
    fatherName: "",
    motherName: "",
    guardianMobile: "",
    gender: "male" as "male" | "female" | "other",
  });
  const [summary, setSummary] = useState<Record<string, number | string>>({});
  const [chart, setChart] = useState<{ status: string; count: number }[]>([]);
  const [nearby, setNearby] = useState<Seat[]>([]);
  const [location, setLocation] = useState<{ city: string; area: string } | null>(
    null
  );
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [favorites, setFavorites] = useState<Seat[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [historyNotifications, setHistoryNotifications] = useState<
    NotificationItem[]
  >([]);
  const [historyPayments, setHistoryPayments] = useState<
    StudentPaymentRecord[]
  >([]);
  const [pastHostels, setPastHostels] = useState<Booking[]>([]);
  const [activeTab, setActiveTab] = useState<HistoryTab>("notifications");
  const [selectedReceipt, setSelectedReceipt] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionBusy, setActionBusy] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [statsRes, nearbyRes, bookingsRes, historyRes, favRes] =
        await Promise.all([
          apiFetch<{
            summary: Record<string, number | string>;
            chart: { status: string; count: number }[];
          }>("/stats/dashboard"),
          apiFetch<{
            seats: Seat[];
            location: { city: string; area: string } | null;
          }>("/seats/nearby"),
          apiFetch<{ bookings: Booking[] }>("/bookings/mine"),
          apiFetch<{
            notifications: NotificationItem[];
            payments: StudentPaymentRecord[];
            pastHostels: Booking[];
          }>("/student/history"),
          apiFetch<{ favorites: Seat[]; favoriteIds: string[] }>("/favorites"),
        ]);

      setSummary(statsRes.summary || {});
      setChart(statsRes.chart || []);
      setNearby(nearbyRes.seats || []);
      setLocation(nearbyRes.location);
      setBookings(bookingsRes.bookings || []);
      setHistoryNotifications(historyRes.notifications || []);
      setHistoryPayments(historyRes.payments || []);
      setPastHostels(historyRes.pastHostels || []);
      setFavorites(favRes.favorites || []);
      setFavoriteIds(new Set(favRes.favoriteIds || []));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleToggleFavorite = async (seatId: string) => {
    try {
      const res = await apiFetch<{ favorited: boolean }>(
        `/favorites/${seatId}/toggle`,
        { method: "POST" }
      );
      setFavoriteIds((prev) => {
        const next = new Set(prev);
        if (res.favorited) next.add(seatId);
        else next.delete(seatId);
        return next;
      });
      if (!res.favorited) {
        setFavorites((prev) => prev.filter((s) => s.id !== seatId));
      } else {
        loadData();
      }
    } catch {
      // ignore
    }
  };

  const handlePayNow = async (bookingId: string) => {
    setActionBusy(bookingId);
    try {
      const res = await apiFetch<{ gatewayUrl: string }>("/payments/checkout", {
        method: "POST",
        body: JSON.stringify({ bookingId }),
      });
      window.location.href = res.gatewayUrl;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Payment init failed");
      setActionBusy(null);
    }
  };

  const handleCancel = async (bookingId: string) => {
    setActionBusy(bookingId);
    try {
      await apiFetch(`/bookings/${bookingId}/cancel`, { method: "PATCH" });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Cancel failed");
    } finally {
      setActionBusy(null);
    }
  };

  const handleDelete = async (bookingId: string) => {
    setActionBusy(bookingId);
    try {
      await apiFetch(`/bookings/${bookingId}`, { method: "DELETE" });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setActionBusy(null);
    }
  };

  const handleMarkNotificationRead = async (id: string) => {
    await apiFetch(`/notifications/${id}/read`, { method: "PATCH" });
    setHistoryNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
    );
  };

  const openPaymentReceipt = (p: StudentPaymentRecord) => {
    setSelectedReceipt({
      id: p.booking_id,
      student_id: user?.id || "",
      hostel_id: "",
      seat_id: "",
      move_in_date: p.move_in_date,
      monthly_rent_snapshot: p.amount,
      booking_amount: p.booking_amount,
      status: p.booking_status as Booking["status"],
      payment_status: p.payment_status as Booking["payment_status"],
      hold_expires_at: null,
      student_note: null,
      manager_note: null,
      created_at: p.created_at,
      hostel_name: p.hostel_name,
      room_no: p.room_no,
      seat_label: p.seat_label,
      room_type: p.room_type,
      tran_id: p.tran_id,
      val_id: p.val_id,
    });
  };

  return (
    <RoleGuard allowedRoles={["student"]}>
      <div className="space-y-8">
        <div className={`no-print flex flex-wrap items-center justify-between gap-4 rounded-xl p-6 text-white ${theme.gradientBg}`}>
          <div className="flex items-center gap-4">
            {user?.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.fullName}
                className="h-14 w-14 rounded-full border-2 border-white/60 object-cover"
              />
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-white/50 bg-white/15 text-lg font-bold">
                {user?.fullName?.charAt(0).toUpperCase() || "S"}
              </div>
            )}
            <div>
              <h1 className="text-xl font-bold sm:text-2xl">
                {user?.fullName || "Student"}
              </h1>
              <p className="text-xs text-white/85">
                {studentProfile?.institution
                  ? `${studentProfile.institution} · ${studentProfile.area}, ${studentProfile.city}`
                  : "Nearby verified seats, booking receipts, and stay history"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold capitalize">
              {studentProfile?.gender || "Student"} Portal
            </span>
            <button
              type="button"
              onClick={() => {
                setProfileForm({
                  fullName: user?.fullName || "",
                  mobile: user?.mobile || "",
                  avatarUrl: user?.avatarUrl || "",
                  institution: studentProfile?.institution || "",
                  city: studentProfile?.city || "",
                  area: studentProfile?.area || "",
                  presentAddress: studentProfile?.present_address || "",
                  permanentAddress: studentProfile?.permanent_address || "",
                  fatherName: studentProfile?.father_name || "",
                  motherName: studentProfile?.mother_name || "",
                  guardianMobile: studentProfile?.guardian_mobile || "",
                  gender: studentProfile?.gender || "male",
                });
                setShowEditProfile(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-[#141413] hover:bg-slate-100"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit Profile
            </button>
          </div>
        </div>

        {error ? <ErrorBanner message={error} onRetry={loadData} /> : null}

        {loading ? (
          <LoadingState label="Loading your student dashboard..." />
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatsCard
                label="Total Bookings"
                value={summary.total_bookings ?? 0}
              />
              <StatsCard
                label="Pending Payment"
                value={summary.pending_bookings ?? 0}
              />
              <StatsCard
                label="Active / Approved"
                value={summary.active_bookings ?? 0}
              />
              <StatsCard
                label="Total Paid (BDT)"
                value={`৳${Number(summary.total_spent || 0).toLocaleString()}`}
              />
            </div>

            <StatusChart title="Booking Status Breakdown" items={chart} />

            {/* Near Your Location */}
            <section>
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-[#141413]">
                    Near Your Location
                    {location ? ` (${location.area}, ${location.city})` : ""}
                  </h2>
                  <p className="text-xs text-slate-600">
                    Available verified seats matched to your preferred city and
                    area.
                  </p>
                </div>
                <Link
                  href="/seats"
                  className="text-xs font-semibold text-[#0f766e] hover:underline"
                >
                  Search all &rarr;
                </Link>
              </div>

              {nearby.length === 0 ? (
                <div className="mt-4">
                  <EmptyState
                    title="No nearby seats available right now"
                    description="Explore all verified cities and areas to find a seat."
                    action={
                      <Link
                        href="/seats"
                        className="rounded-md bg-[#0f766e] px-4 py-2 text-xs font-semibold text-white"
                      >
                        Browse All Seats
                      </Link>
                    }
                  />
                </div>
              ) : (
                <div className="mt-4 grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
                  {nearby.map((seat) => (
                    <SeatCard
                      key={seat.id}
                      seat={seat}
                      isFavorited={favoriteIds.has(seat.id)}
                      onToggleFavorite={handleToggleFavorite}
                    />
                  ))}
                </div>
              )}
            </section>

            {/* Current & Active Bookings */}
            <section>
              <h2 className="text-lg font-bold text-[#141413]">
                My Seat Bookings
              </h2>
              {bookings.length === 0 ? (
                <div className="mt-3">
                  <EmptyState
                    title="No bookings yet"
                    description="Browse verified seats and book your spot."
                  />
                </div>
              ) : (
                <div className="mt-3 overflow-x-auto rounded-lg border border-slate-200 bg-white">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-[#f6f6f4] text-slate-600">
                      <tr>
                        <th className="px-4 py-3 font-semibold">
                          Hostel &amp; Seat
                        </th>
                        <th className="px-4 py-3 font-semibold">Move-in</th>
                        <th className="px-4 py-3 font-semibold">Amount</th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 font-semibold">Payment</th>
                        <th className="px-4 py-3 font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {bookings.map((b) => (
                        <tr key={b.id}>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[#141413]">
                              {b.hostel_name}
                            </p>
                            <p className="font-mono text-slate-500">
                              Room {b.room_no} &middot; {b.seat_label}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-slate-700 tabular-nums">
                            {String(b.move_in_date).slice(0, 10)}
                          </td>
                          <td className="px-4 py-3 font-semibold text-[#141413] tabular-nums">
                            ৳{Number(b.booking_amount).toLocaleString()}
                          </td>
                          <td className="px-4 py-3 capitalize">
                            <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-800">
                              {b.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 capitalize">
                            <span
                              className={`rounded px-2 py-0.5 font-medium ${
                                b.payment_status === "paid"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : b.payment_status === "refund_pending"
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-slate-100 text-slate-700"
                              }`}
                            >
                              {b.payment_status.replace("_", " ")}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap gap-2">
                              {b.status === "pending" &&
                              b.payment_status !== "paid" ? (
                                <>
                                  <button
                                    type="button"
                                    disabled={actionBusy === b.id}
                                    onClick={() => handlePayNow(b.id)}
                                    className="rounded bg-[#0f766e] px-2.5 py-1 font-medium text-white hover:bg-[#115e59]"
                                  >
                                    Pay Now
                                  </button>
                                  <button
                                    type="button"
                                    disabled={actionBusy === b.id}
                                    onClick={() => handleCancel(b.id)}
                                    className="rounded border border-slate-300 px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50"
                                  >
                                    Cancel
                                  </button>
                                </>
                              ) : null}
                              {["pending", "cancelled"].includes(b.status) &&
                              b.payment_status !== "paid" ? (
                                <button
                                  type="button"
                                  disabled={actionBusy === b.id}
                                  onClick={() => handleDelete(b.id)}
                                  className="rounded border border-red-200 px-2.5 py-1 font-medium text-red-700 hover:bg-red-50"
                                >
                                  Remove
                                </button>
                              ) : null}
                              {b.payment_status === "paid" ? (
                                <button
                                  type="button"
                                  onClick={() => setSelectedReceipt(b)}
                                  className="rounded border border-slate-300 px-2.5 py-1 font-medium text-slate-800 hover:bg-slate-50"
                                >
                                  Receipt
                                </button>
                              ) : null}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Unified Activity & History Tabs */}
            <section className="rounded-lg border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
                <h2 className="text-lg font-bold text-[#141413]">
                  Activity &amp; History
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      ["notifications", `Notifications (${historyNotifications.filter((n) => !n.is_read).length})`],
                      ["payments", `Payments (${historyPayments.length})`],
                      ["past", `Past Hostels (${pastHostels.length})`],
                      ["favorites", `Saved Seats (${favorites.length})`],
                    ] as [HistoryTab, string][]
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setActiveTab(key)}
                      className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                        activeTab === key
                          ? "bg-[#141413] text-white"
                          : "bg-[#f6f6f4] text-slate-700 hover:bg-slate-200"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4">
                {activeTab === "notifications" ? (
                  historyNotifications.length === 0 ? (
                    <p className="py-6 text-center text-xs text-slate-500">
                      No notifications yet.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {historyNotifications.map((n) => (
                        <div
                          key={n.id}
                          className={`flex flex-wrap items-center justify-between gap-2 rounded-md border p-3 text-xs ${
                            n.is_read
                              ? "border-slate-200 bg-white"
                              : "border-teal-200 bg-teal-50/40"
                          }`}
                        >
                          <div>
                            <p className="font-semibold text-[#141413]">
                              {n.title}
                            </p>
                            <p className="mt-0.5 text-slate-600">{n.message}</p>
                            <p className="mt-1 text-[11px] text-slate-400">
                              {new Date(n.created_at).toLocaleString()}
                            </p>
                          </div>
                          {!n.is_read ? (
                            <button
                              type="button"
                              onClick={() => handleMarkNotificationRead(n.id)}
                              className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium"
                            >
                              Mark read
                            </button>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  )
                ) : null}

                {activeTab === "payments" ? (
                  historyPayments.length === 0 ? (
                    <p className="py-6 text-center text-xs text-slate-500">
                      No payment transactions recorded yet.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-slate-200 text-slate-500">
                          <tr>
                            <th className="py-2 pr-3 font-semibold">Date</th>
                            <th className="py-2 pr-3 font-semibold">Tran ID</th>
                            <th className="py-2 pr-3 font-semibold">
                              Hostel &amp; Seat
                            </th>
                            <th className="py-2 pr-3 font-semibold">Amount</th>
                            <th className="py-2 pr-3 font-semibold">Status</th>
                            <th className="py-2 font-semibold">Receipt</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {historyPayments.map((p) => (
                            <tr key={p.id}>
                              <td className="py-2.5 pr-3 tabular-nums text-slate-600">
                                {new Date(p.created_at)
                                  .toISOString()
                                  .slice(0, 10)}
                              </td>
                              <td className="py-2.5 pr-3 font-mono font-medium text-[#141413]">
                                {p.tran_id}
                              </td>
                              <td className="py-2.5 pr-3">
                                {p.hostel_name} &middot; Rm {p.room_no}
                              </td>
                              <td className="py-2.5 pr-3 font-semibold tabular-nums">
                                ৳{Number(p.amount).toLocaleString()}
                              </td>
                              <td className="py-2.5 pr-3 capitalize">
                                <span
                                  className={`rounded px-2 py-0.5 font-medium ${
                                    p.status === "verified"
                                      ? "bg-emerald-100 text-emerald-800"
                                      : p.status === "refund_pending"
                                      ? "bg-amber-100 text-amber-800"
                                      : "bg-slate-100 text-slate-700"
                                  }`}
                                >
                                  {p.status.replace("_", " ")}
                                </span>
                              </td>
                              <td className="py-2.5">
                                {p.status === "verified" ? (
                                  <button
                                    type="button"
                                    onClick={() => openPaymentReceipt(p)}
                                    className="font-semibold text-[#0f766e] hover:underline"
                                  >
                                    Print
                                  </button>
                                ) : (
                                  <span className="text-slate-400">&mdash;</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )
                ) : null}

                {activeTab === "past" ? (
                  pastHostels.length === 0 ? (
                    <p className="py-6 text-center text-xs text-slate-500">
                      No completed or past hostel stays yet.
                    </p>
                  ) : (
                    <div className="grid gap-3 sm:grid-cols-2">
                      {pastHostels.map((stay) => (
                        <div
                          key={stay.id}
                          className="flex items-center justify-between gap-3 rounded-md border border-slate-200 p-3 text-xs"
                        >
                          <div>
                            <p className="font-semibold text-[#141413]">
                              {stay.hostel_name}
                            </p>
                            <p className="text-slate-500">
                              {stay.area}, {stay.city} &middot; Room{" "}
                              {stay.room_no} ({stay.seat_label})
                            </p>
                            <p className="mt-1 tabular-nums text-slate-600">
                              Move-in: {String(stay.move_in_date).slice(0, 10)}
                              {stay.move_out_date
                                ? ` · Move-out: ${String(stay.move_out_date).slice(0, 10)}`
                                : ""}
                            </p>
                          </div>
                          <div className="text-right">
                            <span className="rounded bg-slate-100 px-2 py-0.5 font-medium capitalize text-slate-700">
                              {stay.status}
                            </span>
                            <Link
                              href={`/seats/${stay.seat_id}`}
                              className="mt-2 block font-semibold text-[#0f766e] hover:underline"
                            >
                              View Seat
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  )
                ) : null}

                {activeTab === "favorites" ? (
                  favorites.length === 0 ? (
                    <p className="py-6 text-center text-xs text-slate-500">
                      No saved seats yet. Click the heart icon on any seat card
                      to save it here.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 gap-x-5 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
                      {favorites.map((seat) => (
                        <SeatCard
                          key={seat.id}
                          seat={seat}
                          isFavorited
                          onToggleFavorite={handleToggleFavorite}
                        />
                      ))}
                    </div>
                  )
                ) : null}
              </div>
            </section>
          </>
        )}

        {selectedReceipt ? (
          <ReceiptModal
            booking={selectedReceipt}
            studentName={user?.fullName || "Student"}
            onClose={() => setSelectedReceipt(null)}
          />
        ) : null}

        {showEditProfile ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
            <div className="w-full max-w-2xl rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <h3 className="text-base font-bold text-[#141413]">
                  Edit Student Profile
                </h3>
                <button
                  type="button"
                  onClick={() => setShowEditProfile(false)}
                  className="rounded p-1 text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setSavingProfile(true);
                  setError("");
                  try {
                    await apiFetch("/student/profile", {
                      method: "PATCH",
                      body: JSON.stringify(profileForm),
                    });
                    await refreshUser();
                    await loadData();
                    setShowEditProfile(false);
                  } catch (err) {
                    setError(
                      err instanceof Error ? err.message : "Failed to update profile"
                    );
                  } finally {
                    setSavingProfile(false);
                  }
                }}
                className="mt-4 space-y-4"
              >
                <ImageUploadField
                  label="Profile Photo"
                  value={profileForm.avatarUrl}
                  onChange={(url) =>
                    setProfileForm({ ...profileForm, avatarUrl: url })
                  }
                  allowUrlPaste={false}
                  isAvatar
                />

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      value={profileForm.fullName}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, fullName: e.target.value })
                      }
                      className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3 text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Mobile *
                    </label>
                    <input
                      type="tel"
                      value={profileForm.mobile}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, mobile: e.target.value })
                      }
                      className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3 text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Institution *
                    </label>
                    <input
                      type="text"
                      value={profileForm.institution}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          institution: e.target.value,
                        })
                      }
                      className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3 text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Gender *
                    </label>
                    <select
                      value={profileForm.gender}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          gender: e.target.value as "male" | "female" | "other",
                        })
                      }
                      className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                    >
                      <option value="male">Male (Purple theme)</option>
                      <option value="female">Female (Light Maroon theme)</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Preferred City *
                    </label>
                    <input
                      type="text"
                      value={profileForm.city}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, city: e.target.value })
                      }
                      className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3 text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Preferred Area *
                    </label>
                    <input
                      type="text"
                      value={profileForm.area}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, area: e.target.value })
                      }
                      className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3 text-sm"
                      required
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700">
                      Present Address *
                    </label>
                    <input
                      type="text"
                      value={profileForm.presentAddress}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          presentAddress: e.target.value,
                        })
                      }
                      className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3 text-sm"
                      required
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700">
                      Permanent Address *
                    </label>
                    <input
                      type="text"
                      value={profileForm.permanentAddress}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          permanentAddress: e.target.value,
                        })
                      }
                      className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3 text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Father&apos;s Name *
                    </label>
                    <input
                      type="text"
                      value={profileForm.fatherName}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          fatherName: e.target.value,
                        })
                      }
                      className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3 text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Mother&apos;s Name *
                    </label>
                    <input
                      type="text"
                      value={profileForm.motherName}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          motherName: e.target.value,
                        })
                      }
                      className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3 text-sm"
                      required
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700">
                      Guardian Mobile *
                    </label>
                    <input
                      type="tel"
                      value={profileForm.guardianMobile}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          guardianMobile: e.target.value,
                        })
                      }
                      className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3 text-sm"
                      required
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 border-t border-slate-200 pt-3">
                  <button
                    type="button"
                    onClick={() => setShowEditProfile(false)}
                    className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className={`rounded-lg px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 ${theme.solidBg} ${theme.solidHoverBg}`}
                  >
                    {savingProfile ? "Saving..." : "Save Profile"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        ) : null}
      </div>
    </RoleGuard>
  );
}
