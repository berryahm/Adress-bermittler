"use client";

import Script from "next/script";
import { useEffect, useState, useSyncExternalStore } from "react";

/**
 * Einwilligung für Cookies und Google-Dienste (Google Tag Manager).
 * Google wird erst nach «Erlauben» geladen. Die Wahl liegt im lokalen
 * Speicher des Browsers und lässt sich über «Cookie-Einstellungen» in der
 * Fusszeile jederzeit ändern.
 */
const GTM_ID = "GTM-WJJ99GRC";
const SCHLUESSEL = "finsion-einwilligung";
const GEAENDERT = "finsion:einwilligung-geaendert";
const OEFFNEN = "finsion:einwilligung-oeffnen";

type Wahl = "ja" | "nein";

/** Falls der Browser keinen lokalen Speicher erlaubt (z. B. strenger Privatmodus) */
let ersatz: Wahl | null = null;

function lesen(): Wahl | "offen" {
  try {
    const w = localStorage.getItem(SCHLUESSEL);
    if (w === "ja" || w === "nein") return w;
  } catch {}
  return ersatz ?? "offen";
}

function speichern(w: Wahl) {
  ersatz = w;
  try {
    localStorage.setItem(SCHLUESSEL, w);
  } catch {}
  window.dispatchEvent(new Event(GEAENDERT));
}

function abonnieren(neu: () => void) {
  window.addEventListener(GEAENDERT, neu);
  window.addEventListener("storage", neu);
  return () => {
    window.removeEventListener(GEAENDERT, neu);
    window.removeEventListener("storage", neu);
  };
}

export function Einwilligung() {
  const wahl = useSyncExternalStore(abonnieren, lesen, () => "server" as const);
  const [bearbeiten, setBearbeiten] = useState(false);

  useEffect(() => {
    const auf = () => setBearbeiten(true);
    window.addEventListener(OEFFNEN, auf);
    return () => window.removeEventListener(OEFFNEN, auf);
  }, []);

  const entscheiden = (w: Wahl) => {
    const vorher = wahl;
    speichern(w);
    setBearbeiten(false);
    // Widerruf: neu laden, damit keine Google-Dienste mehr aktiv sind
    if (w === "nein" && vorher === "ja") window.location.reload();
  };

  const zeigen = wahl === "offen" || bearbeiten;

  return (
    <>
      {wahl === "ja" && (
        <>
          <Script id="gtm-start" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('consent','default',{ad_storage:'granted',ad_user_data:'granted',ad_personalization:'granted',analytics_storage:'granted'});gtag('js',new Date());`}
          </Script>
          <Script id="gtm" strategy="afterInteractive" src={`https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`} />
        </>
      )}

      {zeigen && (
        <div
          role="dialog"
          aria-labelledby="einwilligung-titel"
          aria-describedby="einwilligung-text"
          className="fixed inset-x-0 bottom-0 z-50 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-5 sm:pb-5"
        >
          <div className="mx-auto max-w-2xl rounded-3xl border border-mist-200 bg-white p-5 text-left shadow-2xl shadow-navy-900/20 sm:p-6">
            <p id="einwilligung-titel" className="font-semibold text-navy-900">
              Cookies und Messung
            </p>
            <p id="einwilligung-text" className="mt-1.5 text-sm leading-relaxed text-navy-900/70">
              Mit deiner Erlaubnis nutzen wir Cookies von Google, um zu messen, wie unsere Webseite
              und unsere Werbung wirken. Lehnst du ab, laden wir keine Google-Dienste. Mehr dazu in
              der{" "}
              <a href="/datenschutz" className="font-medium text-navy-900 underline underline-offset-2">
                Datenschutzerklärung
              </a>
              .
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2 sm:flex sm:justify-end">
              <button
                type="button"
                onClick={() => entscheiden("nein")}
                className="h-11 rounded-full border border-mist-300 px-6 text-sm font-semibold text-navy-900 transition hover:border-navy-900"
              >
                Ablehnen
              </button>
              <button
                type="button"
                onClick={() => entscheiden("ja")}
                className="h-11 rounded-full bg-navy-900 px-6 text-sm font-semibold text-white transition hover:bg-navy-800"
              >
                Erlauben
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/** Link in der Fusszeile, öffnet das Banner erneut */
export function CookieEinstellungen({ className = "" }: { className?: string }) {
  return (
    <button type="button" className={className} onClick={() => window.dispatchEvent(new Event(OEFFNEN))}>
      Cookie-Einstellungen
    </button>
  );
}
