"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { apiFetch } from "@/lib/api";
import { studentOnboardingSchema } from "@/lib/validation";
import { useAuth } from "@/context/AuthContext";

export default function StudentOnboardingPage() {
  const router = useRouter();
  const { refreshUser } = useAuth();
  const [form, setForm] = useState({
    institution: "",
    city: "Dhaka",
    area: "",
    presentAddress: "",
    permanentAddress: "",
    fatherName: "",
    motherName: "",
    guardianMobile: "",
    gender: "male" as "male" | "female" | "other",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const parsed = studentOnboardingSchema.safeParse(form);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || "Please check all fields");
      return;
    }

    setSubmitting(true);
    try {
      await apiFetch("/onboarding/student", {
        method: "POST",
        body: JSON.stringify(parsed.data),
      });
      await refreshUser();
      router.push("/dashboard/student");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save profile");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <RoleGuard allowedRoles={["student"]} requireOnboarding={false}>
      <div className="mx-auto max-w-2xl px-4 py-10">
        <div className="rounded-2xl border border-neutral-200 bg-white p-6 sm:p-8">
          <h1 className="text-xl font-bold text-neutral-950">
            Student Onboarding
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Complete your academic &amp; guardian details to unlock nearby seat
            recommendations and online booking.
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
                  University / College / Institution
                </label>
                <input
                  type="text"
                  value={form.institution}
                  onChange={(e) => setForm({ ...form, institution: e.target.value })}
                  placeholder="e.g. Dhaka University"
                  className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700">
                  Gender
                </label>
                <select
                  value={form.gender}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      gender: e.target.value as "male" | "female" | "other",
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-neutral-700">
                  Preferred City
                </label>
                <input
                  type="text"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  placeholder="e.g. Dhaka"
                  className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700">
                  Preferred Area
                </label>
                <input
                  type="text"
                  value={form.area}
                  onChange={(e) => setForm({ ...form, area: e.target.value })}
                  placeholder="e.g. Dhanmondi"
                  className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700">
                Present Address
              </label>
              <input
                type="text"
                value={form.presentAddress}
                onChange={(e) => setForm({ ...form, presentAddress: e.target.value })}
                className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700">
                Permanent Address
              </label>
              <input
                type="text"
                value={form.permanentAddress}
                onChange={(e) =>
                  setForm({ ...form, permanentAddress: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-neutral-700">
                  Father&apos;s Name
                </label>
                <input
                  type="text"
                  value={form.fatherName}
                  onChange={(e) => setForm({ ...form, fatherName: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700">
                  Mother&apos;s Name
                </label>
                <input
                  type="text"
                  value={form.motherName}
                  onChange={(e) => setForm({ ...form, motherName: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700">
                  Guardian Mobile
                </label>
                <input
                  type="tel"
                  value={form.guardianMobile}
                  onChange={(e) =>
                    setForm({ ...form, guardianMobile: e.target.value })
                  }
                  placeholder="018XXXXXXXX"
                  className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-neutral-900 py-2.5 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
            >
              {submitting ? "Saving..." : "Complete Student Profile"}
            </button>
          </form>
        </div>
      </div>
    </RoleGuard>
  );
}
