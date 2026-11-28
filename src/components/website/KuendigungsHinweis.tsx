"use client";

import { IconCalendar } from "./Icons";
import { naechsterTermin, useTodayKey } from "./useToday";

/** Live-Hinweis zur Kündigungsfrist der Grundversicherung (30. November). */
export function KuendigungsHinweis() {
  const today = useTodayKey();
  const frist = today ? naechsterTermin(today, 11, 30) : null;
  const dringend = frist !== null && frist.tage <= 45;

  let text = "Kündigungsfrist Grundversicherung: jeweils 30. November";
  if (frist) {
    if (frist.tage === 0)
      text = `Heute letzter Tag: Kündigung muss bis 30. November eintreffen`;
    else if (dringend)
      text = `Noch ${frist.tage} ${frist.tage === 1 ? "Tag" : "Tage"} bis zur Kündigungsfrist (30. November) für den Wechsel per 1. Januar ${frist.jahr + 1}`;
    else
      text = `Nächster Wechsel per 1. Januar ${frist.jahr + 1}, Kündigung bis 30. November ${frist.jahr}`;
  }

  return (
    <p
      className={`inline-flex items-center gap-2.5 rounded-2xl px-4 py-2.5 text-sm font-semibold ${
        dringend
          ? "bg-navy-900 text-white"
          : "border border-mist-200 bg-white text-navy-900"
      }`}
    >
      {dringend ? (
        <span className="relative flex h-2.5 w-2.5 shrink-0">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sun-400 opacity-75" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-sun-400" />
        </span>
      ) : (
        <IconCalendar className="h-4 w-4 shrink-0" />
      )}
      {text}
    </p>
  );
}
