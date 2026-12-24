"use client";

import { Printer, X } from "lucide-react";
import { Booking } from "@/types";
import { formatRoomType } from "@/lib/imageUrl";

export function ReceiptModal({
  booking,
  studentName,
  onClose,
}: {
  booking: Booking;
  studentName: string;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 print:static print:block print:bg-white print:p-0">
      <div className="print-only-sheet w-full max-w-lg rounded-2xl border border-neutral-200 bg-white p-6">
        <div className="no-print flex items-center justify-between border-b border-neutral-200 pb-3">
          <h3 className="text-base font-semibold text-neutral-900">
            Booking Payment Receipt
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close receipt"
            className="rounded-lg p-1 text-neutral-500 hover:bg-neutral-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-lg font-bold text-neutral-950">messArea</p>
              <p className="text-xs text-neutral-500">Official Seat Booking Receipt</p>
            </div>
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold uppercase text-emerald-800">
              {booking.payment_status}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-xs">
            <div>
              <p className="text-neutral-500">Student</p>
              <p className="font-semibold text-neutral-900">{studentName}</p>
            </div>
            <div>
              <p className="text-neutral-500">Transaction ID</p>
              <p className="font-mono font-semibold text-neutral-900">
                {booking.tran_id || "N/A"}
              </p>
            </div>
            <div>
              <p className="text-neutral-500">Hostel / Mess</p>
              <p className="font-semibold text-neutral-900">{booking.hostel_name}</p>
            </div>
            <div>
              <p className="text-neutral-500">Seat &amp; Room</p>
              <p className="font-semibold text-neutral-900">
                Rm {booking.room_no} &middot; {booking.seat_label} (
                {formatRoomType(booking.room_type)})
              </p>
            </div>
            <div>
              <p className="text-neutral-500">Move-in Date</p>
              <p className="font-semibold text-neutral-900">
                {String(booking.move_in_date).slice(0, 10)}
              </p>
            </div>
            <div>
              <p className="text-neutral-500">Booking Status</p>
              <p className="font-semibold capitalize text-neutral-900">
                {booking.status}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-neutral-200 pt-3">
            <span className="font-medium text-neutral-700">Total Paid (BDT)</span>
            <span className="text-lg font-bold text-neutral-950">
              BDT {Number(booking.booking_amount).toLocaleString()}
            </span>
          </div>
        </div>

        <div className="no-print mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800"
          >
            <Printer className="h-4 w-4" />
            Print / Save PDF
          </button>
        </div>
      </div>
    </div>
  );
}
