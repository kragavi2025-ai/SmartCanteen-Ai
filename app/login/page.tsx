import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRightIcon } from "@/components/Icons";
import { AuthHeader } from "@/components/auth/AuthHeader";
import { RoleIcon } from "@/components/auth/RoleIcon";
import { ROLE_LIST } from "@/components/auth/roleConfig";

export const metadata: Metadata = {
  title: "Sign In — SmartCanteen AI",
  description:
    "Select your SmartCanteen AI role to continue to the Student, Canteen Staff, or Admin sign-in portal.",
};

export default function LoginRoleSelectionPage() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50/70">
      <AuthHeader backHref="/" backLabel="Back to Home" />

      <main className="relative flex flex-1 flex-col items-center justify-center px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
        {/* Subtle architectural grid matching the landing page */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)] bg-[size:4rem_4rem] opacity-35"
        />

        <div className="relative w-full max-w-5xl">
          <div className="mx-auto max-w-2xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-accent-100 bg-accent-50 px-3 py-1 text-xs font-medium text-accent-600">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-accent-500"
              />
              Role-Based Portal Access
            </div>

            <h1 className="mt-5 text-3xl font-semibold tracking-tight text-navy-900 sm:text-4xl">
              Choose your portal to sign in
            </h1>
            <p className="mt-3 text-base leading-relaxed text-slate-600">
              Select the workspace matching your role at the campus canteen to
              proceed to the corresponding login page.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {ROLE_LIST.map((role) => (
              <Link
                key={role.id}
                href={role.href}
                className="group flex flex-col rounded-2xl border border-slate-200/90 bg-white p-7 shadow-[0_1px_2px_rgba(11,22,44,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-navy-900/25 hover:shadow-[0_16px_34px_-16px_rgba(11,22,44,0.16)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200/90 bg-slate-50 text-navy-900 transition-colors duration-200 group-hover:border-accent-100 group-hover:bg-accent-50 group-hover:text-accent-600">
                    <RoleIcon role={role.id} className="h-5.5 w-5.5" />
                  </div>
                  <span className="rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">
                    {role.eyebrow}
                  </span>
                </div>

                <h2 className="mt-5 text-xl font-semibold tracking-tight text-navy-900">
                  {role.title}
                </h2>
                <p className="mt-2.5 flex-1 text-sm leading-relaxed text-slate-600">
                  {role.cardDescription}
                </p>

                <span className="mt-7 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-navy-900 px-4 text-sm font-medium text-white transition-all duration-150 group-hover:bg-navy-800">
                  <span>{role.cardButtonLabel}</span>
                  <ArrowRightIcon className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </div>

          <p className="mt-10 text-center text-xs text-slate-500">
            SmartCanteen AI — Frontend login interface preview. Authentication
            will be connected in an upcoming milestone.
          </p>
        </div>
      </main>
    </div>
  );
}
