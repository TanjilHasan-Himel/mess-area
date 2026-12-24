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
import { getRoleTheme } from "@/lib/roleTheme";

function RequiredLabel({
  htmlFor,
  children,
}: {
  htmlFor?: string;
  children: React.ReactNode;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="block text-xs font-medium text-slate-700"
    >
      {children}
      <span className="ml-0.5 text-red-600">*</span>
    </label>
  );
}

export default function UnifiedOnboardingPage() {
  const router = useRouter();
  const { user, setAuthSession, refreshUser } = useAuth();

  const [role, setRole] = useState<"student" | "manager">(
    user?.role === "manager" ? "manager" : "student"
  );
  const [fullName, setFullName] = useState(user?.fullName || "");
  const [mobile, setMobile] = useState(user?.mobile || "");

  const [studentForm, setStudentForm] = useState({
    avatarUrl: "",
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

  const [managerForm, setManagerForm] = useState({
    name: "",
    description: "",
    imageUrl: "",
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

  const theme = getRoleTheme(
    user,
    null,
    role === "student" ? studentForm.gender : undefined,
    role
  );

  const canSwitchRole = user?.authProvider === "google";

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
      setError(err instanceof Error ? err.message : "Failed to save profile");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <RoleGuard requireOnboarding={false}>
      <div className="mx-auto max-w-2xl px-4 py-10">
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className={`px-6 py-5 text-white ${theme.gradientBg}`}>
            <span className="inline-block rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide">
              {role === "manager" ? "Hostel Manager" : "Student"} Registration
            </span>
            <h1 className="mt-2 text-xl font-bold">Complete your profile</h1>
            <p className="mt-0.5 text-xs text-white/85">
              All fields marked with * are required.
            </p>
          </div>

          <div className="p-6 sm:p-8">
            {canSwitchRole ? (
              <div className="mb-6 grid grid-cols-2 gap-1.5 rounded-lg bg-[#f6f6f4] p-1">
                <button
                  type="button"
                  onClick={() => setRole("student")}
                  className={`rounded-md py-2 text-xs font-semibold ${
                    role === "student"
                      ? "bg-[#141413] text-white"
                      : "text-slate-600 hover:text-[#141413]"
                  }`}
                >
                  Student
                </button>
                <button
                  type="button"
                  onClick={() => setRole("manager")}
                  className={`rounded-md py-2 text-xs font-semibold ${
                    role === "manager"
                      ? "bg-[#141413] text-white"
                      : "text-slate-600 hover:text-[#141413]"
                  }`}
                >
                  Hostel Manager
                </button>
              </div>
            ) : null}

            {error ? (
              <div className="mb-5 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {error}
              </div>
            ) : null}

            <form onSubmit={handleSubmit} className="space-y-6">
              <datalist id="ob-cities">
                {locations.cities.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
              <datalist id="ob-areas">
                {locations.areas.map((a) => (
                  <option key={a} value={a} />
                ))}
              </datalist>
              {/* Section 1: Account & Identity */}
              <div className="space-y-4">
                <h2 className="border-b border-slate-200 pb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                  1. Personal Information
                </h2>

                {role === "student" ? (
                  <ImageUploadField
                    label="Student Passport / Profile Photo (Upload Required)"
                    value={studentForm.avatarUrl}
                    onChange={(url) =>
                      setStudentForm({ ...studentForm, avatarUrl: url })
                    }
                    required
                    allowUrlPaste={false}
                    isAvatar
                  />
                ) : null}

                <div>
                  <RequiredLabel htmlFor="ob-fullName">Full name</RequiredLabel>
                  <input
                    id="ob-fullName"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                    required
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <RequiredLabel htmlFor="ob-email">Email</RequiredLabel>
                    <input
                      id="ob-email"
                      type="email"
                      value={user?.email || ""}
                      readOnly
                      className="mt-1 h-10 w-full cursor-not-allowed rounded-lg border border-slate-200 bg-slate-100 px-3 text-sm text-slate-600"
                    />
                  </div>
                  <div>
                    <RequiredLabel htmlFor="ob-mobile">Mobile</RequiredLabel>
                    <input
                      id="ob-mobile"
                      type="tel"
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      placeholder="017XXXXXXXX"
                      className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                      required
                    />
                  </div>
                </div>
              </div>

              {role === "student" ? (
                <>
                  {/* Section 2: Academic & Location */}
                  <div className="space-y-4">
                    <h2 className="border-b border-slate-200 pb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                      2. Academic &amp; Address Details
                    </h2>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <RequiredLabel htmlFor="st-inst">
                          Institution
                        </RequiredLabel>
                        <input
                          id="st-inst"
                          type="text"
                          value={studentForm.institution}
                          onChange={(e) =>
                            setStudentForm({
                              ...studentForm,
                              institution: e.target.value,
                            })
                          }
                          placeholder="Dhaka University"
                          className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                          required
                        />
                      </div>
                      <div>
                        <RequiredLabel htmlFor="st-gender">Gender</RequiredLabel>
                        <select
                          id="st-gender"
                          value={studentForm.gender}
                          onChange={(e) =>
                            setStudentForm({
                              ...studentForm,
                              gender: e.target.value as
                                | "male"
                                | "female"
                                | "other",
                            })
                          }
                          className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                        >
                          <option value="male">Male (Purple theme)</option>
                          <option value="female">
                            Female (Light Maroon theme)
                          </option>
                          <option value="other">Other</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <RequiredLabel htmlFor="st-city">City</RequiredLabel>
                        <input
                          id="st-city"
                          type="text"
                          list="ob-cities"
                          value={studentForm.city}
                          onChange={(e) =>
                            setStudentForm({
                              ...studentForm,
                              city: e.target.value,
                            })
                          }
                          className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                          required
                        />
                      </div>
                      <div>
                        <RequiredLabel htmlFor="st-area">Area</RequiredLabel>
                        <input
                          id="st-area"
                          type="text"
                          list="ob-areas"
                          value={studentForm.area}
                          onChange={(e) =>
                            setStudentForm({
                              ...studentForm,
                              area: e.target.value,
                            })
                          }
                          placeholder="Dhanmondi"
                          className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <RequiredLabel htmlFor="st-pres">
                        Present address
                      </RequiredLabel>
                      <input
                        id="st-pres"
                        type="text"
                        value={studentForm.presentAddress}
                        onChange={(e) =>
                          setStudentForm({
                            ...studentForm,
                            presentAddress: e.target.value,
                          })
                        }
                        className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                        required
                      />
                    </div>

                    <div>
                      <RequiredLabel htmlFor="st-perm">
                        Permanent address
                      </RequiredLabel>
                      <input
                        id="st-perm"
                        type="text"
                        value={studentForm.permanentAddress}
                        onChange={(e) =>
                          setStudentForm({
                            ...studentForm,
                            permanentAddress: e.target.value,
                          })
                        }
                        className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                        required
                      />
                    </div>
                  </div>

                  {/* Section 3: Guardian Verification */}
                  <div className="space-y-4">
                    <h2 className="border-b border-slate-200 pb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                      3. Guardian Details
                    </h2>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <RequiredLabel htmlFor="st-father">
                          Father&apos;s name
                        </RequiredLabel>
                        <input
                          id="st-father"
                          type="text"
                          value={studentForm.fatherName}
                          onChange={(e) =>
                            setStudentForm({
                              ...studentForm,
                              fatherName: e.target.value,
                            })
                          }
                          className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                          required
                        />
                      </div>
                      <div>
                        <RequiredLabel htmlFor="st-mother">
                          Mother&apos;s name
                        </RequiredLabel>
                        <input
                          id="st-mother"
                          type="text"
                          value={studentForm.motherName}
                          onChange={(e) =>
                            setStudentForm({
                              ...studentForm,
                              motherName: e.target.value,
                            })
                          }
                          className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <RequiredLabel htmlFor="st-gmob">
                        Guardian mobile
                      </RequiredLabel>
                      <input
                        id="st-gmob"
                        type="tel"
                        value={studentForm.guardianMobile}
                        onChange={(e) =>
                          setStudentForm({
                            ...studentForm,
                            guardianMobile: e.target.value,
                          })
                        }
                        placeholder="018XXXXXXXX"
                        className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                        required
                      />
                    </div>
                  </div>
                </>
              ) : (
                <div className="space-y-4">
                  <h2 className="border-b border-slate-200 pb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                    2. Hostel / Mess Information
                  </h2>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <RequiredLabel htmlFor="mg-name">
                        Hostel / Mess name
                      </RequiredLabel>
                      <input
                        id="mg-name"
                        type="text"
                        value={managerForm.name}
                        onChange={(e) =>
                          setManagerForm({ ...managerForm, name: e.target.value })
                        }
                        placeholder="Crescent Student Mess"
                        className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                        required
                      />
                    </div>
                    <div>
                      <RequiredLabel htmlFor="mg-gender">
                        Resident type
                      </RequiredLabel>
                      <select
                        id="mg-gender"
                        value={managerForm.genderType}
                        onChange={(e) =>
                          setManagerForm({
                            ...managerForm,
                            genderType: e.target.value as
                              | "male"
                              | "female"
                              | "coed",
                          })
                        }
                        className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                      >
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                        <option value="coed">Co-ed</option>
                      </select>
                    </div>
                  </div>

                  <ImageUploadField
                    label="Hostel Cover Photo (Upload Required)"
                    value={managerForm.imageUrl}
                    onChange={(url) =>
                      setManagerForm({ ...managerForm, imageUrl: url })
                    }
                    required
                    allowUrlPaste={false}
                  />

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <RequiredLabel htmlFor="mg-city">City</RequiredLabel>
                      <input
                        id="mg-city"
                        type="text"
                        list="ob-cities"
                        value={managerForm.city}
                        onChange={(e) =>
                          setManagerForm({
                            ...managerForm,
                            city: e.target.value,
                          })
                        }
                        className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                        required
                      />
                    </div>
                    <div>
                      <RequiredLabel htmlFor="mg-area">Area</RequiredLabel>
                      <input
                        id="mg-area"
                        type="text"
                        list="ob-areas"
                        value={managerForm.area}
                        onChange={(e) =>
                          setManagerForm({
                            ...managerForm,
                            area: e.target.value,
                          })
                        }
                        placeholder="Uttara Sector 11"
                        className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <RequiredLabel htmlFor="mg-addr">Full address</RequiredLabel>
                    <input
                      id="mg-addr"
                      type="text"
                      value={managerForm.address}
                      onChange={(e) =>
                        setManagerForm({
                          ...managerForm,
                          address: e.target.value,
                        })
                      }
                      className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                      required
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <RequiredLabel htmlFor="mg-rooms">
                        Total rooms
                      </RequiredLabel>
                      <input
                        id="mg-rooms"
                        type="number"
                        min={1}
                        value={managerForm.totalRooms}
                        onChange={(e) =>
                          setManagerForm({
                            ...managerForm,
                            totalRooms: e.target.value,
                          })
                        }
                        className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                        required
                      />
                    </div>
                    <div>
                      <RequiredLabel htmlFor="mg-size">
                        Mess capacity
                      </RequiredLabel>
                      <input
                        id="mg-size"
                        type="number"
                        min={1}
                        value={managerForm.messSize}
                        onChange={(e) =>
                          setManagerForm({
                            ...managerForm,
                            messSize: e.target.value,
                          })
                        }
                        className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <RequiredLabel htmlFor="mg-fac">
                      Facilities (comma separated)
                    </RequiredLabel>
                    <input
                      id="mg-fac"
                      type="text"
                      value={managerForm.facilitiesText}
                      onChange={(e) =>
                        setManagerForm({
                          ...managerForm,
                          facilitiesText: e.target.value,
                        })
                      }
                      className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                      required
                    />
                  </div>

                  <div>
                    <RequiredLabel htmlFor="mg-desc">Description</RequiredLabel>
                    <textarea
                      id="mg-desc"
                      rows={3}
                      value={managerForm.description}
                      onChange={(e) =>
                        setManagerForm({
                          ...managerForm,
                          description: e.target.value,
                        })
                      }
                      placeholder="Short description of rules, meal schedule, and nearby landmarks..."
                      className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-sm"
                      required
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className={`flex h-11 w-full items-center justify-center gap-2 rounded-lg text-sm font-semibold text-white transition-all disabled:opacity-70 ${theme.solidBg} ${theme.solidHoverBg}`}
              >
                {submitting ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                    <span>Saving profile...</span>
                  </>
                ) : (
                  "Save and continue"
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </RoleGuard>
  );
}
