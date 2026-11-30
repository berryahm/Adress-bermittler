"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { COMPANY } from "@/lib/constants";
import { HOME_PATH, PHONE_HREF, SERVICES } from "@/lib/site";
import { IconArrowRight, IconClose, IconMenu, IconPhone } from "./Icons";

export function MobileNav() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="mobile-nav"
        aria-label={open ? "Menü schliessen" : "Menü öffnen"}
        className="inline-flex h-11 w-11 items-center justify-center rounded-full text-navy-900 transition hover:bg-mist-100"
      >
        {open ? <IconClose className="h-6 w-6" /> : <IconMenu className="h-6 w-6" />}
      </button>

      <div
        id="mobile-nav"
        hidden={!open}
        className="fixed inset-x-0 bottom-0 top-[72px] z-40 overflow-y-auto bg-white px-5 min-[380px]:px-6 pb-10 pt-4 sm:px-6"
      >
        <p className="px-2 text-xs font-semibold uppercase tracking-[0.14em] text-navy-900/50">
          Leistungen
        </p>
        <ul className="mt-2 grid gap-1">
          {SERVICES.map((s) => (
            <li key={s.id}>
              <Link
                href={s.href}
                onClick={close}
                className="flex items-center justify-between rounded-2xl px-3 py-3 text-lg font-semibold text-navy-900 hover:bg-sky-50"
              >
                <span>
                  {s.title}
                  <span className="block text-sm font-normal text-navy-900/60">
                    {s.claim}
                  </span>
                </span>
                <IconArrowRight className="h-5 w-5 shrink-0 text-navy-900/40" />
              </Link>
            </li>
          ))}
        </ul>

        <p className="mt-6 px-2 text-xs font-semibold uppercase tracking-[0.14em] text-navy-900/50">
          Tools &amp; Infos
        </p>
        <ul className="mt-2 grid gap-1 text-base font-medium text-navy-900">
          {[
            ["Finanz-Check (60 Sek.)", "#finanz-check"],
            ["Säule-3a-Rechner", "#saeule-3a-rechner"],
            ["Über uns", "#warum-finsion"],
            ["Häufige Fragen", "#faq"],
          ].map(([label, hash]) => (
            <li key={hash}>
              <Link
                href={`${HOME_PATH}${hash}`}
                onClick={close}
                className="block rounded-2xl px-3 py-2.5 hover:bg-sky-50"
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="mt-8 grid gap-3">
          <Link
            href={`${HOME_PATH}#kontakt`}
            onClick={close}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-navy-900 px-6 font-semibold text-white"
          >
            Kostenlose Beratung anfragen
            <IconArrowRight className="h-4 w-4" />
          </Link>
          <a
            href={PHONE_HREF}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-mist-300 px-6 font-semibold text-navy-900"
          >
            <IconPhone className="h-4 w-4" />
            {COMPANY.phone}
          </a>
        </div>
      </div>
    </div>
  );
}
