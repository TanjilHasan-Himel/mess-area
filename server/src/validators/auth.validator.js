import { z } from "zod";

const TRUSTED_DOMAINS = new Set([
  "gmail.com",
  "googlemail.com",
  "yahoo.com",
  "ymail.com",
  "outlook.com",
  "hotmail.com",
  "live.com",
  "icloud.com",
  "me.com",
  "proton.me",
  "protonmail.com",
]);

export const isTrustedEmailDomain = (email) => {
  const domain = String(email || "").toLowerCase().split("@")[1] || "";
  return (
    TRUSTED_DOMAINS.has(domain) ||
    domain.endsWith(".edu.bd") ||
    domain.endsWith(".ac.bd")
  );
};

export const normalizeBdMobile = (raw) => {
  const digits = String(raw || "").replace(/\D/g, "");
  if (digits.startsWith("880") && digits.length === 13) {
    return digits.slice(2);
  }
  return digits;
};

export const bdMobileSchema = z
  .string()
  .trim()
  .transform(normalizeBdMobile)
  .refine(
    (val) => /^01[3-9]\d{8}$/.test(val),
    "Enter an exact 11-digit BD mobile number (013–019XXXXXXXX)"
  );

export const trustedEmailSchema = z
  .string()
  .trim()
  .email("Valid email is required")
  .max(160)
  .refine(
    isTrustedEmailDomain,
    "Use a valid email from Gmail, Yahoo, Outlook, iCloud, Proton, or .edu.bd"
  );

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters").max(120),
  email: trustedEmailSchema,
  mobile: bdMobileSchema,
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

export const changePasswordSchema = z.object({
  currentPassword: z.string().optional().default(""),
  newPassword: z
    .string()
    .min(6, "New password must be at least 6 characters")
    .max(72),
});
