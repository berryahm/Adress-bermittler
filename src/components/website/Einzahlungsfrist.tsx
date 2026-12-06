"use client";

import { IconCalendar } from "./Icons";
import { naechsterTermin, useTodayKey } from "./useToday";

/** Live-Hinweis: 3a-Einzahlungen zählen bis 31. Dezember fürs laufende Steuerjahr. */
export function Einzahlungsfrist() {
  const today = useTodayKey();
  const frist = today ? naechsterTermin(today, 12, 31) : null;
  const dringend = frist !== null && frist.tage <= 45;

  let text = "3a-Einzahlungen zählen jeweils bis 31. Dezember fürs laufende Steuerjahr";
  // Kurzfassung fürs Handy: eine Zeile, damit der Rechner höher rückt
  let kurz = "3a-Einzahlungen zählen bis 31. Dezember";
  if (frist) {
    if (frist.tage === 0) {
      text = `Heute letzter Tag: 3a-Einzahlungen fürs Steuerjahr ${frist.jahr} müssen bis heute gutgeschrieben sein`;
      kurz = `Heute letzter Tag für 3a-Einzahlungen ${frist.jahr}`;
    } else if (dringend) {
      text = `Noch ${frist.tage} ${frist.tage === 1 ? "Tag" : "Tage"}: 3a-Einzahlungen fürs Steuerjahr ${frist.jahr} sind bis 31. Dezember möglich`;
      kurz = `Noch ${frist.tage} ${frist.tage === 1 ? "Tag" : "Tage"}: 3a bis 31.12. einzahlen`;
    } else {
      text = `Steuerjahr ${frist.jahr}: 3a-Einzahlungen sind bis 31. Dezember möglich`;
      kurz = `Steuerjahr ${frist.jahr}: 3a bis 31.12. einzahlen`;
    }
  }

  return (
    <p
      className={`inline-flex items-center gap-2.5 rounded-2xl px-4 py-2.5 text-sm font-semibold ${
        dringend ? "bg-navy-900 text-white" : "border border-mist-200 bg-white text-navy-900"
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
      <span className="sm:hidden">{kurz}</span>
      <span className="hidden sm:inline">{text}</span>
    </p>
  );
}
