"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import {
  EINWILLIGUNG_SCHLUESSEL,
  LAND_COOKIE,
  OPT_IN_REGIONEN,
  einwilligungsWerte,
} from "@/lib/einwilligung";

/**
 * Cookie-Banner (Details in lib/einwilligung.ts):
 *  - Besucher aus der Schweiz und Ländern ausserhalb von EU/EWR/UK sehen
 *    keinen Hinweis. Die Cookies sind an, informiert wird in der
 *    Datenschutzerklärung. Ablehnen geht über «Cookie-Einstellungen» in der
 *    Fusszeile; das öffnet dieses Fenster mit dem aktuellen Stand.
 *  - Besucher aus EU, EWR und UK werden gefragt, Cookies erst nach «OK».
 * «Ablehnen» löscht ausserdem die Google-Cookies auf unserer Domain.
 */
const GEAENDERT = "finsion:einwilligung-geaendert";
const OEFFNEN = "finsion:einwilligung-oeffnen";

type Wahl = "ja" | "nein";
/** «offen»: Frage nötig (EU/EWR/UK); «hinweisfrei»: Cookies an ohne Hinweis */
type Zustand = Wahl | "offen" | "hinweisfrei";

/** Falls der Browser keinen lokalen Speicher erlaubt (z. B. strenger Privatmodus) */
let ersatz: Wahl | null = null;

/** Land aus dem Cookie des Proxys; unbekannt gilt wie die Schweiz */
function brauchtEinwilligung() {
  const land = document.cookie.match(new RegExp(`(?:^|; )${LAND_COOKIE}=([A-Z]{2})`))?.[1] ?? "";
  return OPT_IN_REGIONEN.includes(land);
}

function lesen(): Zustand {
  try {
    const w = localStorage.getItem(EINWILLIGUNG_SCHLUESSEL);
    if (w === "ja" || w === "nein") return w;
  } catch {}
  if (ersatz) return ersatz;
  return brauchtEinwilligung() ? "offen" : "hinweisfrei";
}

function speichern(w: Wahl) {
  ersatz = w;
  try {
    localStorage.setItem(EINWILLIGUNG_SCHLUESSEL, w);
  } catch {}
  window.dispatchEvent(new Event(GEAENDERT));
}

