"use client";

import React, { useState } from "react";
import { seatFormSchema } from "@/lib/validation";
import { Seat } from "@/types";

export function SeatForm({
  initialSeat,
  onSubmit,
  onCancel,
  submitting,
}: {
  initialSeat?: Seat | null;
  onSubmit: (payload: {
    roomNo: string;
    seatLabel: string;
    roomType: "single" | "shared_2" | "shared_3" | "shared_4" | "dorm";
    monthlyRent: number;
    advanceDeposit: number;
    imageUrl?: string;
    amenities: string[];
    status?: "available" | "maintenance";
  }) => Promise<void>;
  onCancel?: () => void;
  submitting: boolean;
}) {
  const [roomNo, setRoomNo] = useState(initialSeat?.room_no || "");
  const [seatLabel, setSeatLabel] = useState(initialSeat?.seat_label || "");
  const [roomType, setRoomType] = useState<
    "single" | "shared_2" | "shared_3" | "shared_4" | "dorm"
  >(initialSeat?.room_type || "shared_2");
  const [monthlyRent, setMonthlyRent] = useState(
    initialSeat ? String(initialSeat.monthly_rent) : ""
  );
  const [advanceDeposit, setAdvanceDeposit] = useState(
    initialSeat ? String(initialSeat.advance_deposit) : "0"
  );
  const [imageUrl, setImageUrl] = useState(initialSeat?.image_url || "/images/sample-room.jpg");
  const [amenitiesText, setAmenitiesText] = useState(
    (initialSeat?.amenities || []).join(", ")
  );
  const [status, setStatus] = useState<"available" | "maintenance">(
    initialSeat?.status === "maintenance" ? "maintenance" : "available"
  );
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const amenities = amenitiesText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const parsed = seatFormSchema.safeParse({
      roomNo,
      seatLabel,
      roomType,
      monthlyRent,
      advanceDeposit,
      imageUrl,
      amenities,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || "Invalid seat input");
      return;
    }

    await onSubmit({
      ...parsed.data,
      ...(initialSeat && ["available", "maintenance"].includes(initialSeat.status)
        ? { status }
        : {}),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error ? (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </p>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-medium text-neutral-700">
            Room No
          </label>
          <input
            type="text"
            value={roomNo}
            onChange={(e) => setRoomNo(e.target.value)}
            placeholder="e.g. 204"
            className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
            required
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-neutral-700">
            Seat Label
          </label>
          <input
            type="text"
            value={seatLabel}
            onChange={(e) => setSeatLabel(e.target.value)}
            placeholder="e.g. Window Bed A"
            className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
            required
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className="block text-xs font-medium text-neutral-700">
            Room Type
          </label>
          <select
            value={roomType}
            onChange={(e) =>
              setRoomType(
                e.target.value as "single" | "shared_2" | "shared_3" | "shared_4" | "dorm"
              )
            }
            className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm"
          >
            <option value="single">Single</option>
            <option value="shared_2">2-Share</option>
            <option value="shared_3">3-Share</option>
            <option value="shared_4">4-Share</option>
            <option value="dorm">Dorm</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-neutral-700">
            Monthly Rent (BDT)
          </label>
          <input
            type="number"
            min={1}
            value={monthlyRent}
            onChange={(e) => setMonthlyRent(e.target.value)}
            className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
            required
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-neutral-700">
            Advance Deposit (BDT)
          </label>
          <input
            type="number"
            min={0}
            value={advanceDeposit}
            onChange={(e) => setAdvanceDeposit(e.target.value)}
            className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-medium text-neutral-700">
            Image URL (https:// or /images/...)
          </label>
          <input
            type="text"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="https://..."
            className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-neutral-700">
            Amenities (comma separated)
          </label>
          <input
            type="text"
            value={amenitiesText}
            onChange={(e) => setAmenitiesText(e.target.value)}
            placeholder="Study Desk, Locker, Window"
            className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
          />
        </div>
      </div>

      {initialSeat && ["available", "maintenance"].includes(initialSeat.status) ? (
        <div>
          <label className="block text-xs font-medium text-neutral-700">
            Availability Status
          </label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as "available" | "maintenance")}
            className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm sm:w-48"
          >
            <option value="available">Available</option>
            <option value="maintenance">Maintenance</option>
          </select>
        </div>
      ) : null}

      <div className="flex items-center gap-2 pt-2">
        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
        >
          {submitting ? "Saving..." : initialSeat ? "Update Seat" : "Add Seat"}
        </button>
        {onCancel ? (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
          >
            Cancel
          </button>
        ) : null}
      </div>
    </form>
  );
}
