/**
 * Conversion-Messung nach einer erfolgreich abgeschickten Anfrage:
 *  1. Ereignis «generate_lead» für den Google Tag Manager (z. B. für Analytics)
 *  2. Google-Ads-Conversion «Lead-Formular senden»
 *
 * Der Tag Manager läuft im Consent Mode (lib/einwilligung.ts): Hat der
 * Besucher abgelehnt, zählt Google die Anfrage nur ohne Cookies. Gemeldet
 * wird nur die Quelle der Anfrage, keine Kontaktdaten.
 */
const ADS_LEAD_CONVERSION = "AW-18604519553/k147CNqeusIdEIHhqadF";

export function meldeConversion(quelle: string) {
  if (typeof window === "undefined") return;
  const w = window as unknown as {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  };
  if (!Array.isArray(w.dataLayer)) return;
  w.dataLayer.push({ event: "generate_lead", lead_quelle: quelle });
  w.gtag?.("event", "conversion", { send_to: ADS_LEAD_CONVERSION, value: 1.0, currency: "CHF" });
}
