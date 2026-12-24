"use client";

import React, { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, Clock, MapPin, Phone } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Seat } from "@/types";
import {
  FALLBACK_ROOM_IMAGE,
  formatRoomType,
  resolveSafeImageUrl,
} from "@/lib/imageUrl";
import { LoadingState } from "@/components/ui/LoadingState";
import { ErrorBanner } from "@/components/ui/ErrorBanner";

export default function SeatDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { user } = useAuth();

  const [seat, setSeat] = useState<Seat | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [conflictMsg, setConflictMsg] = useState("");

  const [moveInDate, setMoveInDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 3);
    return d.toISOString().slice(0, 10);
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
      router.push("/onboarding/student");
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

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <Link
        href="/seats"
        className="text-xs font-medium text-neutral-600 hover:text-neutral-950"
      >
        &larr; Back to all seats
      </Link>

      <div className="mt-4 grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
            <img
              src={imageSrc}
              alt={`${seat.hostel_name} - ${seat.seat_label}`}
              onError={(e) => {
                e.currentTarget.src = FALLBACK_ROOM_IMAGE;
              }}
              className="aspect-[16/10] w-full object-cover"
            />
          </div>

          <div className="rounded-2xl border border-neutral-200 bg-white p-6">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h1 className="text-2xl font-bold text-neutral-950">
                  {seat.hostel_name}
                </h1>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-neutral-600">
                  <MapPin className="h-4 w-4 text-neutral-400" />
                  {seat.address} ({seat.area}, {seat.city})
                </p>
              </div>
              <span className="rounded-full bg-neutral-100 px-3 py-1 text-xs font-semibold capitalize text-neutral-800">
                {seat.gender_type} Residence
              </span>
            </div>

            {seat.hostel_description ? (
              <p className="mt-4 text-sm leading-relaxed text-neutral-700">
                {seat.hostel_description}
              </p>
            ) : null}

            <div className="mt-6 grid grid-cols-2 gap-3 rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-xs sm:grid-cols-4">
              <div>
                <p className="text-neutral-500">Room &amp; Seat</p>
                <p className="font-semibold text-neutral-900">
                  Rm {seat.room_no} &middot; {seat.seat_label}
                </p>
              </div>
              <div>
                <p className="text-neutral-500">Room Type</p>
                <p className="font-semibold text-neutral-900">
                  {formatRoomType(seat.room_type)}
                </p>
              </div>
              <div>
                <p className="text-neutral-500">Hostel Scale</p>
                <p className="font-semibold text-neutral-900">
                  {seat.total_rooms} rooms / {seat.mess_size} seats
                </p>
              </div>
              <div>
                <p className="text-neutral-500">Manager Contact</p>
                <p className="flex items-center gap-1 font-semibold text-neutral-900">
                  <Phone className="h-3 w-3" /> {seat.contact_mobile}
                </p>
              </div>
            </div>

            <div className="mt-6">
              <h2 className="text-sm font-semibold text-neutral-900">
                Hostel Facilities &amp; Seat Amenities
              </h2>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {[...(seat.facilities || []), ...(seat.amenities || [])].map(
                  (item, idx) => (
                    <span
                      key={`${item}-${idx}`}
                      className="inline-flex items-center gap-1 rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1 text-xs text-neutral-700"
                    >
                      <CheckCircle2 className="h-3 w-3 text-teal-700" />
                      {item}
                    </span>
                  )
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="sticky top-24 rounded-2xl border border-neutral-200 bg-white p-6">
            <div className="flex items-baseline justify-between border-b border-neutral-200 pb-4">
              <div>
                <span className="text-2xl font-bold text-neutral-950">
                  BDT {Number(seat.monthly_rent).toLocaleString()}
                </span>
                <span className="text-sm text-neutral-500"> / month</span>
              </div>
              <span className="rounded-full bg-neutral-100 px-2.5 py-1 text-xs font-medium capitalize text-neutral-800">
                {seat.status}
              </span>
            </div>

            <div className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between text-neutral-600">
                <span>First month rent</span>
                <span>BDT {Number(seat.monthly_rent).toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-neutral-600">
                <span>Advance security deposit</span>
                <span>BDT {Number(seat.advance_deposit || 0).toLocaleString()}</span>
              </div>
              <div className="flex justify-between border-t border-neutral-200 pt-2 font-semibold text-neutral-950">
                <span>Total payable online</span>
                <span>BDT {totalDue.toLocaleString()}</span>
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
                <label className="block text-xs font-medium text-neutral-700">
                  Move-in Date
                </label>
                <input
                  type="date"
                  value={moveInDate}
                  min={new Date().toISOString().slice(0, 10)}
                  onChange={(e) => setMoveInDate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700">
                  Note for Hostel Manager (Optional)
                </label>
                <textarea
                  rows={2}
                  value={studentNote}
                  onChange={(e) => setStudentNote(e.target.value)}
                  placeholder="Arrival time, dietary preferences..."
                  className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || seat.status !== "available"}
                className="w-full rounded-lg bg-teal-700 py-3 text-sm font-semibold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-neutral-300"
              >
                {seat.status !== "available"
                  ? `Seat is ${seat.status}`
                  : submitting
                  ? "Redirecting to SSLCommerz..."
                  : user
                  ? "Book & Pay with SSLCommerz"
                  : "Log in to Book This Seat"}
              </button>
            </form>

            <p className="mt-3 text-center text-[11px] text-neutral-500">
              10-minute checkout hold protects against concurrent double
              booking.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
