import {
  CheckIcon,
  HistoryIcon,
  WalletIcon,
} from "@/components/Icons";
import {
  formatINR,
  type WalletSummary,
} from "@/lib/wallet/studentWallet";

interface WalletSummaryCardsProps {
  wallet: WalletSummary | null;
  hasError?: boolean;
}

export function WalletSummaryCards({
  wallet,
  hasError = false,
}: WalletSummaryCardsProps) {
  const showUnavailable = hasError && !wallet;
  const availableText = showUnavailable
    ? "Unavailable"
    : wallet
      ? formatINR(wallet.balance)
      : formatINR(0);
  const pendingText = showUnavailable
    ? "Unavailable"
    : wallet
      ? formatINR(wallet.pending_change_amount)
      : formatINR(0);
  const receivedText = showUnavailable
    ? "Unavailable"
    : wallet
      ? formatINR(wallet.total_received)
      : formatINR(0);

  return (
    <section
      aria-label="Wallet balance summary"
      className="grid gap-5 md:grid-cols-3"
    >
      {/* Available Wallet Balance (Primary Navy Card) */}
      <article className="flex flex-col justify-between rounded-2xl border border-navy-900/10 bg-navy-900 p-6 text-white shadow-xs">
        <div className="flex items-center justify-between gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-navy-800 text-accent-400">
            <WalletIcon className="h-5 w-5" />
          </div>
          <span className="rounded-md border border-accent-400/25 bg-accent-500/15 px-2.5 py-1 text-[11px] font-medium text-accent-400">
            Available
          </span>
        </div>

        <div className="mt-5">
          <p className="text-xs font-medium text-slate-300">
            Available Wallet Balance
          </p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tracking-tight text-white tabular-nums sm:text-[1.75rem]">
            {availableText}
          </p>
          <p className="mt-2 text-xs leading-relaxed text-slate-300">
            {wallet
              ? "Verified spendable balance protected by your wallet ledger."
              : showUnavailable
                ? "Could not load your current wallet balance."
                : "Your wallet has not been provisioned yet."}
          </p>
        </div>
      </article>

      {/* Pending Change */}
      <article className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
        <div className="flex items-center justify-between gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-200/80 bg-amber-50 text-amber-700">
            <HistoryIcon className="h-5 w-5" />
          </div>
          <span className="rounded-md border border-amber-200/70 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-700">
            Pending
          </span>
        </div>

        <div className="mt-5">
          <p className="text-xs font-medium text-slate-500">Pending Change</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tracking-tight text-navy-900 tabular-nums sm:text-[1.75rem]">
            {pendingText}
          </p>
          <p className="mt-2 text-xs leading-relaxed text-slate-600">
            Remaining change awaiting confirmation before entering your spendable
            balance.
          </p>
        </div>
      </article>

      {/* Total Received */}
      <article className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
        <div className="flex items-center justify-between gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-accent-100 bg-accent-50 text-accent-600">
            <CheckIcon className="h-5 w-5" />
          </div>
          <span className="rounded-md border border-accent-100 bg-accent-50 px-2.5 py-1 text-[11px] font-medium text-accent-600">
            Credited
          </span>
        </div>

        <div className="mt-5">
          <p className="text-xs font-medium text-slate-500">Total Received</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tracking-tight text-navy-900 tabular-nums sm:text-[1.75rem]">
            {receivedText}
          </p>
          <p className="mt-2 text-xs leading-relaxed text-slate-600">
            Confirmed change credits received (excludes pending and refunded
            entries).
          </p>
        </div>
      </article>
    </section>
  );
}
