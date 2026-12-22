import type { Metadata } from "next";
import Link from "next/link";
import { BrandMark, CheckIcon } from "@/components/Icons";
import { ArrowLeftIcon } from "@/components/auth/AuthIcons";
import { RoleIcon } from "@/components/auth/RoleIcon";
import { StudentSignupForm } from "@/components/auth/StudentSignupForm";
import { ROLES_BY_ID } from "@/components/auth/roleConfig";

export const metadata: Metadata = {
  title: "Student Registration — SmartCanteen AI",
  description:
    "Create your SmartCanteen AI student account to protect remaining canteen change and track every payment.",
};

export default function StudentSignupPage() {
  const roleConfig = ROLES_BY_ID.student;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50/70 lg:grid lg:grid-cols-12">
      {/* Left column: Deep navy context panel (desktop) */}
      <aside className="hidden flex-col justify-between bg-navy-900 p-10 text-white lg:col-span-5 lg:flex xl:p-14">
        <div>
          <Link
            href="/"
            className="group inline-flex items-center gap-2.5 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-400"
          >
            <BrandMark
              className="h-9 w-9 shrink-0 transition-transform duration-200 group-hover:scale-[1.03]"
              variant="dark"
            />
            <span className="text-base font-semibold tracking-tight text-white">
              SmartCanteen{" "}
              <span className="font-semibold text-accent-400">AI</span>
            </span>
          </Link>

          <div className="mt-16">
            <div className="inline-flex items-center gap-2 rounded-full border border-accent-400/30 bg-accent-500/10 px-3 py-1 text-xs font-medium text-accent-400">
              <RoleIcon role="student" className="h-3.5 w-3.5" />
              <span>Student Registration · {roleConfig.eyebrow}</span>
            </div>

            <h2 className="mt-6 text-3xl font-semibold tracking-tight text-white xl:text-[2.15rem] xl:leading-[1.18]">
              {roleConfig.panelTitle}
            </h2>

            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-300 sm:text-[15px]">
              {roleConfig.panelDescription}
            </p>

            <ul className="mt-8 space-y-3.5 border-t border-white/10 pt-8">
              {roleConfig.panelPoints.map((point) => (
                <li
                  key={point}
                  className="flex items-start gap-3 text-sm text-slate-200"
                >
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-accent-400/30 bg-accent-500/15 text-accent-400">
                    <CheckIcon className="h-3.5 w-3.5" />
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t border-white/10 pt-6 text-xs text-slate-400">
          SmartCanteen AI — College Canteen Payment &amp; Balance Protection
        </div>
      </aside>

      {/* Right column: Registration form surface */}
      <div className="flex flex-1 flex-col lg:col-span-7">
        {/* Compact mobile/tablet brand header */}
        <header className="flex h-16 items-center justify-between border-b border-slate-200/80 bg-white px-4 sm:px-6 lg:hidden">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-500"
          >
            <BrandMark className="h-8 w-8 shrink-0" />
            <span className="text-[15px] font-semibold tracking-tight text-navy-900">
              SmartCanteen{" "}
              <span className="font-semibold text-accent-600">AI</span>
            </span>
          </Link>

          <Link
            href="/login/student"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-navy-900"
          >
            <ArrowLeftIcon className="h-3.5 w-3.5" />
            <span>Sign In</span>
          </Link>
        </header>

        <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6 lg:px-12">
          <div className="w-full max-w-md">
            <Link
              href="/login/student"
              className="group mb-6 hidden items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors duration-150 hover:text-navy-900 lg:inline-flex"
            >
              <ArrowLeftIcon className="h-4 w-4 transition-transform duration-150 group-hover:-translate-x-0.5" />
              <span>Back to student sign in</span>
            </Link>

            <div className="rounded-2xl border border-slate-200/90 bg-white p-7 shadow-[0_12px_36px_-20px_rgba(11,22,44,0.14)] sm:p-9">
              <div className="flex items-start justify-between gap-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-accent-100 bg-accent-50 text-accent-600">
                  <RoleIcon role="student" className="h-5 w-5" />
                </div>
                <span className="rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">
                  New Student
                </span>
              </div>

              <h1 className="mt-5 text-2xl font-semibold tracking-tight text-navy-900">
                Create Student Account
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Register with your college email to track protected canteen
                change and payment history.
              </p>

              <div className="mt-6">
                <StudentSignupForm />
              </div>

              <div className="mt-6 space-y-2.5 border-t border-slate-100 pt-5 text-center">
                <p className="text-xs text-slate-600">
                  Already have an account?{" "}
                  <Link
                    href="/login/student"
                    className="font-semibold text-accent-600 transition-colors hover:text-navy-900"
                  >
                    Sign in
                  </Link>
                </p>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-navy-900"
                >
                  <ArrowLeftIcon className="h-3.5 w-3.5" />
                  <span>Choose a different role</span>
                </Link>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
