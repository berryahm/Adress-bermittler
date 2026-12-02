import { NextResponse, type NextRequest } from "next/server";
import { LAND_COOKIE } from "@/lib/einwilligung";

/**
 * Legt das Land des Besuchers (von Vercel aus der IP-Adresse ermittelt) im
 * Cookie «finsion-land» ab. Das Snippet im <head> liest es und wählt damit
 * die Cookie-Voreinstellung (siehe lib/einwilligung.ts). Gespeichert werden
 * nur zwei Buchstaben, für 24 Stunden.
 */
export function proxy(request: NextRequest) {
  const antwort = NextResponse.next();
  const land = request.headers.get("x-vercel-ip-country") ?? "";
  if (/^[A-Z]{2}$/.test(land) && request.cookies.get(LAND_COOKIE)?.value !== land) {
    antwort.cookies.set(LAND_COOKIE, land, {
      path: "/",
      maxAge: 60 * 60 * 24,
      sameSite: "lax",
      secure: true,
    });
  }
  return antwort;
}

export const config = {
  // Nur Seitenaufrufe, keine API, Dateien oder Next-Interna
  matcher: ["/((?!api/|_next/|fonts/|dokumente/|brand/|.*\\.[a-z0-9]{2,5}$).*)"],
};
