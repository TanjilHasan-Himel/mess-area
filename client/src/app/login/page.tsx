"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { loginSchema } from "@/lib/validation";
import { useAuth } from "@/context/AuthContext";
import { User } from "@/types";
import { GoogleLoginButton } from "@/components/auth/GoogleLoginButton";
import { LoadingState } from "@/components/ui/LoadingState";

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl");
  const { setAuthSession, refreshUser } = useAuth();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const navigateAfterLogin = async (loggedUser: User) => {
    await refreshUser();
    if (!loggedUser.onboardingCompleted && loggedUser.role !== "admin") {
      router.push(`/onboarding/${loggedUser.role}`);
      return;
    }
    if (callbackUrl && callbackUrl.startsWith("/")) {
      router.push(callbackUrl);
      return;
    }
    router.push(`/dashboard/${loggedUser.role}`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const parsed = loginSchema.safeParse({ identifier, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || "Invalid input");
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiFetch<{ user: User; token: string }>("/auth/login", {
        method: "POST",
        body: JSON.stringify(parsed.data),
      });
      setAuthSession(data.user, data.token);
      await navigateAfterLogin(data.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (email: string) => {
    setIdentifier(email);
    setPassword("Password123!");
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-2xl border border-neutral-200 bg-white p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-neutral-950">Welcome back</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Log in with your email or mobile number.
        </p>

        {error ? (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-neutral-700">
              Email or Mobile Number
            </label>
            <input
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="student@messarea.com or 017..."
              className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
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
              placeholder="Enter your password"
              className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
              required
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-neutral-900 py-2.5 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
          >
            {submitting ? "Signing in..." : "Log in"}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3 text-xs text-neutral-400">
          <div className="h-px flex-1 bg-neutral-200" />
          <span>OR</span>
          <div className="h-px flex-1 bg-neutral-200" />
        </div>

        <GoogleLoginButton onSuccess={navigateAfterLogin} />

        <div className="mt-6 rounded-xl border border-neutral-200 bg-neutral-50 p-3 text-xs">
          <p className="font-semibold text-neutral-800">Quick Demo Logins</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => fillDemo("student@messarea.com")}
              className="rounded border border-neutral-300 bg-white px-2.5 py-1 hover:bg-neutral-100"
            >
              Student
            </button>
            <button
              type="button"
              onClick={() => fillDemo("manager@messarea.com")}
              className="rounded border border-neutral-300 bg-white px-2.5 py-1 hover:bg-neutral-100"
            >
              Manager
            </button>
            <button
              type="button"
              onClick={() => fillDemo("admin@messarea.com")}
              className="rounded border border-neutral-300 bg-white px-2.5 py-1 hover:bg-neutral-100"
            >
              Admin
            </button>
          </div>
        </div>

        <p className="mt-5 text-center text-xs text-neutral-600">
          New to messArea?{" "}
          <Link href="/register" className="font-semibold text-teal-700 hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoadingState label="Loading login..." />}>
      <LoginContent />
    </Suspense>
  );
}
