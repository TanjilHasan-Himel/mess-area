"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, BedDouble, Building2, Home, Search, Users } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Seat } from "@/types";
import { SeatCard } from "@/components/seats/SeatCard";

const CATEGORIES = [
  { label: "All", value: "", icon: Home },
  { label: "Single", value: "single", icon: BedDouble },
  { label: "2-Share", value: "shared_2", icon: Users },
  { label: "3-Share", value: "shared_3", icon: Users },
  { label: "4-Share", value: "shared_4", icon: Building2 },
];

export default function HomePage() {
  const router = useRouter();
  const { user } = useAuth();
  const [seats, setSeats] = useState<Seat[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [activeRoomType, setActiveRoomType] = useState("");
  const [whereQuery, setWhereQuery] = useState("");
  const [genderQuery, setGenderQuery] = useState("");
  const [maxRent, setMaxRent] = useState("");

  useEffect(() => {
    setLoading(true);
    const qs = new URLSearchParams({ limit: "16" });
    if (activeRoomType) qs.set("roomType", activeRoomType);

    apiFetch<{ seats: Seat[] }>(`/seats?${qs.toString()}`)
      .then((res) => setSeats(res.seats || []))
      .catch(() => setSeats([]))
      .finally(() => setLoading(false));
  }, [activeRoomType]);

  useEffect(() => {
    if (user?.role !== "student") return;
    apiFetch<{ favoriteIds: string[] }>("/favorites")
      .then((res) => setFavoriteIds(new Set(res.favoriteIds || [])))
      .catch(() => {});
  }, [user]);

  const handleToggleFavorite = async (seatId: string) => {
    if (!user) {
      router.push("/login");
      return;
    }
    try {
      const res = await apiFetch<{ favorited: boolean }>(
        `/favorites/${seatId}/toggle`,
        { method: "POST" }
      );
      setFavoriteIds((prev) => {
        const next = new Set(prev);
        if (res.favorited) next.add(seatId);
        else next.delete(seatId);
        return next;
      });
    } catch {
      // ignore
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const qs = new URLSearchParams();
    if (whereQuery.trim()) qs.set("search", whereQuery.trim());
    if (genderQuery) qs.set("gender", genderQuery);
    if (maxRent) qs.set("maxRent", maxRent);
    if (activeRoomType) qs.set("roomType", activeRoomType);
    router.push(`/seats?${qs.toString()}`);
  };

  const dhanmondiSeats = seats.filter(
    (s) => s.area?.toLowerCase().includes("dhanmondi")
  );
  const mirpurSeats = seats.filter(
    (s) => s.area?.toLowerCase().includes("mirpur")
  );

  return (
    <div className="bg-white">
      {/* Category Strip + Pill Search Bar */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 pb-6 pt-5 sm:px-6">
          <div className="flex items-center justify-center gap-6 overflow-x-auto pb-4">
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const active = activeRoomType === cat.value;
              return (
                <button
                  key={cat.label}
                  type="button"
                  onClick={() => setActiveRoomType(cat.value)}
                  className={`flex shrink-0 flex-col items-center gap-1.5 border-b-2 pb-2 text-xs font-medium transition-colors ${
                    active
                      ? "border-[#141413] text-[#141413]"
                      : "border-transparent text-slate-500 hover:text-[#141413]"
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>

          <form
            onSubmit={handleSearch}
            className="mx-auto mt-1 flex max-w-3xl flex-col gap-2 rounded-2xl border border-slate-300 bg-white p-2 shadow-sm sm:flex-row sm:items-center sm:rounded-full sm:py-1.5 sm:pl-5 sm:pr-2"
          >
            <div className="flex-1 sm:border-r sm:border-slate-200 sm:pr-3">
              <label
                htmlFor="home-where"
                className="block text-[11px] font-semibold text-[#141413]"
              >
                Where
              </label>
              <input
                id="home-where"
                name="search"
                type="text"
                value={whereQuery}
                onChange={(e) => setWhereQuery(e.target.value)}
                placeholder="Search area or mess"
                className="w-full bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
              />
            </div>

            <div className="sm:w-32 sm:border-r sm:border-slate-200 sm:px-3">
              <label
                htmlFor="home-gender"
                className="block text-[11px] font-semibold text-[#141413]"
              >
                Resident
              </label>
              <select
                id="home-gender"
                name="gender"
                value={genderQuery}
                onChange={(e) => setGenderQuery(e.target.value)}
                className="w-full bg-transparent text-xs text-slate-800 focus:outline-none"
              >
                <option value="">Any</option>
                <option value="male">Boys</option>
                <option value="female">Girls</option>
                <option value="coed">Co-ed</option>
              </select>
            </div>

            <div className="sm:w-32 sm:px-3">
              <label
                htmlFor="home-budget"
                className="block text-[11px] font-semibold text-[#141413]"
              >
                Max rent
              </label>
              <input
                id="home-budget"
                name="maxRent"
                type="number"
                min={0}
                value={maxRent}
                onChange={(e) => setMaxRent(e.target.value)}
                placeholder="BDT / mo"
                className="w-full bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              aria-label="Search seats"
              className="flex h-10 items-center justify-center gap-2 rounded-full bg-[#0f766e] px-5 text-xs font-semibold text-white hover:bg-[#115e59] sm:h-11 sm:w-11 sm:px-0"
            >
              <Search className="h-4 w-4" />
              <span className="sm:hidden">Search</span>
            </button>
          </form>
        </div>
      </section>

      {/* Seat Rows */}
      <div className="mx-auto max-w-7xl space-y-12 px-4 py-8 sm:px-6">
        {loading ? (
          <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="space-y-2.5">
                <div className="aspect-square animate-pulse rounded-xl bg-slate-200" />
                <div className="h-4 w-2/3 animate-pulse rounded bg-slate-200" />
                <div className="h-3 w-1/2 animate-pulse rounded bg-slate-100" />
              </div>
            ))}
          </div>
        ) : (
          <>
            {dhanmondiSeats.length > 0 ? (
              <section>
                <div className="mb-4 flex items-center justify-between">
                  <Link
                    href="/seats?area=Dhanmondi"
                    className="inline-flex items-center gap-1.5 text-lg font-bold tracking-tight text-[#141413] hover:underline"
                  >
                    <span>Seats in Dhanmondi</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
                <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
                  {dhanmondiSeats.map((seat) => (
                    <SeatCard
                      key={seat.id}
                      seat={seat}
                      isFavorited={favoriteIds.has(seat.id)}
                      onToggleFavorite={handleToggleFavorite}
                    />
                  ))}
                </div>
              </section>
            ) : null}

            {mirpurSeats.length > 0 ? (
              <section>
                <div className="mb-4 flex items-center justify-between">
                  <Link
                    href="/seats?area=Mirpur"
                    className="inline-flex items-center gap-1.5 text-lg font-bold tracking-tight text-[#141413] hover:underline"
                  >
                    <span>Seats in Mirpur</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
                <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
                  {mirpurSeats.map((seat) => (
                    <SeatCard
                      key={seat.id}
                      seat={seat}
                      isFavorited={favoriteIds.has(seat.id)}
                      onToggleFavorite={handleToggleFavorite}
                    />
                  ))}
                </div>
              </section>
            ) : null}

            <section>
              <div className="mb-4 flex items-center justify-between">
                <Link
                  href="/seats"
                  className="inline-flex items-center gap-1.5 text-lg font-bold tracking-tight text-[#141413] hover:underline"
                >
                  <span>All available seats</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
              {seats.length === 0 ? (
                <p className="py-8 text-sm text-slate-500">
                  No seats found for this filter.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
                  {seats.map((seat) => (
                    <SeatCard
                      key={seat.id}
                      seat={seat}
                      isFavorited={favoriteIds.has(seat.id)}
                      onToggleFavorite={handleToggleFavorite}
                    />
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}
