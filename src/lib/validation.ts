/** Gemeinsame, bewusst pragmatische Validierungen für Formulare. */

export function asString(value: FormDataEntryValue | null): string {
  return typeof value === "string" ? value.trim() : "";
}

export function isValidEmail(value: string): boolean {
  // Pragmatic, intentionally simple regex – we only need to weed out typos.
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
}

export function isValidPhoneCH(value: string): boolean {
  // Accept +41 / 0041 / 0 prefixed numbers, ignore spaces / dashes / parens.
  const digits = value.replace(/[\s().-]/g, "");
  return /^(\+41|0041|0)[1-9]\d{7,11}$/.test(digits);
}

/* ------------------------------------------------------------------ */
/* Plausibilität: Platzhalter, Fantasieangaben und Bots erkennen        */
/* Gilt im Browser (Hinweis im jeweiligen Schritt) und auf dem Server.  */
/* ------------------------------------------------------------------ */

/** Festnetz-Vorwahlen der Schweiz ohne 0 (dazu 058 für Firmen). 07x und 08x sind alle erlaubt. */
const FESTNETZ_VORWAHLEN = new Set([
  "21", "22", "24", "26", "27", "31", "32", "33", "34", "41", "43", "44",
  "51", "52", "55", "56", "58", "61", "62", "71", "81", "91",
]);

/**
 * Erkennt erfundene Schweizer Nummern: unbekannte Vorwahl (z. B. 012 345 67 89),
 * lauter gleiche Ziffern (079 000 00 00) und Zahlenreihen wie im Platzhalter
 * 079 123 45 67. Das Format prüft isValidPhoneCH bzw. normTelefon.
 */
export function telefonPlausibel(value: string): boolean {
  let d = value.replace(/[^\d+]/g, "");
  if (d.startsWith("+41")) d = d.slice(3);
  else if (d.startsWith("0041")) d = d.slice(4);
  else if (d.startsWith("41") && d.length === 11) d = d.slice(2);
  d = d.replace(/\D/g, "");
  if (d.startsWith("0")) d = d.slice(1);
  if (!/^[1-9]\d{8}$/.test(d)) return false;
  if (d[0] !== "7" && d[0] !== "8" && !FESTNETZ_VORWAHLEN.has(d.slice(0, 2))) return false;
  const nummer = d.slice(2);
  if (/^(\d)\1+$/.test(nummer)) return false;
  return !"01234567890".includes(nummer) && !"09876543210".includes(nummer);
}

const FANTASIENAMEN = new Set([
  "test", "tester", "testperson", "asdf", "asd", "qwe", "qwer", "qwert", "qwertz", "qwerty",
  "yxcv", "xyz", "abc", "fake", "spam", "nein", "keine", "keiner", "anonym", "anonymous",
  "niemand", "nobody", "mustermann", "musterfrau", "beispiel",
]);

/** Erkennt Namen wie «Test», «Asdf» oder «Xxx» */
export function namePlausibel(name: string): boolean {
  const n = name.trim().toLowerCase();
  if (FANTASIENAMEN.has(n)) return false;
  const buchstaben = n.replace(/[^\p{L}]/gu, "");
  return !(buchstaben.length >= 2 && new Set(buchstaben).size === 1);
}

const FANTASIE_POSTFAECHER = new Set([
  "test", "asdf", "qwertz", "qwerty", "fake", "spam", "nein", "keine", "keinemail", "keine-mail",
  "nomail", "noreply", "no-reply", "xxx", "abc", "aaa", "nichts",
]);

/** Beispieladressen und Wegwerf-Postfächer */
const KEINE_ECHTEN_DOMAINS = new Set([
  "beispiel.ch", "beispiel.de", "beispiel.com", "example.com", "example.ch", "example.org",
  "example.net", "test.ch", "test.com", "test.de",
  "mailinator.com", "yopmail.com", "yopmail.fr", "yopmail.net", "guerrillamail.com",
  "guerrillamail.de", "guerrillamail.net", "sharklasers.com", "grr.la", "10minutemail.com",
  "10minutemail.net", "temp-mail.org", "tempmail.com", "tempmail.net", "tempmailo.com",
  "tempr.email", "trashmail.com", "trashmail.de", "trashmail.net", "wegwerfmail.de",
  "wegwerfmail.net", "wegwerfmail.org", "einrot.com", "maildrop.cc", "dispostable.com",
  "getnada.com", "throwawaymail.com", "fakeinbox.com", "mailnesia.com", "mintemail.com",
  "emailondeck.com", "mohmal.com", "discard.email", "spambog.com", "spamgourmet.com",
  "mailcatch.com", "jetable.org",
]);

/** Erkennt Adressen wie test@test.ch, name@beispiel.ch oder Wegwerf-Postfächer */
export function emailPlausibel(email: string): boolean {
  const e = email.trim().toLowerCase();
  if (!isValidEmail(e)) return false;
  const at = e.lastIndexOf("@");
  return !FANTASIE_POSTFAECHER.has(e.slice(0, at)) && !KEINE_ECHTEN_DOMAINS.has(e.slice(at + 1));
}

/** So schnell füllt kein Mensch einen ganzen Check aus (Sekunden ab Seitenaufruf) */
export const MIN_SEKUNDEN = 5;

/** Bot: Verstecktes Feld ausgefüllt oder unmenschlich schnell abgeschickt */
export function wirktWieBot(honeypot: unknown, sekunden?: unknown): boolean {
  if (typeof honeypot === "string" && honeypot.trim()) return true;
  return typeof sekunden === "number" && Number.isFinite(sekunden) && sekunden < MIN_SEKUNDEN;
}

/** Für die Notiz im CRM, z. B. «2 Min. 14 s» */
export function dauerText(sekunden: unknown): string | null {
  if (typeof sekunden !== "number" || !Number.isFinite(sekunden) || sekunden < 0) return null;
  const s = Math.round(sekunden);
  if (s < 60) return `${s} s`;
  if (s >= 3600) return "über 1 Std.";
  return `${Math.floor(s / 60)} Min. ${s % 60} s`;
}
