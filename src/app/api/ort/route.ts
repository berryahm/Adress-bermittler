import type { NextRequest } from "next/server";
import { hauptOrt, ladeOrte } from "@/lib/praemien";

/** GET /api/ort?plz=8600 – Ort(e) und Kanton zu einer PLZ (BAG-Prämienregionen). */
export async function GET(request: NextRequest) {
  const plz = (request.nextUrl.searchParams.get("plz") ?? "").trim();
  if (!/^\d{4}$/.test(plz))
    return Response.json({ status: "fehler", fehler: "Ungültige PLZ" }, { status: 400 });
  const orte = (await ladeOrte(plz)) ?? [];
  // Wahrscheinlichster Ort zuerst, danach die übrigen ohne Doppelte
  const haupt = hauptOrt(orte);
  const sortiert = haupt ? [haupt, ...orte.filter((o) => o !== haupt)] : orte;
  const eindeutig = [...new Map(sortiert.map((o) => [`${o.ort}-${o.kanton}`, o])).values()];
  return Response.json(
    {
      status: orte.length ? "ok" : "unbekannt",
      orte: eindeutig.map((o) => ({ ort: o.ort, kanton: o.kanton })),
    },
    { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" } },
  );
}
