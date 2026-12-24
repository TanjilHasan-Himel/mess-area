"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Booking, Seat } from "@/types";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { StatsCard, StatusChart } from "@/components/dashboard/StatsCard";
import { SeatCard } from "@/components/seats/SeatCard";
import { ReceiptModal } from "@/components/bookings/ReceiptModal";
import { LoadingState } from "@/components/ui/LoadingState";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorBanner } from "@/components/ui/ErrorBanner";

export default function StudentDashboardPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState<Record<string, number | string>>({});
  const [chart, setChart] = useState<{ status: string; count: number }[]>([]);
  const [nearby, setNearby] = useState<Seat[]>([]);
  const [location, setLocation] = useState<{ city: string; area: string } | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [selectedReceipt, setSelectedReceipt] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionBusy, setActionBusy] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [statsRes, nearbyRes, bookingsRes] = await Promise.all([
        apiFetch<{
          summary: Record<string, number | string>;
          chart: { status: string; count: number }[];
        }>("/stats/dashboard"),
        apiFetch<{ seats: Seat[]; location: { city: string; area: string } | null }>(
          "/seats/nearby"
        ),
        apiFetch<{ bookings: Booking[] }>("/bookings/mine"),
      ]);
      setSummary(statsRes.summary || {});
      setChart(statsRes.chart || []);
      setNearby(nearbyRes.seats || []);
      setLocation(nearbyRes.location);
      setBookings(bookingsRes.bookings || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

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

  return (
    <RoleGuard allowedRoles={["student"]}>
      <div className="space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-neutral-950">
            Student Dashboard
          </h1>
          <p className="text-sm text-neutral-600">
            Track your seat bookings, receipts, and verified hostels near you.
          </p>
        </div>

        {error ? <ErrorBanner message={error} onRetry={loadData} /> : null}

        {loading ? (
          <LoadingState label="Loading your student dashboard..." />
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatsCard label="Total Bookings" value={summary.total_bookings ?? 0} />
              <StatsCard label="Pending Payment" value={summary.pending_bookings ?? 0} />
              <StatsCard label="Active / Approved" value={summary.active_bookings ?? 0} />
              <StatsCard
                label="Total Paid (BDT)"
                value={`BDT ${Number(summary.total_spent || 0).toLocaleString()}`}
              />
            </div>

            <StatusChart title="Booking Status Breakdown" items={chart} />

            <section>
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-neutral-950">
                    Near Your Location
                    {location ? ` (${location.area}, ${location.city})` : ""}
                  </h2>
                  <p className="text-xs text-neutral-600">
                    Available verified seats ranked by your city and area.
                  </p>
                </div>
                <Link
                  href="/seats"
                  className="text-xs font-semibold text-teal-700 hover:underline"
                >
                  Search all &rarr;
                </Link>
              </div>

              {nearby.length === 0 ? (
                <div className="mt-4">
                  <EmptyState
                    title="No nearby seats matched yet"
                    description="Browse all verified cities and areas to find a seat."
                    action={
                      <Link
                        href="/seats"
                        className="rounded-lg bg-neutral-900 px-4 py-2 text-xs font-medium text-white"
                      >
                        Browse All Seats
                      </Link>
                    }
                  />
                </div>
              ) : (
                <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {nearby.map((seat) => (
                    <SeatCard key={seat.id} seat={seat} />
                  ))}
                </div>
              )}
            </section>

            <section>
              <h2 className="text-lg font-bold text-neutral-950">
                My Booking History
              </h2>
              {bookings.length === 0 ? (
                <div className="mt-3">
                  <EmptyState
                    title="No bookings yet"
                    description="Explore verified seats and book your first spot."
                  />
                </div>
              ) : (
                <div className="mt-3 overflow-x-auto rounded-xl border border-neutral-200 bg-white">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-neutral-200 bg-neutral-50 text-neutral-600">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Hostel &amp; Seat</th>
                        <th className="px-4 py-3 font-semibold">Move-in</th>
                        <th className="px-4 py-3 font-semibold">Amount</th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 font-semibold">Payment</th>
                        <th className="px-4 py-3 font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100">
                      {bookings.map((b) => (
                        <tr key={b.id}>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-neutral-900">
                              {b.hostel_name}
                            </p>
                            <p className="text-neutral-500">
                              Rm {b.room_no} &middot; {b.seat_label}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-neutral-700">
                            {String(b.move_in_date).slice(0, 10)}
                          </td>
                          <td className="px-4 py-3 font-semibold text-neutral-900">
                            BDT {Number(b.booking_amount).toLocaleString()}
                          </td>
                          <td className="px-4 py-3 capitalize">
                            <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 font-medium text-neutral-800">
                              {b.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 capitalize">
                            <span
                              className={`rounded-full px-2.5 py-0.5 font-medium ${
                                b.payment_status === "paid"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : b.payment_status === "refund_pending"
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-neutral-100 text-neutral-700"
                              }`}
                            >
                              {b.payment_status.replace("_", " ")}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap gap-2">
                              {b.status === "pending" && b.payment_status !== "paid" ? (
                                <>
                                  <button
                                    type="button"
                                    disabled={actionBusy === b.id}
                                    onClick={() => handlePayNow(b.id)}
                                    className="rounded bg-teal-700 px-2.5 py-1 font-medium text-white hover:bg-teal-800"
                                  >
                                    Pay Now
                                  </button>
                                  <button
                                    type="button"
                                    disabled={actionBusy === b.id}
                                    onClick={() => handleCancel(b.id)}
                                    className="rounded border border-neutral-300 px-2.5 py-1 font-medium text-neutral-700 hover:bg-neutral-50"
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
                                  className="rounded border border-neutral-300 px-2.5 py-1 font-medium text-neutral-800 hover:bg-neutral-50"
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
          </>
        )}

        {selectedReceipt ? (
          <ReceiptModal
            booking={selectedReceipt}
            studentName={user?.fullName || "Student"}
            onClose={() => setSelectedReceipt(null)}
          />
        ) : null}
      </div>
    </RoleGuard>
  );
}
