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
}: {
  filters: SeatFilterState;
  onChange: (next: Partial<SeatFilterState>) => void;
  onReset: () => void;
}) {
  return (
    <div className="rounded-xl border border-neutral-200 bg-white p-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <input
          type="text"
          value={filters.search}
          onChange={(e) => onChange({ search: e.target.value })}
          placeholder="Search mess, area, room..."
          className="rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none lg:col-span-2"
        />
        <input
          type="text"
          value={filters.city}
          onChange={(e) => onChange({ city: e.target.value })}
          placeholder="City (e.g. Dhaka)"
          className="rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
        />
        <input
          type="text"
          value={filters.area}
          onChange={(e) => onChange({ area: e.target.value })}
          placeholder="Area (e.g. Dhanmondi)"
          className="rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
        />
        <select
          value={filters.sort}
          onChange={(e) => onChange({ sort: e.target.value })}
          aria-label="Sort seats"
          className="rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
        >
          <option value="newest">Newest First</option>
          <option value="rent_asc">Rent: Low to High</option>
          <option value="rent_desc">Rent: High to Low</option>
        </select>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <select
          value={filters.gender}
          onChange={(e) => onChange({ gender: e.target.value })}
          aria-label="Gender"
          className="rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">All Genders</option>
          <option value="male">Male Mess</option>
          <option value="female">Female Hostel</option>
          <option value="coed">Co-ed</option>
        </select>

        <select
          value={filters.roomType}
          onChange={(e) => onChange({ roomType: e.target.value })}
          aria-label="Room Type"
          className="rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm"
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
          placeholder="Facility (e.g. Wi-Fi)"
          className="rounded-lg border border-neutral-300 px-3 py-2 text-sm"
        />

        <input
          type="number"
          min={0}
          value={filters.minRent}
          onChange={(e) => onChange({ minRent: e.target.value })}
          placeholder="Min BDT"
          className="rounded-lg border border-neutral-300 px-3 py-2 text-sm"
        />

        <input
          type="number"
          min={0}
          value={filters.maxRent}
          onChange={(e) => onChange({ maxRent: e.target.value })}
          placeholder="Max BDT"
          className="rounded-lg border border-neutral-300 px-3 py-2 text-sm"
        />

        <div className="flex items-center justify-between gap-2">
          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-neutral-700">
            <input
              type="checkbox"
              checked={filters.availableOnly}
              onChange={(e) => onChange({ availableOnly: e.target.checked })}
              className="h-4 w-4 rounded border-neutral-300 accent-teal-700"
            />
            Available only
          </label>
          <button
            type="button"
            onClick={onReset}
            className="text-xs font-medium text-neutral-600 hover:text-neutral-950 hover:underline"
          >
            Reset
          </button>
        </div>
      </div>
    </div>
  );
}
