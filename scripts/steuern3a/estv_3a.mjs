#!/usr/bin/env node
/**
 * Steuerersparnis durch den 3a-Abzug pro Gemeinde, aus dem Steuerrechner der
 * ESTV (swisstaxcalculator.estv.admin.ch). Ergebnis: src/data/steuern3a/<jahr>.json
 *
 * Vorgehen
 * 1. Pro Kanton eine Referenzgemeinde (Hauptort): genaue Berechnung mit dem
 *    Steuerrechner, einmal ohne und einmal mit dem vollen 3a-Abzug.
 * 2. Steuerbelastungsstatistik (geografischer Vergleich): Steuern aller
 *    Gemeinden beim Bruttolohn L und L minus 3a-Abzug.
 * 3. Ersparnis Gemeinde = Ersparnis Referenz × (Steuerdifferenz Gemeinde /
 *    Steuerdifferenz Referenz). Innerhalb eines Kantons gilt derselbe Tarif,
 *    die Gemeinden unterscheiden sich vor allem im Steuerfuss.
 * 4. Kontrolle: Stichprobe von Gemeinden genau nachrechnen.
 *
 * Profil: ledig, ohne Kinder, keine Kirchensteuer, 35 Jahre, Bruttolohn
 * CHF 60'000 und CHF 120'000. Ohne Kirchensteuer ist die Ersparnis eher
 * etwas tiefer als bei Mitgliedern einer Landeskirche.
 *
 * Aufruf: node scripts/steuern3a/estv_3a.mjs [jahr] [abzug]
 */
import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";

const JAHR = Number(process.argv[2] ?? 2026);
const ABZUG = Number(process.argv[3] ?? 7258);
const LOEHNE = [60000, 120000];
const ALTER = 35;
const KONFESSION = 5; // Andere / Keine
const STICHPROBE = 14;

const BASE = "https://swisstaxcalculator.estv.admin.ch/delegate/ost-integration/v1";
const OP = `${BASE}/lg-proxy/operation/c3b67379_ESTV`;
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

async function post(url, body, versuche = 3) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!r.ok) throw new Error(`HTTP ${r.status} ${url}`);
      const j = await r.json();
      await pause(120);
      return j;
    } catch (e) {
      if (i >= versuche) throw e;
      await pause(1000 * i);
    }
  }
}

/** Hauptort je Kanton: PLZ und Name */
const HAUPTORTE = {
  ZH: ["8001", "Zürich"], BE: ["3011", "Bern"], LU: ["6003", "Luzern"],
  UR: ["6460", "Altdorf"], SZ: ["6430", "Schwyz"], OW: ["6060", "Sarnen"],
  NW: ["6370", "Stans"], GL: ["8750", "Glarus"], ZG: ["6300", "Zug"],
  FR: ["1700", "Fribourg"], SO: ["4500", "Solothurn"], BS: ["4051", "Basel"],
  BL: ["4410", "Liestal"], SH: ["8200", "Schaffhausen"], AR: ["9100", "Herisau"],
  AI: ["9050", "Appenzell"], SG: ["9000", "St. Gallen"], GR: ["7000", "Chur"],
  AG: ["5000", "Aarau"], TG: ["8500", "Frauenfeld"], TI: ["6500", "Bellinzona"],
  VD: ["1003", "Lausanne"], VS: ["1950", "Sion"], NE: ["2000", "Neuchâtel"],
  GE: ["1204", "Genève"], JU: ["2800", "Delémont"],
};

async function suchOrt(plz, kanton, name) {
  const j = await post(`${OP}/API_searchLocation`, { Search: plz, Language: 1, TaxYear: JAHR });
  const liste = (j.response ?? []).filter((o) => !kanton || o.Canton === kanton);
  return liste.find((o) => !name || o.City === name) ?? liste[0];
}

/** Genaue Ersparnis an einem Ort: Steuern ohne minus mit 3a-Abzug */
async function genaueErsparnis(taxLocationId, lohn) {
  const basis = {
    SimKey: null, TaxYear: JAHR, TaxLocationID: taxLocationId, Relationship: 1,
    Confession1: KONFESSION, Children: [], Age1: ALTER, RevenueType1: 1, Revenue1: lohn,
    Fortune: 0, Confession2: 0, Age2: 0, RevenueType2: 0, Revenue2: 0, Budget: [],
  };
  const budget = (await post(`${OP}/API_calculateTaxBudget`, basis)).response;
  if (!budget.some((b) => b.Ident === "PRAEMIEN3A")) throw new Error("Kein Feld PRAEMIEN3A");
  const ohne = (await post(`${OP}/API_calculateDetailedTaxes`, { ...basis, Budget: budget })).response;
  const mit = (
    await post(`${OP}/API_calculateDetailedTaxes`, {
      ...basis,
      Budget: budget.map((b) => (b.Ident === "PRAEMIEN3A" ? { ...b, Value: ABZUG } : b)),
    })
  ).response;
  return { ersparnis: ohne.TotalTax - mit.TotalTax, steuern: ohne.TotalTax, bfs: ohne.Location?.BfsID };
}

/** Steuerbelastungsstatistik: Steuern aller Gemeinden für die Bruttolöhne */
async function statistik(loehne) {
  const j = await post(`${BASE}/maps/income-tax-values/DE`, {
    massExportModelId: 1, belastungsVergleich: 2, taxGroup: 99, confession: KONFESSION,
    incomes: loehne, fortunes: [], klasse: 1, simKey: null, simName: null, years: [JAHR],
    output: 1, considerMaximumExposureLimit: false, investmentIncome: null,
  });
  const gemeinden = new Map();
  for (const d of j.data) {
    const g = gemeinden.get(d.bfsId) ?? { bfs: d.bfsId, name: d.municipality, kanton: d.canton, steuern: {} };
    g.steuern[d.income] = d.totalAbsoluteTax[0];
    gemeinden.set(d.bfsId, g);
  }
  return gemeinden;
}

