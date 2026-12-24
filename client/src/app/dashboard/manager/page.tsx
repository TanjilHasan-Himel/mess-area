"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { Booking, Hostel, Seat } from "@/types";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { StatsCard, StatusChart } from "@/components/dashboard/StatsCard";
import { SeatForm } from "@/components/seats/SeatForm";
import { LoadingState } from "@/components/ui/LoadingState";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { formatRoomType } from "@/lib/imageUrl";

export default function ManagerDashboardPage() {
  const [hostel, setHostel] = useState<Hostel | null>(null);
  const [seats, setSeats] = useState<Seat[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [summary, setSummary] = useState<Record<string, number | string>>({});
  const [chart, setChart] = useState<{ status: string; count: number }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showSeatForm, setShowSeatForm] = useState(false);
  const [editingSeat, setEditingSeat] = useState<Seat | null>(null);
  const [savingSeat, setSavingSeat] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [hostelRes, seatsRes, bookingsRes, statsRes] = await Promise.all([
        apiFetch<{ hostel: Hostel }>("/hostels/mine"),
        apiFetch<{ seats: Seat[] }>("/seats/mine"),
        apiFetch<{ bookings: Booking[] }>("/bookings/manager"),
        apiFetch<{
          summary: Record<string, number | string>;
          chart: { status: string; count: number }[];
        }>("/stats/dashboard"),
      ]);
      setHostel(hostelRes.hostel);
      setSeats(seatsRes.seats || []);
      setBookings(bookingsRes.bookings || []);
      setSummary(statsRes.summary || {});
      setChart(statsRes.chart || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load manager data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaveSeat = async (payload: Record<string, unknown>) => {
    setSavingSeat(true);
    setError("");
    try {
      if (editingSeat) {
        await apiFetch(`/seats/${editingSeat.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch("/seats", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }
      setShowSeatForm(false);
      setEditingSeat(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save seat");
    } finally {
      setSavingSeat(false);
    }
  };

  const handleDeleteSeat = async (seatId: string) => {
    setError("");
    try {
      await apiFetch(`/seats/${seatId}`, { method: "DELETE" });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    }
  };

  const handleBookingStatus = async (
    bookingId: string,
    status: "approved" | "rejected" | "completed"
  ) => {
    setError("");
    try {
      await apiFetch(`/bookings/${bookingId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Status update failed");
    }
  };

  return (
    <RoleGuard allowedRoles={["manager"]}>
      <div className="space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-neutral-950">
              Hostel Manager Workspace
            </h1>
            <p className="text-sm text-neutral-600">
              {hostel
                ? `${hostel.name} · ${hostel.area}, ${hostel.city}`
                : "Manage your seats and incoming student bookings."}
            </p>
          </div>
          {hostel ? (
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                hostel.verification_status === "verified"
                  ? "bg-emerald-100 text-emerald-800"
                  : hostel.verification_status === "rejected"
                  ? "bg-red-100 text-red-800"
                  : "bg-amber-100 text-amber-800"
              }`}
            >
              Hostel Status: {hostel.verification_status}
            </span>
          ) : null}
        </div>

        {hostel?.verification_status === "pending" ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
            Your hostel is pending admin verification. You can add seats now,
            and they will go live as soon as an admin verifies your hostel.
          </div>
        ) : null}

        {error ? <ErrorBanner message={error} onRetry={loadData} /> : null}

        {loading ? (
          <LoadingState label="Loading hostel workspace..." />
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatsCard label="Total Seats" value={summary.total_seats ?? 0} />
              <StatsCard label="Available Seats" value={summary.available_seats ?? 0} />
              <StatsCard label="Awaiting Approval" value={summary.awaiting_approval ?? 0} />
              <StatsCard
                label="Verified Revenue"
                value={`BDT ${Number(summary.verified_revenue || 0).toLocaleString()}`}
              />
            </div>

            <StatusChart title="Seat Occupancy Breakdown" items={chart} />

            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-neutral-950">My Seats</h2>
                <button
                  type="button"
                  onClick={() => {
                    setEditingSeat(null);
                    setShowSeatForm((prev) => !prev);
                  }}
                  className="rounded-lg bg-neutral-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-neutral-800"
                >
                  {showSeatForm ? "Close Form" : "+ Add Seat"}
                </button>
              </div>

              {showSeatForm ? (
                <div className="rounded-xl border border-neutral-200 bg-white p-5">
                  <h3 className="mb-3 text-sm font-semibold text-neutral-900">
                    {editingSeat ? "Edit Seat" : "Create New Seat"}
                  </h3>
                  <SeatForm
                    initialSeat={editingSeat}
                    onSubmit={handleSaveSeat}
                    onCancel={() => {
                      setShowSeatForm(false);
                      setEditingSeat(null);
                    }}
                    submitting={savingSeat}
                  />
                </div>
              ) : null}

              {seats.length === 0 ? (
                <EmptyState
                  title="No seats added yet"
                  description="Add seats so students can browse and book them."
                />
              ) : (
                <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-neutral-200 bg-neutral-50 text-neutral-600">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Room &amp; Seat</th>
                        <th className="px-4 py-3 font-semibold">Type</th>
                        <th className="px-4 py-3 font-semibold">Rent / Deposit</th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100">
                      {seats.map((seat) => (
                        <tr key={seat.id}>
                          <td className="px-4 py-3 font-medium text-neutral-900">
                            Rm {seat.room_no} &middot; {seat.seat_label}
                          </td>
                          <td className="px-4 py-3 text-neutral-600">
                            {formatRoomType(seat.room_type)}
                          </td>
                          <td className="px-4 py-3">
                            BDT {Number(seat.monthly_rent).toLocaleString()} /{" "}
                            <span className="text-neutral-500">
                              +{Number(seat.advance_deposit).toLocaleString()}
                            </span>
                          </td>
                          <td className="px-4 py-3 capitalize">
                            <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 font-medium text-neutral-800">
                              {seat.status}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingSeat(seat);
                                  setShowSeatForm(true);
                                }}
                                className="rounded border border-neutral-300 px-2.5 py-1 font-medium text-neutral-800 hover:bg-neutral-50"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                disabled={Boolean(seat.has_active_booking)}
                                onClick={() => handleDeleteSeat(seat.id)}
                                className="rounded border border-red-200 px-2.5 py-1 font-medium text-red-700 hover:bg-red-50 disabled:opacity-40"
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-neutral-950">
                Incoming Student Bookings
              </h2>
              {bookings.length === 0 ? (
                <EmptyState
                  title="No bookings yet"
                  description="Paid student bookings for your hostel will appear here."
                />
              ) : (
                <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-neutral-200 bg-neutral-50 text-neutral-600">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Student</th>
                        <th className="px-4 py-3 font-semibold">Seat</th>
                        <th className="px-4 py-3 font-semibold">Move-in</th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100">
                      {bookings.map((b) => (
                        <tr key={b.id}>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-neutral-900">
                              {b.student_name}
                            </p>
                            <p className="text-neutral-500">
                              {b.student_mobile || b.student_email}
                              {b.institution ? ` · ${b.institution}` : ""}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            Rm {b.room_no} &middot; {b.seat_label}
                          </td>
                          <td className="px-4 py-3">
                            {String(b.move_in_date).slice(0, 10)}
                          </td>
                          <td className="px-4 py-3 capitalize">
                            <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 font-medium">
                              {b.status} ({b.payment_status})
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex gap-2">
                              {b.status === "paid" ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleBookingStatus(b.id, "approved")}
                                    className="rounded bg-teal-700 px-2.5 py-1 font-medium text-white hover:bg-teal-800"
                                  >
                                    Approve
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleBookingStatus(b.id, "rejected")}
                                    className="rounded border border-red-200 px-2.5 py-1 font-medium text-red-700 hover:bg-red-50"
                                  >
                                    Reject
                                  </button>
                                </>
                              ) : null}
                              {b.status === "approved" ? (
                                <button
                                  type="button"
                                  onClick={() => handleBookingStatus(b.id, "completed")}
                                  className="rounded border border-neutral-300 px-2.5 py-1 font-medium text-neutral-800 hover:bg-neutral-50"
                                >
                                  Mark Completed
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
      </div>
    </RoleGuard>
  );
}
