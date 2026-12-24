"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { Hostel, StudentProfile, User } from "@/types";

interface AuthContextValue {
  user: User | null;
  studentProfile: StudentProfile | null;
  hostel: Hostel | null;
  loading: boolean;
  refreshUser: () => Promise<User | null>;
  setAuthSession: (user: User, token?: string) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [studentProfile, setStudentProfile] = useState<StudentProfile | null>(null);
  const [hostel, setHostel] = useState<Hostel | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const data = await apiFetch<{
        user: User;
        studentProfile: StudentProfile | null;
        hostel: Hostel | null;
      }>("/auth/me");
      setUser(data.user);
      setStudentProfile(data.studentProfile);
      setHostel(data.hostel);
      return data.user;
    } catch {
      setUser(null);
      setStudentProfile(null);
      setHostel(null);
      if (typeof window !== "undefined") {
        localStorage.removeItem("ma_token");
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const setAuthSession = useCallback((nextUser: User, token?: string) => {
    setUser(nextUser);
    if (token && typeof window !== "undefined") {
      localStorage.setItem("ma_token", token);
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiFetch("/auth/logout", { method: "POST" });
    } catch {
      // ignore network error on logout
    }
    if (typeof window !== "undefined") {
      localStorage.removeItem("ma_token");
    }
    setUser(null);
    setStudentProfile(null);
    setHostel(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        studentProfile,
        hostel,
        loading,
        refreshUser,
        setAuthSession,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
