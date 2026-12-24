"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Building2, GraduationCap } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { registerSchema } from "@/lib/validation";
import { useAuth } from "@/context/AuthContext";
import { User } from "@/types";
import { GoogleLoginButton } from "@/components/auth/GoogleLoginButton";
import { BdMobileInput } from "@/components/ui/BdMobileInput";
import { TopProgressBar } from "@/components/ui/TopProgressBar";

function RegisterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialParamRole = searchParams.get("role");

  const { user, loading, setAuthSession, refreshUser } = useAuth();

  const [role, setRole] = useState<"student" | "manager" | null>(
    initialParamRole === "manager"
      ? "manager"
      : initialParamRole === "student"
      ? "student"
      : null
  );
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Redirect already authenticated users out of /register
  useEffect(() => {
    if (loading || !user) return;
    if (!user.onboardingCompleted && user.role !== "admin") {
      router.replace("/onboarding");
      return;
    }
    router.replace(`/dashboard/${user.role}`);
  }, [user, loading, router]);

  const afterSignup = async (createdUser: User) => {
    await refreshUser();
    if (!createdUser.onboardingCompleted && createdUser.role !== "admin") {
      router.push(role ? `/onboarding?role=${role}` : "/onboarding");
      return;
    }
    router.push(`/dashboard/${createdUser.role}`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!role) return;
    setError("");

    const parsed = registerSchema.safeParse({
      fullName,
      email,
      mobile,
      password,
      role,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || "Invalid details");
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiFetch<{ user: User; token: string }>(
        "/auth/register",
        {
          method: "POST",
          body: JSON.stringify(parsed.data),
        }
      );
      setAuthSession(data.user, data.token);
      await afterSignup(data.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || user) {
    return (
      <div className="min-h-[60vh]">
        <TopProgressBar active />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <div className="animate-fade-up overflow-hidden rounded-xl border border-slate-200 bg-white">
        <TopProgressBar
          active={submitting}
          barClass={role === "manager" ? "bg-emerald-600" : "bg-purple-700"}
        />

        {/* Step A: 50/50 Half-Page Role Ask (side-by-side even on mobile) */}
        {!role ? (
          <div className="p-6 sm:p-8">
            <h1 className="text-center text-xl font-bold text-[#141413]">
              আপনি কি Student নাকি Hostel Manager?
            </h1>
            <p className="mt-1 text-center text-xs text-slate-500">
              Choose your account type to continue
            </p>

            <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4">
              <button
                type="button"
                onClick={() => setRole("student")}
                className="group flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-4 text-center transition-all hover:border-purple-600 hover:bg-purple-50/40 sm:p-6"
              >
                <div className="mb-3 overflow-hidden rounded-lg">
                  <img
                    src="/images/room-single.jpg"
                    alt="Student"
                    className="h-20 w-full object-cover transition-transform duration-300 group-hover:scale-105 sm:h-28"
                  />
                </div>
                <GraduationCap className="h-5 w-5 text-purple-700" />
                <span className="mt-1.5 text-sm font-bold text-[#141413]">
                  I am a Student
                </span>
                <span className="mt-0.5 text-[11px] text-slate-500">
                  Book &amp; stay
                </span>
              </button>

              <button
                type="button"
                onClick={() => setRole("manager")}
                className="group flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-4 text-center transition-all hover:border-emerald-600 hover:bg-emerald-50/40 sm:p-6"
              >
                <div className="mb-3 overflow-hidden rounded-lg">
                  <img
                    src="/images/room-shared2.jpg"
                    alt="Hostel Manager"
                    className="h-20 w-full object-cover transition-transform duration-300 group-hover:scale-105 sm:h-28"
                  />
                </div>
                <Building2 className="h-5 w-5 text-emerald-700" />
                <span className="mt-1.5 text-sm font-bold text-[#141413]">
                  I am a Manager
                </span>
                <span className="mt-0.5 text-[11px] text-slate-500">
                  Host &amp; manage
                </span>
              </button>
            </div>

            <p className="mt-6 text-center text-xs text-slate-600">
              Already have an account?{" "}
              <Link
                href="/login"
                className="font-semibold text-[#0f766e] hover:underline"
              >
                Log in
              </Link>
            </p>
          </div>
        ) : (
          /* Step B: Clean Form for the Chosen Role Only */
          <div>
            <div className="relative h-28 w-full overflow-hidden bg-slate-900">
              <img
                src={
                  role === "manager"
                    ? "/images/room-shared2.jpg"
                    : "/images/room-single.jpg"
                }
                alt={role === "manager" ? "Hostel Manager" : "Student"}
                className="h-full w-full object-cover opacity-55"
              />
              <div className="absolute inset-0 flex items-center justify-between px-6 text-white">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-white/85">
                    {role === "manager" ? "Hostel Manager" : "Student"} Account
                  </p>
                  <h1 className="text-xl font-bold">Create your account</h1>
                </div>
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
              </div>
            </div>

            <div className="p-6 sm:p-8">
              {error ? (
                <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {error}
                </div>
              ) : null}

              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div>
                  <label
                    htmlFor="reg-fullName"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Full name <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="reg-fullName"
                    name="fullName"
                    type="text"
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Tanvir Hasan"
                    className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm focus:border-slate-900 focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="reg-email"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Email (Gmail, Yahoo, Outlook, or .edu.bd){" "}
                    <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="reg-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@gmail.com"
                    className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm focus:border-slate-900 focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="reg-mobile"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Mobile (Bangladesh) <span className="text-red-600">*</span>
                  </label>
                  <BdMobileInput
                    id="reg-mobile"
                    name="mobile"
                    value={mobile}
                    onChange={setMobile}
                  />
                </div>

                <div>
                  <label
                    htmlFor="reg-password"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Password <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="reg-password"
                    name="password"
                    type="password"
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm focus:border-slate-900 focus:outline-none"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className={`flex h-11 w-full items-center justify-center gap-2 rounded-lg text-sm font-semibold text-white transition-all disabled:opacity-70 ${
                    role === "manager"
                      ? "bg-emerald-700 hover:bg-emerald-800"
                      : "bg-purple-700 hover:bg-purple-800"
                  }`}
                >
                  {submitting ? (
                    <>
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                      <span>Creating account...</span>
                    </>
                  ) : (
                    "Continue"
                  )}
                </button>
              </form>

              <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
                <div className="h-px flex-1 bg-slate-200" />
                <span>or</span>
                <div className="h-px flex-1 bg-slate-200" />
              </div>

              <GoogleLoginButton role={role} onSuccess={afterSignup} />

              <p className="mt-5 text-center text-xs text-slate-600">
                Already have an account?{" "}
                <Link
                  href="/login"
                  className="font-semibold text-[#0f766e] hover:underline"
                >
                  Log in
                </Link>
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh]">
          <TopProgressBar active />
        </div>
      }
    >
      <RegisterContent />
    </Suspense>
  );
}
