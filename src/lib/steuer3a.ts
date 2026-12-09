/**
 * Steuerersparnis durch den 3a-Abzug am Wohnort. Die Werte pro Gemeinde
 * stammen aus dem Steuerrechner der ESTV (scripts/steuern3a/estv_3a.mjs) und
 * werden serverseitig in steuer3a-daten.ts gelesen. Diese Datei enthält nur
 * Typen und Rechenhilfen, damit sie auch im Browser genutzt werden kann.
 */
import { KANTONE } from "@/lib/saeule3a";

export type Steuer3aOrt = {
  plz: string;
  /** Gemeinde, für die gerechnet wurde (bei Kanton-Werten der Kanton) */
  gemeinde: string;
  kanton: string;
  /** Steuerjahr der ESTV-Daten */
  jahr: number;
  /** 3a-Abzug, mit dem die ESTV-Werte gerechnet wurden */
  abzug: number;
  /** Bruttolöhne der Berechnung */
  loehne: [number, number];
  /** Ersparnis in CHF beim vollen Abzug, je Bruttolohn */
  werte: [number, number];
  /** «gemeinde»: genaue Werte; «kanton»: mittlere Gemeinde des Kantons */
  quelle: "gemeinde" | "kanton";
};

const auf50 = (n: number) => Math.max(50, Math.round(n / 50) * 50);

/**
 * Spanne der Steuerersparnis für einen Jahresbetrag, gerundet auf CHF 50.
 * Die ESTV-Werte gelten für den vollen Abzug; kleinere Beträge werden
 * anteilig gerechnet (eher vorsichtig, weil der erste Franken Abzug den
 * höchsten Grenzsteuersatz trifft).
 */
export function steuerSpanneOrt(s: Steuer3aOrt, jahresbetrag: number): [number, number] {
  const anteil = Math.min(1, jahresbetrag / s.abzug);
  const [a, b] = s.werte;
  return [auf50(Math.min(a, b) * anteil), auf50(Math.max(a, b) * anteil)];
}

/** «Dübendorf» oder «Kanton Waadt» */
export const ortName = (s: Steuer3aOrt) =>
  s.quelle === "gemeinde" ? s.gemeinde : `Kanton ${KANTONE[s.kanton] ?? s.kanton}`;

/** «in Dübendorf» oder «im Kanton Waadt» */
export const inOrt = (s: Steuer3aOrt) => (s.quelle === "gemeinde" ? `in ${s.gemeinde}` : `im ${ortName(s)}`);

const fmt = (n: number) => new Intl.NumberFormat("de-CH").format(n).replace(/’/g, "'");

/** Rechtlicher Hinweis zur Berechnung, ein Satz */
export const steuerHinweis = (s: Steuer3aOrt) =>
  `Steuerersparnis ${s.quelle === "gemeinde" ? `für ${s.gemeinde}` : `für eine mittlere Gemeinde im ${ortName(s)}`} berechnet mit dem Steuerrechner der ESTV (Steuerjahr ${s.jahr}): ledig, ohne Kinder und Kirchensteuer, Bruttolohn CHF ${fmt(s.loehne[0])} bis ${fmt(s.loehne[1])}. Deine tatsächliche Ersparnis hängt von Einkommen, Zivilstand und weiteren Abzügen ab.`;
