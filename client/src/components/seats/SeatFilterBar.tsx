"use client";

import { useEffect, useState } from "react";
import { RotateCcw, Search } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { getRoleTheme } from "@/lib/roleTheme";

export interface SeatFilterState {
  search: string;
  city: string;
  area: string;
  gender: string;
  roomType: string;
  facility: string;
  minRent: string;
  maxRent: string;
  availableOnly: boolean;
  sort: string;
}

const GENDER_OPTIONS = [
  { label: "All", value: "" },
  { label: "Boys", value: "male" },
  { label: "Girls", value: "female" },
  { label: "Co-ed", value: "coed" },
];

export function SeatFilterBar({
  filters,
  onChange,
  onReset,
  total,
}: {
  filters: SeatFilterState;
  onChange: (next: Partial<SeatFilterState>) => void;
  onReset: () => void;
  total: number;
}) {
  const { user, studentProfile } = useAuth();
  const theme = getRoleTheme(user, studentProfile);
  const [locations, setLocations] = useState<{ cities: string[]; areas: string[] }>({
    cities: [],
    areas: [],
  });

  useEffect(() => {
    apiFetch<{ cities: string[]; areas: string[] }>("/hostels/locations")
      .then((res) =>
        setLocations({ cities: res.cities || [], areas: res.areas || [] })
      )
      .catch(() => {});
  }, []);

  const hasActiveFilters = Boolean(
    filters.search ||
      filters.city ||
      filters.area ||
      filters.gender ||
      filters.roomType ||
      filters.facility ||
      filters.minRent ||
      filters.maxRent ||
      filters.availableOnly ||
      filters.sort !== "newest"
  );

  return (
    <div className="mb-8 space-y-3 border-b border-slate-200 pb-5">
      {/* Dynamic location datalists collected from DB */}
      <datalist id="messarea-cities">
        {locations.cities.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
      <datalist id="messarea-areas">
        {locations.areas.map((a) => (
          <option key={a} value={a} />
        ))}
      </datalist>

      {/* Row 1: Primary search, location, sort */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-12">
        <div className="relative lg:col-span-5">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            id="filter-search"
            name="search"
            type="text"
            value={filters.search}
            onChange={(e) => onChange({ search: e.target.value })}
            placeholder="Search mess, area, or room..."
            className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm text-[#141413] placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
          />
        </div>

        <input
          id="filter-city"
          name="city"
          type="text"
          list="messarea-cities"
          value={filters.city}
          onChange={(e) => onChange({ city: e.target.value })}
          placeholder="City"
          className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm placeholder:text-slate-400 focus:border-slate-900 focus:outline-none lg:col-span-2"
        />

        <input
          id="filter-area"
          name="area"
          type="text"
          list="messarea-areas"
          value={filters.area}
          onChange={(e) => onChange({ area: e.target.value })}
          placeholder="Area"
          className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm placeholder:text-slate-400 focus:border-slate-900 focus:outline-none lg:col-span-3"
        />

        <select
          id="filter-sort"
          name="sort"
          value={filters.sort}
          onChange={(e) => onChange({ sort: e.target.value })}
          aria-label="Sort seats"
          className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-[#141413] focus:border-slate-900 focus:outline-none lg:col-span-2"
        >
          <option value="newest">Newest first</option>
          <option value="rent_asc">Rent: Low to high</option>
          <option value="rent_desc">Rent: High to low</option>
        </select>
      </div>

      {/* Row 2: Role-themed pill controls & budget */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Resident type"
            className="inline-flex rounded-lg border border-slate-200 bg-[#f6f6f4] p-0.5"
          >
            {GENDER_OPTIONS.map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => onChange({ gender: opt.value })}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  filters.gender === opt.value
                    ? `${theme.solidBg} text-white`
                    : "text-slate-600 hover:text-[#141413]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <select
            id="filter-room-type"
            name="roomType"
            value={filters.roomType}
            onChange={(e) => onChange({ roomType: e.target.value })}
            aria-label="Room Type"
            className="h-8 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 focus:border-slate-900 focus:outline-none"
          >
            <option value="">All room types</option>
            <option value="single">Single Room</option>
            <option value="shared_2">2-Share</option>
            <option value="shared_3">3-Share</option>
            <option value="shared_4">4-Share</option>
            <option value="dorm">Dormitory</option>
          </select>

          <input
            id="filter-facility"
            name="facility"
            type="text"
            value={filters.facility}
            onChange={(e) => onChange({ facility: e.target.value })}
            placeholder="Facility (Wi-Fi)"
            className="h-8 w-28 rounded-lg border border-slate-300 bg-white px-2.5 text-xs placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
          />

          <div className="flex h-8 items-center overflow-hidden rounded-lg border border-slate-300 bg-white">
            <input
              id="filter-min-rent"
              name="minRent"
              type="number"
              min={0}
              value={filters.minRent}
              onChange={(e) => onChange({ minRent: e.target.value })}
              placeholder="Min ৳"
              className="h-full w-20 px-2.5 text-xs placeholder:text-slate-400 focus:outline-none"
            />
            <span className="text-slate-300">|</span>
            <input
              id="filter-max-rent"
              name="maxRent"
              type="number"
              min={0}
              value={filters.maxRent}
              onChange={(e) => onChange({ maxRent: e.target.value })}
              placeholder="Max ৳"
              className="h-full w-20 px-2.5 text-xs placeholder:text-slate-400 focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => onChange({ availableOnly: !filters.availableOnly })}
            className={`h-8 rounded-lg border px-3 text-xs font-medium transition-colors ${
              filters.availableOnly
                ? `border-transparent ${theme.solidBg} text-white`
                : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            Available only
          </button>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <span className="font-medium text-slate-600 tabular-nums">
            {total} {total === 1 ? "seat" : "seats"}
          </span>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={onReset}
              className={`inline-flex items-center gap-1 font-semibold hover:underline ${theme.accentText}`}
            >
              <RotateCcw className="h-3 w-3" />
              Clear all
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
