"use client";

import { useLang } from "@/lib/i18n";

export function LanguageToggle() {
  const [lang, setLang] = useLang();

  return (
    <div
      className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-bold"
      role="group"
      aria-label="Language toggle"
    >
      <button
        type="button"
        onClick={() => setLang("en")}
        className={`rounded-md px-2 py-1 transition ${
          lang === "en"
            ? "bg-white text-slate-900 shadow-sm"
            : "text-slate-500 hover:text-slate-800"
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLang("or")}
        className={`rounded-md px-2 py-1 transition ${
          lang === "or"
            ? "bg-brand-600 text-white shadow-sm"
            : "text-slate-500 hover:text-slate-800"
        }`}
      >
        ଓଡ଼ିଆ
      </button>
    </div>
  );
}
