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

  const badgeText =
    seat.has_active_hold && seat.status === "available"
      ? "In checkout"
      : seat.status === "available"
      ? "Available"
      : seat.status.charAt(0).toUpperCase() + seat.status.slice(1);

  const genderLabel =
    seat.gender_type === "male"
      ? "Boys"
      : seat.gender_type === "female"
      ? "Girls"
      : "Co-ed";

  return (
    <div className="group relative flex h-full flex-col">
      <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-slate-100">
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
          className={`pointer-events-none absolute left-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-semibold shadow-sm ${
            isAvailable
              ? "bg-white/95 text-[#141413]"
              : "bg-[#141413]/85 text-white"
          }`}
        >
          {badgeText}
        </span>

        {onToggleFavorite ? (
          <button
            type="button"
            aria-label={isFavorited ? "Remove favorite" : "Save favorite"}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onToggleFavorite(seat.id);
            }}
            className="absolute right-3 top-3 rounded-full bg-white/90 p-1.5 transition-transform hover:scale-105 hover:bg-white"
          >
            <Heart
              className={`h-4 w-4 ${
                isFavorited ? "fill-rose-600 text-rose-600" : "text-slate-800"
              }`}
            />
          </button>
        ) : null}
      </div>

      <Link href={`/seats/${seat.id}`} className="mt-2.5 flex flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-1 text-[14px] font-semibold text-[#141413]">
            {seat.area}, {seat.city}
          </h3>
          {seat.gender_type ? (
            <span className="shrink-0 text-xs text-slate-500">{genderLabel}</span>
          ) : null}
        </div>

        <p className="line-clamp-1 text-[13px] text-slate-500">
          {seat.hostel_name} &middot; {formatRoomType(seat.room_type)}
        </p>

        <p className="mt-1 text-[14px] text-[#141413] tabular-nums">
          <span className="font-semibold">
            &#2547;{Number(seat.monthly_rent).toLocaleString()}
          </span>
          <span className="text-xs font-normal text-slate-500"> / month</span>
        </p>
      </Link>
    </div>
  );
}
