"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { apiFetch } from "@/lib/api";
import { Hostel, StudentProfile, User } from "@/types";

interface AuthContextValue {
  user: User | null;
  studentProfile: StudentProfile | null;
  hostel: Hostel | null;
  hasSession: boolean;
  unreadCount: number;
  loading: boolean;
  refreshUser: () => Promise<User | null>;
  refreshUnreadCount: () => Promise<number>;
  setUnreadCount: React.Dispatch<React.SetStateAction<number>>;
  setAuthSession: (user: User, token?: string) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({
  initialHasSession = false,
  children,
}: {
  initialHasSession?: boolean;
  children: React.ReactNode;
}) {
  const [user, setUser] = useState<User | null>(null);
  const [studentProfile, setStudentProfile] = useState<StudentProfile | null>(
    null
  );
  const [hostel, setHostel] = useState<Hostel | null>(null);
  const [hasSession, setHasSession] = useState(initialHasSession);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const refreshUnreadCount = useCallback(async () => {
    try {
      const data = await apiFetch<{ unreadCount: number }>(
        "/notifications/unread-count"
      );
      const count = data.unreadCount || 0;
      setUnreadCount(count);
      return count;
    } catch {
      return 0;
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const data = await apiFetch<{
        user: User;
        studentProfile: StudentProfile | null;
        hostel: Hostel | null;
        unreadCount?: number;
      }>("/auth/me");
      setUser(data.user);
      setStudentProfile(data.studentProfile);
      setHostel(data.hostel);
      setHasSession(true);
      if (typeof data.unreadCount === "number") {
        setUnreadCount(data.unreadCount);
      }
      return data.user;
    } catch {
      setUser(null);
      setStudentProfile(null);
      setHostel(null);
      setHasSession(false);
      setUnreadCount(0);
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

  // Keep notification badge fresh across tabs and role updates while visible
  useEffect(() => {
    if (!user) return;

    const handleVisible = () => {
      if (document.visibilityState === "visible") {
        refreshUnreadCount();
      }
    };

    const interval = window.setInterval(handleVisible, 20000);
    window.addEventListener("focus", handleVisible);
    document.addEventListener("visibilitychange", handleVisible);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", handleVisible);
      document.removeEventListener("visibilitychange", handleVisible);
    };
  }, [user, refreshUnreadCount]);

  const setAuthSession = useCallback((nextUser: User, token?: string) => {
    setUser(nextUser);
    setHasSession(true);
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
    setHasSession(false);
    setUnreadCount(0);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        studentProfile,
        hostel,
        hasSession,
        unreadCount,
        loading,
        refreshUser,
        refreshUnreadCount,
        setUnreadCount,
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
