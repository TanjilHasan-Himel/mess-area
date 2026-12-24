"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Building2, GraduationCap } from "lucide-react";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import {
  managerOnboardingSchema,
  studentOnboardingSchema,
} from "@/lib/validation";
import { User } from "@/types";
import { ImageUploadField } from "@/components/ui/ImageUploadField";
import { BdMobileInput } from "@/components/ui/BdMobileInput";
import { TopProgressBar } from "@/components/ui/TopProgressBar";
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

function OnboardingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const roleParam = searchParams.get("role");
  const { user, setAuthSession, refreshUser } = useAuth();

  // Google users arriving without a chosen role see the 50/50 role picker first
  const [role, setRole] = useState<"student" | "manager" | null>(() => {
    if (roleParam === "manager") return "manager";
    if (roleParam === "student") return "student";
    return null;
  });

  const [fullName, setFullName] = useState(user?.fullName || "");
  const [mobile, setMobile] = useState(user?.mobile || "");
  const [locations, setLocations] = useState<{ cities: string[]; areas: string[] }>({
    cities: [],
    areas: [],
  });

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

    // Local signup already locked their role on /register
    if (user.authProvider !== "google" && !role) {
      setRole(user.role === "manager" ? "manager" : "student");
    } else if (roleParam === "manager" || roleParam === "student") {
      setRole(roleParam);
    }

    setManagerForm((prev) => ({
      ...prev,
      contactMobile: prev.contactMobile || user.mobile || "",
      contactEmail: prev.contactEmail || user.email,
    }));
  }, [user, role, roleParam, router]);

  const activeRole = role || "student";
  const theme = getRoleTheme(
    user,
    null,
    activeRole === "student" ? studentForm.gender : undefined,
    activeRole
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!role) return;
    setError("");

    if (fullName.trim().length < 2) {
      setError("Full name must be at least 2 characters");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    let validatedProfile: unknown;
    if (role === "student") {
      const parsed = studentOnboardingSchema.safeParse(studentForm);
      if (!parsed.success) {
        setError(parsed.error.issues[0]?.message || "Check student fields");
        window.scrollTo({ top: 0, behavior: "smooth" });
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
        contactMobile: managerForm.contactMobile || mobile,
        contactEmail: managerForm.contactEmail || user?.email || "",
        facilities,
      });
      if (!parsed.success) {
        setError(parsed.error.issues[0]?.message || "Check hostel details");
        window.scrollTo({ top: 0, behavior: "smooth" });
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
            mobile,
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
        <div className="animate-fade-up overflow-hidden rounded-xl border border-slate-200 bg-white">
          <TopProgressBar active={submitting} barClass={theme.barBg} />

          {/* Step 1 for Google users who haven't chosen Student vs Manager */}
          {!role ? (
            <div className="p-6 sm:p-8">
              <h1 className="text-center text-xl font-bold text-[#141413]">
                আপনি কি Student নাকি Hostel Manager?
              </h1>
              <p className="mt-1 text-center text-xs text-slate-500">
                Select one to open your registration form
              </p>

              <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4">
                <button
                  type="button"
                  onClick={() => setRole("student")}
                  className="group flex flex-col items-center rounded-xl border border-slate-200 bg-white p-4 text-center transition-all hover:border-purple-600 hover:bg-purple-50/40 sm:p-6"
                >
                  <img
                    src="/images/room-single.jpg"
                    alt="Student"
                    className="mb-3 h-24 w-full rounded-lg object-cover transition-transform duration-300 group-hover:scale-105 sm:h-32"
                  />
                  <GraduationCap className="h-5 w-5 text-purple-700" />
                  <span className="mt-1.5 text-sm font-bold text-[#141413]">
                    I am a Student
                  </span>
                  <span className="mt-0.5 text-[11px] text-slate-500">
                    Find &amp; book seats
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setRole("manager")}
                  className="group flex flex-col items-center rounded-xl border border-slate-200 bg-white p-4 text-center transition-all hover:border-emerald-600 hover:bg-emerald-50/40 sm:p-6"
                >
                  <img
                    src="/images/room-shared2.jpg"
                    alt="Hostel Manager"
                    className="mb-3 h-24 w-full rounded-lg object-cover transition-transform duration-300 group-hover:scale-105 sm:h-32"
                  />
                  <Building2 className="h-5 w-5 text-emerald-700" />
                  <span className="mt-1.5 text-sm font-bold text-[#141413]">
                    I am a Manager
                  </span>
                  <span className="mt-0.5 text-[11px] text-slate-500">
                    List &amp; manage mess
                  </span>
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Clean Photo Header (replaces AI gradient banner) */}
              <div className="relative h-36 w-full overflow-hidden bg-slate-900">
                <img
                  src={
                    role === "manager"
                      ? "/images/room-shared2.jpg"
                      : "/images/room-ladies.jpg"
                  }
                  alt={role === "manager" ? "Hostel Manager" : "Student"}
                  className="h-full w-full object-cover opacity-55"
                />
                <div className="absolute inset-0 flex items-end justify-between bg-gradient-to-t from-black/70 via-black/25 to-transparent p-6 text-white">
                  <div>
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${theme.badgeClass}`}
                    >
                      {role === "manager"
                        ? "Hostel Manager"
                        : "Student Registration"}
                    </span>
                    <h1 className="mt-1.5 text-xl font-bold">
                      Complete your profile
                    </h1>
                  </div>
                  {user?.authProvider === "google" ? (
                    <button
                      type="button"
                      onClick={() => {
                        setRole(null);
                        setError("");
                      }}
                      className="rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-[#141413] hover:bg-white"
                    >
                      Change role
                    </button>
                  ) : null}
                </div>
              </div>

              <div className="p-6 sm:p-8">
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

                  {/* Section 1: Personal Info */}
                  <div className="space-y-4">
                    <h2 className="border-b border-slate-200 pb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                      1. Personal Information
                    </h2>

                    {role === "student" ? (
                      <ImageUploadField
                        label="Student Photo (Upload Required)"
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
                      <RequiredLabel htmlFor="ob-fullName">
                        Full name
                      </RequiredLabel>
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
                        <RequiredLabel htmlFor="ob-mobile">
                          Mobile (Bangladesh)
                        </RequiredLabel>
                        <BdMobileInput
                          id="ob-mobile"
                          name="mobile"
                          value={mobile}
                          onChange={setMobile}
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
                            <RequiredLabel htmlFor="st-gender">
                              Gender
                            </RequiredLabel>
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
                              <option value="male">Male</option>
                              <option value="female">Female</option>
                              <option value="other">Other</option>
                            </select>
                          </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                          <div>
                            <RequiredLabel htmlFor="st-city">
                              City
                            </RequiredLabel>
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
                            <RequiredLabel htmlFor="st-area">
                              Area
                            </RequiredLabel>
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
                            Guardian mobile (Bangladesh)
                          </RequiredLabel>
                          <BdMobileInput
                            id="st-gmob"
                            name="guardianMobile"
                            value={studentForm.guardianMobile}
                            onChange={(val) =>
                              setStudentForm({
                                ...studentForm,
                                guardianMobile: val,
                              })
                            }
                            placeholder="018XXXXXXXX"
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
                              setManagerForm({
                                ...managerForm,
                                name: e.target.value,
                              })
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
                        <RequiredLabel htmlFor="mg-addr">
                          Full address
                        </RequiredLabel>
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
                        <RequiredLabel htmlFor="mg-desc">
                          Description
                        </RequiredLabel>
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

                  {error ? (
                    <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                      {error}
                    </div>
                  ) : null}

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
            </>
          )}
        </div>
      </div>
    </RoleGuard>
  );
}

export default function UnifiedOnboardingPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh]">
          <TopProgressBar active />
        </div>
      }
    >
      <OnboardingContent />
    </Suspense>
  );
}
