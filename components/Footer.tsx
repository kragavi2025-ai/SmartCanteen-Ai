import { BrandMark } from "./Icons";

const footerLinks = [
  { label: "Home", href: "#home" },
  { label: "Roles", href: "#roles" },
  { label: "Features", href: "#features" },
  { label: "How It Works", href: "#how-it-works" },
];

export function Footer() {
  return (
    <footer className="border-t border-slate-200/90 bg-slate-50">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div className="max-w-md">
            <a
              href="#home"
              className="inline-flex items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-500 rounded-md"
            >
              <BrandMark className="h-8 w-8 shrink-0" />
              <span className="text-[15px] font-semibold tracking-tight text-navy-900">
                SmartCanteen{" "}
                <span className="text-accent-600 font-semibold">AI</span>
              </span>
            </a>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              A smart college canteen payment and balance protection system
              built to prevent students from losing remaining change after cash
              or UPI payments.
            </p>
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap gap-x-8 gap-y-3 md:justify-end"
          >
            {footerLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-sm font-medium text-slate-600 transition-colors duration-150 hover:text-navy-900"
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-slate-200/80 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>SmartCanteen AI — College Canteen Management Project</p>
          <p>Transparent payments. Protected balances.</p>
        </div>
      </div>
    </footer>
  );
}
