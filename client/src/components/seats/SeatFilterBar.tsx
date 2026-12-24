"use client";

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
  return (
    <div className="mb-8 space-y-3 border-b border-slate-200 pb-5">
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-12">
        <input
          type="text"
          value={filters.search}
          onChange={(e) => onChange({ search: e.target.value })}
          placeholder="Search mess, hostel, or room..."
          className="h-11 rounded-md border border-slate-300 bg-white px-3.5 text-sm text-[#141413] focus:border-[#0f766e] focus:outline-none lg:col-span-5"
        />
        <input
          type="text"
          value={filters.city}
          onChange={(e) => onChange({ city: e.target.value })}
          placeholder="City (e.g. Dhaka, Rajshahi)"
          className="h-11 rounded-md border border-slate-300 bg-white px-3.5 text-sm focus:border-[#0f766e] focus:outline-none lg:col-span-3"
        />
        <input
          type="text"
          value={filters.area}
          onChange={(e) => onChange({ area: e.target.value })}
          placeholder="Area (e.g. Dhanmondi)"
          className="h-11 rounded-md border border-slate-300 bg-white px-3.5 text-sm focus:border-[#0f766e] focus:outline-none lg:col-span-2"
        />
        <select
          value={filters.sort}
          onChange={(e) => onChange({ sort: e.target.value })}
          aria-label="Sort seats"
          className="h-11 rounded-md border border-slate-300 bg-white px-3 text-sm focus:border-[#0f766e] focus:outline-none lg:col-span-2"
        >
          <option value="newest">Newest first</option>
          <option value="rent_asc">Rent: Low to high</option>
          <option value="rent_desc">Rent: High to low</option>
        </select>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filters.gender}
            onChange={(e) => onChange({ gender: e.target.value })}
            aria-label="Gender"
            className="h-9 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700"
          >
            <option value="">All Genders</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="coed">Co-ed</option>
          </select>

          <select
            value={filters.roomType}
            onChange={(e) => onChange({ roomType: e.target.value })}
            aria-label="Room Type"
            className="h-9 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700"
          >
            <option value="">All Room Types</option>
            <option value="single">Single Room</option>
            <option value="shared_2">2-Share</option>
            <option value="shared_3">3-Share</option>
            <option value="shared_4">4-Share</option>
            <option value="dorm">Dormitory</option>
          </select>

          <input
            type="text"
            value={filters.facility}
            onChange={(e) => onChange({ facility: e.target.value })}
            placeholder="Facility (Wi-Fi)"
            className="h-9 w-28 rounded-md border border-slate-300 bg-white px-2.5 text-xs sm:w-32"
          />

          <div className="flex items-center gap-1.5">
            <input
              type="number"
              min={0}
              value={filters.minRent}
              onChange={(e) => onChange({ minRent: e.target.value })}
              placeholder="Min ৳"
              className="h-9 w-20 rounded-md border border-slate-300 bg-white px-2.5 text-xs sm:w-24"
            />
            <span className="text-slate-400">&ndash;</span>
            <input
              type="number"
              min={0}
              value={filters.maxRent}
              onChange={(e) => onChange({ maxRent: e.target.value })}
              placeholder="Max ৳"
              className="h-9 w-20 rounded-md border border-slate-300 bg-white px-2.5 text-xs sm:w-24"
            />
          </div>

          <label className="flex h-9 cursor-pointer items-center gap-2 rounded-md border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={filters.availableOnly}
              onChange={(e) => onChange({ availableOnly: e.target.checked })}
              className="accent-[#0f766e]"
            />
            Available only
          </label>
        </div>

        <div className="flex items-center gap-4 text-xs">
          <span className="font-medium text-slate-600 tabular-nums">
            {total} {total === 1 ? "seat" : "seats"} found
          </span>
          <button
            type="button"
            onClick={onReset}
            className="font-semibold text-[#0f766e] underline underline-offset-4 hover:text-[#115e59]"
          >
            Reset filters
          </button>
        </div>
      </div>
    </div>
  );
}
