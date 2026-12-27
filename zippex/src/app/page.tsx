import Link from "next/link";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const session = await getSession();

  const roles = [
    {
      role: "Customer",
      href: "/customer",
      accent: "border-sky-200 bg-sky-50/70 hover:border-sky-400",
      badge: "bg-sky-600",
      desc: "Browse approved shops by PIN code, add items from one shop, place COD orders, and track live status.",
      creds: [
        { label: "Aul (754219)", mobile: "9876543210" },
        { label: "Pattamundai (754213)", mobile: "9876543211" },
      ],
    },
    {
      role: "Shop Owner",
      href: "/shop",
      accent: "border-emerald-200 bg-emerald-50/70 hover:border-emerald-400",
      badge: "bg-emerald-600",
      desc: "Register your store, manage menu items & stock, toggle open/closed, accept orders, and track earnings.",
      creds: [
        { label: "Aul Kirana (Open)", mobile: "9000000001" },
        { label: "Maa Tarini Fish (Open)", mobile: "9000000002" },
        { label: "Aul Sweets (Closed)", mobile: "9000000006" },
        { label: "Stationery (Pending)", mobile: "9000000003" },
      ],
    },
    {
      role: "Driver",
      href: "/driver",
      accent: "border-amber-200 bg-amber-50/70 hover:border-amber-400",
      badge: "bg-amber-600",
      desc: "Go online, claim accepted orders, pick up from shops, mark delivered, and track delivery fees.",
      creds: [
        { label: "Bibhuti (Online)", mobile: "9880000001" },
        { label: "Santosh (Online)", mobile: "9880000002" },
        { label: "Manoj (Offline)", mobile: "9880000003" },
      ],
    },
    {
      role: "Admin",
      href: "/admin",
      accent: "border-purple-200 bg-purple-50/70 hover:border-purple-400",
      badge: "bg-purple-600",
      desc: "Approve or block shops, manage PIN codes, monitor all orders, adjust fees, and view sales reports.",
      creds: [{ label: "Platform Admin", mobile: "9999999999" }],
    },
  ];

  const myHome =
    session?.role === "admin"
      ? "/admin"
      : session?.role === "shop"
      ? "/shop"
      : session?.role === "driver"
      ? "/driver"
      : "/customer";

  return (
    <div className="min-h-screen bg-gradient-to-b from-white via-slate-50 to-slate-100">
      <header className="border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-base font-black text-white shadow-sm">
              Z
            </span>
            <div>
              <p className="text-lg font-extrabold leading-none text-slate-900">
                Zippex
              </p>
              <p className="text-[11px] font-medium text-slate-500">
                Aul, Kendrapara · Odisha (754219)
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {session ? (
              <>
                <span className="hidden text-xs font-medium text-slate-600 sm:inline">
                  Signed in as <strong>{session.name || session.mobile}</strong>{" "}
                  ({session.role})
                </span>
                <Link href={myHome} className="btn-primary px-4 py-2 text-xs">
                  Open {session.role} panel
                </Link>
              </>
            ) : (
              <Link href="/login" className="btn-primary px-4 py-2 text-xs">
                Login with OTP
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-12">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
            ⚡ ନମସ୍କାର! Fast delivery in Aul, Kendrapara (754219)
          </span>
          <h1 className="mt-4 text-4xl font-black tracking-tight text-slate-900 sm:text-5xl">
            Zippex — Aul, Kendrapara.
          </h1>
          <p className="mt-4 text-base text-slate-600">
            କିରାଣା, ପରିବା, ମାଛ, ଦୁଧ &amp; daily essentials from trusted local
            shops across Aul &amp; Pattamundai. Cash on Delivery (₹) default.
            In dev mode, OTP is{" "}
            <code className="rounded bg-slate-200 px-1.5 py-0.5 font-mono text-sm font-bold text-slate-900">
              123456
            </code>
            .
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link href="/login" className="btn-primary px-6 py-3">
              Sign in with Mobile OTP
            </Link>
            <Link
              href={session ? myHome : "/login?next=/customer"}
              className="btn-secondary px-6 py-3"
            >
              Browse as Customer
            </Link>
          </div>
        </div>

        <section className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {roles.map((r) => (
            <div
              key={r.role}
              className={`flex flex-col rounded-2xl border p-6 shadow-sm transition ${r.accent}`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold text-white ${r.badge}`}
                >
                  {r.role}
                </span>
                <Link
                  href={
                    session?.role ===
                    (r.role === "Shop Owner" ? "shop" : r.role.toLowerCase())
                      ? r.href
                      : `/login?next=${encodeURIComponent(r.href)}`
                  }
                  className="text-sm font-bold text-slate-900 underline-offset-4 hover:underline"
                >
                  Open →
                </Link>
              </div>
              <p className="mt-3 flex-1 text-sm text-slate-700">{r.desc}</p>
              <div className="mt-5 rounded-xl border border-white/80 bg-white/80 p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Demo Logins (OTP: 123456)
                </p>
                <ul className="mt-2 space-y-1.5 text-xs">
                  {r.creds.map((c) => (
                    <li
                      key={c.mobile}
                      className="flex items-center justify-between gap-2"
                    >
                      <span className="text-slate-600">{c.label}</span>
                      <Link
                        href={`/login?mobile=${c.mobile}&next=${encodeURIComponent(
                          r.href
                        )}`}
                        className="rounded bg-slate-100 px-2 py-0.5 font-mono font-semibold text-slate-900 hover:bg-brand-100 hover:text-brand-800"
                      >
                        {c.mobile}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </section>

        <section className="mt-10 card p-6">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
            Kendrapara Serviceable PIN Codes (Odisha)
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl bg-slate-50 p-3.5">
              <p className="font-mono text-base font-bold text-slate-900">
                754219
              </p>
              <p className="text-xs text-slate-600">
                Aul, Kendrapara · Aul Daily Kirana (Open), Maa Tarini Veg &amp;
                Fish (Open), Aul Sweets &amp; Dairy (Closed), Stationery
                (Pending)
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5">
              <p className="font-mono text-base font-bold text-slate-900">
                754213
              </p>
              <p className="text-xs text-slate-600">
                Pattamundai, Kendrapara · Pattamundai Mart (Open)
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5">
              <p className="font-mono text-base font-bold text-slate-900">
                754211
              </p>
              <p className="text-xs text-slate-600">
                Kendrapara Town · Active zone (onboarding shops)
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5">
              <p className="font-mono text-base font-bold text-slate-900">
                754220
              </p>
              <p className="text-xs text-slate-600">
                Aul Rural / No Shops Yet · Empty-state test zone
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
