import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ShieldCheckIcon } from "@/components/Icons";
import { ArrowLeftIcon } from "@/components/auth/AuthIcons";
import { StudentPortalHeader } from "@/components/student/StudentPortalHeader";
import { WalletSummaryCards } from "@/components/student/WalletSummaryCards";
import { WalletTransactionsList } from "@/components/student/WalletTransactionsList";
import { getStudentWalletHistory } from "@/lib/wallet/studentWallet";

export const metadata: Metadata = {
  title: "Student Wallet — SmartCanteen AI",
  description:
    "View your protected SmartCanteen AI wallet balance, pending change, total received, and complete transaction history.",
};

function WalletLoadingSkeleton() {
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
        <div className="h-4 w-36 rounded bg-slate-200/70 animate-pulse" />
        <div className="mt-4 h-8 w-56 rounded bg-slate-200/80 animate-pulse" />
        <div className="mt-3 h-4 w-96 max-w-full rounded bg-slate-200/70 animate-pulse" />
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              className="h-44 rounded-2xl border border-slate-200/80 bg-white animate-pulse"
            />
          ))}
        </div>
        <div className="mt-8 h-80 rounded-2xl border border-slate-200/80 bg-white animate-pulse" />
      </main>
    </div>
  );
}

async function StudentWalletContent() {
  // Defer execution to incoming requests so Supabase Auth's internal Date.now()
  // calls never execute during build-time or partial-prefetch prerendering.
  await connection();

  const result = await getStudentWalletHistory();
  if (result.status === "redirect") {
    redirect(result.destination);
  }

  const { student, wallet, transactions, errorMessage } = result.data;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50/70">
      <StudentPortalHeader activeRoute="wallet" userEmail={student.email} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
        <Link
          href="/student/dashboard"
          className="group inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors duration-150 hover:text-navy-900"
        >
          <ArrowLeftIcon className="h-4 w-4 transition-transform duration-150 group-hover:-translate-x-0.5" />
          <span>Back to dashboard</span>
        </Link>

        <div className="mt-5 flex flex-col gap-3 border-b border-slate-200/80 pb-8 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-navy-900">
              Student Wallet
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
              Protected change credits and complete immutable transaction
              history sourced directly from your SmartCanteen AI ledger.
            </p>
          </div>
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-accent-100 bg-accent-50 px-3 py-1 text-xs font-medium text-accent-600">
            <ShieldCheckIcon className="h-3.5 w-3.5" />
            Read-Only Ledger
          </span>
        </div>

        {/* Summary Cards */}
        <div className="mt-8">
          <WalletSummaryCards
            wallet={wallet}
            hasError={Boolean(errorMessage)}
          />
        </div>

        {/* Complete Transaction History */}
        <div className="mt-8">
          <WalletTransactionsList
            title="Transaction History"
            subtitle={
              transactions.length === 1
                ? "Showing 1 ledger entry"
                : `Showing ${transactions.length} ledger entries`
            }
            transactions={transactions}
            errorMessage={errorMessage}
            emptyTitle="No wallet transactions recorded yet"
            emptyDescription="When remaining change is credited, held as pending, redeemed, or refunded, every entry will appear here with full details."
          />
        </div>

        {/* Security & Ledger Notice */}
        <div className="mt-6 flex items-start gap-3 rounded-xl border border-slate-200/80 bg-white px-5 py-4 text-xs leading-relaxed text-slate-600">
          <ShieldCheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-accent-600" />
          <p>
            Wallet balances are calculated automatically inside PostgreSQL from
            verified ledger records. Students and staff cannot edit balances
            directly; all future credits and refunds will be processed through
            validated server-side operations.
          </p>
        </div>
      </main>
    </div>
  );
}

export default function StudentWalletPage() {
  return (
    <Suspense fallback={<WalletLoadingSkeleton />}>
      <StudentWalletContent />
    </Suspense>
  );
}
