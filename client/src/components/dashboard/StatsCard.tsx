"use client";

import { useAuth } from "@/context/AuthContext";
import { getRoleTheme } from "@/lib/roleTheme";

export function StatsCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string | number;
  hint?: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-1.5 text-2xl font-bold text-[#141413] tabular-nums">
        {value}
      </p>
      {hint ? <p className="mt-1 text-xs text-slate-500">{hint}</p> : null}
    </div>
  );
}

export function StatusChart({
  title,
  items,
}: {
  title: string;
  items: { status: string; count: number }[];
}) {
  const { user, studentProfile } = useAuth();
  const theme = getRoleTheme(user, studentProfile);
  const max = Math.max(1, ...items.map((i) => i.count));

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <h3 className="text-sm font-semibold text-[#141413]">{title}</h3>
      {items.length === 0 ? (
        <p className="mt-4 text-xs text-slate-500">No records yet.</p>
      ) : (
        <div className="mt-4 space-y-3">
          {items.map((item) => {
            const width = Math.round((item.count / max) * 100);
            return (
              <div key={item.status} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium capitalize text-slate-700">
                    {item.status}
                  </span>
                  <span className="font-semibold text-[#141413] tabular-nums">
                    {item.count}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full transition-all ${theme.barBg}`}
                    style={{ width: `${width}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
