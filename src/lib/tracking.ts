/**
 * Conversion-Messung: meldet eine abgeschickte Anfrage an den Google Tag
 * Manager (Ereignis «generate_lead»). Wirkt nur, wenn der Besucher im
 * Banner eingewilligt hat; erst dann gibt es window.dataLayer. Gemeldet wird
 * nur die Quelle der Anfrage, keine Kontaktdaten.
 */
export function meldeConversion(quelle: string) {
  if (typeof window === "undefined") return;
  const w = window as unknown as { dataLayer?: unknown[] };
  if (!Array.isArray(w.dataLayer)) return;
  w.dataLayer.push({ event: "generate_lead", lead_quelle: quelle });
}
