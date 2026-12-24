"use client";

import React, { useState } from "react";
import { Upload } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { FALLBACK_ROOM_IMAGE, resolveSafeImageUrl } from "@/lib/imageUrl";
import { compressImageForUpload, formatBytes } from "@/lib/imageCompress";

export function ImageUploadField({
  label,
  value,
  onChange,
  required = false,
  allowUrlPaste = true,
  isAvatar = false,
}: {
  label: string;
  value: string;
  onChange: (nextUrl: string) => void;
  required?: boolean;
  allowUrlPaste?: boolean;
  isAvatar?: boolean;
}) {
  const [uploading, setUploading] = useState(false);
  const [compressionNote, setCompressionNote] = useState("");
  const [error, setError] = useState("");

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setCompressionNote("");
    setUploading(true);

    try {
      const { file: compressedFile, originalBytes, compressedBytes } =
        await compressImageForUpload(file, isAvatar ? 600 : 1000, 0.82);

      const formData = new FormData();
      formData.append("image", compressedFile);
      const res = await apiFetch<{ url: string }>("/uploads/image", {
        method: "POST",
        body: formData,
      });

      onChange(res.url);
      setCompressionNote(
        `Optimized: ${formatBytes(originalBytes)} → ${formatBytes(
          compressedBytes
        )} (WebP)`
      );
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
        {required ? <span className="ml-0.5 text-red-600">*</span> : null}
      </label>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        {value || !isAvatar ? (
          <img
            src={value ? resolveSafeImageUrl(value) : FALLBACK_ROOM_IMAGE}
            alt="Preview"
            onError={(e) => {
              e.currentTarget.src = FALLBACK_ROOM_IMAGE;
            }}
            className={
              isAvatar
                ? "h-16 w-16 shrink-0 rounded-full border border-slate-200 object-cover"
                : "h-16 w-24 shrink-0 rounded-md border border-slate-200 object-cover"
            }
          />
        ) : (
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-dashed border-slate-300 bg-slate-50 text-[10px] font-medium text-slate-400">
            No photo
          </div>
        )}

        <div className="flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50">
              <Upload className="h-3.5 w-3.5 text-slate-700" />
              <span>
                {uploading
                  ? "Compressing & Uploading..."
                  : value
                  ? "Change Photo"
                  : "Upload Photo"}
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                disabled={uploading}
                className="sr-only"
              />
            </label>
            <span className="text-[11px] text-slate-500">
              Auto-compressed to WebP &middot; Max 5MB
            </span>
          </div>

          {compressionNote ? (
            <p className="text-[11px] font-medium text-emerald-700">
              {compressionNote}
            </p>
          ) : null}

          {allowUrlPaste ? (
            <input
              type="text"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder="Or paste https://... or /images/..."
              required={required}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs focus:border-slate-900 focus:outline-none"
            />
          ) : null}
        </div>
      </div>

      {error ? <p className="text-xs text-red-600">{error}</p> : null}
    </div>
  );
}
