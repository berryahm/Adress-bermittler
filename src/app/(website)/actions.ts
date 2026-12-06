"use server";

import { createEcoreLead, EcoreError } from "@/lib/ecore";
import { CALLBACK_TOPICS } from "@/lib/site";
import { FORMULAR_FELD, PLAUSI_HINWEIS, unplausiblesFeld } from "@/lib/email-domain";
import { asString, isValidEmail, isValidPhoneCH } from "@/lib/validation";

export type CallbackField =
  | "gender"
  | "firstName"
  | "lastName"
  | "phone"
  | "email"
  | "topic"
  | "consent";

export type CallbackFormState = {
  ok: boolean;
  fieldErrors?: Partial<Record<CallbackField, string>>;
  formError?: string;
  /** Eingaben zurückgeben, damit React 19 sie beim Form-Reset nicht verliert. */
  values?: {
    gender: string;
    firstName: string;
    lastName: string;
    phone: string;
    email: string;
    topic: string;
    message: string;
    consent: boolean;
  };
};

const TOPIC_LABELS = new Map<string, string>(
  CALLBACK_TOPICS.map((t) => [t.id, t.label]),
);

export async function submitCallbackRequest(
  _prev: CallbackFormState,
  formData: FormData,
): Promise<CallbackFormState> {
  // Honeypot: von Menschen unsichtbar, Bots füllen es aus.
  if (asString(formData.get("company_website"))) {
    return { ok: true };
  }

  const gender = asString(formData.get("gender"));
  const firstName = asString(formData.get("firstName")).slice(0, 80);
  const lastName = asString(formData.get("lastName")).slice(0, 80);
  const phone = asString(formData.get("phone")).slice(0, 30);
  const email = asString(formData.get("email")).slice(0, 120);
  const topic = asString(formData.get("topic"));
  const message = asString(formData.get("message")).slice(0, 2000);
  const consent = formData.get("consent") === "on";

  const values = { gender, firstName, lastName, phone, email, topic, message, consent };
  const fieldErrors: CallbackFormState["fieldErrors"] = {};
  if (gender !== "männlich" && gender !== "weiblich")
    fieldErrors.gender = "Bitte Anrede wählen.";
  if (firstName.length < 2) fieldErrors.firstName = "Bitte Vorname angeben.";
  if (lastName.length < 2) fieldErrors.lastName = "Bitte Nachname angeben.";
  if (!isValidPhoneCH(phone))
    fieldErrors.phone = "Bitte gültige Telefonnummer angeben.";
  if (!isValidEmail(email))
    fieldErrors.email = "Bitte gültige E-Mail-Adresse angeben.";
  if (!TOPIC_LABELS.has(topic)) fieldErrors.topic = "Bitte ein Thema wählen.";
  if (!consent)
    fieldErrors.consent =
      "Bitte bestätige, dass wir dich kontaktieren dürfen.";

  // Platzhalter, Fantasieangaben und E-Mail-Domains, die es nicht gibt
  if (!Object.keys(fieldErrors).length) {
    const feld = await unplausiblesFeld({ vorname: firstName, nachname: lastName, telefon: phone, email });
    if (feld) fieldErrors[FORMULAR_FELD[feld]] = PLAUSI_HINWEIS[feld];
  }
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, fieldErrors, values };
  }

  const note = [
    "Quelle: Webseite finsion.ch (Homepage-Kontaktformular)",
    `Thema: ${TOPIC_LABELS.get(topic)}`,
    message ? `Nachricht: ${message}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  try {
    await createEcoreLead({
      customerType: "Privat",
      gender: gender as "männlich" | "weiblich",
      firstName,
      lastName,
      email,
      phone1: phone,
      // Erlaubte Quellen-Werte sind CRM-spezifisch → per Env konfigurierbar.
      source: process.env.ECORE_WEBSITE_SOURCE || undefined,
      sourceLabel: "Webseite",
      advisorNo: process.env.ECORE_ADVISOR_NO || undefined,
      note,
    });
  } catch (err) {
    if (err instanceof EcoreError && err.fieldErrors) {
      return {
        ok: false,
        values,
        formError:
          "Deine Angaben konnten nicht übermittelt werden. Bitte prüfe Name, E-Mail und Telefon.",
      };
    }
    console.error("[finsion-website] CRM-Übermittlung fehlgeschlagen:", err);
    return {
      ok: false,
      values,
      formError:
        "Leider ist ein technischer Fehler aufgetreten. Ruf uns gerne direkt an oder versuche es später erneut.",
    };
  }

  return { ok: true };
}
