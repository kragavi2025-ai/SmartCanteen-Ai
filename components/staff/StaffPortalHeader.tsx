import Link from "next/link";
import { BrandMark } from "@/components/Icons";
import { StaffSignOutButton } from "./StaffSignOutButton";

interface StaffPortalHeaderProps {
  userEmail: string | null;
  role: "staff" | "admin";
}

export function StaffPortalHeader({ userEmail, role }: StaffPortalHeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3.5">
          <Link
            href="/staff/wallet"
            className="flex shrink-0 items-center gap-2.5 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-500"
          >
            <BrandMark className="h-8 w-8 shrink-0" />
            <span className="text-[15px] font-semibold tracking-tight text-navy-900">
              SmartCanteen{" "}
              <span className="font-semibold text-accent-600">AI</span>
            </span>
          </Link>

          <span className="hidden rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-navy-900 sm:inline-flex">
            {role === "admin" ? "Admin Console" : "Staff Counter"}
          </span>

          <nav
            aria-label="Staff portal navigation"
            className="hidden items-center gap-1 md:flex"
          >
            <Link
              href="/staff/wallet"
              aria-current="page"
              className="rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-medium text-navy-900"
            >
              Wallet Management
            </Link>
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          {userEmail && (
            <span className="hidden max-w-[220px] truncate text-xs font-medium text-slate-600 md:inline">
              {userEmail}
            </span>
          )}
          <StaffSignOutButton />
        </div>
      </div>
    </header>
  );
}
