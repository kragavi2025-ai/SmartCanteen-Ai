import type { Metadata } from "next";
import { LoginShell } from "@/components/auth/LoginShell";

export const metadata: Metadata = {
  title: "Admin Login — SmartCanteen AI",
  description:
    "Sign in to the SmartCanteen AI Admin console to oversee campus canteen records and complaint resolution.",
};

export default function AdminLoginPage() {
  return <LoginShell role="admin" />;
}
