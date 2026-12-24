"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { Seat } from "@/types";
import { SeatCard } from "@/components/seats/SeatCard";
import { SeatFilterBar, SeatFilterState } from "@/components/seats/SeatFilterBar";
import { Pagination } from "@/components/seats/Pagination";
import { LoadingState } from "@/components/ui/LoadingState";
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

export default function SeatsListingPage() {
  const [filters, setFilters] = useState<SeatFilterState>(DEFAULT_FILTERS);
  const [page, setPage] = useState(1);
  const [seats, setSeats] = useState<Seat[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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
      qs.set("limit", "9");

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

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-neutral-950">
            Browse Verified Mess Seats
          </h1>
          <p className="text-sm text-neutral-600">
            Server-side search, filters, sorting, and live availability.
          </p>
        </div>
        <p className="text-xs font-medium text-neutral-500">
          {total} {total === 1 ? "seat" : "seats"} matched
        </p>
      </div>

      <SeatFilterBar
        filters={filters}
        onChange={handleFilterChange}
        onReset={() => {
          setFilters(DEFAULT_FILTERS);
          setPage(1);
        }}
      />

      <div className="mt-6">
        {error ? <ErrorBanner message={error} onRetry={fetchSeats} /> : null}

        {loading ? (
          <LoadingState label="Searching verified hostels..." />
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
                className="rounded-lg bg-neutral-900 px-4 py-2 text-xs font-medium text-white"
              >
                Reset filters
              </button>
            }
          />
        ) : (
          <>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {seats.map((seat) => (
                <SeatCard key={seat.id} seat={seat} />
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
    </div>
  );
}
