"use client";

import Link from "next/link";
import { Heart } from "lucide-react";
import { Seat } from "@/types";
import {
  FALLBACK_ROOM_IMAGE,
  formatRoomType,
  resolveSafeImageUrl,
} from "@/lib/imageUrl";

export function SeatCard({
  seat,
  isFavorited = false,
  onToggleFavorite,
}: {
  seat: Seat;
  isFavorited?: boolean;
  onToggleFavorite?: (seatId: string) => void;
}) {
  const imageSrc = resolveSafeImageUrl(seat.image_url || seat.hostel_image_url);
  const isAvailable = seat.status === "available" && !seat.has_active_hold;

  const statusLabel = seat.has_active_hold && seat.status === "available"
    ? "In Checkout"
    : seat.status === "available"
    ? "Available"
    : seat.status.charAt(0).toUpperCase() + seat.status.slice(1);

  const genderLabel =
    seat.gender_type === "male"
      ? "Male"
      : seat.gender_type === "female"
      ? "Female"
      : "Co-ed";

  return (
    <div className="group relative flex h-full flex-col">
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-slate-100">
        <Link href={`/seats/${seat.id}`} className="block h-full w-full">
          <img
            src={imageSrc}
            alt={`${seat.hostel_name || "Hostel"} - ${seat.seat_label}`}
            onError={(e) => {
              e.currentTarget.src = FALLBACK_ROOM_IMAGE;
            }}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </Link>

        <span
          className={`pointer-events-none absolute left-2.5 top-2.5 rounded px-2 py-0.5 text-[11px] font-semibold tracking-wide ${
            isAvailable
              ? "bg-white/95 text-[#0f766e]"
              : "bg-[#141413]/85 text-white"
          }`}
        >
          {statusLabel}
        </span>

        {onToggleFavorite ? (
          <button
            type="button"
            aria-label={isFavorited ? "Remove from favorites" : "Save to favorites"}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onToggleFavorite(seat.id);
            }}
            className="absolute right-2.5 top-2.5 rounded-full bg-white/90 p-1.5 text-slate-700 transition-colors hover:bg-white"
          >
            <Heart
              className={`h-4 w-4 ${
                isFavorited ? "fill-rose-600 text-rose-600" : "text-slate-700"
              }`}
            />
          </button>
        ) : null}
      </div>

      <Link href={`/seats/${seat.id}`} className="mt-3 flex flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-1 text-[15px] font-semibold text-[#141413] group-hover:underline">
            {seat.hostel_name || "Verified Hostel"}
          </h3>
          {seat.gender_type ? (
            <span className="shrink-0 text-xs font-medium text-slate-500">
              {genderLabel}
            </span>
          ) : null}
        </div>

        <p className="mt-0.5 line-clamp-1 text-sm text-slate-600">
          {seat.area}, {seat.city}
        </p>

        <p className="mt-0.5 line-clamp-1 font-mono text-xs text-slate-500">
          Room {seat.room_no} &middot; {seat.seat_label} &middot;{" "}
          {formatRoomType(seat.room_type)}
        </p>

        <div className="mt-auto flex items-baseline justify-between pt-2.5">
          <p className="text-[15px] text-[#141413] tabular-nums">
            <span className="font-bold">
              &#2547;{Number(seat.monthly_rent).toLocaleString()}
            </span>
            <span className="text-xs font-normal text-slate-500"> / month</span>
          </p>
          <span className="text-xs font-semibold text-[#0f766e]">
            Details &rarr;
          </span>
        </div>
      </Link>
    </div>
  );
}
