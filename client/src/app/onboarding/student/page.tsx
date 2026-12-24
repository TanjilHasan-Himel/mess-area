import { redirect } from "next/navigation";

export default function StudentOnboardingRedirect() {
  redirect("/onboarding?role=student");
}
