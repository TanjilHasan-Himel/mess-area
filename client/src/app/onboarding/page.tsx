"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import {
  managerOnboardingSchema,
  studentOnboardingSchema,
} from "@/lib/validation";
import { User } from "@/types";
import { ImageUploadField } from "@/components/ui/ImageUploadField";

export default function UnifiedOnboardingPage() {
  const router = useRouter();
  const { user, setAuthSession, refreshUser } = useAuth();

  const [role, setRole] = useState<"student" | "manager">(
    user?.role === "manager" ? "manager" : "student"
  );
  const [fullName, setFullName] = useState(user?.fullName || "");
  const [mobile, setMobile] = useState(user?.mobile || "");

  // Student fields
  const [studentForm, setStudentForm] = useState({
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

  // Manager fields
  const [managerForm, setManagerForm] = useState({
    name: "",
    description: "",
    imageUrl: "/images/room-single.jpg",
    city: "Dhaka",
    area: "",
    address: "",
    contactMobile: "",
    contactEmail: user?.email || "",
    genderType: "male" as "male" | "female" | "coed",
    totalRooms: "8",
    messSize: "24",
    facilitiesText: "Wi-Fi, 3 Meals, CCTV, Filtered Water",
  });

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!user) return;
    if (user.onboardingCompleted) {
      router.replace(`/dashboard/${user.role}`);
      return;
    }
    setFullName((prev) => prev || user.fullName);
    setMobile((prev) => prev || user.mobile || "");
    if (user.role === "manager" || user.role === "student") {
      setRole(user.role);
    }
    setManagerForm((prev) => ({
      ...prev,
      contactMobile: prev.contactMobile || user.mobile || "",
      contactEmail: prev.contactEmail || user.email,
    }));
  }, [user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (fullName.trim().length < 2) {
      setError("Full name must be at least 2 characters");
      return;
    }
    if (!/^(\+?88)?01[3-9]\d{8}$/.test(mobile.trim())) {
      setError("Enter a valid Bangladeshi mobile number (01XXXXXXXXX)");
      return;
    }

    let validatedProfile: unknown;
    if (role === "student") {
      const parsed = studentOnboardingSchema.safeParse(studentForm);
      if (!parsed.success) {
        setError(parsed.error.issues[0]?.message || "Check student fields");
        return;
      }
      validatedProfile = parsed.data;
    } else {
      const facilities = managerForm.facilitiesText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const parsed = managerOnboardingSchema.safeParse({
        ...managerForm,
        contactMobile: managerForm.contactMobile || mobile.trim(),
        contactEmail: managerForm.contactEmail || user?.email || "",
        facilities,
      });
      if (!parsed.success) {
        setError(parsed.error.issues[0]?.message || "Check hostel details");
        return;
      }
      validatedProfile = parsed.data;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch<{ user: User; token: string }>(
        "/onboarding/complete",
        {
          method: "POST",
          body: JSON.stringify({
            fullName: fullName.trim(),
            mobile: mobile.trim(),
            role,
            profile: validatedProfile,
          }),
        }
      );
      setAuthSession(res.user, res.token);
      await refreshUser();
      router.push(`/dashboard/${res.user.role}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to complete profile");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <RoleGuard requireOnboarding={false}>
      <div className="mx-auto max-w-2xl px-4 py-10">
        <div className="rounded-lg border border-slate-200 bg-white p-6 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0f766e]">
            Step 2 of 2 &middot; Complete Your Profile
          </p>
          <h1 className="mt-1 text-2xl font-bold text-[#141413]">
            Finish setting up your {role === "manager" ? "Hostel Manager" : "Student"} account
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Verify your contact details and complete your profile before accessing
            the dashboard or booking seats.
          </p>

          {/* Role Toggle (only editable before onboarding completes) */}
          <div className="mt-5 grid grid-cols-2 gap-2 rounded-md border border-slate-200 bg-[#f6f6f4] p-1">
            <button
              type="button"
              onClick={() => setRole("student")}
              className={`rounded py-2 text-xs font-semibold ${
                role === "student"
                  ? "bg-[#141413] text-white"
                  : "text-slate-700 hover:bg-white"
              }`}
            >
              Student Profile
            </button>
            <button
              type="button"
              onClick={() => setRole("manager")}
              className={`rounded py-2 text-xs font-semibold ${
                role === "manager"
                  ? "bg-[#141413] text-white"
                  : "text-slate-700 hover:bg-white"
              }`}
            >
              Hostel Manager Profile
            </button>
          </div>

          {error ? (
            <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Full Name
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Email (Verified)
                </label>
                <input
                  type="email"
                  value={user?.email || ""}
                  readOnly
                  className="mt-1 h-10 w-full cursor-not-allowed rounded-md border border-slate-200 bg-slate-100 px-3 text-sm text-slate-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Mobile Number (Required)
              </label>
              <input
                type="tel"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="017XXXXXXXX"
                className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 text-sm"
                required
              />
            </div>

            {role === "student" ? (
              <div className="space-y-4 border-t border-slate-200 pt-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      University / College / Institution
                    </label>
                    <input
                      type="text"
                      value={studentForm.institution}
                      onChange={(e) =>
                        setStudentForm({ ...studentForm, institution: e.target.value })
                      }
                      placeholder="e.g. Dhaka University"
                      className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Gender
                    </label>
                    <select
                      value={studentForm.gender}
                      onChange={(e) =>
                        setStudentForm({
                          ...studentForm,
                          gender: e.target.value as "male" | "female" | "other",
                        })
                      }
                      className="mt-1 h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm"
                    >
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Preferred City
                    </label>
                    <input
                      type="text"
                      value={studentForm.city}
                      onChange={(e) =>
                        setStudentForm({ ...studentForm, city: e.target.value })
                      }
                      className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Preferred Area
                    </label>
                    <input
                      type="text"
                      value={studentForm.area}
                      onChange={(e) =>
                        setStudentForm({ ...studentForm, area: e.target.value })
                      }
                      placeholder="e.g. Dhanmondi"
                      className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 text-sm"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Present Address
                  </label>
                  <input
                    type="text"
                    value={studentForm.presentAddress}
                    onChange={(e) =>
                      setStudentForm({ ...studentForm, presentAddress: e.target.value })
                    }
                    className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 text-sm"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Permanent Address
                  </label>
                  <input
                    type="text"
                    value={studentForm.permanentAddress}
                    onChange={(e) =>
                      setStudentForm({
                        ...studentForm,
                        permanentAddress: e.target.value,
                      })
                    }
                    className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 text-sm"
                    required
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Father&apos;s Name
                    </label>
                    <input
                      type="text"
                      value={studentForm.fatherName}
                      onChange={(e) =>
                        setStudentForm({ ...studentForm, fatherName: e.target.value })
                      }
                      className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Mother&apos;s Name
                    </label>
                    <input
                      type="text"
                      value={studentForm.motherName}
                      onChange={(e) =>
                        setStudentForm({ ...studentForm, motherName: e.target.value })
                      }
                      className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Guardian Mobile
                    </label>
                    <input
                      type="tel"
                      value={studentForm.guardianMobile}
                      onChange={(e) =>
                        setStudentForm({
                          ...studentForm,
                          guardianMobile: e.target.value,
                        })
                      }
                      placeholder="018XXXXXXXX"
                      className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 text-sm"
                      required
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4 border-t border-slate-200 pt-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Mess / Hostel Name
                    </label>
                    <input
                      type="text"
                      value={managerForm.name}
                      onChange={(e) =>
                        setManagerForm({ ...managerForm, name: e.target.value })
                      }
                      placeholder="e.g. Crescent Student Mess"
                      className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Resident Type
                    </label>
                    <select
                      value={managerForm.genderType}
                      onChange={(e) =>
                        setManagerForm({
                          ...managerForm,
                          genderType: e.target.value as "male" | "female" | "coed",
                        })
                      }
                      className="mt-1 h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm"
                    >
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="coed">Co-ed</option>
                    </select>
                  </div>
                </div>

                <ImageUploadField
                  label="Hostel Cover Photo"
                  value={managerForm.imageUrl}
                  onChange={(url) =>
                    setManagerForm({ ...managerForm, imageUrl: url })
                  }
                  required
                />

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      City
                    </label>
                    <input
                      type="text"
                      value={managerForm.city}
                      onChange={(e) =>
                        setManagerForm({ ...managerForm, city: e.target.value })
                      }
                      className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Area / Neighborhood
                    </label>
                    <input
                      type="text"
                      value={managerForm.area}
                      onChange={(e) =>
                        setManagerForm({ ...managerForm, area: e.target.value })
                      }
                      placeholder="e.g. Uttara Sector 11"
                      className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 text-sm"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Full Address
                  </label>
                  <input
                    type="text"
                    value={managerForm.address}
                    onChange={(e) =>
                      setManagerForm({ ...managerForm, address: e.target.value })
                    }
                    className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 text-sm"
                    required
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Total Rooms
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={managerForm.totalRooms}
                      onChange={(e) =>
                        setManagerForm({ ...managerForm, totalRooms: e.target.value })
                      }
                      className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Mess Capacity (Members)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={managerForm.messSize}
                      onChange={(e) =>
                        setManagerForm({ ...managerForm, messSize: e.target.value })
                      }
                      className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 text-sm"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Facilities (comma separated)
                  </label>
                  <input
                    type="text"
                    value={managerForm.facilitiesText}
                    onChange={(e) =>
                      setManagerForm({
                        ...managerForm,
                        facilitiesText: e.target.value,
                      })
                    }
                    className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    value={managerForm.description}
                    onChange={(e) =>
                      setManagerForm({ ...managerForm, description: e.target.value })
                    }
                    className="mt-1 w-full rounded-md border border-slate-300 p-3 text-sm"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="h-11 w-full rounded-md bg-[#0f766e] text-sm font-semibold text-white hover:bg-[#115e59] disabled:opacity-50"
            >
              {submitting ? "Saving Profile..." : "Save & Go to Dashboard →"}
            </button>
          </form>
        </div>
      </div>
    </RoleGuard>
  );
}
