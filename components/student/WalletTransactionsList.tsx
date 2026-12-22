import Link from "next/link";
import { ArrowRightIcon, HistoryIcon } from "@/components/Icons";
import { AlertCircleIcon } from "@/components/auth/AuthIcons";
import {
  ENTRY_TYPE_LABELS,
  PAYMENT_MODE_LABELS,
  TRANSACTION_STATUS_LABELS,
  formatINR,
  formatTransactionDate,
  type WalletTransaction,
  type WalletTransactionStatus,
} from "@/lib/wallet/studentWallet";

const STATUS_BADGE_STYLES: Record<WalletTransactionStatus, string> = {
  pending: "border-amber-200 bg-amber-50 text-amber-700",
  credited: "border-accent-100 bg-accent-50 text-accent-600",
  refunded: "border-slate-200 bg-slate-100 text-slate-700",
};

function StatusBadge({ status }: { status: WalletTransactionStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${STATUS_BADGE_STYLES[status]}`}
    >
      {TRANSACTION_STATUS_LABELS[status]}
    </span>
  );
}

function AmountCell({ tx }: { tx: WalletTransaction }) {
  const isCredit = tx.direction === "credit";
  const prefix = isCredit ? "+" : "-";
  const colorClass =
    tx.status === "refunded"
      ? "text-slate-500"
      : tx.status === "pending"
        ? "text-amber-700"
        : isCredit
          ? "text-accent-600"
          : "text-navy-900";

  return (
    <span
      className={`font-mono text-sm font-semibold tabular-nums whitespace-nowrap ${colorClass}`}
    >
      {prefix}
      {formatINR(tx.amount)}
    </span>
  );
}

interface WalletTransactionsListProps {
  title: string;
  subtitle: string;
  transactions: WalletTransaction[];
  errorMessage?: string | null;
  emptyTitle?: string;
  emptyDescription?: string;
  viewAllHref?: string;
  viewAllLabel?: string;
}

export function WalletTransactionsList({
  title,
  subtitle,
  transactions,
  errorMessage = null,
  emptyTitle = "No wallet transactions yet",
  emptyDescription = "Your confirmed change credits, pending balances, and refunds will appear here automatically once recorded.",
  viewAllHref,
  viewAllLabel = "View full history",
}: WalletTransactionsListProps) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
      <div className="flex flex-col gap-3 border-b border-slate-100 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold tracking-tight text-navy-900">
            {title}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
        </div>

        {viewAllHref && (
          <Link
            href={viewAllHref}
            className="group inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-accent-600 transition-colors hover:text-navy-900 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-500 rounded-sm"
          >
            <span>{viewAllLabel}</span>
            <ArrowRightIcon className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
          </Link>
        )}
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="mx-6 mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50/80 p-3.5 text-xs leading-relaxed text-red-700"
        >
          <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <p>{errorMessage}</p>
        </div>
      )}

      {transactions.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500">
            <HistoryIcon className="h-5 w-5" />
          </div>
          <p className="mt-4 text-sm font-semibold text-navy-900">
            {errorMessage ? "Transactions temporarily unavailable" : emptyTitle}
          </p>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-500">
            {errorMessage
              ? "Please refresh the page in a moment to retry loading your ledger records."
              : emptyDescription}
          </p>
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th scope="col" className="px-6 py-3.5">
                    Date
                  </th>
                  <th scope="col" className="px-6 py-3.5">
                    Type &amp; Description
                  </th>
                  <th scope="col" className="px-6 py-3.5">
                    Payment Mode
                  </th>
                  <th scope="col" className="px-6 py-3.5">
                    Status
                  </th>
                  <th scope="col" className="px-6 py-3.5 text-right">
                    Amount
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transactions.map((tx) => (
                  <tr
                    key={tx.id}
                    className="transition-colors duration-100 hover:bg-slate-50/60"
                  >
                    <td className="px-6 py-4 text-xs text-slate-600 whitespace-nowrap">
                      {formatTransactionDate(tx.created_at)}
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm font-medium text-navy-900">
                        {ENTRY_TYPE_LABELS[tx.entry_type]}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {tx.description}
                        {tx.reference_code ? ` · Ref: ${tx.reference_code}` : ""}
                      </p>
                    </td>
                    <td className="px-6 py-4 text-xs font-medium text-slate-700 whitespace-nowrap">
                      {tx.payment_mode
                        ? PAYMENT_MODE_LABELS[tx.payment_mode]
                        : "—"}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <StatusBadge status={tx.status} />
                    </td>
                    <td className="px-6 py-4 text-right whitespace-nowrap">
                      <AmountCell tx={tx} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile stacked cards */}
          <ul className="divide-y divide-slate-100 md:hidden">
            {transactions.map((tx) => (
              <li key={tx.id} className="px-4 py-4 sm:px-6">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-navy-900">
                      {ENTRY_TYPE_LABELS[tx.entry_type]}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {tx.description}
                    </p>
                  </div>
                  <AmountCell tx={tx} />
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <div className="flex items-center gap-2">
                    <StatusBadge status={tx.status} />
                    <span>
                      {tx.payment_mode
                        ? PAYMENT_MODE_LABELS[tx.payment_mode]
                        : "—"}
                    </span>
                  </div>
                  <span>{formatTransactionDate(tx.created_at)}</span>
                </div>
                {tx.reference_code && (
                  <p className="mt-1.5 font-mono text-[11px] text-slate-400">
                    Ref: {tx.reference_code}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
