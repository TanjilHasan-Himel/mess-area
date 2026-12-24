"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Printer,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { TopProgressBar } from "@/components/ui/TopProgressBar";

interface ReceiptInfo {
  tran_id: string;
  val_id: string | null;
  amount: string;
  currency: string;
  status: string;
  hostel_name: string;
  room_no: string;
  seat_label: string;
  move_in_date: string;
}

function SuccessContent() {
  const searchParams = useSearchParams();
  const status = searchParams.get("status") || "";
  const tranId = searchParams.get("tran_id") || "";
  const [receipt, setReceipt] = useState<ReceiptInfo | null>(null);
  const [loading, setLoading] = useState(Boolean(tranId));

  useEffect(() => {
    if (!tranId) return;
    setLoading(true);
    apiFetch<{ receipt: ReceiptInfo }>(
      `/payments/receipt/${encodeURIComponent(tranId)}`
    )
      .then((res) => setReceipt(res.receipt))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [tranId]);

  if (status === "conflict") {
    return (
      <div className="mx-auto max-w-lg px-4 py-14">
        <div className="animate-fade-up overflow-hidden rounded-2xl border border-amber-200 bg-white shadow-sm">
          <div className="bg-amber-50 px-6 py-7 text-center border-b border-amber-200">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-700">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <h1 className="mt-3 text-xl font-bold text-amber-950">
              Seat Already Taken
            </h1>
            <p className="mt-1.5 text-sm text-amber-900">
              Another student finished payment moments earlier. To avoid a
              double booking, your transaction has been flagged for refund.
            </p>
          </div>
          <div className="p-6">
            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3 text-xs">
              <span className="text-slate-500">Transaction ID</span>
              <span className="font-mono font-semibold text-slate-900">
                {tranId || "N/A"}
              </span>
            </div>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href="/seats?availableOnly=true"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#141413] px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Choose another seat
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/dashboard/student"
                className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                My Bookings
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (status !== "verified") {
    return (
      <div className="mx-auto max-w-lg px-4 py-14">
        <div className="animate-fade-up overflow-hidden rounded-2xl border border-red-200 bg-white shadow-sm">
          <div className="border-b border-red-200 bg-red-50 px-6 py-7 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
              <XCircle className="h-6 w-6" />
            </div>
            <h1 className="mt-3 text-xl font-bold text-red-950">
              Payment Not Verified
            </h1>
            <p className="mt-1.5 text-sm text-red-800">
              We could not confirm this transaction. No seat was reserved.
            </p>
          </div>
          <div className="p-6 text-center">
            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3 text-xs">
              <span className="text-slate-500">Transaction ID</span>
              <span className="font-mono font-semibold text-slate-900">
                {tranId || "Unknown"}
              </span>
            </div>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href="/dashboard/student"
                className="rounded-lg bg-[#141413] px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Back to Dashboard
              </Link>
              <Link
                href="/seats"
                className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                Explore Seats
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:py-14">
      <div className="print-only-sheet animate-fade-up overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm print:rounded-none print:border-0 print:shadow-none">
        {/* Top Confirmation Banner */}
        <div className="bg-emerald-700 px-6 py-7 text-white sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/15 ring-1 ring-white/30">
                <CheckCircle2 className="h-7 w-7 text-white" />
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-100">
                  Booking Confirmed
                </p>
                <h1 className="text-2xl font-bold tracking-tight">
                  Payment Successful
                </h1>
              </div>
            </div>
            {receipt ? (
              <div className="rounded-xl bg-white/15 px-4 py-2 text-right ring-1 ring-white/25">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-100">
                  Total Paid
                </p>
                <p className="text-xl font-extrabold tabular-nums">
                  ৳{Number(receipt.amount).toLocaleString()}
                </p>
              </div>
            ) : null}
          </div>

          {/* Real 3-step booking status track */}
          <div className="mt-6 grid grid-cols-3 gap-2 border-t border-white/15 pt-5 text-[11px]">
            <div className="flex items-center gap-2 font-medium text-white">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-emerald-700">
                <Check className="h-3 w-3" />
              </span>
              <span>Seat Held</span>
            </div>
            <div className="flex items-center gap-2 font-medium text-white">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-emerald-700">
                <Check className="h-3 w-3" />
              </span>
              <span>Paid &amp; Verified</span>
            </div>
            <div className="flex items-center gap-2 font-medium text-emerald-100">
              <span className="flex h-5 w-5 items-center justify-center rounded-full border border-emerald-200 text-[10px]">
                3
              </span>
              <span>Hostel Approval</span>
            </div>
          </div>
        </div>

        <TopProgressBar active={loading} barClass="bg-emerald-600" />

        {/* Structured Receipt Details */}
        <div className="p-6 sm:p-8">
          <div className="flex items-center justify-between border-b border-slate-200 pb-4">
            <div className="flex items-center gap-2.5">
              <img
                src="/images/messarea-logo.jpg"
                alt="messArea"
                className="h-9 w-9 rounded-md border border-slate-200 object-contain"
              />
              <div>
                <p className="text-sm font-bold text-[#141413]">messArea</p>
                <p className="text-[11px] text-slate-500">
                  Official Seat Reservation Receipt
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
              <ShieldCheck className="h-3.5 w-3.5" />
              Paid
            </span>
          </div>

          <div className="mt-5 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50/70">
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs sm:text-sm">
              <span className="text-slate-500">Transaction ID</span>
              <span className="font-mono font-semibold text-[#141413]">
                {tranId}
              </span>
            </div>

            {receipt ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs sm:text-sm">
                  <span className="inline-flex items-center gap-1.5 text-slate-500">
                    <Building2 className="h-3.5 w-3.5" />
                    Hostel / Mess
                  </span>
                  <span className="font-semibold text-[#141413]">
                    {receipt.hostel_name}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs sm:text-sm">
                  <span className="text-slate-500">Room &amp; Seat</span>
                  <span className="font-semibold text-[#141413]">
                    Room {receipt.room_no} &middot; {receipt.seat_label}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs sm:text-sm">
                  <span className="inline-flex items-center gap-1.5 text-slate-500">
                    <Calendar className="h-3.5 w-3.5" />
                    Move-in Date
                  </span>
                  <span className="font-semibold text-[#141413]">
                    {String(receipt.move_in_date).slice(0, 10)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 bg-white px-4 py-3.5 text-sm">
                  <span className="font-bold text-[#141413]">Amount Paid</span>
                  <span className="text-base font-extrabold text-emerald-700 tabular-nums">
                    {receipt.currency} {Number(receipt.amount).toLocaleString()}
                  </span>
                </div>
              </>
            ) : (
              <div className="px-4 py-4 text-center text-xs text-slate-500">
                {loading
                  ? "Loading receipt details..."
                  : "Receipt details saved in your bookings."}
              </div>
            )}
          </div>

          <p className="mt-4 text-xs leading-relaxed text-slate-600">
            Your hostel manager has been notified to review and approve your
            move-in. You can download or print this receipt anytime from{" "}
            <span className="font-medium text-[#141413]">My Bookings</span>.
          </p>

          <div className="no-print mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              <Printer className="h-4 w-4" />
              Print / Save PDF
            </button>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href="/seats"
                className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                Explore Seats
              </Link>
              <Link
                href="/dashboard/student"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f766e] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#115e59]"
              >
                Go to My Bookings
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh]">
          <TopProgressBar active barClass="bg-emerald-600" />
        </div>
      }
    >
      <SuccessContent />
    </Suspense>
  );
}
