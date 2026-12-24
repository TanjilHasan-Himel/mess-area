"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ShieldCheck, Lock, Building2, ArrowRight } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { Seat } from "@/types";
import { SeatCard } from "@/components/seats/SeatCard";
import { useAuth } from "@/context/AuthContext";

export default function HomePage() {
  const { user } = useAuth();
  const [featured, setFeatured] = useState<Seat[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ seats: Seat[] }>("/seats?availableOnly=true&limit=6")
      .then((res) => setFeatured(res.seats || []))
      .catch(() => setFeatured([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <section className="grid items-center gap-8 rounded-2xl border border-neutral-200 bg-white p-6 md:grid-cols-12 md:p-10">
        <div className="md:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1 text-xs font-medium text-neutral-700">
            <ShieldCheck className="h-3.5 w-3.5 text-teal-700" />
            Verified Student Mess &amp; Hostel Seats
          </div>

          <h1 className="mt-4 text-3xl font-bold tracking-tight text-neutral-950 sm:text-4xl">
            Find your next mess seat without double-booking chaos.
          </h1>

          <p className="mt-4 max-w-xl text-base leading-relaxed text-neutral-600">
            Browse verified student residences by city and area, lock a seat
            with a safe checkout hold, and confirm online in BDT through
            SSLCommerz.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/seats"
              className="inline-flex items-center gap-2 rounded-lg bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-neutral-800"
            >
              Browse Available Seats
              <ArrowRight className="h-4 w-4" />
            </Link>
            {user ? (
              <Link
                href={`/dashboard/${user.role}`}
                className="rounded-lg border border-neutral-300 bg-white px-5 py-2.5 text-sm font-medium text-neutral-800 hover:bg-neutral-50"
              >
                Open {user.role} Dashboard
              </Link>
            ) : (
              <Link
                href="/register?role=manager"
                className="rounded-lg border border-neutral-300 bg-white px-5 py-2.5 text-sm font-medium text-neutral-800 hover:bg-neutral-50"
              >
                Register Your Mess
              </Link>
            )}
          </div>
        </div>

        <div className="md:col-span-5">
          <div className="overflow-hidden rounded-xl border border-neutral-200 bg-neutral-100">
            <img
              src="/images/sample-room.jpg"
              alt="Clean student study desk and bed inside a verified mess room"
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
        </div>
      </section>

      <section className="mt-10 grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-neutral-200 bg-white p-5">
          <Lock className="h-5 w-5 text-teal-700" />
          <h2 className="mt-3 text-sm font-semibold text-neutral-950">
            Zero Double-Booking
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-neutral-600">
            PostgreSQL row-level locks and a 10-minute checkout hold ensure two
            students never confirm the same seat.
          </p>
        </div>

        <div className="rounded-xl border border-neutral-200 bg-white p-5">
          <Building2 className="h-5 w-5 text-teal-700" />
          <h2 className="mt-3 text-sm font-semibold text-neutral-950">
            Multi-Tenant Hostels
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-neutral-600">
            Every hostel manager manages only their own seats and incoming
            bookings, verified by platform admins before going live.
          </p>
        </div>

        <div className="rounded-xl border border-neutral-200 bg-white p-5">
          <ShieldCheck className="h-5 w-5 text-teal-700" />
          <h2 className="mt-3 text-sm font-semibold text-neutral-950">
            Server-Verified SSLCommerz
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-neutral-600">
            Every BDT payment is validated directly against SSLCommerz before
            reserving your seat and issuing a receipt.
          </p>
        </div>
      </section>

      <section className="mt-12">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-neutral-950">
              Featured Verified Seats
            </h2>
            <p className="text-sm text-neutral-600">
              Ready to move in across verified student hostels.
            </p>
          </div>
          <Link
            href="/seats"
            className="text-sm font-semibold text-teal-700 hover:underline"
          >
            View all seats &rarr;
          </Link>
        </div>

        {loading ? (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-72 animate-pulse rounded-xl border border-neutral-200 bg-white"
              />
            ))}
          </div>
        ) : featured.length === 0 ? (
          <p className="mt-6 rounded-xl border border-dashed border-neutral-300 bg-white p-8 text-center text-sm text-neutral-600">
            No seats listed yet.
          </p>
        ) : (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((seat) => (
              <SeatCard key={seat.id} seat={seat} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
