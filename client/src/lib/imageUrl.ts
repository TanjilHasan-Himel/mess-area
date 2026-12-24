export const FALLBACK_ROOM_IMAGE = "/images/sample-room.jpg";

export function resolveSafeImageUrl(url?: string | null): string {
  if (!url) return FALLBACK_ROOM_IMAGE;
  const trimmed = url.trim();
  if (trimmed.startsWith("https://") || trimmed.startsWith("/images/")) {
    return trimmed;
  }
  return FALLBACK_ROOM_IMAGE;
}

export function formatRoomType(roomType?: string): string {
  const labels: Record<string, string> = {
    single: "Single Room",
    shared_2: "2-Share Room",
    shared_3: "3-Share Room",
    shared_4: "4-Share Room",
    dorm: "Dormitory",
  };
  return roomType ? labels[roomType] || roomType : "Seat";
}
