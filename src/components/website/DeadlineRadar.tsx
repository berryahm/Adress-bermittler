"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { HOME_PATH } from "@/lib/site";
import { IconArrowRight, IconCalendar } from "./Icons";

type Deadline = {
  id: string;
  month: number; // 1–12
  day: number;
  title: string;
  text: string;
  href: string;
  cta: string;
};

/**
 * Jährlich wiederkehrende Fristen. Die Reihenfolge und der Countdown werden
 * im Browser ab dem heutigen Datum berechnet – die Seite bleibt so statisch
 * (schnell) und trotzdem immer aktuell.
 */
const DEADLINES: Deadline[] = [
  {
    id: "kk",
    month: 11,
    day: 30,
    title: "Grundversicherung kündigen",
    text: "Die Kündigung muss bis 30. November bei deiner Krankenkasse eintreffen, damit du per 1. Januar wechseln kannst. Auch eine tiefere Franchise musst du bis dann melden.",
    href: "/krankenkasse",
    cta: "Prämien vergleichen",
  },
  {
    id: "3a",
    month: 12,
    day: 31,
    title: "Säule 3a einzahlen",
    text: "Bis CHF 7’258 vom steuerbaren Einkommen abziehen. Tipp: ein paar Tage früher überweisen, damit die Gutschrift sicher noch im alten Jahr erfolgt.",
    href: `${HOME_PATH}#saeule-3a-rechner`,
    cta: "Ersparnis berechnen",
  },
  {
    id: "franchise",
    month: 12,
    day: 31,
    title: "Franchise erhöhen",
    text: "Bist du selten krank? Eine höhere Franchise senkt die Prämie spürbar. Melden kannst du sie bis 31. Dezember für das neue Jahr.",
    href: "/krankenkasse",
    cta: "Franchise prüfen",
  },
  {
    id: "steuern",
    month: 3,
    day: 31,
    title: "Steuererklärung einreichen",
    text: "Im Kanton Zürich und vielen weiteren Kantonen gilt der 31. März. Wir füllen sie für dich aus und kümmern uns bei Bedarf um die Fristerstreckung.",
    href: "/steuererklaerung",
    cta: "Abgeben lassen",
  },
];

const MONTHS = [
  "Jan.", "Feb.", "März", "Apr.", "Mai", "Juni",
  "Juli", "Aug.", "Sept.", "Okt.", "Nov.", "Dez.",
];

const noopSubscribe = () => () => {};
/** Heutiges Datum als stabiler String – auf dem Server `null` (kein Hydration-Mismatch). */
function useTodayKey(): string | null {
  return useSyncExternalStore(
    noopSubscribe,
    () => {
      const d = new Date();
      return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    },
    () => null,
  );
}

function daysUntil(todayKey: string, month: number, day: number) {
  const [y, m, d] = todayKey.split("-").map(Number);
  const today = Date.UTC(y, m, d);
  let target = Date.UTC(y, month - 1, day);
  if (target < today) target = Date.UTC(y + 1, month - 1, day);
  return Math.round((target - today) / 86_400_000);
}

function countdownLabel(days: number) {
  if (days === 0) return "Heute letzter Tag";
  if (days === 1) return "Noch 1 Tag";
  if (days < 60) return `Noch ${days} Tage`;
  return `In ${Math.round(days / 30)} Monaten`;
}

export function DeadlineRadar() {
  const todayKey = useTodayKey();

  const items = DEADLINES.map((d) => ({
    ...d,
    days: todayKey ? daysUntil(todayKey, d.month, d.day) : null,
  }));
  if (todayKey) items.sort((a, b) => (a.days ?? 0) - (b.days ?? 0));

  return (
    <ol className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 xl:grid-cols-4">
      {items.map((d, i) => {
        const urgent = d.days !== null && d.days <= 14;
        const featured = todayKey !== null && i === 0;
        return (
          <li
            key={d.id}
            className={`flex w-[82%] shrink-0 snap-start flex-col rounded-3xl p-6 transition sm:w-auto ${
              featured
                ? "bg-navy-900 text-white shadow-xl shadow-navy-900/20"
                : "border border-mist-200 bg-white text-navy-900"
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <span
                className={`inline-flex items-center gap-2 text-sm font-semibold ${
                  featured ? "text-white/80" : "text-navy-900/60"
                }`}
              >
                <IconCalendar className="h-4 w-4" />
                {d.day}. {MONTHS[d.month - 1]}
              </span>
              <span
                className={`inline-flex min-h-7 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                  d.days === null
                    ? "invisible"
                    : featured
                      ? "bg-white text-navy-900"
                      : "bg-sky-100 text-navy-800"
                }`}
              >
                {urgent && (
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sun-400 opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-sun-400" />
                  </span>
                )}
                {d.days === null ? "…" : countdownLabel(d.days)}
              </span>
            </div>
            <h3 className="mt-5 font-display text-xl font-semibold leading-tight">
              {d.title}
            </h3>
            <p
              className={`mt-2 flex-1 text-sm leading-relaxed ${
                featured ? "text-white/75" : "text-navy-900/65"
              }`}
            >
              {d.text}
            </p>
            <Link
              href={d.href}
              className={`mt-5 inline-flex items-center gap-2 text-sm font-semibold ${
                featured ? "text-white" : "text-navy-900"
              } group`}
            >
              {d.cta}
              <IconArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
