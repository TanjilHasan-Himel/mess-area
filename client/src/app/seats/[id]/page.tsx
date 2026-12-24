"use client";

import React, { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Heart,
  MapPin,
  Phone,
  ShieldCheck,
} from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Seat } from "@/types";
import {
  FALLBACK_ROOM_IMAGE,
  formatRoomType,
  resolveSafeImageUrl,
} from "@/lib/imageUrl";
import { getRoleTheme } from "@/lib/roleTheme";
import { LoadingState } from "@/components/ui/LoadingState";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { DatePickerCalendar } from "@/components/ui/DatePickerCalendar";

export default function SeatDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { user, studentProfile } = useAuth();
  const theme = getRoleTheme(user, studentProfile);

  const [seat, setSeat] = useState<Seat | null>(null);
  const [isFavorited, setIsFavorited] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [conflictMsg, setConflictMsg] = useState("");

  const [moveInDate, setMoveInDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 3);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  });
  const [studentNote, setStudentNote] = useState("");
  const [idempotencyKey] = useState(() =>
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `ma-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
  );
  const [submitting, setSubmitting] = useState(false);

  const loadSeat = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await apiFetch<{ seat: Seat }>(`/seats/${id}`);
      setSeat(data.seat);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load seat");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadSeat();
  }, [loadSeat]);

  useEffect(() => {
    if (user?.role !== "student") return;
    apiFetch<{ favoriteIds: string[] }>("/favorites")
      .then((res) => setIsFavorited((res.favoriteIds || []).includes(id)))
      .catch(() => {});
  }, [user, id]);

  const handleToggleFavorite = async () => {
    if (!user) {
      router.push(`/login?callbackUrl=${encodeURIComponent(`/seats/${id}`)}`);
      return;
    }
    const res = await apiFetch<{ favorited: boolean }>(
      `/favorites/${id}/toggle`,
      { method: "POST" }
    );
    setIsFavorited(res.favorited);
  };

  const handleBookAndPay = async (e: React.FormEvent) => {
    e.preventDefault();
    setConflictMsg("");
    setError("");

    if (!user) {
      router.push(`/login?callbackUrl=${encodeURIComponent(`/seats/${id}`)}`);
      return;
    }

    if (user.role !== "student") {
      setError("Only Student accounts can book seats.");
      return;
    }

    if (!user.onboardingCompleted) {
      router.push("/onboarding");
      return;
    }

    setSubmitting(true);
    try {
      const bookingRes = await apiFetch<{ booking: { id: string } }>(
        "/bookings",
        {
          method: "POST",
          body: JSON.stringify({
            seatId: id,
            moveInDate,
            studentNote,
            idempotencyKey,
          }),
        }
      );

      const checkoutRes = await apiFetch<{ gatewayUrl: string }>(
        "/payments/checkout",
        {
          method: "POST",
          body: JSON.stringify({ bookingId: bookingRes.booking.id }),
        }
      );

      window.location.href = checkoutRes.gatewayUrl;
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setConflictMsg(err.message);
        loadSeat();
      } else {
        setError(err instanceof Error ? err.message : "Booking failed");
      }
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingState label="Loading seat details..." />;
  if (error && !seat) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <ErrorBanner message={error} onRetry={loadSeat} />
      </div>
    );
  }
  if (!seat) return null;

  const totalDue =
    Number(seat.monthly_rent) + Number(seat.advance_deposit || 0);
  const imageSrc = resolveSafeImageUrl(seat.image_url || seat.hostel_image_url);
  const isHeld = Boolean(seat.active_hold_until);
  const genderLabel =
    seat.gender_type === "male"
      ? "Boys Residence"
      : seat.gender_type === "female"
      ? "Girls Residence"
      : "Co-ed Residence";

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* Top Breadcrumb + Save */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/seats"
          className="text-xs font-medium text-slate-600 hover:text-[#141413]"
        >
          &larr; Back to all seats
        </Link>
        {user?.role === "student" ? (
          <button
            type="button"
            onClick={handleToggleFavorite}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
          >
            <Heart
              className={`h-3.5 w-3.5 ${
                isFavorited ? "fill-rose-600 text-rose-600" : "text-slate-600"
              }`}
            />
            {isFavorited ? "Saved" : "Save seat"}
          </button>
        ) : null}
      </div>

      {/* Editorial Title */}
      <div className="mt-4">
        <h1 className="text-2xl font-bold tracking-tight text-[#141413] sm:text-3xl">
          {seat.hostel_name} &middot; {seat.seat_label}
        </h1>
        <div className="mt-1.5 flex flex-wrap items-center gap-3 text-sm text-slate-600">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-4 w-4 text-slate-400" />
            {seat.address} ({seat.area}, {seat.city})
          </span>
          <span>&middot;</span>
          <span className="font-medium text-[#141413]">{genderLabel}</span>
        </div>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-12">
        {/* Left: Photo & Details */}
        <div className="space-y-6 lg:col-span-7">
          <div className="overflow-hidden rounded-2xl bg-slate-100">
            <img
              src={imageSrc}
              alt={`${seat.hostel_name} - ${seat.seat_label}`}
              onError={(e) => {
                e.currentTarget.src = FALLBACK_ROOM_IMAGE;
              }}
              className="aspect-[16/10] w-full object-cover"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-[#f6f6f4] p-4 text-xs sm:grid-cols-4">
            <div>
              <p className="text-slate-500">Room &amp; Seat</p>
              <p className="mt-0.5 font-mono font-semibold text-[#141413]">
                Room {seat.room_no} &middot; {seat.seat_label}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Room Type</p>
              <p className="mt-0.5 font-semibold text-[#141413]">
                {formatRoomType(seat.room_type)}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Hostel Scale</p>
              <p className="mt-0.5 font-semibold text-[#141413] tabular-nums">
                {seat.total_rooms} rooms / {seat.mess_size} seats
              </p>
            </div>
            <div>
              <p className="text-slate-500">Manager Contact</p>
              <p className="mt-0.5 flex items-center gap-1 font-semibold text-[#141413]">
                <Phone className="h-3 w-3" /> {seat.contact_mobile}
              </p>
            </div>
          </div>

          {seat.hostel_description ? (
            <div className="border-t border-slate-200 pt-5">
              <h2 className="text-base font-bold text-[#141413]">
                About this residence
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">
                {seat.hostel_description}
              </p>
            </div>
          ) : null}

          <div className="border-t border-slate-200 pt-5">
            <h2 className="text-base font-bold text-[#141413]">
              What this hostel offers
            </h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {[...(seat.facilities || []), ...(seat.amenities || [])].map(
                (item, idx) => (
                  <span
                    key={`${item}-${idx}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
                  >
                    <CheckCircle2 className={`h-3.5 w-3.5 ${theme.accentText}`} />
                    {item}
                  </span>
                )
              )}
            </div>
          </div>
        </div>

        {/* Right: Sticky Reservation Card with Custom Calendar */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-baseline justify-between border-b border-slate-200 pb-4">
              <div className="tabular-nums">
                <span className="text-2xl font-bold text-[#141413]">
                  &#2547;{Number(seat.monthly_rent).toLocaleString()}
                </span>
                <span className="text-sm text-slate-500"> / month</span>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                  seat.status === "available"
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-slate-100 text-slate-800"
                }`}
              >
                {seat.status}
              </span>
            </div>

            <div className="mt-4 space-y-2 text-sm tabular-nums">
              <div className="flex justify-between text-slate-600">
                <span>First month rent</span>
                <span>&#2547;{Number(seat.monthly_rent).toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Advance security deposit</span>
                <span>
                  &#2547;{Number(seat.advance_deposit || 0).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2.5 font-bold text-[#141413]">
                <span>Total payable online</span>
                <span>&#2547;{totalDue.toLocaleString()}</span>
              </div>
            </div>

            {isHeld && seat.status === "available" ? (
              <div className="mt-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                <Clock className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="font-semibold">Checkout Hold Active</p>
                  <p>
                    Another student started checkout on this seat until{" "}
                    {new Date(seat.active_hold_until!).toLocaleTimeString()}. If
                    they do not complete payment, it unlocks automatically.
                  </p>
                </div>
              </div>
            ) : null}

            {conflictMsg ? (
              <div className="mt-4 flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="font-semibold">Seat Unavailable</p>
                  <p>{conflictMsg}</p>
                  <Link
                    href="/seats?availableOnly=true"
                    className="mt-1 inline-block font-semibold underline"
                  >
                    Browse other available seats &rarr;
                  </Link>
                </div>
              </div>
            ) : null}

            {error ? (
              <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                {error}
              </div>
            ) : null}

            <form onSubmit={handleBookAndPay} className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Move-in Date
                </label>
                <DatePickerCalendar
                  value={moveInDate}
                  onChange={setMoveInDate}
                  accentClass={theme.solidBg}
                />
              </div>

              <div>
                <label
                  htmlFor="seat-note"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Note for Hostel Manager (Optional)
                </label>
                <textarea
                  id="seat-note"
                  rows={2}
                  value={studentNote}
                  onChange={(e) => setStudentNote(e.target.value)}
                  placeholder="Arrival time, dietary preferences..."
                  className="w-full rounded-lg border border-slate-300 p-3 text-sm focus:border-slate-900 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || seat.status !== "available"}
                className={`h-12 w-full rounded-xl text-sm font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:bg-slate-300 ${theme.solidBg} ${theme.solidHoverBg}`}
              >
                {seat.status !== "available"
                  ? `Seat is ${seat.status}`
                  : submitting
                  ? "Redirecting to SSLCommerz..."
                  : user
                  ? "Reserve & Pay with SSLCommerz"
                  : "Log in to Reserve Seat"}
              </button>
            </form>

            <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
              <ShieldCheck className="h-3.5 w-3.5 text-slate-400" />
              10-minute checkout hold prevents concurrent double booking
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
