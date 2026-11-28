import { useSyncExternalStore } from "react";

const noopSubscribe = () => () => {};

/**
 * Heutiges Datum als stabiler String «JJJJ-M-T» (Monat 0-basiert).
 * Auf dem Server `null`, damit statische Seiten ohne Hydration-Mismatch
 * bleiben und der Countdown erst im Browser berechnet wird.
 */
export function useTodayKey(): string | null {
  return useSyncExternalStore(
    noopSubscribe,
    () => {
      const d = new Date();
      return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    },
    () => null,
  );
}

/** Tage bis zum nächsten Auftreten von Tag/Monat (heute = 0) und dessen Jahr. */
export function naechsterTermin(todayKey: string, month: number, day: number) {
  const [y, m, d] = todayKey.split("-").map(Number);
  const today = Date.UTC(y, m, d);
  let jahr = y;
  let target = Date.UTC(jahr, month - 1, day);
  if (target < today) {
    jahr = y + 1;
    target = Date.UTC(jahr, month - 1, day);
  }
  return { tage: Math.round((target - today) / 86_400_000), jahr };
}
