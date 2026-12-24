"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { NotificationItem } from "@/types";
import { LoadingState } from "@/components/ui/LoadingState";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorBanner } from "@/components/ui/ErrorBanner";

export default function NotificationsPage() {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await apiFetch<{ notifications: NotificationItem[] }>(
        "/notifications"
      );
      setItems(res.notifications || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load notifications");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const markRead = async (id: string) => {
    await apiFetch(`/notifications/${id}/read`, { method: "PATCH" });
    await load();
  };

  const markAllRead = async () => {
    await apiFetch("/notifications/read-all", { method: "PATCH" });
    await load();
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
            onClick={markAllRead}
            className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-medium text-neutral-800 hover:bg-neutral-50"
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
              className={`flex flex-wrap items-start justify-between gap-3 rounded-xl border p-4 ${
                n.is_read
                  ? "border-neutral-200 bg-white"
                  : "border-teal-200 bg-teal-50/40"
              }`}
            >
              <div>
                <p className="text-sm font-semibold text-neutral-900">{n.title}</p>
                <p className="mt-1 text-xs text-neutral-700">{n.message}</p>
                <p className="mt-1.5 text-[11px] text-neutral-400">
                  {new Date(n.created_at).toLocaleString()}
                </p>
              </div>
              {!n.is_read ? (
                <button
                  type="button"
                  onClick={() => markRead(n.id)}
                  className="rounded-lg border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-neutral-800 hover:bg-neutral-50"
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
