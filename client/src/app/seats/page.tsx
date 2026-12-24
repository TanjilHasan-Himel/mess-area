"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Seat } from "@/types";
import { SeatCard } from "@/components/seats/SeatCard";
import { SeatFilterBar, SeatFilterState } from "@/components/seats/SeatFilterBar";
import { Pagination } from "@/components/seats/Pagination";
import { SeatGridSkeleton } from "@/components/ui/LoadingState";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorBanner } from "@/components/ui/ErrorBanner";

const DEFAULT_FILTERS: SeatFilterState = {
  search: "",
  city: "",
  area: "",
  gender: "",
  roomType: "",
  facility: "",
  minRent: "",
  maxRent: "",
  availableOnly: false,
  sort: "newest",
};

function SeatsContent() {
  const searchParams = useSearchParams();
  const { user } = useAuth();

  const [filters, setFilters] = useState<SeatFilterState>(() => ({
    ...DEFAULT_FILTERS,
    search: searchParams.get("search") || "",
    city: searchParams.get("city") || "",
    area: searchParams.get("area") || "",
    gender: searchParams.get("gender") || "",
    availableOnly: searchParams.get("availableOnly") === "true",
  }));

  const [page, setPage] = useState(1);
  const [seats, setSeats] = useState<Seat[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (user?.role !== "student") return;
    apiFetch<{ favoriteIds: string[] }>("/favorites")
      .then((res) => setFavoriteIds(new Set(res.favoriteIds || [])))
      .catch(() => {});
  }, [user]);

  const fetchSeats = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const qs = new URLSearchParams();
      if (filters.search) qs.set("search", filters.search);
      if (filters.city) qs.set("city", filters.city);
      if (filters.area) qs.set("area", filters.area);
      if (filters.gender) qs.set("gender", filters.gender);
      if (filters.roomType) qs.set("roomType", filters.roomType);
      if (filters.facility) qs.set("facility", filters.facility);
      if (filters.minRent) qs.set("minRent", filters.minRent);
      if (filters.maxRent) qs.set("maxRent", filters.maxRent);
      if (filters.availableOnly) qs.set("availableOnly", "true");
      qs.set("sort", filters.sort);
      qs.set("page", String(page));
      qs.set("limit", "24");

      const data = await apiFetch<{
        seats: Seat[];
        pagination: { page: number; total: number; totalPages: number };
      }>(`/seats?${qs.toString()}`);

      setSeats(data.seats || []);
      setTotal(data.pagination?.total || 0);
      setTotalPages(data.pagination?.totalPages || 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load seats");
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => {
    const timer = setTimeout(fetchSeats, 250);
    return () => clearTimeout(timer);
  }, [fetchSeats]);

  const handleFilterChange = (next: Partial<SeatFilterState>) => {
    setFilters((prev) => ({ ...prev, ...next }));
    setPage(1);
  };

  const handleToggleFavorite = async (seatId: string) => {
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
      // ignore if unauthenticated
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-[#141413]">
          Browse Verified Mess Seats
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Verified hostels and student mess seats filtered by area, rent, and room type.
        </p>
      </div>

      <SeatFilterBar
        filters={filters}
        onChange={handleFilterChange}
        total={total}
        onReset={() => {
          setFilters(DEFAULT_FILTERS);
          setPage(1);
        }}
      />

      {error ? <ErrorBanner message={error} onRetry={fetchSeats} /> : null}

      {loading ? (
        <SeatGridSkeleton count={8} />
      ) : seats.length === 0 ? (
        <EmptyState
          title="No matching seats found"
          description="Try clearing some filters or searching another area."
          action={
            <button
              type="button"
              onClick={() => {
                setFilters(DEFAULT_FILTERS);
                setPage(1);
              }}
              className="rounded-md bg-[#0f766e] px-4 py-2 text-xs font-semibold text-white"
            >
              Reset filters
            </button>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {seats.map((seat) => (
              <SeatCard
                key={seat.id}
                seat={seat}
                isFavorited={favoriteIds.has(seat.id)}
                onToggleFavorite={
                  user?.role === "student" ? handleToggleFavorite : undefined
                }
              />
            ))}
          </div>
          <Pagination
            page={page}
            totalPages={totalPages}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}

export default function SeatsListingPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-6xl px-4 py-8"><SeatGridSkeleton count={8} /></div>}>
      <SeatsContent />
    </Suspense>
  );
}
