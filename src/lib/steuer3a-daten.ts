/**
 * Serverseitig: Steuerersparnis durch den 3a-Abzug zu einer PLZ. Die Daten
 * erzeugt `node scripts/steuern3a/estv_3a.mjs <jahr> <abzug>` aus dem
 * Steuerrechner der ESTV. Für ein neues Steuerjahr Skript laufen lassen und
 * STEUER_JAHR anpassen.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { hauptOrt, ladeOrte } from "@/lib/praemien";
import type { Steuer3aOrt } from "@/lib/steuer3a";

export const STEUER_JAHR = 2026;

type Daten = {
  jahr: number;
  abzug: number;
  loehne: [number, number];
  kantone: Record<string, [number, number]>;
  gemeinden: Record<string, [number, number]>;
};

let cache: Promise<Daten> | null = null;

function lade(): Promise<Daten> {
  if (!cache) {
    cache = readFile(
      path.join(process.cwd(), "src", "data", "steuern3a", `${STEUER_JAHR}.json`),
      "utf-8",
    ).then((s) => JSON.parse(s) as Daten);
    cache.catch(() => {
      cache = null;
    });
  }
  return cache;
}

/**
 * Ersparnis für die wahrscheinlichste Gemeinde der PLZ. Fehlt die Gemeinde
 * (z. B. nach einer Fusion), gilt die mittlere Gemeinde des Kantons.
 */
export async function steuer3aFuerPlz(plz: string): Promise<Steuer3aOrt | null> {
  if (!/^\d{4}$/.test(plz)) return null;
  const ort = hauptOrt((await ladeOrte(plz)) ?? []);
  if (!ort) return null;
  const d = await lade();
  const basis = { plz, kanton: ort.kanton, jahr: d.jahr, abzug: d.abzug, loehne: d.loehne };
  const gemeinde = d.gemeinden[String(ort.bfs)];
  if (gemeinde) return { ...basis, gemeinde: ort.gemeinde, werte: gemeinde, quelle: "gemeinde" };
  const kanton = d.kantone[ort.kanton];
  if (kanton) return { ...basis, gemeinde: ort.gemeinde, werte: kanton, quelle: "kanton" };
  return null;
}
