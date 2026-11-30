import type { Metadata } from "next";
import { Abschnitt, Adresse, Liste, RechtsSeite, Unter } from "@/components/website/Rechtstext";
import { COMPANY } from "@/lib/constants";
import { MAIL_HREF, SITE_URL, VAG_PDF } from "@/lib/site";

export const metadata: Metadata = {
  title: "Allgemeine Geschäftsbedingungen (AGB)",
  description: `Allgemeine Geschäftsbedingungen der ${COMPANY.name} für Finanz-, Versicherungs- und Steuerberatung.`,
  alternates: { canonical: `${SITE_URL}/agb` },
  // Rechtliches bleibt über die Fusszeile erreichbar, soll aber nicht als
  // Unterseite in den Google-Ergebnissen erscheinen (Sitelinks für die Sparten)
  robots: { index: false, follow: true },
};

/** Text gemäss bisheriger finsion.ch (Stand Dezember 2025). */
export default function AgbPage() {
  return (
    <RechtsSeite titel="Allgemeine Geschäftsbedingungen" stand="Dezember 2025">
      <Abschnitt titel="1. Geltungsbereich">
        <p>Diese Allgemeinen Geschäftsbedingungen (nachfolgend «AGB») regeln die Geschäftsbeziehung zwischen der Finsion GmbH, Im Schossacher 12, 8600 Dübendorf (nachfolgend «Finsion» oder «wir») und ihren Kunden (nachfolgend «Kunde» oder «Sie») im Zusammenhang mit Beratungsdienstleistungen in den Bereichen Finanzplanung, Versicherungsberatung und Steuerberatung.</p>
        <p>Diese AGB gelten für alle Verträge und Rechtsbeziehungen zwischen Finsion und dem Kunden, soweit nicht im Einzelfall schriftlich etwas anderes vereinbart wurde. Mit der Erteilung eines Auftrags akzeptiert der Kunde diese AGB.</p>
        <p>Abweichende Bedingungen des Kunden werden nicht anerkannt, es sei denn, Finsion stimmt ihrer Geltung ausdrücklich schriftlich zu.</p>
      </Abschnitt>
      <Abschnitt titel="2. Leistungsumfang">
        <Unter titel="2.1 Beratungsleistungen">
          <p>Finsion erbringt Beratungsdienstleistungen in folgenden Bereichen:</p>
          <Liste
            punkte={[
              <><strong>Finanzberatung:</strong> Analyse der finanziellen Situation, Erstellung von Finanzplänen, Budgetberatung, Altersvorsorgeplanung</>,
              <><strong>Versicherungsberatung und -vermittlung:</strong> Bedarfsanalyse, Optimierung bestehender Versicherungen, Vermittlung von Versicherungsprodukten</>,
              <><strong>Steuerberatung:</strong> Steuerliche Beratung, Unterstützung bei der Steuererklärung, Ausfüllen von Steuererklärungen, Steueroptimierung</>,
            ]}
          />
        </Unter>
        <Unter titel="2.2 Art der Leistungserbringung">
          <p>Finsion erbringt ihre Leistungen nach bestem Wissen und Gewissen sowie nach den anerkannten Grundsätzen und Standards der jeweiligen Beratungstätigkeit. Die Beratung erfolgt auf Grundlage der vom Kunden zur Verfügung gestellten Informationen und Unterlagen sowie der zum Zeitpunkt der Beratung geltenden Rechts- und Marktlage.</p>
        </Unter>
        <Unter titel="2.3 Keine Erfolgsgarantie">
          <p>Die Beratungsleistungen von Finsion stellen keine Garantie für einen bestimmten wirtschaftlichen oder steuerlichen Erfolg dar. Insbesondere wird keine Gewähr für die Entwicklung von Vermögenswerten, die Genehmigung steuerlicher Gestaltungen oder die Regulierung von Versicherungsfällen übernommen.</p>
        </Unter>
        <Unter titel="2.4 Keine Rechtsberatung">
          <p>Die Leistungen von Finsion umfassen keine Rechtsberatung im eigentlichen Sinne und ersetzen nicht die Beratung durch einen Rechtsanwalt. Soweit rechtliche Fragestellungen auftreten, die einer spezialisierten rechtlichen Beratung bedürfen, wird Finsion den Kunden darauf hinweisen.</p>
        </Unter>
        <Unter titel="2.5 Abgrenzung zu anderen Dienstleistungen">
          <p>Sofern nicht ausdrücklich schriftlich vereinbart, umfassen die Leistungen von Finsion keine:</p>
          <Liste
            punkte={[
              <>Vermögensverwaltung oder Treuhandmandate</>,
              <>Vertretung gegenüber Behörden oder Gerichten</>,
              <>Wirtschaftsprüfung oder Revision</>,
              <>Buchführung oder Lohnbuchhaltung</>,
            ]}
          />
        </Unter>
      </Abschnitt>
      <Abschnitt titel="3. Pflichten des Kunden">
        <Unter titel="3.1 Informationspflichten">
          <p>Der Kunde verpflichtet sich, Finsion alle für die Beratung erforderlichen Informationen, Unterlagen und Daten vollständig, korrekt und rechtzeitig zur Verfügung zu stellen. Dies umfasst insbesondere:</p>
          <Liste
            punkte={[
              <>Angaben zur persönlichen und finanziellen Situation</>,
              <>Bestehende Verträge, Versicherungen und Vermögenswerte</>,
              <>Steuerrelevante Unterlagen und Belege</>,
              <>Änderungen der Verhältnisse während der Beratungstätigkeit</>,
            ]}
          />
        </Unter>
        <Unter titel="3.2 Eigenverantwortung">
          <p>Der Kunde trägt die Verantwortung für die Richtigkeit und Vollständigkeit der von ihm übermittelten Informationen. Finsion ist nicht verpflichtet, die vom Kunden gelieferten Angaben auf ihre Richtigkeit oder Vollständigkeit zu überprüfen, es sei denn, dies ist ausdrücklich vereinbart oder aufgrund offensichtlicher Unstimmigkeiten geboten.</p>
        </Unter>
        <Unter titel="3.3 Mitwirkung">
          <p>Der Kunde ist verpflichtet, an der Erbringung der Beratungsleistungen angemessen mitzuwirken. Dazu gehört insbesondere die rechtzeitige Teilnahme an vereinbarten Terminen sowie die Entgegennahme und Prüfung der von Finsion erstellten Unterlagen und Empfehlungen.</p>
        </Unter>
        <Unter titel="3.4 Entscheidungshoheit">
          <p>Die Umsetzung von Empfehlungen und der Abschluss von Verträgen (z.B. Versicherungen) erfolgen ausschliesslich auf Entscheidung und Verantwortung des Kunden. Finsion trifft keine Entscheidungen im Namen des Kunden, sofern nicht eine ausdrückliche schriftliche Vollmacht erteilt wurde.</p>
        </Unter>
      </Abschnitt>
      <Abschnitt titel="4. Honorar und Zahlungsbedingungen">
        <Unter titel="4.1 Vergütungsmodelle">
          <p>Die Vergütung für die Leistungen von Finsion erfolgt nach einer der folgenden Methoden oder in Kombination, wie im jeweiligen Auftrag vereinbart:</p>
          <Liste
            punkte={[
              <><strong>Pauschalhonorar:</strong> Festpreis für definierte Leistungen</>,
              <><strong>Stundenhonorar:</strong> Abrechnung nach tatsächlich aufgewendeter Zeit zum vereinbarten Stundensatz</>,
              <><strong>Provisionen und Courtagen:</strong> Vergütung durch Dritte (z.B. Versicherungsgesellschaften) für vermittelte Verträge</>,
            ]}
          />
        </Unter>
        <Unter titel="4.2 Versicherungsvermittlung: Provisionen und Courtagen">
          <p>Für die Vermittlung von Versicherungsprodukten erhält Finsion branchenübliche Provisionen und Courtagen von den jeweiligen Versicherungsgesellschaften. Diese Vergütung erfolgt unabhängig von einer direkten Zahlung durch den Kunden.</p>
          <p>Gemäss Art. 45 des revidierten Versicherungsaufsichtsgesetzes (VAG) informiert Finsion den Kunden vor Vertragsabschluss transparent über Art, Höhe und Berechnung der erhaltenen Provisionen. Der Kunde erhält auf Anfrage detaillierte Informationen über die konkrete Höhe der Provisionen für die von ihm abgeschlossenen Versicherungsverträge. <a href={VAG_PDF} target="_blank" rel="noopener" type="application/pdf">Informationen nach Art. 45 VAG (PDF)</a></p>
          <p>Die Annahme von Provisionen begründet keinen Interessenkonflikt, der die Qualität der Beratung beeinträchtigt. Finsion verpflichtet sich, die Interessen des Kunden im Rahmen der Versicherungsvermittlung bestmöglich zu wahren.</p>
        </Unter>
        <Unter titel="4.3 Steuerberatung und Steuererklärungen">
          <p>Für das Ausfüllen von Steuererklärungen und steuerliche Beratungsleistungen verrechnet Finsion Honorare je nach Aufwand und dem vom Kunden gewählten Servicepaket. Die konkrete Vergütung wird vor Auftragserteilung schriftlich vereinbart und richtet sich nach:</p>
          <Liste
            punkte={[
              <>Komplexität der steuerlichen Situation</>,
              <>Anzahl und Umfang der zu bearbeitenden Unterlagen</>,
              <>Gewähltem Servicepaket (Basis, Standard, Premium)</>,
              <>Zeitaufwand für die Bearbeitung</>,
            ]}
          />
        </Unter>
        <Unter titel="4.4 Finanzberatung">
          <p>Für Finanzberatungsleistungen (Finanzplanung, Budgetberatung, Altersvorsorgeplanung) wird die Vergütung individuell vereinbart. Sie kann in Form von Pauschal- oder Stundenhonoraren erfolgen.</p>
        </Unter>
        <Unter titel="4.5 Transparenz und Information">
          <p>Die konkrete Vergütungsvereinbarung für alle Dienstleistungen wird vor Auftragserteilung transparent kommuniziert. Der Kunde erhält eine schriftliche Bestätigung über die vereinbarten Honorare, Pauschalbeträge oder die Grundlagen der Provisionsberechnung.</p>
        </Unter>
        <Unter titel="4.6 Rechnungsstellung und Fälligkeit">
          <p>Rechnungen werden nach Abschluss der Leistung oder bei laufenden Mandaten in regelmässigen Intervallen (monatlich, quartalsweise oder jährlich) gestellt. Sofern nicht anders vereinbart, sind Rechnungen innerhalb von 30 Tagen nach Rechnungsdatum ohne Abzug zur Zahlung fällig.</p>
        </Unter>
        <Unter titel="4.7 Auslagen">
          <p>Auslagen (z.B. Reisekosten, Spesen, Gebühren Dritter) werden separat in Rechnung gestellt, sofern sie nicht bereits im vereinbarten Honorar enthalten sind.</p>
        </Unter>
        <Unter titel="4.8 Verzug">
          <p>Bei Zahlungsverzug ist Finsion berechtigt, Verzugszinsen in Höhe von 5% p.a. zu berechnen. Zudem kann Finsion die weitere Leistungserbringung bis zur vollständigen Begleichung offener Forderungen einstellen. Mahnkosten in Höhe von CHF 50.00 pro Mahnung werden zusätzlich in Rechnung gestellt.</p>
        </Unter>
      </Abschnitt>
      <Abschnitt titel="5. Haftung">
        <Unter titel="5.1 Haftungsgrundsatz">
          <p>Finsion haftet für Schäden, die dem Kunden durch vorsätzliches oder grobfahrlässiges Verhalten von Finsion oder ihrer Hilfspersonen entstehen. Die Haftung für leichte Fahrlässigkeit wird, soweit gesetzlich zulässig, ausgeschlossen.</p>
        </Unter>
        <Unter titel="5.2 Haftungsbeschränkung">
          <p>Die Haftung von Finsion ist, soweit gesetzlich zulässig, auf den Betrag der für die jeweilige Dienstleistung vereinbarten Vergütung, maximal jedoch auf CHF 100&apos;000.00 pro Schadensfall, beschränkt. Diese Haftungsbeschränkung gilt nicht bei vorsätzlicher oder grobfahrlässiger Schadenszuführung sowie bei Personenschäden.</p>
        </Unter>
        <Unter titel="5.3 Ausschluss für indirekte Schäden">
          <p>Finsion haftet nicht für indirekte Schäden, entgangenen Gewinn, Folgeschäden oder Schäden aufgrund höherer Gewalt, soweit gesetzlich zulässig.</p>
        </Unter>
        <Unter titel="5.4 Haftungsausschluss bei fehlerhaften Kundenangaben">
          <p>Finsion haftet nicht für Schäden, die durch unvollständige, unrichtige oder verspätete Angaben des Kunden entstehen. Der Kunde hat Finsion von sämtlichen Ansprüchen Dritter freizustellen, die aufgrund fehlerhafter Kundenangaben geltend gemacht werden.</p>
        </Unter>
        <Unter titel="5.5 Drittleistungen">
          <p>Für Leistungen Dritter (z.B. Versicherungsgesellschaften, Banken, Steuerbehörden) übernimmt Finsion keine Haftung. Die Haftung liegt ausschliesslich bei den jeweiligen Dritten.</p>
        </Unter>
        <Unter titel="5.6 Verjährung">
          <p>Schadenersatzansprüche gegen Finsion verjähren nach einem Jahr ab Kenntnis des Schadens und der anspruchsbegründenden Tatsachen, spätestens jedoch nach fünf Jahren ab dem schädigenden Ereignis. Ausgenommen sind Ansprüche aus vorsätzlichem Verhalten.</p>
        </Unter>
      </Abschnitt>
      <Abschnitt titel="6. Vertraulichkeit und Datenschutz">
        <Unter titel="6.1 Berufsgeheimnis">
          <p>Finsion und ihre Mitarbeitenden sind zur Wahrung des Berufsgeheimnisses verpflichtet. Alle im Rahmen der Beratungstätigkeit bekannt gewordenen Informationen werden vertraulich behandelt und nicht an Dritte weitergegeben, es sei denn:</p>
          <Liste
            punkte={[
              <>Der Kunde hat ausdrücklich eingewilligt</>,
              <>Eine gesetzliche Verpflichtung zur Offenlegung besteht</>,
              <>Die Weitergabe ist zur Vertragserfüllung erforderlich (z.B. an Versicherungsgesellschaften)</>,
            ]}
          />
        </Unter>
        <Unter titel="6.2 Datenschutz">
          <p>Für die Bearbeitung von Personendaten gelten die Bestimmungen der <a href="/datenschutz">separaten Datenschutzerklärung</a> von Finsion, die auf der Webseite www.finsion.ch abrufbar ist. Mit der Auftragserteilung bestätigt der Kunde, die Datenschutzerklärung zur Kenntnis genommen zu haben.</p>
        </Unter>
        <Unter titel="6.3 Datenbearbeitung">
          <p>Finsion verarbeitet Personendaten des Kunden ausschliesslich zur Erfüllung des Auftrags und in Übereinstimmung mit den geltenden Datenschutzbestimmungen (insbesondere revDSG und DSGVO, soweit anwendbar).</p>
        </Unter>
      </Abschnitt>
      <Abschnitt titel="7. Vertragsdauer und Beendigung">
        <Unter titel="7.1 Projektbezogene Mandate">
          <p>Bei projektbezogenen Mandaten endet das Vertragsverhältnis mit vollständiger Erbringung der vereinbarten Leistungen.</p>
        </Unter>
        <Unter titel="7.2 Dauermandate">
          <p>Dauermandate werden auf unbestimmte Zeit abgeschlossen, sofern nicht ausdrücklich eine feste Laufzeit vereinbart wurde. Beide Parteien können das Vertragsverhältnis mit einer Frist von drei Monaten auf das Ende eines Kalendermonats ordentlich kündigen.</p>
        </Unter>
        <Unter titel="7.3 Ausserordentliche Kündigung">
          <p>Das Recht zur ausserordentlichen Kündigung aus wichtigem Grund bleibt vorbehalten. Ein wichtiger Grund liegt insbesondere vor bei:</p>
          <Liste
            punkte={[
              <>Schwerwiegender Verletzung vertraglicher Pflichten durch eine Partei</>,
              <>Zahlungsverzug des Kunden von mehr als 60 Tagen</>,
              <>Fehlenden oder unzureichenden Mitwirkung des Kunden trotz Mahnung</>,
              <>Verlust des Vertrauensverhältnisses</>,
            ]}
          />
        </Unter>
        <Unter titel="7.4 Form der Kündigung">
          <p>Kündigungen bedürfen zu ihrer Gültigkeit der Schriftform (Brief oder E-Mail).</p>
        </Unter>
        <Unter titel="7.5 Folgen der Beendigung">
          <p>Bei Beendigung des Vertragsverhältnisses sind bis zum Kündigungszeitpunkt erbrachte Leistungen zu vergüten. Bereits geleistete Zahlungen für noch nicht erbrachte Leistungen werden anteilsmässig zurückerstattet.</p>
          <p>Finsion stellt dem Kunden nach Vertragsende alle Unterlagen zur Verfügung, die für die Fortführung der Angelegenheiten erforderlich sind. Finsion ist berechtigt, Kopien für ihre eigenen Unterlagen zurückzubehalten.</p>
        </Unter>
      </Abschnitt>
      <Abschnitt titel="8. Geistiges Eigentum und Nutzungsrechte">
        <Unter titel="8.1 Urheberrecht">
          <p>Alle von Finsion erstellten Unterlagen, Konzepte, Berechnungen, Analysen und sonstigen Arbeitsergebnisse (nachfolgend «Unterlagen») sind urheberrechtlich geschützt und bleiben Eigentum von Finsion.</p>
        </Unter>
        <Unter titel="8.2 Nutzungsrecht des Kunden">
          <p>Der Kunde erhält ein nicht-exklusives, nicht übertragbares Nutzungsrecht an den für ihn erstellten Unterlagen ausschliesslich für den vereinbarten Zweck. Eine Weitergabe an Dritte oder eine anderweitige Nutzung ist nur mit vorheriger schriftlicher Zustimmung von Finsion gestattet.</p>
        </Unter>
        <Unter titel="8.3 Vervielfältigung und Veröffentlichung">
          <p>Die Vervielfältigung, Bearbeitung oder öffentliche Wiedergabe der Unterlagen bedarf der vorherigen schriftlichen Zustimmung von Finsion.</p>
        </Unter>
      </Abschnitt>
      <Abschnitt titel="9. Interessenkonflikte">
        <p>Finsion ist bemüht, Interessenkonflikte zu vermeiden. Sollten Interessenkonflikte auftreten oder erkennbar werden, wird Finsion den Kunden umgehend informieren und gemeinsam mit dem Kunden eine Lösung erarbeiten.</p>
        <p>Bei der Vermittlung von Versicherungsprodukten erhält Finsion Provisionen von Versicherungsgesellschaften, wie in Ziffer 4.2 detailliert dargelegt. Diese Provisionen begründen keinen Interessenkonflikt, der die Qualität der Beratung beeinträchtigt. Finsion ist den Interessen des Kunden verpflichtet und wählt Versicherungsprodukte nach objektiven Kriterien aus.</p>
      </Abschnitt>
      <Abschnitt titel="10. Abtretung und Aufrechnung">
        <Unter titel="10.1 Abtretung">
          <p>Der Kunde ist nicht berechtigt, Rechte und Pflichten aus dem Vertragsverhältnis ohne vorherige schriftliche Zustimmung von Finsion auf Dritte zu übertragen.</p>
        </Unter>
        <Unter titel="10.2 Aufrechnung">
          <p>Der Kunde kann gegen Forderungen von Finsion nur mit unbestrittenen oder rechtskräftig festgestellten Forderungen aufrechnen.</p>
        </Unter>
      </Abschnitt>
      <Abschnitt titel="11. Änderungen der AGB">
        <p>Finsion behält sich das Recht vor, diese AGB jederzeit zu ändern. Änderungen werden dem Kunden spätestens 30 Tage vor Inkrafttreten in geeigneter Form (per E-Mail oder Brief) mitgeteilt. Widerspricht der Kunde den Änderungen nicht innerhalb von 30 Tagen nach Zugang der Mitteilung, gelten die geänderten AGB als akzeptiert. Im Falle eines Widerspruchs ist Finsion berechtigt, das Vertragsverhältnis ordentlich zu kündigen.</p>
      </Abschnitt>
      <Abschnitt titel="12. Salvatorische Klausel">
        <p>Sollten einzelne Bestimmungen dieser AGB unwirksam oder undurchführbar sein oder werden, wird dadurch die Wirksamkeit der übrigen Bestimmungen nicht berührt. Die unwirksame oder undurchführbare Bestimmung ist durch eine wirksame Bestimmung zu ersetzen, die dem wirtschaftlichen Zweck der unwirksamen Bestimmung am nächsten kommt.</p>
      </Abschnitt>
      <Abschnitt titel="13. Anwendbares Recht und Gerichtsstand">
        <Unter titel="13.1 Anwendbares Recht">
          <p>Auf das Vertragsverhältnis zwischen Finsion und dem Kunden ist ausschliesslich schweizerisches Recht anwendbar, unter Ausschluss des Kollisionsrechts und des UN-Kaufrechts (CISG).</p>
        </Unter>
        <Unter titel="13.2 Gerichtsstand">
          <p>Ausschliesslicher Gerichtsstand für alle Streitigkeiten aus oder im Zusammenhang mit diesem Vertragsverhältnis ist Dietikon, Schweiz. Finsion ist jedoch berechtigt, den Kunden auch an seinem Wohnsitz oder Sitz zu belangen.</p>
        </Unter>
        <Unter titel="13.3 Konsumentenschutz">
          <p>Zwingende gesetzliche Bestimmungen zum Konsumentenschutz bleiben vorbehalten.</p>
        </Unter>
      </Abschnitt>
      <Adresse
        zeilen={[
          COMPANY.name,
          COMPANY.street,
          `${COMPANY.zip} ${COMPANY.city}`,
          COMPANY.country,
          <a key="mail" href={MAIL_HREF}>
            {COMPANY.email}
          </a>,
        ]}
      />
    </RechtsSeite>
  );
}
