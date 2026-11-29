"use client";

import { IconCalendar } from "./Icons";
import { naechsterTermin, useTodayKey } from "./useToday";

/** Live-Hinweis zur Abgabefrist der Steuererklärung (meist 31. März). */
export function SteuerFrist({ steuerjahr }: { steuerjahr: number }) {
  const today = useTodayKey();
  const frist = today ? naechsterTermin(today, 3, 31) : null;
  const laufend = frist !== null && frist.jahr === steuerjahr + 1;
  const dringend = laufend && frist.tage <= 60;

  let text = `Steuererklärung ${steuerjahr}: Abgabe in den meisten Kantonen bis 31. März ${steuerjahr + 1}`;
  if (frist && !laufend) text = `Steuererklärung ${steuerjahr}: Frist vorbei? Wir beantragen die Verlängerung für dich`;
  else if (frist && frist.tage === 0) text = `Heute letzter Tag: In den meisten Kantonen ist die Steuererklärung bis heute fällig`;
  else if (dringend)
    text = `Noch ${frist.tage} ${frist.tage === 1 ? "Tag" : "Tage"} bis 31. März: Steuererklärung ${steuerjahr} jetzt erledigen lassen`;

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
      {text}
    </p>
  );
}
