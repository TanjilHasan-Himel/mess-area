"use client";

import { CheckCircle2, Printer, X } from "lucide-react";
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
  const isPaid = booking.payment_status === "paid";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[1px] print:static print:block print:bg-white print:p-0"
      onClick={onClose}
    >
      <div
        className="print-only-sheet animate-fade-up w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl print:rounded-none print:border-0 print:shadow-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Screen Modal Bar */}
        <div className="no-print flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">
            Payment Receipt
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close receipt"
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-200 hover:text-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Printable A4 Receipt Content */}
        <div className="p-6 sm:p-8 print:p-2">
          <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-5">
            <div className="flex items-center gap-3">
              <img
                src="/images/messarea-logo.jpg"
                alt="messArea"
                className="h-12 w-12 rounded-lg border border-slate-200 object-contain"
              />
              <div>
                <h2 className="text-lg font-bold tracking-tight text-[#141413]">
                  messArea
                </h2>
                <p className="text-xs text-slate-500">
                  Official Seat Booking Receipt
                </p>
              </div>
            </div>
            <div className="text-right">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wide ${
                  isPaid
                    ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                    : "bg-amber-50 text-amber-700 ring-1 ring-amber-200"
                }`}
              >
                {isPaid ? <CheckCircle2 className="h-3.5 w-3.5" /> : null}
                {booking.payment_status}
              </span>
              <p className="mt-1.5 font-mono text-[11px] text-slate-500">
                #{booking.id.slice(0, 8).toUpperCase()}
              </p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2 print:grid-cols-2">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                Billed To
              </p>
              <p className="mt-0.5 font-semibold text-[#141413]">
                {studentName}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                Transaction ID
              </p>
              <p className="mt-0.5 break-all font-mono text-xs font-semibold text-[#141413]">
                {booking.tran_id || "Pending"}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                Hostel / Mess
              </p>
              <p className="mt-0.5 font-semibold text-[#141413]">
                {booking.hostel_name}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                Seat Allocation
              </p>
              <p className="mt-0.5 font-semibold text-[#141413]">
                Room {booking.room_no} &middot; {booking.seat_label}
              </p>
              <p className="text-xs text-slate-500">
                {formatRoomType(booking.room_type)}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                Move-in Date
              </p>
              <p className="mt-0.5 font-medium text-[#141413]">
                {String(booking.move_in_date).slice(0, 10)}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                Booking Status
              </p>
              <p className="mt-0.5 font-semibold capitalize text-[#141413]">
                {booking.status}
              </p>
            </div>
          </div>

          {/* Summary Table */}
          <div className="mt-6 overflow-hidden rounded-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-2.5 text-xs text-slate-500">
              <span>Description</span>
              <span>Amount</span>
            </div>
            <div className="flex items-center justify-between px-4 py-3 text-sm">
              <span className="text-slate-700">
                Seat Reservation &amp; Advance ({booking.seat_label})
              </span>
              <span className="font-semibold text-[#141413] tabular-nums">
                BDT {Number(booking.booking_amount).toLocaleString()}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-3.5">
              <span className="text-sm font-bold text-[#141413]">
                Total {isPaid ? "Paid" : "Due"} (BDT)
              </span>
              <span className="text-lg font-extrabold text-[#0f766e] tabular-nums">
                ৳{Number(booking.booking_amount).toLocaleString()}
              </span>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-slate-200 pt-4 text-[11px] text-slate-500">
            <span>Verified via SSLCommerz (BDT)</span>
            <span>Issued by messArea &middot; Keep for move-in check</span>
          </div>
        </div>

        {/* Print Action Footer */}
        <div className="no-print flex items-center justify-end gap-2.5 border-t border-slate-200 bg-slate-50 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0f766e] px-4 py-2 text-xs font-semibold text-white hover:bg-[#115e59]"
          >
            <Printer className="h-3.5 w-3.5" />
            Print / Save PDF
          </button>
        </div>
      </div>
    </div>
  );
}
