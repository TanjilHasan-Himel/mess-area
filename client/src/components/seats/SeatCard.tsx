"use client";

import Link from "next/link";
import { MapPin, Clock } from "lucide-react";
import { Seat } from "@/types";
import { formatRoomType, resolveSafeImageUrl, FALLBACK_ROOM_IMAGE } from "@/lib/imageUrl";

export function SeatCard({ seat }: { seat: Seat }) {
  const imageSrc = resolveSafeImageUrl(seat.image_url || seat.hostel_image_url);

  const statusBadge = () => {
    if (seat.has_active_hold && seat.status === "available") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-medium text-amber-800">
          <Clock className="h-3 w-3" /> In Checkout
        </span>
      );
    }
    const styles: Record<string, string> = {
      available: "bg-emerald-100 text-emerald-800",
      reserved: "bg-amber-100 text-amber-800",
      occupied: "bg-neutral-200 text-neutral-800",
      maintenance: "bg-red-100 text-red-800",
    };
    return (
      <span
        className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize ${
          styles[seat.status] || "bg-neutral-100 text-neutral-700"
        }`}
      >
        {seat.status}
      </span>
    );
  };

  return (
    <Link
      href={`/seats/${seat.id}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white transition-colors hover:border-neutral-400"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-neutral-100">
        <img
          src={imageSrc}
          alt={`${seat.hostel_name || "Mess"} - ${seat.seat_label}`}
          onError={(e) => {
            e.currentTarget.src = FALLBACK_ROOM_IMAGE;
          }}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div className="absolute left-3 top-3 flex gap-1.5">{statusBadge()}</div>
        {seat.gender_type ? (
          <span className="absolute right-3 top-3 rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-medium capitalize text-neutral-800">
            {seat.gender_type}
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h3 className="line-clamp-1 text-base font-semibold text-neutral-950">
              {seat.hostel_name || "Verified Hostel"}
            </h3>
            <span className="shrink-0 text-xs font-medium text-neutral-500">
              Rm {seat.room_no}
            </span>
          </div>

          <p className="mt-1 flex items-center gap-1 text-xs text-neutral-600">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-neutral-400" />
            <span className="line-clamp-1">
              {seat.area}, {seat.city}
            </span>
          </p>

          <p className="mt-2 text-xs text-neutral-700">
            {seat.seat_label} &middot; {formatRoomType(seat.room_type)}
          </p>
        </div>

        <div className="mt-4 flex items-baseline justify-between border-t border-neutral-100 pt-3">
          <div>
            <span className="text-base font-bold text-neutral-950">
              BDT {Number(seat.monthly_rent).toLocaleString()}
            </span>
            <span className="text-xs text-neutral-500"> / month</span>
          </div>
          <span className="text-xs font-semibold text-teal-700 group-hover:underline">
            View &amp; Book &rarr;
          </span>
        </div>
      </div>
    </Link>
  );
}
