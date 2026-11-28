/**
 * Prämienvergleich Grundversicherung (OKP) auf Basis der offiziellen
 * BAG-Daten (Priminfo). Die Daten werden jährlich mit
 * `scripts/praemien/import_bag.py` aus den Priminfo-Downloads erzeugt und
 * hier nur gelesen (serverseitig).
 */
import { readFile } from "node:fs/promises";
import path from "node:path";

export const PRAEMIEN_JAHR = 2027;

const DATA_DIR = path.join(
  process.cwd(),
  "src",
  "data",
  "praemien",
  String(PRAEMIEN_JAHR),
);

export type Modell = "STANDARD" | "PRAXIS" | "TELMED" | "FLEX" | "APOTHEKE";
export type Altersgruppe = "kinder" | "junge_erwachsene" | "erwachsene";

type Tarif = {
  /** Modelltyp */
  m: Modell;
  /** Versicherer */
  v: string;
  /** Produkt-/Tarifname (bei alternativen Modellen) */
  t: string | null;
  a: Altersgruppe;
  /** Prämienregion (0 = Kanton mit nur einer Region) */
  r: number;
  /** Kinder: «einzeln» oder Rabatt «ab3» (ab dem 3. Kind) */
  k: "einzeln" | "ab3";
  /** Monatsprämien mit Unfall, Schlüssel = Franchise */
  mu: Record<string, number>;
  /** Monatsprämien ohne Unfall */
  ou: Record<string, number>;
};

type KantonDaten = { jahr: number; kanton: string; quelle: string; tarife: Tarif[] };

export type Ort = {
  ort: string;
  kanton: string;
  region: number;
  bfs: number;
  gemeinde: string;
};

export const FRANCHISEN: Record<Altersgruppe, number[]> = {
  kinder: [0, 100, 200, 300, 400, 500, 600],
  junge_erwachsene: [300, 500, 1000, 1500, 2000, 2500],
  erwachsene: [300, 500, 1000, 1500, 2000, 2500],
};

export const MODELL_NAMEN: Record<Modell, string> = {
  STANDARD: "Standardmodell (freie Arztwahl)",
  PRAXIS: "Hausarzt- oder HMO-Modell",
  TELMED: "Telmed-Modell (telefonisch/digital)",
  FLEX: "Flexibles Modell",
  APOTHEKE: "Apothekenmodell",
};

export const MODELL_PARAMETER: Record<string, Modell> = {
  standard: "STANDARD",
  praxis: "PRAXIS",
  hausarzt: "PRAXIS",
  hmo: "PRAXIS",
  telmed: "TELMED",
  flex: "FLEX",
  apotheke: "APOTHEKE",
};

const cache = new Map<string, Promise<unknown>>();

function loadJson<T>(file: string): Promise<T> {
  let p = cache.get(file);
  if (!p) {
    p = readFile(path.join(DATA_DIR, file), "utf-8").then((s) => JSON.parse(s));
    cache.set(file, p);
    p.catch(() => cache.delete(file));
  }
  return p as Promise<T>;
}

export function ladeOrte(plz: string): Promise<Ort[] | undefined> {
  return loadJson<Record<string, Ort[]>>("plz.json").then((all) => all[plz]);
}

function ladeKanton(kanton: string): Promise<KantonDaten> {
  if (!/^[A-Z]{2}$/.test(kanton)) throw new Error("Ungültiger Kanton");
  return loadJson<KantonDaten>(`${kanton}.json`);
}

/**
 * Altersgruppe im Prämienjahr gemäss KVG: Kinder bis Ende des Jahres, in dem
 * sie 18 werden; junge Erwachsene bis Ende des Jahres, in dem sie 25 werden.
 */
export function altersgruppe(geburtsjahr: number, jahr = PRAEMIEN_JAHR): Altersgruppe {
  const alter = jahr - geburtsjahr;
  if (alter <= 18) return "kinder";
  if (alter <= 25) return "junge_erwachsene";
  return "erwachsene";
}

export type VergleichAnfrage = {
  ort: Ort;
  geburtsjahr: number;
  franchise?: number;
  unfall: boolean;
  modelle?: Modell[];
};

export type VergleichResultat = {
  rang: number;
  versicherer: string;
  modell: Modell;
  modellName: string;
  tarif: string | null;
  praemieMonat: number;
  praemieJahr: number;
  mehrkostenJahr: number;
};

const runde = (n: number) => Math.round(n * 100) / 100;

export async function vergleichePraemien(anfrage: VergleichAnfrage) {
  const { ort, geburtsjahr, unfall, modelle } = anfrage;
  const alter = altersgruppe(geburtsjahr);
  const franchise = anfrage.franchise ?? FRANCHISEN[alter][0];
  const daten = await ladeKanton(ort.kanton);
  const seite = unfall ? "mu" : "ou";

  const treffer = daten.tarife
    .filter(
      (t) =>
        t.r === ort.region &&
        t.a === alter &&
        t.k === "einzeln" &&
        (!modelle?.length || modelle.includes(t.m)) &&
        t[seite][String(franchise)] !== undefined,
    )
    .map((t) => ({ t, praemie: t[seite][String(franchise)] }))
    .sort((a, b) => a.praemie - b.praemie || a.t.v.localeCompare(b.t.v, "de-CH"));

  const guenstigste = treffer[0]?.praemie ?? 0;
  const resultate: VergleichResultat[] = treffer.map(({ t, praemie }, i) => ({
    rang: i + 1,
    versicherer: t.v,
    modell: t.m,
    modellName: MODELL_NAMEN[t.m],
    tarif: t.t,
    praemieMonat: praemie,
    praemieJahr: runde(praemie * 12),
    mehrkostenJahr: runde((praemie - guenstigste) * 12),
  }));

  const summe = treffer.reduce((s, x) => s + x.praemie, 0);
  return {
    quelle: daten.quelle,
    altersgruppe: alter,
    franchise,
    statistik: treffer.length
      ? {
          guenstigsteMonat: guenstigste,
          teuersteMonat: treffer[treffer.length - 1].praemie,
          durchschnittMonat: runde(summe / treffer.length),
          sparpotenzialJahr: runde((treffer[treffer.length - 1].praemie - guenstigste) * 12),
        }
      : null,
    resultate,
  };
}
