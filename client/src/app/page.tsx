"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { Seat } from "@/types";
import { SeatCard } from "@/components/seats/SeatCard";
import { useAuth } from "@/context/AuthContext";

const POPULAR_AREAS = [
  "Dhanmondi",
  "Mirpur",
  "Uttara",
  "Mohammadpur",
  "Talaimari",
  "Shaheb Bazar",
];

export default function HomePage() {
  const { user } = useAuth();
  const router = useRouter();
  const [featured, setFeatured] = useState<Seat[]>([]);
  const [loading, setLoading] = useState(true);
  const [areaQuery, setAreaQuery] = useState("");
  const [genderQuery, setGenderQuery] = useState("");

  useEffect(() => {
    apiFetch<{ seats: Seat[] }>("/seats?availableOnly=true&limit=8")
      .then((res) => setFeatured(res.seats || []))
      .catch(() => setFeatured([]))
      .finally(() => setLoading(false));
  }, []);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const qs = new URLSearchParams();
    if (areaQuery.trim()) qs.set("search", areaQuery.trim());
    if (genderQuery) qs.set("gender", genderQuery);
    qs.set("availableOnly", "true");
    router.push(`/seats?${qs.toString()}`);
  };

  return (
    <div>
      {/* Editorial Split Hero */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 lg:grid-cols-12 lg:py-16">
          <div className="lg:col-span-6">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#0f766e]">
              Verified Student Mess &amp; Hostels
            </p>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[#141413] sm:text-5xl sm:leading-[1.1]">
              Find a verified seat near your campus.
            </h1>
            <p className="mt-4 max-w-lg text-base leading-relaxed text-slate-600">
              Compare verified hostels by area and monthly rent, hold a seat
              without double-booking, and confirm online in BDT via SSLCommerz.
            </p>

            <form
              onSubmit={handleHeroSearch}
              className="mt-7 flex flex-col gap-2 rounded-lg border border-slate-300 bg-[#f6f6f4] p-2 sm:flex-row sm:items-center"
            >
              <input
                id="hero-area-search"
                name="search"
                type="text"
                value={areaQuery}
                onChange={(e) => setAreaQuery(e.target.value)}
                placeholder="City or area (e.g. Dhanmondi)"
                className="h-10 flex-1 rounded-md bg-white px-3 text-sm text-[#141413] focus:outline-none"
              />
              <select
                value={genderQuery}
                onChange={(e) => setGenderQuery(e.target.value)}
                aria-label="Gender preference"
                className="h-10 rounded-md bg-white px-3 text-sm text-slate-700 focus:outline-none sm:w-32"
              >
                <option value="">All Genders</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="coed">Co-ed</option>
              </select>
              <button
                type="submit"
                className="h-10 shrink-0 rounded-md bg-[#0f766e] px-5 text-sm font-semibold text-white hover:bg-[#115e59]"
              >
                Find Seats &rarr;
              </button>
            </form>

            <p className="mt-4 text-xs text-slate-500">
              Area-wise verified hosts &middot; Transparent BDT rent &middot;
              10-minute checkout lock
            </p>
          </div>

          <div className="lg:col-span-6">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-3">
                <img
                  src="/images/room-single.jpg"
                  alt="Single student room with study desk"
                  className="aspect-[4/3] w-full rounded-lg border border-slate-200 object-cover"
                />
                <img
                  src="/images/room-dorm.jpg"
                  alt="Affordable 4-bed student mess dormitory"
                  className="aspect-[4/3] w-full rounded-lg border border-slate-200 object-cover"
                />
              </div>
              <div className="space-y-3 pt-6">
                <img
                  src="/images/room-ladies.jpg"
                  alt="Bright ladies hostel room with balcony"
                  className="aspect-[4/3] w-full rounded-lg border border-slate-200 object-cover"
                />
                <img
                  src="/images/room-shared2.jpg"
                  alt="2-share student hostel room"
                  className="aspect-[4/3] w-full rounded-lg border border-slate-200 object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Popular Areas Strip */}
      <section className="border-b border-slate-200 bg-[#f6f6f4]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2.5 px-4 py-4">
          <span className="mr-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Popular Areas:
          </span>
          {POPULAR_AREAS.map((area) => (
            <Link
              key={area}
              href={`/seats?area=${encodeURIComponent(area)}`}
              className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 transition-colors hover:border-[#0f766e] hover:text-[#0f766e]"
            >
              {area}
            </Link>
          ))}
        </div>
      </section>

      {/* Live Verified Seats */}
      <section className="mx-auto max-w-6xl px-4 py-12">
        <div className="flex flex-wrap items-end justify-between gap-2 border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[#141413]">
              Available Verified Seats
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Live availability from admin-verified student hostels.
            </p>
          </div>
          <Link
            href="/seats"
            className="text-sm font-semibold text-[#0f766e] hover:underline"
          >
            Browse all seats &rarr;
          </Link>
        </div>

        {loading ? (
          <div className="mt-8 grid grid-cols-1 gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="space-y-3">
                <div className="aspect-[4/3] animate-pulse rounded-lg bg-slate-200" />
                <div className="h-4 w-2/3 animate-pulse rounded bg-slate-200" />
                <div className="h-3 w-1/2 animate-pulse rounded bg-slate-100" />
              </div>
            ))}
          </div>
        ) : featured.length === 0 ? (
          <p className="mt-8 text-sm text-slate-600">No seats available right now.</p>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {featured.map((seat) => (
              <SeatCard key={seat.id} seat={seat} />
            ))}
          </div>
        )}
      </section>

      {/* Two-Column Role Band */}
      <section className="border-t border-slate-200 bg-[#f6f6f4]">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-12 md:grid-cols-2">
          <div className="rounded-lg border border-slate-200 bg-white p-6 sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#0f766e]">
              For Students
            </p>
            <h3 className="mt-2 text-xl font-bold text-[#141413]">
              Book near your university with zero guesswork
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Match seats in your city and area, save favorites, pay safely via
              SSLCommerz in BDT, and keep printable receipts &amp; stay history in
              one dashboard.
            </p>
            <div className="mt-5">
              <Link
                href={user ? `/dashboard/${user.role}` : "/register?role=student"}
                className="inline-block rounded-md bg-[#0f766e] px-4 py-2 text-sm font-semibold text-white hover:bg-[#115e59]"
              >
                {user ? "Go to Dashboard" : "Join as Student"}
              </Link>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-6 sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">
              For Hostel Managers
            </p>
            <h3 className="mt-2 text-xl font-bold text-[#141413]">
              Manage rooms, tenants, and monthly statements cleanly
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Upload room photos, control seat status automatically on payment,
              review full student guardian details before move-in, and export
              monthly CSV reports.
            </p>
            <div className="mt-5">
              <Link
                href={user ? `/dashboard/${user.role}` : "/register?role=manager"}
                className="inline-block rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-[#141413] hover:bg-slate-50"
              >
                {user ? "Open Workspace" : "List Your Hostel"}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
