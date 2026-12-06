import type { Metadata } from "next";
import { Abschnitt, Adresse, Liste, RechtsSeite, Unter } from "@/components/website/Rechtstext";
import { COMPANY } from "@/lib/constants";
import { MAIL_HREF, PHONE_HREF, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Datenschutzerklärung",
  description: `Wie die ${COMPANY.name} Personendaten auf ihrer Webseite und in der Beratung bearbeitet.`,
  alternates: { canonical: `${SITE_URL}/datenschutz` },
  // Rechtliches bleibt über die Fusszeile erreichbar, soll aber nicht als
  // Unterseite in den Google-Ergebnissen erscheinen (Sitelinks für die Sparten)
  robots: { index: false, follow: true },
};

/**
 * Text gemäss bisheriger finsion.ch (Stand Dezember 2025), angepasst an die
 * neue Webseite: Hosting bei Vercel, Rechner mit Übermittlung ins CRM
 * (ecore), Google Tag Manager im Consent Mode (Schweiz: Cookies mit
 * Widerspruchsrecht, EU/EWR/UK: nur mit Einwilligung), Google Ads mit
 * Conversion-Messung und Remarketing.
 */
export default function DatenschutzPage() {
  return (
    <RechtsSeite titel="Datenschutzerklärung" stand="Dezember 2026">
      <Abschnitt titel="1. Verantwortlicher">
        <p>Verantwortlich für die Bearbeitung von Personendaten auf dieser Webseite ist:</p>
        <Adresse
          zeilen={[
            COMPANY.name,
            COMPANY.street,
            `${COMPANY.zip} ${COMPANY.city}`,
            COMPANY.country,
            <>
              E-Mail: <a href={MAIL_HREF}>{COMPANY.email}</a>
            </>,
            <>
              Telefon: <a href={PHONE_HREF}>{COMPANY.phone}</a>
            </>,
          ]}
        />
      </Abschnitt>

      <Abschnitt titel="2. Geltungsbereich und Grundsätze">
        <p>
          Diese Datenschutzerklärung informiert Sie über Art, Umfang und Zweck der Bearbeitung von
          Personendaten auf unserer Webseite www.finsion.ch sowie im Rahmen unserer Dienstleistungen
          in den Bereichen Finanzplanung, Vorsorge, Versicherungs-, Hypotheken- und Steuerberatung.
        </p>
        <p>
          Wir bearbeiten Personendaten in Übereinstimmung mit dem schweizerischen Datenschutzgesetz
          (revDSG) und, soweit die Datenschutz-Grundverordnung (DSGVO) der Europäischen Union
          anwendbar ist, auch nach deren Vorgaben. Wir bearbeiten Ihre Personendaten rechtmässig, nach
          Treu und Glauben, verhältnismässig und zweckgebunden.
        </p>
      </Abschnitt>

      <Abschnitt titel="3. Erhobene Personendaten">
        <p>
          Im Rahmen der Nutzung unserer Webseite und unserer Dienstleistungen können folgende
          Kategorien von Personendaten erhoben werden:
        </p>
        <Unter titel="Bei der Nutzung der Webseite:">
          <Liste
            punkte={[
              <>
                <strong>Technische Daten:</strong> IP-Adresse, Browser-Typ und -Version, Betriebssystem,
                Referrer-URL, Datum und Uhrzeit des Zugriffs, übertragene Datenmenge
              </>,
              <>
                <strong>Cookie-Daten:</strong> Cookies von Google für Statistik, Erfolgsmessung der
                Werbung und Remarketing, sofern Sie nicht ablehnen. Für Besucher aus der EU, dem EWR und
                dem Vereinigten Königreich nur mit Einwilligung (siehe Ziffer 7)
              </>,
              <>
                <strong>Bei einer Anfrage an Google:</strong> E-Mail-Adresse und Telefonnummer als
                nicht umkehrbarer Prüfwert (Hashwert) zur Erfolgsmessung unserer Werbung (siehe Ziffer 7)
              </>,
            ]}
          />
        </Unter>
        <Unter titel="Bei Anfragen über unsere Rechner und Formulare:">
          <Liste
            punkte={[
              "Anrede, Name und Vorname",
              "E-Mail-Adresse und Telefonnummer",
              "Postleitzahl und Wohnort, bei einzelnen Formularen auch Adresse und Firmenname",
              "Geburtsdatum oder Jahrgang",
              "Angaben, die Sie im jeweiligen Rechner machen, zum Beispiel zu Haushalt und Wohnsituation, Einkommen (in Bandbreiten), Eigenmitteln und Hypothek, Krankenkasse, Versicherungen, Vorsorge oder zu Ihrem Unternehmen",
              "Gewünschter Ort und Zeitpunkt der Beratung oder eines Anrufs",
              "Herkunft der Anfrage, zum Beispiel der Empfehlungscode eines Partners oder Kampagnenangaben in der Webadresse",
              "Zeit vom Aufruf der Seite bis zum Absenden, zum Schutz vor automatisierten Anfragen",
              "Ihre Einwilligung zur Kontaktaufnahme",
              "Optional: Nachrichteninhalt",
            ]}
          />
          <p>
            Für einzelne Berechnungen, zum Beispiel den Prämienvergleich oder den Ort zur
            Postleitzahl, werden Eingaben wie Postleitzahl, Jahrgang oder Franchise an unseren Server
            übermittelt und nur für die Berechnung verwendet. Vor dem Absenden prüft unser Server im
            Domain Name System (DNS), ob die Domain Ihrer E-Mail-Adresse E-Mails empfangen kann,
            also zum Beispiel «bluewin.ch». Gespeichert werden Ihre Angaben erst,
            wenn Sie eine Anfrage absenden. PDF-Auswertungen erstellt Ihr Browser direkt auf Ihrem
            Gerät.
          </p>
        </Unter>
        <Unter titel="Im Rahmen der Mandatsbeziehung:">
          <Liste
            punkte={[
              <>
                <strong>Kontaktdaten:</strong> Name, Vorname, Wohnadresse, E-Mail-Adresse, Telefonnummer
              </>,
              <>
                <strong>Identifikationsdaten:</strong> Geburtsdatum, Nationalität
              </>,
              <>
                <strong>Finanzielle Daten:</strong> Angaben zu Vermögen, Einkommen, Verbindlichkeiten,
                Versicherungen
              </>,
              <>
                <strong>Steuerrelevante Daten:</strong> Steuernummer, Steuererklärungsunterlagen,
                steuerlich relevante Belege
              </>,
              <>
                <strong>Vertragsdaten:</strong> Versicherungspolicen, Verträge, Korrespondenz
              </>,
            ]}
          />
        </Unter>
      </Abschnitt>

      <Abschnitt titel="4. Zwecke der Datenbearbeitung und Rechtsgrundlagen">
        <p>
          Wir bearbeiten Ihre Personendaten zu folgenden Zwecken und gestützt auf folgende
          Rechtsgrundlagen:
        </p>
        <Zweck
          titel="Bereitstellung und Betrieb der Webseite"
          zweck="Technische Bereitstellung und Funktionsfähigkeit der Webseite, Gewährleistung der Systemsicherheit, Schutz vor Missbrauch und automatisierten Anfragen"
          grundlage="Berechtigte Interessen (Art. 6 Abs. 1 lit. f DSGVO) bzw. rechtmässige Bearbeitung nach revDSG"
        />
        <Zweck
          titel="Berechnungen und Auswertungen"
          zweck="Erstellung der von Ihnen gewünschten Berechnungen, Vergleiche und Auswertungen auf der Webseite"
          grundlage="Vorvertragliche Massnahmen bzw. berechtigte Interessen (Art. 6 Abs. 1 lit. b und f DSGVO)"
        />
        <Zweck
          titel="Kontaktaufnahme und Kommunikation"
          zweck="Beantwortung von Anfragen, Kommunikation mit Interessenten und Mandanten"
          grundlage="Einwilligung bzw. vorvertragliche Massnahmen (Art. 6 Abs. 1 lit. a und b DSGVO)"
        />
        <Zweck
          titel="Terminanfragen"
          zweck="Vereinbarung und Koordination von Beratungsterminen"
          grundlage="Vorvertragliche Massnahmen bzw. Vertragserfüllung (Art. 6 Abs. 1 lit. b DSGVO)"
        />
        <Zweck
          titel="Erbringung von Beratungsdienstleistungen"
          zweck="Finanzplanung, Versicherungsberatung, Hypothekarberatung, Steuerberatung, Mandatsverwaltung"
          grundlage="Vertragserfüllung (Art. 6 Abs. 1 lit. b DSGVO), gesetzliche Verpflichtungen (Art. 6 Abs. 1 lit. c DSGVO)"
        />
        <Zweck
          titel="Webanalyse, Conversion-Messung und Remarketing"
          zweck="Analyse der Nutzung der Webseite, Messung der Wirkung unserer Werbung, Optimierung der Webseite, Anzeigen für frühere Besucher unserer Webseite (Remarketing)"
          grundlage="Berechtigte Interessen (Art. 6 Abs. 1 lit. f DSGVO) bzw. Information mit Widerspruchsrecht nach Art. 45c Fernmeldegesetz; für Besucher aus der EU, dem EWR und dem Vereinigten Königreich Einwilligung (Art. 6 Abs. 1 lit. a DSGVO)"
        />
        <Zweck
          titel="Einhaltung gesetzlicher Pflichten"
          zweck="Erfüllung von Aufbewahrungs- und Dokumentationspflichten, Geldwäschereiprävention"
          grundlage="Gesetzliche Verpflichtungen (Art. 6 Abs. 1 lit. c DSGVO)"
        />
      </Abschnitt>

      <Abschnitt titel="5. Hosting">
        <p>Unsere Webseite wird gehostet bei:</p>
        <Adresse zeilen={["Vercel Inc.", "440 N Barranca Avenue #4133", "Covina, CA 91723", "USA"]} />
        <p>
          Vercel bearbeitet in unserem Auftrag die technischen Daten, die beim Besuch unserer Webseite
          anfallen, sowie die Angaben aus unseren Rechnern und Formularen, um diese an uns
          weiterzuleiten. Die Bearbeitung kann auf Servern in den USA und in Europa erfolgen. Vercel
          ist nach dem Swiss-U.S. Data Privacy Framework zertifiziert. Grundlage der Bearbeitung ist
          die Datenschutzvereinbarung von Vercel (Data Processing Addendum) mit den
          Standardvertragsklauseln der Europäischen Kommission.
        </p>
      </Abschnitt>

      <Abschnitt titel="6. E-Mail-Kommunikation">
        <p>
          Für unsere E-Mail-Kommunikation nutzen wir Microsoft 365. Microsoft Corporation mit Sitz in
          den USA ist Auftragsbearbeiter. Die Datenbearbeitung erfolgt auf Grundlage von
          Standardvertragsklauseln der Europäischen Kommission. E-Mails können auf Servern in der
          Schweiz, der Europäischen Union und den USA gespeichert werden. Microsoft hat sich zum EU-US
          Data Privacy Framework zertifiziert.
        </p>
      </Abschnitt>

      <Abschnitt id="cookies" titel="7. Cookies, Google Tag Manager, Conversion-Messung und Remarketing">
        <Unter titel="Google Tag Manager und Consent Mode">
          <p>
            Wir setzen den Google Tag Manager der Google Ireland Limited, Gordon House, Barrow Street,
            Dublin 4, Irland, ein. Darüber binden wir Dienste von Google ein, insbesondere die
            Conversion-Messung und das Remarketing von Google Ads sowie Google Analytics. Dabei nutzen wir den sogenannten
            Consent Mode von Google: Die Dienste richten sich nach Ihrer Wahl in den
            Cookie-Einstellungen.
          </p>
        </Unter>
        <Unter titel="Besuch aus der Schweiz und anderen Ländern">
          <p>
            Beim Besuch unserer Webseite setzen Google Ads und Google Analytics Cookies. Damit werten
            wir die Nutzung der Webseite aus und messen, ob Besucher nach dem Klick auf eine Anzeige
            einen unserer Rechner starten oder eine Anfrage senden (Conversion). Google Ads nutzt die
            Cookies zudem für Remarketing (siehe unten). Darüber informieren wir Sie in dieser
            Datenschutzerklärung. Sie können dieser Bearbeitung jederzeit widersprechen, indem Sie über
            den Link «Cookie-Einstellungen» am Ende jeder Seite «Ablehnen» wählen.
          </p>
        </Unter>
        <Unter titel="Besuch aus der EU, dem EWR oder dem Vereinigten Königreich">
          <p>
            Besucher aus diesen Ländern fragen wir beim ersten Besuch in einem Banner. Die Dienste
            von Google setzen erst Cookies, wenn Sie dort «OK» wählen und damit einwilligen. Das Land ermittelt unser Hoster anhand Ihrer
            IP-Adresse. Wir speichern es für 24 Stunden in einem technisch notwendigen Cookie, damit
            die richtige Einstellung gilt.
          </p>
        </Unter>
        <Unter titel="Nach dem Ablehnen oder ohne Einwilligung">
          <p>
            Haben Sie abgelehnt oder fehlt eine nötige Einwilligung, setzen und lesen die Dienste von
            Google keine Cookies. Google erhält dann nur Signale ohne Cookies, zum Beispiel Zeitpunkt,
            Browsertyp, aufgerufene Seite, Herkunft des Besuchs, ob Sie über eine Anzeige gekommen
            sind, ob ein Rechner gestartet oder eine Anfrage abgeschickt wurde und ob Sie eingewilligt haben. Diese Signale
            enthalten keine Kennung, mit der Sie wiedererkannt werden. Google nutzt sie, um die Wirkung
            von Werbung zusammengefasst zu schätzen. Technisch bedingt wird dabei auch Ihre
            IP-Adresse übertragen. Wenn Sie ablehnen, löschen wir zudem die Cookies von Google auf
            unserer Domain. Remarketing findet in diesem Fall nicht statt.
          </p>
        </Unter>
        <Unter titel="Was wir bei einer Anfrage melden (erweiterte Conversions)">
          <p>
            Wenn Sie eine Anfrage abschicken, melden wir Google, dass und über welches Formular dies
            geschah. Zusätzlich übermitteln wir Ihre E-Mail-Adresse und Telefonnummer, allerdings
            nicht im Klartext: Ihr Browser wandelt sie vorher in einen nicht umkehrbaren Prüfwert
            um (SHA-256-Hashwert). Google gleicht diese Werte mit eigenen Daten ab, um die Anfrage einem
            früheren Klick auf eine unserer Anzeigen zuzuordnen, auch wenn dazwischen keine Cookies
            gespeichert wurden oder Sie das Gerät gewechselt haben. So messen wir den Erfolg unserer
            Werbung genauer.
          </p>
          <p>
            Haben Sie über «Cookie-Einstellungen» abgelehnt oder fehlt eine nötige Einwilligung,
            übermitteln wir diese Werte nicht.
          </p>
        </Unter>
        <Unter titel="Remarketing">
          <p>
            Mit Remarketing können wir Personen, die unsere Webseite besucht haben, später erneut
            Anzeigen zeigen. Dazu erkennt Google Ads Ihren Browser über Cookies wieder und hält fest,
            welche Seiten Sie bei uns aufgerufen haben und ob Sie zum Beispiel einen Rechner gestartet
            haben. Daraus bildet Google für uns Listen von Besuchern. Mit diesen Listen zeigen wir
            Ihnen bei Google und auf anderen Webseiten im Werbenetzwerk von Google Anzeigen, die zu
            Ihrem Interesse passen. Google nutzt die Listen zudem, um die Gebote für unsere Anzeigen
            anzupassen.
          </p>
          <p>
            Wir sehen nur, wie viele Personen in einer Liste sind, nicht wer. Sind Sie bei Google
            angemeldet und haben Sie personalisierte Werbung zugelassen, kann Google den Besuch Ihrem
            Google-Konto zuordnen und Ihnen die Anzeigen auch auf anderen Geräten zeigen. Ein Besuch
            bleibt höchstens 540 Tage in einer Liste. Google bearbeitet diese Daten teilweise in
            eigener Verantwortung, mehr dazu in der{" "}
            <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">
              Datenschutzerklärung von Google
            </a>
            .
          </p>
          <p>
            Sie können dem Remarketing jederzeit widersprechen, indem Sie über «Cookie-Einstellungen»
            am Ende jeder Seite «Ablehnen» wählen. Besucher aus der EU, dem EWR und dem Vereinigten
            Königreich nehmen nur nach ihrer Einwilligung mit «OK» am Remarketing teil. Zudem können
            Sie personalisierte Werbung in Ihren Werbeeinstellungen bei Google ausschalten:{" "}
            <a href="https://myadcenter.google.com" target="_blank" rel="noopener noreferrer">
              myadcenter.google.com
            </a>
            .
          </p>
        </Unter>
        <Unter titel="Übermittlung an Google">
          <p>
            Die Informationen werden an Server von Google übertragen und dort gespeichert. Diese
            Server können sich in der Europäischen Union, der Schweiz oder den USA befinden. Google
            ist nach dem EU-US Data Privacy Framework zertifiziert. Mit Google besteht ein
            Auftragsbearbeitungsvertrag auf Grundlage der Standardvertragsklauseln der Europäischen
            Kommission.
          </p>
        </Unter>
        <Unter titel="Wahl speichern und ändern">
          <p>
            Ihre Wahl speichern wir im lokalen Speicher Ihres Browsers. Schriften und Grafiken laden
            wir von unserem eigenen Server, dabei werden keine Daten an Google oder andere Anbieter
            übermittelt.
          </p>
          <p>
            Sie können Ihre Wahl jederzeit mit Wirkung für die Zukunft ändern, über den Link
            «Cookie-Einstellungen» am Ende jeder Seite. Zusätzlich können Sie Cookies in Ihrem Browser
            jederzeit löschen oder blockieren.
          </p>
        </Unter>
      </Abschnitt>

      <Abschnitt titel="8. Kundenverwaltung (CRM)">
        <p>
          Anfragen aus unseren Rechnern und Formularen übertragen wir direkt in unser
          Kundenverwaltungssystem ecore der ecore GmbH, Schweiz. ecore bearbeitet die Daten in unserem
          Auftrag. Die Daten werden gemäss Angaben des Anbieters in der Schweiz gespeichert (Hosting
          bei der Hostpoint AG).
        </p>
      </Abschnitt>

      <Abschnitt titel="9. Empfänger und Kategorien von Empfängern">
        <p>
          Ihre Personendaten werden ausschliesslich zu den genannten Zwecken und in folgendem Umfang
          weitergegeben:
        </p>
        <Unter titel="Auftragsbearbeiter:">
          <Liste
            punkte={[
              "Vercel Inc. (Hosting der Webseite)",
              "ecore GmbH (Kundenverwaltung, Datenhaltung in der Schweiz)",
              "Microsoft Corporation (E-Mail)",
              "Google Ireland Limited (Google Tag Manager, Webanalyse, Conversion-Messung und Remarketing, siehe Ziffer 7)",
            ]}
          />
        </Unter>
        <Unter titel="Weitere Empfänger:">
          <Liste
            punkte={[
              "Versicherungsgesellschaften, Krankenkassen, Banken und Vorsorgeeinrichtungen (im Rahmen der Vermittlung und Beratung)",
              "Steuerbehörden (bei gesetzlicher Verpflichtung oder wenn wir Ihre Steuererklärung für Sie einreichen)",
              "Externe Berater (Rechtsanwälte, Treuhänder) mit Ihrer Einwilligung oder zur Vertragserfüllung",
            ]}
          />
        </Unter>
        <p>
          Partner oder Adressübermittler, über deren Empfehlung Sie zu uns gelangt sind, erhalten
          keine Inhalte Ihrer Anfrage und keine Kontaktdaten.
        </p>
        <p>
          Abgesehen von den Diensten von Google für unsere eigene Werbung (siehe Ziffer 7) geben wir
          Ihre Personendaten nicht zu Werbezwecken an Dritte weiter.
        </p>
      </Abschnitt>

      <Abschnitt titel="10. Datenübermittlung ins Ausland">
        <p>
          Im Rahmen der Nutzung von Vercel (Hosting), Microsoft 365 und Diensten von Google können
          Personendaten in die USA übermittelt werden. Diese Datenübermittlungen erfolgen auf
          folgenden Grundlagen:
        </p>
        <Liste
          punkte={[
            "Standardvertragsklauseln der Europäischen Kommission",
            "Zertifizierung der Empfänger nach dem EU-US Data Privacy Framework bzw. dem Swiss-U.S. Data Privacy Framework",
            "Angemessenheitsbeschluss der Europäischen Kommission (soweit vorhanden)",
          ]}
        />
        <p>
          Die USA verfügen über kein dem schweizerischen oder europäischen Recht gleichwertiges
          Datenschutzniveau. Es besteht insbesondere das Risiko, dass US-Behörden auf Ihre Daten
          zugreifen können.
        </p>
      </Abschnitt>

      <Abschnitt titel="11. Speicherdauer">
        <p>
          Wir speichern Ihre Personendaten nur so lange, wie dies für die jeweiligen Zwecke
          erforderlich ist oder gesetzliche Aufbewahrungspflichten bestehen:
        </p>
        <Liste
          punkte={[
            <>
              <strong>Webseiten-Logdaten:</strong> 30 Tage
            </>,
            <>
              <strong>Anfragen über Rechner und Formulare ohne Vertragsschluss:</strong> 12 Monate nach
              letzter Kommunikation
            </>,
            <>
              <strong>Terminanfragen:</strong> 12 Monate nach dem vereinbarten Termin
            </>,
            <>
              <strong>Mandatsdaten:</strong> Während der Mandatsbeziehung und anschliessend 10 Jahre
              (gesetzliche Aufbewahrungspflicht)
            </>,
            <>
              <strong>Cookie-Daten:</strong> Entsprechend den Cookie-Laufzeiten (maximal 24 Monate)
            </>,
            <>
              <strong>Remarketing-Listen bei Google:</strong> Höchstens 540 Tage
            </>,
            <>
              <strong>Google Analytics Daten:</strong> 14 Monate
            </>,
          ]}
        />
        <p>
          Nach Ablauf der Speicherdauer werden die Daten gelöscht oder anonymisiert, sofern keine
          gesetzlichen Aufbewahrungspflichten entgegenstehen.
        </p>
      </Abschnitt>

      <Abschnitt titel="12. Datensicherheit">
        <p>
          Wir setzen geeignete technische und organisatorische Massnahmen ein, um Ihre Personendaten
          gegen zufällige oder vorsätzliche Manipulation, Verlust, Zerstörung oder gegen den Zugriff
          unberechtigter Personen zu schützen. Unsere Sicherheitsmassnahmen werden entsprechend der
          technologischen Entwicklung fortlaufend verbessert.
        </p>
        <p>Die Datenübertragung auf unserer Webseite erfolgt verschlüsselt mittels SSL/TLS-Verschlüsselung.</p>
      </Abschnitt>

      <Abschnitt titel="13. Ihre Rechte">
        <p>Sie haben bezüglich Ihrer Personendaten folgende Rechte:</p>
        <Liste
          punkte={[
            <>
              <strong>Auskunftsrecht:</strong> Sie können Auskunft darüber verlangen, ob und welche
              Personendaten wir über Sie bearbeiten.
            </>,
            <>
              <strong>Recht auf Berichtigung:</strong> Sie können die Berichtigung unrichtiger
              Personendaten verlangen.
            </>,
            <>
              <strong>Recht auf Löschung:</strong> Sie können die Löschung Ihrer Personendaten
              verlangen, soweit keine gesetzlichen Aufbewahrungspflichten oder andere
              Rechtfertigungsgründe entgegenstehen.
            </>,
            <>
              <strong>Recht auf Datenherausgabe oder -übertragung:</strong> Sie können verlangen, dass
              wir Ihnen Ihre Personendaten in einem strukturierten, gängigen und maschinenlesbaren
              Format herausgeben oder an einen anderen Verantwortlichen übermitteln.
            </>,
            <>
              <strong>Recht auf Widerspruch:</strong> Sie können der Bearbeitung Ihrer Personendaten aus
              Gründen, die sich aus Ihrer besonderen Situation ergeben, widersprechen.
            </>,
            <>
              <strong>Recht auf Widerruf der Einwilligung:</strong> Sofern die Bearbeitung auf Ihrer
              Einwilligung beruht, können Sie diese jederzeit mit Wirkung für die Zukunft widerrufen.
            </>,
          ]}
        />
        <p>Zur Ausübung Ihrer Rechte wenden Sie sich bitte an die in Ziffer 1 genannten Kontaktdaten.</p>
      </Abschnitt>

      <Abschnitt titel="14. Beschwerderecht">
        <p>
          Sie haben das Recht, sich bei einer zuständigen Datenschutz-Aufsichtsbehörde über die
          Bearbeitung Ihrer Personendaten durch uns zu beschweren.
        </p>
        <Unter titel="In der Schweiz:">
          <Adresse
            zeilen={[
              "Eidgenössischer Datenschutz- und Öffentlichkeitsbeauftragter (EDÖB)",
              "Feldeggweg 1",
              "3003 Bern",
              "Schweiz",
              <a key="edoeb" href="https://www.edoeb.admin.ch" target="_blank" rel="noopener noreferrer">
                www.edoeb.admin.ch
              </a>,
            ]}
          />
        </Unter>
        <Unter titel="In der Europäischen Union:">
          <p>
            Sie können sich an die Datenschutzbehörde Ihres Aufenthaltsortes oder Arbeitsplatzes oder
            an die irische Datenschutzbehörde wenden (zuständig für die in dieser Erklärung genannten
            US-Dienstleister mit Niederlassung in Irland).
          </p>
        </Unter>
      </Abschnitt>

      <Abschnitt titel="15. Keine automatisierte Entscheidungsfindung">
        <p>
          Wir setzen keine automatisierte Entscheidungsfindung einschliesslich Profiling im Sinne von
          Art. 22 DSGVO ein. Die Ergebnisse unserer Rechner sind unverbindliche Berechnungen und keine
          Entscheide.
        </p>
      </Abschnitt>

      <Abschnitt titel="16. Pflicht zur Bereitstellung von Daten">
        <p>
          Die Bereitstellung von Personendaten ist teilweise gesetzlich oder vertraglich vorgeschrieben
          oder für einen Vertragsabschluss erforderlich. Ohne die Bereitstellung bestimmter Daten
          können wir unsere Dienstleistungen nicht oder nicht vollständig erbringen. Wir weisen Sie im
          Einzelfall darauf hin, wenn die Angabe bestimmter Daten verpflichtend ist.
        </p>
      </Abschnitt>

      <Abschnitt titel="17. Änderungen dieser Datenschutzerklärung">
        <p>
          Wir behalten uns vor, diese Datenschutzerklärung jederzeit anzupassen, um sie an geänderte
          Rechtslagen oder Änderungen unserer Dienstleistungen sowie der Datenbearbeitung anzupassen.
          Die jeweils aktuelle Fassung finden Sie auf unserer Webseite.
        </p>
      </Abschnitt>
    </RechtsSeite>
  );
}

function Zweck({ titel, zweck, grundlage }: { titel: string; zweck: string; grundlage: string }) {
  return (
    <div className="pt-1">
      <h3 className="font-semibold text-navy-900">{titel}</h3>
      <p className="mt-1">
        <strong>Zweck:</strong> {zweck}
        <br />
        <strong>Rechtsgrundlage:</strong> {grundlage}
      </p>
    </div>
  );
}
