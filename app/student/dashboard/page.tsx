import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import {
  ArrowRightIcon,
  MessageSquareWarningIcon,
  ShieldCheckIcon,
} from "@/components/Icons";
import { StudentPortalHeader } from "@/components/student/StudentPortalHeader";
import { WalletSummaryCards } from "@/components/student/WalletSummaryCards";
import { WalletTransactionsList } from "@/components/student/WalletTransactionsList";
import { getStudentWalletOverview } from "@/lib/wallet/studentWallet";

export const metadata: Metadata = {
  title: "Student Dashboard — SmartCanteen AI",
  description:
    "Protected SmartCanteen AI student portal for viewing your wallet balance, pending change, recent transactions, and account details.",
};

function DashboardLoadingSkeleton() {
  return (
    <div className="min-h-screen bg-slate-50/70">
      <header className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg bg-slate-200/80 animate-pulse" />
            <div className="h-4 w-32 rounded bg-slate-200/80 animate-pulse" />
          </div>
          <div className="h-9 w-24 rounded-lg bg-slate-200/80 animate-pulse" />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="h-8 w-64 rounded bg-slate-200/80 animate-pulse" />
        <div className="mt-3 h-4 w-96 max-w-full rounded bg-slate-200/70 animate-pulse" />
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              className="h-44 rounded-2xl border border-slate-200/80 bg-white animate-pulse"
            />
          ))}
        </div>
        <div className="mt-8 h-60 rounded-2xl border border-slate-200/80 bg-white animate-pulse" />
      </main>
    </div>
  );
}

async function StudentDashboardContent() {
  // Defer execution to incoming requests so Supabase Auth's internal Date.now()
  // calls never execute during build-time or partial-prefetch prerendering.
  await connection();

  const result = await getStudentWalletOverview(5);
  if (result.status === "redirect") {
    redirect(result.destination);
  }

  const { student, wallet, transactions, errorMessage } = result.data;
  const displayName =
    student.fullName?.trim() || student.email?.split("@")[0] || "Student";

  return (
    <div className="flex min-h-screen flex-col bg-slate-50/70">
      <StudentPortalHeader
        activeRoute="dashboard"
        userEmail={student.email}
      />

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
              balances, pending change, and transaction records.
            </p>
          </div>

          <Link
            href="/student/wallet"
            className="group inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-navy-900 px-4 text-sm font-medium text-white shadow-xs transition-all duration-150 hover:bg-navy-800 hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500"
          >
            <span>Open Wallet</span>
            <ArrowRightIcon className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
          </Link>
        </div>

        {/* Live Student Wallet Summary Cards */}
        <div className="mt-8">
          <WalletSummaryCards
            wallet={wallet}
            hasError={Boolean(errorMessage)}
          />
        </div>

        {/* Recent Wallet Transactions */}
        <div className="mt-8">
          <WalletTransactionsList
            title="Recent Transactions"
            subtitle="Your latest 5 ledger entries from cash, UPI, and wallet activity"
            transactions={transactions}
            errorMessage={errorMessage}
            viewAllHref="/student/wallet"
            viewAllLabel="View complete history"
          />
        </div>

        {/* Account verification & Complaints status */}
        <div className="mt-8 grid gap-6 lg:grid-cols-3">
          <section
            aria-label="Account details"
            className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-7 lg:col-span-2"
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
                  {student.fullName?.trim() || "Not provided"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">Email</dt>
                <dd className="mt-1 break-all text-sm font-medium text-navy-900">
                  {student.email || "Unavailable"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">Role</dt>
                <dd className="mt-1">
                  <span className="inline-flex rounded-full border border-accent-100 bg-accent-50 px-2.5 py-0.5 text-xs font-medium capitalize text-accent-600">
                    {student.role}
                  </span>
                </dd>
              </div>
            </dl>
          </section>

          <section
            aria-label="Complaints status"
            className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-7"
          >
            <div>
              <div className="flex items-center justify-between gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-navy-900">
                  <MessageSquareWarningIcon className="h-4.5 w-4.5" />
                </div>
                <span className="rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">
                  Support
                </span>
              </div>
              <h2 className="mt-4 text-base font-semibold text-navy-900">
                Complaints
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                No active complaints. Dispute submission will be enabled in a
                later update.
              </p>
            </div>
          </section>
        </div>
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
