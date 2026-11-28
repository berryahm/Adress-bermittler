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
