import type { NextConfig } from "next";

/** Frühere Seiten der alten finsion.ch (statisches HTML bei Hostpoint) */
const ALTE_SEITEN: [string, string][] = [
  ["/index.html", "/"],
  ["/impressum.html", "/impressum"],
  ["/datenschutz.html", "/datenschutz"],
  ["/agb.html", "/agb"],
  ["/hypothek.html", "/hypothek"],
  ["/rechner.html", "/hypothek"],
  ["/steuererklaerung.html", "/steuererklaerung"],
  ["/vorsorge.html", "/vorsorge"],
  ["/versicherungen.html", "/versicherungen"],
  ["/privatversicherungen.html", "/versicherungen"],
  ["/firmenversicherungen.html", "/kmu"],
  ["/kontakt.html", "/#kontakt"],
  ["/ueber-uns.html", "/#warum-finsion"],
];

const nextConfig: NextConfig = {
  // Prämiendaten (BAG) werden in /api/praemien zur Laufzeit gelesen und
  // müssen deshalb ins Serverless-Bundle (Vercel) mitgenommen werden.
  outputFileTracingIncludes: {
    "/api/praemien": ["./src/data/praemien/**/*.json"],
    // Server Action des Prämienrechners rechnet den Vergleich serverseitig nach
    "/krankenkasse": ["./src/data/praemien/**/*.json"],
    // PLZ-Erkennung und 3a-Lead (Ort zur PLZ)
    "/api/ort": ["./src/data/praemien/**/plz.json"],
    // Steuerersparnis durch den 3a-Abzug am Wohnort (ESTV-Daten pro Gemeinde)
    "/api/steuer3a": ["./src/data/praemien/**/plz.json", "./src/data/steuern3a/*.json"],
    "/vorsorge": ["./src/data/praemien/**/plz.json", "./src/data/steuern3a/*.json"],
    "/steuererklaerung": ["./src/data/praemien/**/plz.json"],
    "/versicherungen": ["./src/data/praemien/**/plz.json"],
    "/hypothek": ["./src/data/praemien/**/plz.json"],
    "/kmu": ["./src/data/praemien/**/plz.json"],
  },

  async redirects() {
    return [
      // QR-Codes und Partner-Links der Adressübermittler (/?ref=…) führen
      // weiter auf die Partner-Seite; der ref-Parameter bleibt erhalten.
      { source: "/", has: [{ type: "query", key: "ref" }], destination: "/partner", permanent: false },
      // Frühere Vorschau-Adresse der neuen Startseite
      { source: "/vorschau", destination: "/", permanent: true },
      // Angezeigter Pfad der Google-Suchanzeige (www.finsion.ch/saeule-3a/vergleich)
      { source: "/saeule-3a/vergleich", destination: "/vorsorge#rechner", permanent: true },
      { source: "/saeule-3a/:rest*", destination: "/vorsorge", permanent: true },
      ...ALTE_SEITEN.map(([source, destination]) => ({ source, destination, permanent: true })),
    ];
  },

  async headers() {
    return [
      {
        // Die Vercel-Adresse (*.vercel.app) nicht indexieren, nur finsion.ch
        source: "/:path*",
        has: [{ type: "host", value: ".*\\.vercel\\.app" }],
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
};

export default nextConfig;
