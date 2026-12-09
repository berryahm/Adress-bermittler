import type { NextRequest } from "next/server";
import { steuer3aFuerPlz } from "@/lib/steuer3a-daten";

/** GET /api/steuer3a?plz=8600 – Steuerersparnis durch den 3a-Abzug am Wohnort (ESTV-Daten). */
export async function GET(request: NextRequest) {
  const plz = (request.nextUrl.searchParams.get("plz") ?? "").trim();
  if (!/^\d{4}$/.test(plz))
    return Response.json({ status: "fehler", fehler: "Ungültige PLZ" }, { status: 400 });
  const steuer = await steuer3aFuerPlz(plz);
  return Response.json(
    steuer ? { status: "ok", steuer } : { status: "unbekannt" },
    { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" } },
  );
}
