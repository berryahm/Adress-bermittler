/**
 * Google Tag Manager mit Consent Mode von Google, Schweizer Modell.
 *
 * Das Snippet steht auf jeder Seite ganz oben im <head>, damit Google das Tag
 * findet. Die Voreinstellung hängt vom Land des Besuchers ab, das unser
 * Proxy (src/proxy.ts) aus der IP-Adresse kennt und im Cookie
 * «finsion-land» ablegt:
 *  - Schweiz und alle Länder ausser EU/EWR/UK: Cookies sind an. Der Banner
 *    informiert darüber, mit «Ablehnen» widerspricht der Besucher
 *    (Art. 45c Fernmeldegesetz).
 *  - EU, EWR und Vereinigtes Königreich: Ohne «OK» bleibt alles «denied»,
 *    Google setzt dann keine Cookies und erhält nur Signale ohne Cookies.
 * Eine gespeicherte Wahl gilt vor der Voreinstellung und wird gesetzt, bevor
 * der Tag Manager lädt. Die Länderregeln von Google selbst nutzen wir nicht,
 * weil Google das Land beim ersten Seitenaufruf noch nicht kennt.
 *
 * Kein <noscript>-Teil: Ohne JavaScript laden wir nichts von Google.
 */
export const GTM_ID = "GTM-WJJ99GRC";

/** Ablage der Wahl im lokalen Speicher des Browsers ("ja" oder "nein") */
export const EINWILLIGUNG_SCHLUESSEL = "finsion-einwilligung";

/** Technisch nötiges Cookie mit dem Land des Zugriffs (zwei Buchstaben, 24 Stunden) */
export const LAND_COOKIE = "finsion-land";

/** Länder, in denen Cookies eine vorherige Einwilligung brauchen (EU, EWR, UK) */
export const OPT_IN_REGIONEN = [
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT",
  "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE", "IS", "LI", "NO", "GB",
];

const ARTEN = ["ad_storage", "ad_user_data", "ad_personalization", "analytics_storage"] as const;

export function einwilligungsWerte(erlaubt: boolean) {
  const wert = erlaubt ? "granted" : "denied";
  return Object.fromEntries(ARTEN.map((art) => [art, wert])) as Record<
    (typeof ARTEN)[number],
    "granted" | "denied"
  >;
}

const JA = JSON.stringify(einwilligungsWerte(true));
const NEIN = JSON.stringify(einwilligungsWerte(false));

export const GTM_KOPF_SCRIPT = [
  "window.dataLayer=window.dataLayer||[];",
  "function gtag(){dataLayer.push(arguments);}",
  // In einer Funktion, damit keine Hilfsvariablen global werden
  "(function(){",
  `var l=(document.cookie.match(/(?:^|; )${LAND_COOKIE}=([A-Z]{2})/)||[])[1]||'';`,
  `gtag('consent','default',${JSON.stringify(OPT_IN_REGIONEN)}.indexOf(l)>-1?${NEIN}:${JA});`,
  "gtag('set','ads_data_redaction',true);",
  `try{var e=localStorage.getItem('${EINWILLIGUNG_SCHLUESSEL}');if(e==='ja'){gtag('consent','update',${JA});}else if(e==='nein'){gtag('consent','update',${NEIN});}}catch(x){}`,
  "})();",
  // Original-Snippet von Google Tag Manager
  "(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})",
  `(window,document,'script','dataLayer','${GTM_ID}');`,
].join("");
