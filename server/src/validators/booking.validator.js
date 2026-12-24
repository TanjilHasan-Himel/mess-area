import { z } from "zod";

export const createBookingSchema = z.object({
  seatId: z.string().uuid("Valid seatId is required"),
  moveInDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Move-in date must be YYYY-MM-DD")
    .refine((val) => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      return new Date(val) >= today;
    }, "Move-in date cannot be in the past"),
  studentNote: z.string().trim().max(500).optional().default(""),
  idempotencyKey: z.string().trim().min(8).max(120).optional(),
});

export const updateBookingStatusSchema = z.object({
  status: z.enum(["approved", "rejected", "completed"]),
  managerNote: z.string().trim().max(500).optional().default(""),
});
