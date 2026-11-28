# Finsion – Landingpage für Adressübermittler

Statische Landingpage (Next.js 16 + TypeScript + Tailwind v4), auf die potenzielle
Versicherungs­interessenten via Flyer-QR-Code oder von der Webseite eines
Adress­übermittlers gelangen. Sie hinterlassen über das Kontaktformular die im
Konzept "Adressvermittlung (abschliessend)" definierten Datenfelder. Finsion
kontaktiert sie anschliessend innert 7 Kalender­tagen (gemäss Vereinbarung
Ziff. 4.1).

## Erfasste Datenfelder (abschliessend)

- Kontaktangaben: Vorname, Nachname, Strasse/Nr., PLZ, Ort, Telefon, E-Mail
- Geburtsdatum (zur Identifikation)
- Versicherungsbereich(e), für die sich die Person interessiert
- Einwilligung "Kunde wünscht kontaktiert zu werden"

Keine Freitext-Felder, keine Gesundheits- oder Vertragsdaten – konform zum
übergebenen Konzept.

## Tracking des Adressübermittlers

URL-Parameter `?ref=<Vertriebspartner-Nr.>` wird als Hidden Field mitgesendet
und im Server-Log unter dem Schlüssel `referrer` mit gespeichert. Beispiel:

```
https://landing.finsion.ch/?ref=AU-12345
```

## Lokale Entwicklung

```bash
npm run dev
# → http://localhost:3000
```

## Anbindung an Mail / CRM

Aktuell werden eingehende Leads in `src/app/actions.ts` per `console.info`
geloggt (Eintrag `[finsion-lead] {...}`). Für die Produktion bitte dort eine
Anbindung an Resend / SMTP / Webhook / CRM ergänzen.

## Rechtliches

- `/datenschutz` – Datenschutzerklärung
- `/impressum` – Impressum

Beide Seiten enthalten Platzhalter-Texte, die vor Live-Gang juristisch
überprüft werden sollten.

## Deployment

Standard Next.js, deploybar auf Vercel ohne weitere Konfiguration.

---

# Finsion Webseite (Homepage)

Die neue Firmen-Homepage liegt in der Route-Gruppe `src/app/(website)/` und ist
während der Abstimmung unter **`/vorschau`** erreichbar (noindex). Die
Adressübermittler-Landingpage unter `/` bleibt dadurch unverändert.

- Inhalte & Sparten: `src/lib/site.ts` (Sparten-Links zeigen bereits auf die
  künftigen Landingpages `/krankenkasse`, `/versicherungen`, `/vorsorge`,
  `/hypothek`, `/steuererklaerung`, `/kmu`)
- FAQ (sichtbar + JSON-LD): `src/lib/faq.ts`
- Komponenten: `src/components/website/` (Logo aus Original-EPS, Illustrationen,
  Finanz-Check, Säule-3a-Rechner, Fristen-Radar, Kontaktformular)
- Kontaktformular → ecore CRM (`src/app/(website)/actions.ts`). Optional
  `ECORE_WEBSITE_SOURCE` setzen, falls im CRM eine Quelle «Webseite» existiert.

**Go-live:** `HOME_PATH` in `src/lib/site.ts` auf `"/"` setzen, die Seite nach
`/` verschieben, `robots: noindex` in der Page-Metadata entfernen und
`sitemap.ts` / `robots.ts` ergänzen.

---

# Prämien-API (Grundversicherung, offizielle BAG-Daten)

`GET /api/praemien` vergleicht die Monatsprämien der Grundversicherung aller
Krankenkassen und Modelle für einen Wohnort, auf Basis der offiziellen Daten des
Bundesamts für Gesundheit (Priminfo). Die Quelle muss bei jeder Anzeige
genannt werden (Feld `quelle` in der Antwort).

| Parameter | Pflicht | Beschreibung |
|---|---|---|
| `plz` | ja | 4-stellige PLZ, z. B. `8600` |
| `geburtsjahr` | ja | bestimmt Kinder / junge Erwachsene / Erwachsene |
| `franchise` | nein | Standard 300 (Kinder 0) |
| `unfall` | nein | `ja` (Standard) oder `nein` |
| `modell` | nein | `alle` (Standard) oder kommagetrennt: `standard`, `hausarzt`, `hmo`, `telmed`, `flex` |
| `bfs` | nein | BFS-Gemeindenummer, falls die PLZ in mehreren Prämienregionen liegt |

Beispiel: `/api/praemien?plz=8600&geburtsjahr=1990&franchise=2500&unfall=nein`

Liegt eine PLZ in mehreren Prämienregionen (z. B. 8953), antwortet die API mit
`status: "gemeinde_waehlen"` und einer Liste von Gemeinden. Die Anfrage wird dann
mit `bfs=<Nummer>` wiederholt.

## Daten jährlich aktualisieren (Ende September / Oktober)

1. Von https://www.priminfo.admin.ch/de/downloads/aktuell herunterladen:
   `gesamtbericht_ch-<JAHR>.pdf` und `praemienregionen-<JAHR>.xlsx`
2. Importieren und prüfen (benötigt `pdftotext` aus poppler-utils und `openpyxl`):
   ```bash
   python3 scripts/praemien/import_bag.py --jahr 2028 \
     --pdf gesamtbericht_ch-2028.pdf --regionen praemienregionen-2028.xlsx \
     --stand "Release <Datum>"
   python3 scripts/praemien/validate.py 2028
   ```
   In `validate.py` die Stichproben-Werte auf das neue Jahr anpassen.
3. `PRAEMIEN_JAHR` in `src/lib/praemien.ts` anpassen, committen, deployen.

Die gedruckte Übersicht rundet auf 10 Rappen. Die rappengenaue CSV gibt es auf
opendata.swiss («Krankenversicherungsprämien»); ein Import daraus kann das
gleiche JSON-Format erzeugen.

## Krankenkassen-Seite mit Prämienrechner (`/krankenkasse`)

- Rechner: PLZ, Geburtsjahr, Franchise, Unfall, optional heutige Kasse/Modell
- Anzeige-Modus in `src/lib/site.ts` → `PRAEMIENRECHNER_MODUS`:
  `teaser` (Sparpotenzial + Top 10 mit verdeckten Namen, voller Vergleich nach
  Kontaktangaben), `verborgen` (keine Zahlen, wir melden uns) oder `offen`
- Lead geht ans ecore CRM (`src/app/(website)/praemien-actions.ts`), inkl.
  serverseitig neu berechnetem Vergleich, Ersparnis und Flag
  **WECHSELSERVICE: JA** (Quelle «Webseite – Wechselservice»), damit das Team
  diese Kunden jedes Jahr nach Publikation der Prämien kontaktieren kann.
