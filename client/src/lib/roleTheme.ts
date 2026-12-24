import { Role, StudentProfile, User } from "@/types";

export interface RoleTheme {
  label: string;
  gradientBg: string;
  solidBg: string;
  solidHoverBg: string;
  softBg: string;
  accentText: string;
  accentBorder: string;
  badgeClass: string;
  barBg: string;
}

export function getRoleTheme(
  user?: User | null,
  studentProfile?: StudentProfile | null,
  explicitGender?: "male" | "female" | "other",
  explicitRole?: Role
): RoleTheme {
  const role = explicitRole || user?.role;

  // Hostel Manager: Green gradient across site
  if (role === "manager") {
    return {
      label: "Manager",
      gradientBg: "bg-gradient-to-r from-emerald-800 via-emerald-700 to-green-600",
      solidBg: "bg-gradient-to-r from-emerald-700 to-green-600",
      solidHoverBg: "hover:from-emerald-800 hover:to-green-700",
      softBg: "bg-emerald-50",
      accentText: "text-emerald-700",
      accentBorder: "border-emerald-200",
      badgeClass: "bg-emerald-100 text-emerald-800",
      barBg: "bg-emerald-600",
    };
  }

  // Admin: Blue theme
  if (role === "admin") {
    return {
      label: "Admin",
      gradientBg: "bg-gradient-to-r from-blue-800 via-blue-700 to-blue-600",
      solidBg: "bg-blue-700",
      solidHoverBg: "hover:bg-blue-800",
      softBg: "bg-blue-50",
      accentText: "text-blue-700",
      accentBorder: "border-blue-200",
      badgeClass: "bg-blue-100 text-blue-800",
      barBg: "bg-blue-600",
    };
  }

  // Female Student: Soft Light Maroon theme
  const gender = explicitGender || studentProfile?.gender;
  if (role === "student" && gender === "female") {
    return {
      label: "Student (Female)",
      gradientBg: "bg-gradient-to-r from-[#7f1d3a] via-[#9f1239] to-rose-700",
      solidBg: "bg-[#9f1239]",
      solidHoverBg: "hover:bg-[#881337]",
      softBg: "bg-rose-50",
      accentText: "text-[#9f1239]",
      accentBorder: "border-rose-200",
      badgeClass: "bg-rose-100 text-[#881337]",
      barBg: "bg-[#9f1239]",
    };
  }

  // Male Student (default student): Purple theme
  if (role === "student") {
    return {
      label: "Student",
      gradientBg: "bg-gradient-to-r from-purple-800 via-purple-700 to-violet-600",
      solidBg: "bg-purple-700",
      solidHoverBg: "hover:bg-purple-800",
      softBg: "bg-purple-50",
      accentText: "text-purple-700",
      accentBorder: "border-purple-200",
      badgeClass: "bg-purple-100 text-purple-800",
      barBg: "bg-purple-600",
    };
  }

  // Public / Guest default
  return {
    label: "Guest",
    gradientBg: "bg-[#0f766e]",
    solidBg: "bg-[#0f766e]",
    solidHoverBg: "hover:bg-[#115e59]",
    softBg: "bg-teal-50",
    accentText: "text-[#0f766e]",
    accentBorder: "border-teal-200",
    badgeClass: "bg-teal-100 text-teal-800",
    barBg: "bg-[#0f766e]",
  };
}
