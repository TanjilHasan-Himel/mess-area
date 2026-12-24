"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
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

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <h1 className="text-xl font-bold text-[#141413]">
          Create your account
        </h1>

        <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-lg bg-[#f6f6f4] p-1">
          <button
            type="button"
            onClick={() => setRole("student")}
            className={`rounded-md py-2 text-xs font-semibold transition-colors ${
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
            className={`rounded-md py-2 text-xs font-semibold transition-colors ${
              role === "manager"
                ? "bg-[#141413] text-white"
                : "text-slate-600 hover:text-[#141413]"
            }`}
          >
            Hostel Manager
          </button>
        </div>

        {error ? (
          <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          <div>
            <label
              htmlFor="reg-fullName"
              className="block text-xs font-medium text-slate-700"
            >
              Full name
            </label>
            <input
              id="reg-fullName"
              name="fullName"
              type="text"
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Tanvir Hasan"
              className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm focus:border-[#0f766e] focus:outline-none"
              required
            />
          </div>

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
              className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm focus:border-[#0f766e] focus:outline-none"
              required
            />
          </div>

          <div>
            <label
              htmlFor="reg-mobile"
              className="block text-xs font-medium text-slate-700"
            >
              Mobile
            </label>
            <input
              id="reg-mobile"
              name="mobile"
              type="tel"
              autoComplete="tel"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="017XXXXXXXX"
              className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm focus:border-[#0f766e] focus:outline-none"
              required
            />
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
              placeholder="Minimum 6 characters"
              className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm focus:border-[#0f766e] focus:outline-none"
              required
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#0f766e] text-sm font-semibold text-white transition-all hover:bg-[#115e59] disabled:opacity-70"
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
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<LoadingState label="Loading..." />}>
      <RegisterContent />
    </Suspense>
  );
}
