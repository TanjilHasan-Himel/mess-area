import { z } from "zod";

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
  presentAddress: z.string().trim().min(5, "Present address is required").max(500),
  permanentAddress: z.string().trim().min(5, "Permanent address is required").max(500),
  fatherName: z.string().trim().min(2, "Father name is required").max(120),
  motherName: z.string().trim().min(2, "Mother name is required").max(120),
  guardianMobile: z
    .string()
    .trim()
    .regex(/^(\+?88)?01[3-9]\d{8}$/, "Enter a valid guardian mobile number"),
  gender: z.enum(["male", "female", "other"]),
});

export const studentProfileUpdateSchema = studentOnboardingSchema.extend({
  fullName: z.string().trim().min(2, "Full name is required").max(120),
  mobile: z
    .string()
    .trim()
    .regex(/^(\+?88)?01[3-9]\d{8}$/, "Enter a valid BD mobile number (01XXXXXXXXX)"),
  avatarUrl: safeImageUrl.optional(),
});

export const managerOnboardingSchema = z.object({
  name: z.string().trim().min(3, "Hostel/Mess name is required").max(160),
  description: z.string().trim().max(1000).optional().default(""),
  imageUrl: safeImageUrl,
  city: z.string().trim().min(2, "City is required").max(80),
  area: z.string().trim().min(2, "Area is required").max(100),
  address: z.string().trim().min(5, "Full address is required").max(500),
  contactMobile: z
    .string()
    .trim()
    .regex(/^(\+?88)?01[3-9]\d{8}$/, "Enter a valid contact mobile number"),
  contactEmail: z.string().trim().email("Valid contact email is required").max(160),
  genderType: z.enum(["male", "female", "coed"]),
  totalRooms: z.coerce.number().int().min(1).max(500),
  messSize: z.coerce.number().int().min(1).max(2000),
  facilities: z.array(z.string().trim().min(1).max(40)).max(20).optional().default([]),
});

export const completeOnboardingSchema = z.discriminatedUnion("role", [
  z.object({
    fullName: z.string().trim().min(2, "Full name is required").max(120),
    mobile: z
      .string()
      .trim()
      .regex(/^(\+?88)?01[3-9]\d{8}$/, "Enter a valid BD mobile number (01XXXXXXXXX)"),
    role: z.literal("student"),
    profile: studentOnboardingSchema,
  }),
  z.object({
    fullName: z.string().trim().min(2, "Full name is required").max(120),
    mobile: z
      .string()
      .trim()
      .regex(/^(\+?88)?01[3-9]\d{8}$/, "Enter a valid BD mobile number (01XXXXXXXXX)"),
    role: z.literal("manager"),
    profile: managerOnboardingSchema,
  }),
]);
