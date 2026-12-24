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
      router.push("/onboarding");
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
      <div className="rounded-lg border border-slate-200 bg-white p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-[#141413]">Welcome back</h1>
        <p className="mt-1 text-sm text-slate-600">
          Log in with your email or mobile number.
        </p>

        {error ? (
          <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700">
              Email or Mobile Number
            </label>
            <input
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="student@messarea.com or 017..."
              className="mt-1 h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm focus:border-[#0f766e] focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="mt-1 h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm focus:border-[#0f766e] focus:outline-none"
              required
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="h-10 w-full rounded-md bg-[#0f766e] text-sm font-semibold text-white hover:bg-[#115e59] disabled:opacity-50"
          >
            {submitting ? "Signing in..." : "Log in"}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
          <div className="h-px flex-1 bg-slate-200" />
          <span>OR</span>
          <div className="h-px flex-1 bg-slate-200" />
        </div>

        <GoogleLoginButton onSuccess={navigateAfterLogin} />

        <div className="mt-6 rounded-md border border-slate-200 bg-[#f6f6f4] p-3 text-xs">
          <p className="font-semibold text-slate-800">Quick Demo Logins</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => fillDemo("student@messarea.com")}
              className="rounded border border-slate-300 bg-white px-2.5 py-1 hover:bg-slate-50"
            >
              Student
            </button>
            <button
              type="button"
              onClick={() => fillDemo("manager@messarea.com")}
              className="rounded border border-slate-300 bg-white px-2.5 py-1 hover:bg-slate-50"
            >
              Manager
            </button>
            <button
              type="button"
              onClick={() => fillDemo("admin@messarea.com")}
              className="rounded border border-slate-300 bg-white px-2.5 py-1 hover:bg-slate-50"
            >
              Admin
            </button>
          </div>
        </div>

        <p className="mt-5 text-center text-xs text-slate-600">
          New to messArea?{" "}
          <Link href="/register" className="font-semibold text-[#0f766e] hover:underline">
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
