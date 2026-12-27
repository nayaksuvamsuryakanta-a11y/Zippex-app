"use client";

import Link from "next/link";
import { LanguageToggle } from "@/components/LanguageToggle";
import { tr, useLang } from "@/lib/i18n";

export function LandingHeaderActions({
  isSignedIn,
  userLabel,
  role,
  myHome,
}: {
  isSignedIn: boolean;
  userLabel: string;
  role: string;
  myHome: string;
}) {
  const [lang] = useLang();

  return (
    <div className="flex items-center gap-2">
      <LanguageToggle />
      {isSignedIn ? (
        <>
          <span className="hidden text-xs font-medium text-slate-600 sm:inline">
            Signed in as <strong>{userLabel}</strong> ({role})
          </span>
          <Link href={myHome} className="btn-primary px-4 py-2 text-xs">
            Open {role} panel
          </Link>
        </>
      ) : (
        <Link href="/login" className="btn-primary px-4 py-2 text-xs">
          {tr("loginWithOtp", lang)}
        </Link>
      )}
    </div>
  );
}

export function LandingHero({ browseHref }: { browseHref: string }) {
  const [lang] = useLang();

  return (
    <div className="mx-auto max-w-2xl text-center">
      <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
        ⚡ {tr("heroTag", lang)}
      </span>
      <h1 className="mt-4 text-4xl font-black tracking-tight text-slate-900 sm:text-5xl">
        Zippex — Aul, Kendrapara.
      </h1>
      <p className="mt-4 text-base text-slate-600">
        {tr("heroSub", lang)} Dev OTP:{" "}
        <code className="rounded bg-slate-200 px-1.5 py-0.5 font-mono text-sm font-bold text-slate-900">
          123456
        </code>
        .
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link href="/login" className="btn-primary px-6 py-3">
          {tr("loginWithOtp", lang)}
        </Link>
        <Link href={browseHref} className="btn-secondary px-6 py-3">
          {tr("shops", lang)} →
        </Link>
      </div>
    </div>
  );
}
