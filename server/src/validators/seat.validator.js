import { z } from "zod";

const optionalImageUrl = z
  .string()
  .trim()
  .refine(
    (val) => !val || val.startsWith("https://") || val.startsWith("/images/"),
    "Image URL must start with https:// or /images/"
  )
  .optional()
  .default("");

export const createSeatSchema = z.object({
  roomNo: z.string().trim().min(1, "Room number is required").max(30),
  seatLabel: z.string().trim().min(1, "Seat label is required").max(50),
  roomType: z.enum(["single", "shared_2", "shared_3", "shared_4", "dorm"]),
  monthlyRent: z.coerce.number().positive("Monthly rent must be greater than 0").max(100000),
  advanceDeposit: z.coerce.number().min(0).max(100000).optional().default(0),
  imageUrl: optionalImageUrl,
  amenities: z.array(z.string().trim().min(1).max(40)).max(15).optional().default([]),
});

export const updateSeatSchema = z.object({
  roomNo: z.string().trim().min(1).max(30).optional(),
  seatLabel: z.string().trim().min(1).max(50).optional(),
  roomType: z.enum(["single", "shared_2", "shared_3", "shared_4", "dorm"]).optional(),
  monthlyRent: z.coerce.number().positive().max(100000).optional(),
  advanceDeposit: z.coerce.number().min(0).max(100000).optional(),
  imageUrl: optionalImageUrl.optional(),
  amenities: z.array(z.string().trim().min(1).max(40)).max(15).optional(),
  status: z.enum(["available", "maintenance"]).optional(),
});

export const seatQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  city: z.string().trim().max(80).optional(),
  area: z.string().trim().max(100).optional(),
  gender: z.enum(["male", "female", "coed", ""]).optional(),
  roomType: z.enum(["single", "shared_2", "shared_3", "shared_4", "dorm", ""]).optional(),
  facility: z.string().trim().max(50).optional(),
  minRent: z.coerce.number().min(0).optional(),
  maxRent: z.coerce.number().min(0).optional(),
  availableOnly: z.enum(["true", "false"]).optional(),
  sort: z.enum(["newest", "rent_asc", "rent_desc"]).optional().default("newest"),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(9),
});
