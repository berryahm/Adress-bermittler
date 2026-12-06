"use server";

import { emailDomainEmpfaengt } from "@/lib/email-domain";
import { emailPlausibel } from "@/lib/validation";

/**
 * Prüft die E-Mail-Adresse, bevor ein Check abgeschickt wird. So kann die
 * Person einen Tippfehler in der Domain noch korrigieren. Gibt den Hinweis
 * zurück oder null, wenn die Adresse in Ordnung ist.
 */
export async function pruefeEmailAdresse(email: unknown): Promise<string | null> {
  const e = typeof email === "string" ? email.trim().slice(0, 120) : "";
  if (!emailPlausibel(e)) return "Bitte gib deine echte E-Mail-Adresse ein.";
  if (!(await emailDomainEmpfaengt(e)))
    return "An diese Adresse kann man keine E-Mails senden. Bitte prüfe die Schreibweise nach dem @.";
  return null;
}
