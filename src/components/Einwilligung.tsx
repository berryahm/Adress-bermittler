"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { EINWILLIGUNG_SCHLUESSEL, einwilligungsWerte } from "@/lib/einwilligung";

/**
 * Cookie-Banner für den Consent Mode von Google. Der Tag Manager selbst steht
 * im <head> (lib/einwilligung.ts); hier fragen wir nach der Einwilligung und
 * melden die Wahl an Google. Die Wahl liegt im lokalen Speicher des Browsers
 * und lässt sich über «Cookie-Einstellungen» in der Fusszeile ändern.
 */
const GEAENDERT = "finsion:einwilligung-geaendert";
const OEFFNEN = "finsion:einwilligung-oeffnen";

type Wahl = "ja" | "nein";

/** Falls der Browser keinen lokalen Speicher erlaubt (z. B. strenger Privatmodus) */
let ersatz: Wahl | null = null;

function lesen(): Wahl | "offen" {
  try {
    const w = localStorage.getItem(EINWILLIGUNG_SCHLUESSEL);
    if (w === "ja" || w === "nein") return w;
  } catch {}
  return ersatz ?? "offen";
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

/** Beim Widerruf die Cookies von Google auf unserer Domain entfernen */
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
    if (w !== "offen") anGoogleMelden(w);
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
    const vorher = wahl;
    speichern(w);
    anGoogleMelden(w);
    if (w === "nein" && vorher === "ja") googleCookiesLoeschen();
    setBearbeiten(false);
  };

  if (wahl !== "offen" && !bearbeiten) return null;

  return (
    <div
      role="dialog"
      aria-labelledby="einwilligung-titel"
      aria-describedby="einwilligung-text"
      className="fixed inset-x-0 bottom-0 z-50 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:inset-x-auto sm:bottom-6 sm:left-6 sm:p-0"
    >
      <div className="relative overflow-hidden rounded-[28px] bg-navy-900 p-5 text-white shadow-2xl shadow-navy-950/40 ring-1 ring-white/10 motion-safe:animate-einblenden sm:w-[420px] sm:p-6">
        {/* Lichtschein: kühl oben rechts, warm hinter dem Keks */}
        <div
          aria-hidden
          className="pointer-events-none absolute -right-16 -top-24 h-56 w-56 rounded-full bg-sky-300/15 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute left-1 top-1 h-20 w-20 rounded-full bg-sun-400/25 blur-2xl"
        />

        <div className="relative flex items-center gap-3.5">
          <Keks className="h-12 w-12 shrink-0 motion-safe:animate-wackeln sm:h-14 sm:w-14" />
          <p id="einwilligung-titel" className="font-display text-xl font-semibold tracking-tight sm:text-[22px]">
            Darf’s ein Cookie sein?
          </p>
        </div>
        <p id="einwilligung-text" className="relative mt-3 text-sm leading-relaxed text-white/70">
          Mit Cookies von Google sehen wir, welche Inhalte dir weiterhelfen und welche Werbung
          ankommt. Sagst du nein, setzen wir keine Cookies. Google zählt dann nur grob mit, ohne dich
          wiederzuerkennen.{" "}
          <Link
            href="/datenschutz#cookies"
            className="whitespace-nowrap font-medium text-white underline decoration-white/30 underline-offset-4 transition hover:decoration-white"
          >
            Mehr erfahren
          </Link>
        </p>

        <div className="relative mt-5 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => entscheiden("nein")}
            className="h-12 rounded-full border border-white/25 text-sm font-semibold text-white transition hover:border-white/50 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sun-400"
          >
            Nein, danke
          </button>
          <button
            type="button"
            onClick={() => entscheiden("ja")}
            className="h-12 rounded-full bg-white text-sm font-semibold text-navy-900 transition hover:bg-sky-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sun-400"
          >
            Ja, gerne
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
