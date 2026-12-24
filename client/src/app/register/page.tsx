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
      router.push(`/onboarding/${createdUser.role}`);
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
      <div className="rounded-2xl border border-neutral-200 bg-white p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-neutral-950">Create account</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Choose your role to get started on messArea.
        </p>

        <div className="mt-5 grid grid-cols-2 gap-2 rounded-xl border border-neutral-200 bg-neutral-50 p-1">
          <button
            type="button"
            onClick={() => setRole("student")}
            className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
              role === "student"
                ? "bg-neutral-900 text-white"
                : "text-neutral-700 hover:bg-white"
            }`}
          >
            Student (Find Seat)
          </button>
          <button
            type="button"
            onClick={() => setRole("manager")}
            className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
              role === "manager"
                ? "bg-neutral-900 text-white"
                : "text-neutral-700 hover:bg-white"
            }`}
          >
            Hostel Manager
          </button>
        </div>

        {error ? (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-neutral-700">
              Full Name
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Tanvir Hasan"
              className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700">
              Mobile Number
            </label>
            <input
              type="tel"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="017XXXXXXXX"
              className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
              required
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-neutral-900 py-2.5 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
          >
            {submitting ? "Creating account..." : `Sign up as ${role}`}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3 text-xs text-neutral-400">
          <div className="h-px flex-1 bg-neutral-200" />
          <span>OR</span>
          <div className="h-px flex-1 bg-neutral-200" />
        </div>

        <GoogleLoginButton role={role} onSuccess={afterSignup} />

        <p className="mt-5 text-center text-xs text-neutral-600">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-teal-700 hover:underline">
            Log in
          </Link>
        </p>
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
