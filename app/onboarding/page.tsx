import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { Logo } from "@/components/ui/logo";
import { OnboardingForm } from "@/components/auth/onboarding-form";

export const metadata: Metadata = { title: "Set up your plan" };
export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.profile.onboarding_complete) redirect("/dashboard");

  return (
    <div className="mesh-cream min-h-screen px-4 py-6 sm:px-6 lg:py-10">
      <div className="mx-auto max-w-2xl">
        <div className="flex items-center justify-between">
          <Logo href="/dashboard" />
          <span className="rounded-full bg-white/70 px-3 py-1 text-[10px] font-bold text-ink-400 ring-1 ring-ink-950/[0.05]">
            Signed in as {user.email}
          </span>
        </div>

        <div className="mt-6 rounded-[30px] border border-ink-950/[0.07] bg-white/80 p-5 shadow-lift backdrop-blur-sm sm:p-8">
          <OnboardingForm name={user.name} />
        </div>

        <p className="mx-auto mt-5 max-w-xl text-center text-[10px] leading-relaxed text-ink-300">
          Your income and savings target are used only to calculate your daily
          spending budget. PaisaPulse never asks for banking passwords, UPI PINs or
          OTPs.
        </p>
      </div>
    </div>
  );
}
