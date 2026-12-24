"use client";

import React, { useState } from "react";
import { Upload } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { FALLBACK_ROOM_IMAGE, resolveSafeImageUrl } from "@/lib/imageUrl";

export function ImageUploadField({
  label,
  value,
  onChange,
  required = false,
}: {
  label: string;
  value: string;
  onChange: (nextUrl: string) => void;
  required?: boolean;
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("image", file);
      const res = await apiFetch<{ url: string }>("/uploads/image", {
        method: "POST",
        body: formData,
      });
      onChange(res.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <label className="block text-xs font-medium text-slate-700">
        {label}
      </label>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <img
          src={resolveSafeImageUrl(value)}
          alt="Preview"
          onError={(e) => {
            e.currentTarget.src = FALLBACK_ROOM_IMAGE;
          }}
          className="h-16 w-24 shrink-0 rounded-md border border-slate-200 object-cover"
        />

        <div className="flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50">
              <Upload className="h-3.5 w-3.5 text-[#0f766e]" />
              <span>{uploading ? "Uploading..." : "Upload Photo"}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                disabled={uploading}
                className="sr-only"
              />
            </label>
            <span className="text-[11px] text-slate-500">
              JPG/PNG/WebP up to 5MB (Supabase Storage)
            </span>
          </div>

          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Or paste https://... or /images/..."
            required={required}
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs focus:border-[#0f766e] focus:outline-none"
          />
        </div>
      </div>

      {error ? <p className="text-xs text-red-600">{error}</p> : null}
    </div>
  );
}
