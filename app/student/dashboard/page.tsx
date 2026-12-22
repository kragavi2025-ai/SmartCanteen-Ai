import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  BrandMark,
  HistoryIcon,
  MessageSquareWarningIcon,
  ShieldCheckIcon,
  WalletIcon,
} from "@/components/Icons";
import { StudentSignOutButton } from "@/components/student/StudentSignOutButton";

export const metadata: Metadata = {
  title: "Student Dashboard — SmartCanteen AI",
  description:
    "Protected SmartCanteen AI student portal for viewing your wallet balance, payment history, and complaints.",
};

interface StudentProfile {
  role: string;
  full_name: string | null;
}

function DashboardLoadingSkeleton() {
  return (
    <div className="min-h-screen bg-slate-50/70">
      <header className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-slate-200/80 animate-pulse" />
            <div className="h-4 w-32 rounded bg-slate-200/80 animate-pulse" />
          </div>
          <div className="h-9 w-24 rounded-lg bg-slate-200/80 animate-pulse" />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="h-8 w-64 rounded bg-slate-200/80 animate-pulse" />
        <div className="mt-3 h-4 w-96 max-w-full rounded bg-slate-200/70 animate-pulse" />
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              className="h-36 rounded-2xl border border-slate-200/80 bg-white animate-pulse"
            />
          ))}
        </div>
      </main>
    </div>
  );
}

async function StudentDashboardContent() {
  // Defer execution to incoming requests so Supabase Auth's internal Date.now()
  // calls never execute during build-time or partial-prefetch prerendering.
  await connection();

  const supabase = await createClient();

  // Verify session directly with Supabase Auth server (never trust getSession on server).
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    redirect("/login/student");
  }

  // Verify role server-side from the profiles table (never trust user_metadata).
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role, full_name")
    .eq("id", user.id)
    .maybeSingle<StudentProfile>();

  if (profileError || !profile) {
    redirect("/login/student?error=profile");
  }

  // Redirect non-student roles to their appropriate login page.
  if (profile.role === "staff") {
    redirect("/login/staff?error=forbidden");
  }

  if (profile.role === "admin") {
    redirect("/login/admin?error=forbidden");
  }

  if (profile.role !== "student") {
    redirect("/login/student?error=forbidden");
  }

  const displayName =
    profile.full_name?.trim() || user.email?.split("@")[0] || "Student";

  return (
    <div className="flex min-h-screen flex-col bg-slate-50/70">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex items-center gap-2.5 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-500"
            >
              <BrandMark className="h-8 w-8 shrink-0" />
              <span className="text-[15px] font-semibold tracking-tight text-navy-900">
                SmartCanteen{" "}
                <span className="font-semibold text-accent-600">AI</span>
              </span>
            </Link>
            <span className="hidden rounded-full border border-accent-100 bg-accent-50 px-2.5 py-0.5 text-[11px] font-medium text-accent-600 sm:inline-flex">
              Student Portal
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden max-w-[220px] truncate text-xs font-medium text-slate-600 md:inline">
              {user.email}
            </span>
            <StudentSignOutButton />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
        <div className="flex flex-col gap-4 border-b border-slate-200/80 pb-8 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-accent-100 bg-accent-50 px-3 py-1 text-xs font-medium text-accent-600">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-accent-500"
              />
              Verified Student Session
            </div>
            <h1 className="mt-4 text-3xl font-semibold tracking-tight text-navy-900">
              Welcome back, {displayName}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Your authenticated SmartCanteen AI student workspace for protected
              balances, payment records, and complaint support.
            </p>
          </div>
        </div>

        {/* Summary cards — honest ready/empty states (no fake balances or transactions) */}
        <section
          aria-label="Dashboard overview"
          className="mt-8 grid gap-6 md:grid-cols-3"
        >
          <article className="rounded-2xl border border-navy-900/10 bg-navy-900 p-6 text-white shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-navy-800 text-accent-400">
                <WalletIcon className="h-5 w-5" />
              </div>
              <span className="rounded-md border border-accent-400/25 bg-accent-500/15 px-2.5 py-1 text-[11px] font-medium text-accent-400">
                Wallet
              </span>
            </div>
            <p className="mt-5 text-xs font-medium text-slate-300">
              Protected Balance
            </p>
            <p className="mt-1 text-xl font-semibold tracking-tight text-white">
              Not initialized yet
            </p>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              Remaining change credits will appear here once the wallet ledger
              is connected.
            </p>
          </article>

          <article className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-navy-900">
                <HistoryIcon className="h-5 w-5" />
              </div>
              <span className="rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">
                Ledger
              </span>
            </div>
            <p className="mt-5 text-xs font-medium text-slate-500">
              Transaction History
            </p>
            <p className="mt-1 text-xl font-semibold tracking-tight text-navy-900">
              No records yet
            </p>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Cash and UPI counter payments will be listed here chronologically.
            </p>
          </article>

          <article className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-navy-900">
                <MessageSquareWarningIcon className="h-5 w-5" />
              </div>
              <span className="rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">
                Support
              </span>
            </div>
            <p className="mt-5 text-xs font-medium text-slate-500">
              Complaints
            </p>
            <p className="mt-1 text-xl font-semibold tracking-tight text-navy-900">
              No active complaints
            </p>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Dispute submission will be available once payment tracking is
              active.
            </p>
          </article>
        </section>

        {/* Verified account details */}
        <section
          aria-label="Account details"
          className="mt-8 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-7"
        >
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-accent-100 bg-accent-50 text-accent-600">
              <ShieldCheckIcon className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-navy-900">
                Account Verification
              </h2>
              <p className="text-xs text-slate-500">
                Confirmed server-side via Supabase Auth and role profile
              </p>
            </div>
          </div>

          <dl className="mt-5 grid gap-5 sm:grid-cols-3">
            <div>
              <dt className="text-xs font-medium text-slate-500">Name</dt>
              <dd className="mt-1 text-sm font-medium text-navy-900">
                {profile.full_name?.trim() || "Not provided"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Email</dt>
              <dd className="mt-1 break-all text-sm font-medium text-navy-900">
                {user.email || "Unavailable"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Role</dt>
              <dd className="mt-1">
                <span className="inline-flex rounded-full border border-accent-100 bg-accent-50 px-2.5 py-0.5 text-xs font-medium capitalize text-accent-600">
                  {profile.role}
                </span>
              </dd>
            </div>
          </dl>
        </section>
      </main>
    </div>
  );
}

export default function StudentDashboardPage() {
  return (
    <Suspense fallback={<DashboardLoadingSkeleton />}>
      <StudentDashboardContent />
    </Suspense>
  );
}
