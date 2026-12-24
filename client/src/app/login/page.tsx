"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { loginSchema } from "@/lib/validation";
import { useAuth } from "@/context/AuthContext";
import { User } from "@/types";
import { GoogleLoginButton } from "@/components/auth/GoogleLoginButton";
import { TopProgressBar } from "@/components/ui/TopProgressBar";

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl");
  const { user, loading, setAuthSession, refreshUser } = useAuth();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Redirect authenticated users out of /login immediately
  useEffect(() => {
    if (loading || !user) return;
    if (!user.onboardingCompleted && user.role !== "admin") {
      router.replace("/onboarding");
      return;
    }
    if (callbackUrl && callbackUrl.startsWith("/")) {
      router.replace(callbackUrl);
      return;
    }
    router.replace(`/dashboard/${user.role}`);
  }, [user, loading, callbackUrl, router]);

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

  if (loading || user) {
    return (
      <div className="min-h-[60vh]">
        <TopProgressBar active />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="animate-fade-up overflow-hidden rounded-xl border border-slate-200 bg-white">
        <TopProgressBar active={submitting} />

        <div className="p-6 sm:p-8">
          <h1 className="text-xl font-bold text-[#141413]">Log in</h1>

          {error ? (
            <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
            <div>
              <label
                htmlFor="login-identifier"
                className="block text-xs font-medium text-slate-700"
              >
                Email or mobile
              </label>
              <input
                id="login-identifier"
                name="identifier"
                type="text"
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="student@messarea.com"
                className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm focus:border-[#0f766e] focus:outline-none"
                required
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-medium text-slate-700"
              >
                Password
              </label>
              <input
                id="login-password"
                name="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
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
                  <span>Signing in...</span>
                </>
              ) : (
                "Log in"
              )}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
            <div className="h-px flex-1 bg-slate-200" />
            <span>or</span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          <GoogleLoginButton onSuccess={navigateAfterLogin} />

          <div className="mt-5 flex items-center justify-center gap-2 text-[11px] text-slate-500">
            <span>Demo:</span>
            <button
              type="button"
              onClick={() => fillDemo("student@messarea.com")}
              className="font-medium text-slate-700 hover:underline"
            >
              Student
            </button>
            <span>&middot;</span>
            <button
              type="button"
              onClick={() => fillDemo("manager@messarea.com")}
              className="font-medium text-slate-700 hover:underline"
            >
              Manager
            </button>
            <span>&middot;</span>
            <button
              type="button"
              onClick={() => fillDemo("admin@messarea.com")}
              className="font-medium text-slate-700 hover:underline"
            >
              Admin
            </button>
          </div>

          <p className="mt-4 text-center text-xs text-slate-600">
            New here?{" "}
            <Link
              href="/register"
              className="font-semibold text-[#0f766e] hover:underline"
            >
              Create account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh]">
          <TopProgressBar active />
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
