import type { NextRequest } from "next/server";
import {
  altersgruppe,
  findeOrt,
  FRANCHISEN,
  MODELL_PARAMETER,
  PRAEMIEN_JAHR,
  vergleichePraemien,
  type Modell,
} from "@/lib/praemien";

/**
 * GET /api/praemien – Prämienvergleich Grundversicherung (offizielle BAG-Daten)
 *
 * Parameter:
 *   plz          Pflicht, 4-stellig, z. B. 8600
 *   geburtsjahr  Pflicht, z. B. 1990 (bestimmt Kinder / junge Erwachsene / Erwachsene)
 *   franchise    optional, Standard 300 (Kinder 0)
 *   unfall       optional, «ja» (Standard) oder «nein» (z. B. Angestellte ≥ 8 h/Woche)
 *   modell       optional, «alle» (Standard) oder kommagetrennt: standard, hausarzt,
 *                hmo, praxis, telmed, flex
 *   bfs          optional, BFS-Gemeindenummer, falls eine PLZ in mehreren
 *                Prämienregionen liegt (die API liefert dann die Auswahl)
 *   kasse        optional, heutige Krankenkasse (z. B. «Helsana») -> persönliche Ersparnis
 *   kassenmodell optional, Modell der heutigen Kasse (standard, hausarzt, hmo, telmed, flex)
 *   kassentarif  optional, Produktname der heutigen Kasse (z. B. «Managed Care»)
 */
const CACHE = "public, s-maxage=86400, stale-while-revalidate=604800";

function fehler(meldung: string, status = 400) {
  return Response.json({ status: "fehler", fehler: meldung }, { status });
}

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams;

  const plz = (q.get("plz") ?? "").trim();
  if (!/^\d{4}$/.test(plz))
    return fehler("Bitte eine gültige 4-stellige PLZ angeben (plz=8600).");

  const geburtsjahr = Number(q.get("geburtsjahr"));
  if (
    !Number.isInteger(geburtsjahr) ||
    geburtsjahr < 1900 ||
    geburtsjahr > PRAEMIEN_JAHR
  )
    return fehler(
      `Bitte ein gültiges Geburtsjahr zwischen 1900 und ${PRAEMIEN_JAHR} angeben.`,
    );

  const unfallParam = (q.get("unfall") ?? "ja").toLowerCase();
  if (!["ja", "nein"].includes(unfallParam))
    return fehler("Parameter «unfall» muss «ja» oder «nein» sein.");

  const alter = altersgruppe(geburtsjahr);
  const franchiseParam = q.get("franchise");
  const franchise =
    franchiseParam === null ? undefined : Number(franchiseParam);
  if (franchise !== undefined && !FRANCHISEN[alter].includes(franchise))
    return fehler(
      `Franchise ${franchiseParam} gibt es für diese Altersgruppe nicht. Möglich: ${FRANCHISEN[alter].join(", ")}.`,
    );

  const modellParam = (q.get("modell") ?? "alle").toLowerCase();
  let modelle: Modell[] | undefined;
  if (modellParam !== "alle") {
    const teile = modellParam.split(",").map((s) => s.trim());
    const unbekannt = teile.filter((m) => !MODELL_PARAMETER[m]);
    if (unbekannt.length)
      return fehler(
        `Unbekanntes Modell: ${unbekannt.join(", ")}. Möglich: alle, standard, hausarzt, hmo, telmed, flex.`,
      );
    modelle = [...new Set(teile.map((m) => MODELL_PARAMETER[m]))];
  }

  const kassenModellParam = (q.get("kassenmodell") ?? "standard").toLowerCase();
  const kassenModell = MODELL_PARAMETER[kassenModellParam];
  if (!kassenModell)
    return fehler(`Unbekanntes Kassenmodell: ${kassenModellParam}.`);
  const kasse = q.get("kasse")?.trim();
  const kassenTarif = q.get("kassentarif")?.trim() || undefined;

  // Gleiche PLZ kann in mehreren Prämienregionen oder Kantonen liegen
  const gefunden = await findeOrt(plz, q.get("bfs"));
  if (gefunden.typ === "fehler")
    return fehler(gefunden.meldung, gefunden.status);
  if (gefunden.typ === "auswahl") {
    return Response.json(
      {
        status: "gemeinde_waehlen",
        meldung: `Die PLZ ${plz} liegt in mehreren Prämienregionen. Bitte Gemeinde wählen und mit «bfs» erneut anfragen.`,
        optionen: gefunden.optionen.map((o) => ({
          bfs: o.bfs,
          gemeinde: o.gemeinde,
          ort: o.ort,
          kanton: o.kanton,
          region: o.region,
        })),
      },
      { headers: { "Cache-Control": CACHE } },
    );
  }
  const { ort, gemeindeGewaehlt } = gefunden;

  const vergleich = await vergleichePraemien({
    ort,
    geburtsjahr,
    franchise,
    unfall: unfallParam === "ja",
    modelle,
    aktuell: kasse ? { versicherer: kasse, modell: kassenModell, tarif: kassenTarif } : undefined,
  });

  return Response.json(
    {
      status: "ok",
      jahr: PRAEMIEN_JAHR,
      quelle: vergleich.quelle,
      hinweise: [
        "Monatsprämien der Grundversicherung in CHF, gerundet auf 10 Rappen.",
        "Alternative Modelle (Hausarzt, HMO, Telmed, flexibel) sind teilweise nur in bestimmten Gemeinden erhältlich.",
        "Prämien für Kinder ohne Geschwisterrabatt (ab dem 3. Kind gelten tiefere Prämien).",
      ],
      anfrage: {
        plz,
        ort: ort.ort,
        gemeinde: gemeindeGewaehlt ? ort.gemeinde : null,
        kanton: ort.kanton,
        region: ort.region,
        geburtsjahr,
        altersgruppe: vergleich.altersgruppe,
        franchise: vergleich.franchise,
        unfall: unfallParam === "ja",
        modell: modelle ?? "alle",
      },
      franchisenMoeglich: FRANCHISEN[alter],
      anzahl: vergleich.resultate.length,
      statistik: vergleich.statistik,
      aktuell: vergleich.aktuell,
      resultate: vergleich.resultate,
    },
    { headers: { "Cache-Control": CACHE } },
  );
}
