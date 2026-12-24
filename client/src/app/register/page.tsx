"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Building2, CheckCircle2, GraduationCap } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { registerSchema } from "@/lib/validation";
import { useAuth } from "@/context/AuthContext";
import { User } from "@/types";
import { GoogleLoginButton } from "@/components/auth/GoogleLoginButton";
import { LoadingState } from "@/components/ui/LoadingState";

function RegisterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialRole =
    searchParams.get("role") === "manager" ? "manager" : "student";

  const { setAuthSession, refreshUser } = useAuth();
  const [role, setRole] = useState<"student" | "manager">(initialRole);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const afterSignup = async (createdUser: User) => {
    await refreshUser();
    if (!createdUser.onboardingCompleted && createdUser.role !== "admin") {
      router.push("/onboarding");
      return;
    }
    router.push(`/dashboard/${createdUser.role}`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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

  const roleLabel = role === "student" ? "Student" : "Hostel Manager";

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Step 1 Role Picker Context */}
        <div className="min-w-0 space-y-5 lg:col-span-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#0f766e]">
              Step 1 of 2 &middot; Choose Account Role
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#141413]">
              আপনি কি Student নাকি Hostel Manager?
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Select your role below. After creating your account or signing in
              with Google, Step 2 collects your role-specific details.
            </p>
          </div>

          <div className="space-y-3">
            <button
              type="button"
              onClick={() => setRole("student")}
              className={`w-full rounded-lg border p-4 text-left transition-colors ${
                role === "student"
                  ? "border-[#0f766e] bg-[#f6f6f4]"
                  : "border-slate-200 bg-white hover:border-slate-300"
              }`}
            >
              <div className="flex items-start gap-3">
                <GraduationCap className="mt-0.5 h-5 w-5 shrink-0 text-[#0f766e]" />
                <div>
                  <p className="text-sm font-bold text-[#141413]">
                    I&apos;m a Student
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Find verified seats near campus, pay online &amp; track stay
                    history.
                  </p>
                  <p className="mt-2 text-[11px] font-medium text-slate-500">
                    Step 2: Institution, addresses &amp; guardian details
                  </p>
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setRole("manager")}
              className={`w-full rounded-lg border p-4 text-left transition-colors ${
                role === "manager"
                  ? "border-[#0f766e] bg-[#f6f6f4]"
                  : "border-slate-200 bg-white hover:border-slate-300"
              }`}
            >
              <div className="flex items-start gap-3">
                <Building2 className="mt-0.5 h-5 w-5 shrink-0 text-[#0f766e]" />
                <div>
                  <p className="text-sm font-bold text-[#141413]">
                    I&apos;m a Hostel Manager
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    List your mess, upload photos, approve bookings &amp; export
                    monthly reports.
                  </p>
                  <p className="mt-2 text-[11px] font-medium text-slate-500">
                    Step 2: Mess location, size, rooms &amp; photo upload
                  </p>
                </div>
              </div>
            </button>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4 text-xs text-slate-600">
            <p className="flex items-center gap-1.5 font-semibold text-[#141413]">
              <CheckCircle2 className="h-4 w-4 text-[#0f766e]" />
              Google Sign-In Pre-fill
            </p>
            <p className="mt-1">
              If you continue with Google, we import your name &amp; email and
              send you straight to Step 2 to add your mobile number and profile.
            </p>
          </div>
        </div>

        {/* Account Form */}
        <div className="min-w-0 lg:col-span-7">
          <div className="rounded-lg border border-slate-200 bg-white p-6 sm:p-8">
            <h2 className="text-xl font-bold text-[#141413]">
              Create {roleLabel} Account
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Start with your basic login details or continue with Google.
            </p>

            {error ? (
              <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {error}
              </div>
            ) : null}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="reg-fullName"
                  className="block text-xs font-medium text-slate-700"
                >
                  Full Name
                </label>
                <input
                  id="reg-fullName"
                  name="fullName"
                  type="text"
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Tanvir Hasan"
                  className="mt-1 h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm focus:border-[#0f766e] focus:outline-none"
                  required
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="reg-email"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Email
                  </label>
                  <input
                    id="reg-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1 h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm focus:border-[#0f766e] focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label
                    htmlFor="reg-mobile"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Mobile Number
                  </label>
                  <input
                    id="reg-mobile"
                    name="mobile"
                    type="tel"
                    autoComplete="tel"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="017XXXXXXXX"
                    className="mt-1 h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm focus:border-[#0f766e] focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="reg-password"
                  className="block text-xs font-medium text-slate-700"
                >
                  Password
                </label>
                <input
                  id="reg-password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="mt-1 h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm focus:border-[#0f766e] focus:outline-none"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="h-11 w-full rounded-md bg-[#0f766e] text-sm font-semibold text-white hover:bg-[#115e59] disabled:opacity-50"
              >
                {submitting
                  ? "Creating account..."
                  : `Continue as ${roleLabel} →`}
              </button>
            </form>

            <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
              <div className="h-px flex-1 bg-slate-200" />
              <span>OR</span>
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
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<LoadingState label="Loading registration..." />}>
      <RegisterContent />
    </Suspense>
  );
}
