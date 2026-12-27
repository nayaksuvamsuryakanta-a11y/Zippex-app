"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { LanguageToggle } from "@/components/LanguageToggle";
import { tr, useLang } from "@/lib/i18n";

const DEMO_ACCOUNTS = [
  { label: "Customer (Aul 754219)", mobile: "9876543210", role: "customer" },
  { label: "Customer (754213)", mobile: "9876543211", role: "customer" },
  { label: "Shop: Aul Kirana", mobile: "9000000001", role: "shop" },
  { label: "Shop: Maa Tarini", mobile: "9000000002", role: "shop" },
  { label: "Shop: Aul Sweets", mobile: "9000000006", role: "shop" },
  { label: "Driver: Bibhuti", mobile: "9880000001", role: "driver" },
  { label: "Driver: Santosh", mobile: "9880000002", role: "driver" },
  { label: "Admin", mobile: "9999999999", role: "admin" },
];

function LoginForm() {
  const router = useRouter();
  const [lang] = useLang();
  const searchParams = useSearchParams();
  const initialMobile = searchParams.get("mobile") || "";
  const nextUrl = searchParams.get("next") || "";

  const [step, setStep] = useState<"mobile" | "otp">("mobile");
  const [mobile, setMobile] = useState(initialMobile);
  const [otp, setOtp] = useState("");
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    if (initialMobile) setMobile(initialMobile);
  }, [initialMobile]);

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile: mobile.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to send OTP.");
        return;
      }
      setStep("otp");
      if (data.devOtp) {
        setDevOtp(data.devOtp);
        setOtp(data.devOtp);
        setInfo(`Dev mode OTP: ${data.devOtp}`);
      } else {
        setInfo("OTP sent to your mobile number.");
      }
    } catch {
      setError("Network error while sending OTP.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile: mobile.trim(), code: otp.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid OTP.");
        return;
      }
      const roleRedirect: string = data.redirect || "/customer";
      const safeNext =
        nextUrl && nextUrl.startsWith(roleRedirect) ? nextUrl : roleRedirect;
      router.push(safeNext);
      router.refresh();
    } catch {
      setError("Network error while verifying OTP.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-10">
      <div className="mb-4">
        <LanguageToggle />
      </div>
      <Link href="/" className="mb-6 flex items-center gap-2">
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-lg font-black text-white shadow">
          Z
        </span>
        <div className="leading-tight">
          <span className="block text-2xl font-black tracking-tight text-slate-900">
            Zippex
          </span>
          <span className="block text-xs font-semibold text-slate-500">
            Aul, Kendrapara · Odisha (754219)
          </span>
        </div>
      </Link>

      <div className="w-full max-w-md card p-6 sm:p-8">
        <h1 className="text-xl font-bold text-slate-900">
          {step === "mobile" ? "Sign in with mobile OTP" : "Enter OTP"}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {step === "mobile"
            ? "New numbers automatically get a Customer account."
            : `We sent a 6-digit code to +91 ${mobile}.`}
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
            {error}
          </div>
        )}
        {info && (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm font-medium text-emerald-800">
            {info}
          </div>
        )}

        {step === "mobile" ? (
          <form onSubmit={handleSendOtp} className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                10-digit Mobile Number
              </label>
              <div className="flex items-center gap-2">
                <span className="rounded-xl border border-slate-300 bg-slate-100 px-3 py-2.5 text-sm font-semibold text-slate-600">
                  +91
                </span>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={mobile}
                  onChange={(e) =>
                    setMobile(e.target.value.replace(/\D/g, "").slice(0, 10))
                  }
                  placeholder="9876543210"
                  required
                  className="input font-mono"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={loading || mobile.length !== 10}
              className="btn-primary w-full"
            >
              {loading ? "Sending OTP..." : "Send OTP"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                6-digit OTP
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otp}
                onChange={(e) =>
                  setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                placeholder="123456"
                required
                className="input text-center font-mono text-lg tracking-[0.4em]"
              />
              {devOtp && (
                <p className="mt-1.5 text-xs text-slate-500">
                  DEV_MODE enabled: use{" "}
                  <strong className="font-mono">{devOtp}</strong>
                </p>
              )}
            </div>
            <button
              type="submit"
              disabled={loading || otp.length !== 6}
              className="btn-primary w-full"
            >
              {loading ? "Verifying..." : "Verify & Continue"}
            </button>
            <button
              type="button"
              onClick={() => {
                setStep("mobile");
                setOtp("");
                setError(null);
                setInfo(null);
              }}
              className="btn-secondary w-full"
            >
              Change mobile number
            </button>
          </form>
        )}

        <div className="mt-6 border-t border-slate-100 pt-5">
          <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Quick-fill demo numbers
          </p>
          <div className="grid grid-cols-2 gap-2">
            {DEMO_ACCOUNTS.map((acct) => (
              <button
                key={acct.mobile}
                type="button"
                onClick={() => {
                  setMobile(acct.mobile);
                  setStep("mobile");
                  setError(null);
                }}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-left text-xs transition hover:border-brand-300 hover:bg-brand-50"
              >
                <div className="font-semibold text-slate-800">{acct.label}</div>
                <div className="font-mono text-[11px] text-slate-500">
                  {acct.mobile}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      <Link
        href="/"
        className="mt-5 text-xs font-medium text-slate-500 hover:text-slate-800"
      >
        ← {tr("backHome", lang)}
      </Link>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">
          Loading...
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
