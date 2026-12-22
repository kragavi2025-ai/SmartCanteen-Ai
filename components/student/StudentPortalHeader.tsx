import Link from "next/link";
import { BrandMark } from "@/components/Icons";
import { StudentSignOutButton } from "./StudentSignOutButton";

interface StudentPortalHeaderProps {
  activeRoute: "dashboard" | "wallet";
  userEmail: string | null;
}

const navItems: {
  id: "dashboard" | "wallet";
  label: string;
  href: string;
}[] = [
  { id: "dashboard", label: "Dashboard", href: "/student/dashboard" },
  { id: "wallet", label: "Wallet", href: "/student/wallet" },
];

export function StudentPortalHeader({
  activeRoute,
  userEmail,
}: StudentPortalHeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-4 min-w-0">
          <Link
            href="/student/dashboard"
            className="flex shrink-0 items-center gap-2.5 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-500"
          >
            <BrandMark className="h-8 w-8 shrink-0" />
            <span className="text-[15px] font-semibold tracking-tight text-navy-900">
              SmartCanteen{" "}
              <span className="font-semibold text-accent-600">AI</span>
            </span>
          </Link>

          <span className="hidden rounded-full border border-accent-100 bg-accent-50 px-2.5 py-0.5 text-[11px] font-medium text-accent-600 lg:inline-flex">
            Student Portal
          </span>

          <nav
            aria-label="Student portal navigation"
            className="hidden items-center gap-1 sm:flex"
          >
            {navItems.map((item) => {
              const isActive = activeRoute === item.id;
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 ${
                    isActive
                      ? "bg-slate-100 text-navy-900"
                      : "text-slate-600 hover:bg-slate-50 hover:text-navy-900"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          {userEmail && (
            <span className="hidden max-w-[200px] truncate text-xs font-medium text-slate-600 md:inline">
              {userEmail}
            </span>
          )}
          <StudentSignOutButton />
        </div>
      </div>

      {/* Compact mobile route tabs */}
      <nav
        aria-label="Student portal mobile navigation"
        className="flex border-t border-slate-100 bg-white px-4 sm:hidden"
      >
        {navItems.map((item) => {
          const isActive = activeRoute === item.id;
          return (
            <Link
              key={item.id}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={`flex-1 border-b-2 py-2.5 text-center text-xs font-medium transition-colors ${
                isActive
                  ? "border-accent-500 text-navy-900"
                  : "border-transparent text-slate-500 hover:text-navy-900"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
