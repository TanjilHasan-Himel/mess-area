"use client";

import { GoogleLogin, GoogleOAuthProvider } from "@react-oauth/google";
import { useState } from "react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Role, User } from "@/types";

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";

function InnerGoogleButton({
  role,
  onSuccess,
}: {
  role?: Exclude<Role, "admin">;
  onSuccess: (user: User) => void;
}) {
  const { setAuthSession } = useAuth();
  const [error, setError] = useState("");

  return (
    <div className="w-full space-y-2 overflow-hidden">
      <div className="flex w-full justify-center">
        <GoogleLogin
          onSuccess={async (res) => {
            if (!res.credential) return;
            setError("");
            try {
              const data = await apiFetch<{ user: User; token: string }>(
                "/auth/google",
                {
                  method: "POST",
                  body: JSON.stringify({ credential: res.credential, role }),
                }
              );
              setAuthSession(data.user, data.token);
              onSuccess(data.user);
            } catch (err) {
              setError(
                err instanceof Error ? err.message : "Google login failed"
              );
            }
          }}
          onError={() =>
            setError("Google sign-in popup was cancelled or failed")
          }
          width="260"
        />
      </div>
      {error ? (
        <p className="text-center text-xs text-red-600">{error}</p>
      ) : null}
    </div>
  );
}

export function GoogleLoginButton({
  role,
  onSuccess,
}: {
  role?: Exclude<Role, "admin">;
  onSuccess: (user: User) => void;
}) {
  if (!GOOGLE_CLIENT_ID) {
    return (
      <div className="rounded-md border border-slate-200 bg-[#f6f6f4] px-3 py-2 text-center text-xs text-slate-500">
        Google Sign-In activates once <code>NEXT_PUBLIC_GOOGLE_CLIENT_ID</code> is set.
      </div>
    );
  }

  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <InnerGoogleButton role={role} onSuccess={onSuccess} />
    </GoogleOAuthProvider>
  );
}
