import { z } from "zod";

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters").max(120),
  email: z.string().trim().email("Valid email is required").max(160),
  mobile: z
    .string()
    .trim()
    .regex(/^(\+?88)?01[3-9]\d{8}$/, "Enter a valid Bangladeshi mobile number (e.g. 017XXXXXXXX)"),
  password: z.string().min(6, "Password must be at least 6 characters").max(72),
  role: z.enum(["student", "manager"], {
    errorMap: () => ({ message: "Role must be student or manager" }),
  }),
});

export const loginSchema = z.object({
  identifier: z.string().trim().min(3, "Email or mobile is required"),
  password: z.string().min(1, "Password is required"),
});

export const googleAuthSchema = z.object({
  credential: z.string().min(10, "Google credential is required"),
  role: z.enum(["student", "manager"]).optional(),
});
