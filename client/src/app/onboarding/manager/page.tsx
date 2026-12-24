import { redirect } from "next/navigation";

export default function ManagerOnboardingRedirect() {
  redirect("/onboarding?role=manager");
}
