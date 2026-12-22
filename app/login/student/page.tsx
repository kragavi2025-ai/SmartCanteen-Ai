import type { Metadata } from "next";
import { LoginShell } from "@/components/auth/LoginShell";

export const metadata: Metadata = {
  title: "Student Login — SmartCanteen AI",
  description:
    "Sign in to the SmartCanteen AI Student portal to access your protected canteen balance and payment history.",
};

export default function StudentLoginPage() {
  return <LoginShell role="student" />;
}
