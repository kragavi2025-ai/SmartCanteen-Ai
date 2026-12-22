import Link from "next/link";
import {
  ArrowRightIcon,
  CheckIcon,
  GraduationCapIcon,
  SlidersIcon,
  StoreIcon,
} from "./Icons";

const roles = [
  {
    id: "student",
    title: "Student",
    eyebrow: "Balance Owner",
    description:
      "Keep every rupee of remaining change accounted for with clear wallet visibility and a full history of counter payments.",
    icon: GraduationCapIcon,
    highlights: [
      "Protected balance from cash or UPI overpayment",
      "Transparent record of every meal payment",
      "Direct complaint submission for any discrepancy",
    ],
    footerLabel: "Student Login",
    href: "/login/student",
  },
  {
    id: "staff",
    title: "Canteen Staff",
    eyebrow: "Counter Operations",
    description:
      "Record cash and UPI bills cleanly during busy breaks and credit unreturned change directly to a student's balance.",
    icon: StoreIcon,
    highlights: [
      "Fast logging for both cash and UPI counter orders",
      "One-step remaining change credit instead of loose notes",
      "Consistent daily payment records with fewer disputes",
    ],
    footerLabel: "Canteen Staff Login",
    href: "/login/staff",
  },
  {
    id: "admin",
    title: "Admin",
    eyebrow: "Campus Oversight",
    description:
      "Oversee canteen payment transparency, review escalated balance complaints, and maintain accountability across counters.",
    icon: SlidersIcon,
    highlights: [
      "Centralized visibility into payment & change records",
      "Structured complaint tracking and resolution workflow",
      "Role-based oversight for staff and campus operations",
    ],
    footerLabel: "Admin Login",
    href: "/login/admin",
  },
];

export function RoleCards() {
  return (
    <section
      id="roles"
      className="border-b border-slate-200/80 bg-slate-50/70 py-20 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-accent-600">
            Role-Based Access
          </p>
          <h2 className="mt-2.5 text-3xl font-semibold tracking-tight text-navy-900 sm:text-4xl">
            Built for everyone at the counter
          </h2>
          <p className="mt-3 text-base leading-relaxed text-slate-600">
            One unified platform connecting students, canteen staff, and campus
            administrators around accurate, dispute-free payment records.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {roles.map((role) => {
            const Icon = role.icon;
            return (
              <Link
                key={role.id}
                href={role.href}
                className="group flex flex-col rounded-2xl border border-slate-200/90 bg-white p-7 shadow-[0_1px_2px_rgba(11,22,44,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-navy-900/20 hover:shadow-[0_14px_32px_-16px_rgba(11,22,44,0.14)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200/90 bg-slate-50 text-navy-900 transition-colors duration-200 group-hover:border-accent-100 group-hover:bg-accent-50 group-hover:text-accent-600">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">
                    {role.eyebrow}
                  </span>
                </div>

                <h3 className="mt-5 text-xl font-semibold tracking-tight text-navy-900">
                  {role.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                  {role.description}
                </p>

                <ul className="mt-6 flex-1 space-y-3 border-t border-slate-100 pt-5">
                  {role.highlights.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-sm text-slate-700"
                    >
                      <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-accent-600" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
                  <span className="text-xs font-medium text-navy-900 transition-colors duration-150 group-hover:text-accent-600">
                    {role.footerLabel}
                  </span>
                  <ArrowRightIcon className="h-4 w-4 text-accent-600 transition-transform duration-150 group-hover:translate-x-0.5" />
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
