"use client";

import Link from "next/link";
import { naechsterTermin, useTodayKey } from "./useToday";

/**
 * Aktueller Fristen-Hinweis für den Einstieg der Startseite. Wechselt mit der
 * Jahreszeit (Krankenkasse im November, Säule 3a im Dezember, Steuern bis
 * Ende März, neue Prämien ab Oktober). Auf dem Server und ohne Datum
 * erscheint ein neutraler Hinweis.
 */
export function FristBadge() {
  const today = useTodayKey();
  let text = "Ungebundene Finanzberatung · Region Zürich";
  let zusatz = "";
  let href: string | null = null;

  if (today) {
    const [jahr, monat] = today.split("-").map(Number);
    const m = monat + 1;
    const tageBis = (mo: number, tag: number) => naechsterTermin(today, mo, tag).tage;
    const tage = (n: number) => (n === 0 ? "heute letzter Tag" : n === 1 ? "noch 1 Tag" : `noch ${n} Tage`);
    if (m === 11) {
      text = "Krankenkasse wechseln: Kündigung bis 30. November";
      zusatz = tage(tageBis(11, 30));
      href = "/krankenkasse#rechner";
    } else if (m === 12) {
      text = `Säule 3a ${jahr}: Einzahlung bis 31. Dezember`;
      zusatz = tage(tageBis(12, 31));
      href = "/vorsorge#rechner";
    } else if (m <= 3) {
      text = `Steuererklärung ${jahr - 1}: Frist meist 31. März`;
      zusatz = tage(tageBis(3, 31));
      href = "/steuererklaerung#rechner";
    } else if (m === 10) {
      text = `Neue Krankenkassenprämien ${jahr + 1}: jetzt vergleichen`;
      href = "/krankenkasse#rechner";
    }
  }

  const inhalt = (
    <>
      <span className="relative flex h-2.5 w-2.5 shrink-0">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-navy-500 opacity-60" />
        <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-navy-700" />
      </span>
      <span className="min-w-0">
        {text}
        {zusatz && <>, <b className="whitespace-nowrap font-semibold text-navy-900">{zusatz}</b></>}
      </span>
    </>
  );
  const cls =
    "inline-flex max-w-full items-center gap-2.5 rounded-2xl border border-mist-200 bg-white/80 px-3.5 py-1.5 text-sm font-medium text-navy-900/80 shadow-sm backdrop-blur sm:rounded-full";
  return href ? (
    <Link href={href} className={`${cls} transition hover:border-navy-900/30 hover:bg-white`}>
      {inhalt}
    </Link>
  ) : (
    <p className={cls}>{inhalt}</p>
  );
}
