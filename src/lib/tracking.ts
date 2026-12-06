import { EINWILLIGUNG_SCHLUESSEL, LAND_COOKIE, OPT_IN_REGIONEN } from "@/lib/einwilligung";

/**
 * Conversion-Messung nach einer erfolgreich abgeschickten Anfrage:
 *  1. Ereignis «generate_lead» für den Google Tag Manager (z. B. für Analytics)
 *  2. Google-Ads-Conversion «Lead-Formular senden»
 *  3. Erweiterte Conversions: E-Mail und Telefon gehen nur als SHA-256-Hash
 *     an Google, berechnet hier im Browser. Klartext verlässt das Gerät nie.
 *     Nur ohne «Ablehnen» und, für EU/EWR/UK, nur nach «OK».
 *
 * Der Tag Manager läuft im Consent Mode (lib/einwilligung.ts).
 */
const ADS_LEAD_CONVERSION = "AW-18604519553/k147CNqeusIdEIHhqadF";

/**
 * Google-Ads-Conversion «Rechner gestartet» (Conversion-Typ-ID 7931698964), nur
 * zur Beobachtung: sekundäre Aktion im Zielvorhaben «Seitenaufrufe». Sie zählt
 * also nur unter «Alle Conv.» und beeinflusst die Gebote nicht. Zählmethode «Eine».
 * Achtung: Google hatte die Aktion beim Erstellen als primär angelegt.
 */
const ADS_START_CONVERSION = "AW-18604519553/MTAUCJS-kMYdEIHhqadF";

export type KontaktFuerMessung = { email?: string; telefon?: string };

type Fenster = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
};

/** Darf Google Werbedaten zur Person erhalten? Gleiche Regeln wie im Snippet im <head> */
function werbedatenErlaubt() {
  let wahl: string | null = null;
  try {
    wahl = localStorage.getItem(EINWILLIGUNG_SCHLUESSEL);
  } catch {}
  if (wahl === "nein") return false;
  if (wahl === "ja") return true;
  const land = document.cookie.match(new RegExp(`(?:^|; )${LAND_COOKIE}=([A-Z]{2})`))?.[1] ?? "";
  return !OPT_IN_REGIONEN.includes(land);
}

/** Normalisierung nach den Vorgaben von Google für erweiterte Conversions */
function emailNormalisiert(email: string) {
  const e = email.trim().toLowerCase();
  const [lokal, domain] = e.split("@");
  if (!lokal || !domain) return "";
  if (domain === "gmail.com" || domain === "googlemail.com") {
    return `${lokal.replace(/\./g, "")}@${domain}`;
  }
  return e;
}

/** Telefonnummer im Format E.164, z. B. +41791234567 */
function telefonE164(telefon: string) {
  const t = telefon.replace(/[^\d+]/g, "");
  if (!t) return "";
  if (t.startsWith("+")) return t;
  if (t.startsWith("00")) return `+${t.slice(2)}`;
  if (t.startsWith("0")) return `+41${t.slice(1)}`;
  return `+41${t}`;
}

async function sha256(text: string) {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
}

async function gehashteKontaktdaten(kontakt: KontaktFuerMessung) {
  const email = emailNormalisiert(kontakt.email ?? "");
  const telefon = telefonE164(kontakt.telefon ?? "");
  const daten: Record<string, string> = {};
  if (email) daten.sha256_email_address = await sha256(email);
  if (telefon) daten.sha256_phone_number = await sha256(telefon);
  return Object.keys(daten).length ? daten : null;
}

export function meldeConversion(quelle: string, kontakt?: KontaktFuerMessung | null) {
  if (typeof window === "undefined") return;
  const w = window as Fenster;
  if (!Array.isArray(w.dataLayer)) return;
  w.dataLayer.push({ event: "generate_lead", lead_quelle: quelle });
  void (async () => {
    try {
      if (kontakt && werbedatenErlaubt() && globalThis.crypto?.subtle) {
        const nutzer = await gehashteKontaktdaten(kontakt);
        if (nutzer) w.gtag?.("set", "user_data", nutzer);
      }
    } catch {}
    w.gtag?.("event", "conversion", { send_to: ADS_LEAD_CONVERSION, value: 1.0, currency: "CHF" });
  })();
}

/**
 * Erste Antwort in einem Rechner: zeigt in Google Ads, wie viele nach dem
 * Klick auf eine Anzeige überhaupt anfangen. Ohne Kontaktdaten.
 */
export function meldeRechnerStart(rechner: string) {
  if (typeof window === "undefined") return;
  const w = window as Fenster;
  if (!Array.isArray(w.dataLayer)) return;
  w.dataLayer.push({ event: "rechner_gestartet", rechner });
  // Wert und Währung wie im Ereignis-Snippet aus Google Ads, sonst meldet Google fehlende Werte
  w.gtag?.("event", "conversion", { send_to: ADS_START_CONVERSION, value: 1.0, currency: "CHF" });
}
