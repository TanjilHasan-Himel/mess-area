export interface CompressedImageResult {
  file: File;
  originalBytes: number;
  compressedBytes: number;
}

export async function compressImageForUpload(
  inputFile: File,
  maxDimension = 900,
  quality = 0.82
): Promise<CompressedImageResult> {
  const originalBytes = inputFile.size;

  if (typeof window === "undefined" || !inputFile.type.startsWith("image/")) {
    return { file: inputFile, originalBytes, compressedBytes: originalBytes };
  }

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(inputFile);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);

      let { width, height } = img;
      if (width > maxDimension || height > maxDimension) {
        if (width > height) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve({ file: inputFile, originalBytes, compressedBytes: originalBytes });
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve({ file: inputFile, originalBytes, compressedBytes: originalBytes });
            return;
          }
          const baseName = inputFile.name.replace(/\.[^.]+$/, "") || "photo";
          const compressedFile = new File([blob], `${baseName}.webp`, {
            type: "image/webp",
          });
          resolve({
            file: compressedFile,
            originalBytes,
            compressedBytes: compressedFile.size,
          });
        },
        "image/webp",
        quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve({ file: inputFile, originalBytes, compressedBytes: originalBytes });
    };

    img.src = objectUrl;
  });
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
