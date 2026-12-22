import {
  CreditCardIcon,
  ShieldCheckIcon,
  WalletIcon,
} from "./Icons";

const steps = [
  {
    number: "01",
    title: "Pay with Cash or UPI",
    description:
      "Complete your meal order at the canteen counter using cash or UPI while the staff logs the payment mode and bill record.",
    icon: CreditCardIcon,
    tag: "Step 1 · Counter",
  },
  {
    number: "02",
    title: "Protect Remaining Change",
    description:
      "If excess cash is paid or change cannot be returned on the spot, the exact balance difference is recorded instead of being lost.",
    icon: ShieldCheckIcon,
    tag: "Step 2 · Safeguard",
  },
  {
    number: "03",
    title: "Verify & Reuse Balance",
    description:
      "The credited balance appears transparently for both the student and staff—ready to review, reuse later, or verify if disputed.",
    icon: WalletIcon,
    tag: "Step 3 · Wallet",
  },
];

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="bg-navy-900 py-20 text-white sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-accent-400">
            How It Works
          </p>
          <h2 className="mt-2.5 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            A clear three-step payment flow
          </h2>
          <p className="mt-3 text-base leading-relaxed text-slate-300">
            Simple enough for crowded break hours, structured enough to keep
            every single balance accounted for.
          </p>
        </div>

        <div className="relative mt-14 grid gap-6 md:grid-cols-3 md:gap-8">
          {/* Subtle desktop connector line */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-[3.1rem] right-[16%] left-[16%] hidden h-px bg-white/15 md:block"
          />

          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.number}
                className="group relative flex flex-col rounded-2xl border border-white/10 bg-navy-800/80 p-7 transition-all duration-200 hover:border-accent-400/40 hover:bg-navy-800"
              >
                <div className="flex items-center justify-between">
                  <div className="relative z-10 flex h-12 w-12 items-center justify-center rounded-xl border border-accent-400/30 bg-navy-900 text-accent-400 transition-colors duration-200 group-hover:bg-accent-500/15">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="font-mono text-2xl font-semibold tracking-tight text-white/25 transition-colors duration-200 group-hover:text-accent-400/70">
                    {step.number}
                  </span>
                </div>

                <p className="mt-6 text-[11px] font-medium uppercase tracking-wider text-accent-400">
                  {step.tag}
                </p>
                <h3 className="mt-2 text-lg font-semibold tracking-tight text-white">
                  {step.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
                  {step.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
