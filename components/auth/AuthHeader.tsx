import Link from "next/link";
import { BrandMark } from "@/components/Icons";
import { ArrowLeftIcon } from "./AuthIcons";

export function AuthHeader({
  backHref = "/",
  backLabel = "Back to Home",
}: {
  backHref?: string;
  backLabel?: string;
}) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="group flex items-center gap-2.5 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-500"
        >
          <BrandMark className="h-8 w-8 shrink-0 transition-transform duration-200 group-hover:scale-[1.03]" />
          <span className="text-[15px] font-semibold tracking-tight text-navy-900">
            SmartCanteen{" "}
            <span className="font-semibold text-accent-600">AI</span>
          </span>
        </Link>

        <Link
          href={backHref}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 transition-colors duration-150 hover:border-slate-300 hover:bg-slate-50 hover:text-navy-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          <span>{backLabel}</span>
        </Link>
      </div>
    </header>
  );
}
