import { z } from "zod";
import { bdMobileSchema, trustedEmailSchema } from "./auth.validator.js";

const safeImageUrl = z
  .string()
  .trim()
  .refine(
    (val) => val.startsWith("https://") || val.startsWith("/images/"),
    "Image URL must start with https:// or /images/"
  );

export const studentOnboardingSchema = z.object({
  avatarUrl: safeImageUrl,
  institution: z.string().trim().min(2, "Institution is required").max(160),
  city: z.string().trim().min(2, "City is required").max(80),
  area: z.string().trim().min(2, "Area is required").max(100),
  presentAddress: z
    .string()
    .trim()
    .min(1, "Present address is required")
    .min(5, "Present address must be at least 5 characters")
    .max(500),
  permanentAddress: z
    .string()
    .trim()
    .min(1, "Permanent address is required")
    .min(5, "Permanent address must be at least 5 characters")
    .max(500),
  fatherName: z.string().trim().min(2, "Father name is required").max(120),
  motherName: z.string().trim().min(2, "Mother name is required").max(120),
  guardianMobile: bdMobileSchema,
  gender: z.enum(["male", "female", "other"]),
});

export const studentProfileUpdateSchema = studentOnboardingSchema.extend({
  fullName: z.string().trim().min(2, "Full name is required").max(120),
  mobile: bdMobileSchema,
  avatarUrl: safeImageUrl.optional(),
});

export const managerOnboardingSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Hostel/Mess name is required")
    .min(3, "Hostel/Mess name must be at least 3 characters")
    .max(160),
  description: z
    .string()
    .trim()
    .min(1, "Description is required")
    .min(3, "Description must be at least 3 characters")
    .max(1000, "Description must be under 1000 characters"),
  imageUrl: safeImageUrl,
  city: z.string().trim().min(2, "City is required").max(80),
  area: z.string().trim().min(2, "Area is required").max(100),
  address: z
    .string()
    .trim()
    .min(1, "Full address is required")
    .min(5, "Full address must be at least 5 characters")
    .max(500),
  contactMobile: bdMobileSchema,
  contactEmail: trustedEmailSchema,
  genderType: z.enum(["male", "female", "coed"]),
  totalRooms: z.coerce.number().int().min(1).max(500),
  messSize: z.coerce.number().int().min(1).max(2000),
  facilities: z.array(z.string().trim().min(1).max(40)).max(20).optional().default([]),
});

export const completeOnboardingSchema = z.discriminatedUnion("role", [
  z.object({
    fullName: z.string().trim().min(2, "Full name is required").max(120),
    mobile: bdMobileSchema,
    role: z.literal("student"),
    profile: studentOnboardingSchema,
  }),
  z.object({
    fullName: z.string().trim().min(2, "Full name is required").max(120),
    mobile: bdMobileSchema,
    role: z.literal("manager"),
    profile: managerOnboardingSchema,
  }),
]);
