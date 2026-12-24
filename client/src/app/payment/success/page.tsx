"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { LoadingState } from "@/components/ui/LoadingState";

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

  useEffect(() => {
    if (!tranId) return;
    apiFetch<{ receipt: ReceiptInfo }>(`/payments/receipt/${encodeURIComponent(tranId)}`)
      .then((res) => setReceipt(res.receipt))
      .catch(() => {});
  }, [tranId]);

  if (status === "conflict") {
    return (
      <div className="mx-auto max-w-lg px-4 py-14">
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-6 text-center">
          <AlertTriangle className="mx-auto h-10 w-10 text-amber-700" />
          <h1 className="mt-3 text-xl font-bold text-amber-950">
            Seat Taken During Concurrent Checkout
          </h1>
          <p className="mt-2 text-sm text-amber-900">
            Another student completed payment for this seat moments earlier. To
            prevent double booking, your payment ({tranId}) has been flagged as{" "}
            <strong>refund pending</strong>.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href="/seats?availableOnly=true"
              className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white"
            >
              Choose Another Seat
            </Link>
            <Link
              href="/dashboard/student"
              className="rounded-lg border border-amber-400 bg-white px-4 py-2 text-sm font-medium text-amber-900"
            >
              View Booking Status
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (status !== "verified") {
    return (
      <div className="mx-auto max-w-lg px-4 py-14">
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
          <XCircle className="mx-auto h-10 w-10 text-red-600" />
          <h1 className="mt-3 text-xl font-bold text-red-950">
            Payment Could Not Be Verified
          </h1>
          <p className="mt-2 text-sm text-red-800">
            Transaction {tranId || "unknown"} could not be confirmed by the
            server. Your seat was not charged/reserved.
          </p>
          <Link
            href="/dashboard/student"
            className="mt-6 inline-block rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-14">
      <div className="rounded-2xl border border-neutral-200 bg-white p-6 text-center sm:p-8">
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
        <h1 className="mt-3 text-2xl font-bold text-neutral-950">
          Payment Verified &amp; Seat Reserved
        </h1>
        <p className="mt-2 text-sm text-neutral-600">
          Your SSLCommerz payment was verified on the server. The hostel manager
          has been notified to approve your move-in.
        </p>

        <div className="mt-6 space-y-2 rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-left text-xs">
          <div className="flex justify-between">
            <span className="text-neutral-500">Transaction ID</span>
            <span className="font-mono font-semibold text-neutral-900">
              {tranId}
            </span>
          </div>
          {receipt ? (
            <>
              <div className="flex justify-between">
                <span className="text-neutral-500">Hostel</span>
                <span className="font-semibold text-neutral-900">
                  {receipt.hostel_name}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Seat</span>
                <span className="font-semibold text-neutral-900">
                  Rm {receipt.room_no} &middot; {receipt.seat_label}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Amount Paid</span>
                <span className="font-semibold text-neutral-900">
                  {receipt.currency} {Number(receipt.amount).toLocaleString()}
                </span>
              </div>
            </>
          ) : null}
        </div>

        <div className="mt-6 flex justify-center gap-3">
          <Link
            href="/dashboard/student"
            className="rounded-lg bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-neutral-800"
          >
            Go to My Bookings
          </Link>
          <Link
            href="/seats"
            className="rounded-lg border border-neutral-300 px-5 py-2.5 text-sm font-medium text-neutral-800 hover:bg-neutral-50"
          >
            Browse More
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={<LoadingState label="Confirming payment..." />}>
      <SuccessContent />
    </Suspense>
  );
}
