import {
  ArrowRightIcon,
  BanknoteIcon,
  CheckIcon,
  HistoryIcon,
  ShieldCheckIcon,
  SmartphoneIcon,
  WalletIcon,
} from "./Icons";

const flowNodes = [
  {
    step: "01",
    title: "Payment Captured",
    subtitle: "Cash or UPI order recorded at the counter",
    status: "Verified Mode",
    icon: SmartphoneIcon,
    accent: false,
  },
  {
    step: "02",
    title: "Change Protection",
    subtitle: "Unreturned difference flagged and safeguarded",
    status: "Protected",
    icon: ShieldCheckIcon,
    accent: true,
  },
  {
    step: "03",
    title: "Student Wallet Credit",
    subtitle: "Remaining balance linked to the student profile",
    status: "Credited",
    icon: WalletIcon,
    accent: false,
  },
  {
    step: "04",
    title: "Shared Audit Record",
    subtitle: "Consistent visibility across student, staff, and admin",
    status: "Accounted For",
    icon: HistoryIcon,
    accent: false,
  },
];

const guarantees = [
  { label: "Payment Modes", value: "Cash & UPI" },
  { label: "Change Handling", value: "Wallet Protected" },
  { label: "Record Access", value: "Role-Based" },
];

export function HeroSection() {
  return (
    <section
      id="home"
      className="relative overflow-hidden border-b border-slate-200/80 bg-white"
    >
      {/* Subtle architectural grid backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,#f1f5f9_1px,transparent_1px),linear-gradient(to_bottom,#f1f5f9_1px,transparent_1px)] bg-[size:4rem_4rem] opacity-70"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-white to-transparent"
      />

      <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Left column: Headline & CTA */}
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-accent-100 bg-accent-50 px-3 py-1 text-xs font-medium text-accent-600">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-accent-500"
              />
              College Canteen Payment &amp; Balance Protection
            </div>

            <h1 className="mt-6 text-4xl font-semibold tracking-tight text-navy-900 sm:text-5xl lg:text-[3.35rem] lg:leading-[1.08]">
              Every Payment. Every Balance.{" "}
              <span className="text-accent-600">Accounted For.</span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-[17px]">
              SmartCanteen AI brings transparent cash and UPI tracking to college
              canteens—protecting students from losing remaining change with
              clear, verifiable balance records for every role.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <a
                href="#roles"
                className="group inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-navy-900 px-6 text-sm font-medium text-white shadow-xs transition-all duration-150 hover:bg-navy-800 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500"
              >
                Get Started
                <ArrowRightIcon className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
              </a>
              <a
                href="#how-it-works"
                className="inline-flex h-11 items-center justify-center rounded-lg border border-slate-200 bg-white px-5 text-sm font-medium text-navy-900 transition-colors duration-150 hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500"
              >
                How It Works
              </a>
            </div>

            <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-sm text-slate-600">
              <span className="inline-flex items-center gap-2">
                <CheckIcon className="h-4 w-4 text-accent-600" />
                Zero lost change
              </span>
              <span className="inline-flex items-center gap-2">
                <CheckIcon className="h-4 w-4 text-accent-600" />
                Cash &amp; UPI supported
              </span>
              <span className="inline-flex items-center gap-2">
                <CheckIcon className="h-4 w-4 text-accent-600" />
                Clear dispute resolution
              </span>
            </div>
          </div>

          {/* Right column: SaaS Balance Protection Blueprint (no fake data) */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-slate-200/90 bg-white p-2 shadow-[0_20px_50px_-24px_rgba(11,22,44,0.18)]">
              <div className="overflow-hidden rounded-xl border border-slate-200/70 bg-slate-50/70">
                {/* Mock panel chrome */}
                <div className="flex items-center justify-between border-b border-slate-200/80 bg-white px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
                    <span className="ml-2 text-xs font-medium text-slate-500">
                      Balance Protection Flow
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-100 bg-accent-50 px-2.5 py-0.5 text-[11px] font-medium text-accent-600">
                    <span className="h-1.5 w-1.5 rounded-full bg-accent-500" />
                    System Blueprint
                  </span>
                </div>

                {/* Mode indicator bar */}
                <div className="border-b border-slate-200/70 bg-slate-50/80 px-4 py-3">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="font-medium text-slate-700">
                      Supported Counter Modes
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-navy-900">
                        <BanknoteIcon className="h-3.5 w-3.5 text-accent-600" />
                        Cash
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-navy-900">
                        <SmartphoneIcon className="h-3.5 w-3.5 text-navy-900" />
                        UPI
                      </span>
                    </div>
                  </div>
                </div>

                {/* Flow steps */}
                <div className="space-y-2.5 p-4">
                  {flowNodes.map((node) => {
                    const Icon = node.icon;
                    return (
                      <div
                        key={node.step}
                        className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-3 transition-colors duration-150 ${
                          node.accent
                            ? "border-accent-100 bg-white ring-1 ring-accent-500/15"
                            : "border-slate-200/80 bg-white hover:border-slate-300"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
                              node.accent
                                ? "border-accent-100 bg-accent-50 text-accent-600"
                                : "border-slate-200/80 bg-slate-50 text-navy-900"
                            }`}
                          >
                            <Icon className="h-4.5 w-4.5" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-[11px] font-medium text-slate-400">
                                {node.step}
                              </span>
                              <p className="truncate text-sm font-medium text-navy-900">
                                {node.title}
                              </p>
                            </div>
                            <p className="truncate text-xs text-slate-500">
                              {node.subtitle}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`hidden shrink-0 rounded-md px-2 py-1 text-[11px] font-medium sm:inline-flex ${
                            node.accent
                              ? "bg-accent-50 text-accent-600 border border-accent-100"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {node.status}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Summary footer bar */}
                <div className="grid grid-cols-3 divide-x divide-slate-200/80 border-t border-slate-200/80 bg-white">
                  {guarantees.map((item) => (
                    <div key={item.label} className="px-3 py-3 text-center sm:px-4">
                      <p className="text-[11px] font-medium text-slate-500">
                        {item.label}
                      </p>
                      <p className="mt-0.5 text-xs font-semibold text-navy-900 sm:text-[13px]">
                        {item.value}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
