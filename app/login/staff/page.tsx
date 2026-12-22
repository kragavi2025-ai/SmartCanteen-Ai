import type { Metadata } from "next";
import { LoginShell } from "@/components/auth/LoginShell";

export const metadata: Metadata = {
  title: "Canteen Staff Login — SmartCanteen AI",
  description:
    "Sign in to the SmartCanteen AI Canteen Staff portal for counter billing and remaining change protection.",
};

export default function StaffLoginPage() {
  return <LoginShell role="staff" />;
}
