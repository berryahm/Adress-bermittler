import { Resolver } from "node:dns/promises";
import { emailPlausibel, namePlausibel, telefonPlausibel } from "@/lib/validation";

/**
 * Nur auf dem Server: Kann die Domain einer E-Mail-Adresse überhaupt E-Mails
 * empfangen? Gefragt wird das DNS nach dem MX-Eintrag, sonst nach der Adresse
 * der Domain (RFC 5321). Ist das DNS gestört oder zu langsam, gilt die Adresse
 * als gültig: Lieber eine falsche Anfrage als eine echte verlieren.
 */
const resolver = new Resolver({ timeout: 1200, tries: 2 });
const ZEITLIMIT_MS = 3000;

/** Antwort «gibt es nicht»; alles andere ist eine Störung */
function fehlt(err: unknown) {
  const code = (err as NodeJS.ErrnoException | undefined)?.code;
  return code === "ENOTFOUND" || code === "ENODATA";
}

/** Funktioniert das DNS hier? Gemerkt für 10 Minuten pro Server-Instanz */
let dnsStand: { ok: boolean; bis: number } | null = null;

async function dnsFunktioniert() {
  if (dnsStand && dnsStand.bis > Date.now()) return dnsStand.ok;
  let ok = false;
  try {
    ok = (await resolver.resolveMx("gmail.com")).length > 0;
  } catch {}
  dnsStand = { ok, bis: Date.now() + 10 * 60 * 1000 };
  return ok;
}

async function domainEmpfaengt(domain: string): Promise<boolean> {
  try {
    const mx = await resolver.resolveMx(domain);
    // «Null MX» (RFC 7505): Die Domain nimmt ausdrücklich keine E-Mails an
    if (mx.length) return mx.some((m) => m.exchange !== "" && m.exchange !== ".");
  } catch (err) {
    if (!fehlt(err)) return true;
  }
  for (const frage of [() => resolver.resolve4(domain), () => resolver.resolve6(domain)]) {
    try {
      if ((await frage()).length) return true;
    } catch (err) {
      if (!fehlt(err)) return true;
    }
  }
  // Weder Mailserver noch Adresse: nur abweisen, wenn das DNS sicher funktioniert
  return !(await dnsFunktioniert());
}

export async function emailDomainEmpfaengt(email: string): Promise<boolean> {
  const e = email.trim().toLowerCase();
  const at = e.lastIndexOf("@");
  const domain = e.slice(at + 1);
  if (at < 1 || !domain.includes(".")) return false;
  const zeitlimit = new Promise<boolean>((r) => setTimeout(() => r(true), ZEITLIMIT_MS));
  return Promise.race([domainEmpfaengt(domain).catch(() => true), zeitlimit]);
}

export type KontaktFeld = "vorname" | "nachname" | "telefon" | "email";

/** Erstes unplausibles Feld einer Anfrage oder null, wenn alles echt wirkt */
export async function unplausiblesFeld(k: {
  vorname: string;
  nachname: string;
  telefon: string;
  email: string;
}): Promise<KontaktFeld | null> {
  if (!namePlausibel(k.vorname)) return "vorname";
  if (!namePlausibel(k.nachname)) return "nachname";
  if (!telefonPlausibel(k.telefon)) return "telefon";
  if (!emailPlausibel(k.email) || !(await emailDomainEmpfaengt(k.email))) return "email";
  return null;
}

/** Für Formulare mit Hinweisen pro Feld (Kontaktformular, Prämienrechner) */
export const FORMULAR_FELD = {
  vorname: "firstName",
  nachname: "lastName",
  telefon: "phone",
  email: "email",
} as const;

export const PLAUSI_HINWEIS: Record<KontaktFeld, string> = {
  vorname: "Bitte echten Vornamen angeben.",
  nachname: "Bitte echten Nachnamen angeben.",
  telefon: "Bitte echte Telefonnummer angeben.",
  email: "Bitte echte E-Mail-Adresse angeben und die Schreibweise prüfen.",
};
