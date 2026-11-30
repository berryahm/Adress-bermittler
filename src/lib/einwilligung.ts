/**
 * Google Tag Manager mit erweitertem Consent Mode von Google.
 *
 * Das Snippet steht auf jeder Seite ganz oben im <head>, damit Google das Tag
 * findet. Ohne Wahl oder nach «Nein, danke» ist jede Einwilligung «denied»:
 * Google setzt und liest dann keine Cookies und erhält nur Signale ohne
 * Cookies. Wer im Banner «Ja, gerne» gewählt hat, bekommt die Einwilligung
 * schon gesetzt, bevor der Tag Manager lädt.
 *
 * Kein <noscript>-Teil: Ohne JavaScript gibt es keine Einwilligung, also
 * laden wir dann auch nichts von Google.
 */
export const GTM_ID = "GTM-WJJ99GRC";

/** Ablage der Wahl im lokalen Speicher des Browsers ("ja" oder "nein") */
export const EINWILLIGUNG_SCHLUESSEL = "finsion-einwilligung";

const ARTEN = ["ad_storage", "ad_user_data", "ad_personalization", "analytics_storage"] as const;

export function einwilligungsWerte(erlaubt: boolean) {
  const wert = erlaubt ? "granted" : "denied";
  return Object.fromEntries(ARTEN.map((art) => [art, wert])) as Record<
    (typeof ARTEN)[number],
    "granted" | "denied"
  >;
}

export const GTM_KOPF_SCRIPT = [
  "window.dataLayer=window.dataLayer||[];",
  "function gtag(){dataLayer.push(arguments);}",
  `gtag('consent','default',${JSON.stringify(einwilligungsWerte(false))});`,
  "gtag('set','ads_data_redaction',true);",
  `try{if(localStorage.getItem('${EINWILLIGUNG_SCHLUESSEL}')==='ja'){gtag('consent','update',${JSON.stringify(einwilligungsWerte(true))});}}catch(e){}`,
  // Original-Snippet von Google Tag Manager
  "(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})",
  `(window,document,'script','dataLayer','${GTM_ID}');`,
].join("");
