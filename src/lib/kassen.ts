/**
 * Krankenversicherer der Grundversicherung nach Gruppen und mit vollem Namen.
 * Die Kürzel entsprechen den Namen in den BAG-Prämiendaten (Priminfo 2027).
 * Bei Fusionen oder neuen Gesellschaften hier nachführen.
 */
export const KASSEN_GRUPPEN: { gruppe: string; kassen: string[] }[] = [
  { gruppe: "Visana-Gruppe", kassen: ["Visana", "Sana24"] },
  { gruppe: "Groupe Mutuel", kassen: ["Mutuel", "Avenir", "Philos"] },
];

const VOLLER_NAME: Record<string, string> = {
  Birchmeier: "Krankenkasse Birchmeier",
  Einsiedeln: "Einsiedler Krankenkasse",
  Glarner: "Glarner Krankenversicherung",
  KKLH: "Krankenkasse Luzerner Hinterland",
  Steffisburg: "Krankenkasse Steffisburg",
  Sumiswalder: "Sumiswalder Krankenkasse",
  Visperterminen: "Krankenkasse Visperterminen",
  Wädenswil: "Krankenkasse Wädenswil",
  "Vivao Sympany": "Vivao Sympany (Sympany)",
};

/** Anzeigename, z. B. «KKLH» → «Krankenkasse Luzerner Hinterland» */
export const kassenName = (v: string) => VOLLER_NAME[v] ?? v;

/** Gruppe einer Gesellschaft (oder null, wenn sie allein auftritt) */
export const gruppeVon = (v: string) =>
  KASSEN_GRUPPEN.find((g) => g.kassen.includes(v))?.gruppe ?? null;

/** Alle Gesellschaften derselben Gruppe (mindestens die Kasse selbst) */
export const gruppenMitglieder = (v: string) =>
  KASSEN_GRUPPEN.find((g) => g.kassen.includes(v))?.kassen ?? [v];

/** Auswahlliste: Gruppen zuerst, danach alle weiteren alphabetisch */
export function kassenAuswahl(versicherer: string[]) {
  const vorhanden = new Set(versicherer);
  const inGruppe = new Set(KASSEN_GRUPPEN.flatMap((g) => g.kassen));
  return [
    ...KASSEN_GRUPPEN.map((g) => ({
      label: g.gruppe,
      kassen: g.kassen.filter((k) => vorhanden.has(k)),
    })).filter((g) => g.kassen.length),
    {
      label: "Weitere Krankenkassen",
      kassen: versicherer
        .filter((v) => !inGruppe.has(v))
        .sort((a, b) => kassenName(a).localeCompare(kassenName(b), "de-CH")),
    },
  ];
}
