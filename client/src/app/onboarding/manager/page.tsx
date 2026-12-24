"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { apiFetch } from "@/lib/api";
import { managerOnboardingSchema } from "@/lib/validation";
import { useAuth } from "@/context/AuthContext";

export default function ManagerOnboardingPage() {
  const router = useRouter();
  const { user, refreshUser } = useAuth();
  const [form, setForm] = useState({
    name: "",
    description: "",
    imageUrl: "/images/sample-room.jpg",
    city: "Dhaka",
    area: "",
    address: "",
    contactMobile: user?.mobile || "",
    contactEmail: user?.email || "",
    genderType: "male" as "male" | "female" | "coed",
    totalRooms: "8",
    messSize: "24",
    facilitiesText: "Wi-Fi, 3 Meals, CCTV, Filtered Water",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const facilities = form.facilitiesText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const parsed = managerOnboardingSchema.safeParse({
      ...form,
      facilities,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || "Please check hostel details");
      return;
    }

    setSubmitting(true);
    try {
      await apiFetch("/onboarding/manager", {
        method: "POST",
        body: JSON.stringify(parsed.data),
      });
      await refreshUser();
      router.push("/dashboard/manager");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save hostel");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <RoleGuard allowedRoles={["manager"]} requireOnboarding={false}>
      <div className="mx-auto max-w-2xl px-4 py-10">
        <div className="rounded-2xl border border-neutral-200 bg-white p-6 sm:p-8">
          <h1 className="text-xl font-bold text-neutral-950">
            Hostel / Mess Onboarding
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Register your mess workspace. An admin will verify your hostel
            before seats appear in public search.
          </p>

          {error ? (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-neutral-700">
                  Mess / Hostel Name
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Crescent Student Mess"
                  className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700">
                  Resident Type
                </label>
                <select
                  value={form.genderType}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      genderType: e.target.value as "male" | "female" | "coed",
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="coed">Co-ed</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700">
                Cover Image URL (https:// or /images/...)
              </label>
              <input
                type="text"
                value={form.imageUrl}
                onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-neutral-700">
                  City
                </label>
                <input
                  type="text"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700">
                  Area / Neighborhood
                </label>
                <input
                  type="text"
                  value={form.area}
                  onChange={(e) => setForm({ ...form, area: e.target.value })}
                  placeholder="e.g. Uttara Sector 11"
                  className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700">
                Full Street Address
              </label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-neutral-700">
                  Contact Mobile
                </label>
                <input
                  type="tel"
                  value={form.contactMobile}
                  onChange={(e) =>
                    setForm({ ...form, contactMobile: e.target.value })
                  }
                  placeholder="017XXXXXXXX"
                  className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700">
                  Contact Email
                </label>
                <input
                  type="email"
                  value={form.contactEmail}
                  onChange={(e) =>
                    setForm({ ...form, contactEmail: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                  required
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-neutral-700">
                  Total Rooms
                </label>
                <input
                  type="number"
                  min={1}
                  value={form.totalRooms}
                  onChange={(e) => setForm({ ...form, totalRooms: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700">
                  Mess Capacity (Members)
                </label>
                <input
                  type="number"
                  min={1}
                  value={form.messSize}
                  onChange={(e) => setForm({ ...form, messSize: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700">
                Facilities (comma separated)
              </label>
              <input
                type="text"
                value={form.facilitiesText}
                onChange={(e) =>
                  setForm({ ...form, facilitiesText: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700">
                Description
              </label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-neutral-900 py-2.5 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
            >
              {submitting ? "Submitting..." : "Submit Hostel for Verification"}
            </button>
          </form>
        </div>
      </div>
    </RoleGuard>
  );
}
