import { Navbar } from "@/components/Navbar";
import { HeroSection } from "@/components/HeroSection";
import { RoleCards } from "@/components/RoleCards";
import { FeaturesSection } from "@/components/FeaturesSection";
import { HowItWorksSection } from "@/components/HowItWorksSection";
import { Footer } from "@/components/Footer";
import { ArrowRightIcon } from "@/components/Icons";

export default function HomePage() {
  return (
    <>
      <Navbar />

      <main className="flex-1">
        <HeroSection />
        <RoleCards />
        <FeaturesSection />
        <HowItWorksSection />

        {/* Subtle closing CTA band */}
        <section className="bg-white py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-slate-200/90 bg-slate-50/70 p-8 sm:p-10 md:flex-row md:items-center">
              <div className="max-w-xl">
                <p className="text-xs font-semibold uppercase tracking-widest text-accent-600">
                  Ready for Campus Rollout
                </p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight text-navy-900 sm:text-3xl">
                  Bring clarity to every canteen transaction
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
                  Explore how Student, Canteen Staff, and Admin workspaces work
                  together to keep every balance accurate and protected.
                </p>
              </div>
              <a
                href="#roles"
                className="group inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-navy-900 px-6 text-sm font-medium text-white shadow-xs transition-all duration-150 hover:bg-navy-800 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500"
              >
                Get Started
                <ArrowRightIcon className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
              </a>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
