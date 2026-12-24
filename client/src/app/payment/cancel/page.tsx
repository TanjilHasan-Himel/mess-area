"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { XCircle } from "lucide-react";
import { LoadingState } from "@/components/ui/LoadingState";

function CancelContent() {
  const searchParams = useSearchParams();
  const status = searchParams.get("status") || "cancelled";
  const tranId = searchParams.get("tran_id") || "";

  return (
    <div className="mx-auto max-w-lg px-4 py-14">
      <div className="rounded-2xl border border-neutral-200 bg-white p-6 text-center sm:p-8">
        <XCircle className="mx-auto h-11 w-11 text-neutral-500" />
        <h1 className="mt-3 text-xl font-bold text-neutral-950 capitalize">
          Payment {status}
        </h1>
        <p className="mt-2 text-sm text-neutral-600">
          {tranId ? `Transaction ${tranId} was ${status}. ` : ""}
          The temporary seat hold was released. You can retry payment from your
          student dashboard or browse other seats.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            href="/dashboard/student"
            className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white"
          >
            My Bookings
          </Link>
          <Link
            href="/seats"
            className="rounded-lg border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-800"
          >
            Browse Seats
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function PaymentCancelPage() {
  return (
    <Suspense fallback={<LoadingState label="Loading status..." />}>
      <CancelContent />
    </Suspense>
  );
}
