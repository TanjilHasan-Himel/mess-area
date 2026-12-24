"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, BedDouble, Building2, Home, Search, Users } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { getRoleTheme } from "@/lib/roleTheme";
import { Seat } from "@/types";
import { SeatCard } from "@/components/seats/SeatCard";
import { SeatGridSkeleton } from "@/components/ui/LoadingState";

const CATEGORIES = [
  { label: "All", value: "", icon: Home },
  { label: "Single", value: "single", icon: BedDouble },
  { label: "2-Share", value: "shared_2", icon: Users },
  { label: "3-Share", value: "shared_3", icon: Users },
  { label: "4-Share", value: "shared_4", icon: Building2 },
];

export default function HomePage() {
  const router = useRouter();
  const { user, studentProfile } = useAuth();
  const theme = getRoleTheme(user, studentProfile);

  const [seats, setSeats] = useState<Seat[]>([]);
  const [nearbySeats, setNearbySeats] = useState<Seat[]>([]);
  const [areaSuggestions, setAreaSuggestions] = useState<string[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [activeRoomType, setActiveRoomType] = useState("");
  const [whereQuery, setWhereQuery] = useState("");
  const [genderQuery, setGenderQuery] = useState("");
  const [maxRent, setMaxRent] = useState("");

  useEffect(() => {
    apiFetch<{ cities: string[]; areas: string[] }>("/hostels/locations")
      .then((res) =>
        setAreaSuggestions([
          ...new Set([...(res.areas || []), ...(res.cities || [])]),
        ])
      )
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const qs = new URLSearchParams({ limit: "24" });
    if (activeRoomType) qs.set("roomType", activeRoomType);

    apiFetch<{ seats: Seat[] }>(`/seats?${qs.toString()}`)
      .then((res) => setSeats(res.seats || []))
      .catch(() => setSeats([]))
      .finally(() => setLoading(false));
  }, [activeRoomType]);

  useEffect(() => {
    if (user?.role !== "student") {
      setNearbySeats([]);
      return;
    }
    apiFetch<{ seats: Seat[] }>("/seats/nearby")
      .then((res) => setNearbySeats(res.seats || []))
      .catch(() => setNearbySeats([]));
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

  // Group seats dynamically by actual DB areas (no hardcoded city/area names)
  const areaGroups = useMemo(() => {
    const map = new Map<string, Seat[]>();
    for (const s of seats) {
      const area = s.area?.trim();
      if (!area) continue;
      if (!map.has(area)) map.set(area, []);
      map.get(area)!.push(s);
    }
    return Array.from(map.entries()).slice(0, 4);
  }, [seats]);

  return (
    <div className="bg-white">
      <datalist id="home-location-suggestions">
        {areaSuggestions.map((loc) => (
          <option key={loc} value={loc} />
        ))}
      </datalist>

      {/* Category Strip + Pill Search Bar */}
      <section className="border-b border-slate-100 bg-white">
        <div className="mx-auto max-w-7xl px-4 pb-6 pt-2 sm:px-6">
          <div className="flex flex-wrap items-center justify-center gap-2.5 pb-4">
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const active = activeRoomType === cat.value;
              return (
                <button
                  key={cat.label}
                  type="button"
                  onClick={() => setActiveRoomType(cat.value)}
                  className={`flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? `${theme.solidBg} text-white`
                      : "bg-[#f6f6f4] text-slate-600 hover:text-[#141413]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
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
                list="home-location-suggestions"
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
              className={`flex h-10 items-center justify-center gap-2 rounded-full px-5 text-xs font-semibold text-white sm:h-11 sm:w-11 sm:px-0 ${theme.solidBg} ${theme.solidHoverBg}`}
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
          <SeatGridSkeleton count={8} />
        ) : (
          <div className="animate-fade-up space-y-12">
            {/* Exact location match when a student is logged in */}
            {user?.role === "student" &&
            studentProfile &&
            nearbySeats.length > 0 ? (
              <section>
                <div className="mb-4 flex items-center justify-between">
                  <Link
                    href={`/seats?city=${encodeURIComponent(
                      studentProfile.city
                    )}&area=${encodeURIComponent(studentProfile.area)}`}
                    className="inline-flex items-center gap-1.5 text-lg font-bold tracking-tight text-[#141413] hover:underline"
                  >
                    <span>
                      Near your location ({studentProfile.area},{" "}
                      {studentProfile.city})
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
                <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
                  {nearbySeats.map((seat) => (
                    <SeatCard
                      key={`near-${seat.id}`}
                      seat={seat}
                      isFavorited={favoriteIds.has(seat.id)}
                      onToggleFavorite={handleToggleFavorite}
                    />
                  ))}
                </div>
              </section>
            ) : null}

            {/* Dynamic area sections from verified DB listings */}
            {areaGroups.map(([areaName, areaSeats]) => (
              <section key={areaName}>
                <div className="mb-4 flex items-center justify-between">
                  <Link
                    href={`/seats?area=${encodeURIComponent(areaName)}`}
                    className="inline-flex items-center gap-1.5 text-lg font-bold tracking-tight text-[#141413] hover:underline"
                  >
                    <span>Seats in {areaName}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
                <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
                  {areaSeats.map((seat) => (
                    <SeatCard
                      key={seat.id}
                      seat={seat}
                      isFavorited={favoriteIds.has(seat.id)}
                      onToggleFavorite={handleToggleFavorite}
                    />
                  ))}
                </div>
              </section>
            ))}

            <section>
              <div className="mb-4 flex items-center justify-between">
                <Link
                  href="/seats"
                  className="inline-flex items-center gap-1.5 text-lg font-bold tracking-tight text-[#141413] hover:underline"
                >
                  <span>All seats</span>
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
          </div>
        )}
      </div>
    </div>
  );
}