const median = (a) => {
  const s = [...a].sort((x, y) => x - y);
  return s.length ? s[Math.floor(s.length / 2)] : null;
};

async function main() {
  console.log(`Steuerjahr ${JAHR}, Abzug CHF ${ABZUG}, Löhne ${LOEHNE.join(" / ")}`);
  const gemeinden = await statistik(LOEHNE.flatMap((l) => [l, l - ABZUG]));
  console.log(`Statistik: ${gemeinden.size} Gemeinden`);

  // 1. Referenz je Kanton
  const referenz = {};
  for (const [kt, [plz, name]] of Object.entries(HAUPTORTE)) {
    const ort = await suchOrt(plz, kt, name);
    if (!ort) throw new Error(`Hauptort ${kt} nicht gefunden`);
    const werte = [];
    for (const lohn of LOEHNE) werte.push(await genaueErsparnis(ort.TaxLocationID, lohn));
    const g = gemeinden.get(ort.BfsID);
    if (!g) throw new Error(`Hauptort ${kt} (BFS ${ort.BfsID}) fehlt in der Statistik`);
    // Kontrolle: Statistik und Steuerrechner rechnen mit denselben Annahmen
    LOEHNE.forEach((l, i) => {
      if (Math.abs(g.steuern[l] - werte[i].steuern) > 2)
        console.warn(`! ${kt}: Statistik ${g.steuern[l]} vs. Rechner ${werte[i].steuern} bei ${l}`);
    });
    referenz[kt] = { bfs: ort.BfsID, name: g.name, ersparnis: werte.map((w) => w.ersparnis) };
    console.log(`${kt} ${g.name}: ${referenz[kt].ersparnis.join(" / ")}`);
  }

  // 2. Alle Gemeinden über das Verhältnis der Steuerdifferenzen
  const daten = {};
  const proKanton = {};
  for (const g of gemeinden.values()) {
    const ref = referenz[g.kanton];
    const gRef = gemeinden.get(ref.bfs);
    const werte = LOEHNE.map((l, i) => {
      const dG = g.steuern[l] - g.steuern[l - ABZUG];
      const dR = gRef.steuern[l] - gRef.steuern[l - ABZUG];
      return Math.round(dR > 0 ? (ref.ersparnis[i] * dG) / dR : ref.ersparnis[i]);
    });
    daten[g.bfs] = werte;
    (proKanton[g.kanton] ??= []).push(werte);
  }
  const kantone = Object.fromEntries(
    Object.entries(proKanton).map(([kt, l]) => [kt, [median(l.map((w) => w[0])), median(l.map((w) => w[1]))]]),
  );

  // 3. Stichprobe genau nachrechnen
  const plzDatei = path.join(process.cwd(), "src/data/praemien/2027/plz.json");
  const plzListe = JSON.parse(await readFile(plzDatei, "utf-8"));
  const plzVonBfs = new Map();
  for (const [plz, orte] of Object.entries(plzListe))
    for (const o of orte) if (!plzVonBfs.has(o.bfs) && o.gemeinde === o.ort) plzVonBfs.set(o.bfs, [plz, o.kanton]);
  const kandidaten = [...gemeinden.values()].filter((g) => plzVonBfs.has(g.bfs));
  const stichprobe = [];
  for (let i = 0; i < STICHPROBE; i++)
    stichprobe.push(kandidaten[Math.floor(((i + 0.5) / STICHPROBE) * kandidaten.length)]);
  let maxAbw = 0;
  for (const g of stichprobe) {
    const [plz, kt] = plzVonBfs.get(g.bfs);
    const orte = (await post(`${OP}/API_searchLocation`, { Search: plz, Language: 1, TaxYear: JAHR })).response ?? [];
    const ort = orte.find((o) => o.BfsID === g.bfs && o.Canton === kt);
    if (!ort) continue;
    for (const [i, lohn] of LOEHNE.entries()) {
      const genau = (await genaueErsparnis(ort.TaxLocationID, lohn)).ersparnis;
      const abw = genau ? Math.abs(daten[g.bfs][i] - genau) / genau : 0;
      maxAbw = Math.max(maxAbw, abw);
      console.log(`Kontrolle ${g.name} (${g.kanton}) ${lohn}: Daten ${daten[g.bfs][i]}, genau ${genau}`);
    }
  }
  console.log(`Grösste Abweichung der Stichprobe: ${(maxAbw * 100).toFixed(1)} %`);

  const ausgabe = {
    jahr: JAHR,
    abzug: ABZUG,
    loehne: LOEHNE,
    profil: "ledig, ohne Kinder, keine Kirchensteuer, 35 Jahre",
    quelle: "ESTV Steuerrechner, Stand " + new Date().toISOString().slice(0, 10),
    hinweis: "Werte: Steuerersparnis in CHF beim vollen 3a-Abzug, je Bruttolohn in «loehne»",
    kantone,
    gemeinden: daten,
  };
  const ziel = path.join(process.cwd(), `src/data/steuern3a/${JAHR}.json`);
  await mkdir(path.dirname(ziel), { recursive: true });
  await writeFile(ziel, JSON.stringify(ausgabe) + "\n");
  console.log(`Geschrieben: ${ziel} (${Object.keys(daten).length} Gemeinden)`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