/** gtag() stammt aus dem Snippet im <head> */
function anGoogleMelden(w: Wahl) {
  const gtag = (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag;
  gtag?.("consent", "update", einwilligungsWerte(w === "ja"));
}

/** Beim Ablehnen die Cookies von Google auf unserer Domain entfernen */
const GOOGLE_COOKIE = /^(_ga|_gid|_gat|_gcl|_gac|__gads|__gpi|FPID|FPLC)/;

function googleCookiesLoeschen() {
  const teile = window.location.hostname.split(".");
  const domains = [""];
  for (let i = 0; i < teile.length - 1; i++) domains.push(`; domain=.${teile.slice(i).join(".")}`);
  for (const eintrag of document.cookie.split(";")) {
    const name = eintrag.split("=")[0].trim();
    if (!GOOGLE_COOKIE.test(name)) continue;
    for (const domain of domains) document.cookie = `${name}=; Max-Age=0; path=/${domain}`;
  }
}

function abonnieren(neu: () => void) {
  // Wahl in einem anderen Tab geändert: auch hier an Google melden
  const andererTab = (e: StorageEvent) => {
    if (e.key !== EINWILLIGUNG_SCHLUESSEL) return;
    const w = lesen();
    if (w === "ja" || w === "nein") anGoogleMelden(w);
    neu();
  };
  window.addEventListener(GEAENDERT, neu);
  window.addEventListener("storage", andererTab);
  return () => {
    window.removeEventListener(GEAENDERT, neu);
    window.removeEventListener("storage", andererTab);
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
    speichern(w);
    anGoogleMelden(w);
    // Cookies können schon beim ersten Seitenaufruf gesetzt worden sein
    if (w === "nein") googleCookiesLoeschen();
    setBearbeiten(false);
  };

  if (wahl === "server" || (wahl !== "offen" && !bearbeiten)) return null;

  // Automatisch erscheint das Fenster nur als Frage (EU/EWR/UK), sonst als Einstellungen
  const frage = wahl === "offen" && !bearbeiten;
  const an = wahl === "ja" || wahl === "hinweisfrei";

  return (
    <div
      role="dialog"
      aria-labelledby="einwilligung-titel"
      aria-describedby="einwilligung-text"
      className="fixed inset-x-0 bottom-0 z-50 px-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] sm:inset-x-auto sm:bottom-6 sm:left-6 sm:p-0"
    >
      <div className="relative overflow-hidden rounded-2xl bg-navy-900 p-3.5 text-white shadow-2xl shadow-navy-950/40 ring-1 ring-white/10 motion-safe:animate-einblenden sm:w-[380px] sm:rounded-3xl sm:p-5">
        {/* Lichtschein: kühl oben rechts, warm hinter dem Keks */}
        <div
          aria-hidden
          className="pointer-events-none absolute -right-12 -top-16 h-40 w-40 rounded-full bg-sky-300/15 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -left-2 -top-2 h-16 w-16 rounded-full bg-sun-400/25 blur-2xl"
        />

        <div className="relative flex items-center gap-3">
          <Keks className="h-10 w-10 shrink-0 motion-safe:animate-wackeln sm:h-12 sm:w-12" />
          <p id="einwilligung-text" className="min-w-0 text-[13px] leading-snug text-white/70 sm:text-sm">
            <span id="einwilligung-titel" className="font-semibold text-white">
              {frage ? "Dürfen wir Cookies nutzen?" : "Cookie-Einstellungen:"}
            </span>{" "}
            {frage
              ? "Für Statistik und Werbung mit Google. Ohne dein OK setzen wir keine."
              : `Cookies für Statistik und Werbung mit Google sind zurzeit ${an ? "an" : "aus"}.`}{" "}
            <Link
              href="/datenschutz#cookies"
              className="whitespace-nowrap font-medium text-white underline decoration-white/30 underline-offset-2 transition hover:decoration-white"
            >
              Mehr
            </Link>
          </p>
        </div>

        <div className="relative mt-3 grid grid-cols-2 gap-2 sm:mt-4">
          <button
            type="button"
            onClick={() => entscheiden("nein")}
            className="h-10 rounded-full border border-white/25 text-sm font-semibold text-white transition hover:border-white/50 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sun-400"
          >
            Ablehnen
          </button>
          <button
            type="button"
            onClick={() => entscheiden("ja")}
            className="h-10 rounded-full bg-white text-sm font-semibold text-navy-900 transition hover:bg-sky-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sun-400"
          >
            OK
          </button>
        </div>
      </div>
    </div>
  );
}

/** Schoko-Keks mit Biss, die Krümel fallen beim Einblenden */
function Keks({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <defs>
        <radialGradient id="finsion-keks-teig" cx="0.38" cy="0.34" r="0.75">
          <stop offset="0" stopColor="#f7d294" />
          <stop offset="0.6" stopColor="#e8af62" />
          <stop offset="1" stopColor="#cf8f45" />
        </radialGradient>
        <mask id="finsion-keks-biss">
          <rect width="64" height="64" fill="#fff" />
          <circle cx="52" cy="12" r="9" fill="#000" />
          <circle cx="59" cy="22" r="7" fill="#000" />
          <circle cx="42" cy="5" r="7" fill="#000" />
        </mask>
      </defs>
      <g mask="url(#finsion-keks-biss)">
        <circle cx="32" cy="32" r="27" fill="url(#finsion-keks-teig)" />
        <g fill="#5b361d">
          <ellipse cx="20" cy="22" rx="3.2" ry="2.6" transform="rotate(20 20 22)" />
          <ellipse cx="33" cy="15" rx="2.4" ry="2" transform="rotate(-15 33 15)" />
          <ellipse cx="13" cy="33" rx="2" ry="1.7" />
          <ellipse cx="29" cy="31" rx="3.4" ry="2.8" transform="rotate(10 29 31)" />
          <ellipse cx="43" cy="28" rx="2.6" ry="2.2" transform="rotate(35 43 28)" />
          <ellipse cx="22" cy="45" rx="3" ry="2.4" transform="rotate(-10 22 45)" />
          <ellipse cx="38" cy="43" rx="3.2" ry="2.6" transform="rotate(25 38 43)" />
          <ellipse cx="50" cy="39" rx="2.2" ry="1.8" />
        </g>
      </g>
      <g fill="#d99a4f" className="motion-safe:animate-kruemel">
        <circle cx="60.5" cy="33" r="1.4" />
        <circle cx="62.2" cy="39.5" r="0.9" />
        <circle cx="58.6" cy="45" r="1.1" />
      </g>
    </svg>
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
