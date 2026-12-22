import {
  BanknoteIcon,
  CreditCardIcon,
  HistoryIcon,
  MessageSquareWarningIcon,
  ShieldCheckIcon,
  SmartphoneIcon,
  WalletIcon,
} from "./Icons";

export function FeaturesSection() {
  return (
    <section
      id="features"
      className="border-b border-slate-200/80 bg-white py-20 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-accent-600">
            Platform Features
          </p>
          <h2 className="mt-2.5 text-3xl font-semibold tracking-tight text-navy-900 sm:text-4xl">
            Designed to protect every balance
          </h2>
          <p className="mt-3 text-base leading-relaxed text-slate-600">
            Purpose-built capabilities that bring clarity to daily college
            canteen transactions—whether students pay with cash or UPI.
          </p>
        </div>

        {/* Asymmetric SaaS bento grid: 2 primary cards + 3 balanced cards */}
        <div className="mt-14 grid gap-6 lg:grid-cols-6">
          {/* Feature 1: Digital Payment Tracking */}
          <article className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-slate-50/50 p-7 transition-all duration-200 hover:border-slate-300 hover:bg-white hover:shadow-[0_14px_32px_-16px_rgba(11,22,44,0.12)] lg:col-span-3">
            <div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-navy-900 shadow-xs transition-colors duration-200 group-hover:border-accent-100 group-hover:bg-accent-50 group-hover:text-accent-600">
                <CreditCardIcon className="h-5 w-5" />
              </div>
              <h3 className="mt-5 text-xl font-semibold tracking-tight text-navy-900">
                Digital Payment Tracking
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                Log every counter payment with clear mode labeling across cash
                and UPI, ensuring no order is left unrecorded or misattributed
                during peak canteen hours.
              </p>
            </div>

            {/* Conceptual mini UI strip (no fake data) */}
            <div className="mt-7 grid grid-cols-2 gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5">
              <div className="flex items-center gap-2.5 rounded-lg border border-slate-100 bg-slate-50/80 px-3 py-2.5">
                <BanknoteIcon className="h-4 w-4 shrink-0 text-accent-600" />
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-navy-900">
                    Cash Mode
                  </p>
                  <p className="truncate text-[11px] text-slate-500">
                    Counter entry logged
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 rounded-lg border border-slate-100 bg-slate-50/80 px-3 py-2.5">
                <SmartphoneIcon className="h-4 w-4 shrink-0 text-navy-900" />
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-navy-900">
                    UPI Mode
                  </p>
                  <p className="truncate text-[11px] text-slate-500">
                    Payment reference tied
                  </p>
                </div>
              </div>
            </div>
          </article>

          {/* Feature 2: Cash Change Protection */}
          <article className="group flex flex-col justify-between rounded-2xl border border-navy-900/10 bg-navy-900 p-7 text-white transition-all duration-200 hover:shadow-[0_18px_38px_-16px_rgba(11,22,44,0.35)] lg:col-span-3">
            <div>
              <div className="flex items-center justify-between gap-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-navy-800 text-accent-400">
                  <ShieldCheckIcon className="h-5 w-5" />
                </div>
                <span className="rounded-full border border-accent-400/30 bg-accent-500/15 px-2.5 py-1 text-[11px] font-medium text-accent-400">
                  Core Safeguard
                </span>
              </div>
              <h3 className="mt-5 text-xl font-semibold tracking-tight text-white">
                Cash Change Protection
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
                When exact change is unavailable at the counter, the remaining
                difference is securely captured as a protected balance instead
                of being written on paper slips or forgotten.
              </p>
            </div>

            {/* Conceptual mini status bar (no fake amounts) */}
            <div className="mt-7 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-navy-800/80 px-4 py-3.5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-2 w-2 rounded-full bg-accent-400" />
                <span className="text-xs font-medium text-slate-200">
                  Remaining Change Rule
                </span>
              </div>
              <span className="rounded-md border border-accent-400/25 bg-accent-500/15 px-2.5 py-1 text-[11px] font-medium text-accent-400">
                Auto-Credited to Balance
              </span>
            </div>
          </article>

          {/* Feature 3: Student Wallet */}
          <article className="group flex flex-col rounded-2xl border border-slate-200/90 bg-white p-7 transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_14px_32px_-16px_rgba(11,22,44,0.12)] lg:col-span-2">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-navy-900 transition-colors duration-200 group-hover:border-accent-100 group-hover:bg-accent-50 group-hover:text-accent-600">
              <WalletIcon className="h-5 w-5" />
            </div>
            <h3 className="mt-5 text-lg font-semibold tracking-tight text-navy-900">
              Student Wallet
            </h3>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
              Store credited change in a dedicated student balance that can be
              checked anytime and applied cleanly on future canteen orders.
            </p>
          </article>

          {/* Feature 4: Transaction History */}
          <article className="group flex flex-col rounded-2xl border border-slate-200/90 bg-white p-7 transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_14px_32px_-16px_rgba(11,22,44,0.12)] lg:col-span-2">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-navy-900 transition-colors duration-200 group-hover:border-accent-100 group-hover:bg-accent-50 group-hover:text-accent-600">
              <HistoryIcon className="h-5 w-5" />
            </div>
            <h3 className="mt-5 text-lg font-semibold tracking-tight text-navy-900">
              Transaction History
            </h3>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
              Access a structured, chronological log of payments, balance
              credits, and redemptions shared accurately across authorized
              roles.
            </p>
          </article>

          {/* Feature 5: Complaint Management */}
          <article className="group flex flex-col rounded-2xl border border-slate-200/90 bg-white p-7 transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_14px_32px_-16px_rgba(11,22,44,0.12)] lg:col-span-2">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-navy-900 transition-colors duration-200 group-hover:border-accent-100 group-hover:bg-accent-50 group-hover:text-accent-600">
              <MessageSquareWarningIcon className="h-5 w-5" />
            </div>
            <h3 className="mt-5 text-lg font-semibold tracking-tight text-navy-900">
              Complaint Management
            </h3>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
              Raise and track balance or payment discrepancies through an
              organized review workflow handled transparently by canteen admins.
            </p>
          </article>
        </div>
      </div>
    </section>
  );
}
