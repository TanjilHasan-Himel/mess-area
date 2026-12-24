"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, Pencil, Printer, X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { getRoleTheme } from "@/lib/roleTheme";
import { Booking, Hostel, Seat } from "@/types";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { StatsCard, StatusChart } from "@/components/dashboard/StatsCard";
import { SeatForm } from "@/components/seats/SeatForm";
import { ImageUploadField } from "@/components/ui/ImageUploadField";
import { DashboardSkeleton } from "@/components/ui/LoadingState";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { formatRoomType } from "@/lib/imageUrl";

export default function ManagerDashboardPage() {
  const { user, refreshUser } = useAuth();
  const theme = getRoleTheme(user, null, undefined, "manager");
  const [hostel, setHostel] = useState<Hostel | null>(null);
  const [showEditHostel, setShowEditHostel] = useState(false);
  const [savingHostel, setSavingHostel] = useState(false);
  const [hostelForm, setHostelForm] = useState({
    name: "",
    description: "",
    imageUrl: "",
    city: "",
    area: "",
    address: "",
    contactMobile: "",
    contactEmail: "",
    genderType: "male" as "male" | "female" | "coed",
    totalRooms: "1",
    messSize: "1",
    facilitiesText: "",
  });
  const [seats, setSeats] = useState<Seat[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [summary, setSummary] = useState<Record<string, number | string>>({});
  const [chart, setChart] = useState<{ status: string; count: number }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showSeatForm, setShowSeatForm] = useState(false);
  const [editingSeat, setEditingSeat] = useState<Seat | null>(null);
  const [savingSeat, setSavingSeat] = useState(false);
  const [selectedStudentBooking, setSelectedStudentBooking] =
    useState<Booking | null>(null);
  const [reportMonth, setReportMonth] = useState(() =>
    new Date().toISOString().slice(0, 7)
  );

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
      setError(
        err instanceof Error ? err.message : "Failed to load manager data"
      );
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

  const handleDownloadMonthlyCsv = async () => {
    try {
      const token = localStorage.getItem("ma_token");
      const res = await fetch(
        `/api/bookings/manager/report?month=${encodeURIComponent(reportMonth)}`,
        {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          credentials: "include",
        }
      );
      if (!res.ok) throw new Error("Failed to download monthly report");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `messarea-report-${reportMonth}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Report download failed");
    }
  };

  return (
    <RoleGuard allowedRoles={["manager"]}>
      <div className="space-y-8">
        <div className={selectedStudentBooking ? "no-print space-y-8" : "space-y-8"}>
        <div className={`no-print flex flex-wrap items-center justify-between gap-3 rounded-xl p-6 text-white ${theme.gradientBg}`}>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-white/80">
              Hostel Manager Workspace
            </p>
            <h1 className="mt-1 text-2xl font-bold">
              {hostel ? hostel.name : "Your Hostel"}
            </h1>
            <p className="mt-0.5 text-xs text-white/85">
              {hostel
                ? `${hostel.area}, ${hostel.city} · ${hostel.address}`
                : "Manage your seats and incoming student bookings."}
            </p>
          </div>
          {hostel ? (
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold capitalize">
                Status: {hostel.verification_status}
              </span>
              <button
                type="button"
                onClick={() => {
                  setHostelForm({
                    name: hostel.name,
                    description: hostel.description || "",
                    imageUrl: hostel.image_url,
                    city: hostel.city,
                    area: hostel.area,
                    address: hostel.address,
                    contactMobile: hostel.contact_mobile,
                    contactEmail: hostel.contact_email,
                    genderType: hostel.gender_type,
                    totalRooms: String(hostel.total_rooms),
                    messSize: String(hostel.mess_size),
                    facilitiesText: (hostel.facilities || []).join(", "),
                  });
                  setShowEditHostel(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-[#141413] hover:bg-slate-100"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit Hostel
              </button>
            </div>
          ) : null}
        </div>

        {hostel?.verification_status === "pending" ? (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
            Your hostel is pending admin verification. You can add seats now,
            and they will go live as soon as an admin verifies your hostel.
          </div>
        ) : null}

        {error ? <ErrorBanner message={error} onRetry={loadData} /> : null}

        {loading ? (
          <DashboardSkeleton />
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatsCard label="Total Seats" value={summary.total_seats ?? 0} />
              <StatsCard
                label="Available Seats"
                value={summary.available_seats ?? 0}
              />
              <StatsCard
                label="Awaiting Approval"
                value={summary.awaiting_approval ?? 0}
              />
              <StatsCard
                label="Verified Revenue"
                value={`৳${Number(summary.verified_revenue || 0).toLocaleString()}`}
              />
            </div>

            <StatusChart title="Seat Occupancy Breakdown" items={chart} />

            {/* Seats CRUD */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-[#141413]">My Seats</h2>
                <button
                  type="button"
                  onClick={() => {
                    setEditingSeat(null);
                    setShowSeatForm((prev) => !prev);
                  }}
                  className={`rounded-md px-3.5 py-2 text-xs font-semibold text-white ${theme.solidBg} ${theme.solidHoverBg}`}
                >
                  {showSeatForm ? "Close Form" : "+ Add Seat"}
                </button>
              </div>

              {showSeatForm ? (
                <div className="rounded-lg border border-slate-200 bg-white p-5">
                  <h3 className="mb-3 text-sm font-semibold text-[#141413]">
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
                <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-[#f6f6f4] text-slate-600">
                      <tr>
                        <th className="px-4 py-3 font-semibold">
                          Room &amp; Seat
                        </th>
                        <th className="px-4 py-3 font-semibold">Type</th>
                        <th className="px-4 py-3 font-semibold">
                          Rent / Deposit
                        </th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {seats.map((seat) => (
                        <tr key={seat.id}>
                          <td className="px-4 py-3 font-mono font-medium text-[#141413]">
                            Room {seat.room_no} &middot; {seat.seat_label}
                          </td>
                          <td className="px-4 py-3 text-slate-600">
                            {formatRoomType(seat.room_type)}
                          </td>
                          <td className="px-4 py-3 tabular-nums">
                            ৳{Number(seat.monthly_rent).toLocaleString()} /{" "}
                            <span className="text-slate-500">
                              +৳{Number(seat.advance_deposit).toLocaleString()}
                            </span>
                          </td>
                          <td className="px-4 py-3 capitalize">
                            <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-800">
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
                                className="rounded border border-slate-300 px-2.5 py-1 font-medium text-slate-800 hover:bg-slate-50"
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

            {/* Incoming Student Bookings + Monthly CSV Export */}
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-[#141413]">
                  Incoming Student Bookings
                </h2>
                <div className="flex items-center gap-2">
                  <input
                    type="month"
                    value={reportMonth}
                    onChange={(e) => setReportMonth(e.target.value)}
                    aria-label="Report month"
                    className="h-9 rounded-md border border-slate-300 bg-white px-2.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleDownloadMonthlyCsv}
                    className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    <Download className="h-3.5 w-3.5 text-[#0f766e]" />
                    Monthly CSV
                  </button>
                </div>
              </div>

              {bookings.length === 0 ? (
                <EmptyState
                  title="No bookings yet"
                  description="Student bookings for your hostel will appear here."
                />
              ) : (
                <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-[#f6f6f4] text-slate-600">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Student</th>
                        <th className="px-4 py-3 font-semibold">Seat</th>
                        <th className="px-4 py-3 font-semibold">Move-in</th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {bookings.map((b) => (
                        <tr key={b.id}>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[#141413]">
                              {b.student_name}
                            </p>
                            <p className="text-slate-500">
                              {b.student_mobile || b.student_email}
                              {b.institution ? ` · ${b.institution}` : ""}
                            </p>
                          </td>
                          <td className="px-4 py-3 font-mono">
                            Room {b.room_no} &middot; {b.seat_label}
                          </td>
                          <td className="px-4 py-3 tabular-nums">
                            {String(b.move_in_date).slice(0, 10)}
                          </td>
                          <td className="px-4 py-3 capitalize">
                            <span className="rounded bg-slate-100 px-2 py-0.5 font-medium">
                              {b.status} ({b.payment_status})
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => setSelectedStudentBooking(b)}
                                className="rounded border border-emerald-300 bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-800 hover:bg-emerald-100"
                              >
                                Admission Form
                              </button>
                              {b.status === "paid" ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleBookingStatus(b.id, "approved")
                                    }
                                    className={`rounded px-2.5 py-1 font-medium text-white ${theme.solidBg} ${theme.solidHoverBg}`}
                                  >
                                    Approve
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleBookingStatus(b.id, "rejected")
                                    }
                                    className="rounded border border-red-200 px-2.5 py-1 font-medium text-red-700 hover:bg-red-50"
                                  >
                                    Reject
                                  </button>
                                </>
                              ) : null}
                              {b.status === "approved" ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleBookingStatus(b.id, "completed")
                                  }
                                  className="rounded border border-slate-300 px-2.5 py-1 font-medium text-slate-800 hover:bg-slate-50"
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

        {/* Student Admission & Verification Form Modal (A4 Printable with Photo) */}
        {selectedStudentBooking ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4 print:static print:block print:bg-white print:p-0">
            <div className="print-only-sheet w-full max-w-2xl rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
              <div className="no-print flex items-center justify-between border-b border-slate-200 pb-3">
                <h3 className="text-base font-bold text-[#141413]">
                  Student Admission &amp; Verification Form
                </h3>
                <button
                  type="button"
                  onClick={() => setSelectedStudentBooking(null)}
                  className="rounded p-1 text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-4 space-y-6">
                <div className="flex items-center justify-between border-b-2 border-slate-900 pb-4">
                  <div className="flex items-center gap-3">
                    <img
                      src="/images/messarea-logo.jpg"
                      alt="messArea"
                      className="h-12 w-12 object-contain"
                    />
                    <div>
                      <p className="text-base font-bold text-[#141413]">
                        {hostel?.name || "messArea Residence"}
                      </p>
                      <p className="text-xs text-slate-600">
                        {hostel ? `${hostel.address} (${hostel.area}, ${hostel.city})` : "Official Resident Admission Form"}
                      </p>
                    </div>
                  </div>
                  <div className="text-right text-[11px] text-slate-500">
                    <p className="font-semibold uppercase text-[#141413]">Admission Form</p>
                    <p className="font-mono">ID: {selectedStudentBooking.id.slice(0, 8)}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
                  <div className="flex items-center gap-4">
                    {selectedStudentBooking.student_avatar_url ? (
                      <img
                        src={selectedStudentBooking.student_avatar_url}
                        alt={selectedStudentBooking.student_name || "Student"}
                        className="h-24 w-24 rounded-lg border border-slate-300 object-cover"
                      />
                    ) : (
                      <div className="flex h-24 w-24 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-xs font-semibold text-slate-400">
                        No Photo
                      </div>
                    )}
                    <div>
                      <h4 className="text-lg font-bold text-[#141413]">
                        {selectedStudentBooking.student_name}
                      </h4>
                      <p className="text-xs text-slate-600">
                        {selectedStudentBooking.institution || "Institution N/A"}
                      </p>
                      <p className="mt-1 text-xs capitalize text-slate-500">
                        Gender: {selectedStudentBooking.student_gender || "N/A"}
                      </p>
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-[#f6f6f4] px-4 py-2.5 text-left text-xs sm:text-right">
                    <p className="font-mono font-bold text-[#141413]">
                      Room {selectedStudentBooking.room_no} &middot;{" "}
                      {selectedStudentBooking.seat_label}
                    </p>
                    <p className="mt-0.5 text-slate-600">
                      Move-in:{" "}
                      {String(selectedStudentBooking.move_in_date).slice(0, 10)}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                      Tran: {selectedStudentBooking.tran_id || "Pending"}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                  <div>
                    <p className="text-slate-500">Student Mobile</p>
                    <p className="font-semibold text-[#141413]">
                      {selectedStudentBooking.student_mobile || "N/A"}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Student Email</p>
                    <p className="font-semibold text-[#141413]">
                      {selectedStudentBooking.student_email}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Father&apos;s Name</p>
                    <p className="font-semibold text-[#141413]">
                      {selectedStudentBooking.father_name || "N/A"}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Mother&apos;s Name</p>
                    <p className="font-semibold text-[#141413]">
                      {selectedStudentBooking.mother_name || "N/A"}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Guardian Mobile</p>
                    <p className="font-semibold text-[#141413]">
                      {selectedStudentBooking.guardian_mobile || "N/A"}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Amount Paid / Due</p>
                    <p className="font-semibold text-[#141413] tabular-nums">
                      &#2547;
                      {Number(
                        selectedStudentBooking.booking_amount
                      ).toLocaleString()}{" "}
                      ({selectedStudentBooking.payment_status})
                    </p>
                  </div>
                  <div className="sm:col-span-2">
                    <p className="text-slate-500">Present Address</p>
                    <p className="font-semibold text-[#141413]">
                      {selectedStudentBooking.present_address || "N/A"}
                    </p>
                  </div>
                  <div className="sm:col-span-2">
                    <p className="text-slate-500">Permanent Address</p>
                    <p className="font-semibold text-[#141413]">
                      {selectedStudentBooking.permanent_address || "N/A"}
                    </p>
                  </div>
                  {selectedStudentBooking.student_note ? (
                    <div className="sm:col-span-2">
                      <p className="text-slate-500">Student Note</p>
                      <p className="rounded bg-[#f6f6f4] p-2 text-[#141413]">
                        {selectedStudentBooking.student_note}
                      </p>
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="hidden grid-cols-2 gap-12 pt-12 text-xs text-slate-600 print:grid">
                <div className="border-t border-slate-400 pt-2 text-center">
                  Student Signature &amp; Date
                </div>
                <div className="border-t border-slate-400 pt-2 text-center">
                  Hostel Manager Signature &amp; Seal
                </div>
              </div>

              <div className="no-print mt-6 flex justify-end gap-2 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold text-white ${theme.solidBg} ${theme.solidHoverBg}`}
                >
                  <Printer className="h-4 w-4" />
                  Print / Save A4 PDF
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {showEditHostel ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
            <div className="w-full max-w-2xl rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <h3 className="text-base font-bold text-[#141413]">
                  Edit Hostel Profile
                </h3>
                <button
                  type="button"
                  onClick={() => setShowEditHostel(false)}
                  className="rounded p-1 text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setSavingHostel(true);
                  setError("");
                  try {
                    const facilities = hostelForm.facilitiesText
                      .split(",")
                      .map((s) => s.trim())
                      .filter(Boolean);
                    await apiFetch("/hostels/mine", {
                      method: "PATCH",
                      body: JSON.stringify({
                        name: hostelForm.name,
                        description: hostelForm.description,
                        imageUrl: hostelForm.imageUrl,
                        city: hostelForm.city,
                        area: hostelForm.area,
                        address: hostelForm.address,
                        contactMobile: hostelForm.contactMobile,
                        contactEmail: hostelForm.contactEmail,
                        genderType: hostelForm.genderType,
                        totalRooms: Number(hostelForm.totalRooms),
                        messSize: Number(hostelForm.messSize),
                        facilities,
                      }),
                    });
                    await refreshUser();
                    await loadData();
                    setShowEditHostel(false);
                  } catch (err) {
                    setError(
                      err instanceof Error ? err.message : "Failed to update hostel"
                    );
                  } finally {
                    setSavingHostel(false);
                  }
                }}
                className="mt-4 space-y-4"
              >
                <ImageUploadField
                  label="Hostel Cover Photo"
                  value={hostelForm.imageUrl}
                  onChange={(url) =>
                    setHostelForm({ ...hostelForm, imageUrl: url })
                  }
                  allowUrlPaste={false}
                />

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Hostel Name *
                    </label>
                    <input
                      type="text"
                      value={hostelForm.name}
                      onChange={(e) =>
                        setHostelForm({ ...hostelForm, name: e.target.value })
                      }
                      className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3 text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Resident Type *
                    </label>
                    <select
                      value={hostelForm.genderType}
                      onChange={(e) =>
                        setHostelForm({
                          ...hostelForm,
                          genderType: e.target.value as
                            | "male"
                            | "female"
                            | "coed",
                        })
                      }
                      className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                    >
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="coed">Co-ed</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      City *
                    </label>
                    <input
                      type="text"
                      value={hostelForm.city}
                      onChange={(e) =>
                        setHostelForm({ ...hostelForm, city: e.target.value })
                      }
                      className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3 text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Area *
                    </label>
                    <input
                      type="text"
                      value={hostelForm.area}
                      onChange={(e) =>
                        setHostelForm({ ...hostelForm, area: e.target.value })
                      }
                      className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3 text-sm"
                      required
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700">
                      Address *
                    </label>
                    <input
                      type="text"
                      value={hostelForm.address}
                      onChange={(e) =>
                        setHostelForm({ ...hostelForm, address: e.target.value })
                      }
                      className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3 text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Contact Mobile *
                    </label>
                    <input
                      type="tel"
                      value={hostelForm.contactMobile}
                      onChange={(e) =>
                        setHostelForm({
                          ...hostelForm,
                          contactMobile: e.target.value,
                        })
                      }
                      className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3 text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Contact Email *
                    </label>
                    <input
                      type="email"
                      value={hostelForm.contactEmail}
                      onChange={(e) =>
                        setHostelForm({
                          ...hostelForm,
                          contactEmail: e.target.value,
                        })
                      }
                      className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3 text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Total Rooms *
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={hostelForm.totalRooms}
                      onChange={(e) =>
                        setHostelForm({
                          ...hostelForm,
                          totalRooms: e.target.value,
                        })
                      }
                      className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3 text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Mess Capacity *
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={hostelForm.messSize}
                      onChange={(e) =>
                        setHostelForm({
                          ...hostelForm,
                          messSize: e.target.value,
                        })
                      }
                      className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3 text-sm"
                      required
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700">
                      Facilities (comma separated) *
                    </label>
                    <input
                      type="text"
                      value={hostelForm.facilitiesText}
                      onChange={(e) =>
                        setHostelForm({
                          ...hostelForm,
                          facilitiesText: e.target.value,
                        })
                      }
                      className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3 text-sm"
                      required
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700">
                      Description *
                    </label>
                    <textarea
                      rows={3}
                      value={hostelForm.description}
                      onChange={(e) =>
                        setHostelForm({
                          ...hostelForm,
                          description: e.target.value,
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-sm"
                      required
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 border-t border-slate-200 pt-3">
                  <button
                    type="button"
                    onClick={() => setShowEditHostel(false)}
                    className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingHostel}
                    className={`rounded-lg px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 ${theme.solidBg} ${theme.solidHoverBg}`}
                  >
                    {savingHostel ? "Saving..." : "Save Hostel"}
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
