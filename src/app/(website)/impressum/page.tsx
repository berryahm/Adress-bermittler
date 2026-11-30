import type { Metadata } from "next";
import { Abschnitt, Adresse, RechtsSeite, Unter } from "@/components/website/Rechtstext";
import { COMPANY } from "@/lib/constants";
import { MAIL_HREF, PHONE_HREF, SITE_URL, VAG_PDF } from "@/lib/site";

export const metadata: Metadata = {
  title: "Impressum",
  description: `Impressum der ${COMPANY.name}: Adresse, Handelsregister, FINMA-Registrierung und Kontakt.`,
  alternates: { canonical: `${SITE_URL}/impressum` },
  // Rechtliches bleibt über die Fusszeile erreichbar, soll aber nicht als
  // Unterseite in den Google-Ergebnissen erscheinen (Sitelinks für die Sparten)
  robots: { index: false, follow: true },
};

export default function ImpressumPage() {
  return (
    <RechtsSeite titel="Impressum">
      <Abschnitt titel={COMPANY.name}>
        <Adresse zeilen={[COMPANY.street, `${COMPANY.zip} ${COMPANY.city}`, COMPANY.country]} />
        <Unter titel="Vertretungsberechtigte Personen">
          <p>Armin Sabanovic</p>
        </Unter>
        <Unter titel="Handelsregister">
          <p>
            UID: {COMPANY.uid}
            <br />
            Sitz: {COMPANY.legalSeat.street}, {COMPANY.legalSeat.zip} {COMPANY.legalSeat.city}
          </p>
        </Unter>
        <Unter titel="Kontakt">
          <p>
            E-Mail: <a href={MAIL_HREF}>{COMPANY.email}</a>
            <br />
            Telefon: <a href={PHONE_HREF}>{COMPANY.phone}</a>
          </p>
        </Unter>
        <Unter titel="Aufsicht">
          <p>
            Ungebundene Versicherungsvermittlerin, im Register der FINMA eingetragen
            (Registernummer {COMPANY.finmaNr}).{" "}
            <a href={VAG_PDF} target="_blank" rel="noopener" type="application/pdf">
              Informationen nach Art. 45 VAG (PDF)
            </a>
          </p>
        </Unter>
      </Abschnitt>

      <Abschnitt titel="Haftungsausschluss">
        <Unter titel="Inhalte">
          <p>
            Trotz sorgfältiger inhaltlicher Kontrolle übernehmen wir keine Gewähr für die Aktualität,
            Vollständigkeit und Richtigkeit der bereitgestellten Informationen. Jegliche
            Haftungsansprüche gegen uns, die sich auf Schäden materieller oder ideeller Art beziehen,
            verursacht durch die Nutzung oder Nichtnutzung der dargebotenen Inhalte bzw. durch Nutzung
            fehlerhafter und unvollständiger Informationen, sind grundsätzlich ausgeschlossen.
          </p>
        </Unter>
        <Unter titel="Externe Links">
          <p>
            Unsere Webseite enthält Links zu externen Websites Dritter, auf deren Inhalte wir keinen
            Einfluss haben. Deshalb übernehmen wir für diese fremden Inhalte auch keine Gewähr. Für die
            Inhalte der verlinkten Seiten ist stets der jeweilige Anbieter oder Betreiber der Seiten
            verantwortlich.
          </p>
        </Unter>
      </Abschnitt>

      <Abschnitt titel="Urheberrecht">
        <p>
          Die durch die Seitenbetreiber erstellten Inhalte und Werke auf dieser Website unterliegen dem
          schweizerischen Urheberrecht. Beiträge Dritter sind als solche gekennzeichnet. Die
          Vervielfältigung, Bearbeitung, Verbreitung und jede Art der Verwertung ausserhalb der Grenzen
          des Urheberrechts bedürfen unserer schriftlichen Zustimmung.
        </p>
      </Abschnitt>

      <Abschnitt titel="Änderungen und Irrtümer">
        <p>
          Wir behalten uns ausdrücklich vor, Teile der Seiten oder das gesamte Angebot jederzeit zu
          ändern, zu ergänzen, zu löschen oder die Veröffentlichung zeitweise oder endgültig
          einzustellen. Sollten einzelne Formulierungen oder Darstellungen dieses Haftungsausschlusses
          unwirksam sein, bleiben die übrigen Bestimmungen davon unberührt.
        </p>
      </Abschnitt>
    </RechtsSeite>
  );
}
