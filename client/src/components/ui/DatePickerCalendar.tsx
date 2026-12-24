"use client";

import { useMemo, useState } from "react";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function toYMD(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function parseYMD(value: string): Date {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function DatePickerCalendar({
  value,
  onChange,
  minDate,
  accentClass = "bg-[#0f766e] text-white",
}: {
  value: string;
  onChange: (nextYmd: string) => void;
  minDate?: string;
  accentClass?: string;
}) {
  const todayStr = useMemo(() => toYMD(new Date()), []);
  const minStr = minDate || todayStr;
  const selectedDate = useMemo(() => parseYMD(value || minStr), [value, minStr]);

  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(selectedDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(selectedDate.getMonth());

  const cells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const items: (number | null)[] = [];
    for (let i = 0; i < firstDay; i++) items.push(null);
    for (let d = 1; d <= daysInMonth; d++) items.push(d);
    return items;
  }, [viewYear, viewMonth]);

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const setPreset = (daysAhead: number | "next_month_first") => {
    const d = new Date();
    if (daysAhead === "next_month_first") {
      d.setMonth(d.getMonth() + 1, 1);
    } else {
      d.setDate(d.getDate() + daysAhead);
    }
    const ymd = toYMD(d);
    onChange(ymd);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
    setOpen(false);
  };

  const formattedLabel = selectedDate.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex h-11 w-full items-center justify-between rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-medium text-[#141413] transition-colors hover:border-slate-400 focus:border-[#0f766e] focus:outline-none"
      >
        <span>{formattedLabel}</span>
        <CalendarIcon className="h-4 w-4 text-slate-500" />
      </button>

      {open ? (
        <div className="mt-2 rounded-xl border border-slate-200 bg-white p-4 shadow-lg">
          <div className="flex items-center justify-between pb-3">
            <button
              type="button"
              onClick={prevMonth}
              aria-label="Previous month"
              className="rounded-full p-1.5 text-slate-600 hover:bg-slate-100"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-sm font-bold text-[#141413]">
              {MONTHS[viewMonth]} {viewYear}
            </span>
            <button
              type="button"
              onClick={nextMonth}
              aria-label="Next month"
              className="rounded-full p-1.5 text-slate-600 hover:bg-slate-100"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center">
            {WEEKDAYS.map((wd) => (
              <span
                key={wd}
                className="py-1 text-[11px] font-semibold text-slate-400"
              >
                {wd}
              </span>
            ))}

            {cells.map((day, idx) => {
              if (!day) return <span key={`empty-${idx}`} />;
              const ymd = `${viewYear}-${String(viewMonth + 1).padStart(
                2,
                "0"
              )}-${String(day).padStart(2, "0")}`;
              const disabled = ymd < minStr;
              const isSelected = ymd === value;
              const isToday = ymd === todayStr;

              return (
                <button
                  key={ymd}
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    onChange(ymd);
                    setOpen(false);
                  }}
                  className={`flex h-9 w-full items-center justify-center rounded-full text-xs font-medium tabular-nums transition-colors ${
                    disabled
                      ? "cursor-not-allowed text-slate-300"
                      : isSelected
                      ? `${accentClass} font-bold`
                      : isToday
                      ? "border border-slate-900 font-semibold text-[#141413] hover:bg-slate-100"
                      : "text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setPreset(1)}
                className="rounded-md bg-[#f6f6f4] px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-200"
              >
                Tomorrow
              </button>
              <button
                type="button"
                onClick={() => setPreset("next_month_first")}
                className="rounded-md bg-[#f6f6f4] px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-200"
              >
                1st Next Month
              </button>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-[11px] font-semibold text-slate-600 hover:text-[#141413]"
            >
              Done
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
