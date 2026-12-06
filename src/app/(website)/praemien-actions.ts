"use server";

import { createEcoreLead, EcoreError } from "@/lib/ecore";
import {
  findeOrt,
  FRANCHISEN,
  altersgruppe,
  MODELL_NAMEN,
  MODELL_PARAMETER,
  PRAEMIEN_JAHR,
  vergleichePraemien,
  type Modell,
} from "@/lib/praemien";
import { FORMULAR_FELD, PLAUSI_HINWEIS, unplausiblesFeld } from "@/lib/email-domain";
import { asString, isValidEmail, isValidPhoneCH } from "@/lib/validation";

export type PraemienLeadField =
  | "gender"
  | "firstName"
  | "lastName"
  | "phone"
  | "email";

export type PraemienLeadState = {
  ok: boolean;
  wechselservice?: boolean;
  firstName?: string;
  fieldErrors?: Partial<Record<PraemienLeadField, string>>;
  formError?: string;
  values?: {
    gender: string;
    firstName: string;
    lastName: string;
    phone: string;
    email: string;
    wechselservice: boolean;
  };
};

const chf = new Intl.NumberFormat("de-CH", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Lead aus dem Prämienvergleich (Krankenkassen-Seite). Der Vergleich wird
 * serverseitig neu berechnet, damit im CRM verlässliche Zahlen stehen.
 */
export async function submitPraemienLead(
  _prev: PraemienLeadState,
  formData: FormData,
): Promise<PraemienLeadState> {
  if (asString(formData.get("company_website"))) return { ok: true };

  const gender = asString(formData.get("gender"));
  const firstName = asString(formData.get("firstName")).slice(0, 80);
  const lastName = asString(formData.get("lastName")).slice(0, 80);
  const phone = asString(formData.get("phone")).slice(0, 30);
  const email = asString(formData.get("email")).slice(0, 120);
  const wechselservice = formData.get("wechselservice") === "on";
  const values = {
    gender,
    firstName,
    lastName,
    phone,
    email,
    wechselservice,
  };

  const fieldErrors: PraemienLeadState["fieldErrors"] = {};
  if (gender !== "männlich" && gender !== "weiblich")
    fieldErrors.gender = "Bitte Anrede wählen.";
  if (firstName.length < 2) fieldErrors.firstName = "Bitte Vorname angeben.";
  if (lastName.length < 2) fieldErrors.lastName = "Bitte Nachname angeben.";
  if (!isValidPhoneCH(phone))
    fieldErrors.phone = "Bitte gültige Telefonnummer angeben.";
  if (!isValidEmail(email))
    fieldErrors.email = "Bitte gültige E-Mail-Adresse angeben.";
  // Platzhalter, Fantasieangaben und E-Mail-Domains, die es nicht gibt
  if (!Object.keys(fieldErrors).length) {
    const feld = await unplausiblesFeld({ vorname: firstName, nachname: lastName, telefon: phone, email });
    if (feld) fieldErrors[FORMULAR_FELD[feld]] = PLAUSI_HINWEIS[feld];
  }
  if (Object.keys(fieldErrors).length)
    return { ok: false, fieldErrors, values };

  // Vergleichsangaben (aus Schritt 1 des Rechners)
  const plz = asString(formData.get("plz"));
  const bfs = asString(formData.get("bfs")) || null;
  const geburtsjahr = Number(asString(formData.get("geburtsjahr")));
  const franchise = Number(asString(formData.get("franchise")));
  const unfall = asString(formData.get("unfall")) !== "nein";
  const modellParam = asString(formData.get("modell")) || "alle";
  const kasse = asString(formData.get("kasse")) || undefined;
  const kassenTarif = asString(formData.get("kassentarif")).slice(0, 120) || undefined;
  const hinweisText = asString(formData.get("hinweisText")).slice(0, 400);
  const kassenModell: Modell =
    MODELL_PARAMETER[asString(formData.get("kassenmodell")) || "standard"] ??
    "STANDARD";

  const ortErgebnis = await findeOrt(plz, bfs);
  const gueltig =
    ortErgebnis.typ === "ok" &&
    Number.isInteger(geburtsjahr) &&
    geburtsjahr >= 1900 &&
    geburtsjahr <= PRAEMIEN_JAHR &&
    FRANCHISEN[altersgruppe(geburtsjahr)].includes(franchise);
  if (!gueltig || ortErgebnis.typ !== "ok") {
    return {
      ok: false,
      values,
      formError:
        "Die Vergleichsangaben sind unvollständig. Bitte starte den Vergleich nochmals.",
    };
  }
  const { ort } = ortErgebnis;

  const vergleich = await vergleichePraemien({
    ort,
    geburtsjahr,
    franchise,
    unfall,
    modelle: modellParam === "standard" ? ["STANDARD"] : undefined,
    aktuell: kasse ? { versicherer: kasse, modell: kassenModell, tarif: kassenTarif } : undefined,
  });

  const top = vergleich.resultate
    .slice(0, 5)
    .map(
      (r) =>
        `${r.rang}. ${r.versicherer}${r.tarif ? ` (${r.tarif})` : ""}, ${r.modellName}: CHF ${chf.format(r.praemieMonat)}/Mt.`,
    );
  const note = [
    `Quelle: Webseite finsion.ch – Prämienvergleich Grundversicherung ${PRAEMIEN_JAHR}`,
    `WECHSELSERVICE: ${wechselservice ? "JA – jährlich günstigste Grundversicherung melden" : "nein"}`,
    `Wohnort: ${ort.ort} (${plz}), Gemeinde ${ort.gemeinde}, ${ort.kanton} Region ${ort.region}`,
    `Jahrgang ${geburtsjahr}, Franchise CHF ${franchise}, ${unfall ? "mit" : "ohne"} Unfall, Modelle: ${modellParam === "standard" ? "nur freie Arztwahl" : "alle"}`,
    vergleich.aktuell
      ? `Heute: ${vergleich.aktuell.versicherer}${vergleich.aktuell.tarif ? ` (${vergleich.aktuell.tarif})` : ""}, ${MODELL_NAMEN[vergleich.aktuell.modell]} ca. CHF ${chf.format(vergleich.aktuell.praemieMonat)}/Mt.${kassenTarif ? " (Produkt vom Kunden gewählt)" : " (günstigstes Produkt des Modells angenommen)"} – Ersparnis ca. CHF ${chf.format(vergleich.aktuell.ersparnisJahr)}/Jahr`
      : "Heutige Kasse: nicht angegeben",
    vergleich.statistik
      ? `Spanne: CHF ${chf.format(vergleich.statistik.guenstigsteMonat)} bis ${chf.format(vergleich.statistik.teuersteMonat)}/Mt. (${vergleich.resultate.length} Angebote)`
      : null,
    "Günstigste Angebote:",
    ...top,
    hinweisText ? `Hinweis beim Absenden: ${hinweisText}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  try {
    await createEcoreLead({
      customerType: "Privat",
      gender: gender as "männlich" | "weiblich",
      firstName,
      lastName,
      yob: geburtsjahr,
      email,
      phone1: phone,
      addressZip: plz,
      addressCity: ort.ort,
      source: process.env.ECORE_WEBSITE_SOURCE || undefined,
      sourceLabel: wechselservice
        ? "Webseite – Wechselservice"
        : "Webseite – Prämienvergleich",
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
    console.error("[finsion-praemien] CRM-Übermittlung fehlgeschlagen:", err);
    return {
      ok: false,
      values,
      formError:
        "Leider ist ein technischer Fehler aufgetreten. Ruf uns gerne direkt an oder versuche es später erneut.",
    };
  }

  return { ok: true, wechselservice, firstName };
}
