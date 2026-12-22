import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { StaffPortalHeader } from "@/components/staff/StaffPortalHeader";
import { StaffWalletConsole } from "@/components/staff/StaffWalletConsole";
import { loadStaffWalletConsoleData } from "@/lib/wallet/staffWallet";

export const metadata: Metadata = {
  title: "Staff Wallet Management — SmartCanteen AI",
  description:
    "Protected SmartCanteen AI staff counter console for searching student wallets, recording pending change credits, and approving or rejecting requests.",
};

function StaffWalletLoadingSkeleton() {
  return (
    <div className="min-h-screen bg-slate-50/70">
      <header className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg bg-slate-200/80 animate-pulse" />
            <div className="h-4 w-36 rounded bg-slate-200/80 animate-pulse" />
          </div>
          <div className="h-9 w-24 rounded-lg bg-slate-200/80 animate-pulse" />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="h-8 w-72 rounded bg-slate-200/80 animate-pulse" />
        <div className="mt-3 h-4 w-96 max-w-full rounded bg-slate-200/70 animate-pulse" />
        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          <div className="h-96 rounded-2xl border border-slate-200/80 bg-white animate-pulse lg:col-span-5" />
          <div className="h-96 rounded-2xl border border-slate-200/80 bg-white animate-pulse lg:col-span-7" />
        </div>
      </main>
    </div>
  );
}

async function StaffWalletContent() {
  // Defer execution to incoming requests so Supabase Auth's internal Date.now()
  // calls never execute during build-time or partial-prefetch prerendering.
  await connection();

  const result = await loadStaffWalletConsoleData();
  if (result.status === "redirect") {
    redirect(result.destination);
  }

  const { staff, students, transactions, migrationPending, errorMessage } =
    result.data;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50/70">
      <StaffPortalHeader userEmail={staff.email} role={staff.role} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
        <div className="border-b border-slate-200/80 pb-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-accent-100 bg-accent-50 px-3 py-1 text-xs font-medium text-accent-600">
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-accent-500"
            />
            Verified {staff.role === "admin" ? "Admin" : "Staff"} Session
          </div>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-navy-900">
            Staff Wallet Management
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
            Search student wallets, record remaining cash or UPI change as
            pending credits, verify received amounts, and approve or reject
            requests through auditable server-side transactions.
          </p>
        </div>

        <div className="mt-8">
          <StaffWalletConsole
            callerRole={staff.role}
            initialStudents={students}
            initialTransactions={transactions}
            migrationPending={migrationPending}
            initialError={errorMessage}
          />
        </div>
      </main>
    </div>
  );
}

export default function StaffWalletPage() {
  return (
    <Suspense fallback={<StaffWalletLoadingSkeleton />}>
      <StaffWalletContent />
    </Suspense>
  );
}
