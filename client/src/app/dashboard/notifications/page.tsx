"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { NotificationItem } from "@/types";
import { LoadingState } from "@/components/ui/LoadingState";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorBanner } from "@/components/ui/ErrorBanner";

export default function NotificationsPage() {
  const { setUnreadCount } = useAuth();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await apiFetch<{
        notifications: NotificationItem[];
        unreadCount: number;
      }>("/notifications");
      const list = res.notifications || [];
      setItems(list);
      setUnreadCount(
        typeof res.unreadCount === "number"
          ? res.unreadCount
          : list.filter((n) => !n.is_read).length
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load notifications"
      );
    } finally {
      setLoading(false);
    }
  }, [setUnreadCount]);

  useEffect(() => {
    load();
  }, [load]);

  const markRead = async (id: string) => {
    setBusyId(id);
    // Update UI & header bell badge instantly
    setItems((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));
    try {
      const res = await apiFetch<{ unreadCount: number }>(
        `/notifications/${id}/read`,
        { method: "PATCH" }
      );
      if (typeof res.unreadCount === "number") {
        setUnreadCount(res.unreadCount);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to mark notification read"
      );
      await load();
    } finally {
      setBusyId(null);
    }
  };

  const markAllRead = async () => {
    setBusyId("all");
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    setUnreadCount(0);
    try {
      await apiFetch("/notifications/read-all", { method: "PATCH" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to mark all read");
      await load();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-neutral-950">Notifications</h1>
          <p className="text-sm text-neutral-600">
            Booking, payment, and verification updates.
          </p>
        </div>
        {items.some((n) => !n.is_read) ? (
          <button
            type="button"
            disabled={busyId === "all"}
            onClick={markAllRead}
            className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-medium text-neutral-800 hover:bg-neutral-50 disabled:opacity-60"
          >
            Mark all as read
          </button>
        ) : null}
      </div>

      {error ? <ErrorBanner message={error} onRetry={load} /> : null}

      {loading ? (
        <LoadingState label="Loading notifications..." />
      ) : items.length === 0 ? (
        <EmptyState
          title="All caught up"
          description="You have no notifications right now."
        />
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <div
              key={n.id}
              className={`flex flex-wrap items-start justify-between gap-3 rounded-xl border p-4 transition-colors ${
                n.is_read
                  ? "border-neutral-200 bg-white"
                  : "border-teal-200 bg-teal-50/40"
              }`}
            >
              <div>
                <p className="text-sm font-semibold text-neutral-900">
                  {n.title}
                </p>
                <p className="mt-1 text-xs text-neutral-700">{n.message}</p>
                <p className="mt-1.5 text-[11px] text-neutral-400">
                  {new Date(n.created_at).toLocaleString()}
                </p>
              </div>
              {!n.is_read ? (
                <button
                  type="button"
                  disabled={busyId === n.id}
                  onClick={() => markRead(n.id)}
                  className="rounded-lg border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-neutral-800 hover:bg-neutral-50 disabled:opacity-60"
                >
                  Mark read
                </button>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
