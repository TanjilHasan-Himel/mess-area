"use client";

import { isValidBdMobile, normalizeBdMobile } from "@/lib/validation";

export function BdMobileInput({
  id,
  name,
  value,
  onChange,
  required = true,
  placeholder = "017XXXXXXXX",
}: {
  id?: string;
  name?: string;
  value: string;
  onChange: (next11Digits: string) => void;
  required?: boolean;
  placeholder?: string;
}) {
  const digits = normalizeBdMobile(value);
  const isComplete = digits.length === 11;
  const isValid = isValidBdMobile(digits);

  return (
    <div>
      <div
        className={`mt-1 flex h-10 w-full overflow-hidden rounded-lg border bg-white transition-colors ${
          digits.length > 0 && !isValid && isComplete
            ? "border-red-400"
            : isValid
            ? "border-emerald-500"
            : "border-slate-300 focus-within:border-slate-900"
        }`}
      >
        <div className="flex shrink-0 items-center gap-1.5 border-r border-slate-200 bg-[#f6f6f4] px-2.5 text-xs font-semibold text-[#141413]">
          {/* Bangladesh Flag */}
          <svg
            aria-hidden="true"
            viewBox="0 0 24 16"
            className="h-3.5 w-5 rounded-[2px] border border-slate-200"
          >
            <rect width="24" height="16" fill="#006a4e" />
            <circle cx="10.5" cy="8" r="4.5" fill="#f42a41" />
          </svg>
          <span>+88</span>
        </div>

        <input
          id={id}
          name={name}
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          maxLength={11}
          value={digits}
          onChange={(e) => {
            const clean = e.target.value.replace(/\D/g, "").slice(0, 11);
            onChange(clean);
          }}
          placeholder={placeholder}
          required={required}
          className="h-full w-full bg-white px-3 text-sm tabular-nums text-[#141413] placeholder:text-slate-400 focus:outline-none"
        />
      </div>

      {digits.length > 0 ? (
        <p
          className={`mt-1 text-[11px] font-medium tabular-nums ${
            isValid
              ? "text-emerald-700"
              : isComplete
              ? "text-red-600"
              : "text-slate-500"
          }`}
        >
          {isValid
            ? "11/11 digits · Valid Bangladesh number"
            : isComplete
            ? "Must start with 013–019"
            : `${digits.length}/11 digits`}
        </p>
      ) : null}
    </div>
  );
}
