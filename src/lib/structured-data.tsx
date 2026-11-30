import { COMPANY } from "@/lib/constants";
import type { Faq } from "@/lib/faq";
import { SERVICES, SITE_URL } from "@/lib/site";

const ORG_ID = `${SITE_URL}/#organization`;
const WEBSITE_ID = `${SITE_URL}/#website`;

/** Schema.org-Graph für die Homepage (Organisation, Website, Seite, FAQ). */
export function homeJsonLd({ faq, pageUrl }: { faq: Faq[]; pageUrl: string }) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["FinancialService", "InsuranceAgency"],
        "@id": ORG_ID,
        name: COMPANY.name,
        alternateName: "Finsion",
        slogan: "Klarheit für deine Finanzen",
        description:
          "Unabhängige Beratung zu Krankenkasse, Versicherungen, Vorsorge, Hypotheken und Steuererklärung für Privatpersonen und KMU in der Schweiz.",
        url: SITE_URL,
        logo: `${SITE_URL}/brand/finsion-logo.png`,
        image: `${SITE_URL}/brand/finsion-logo.png`,
        telephone: COMPANY.phone.replace(/\s/g, ""),
        email: COMPANY.email,
        address: {
          "@type": "PostalAddress",
          streetAddress: COMPANY.street,
          postalCode: COMPANY.zip,
          addressLocality: COMPANY.city,
          addressRegion: "ZH",
          addressCountry: "CH",
        },
        identifier: {
          "@type": "PropertyValue",
          propertyID: "UID",
          value: COMPANY.uid,
        },
        areaServed: [
          { "@type": "AdministrativeArea", name: "Kanton Zürich" },
          { "@type": "Country", name: "Schweiz" },
        ],
        knowsLanguage: ["de"],
        knowsAbout: [
          "Krankenkassenvergleich",
          "Versicherungsberatung",
          "Säule 3a",
          "Pensionskasse",
          "Altersvorsorge",
          "Hypotheken",
          "Steuererklärung",
          "KMU-Versicherungen",
        ],
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: "Leistungen",
          itemListElement: SERVICES.map((s) => ({
            "@type": "Offer",
            itemOffered: {
              "@type": "Service",
              name: s.title,
              description: s.text,
              url: `${SITE_URL}${s.href}`,
              provider: { "@id": ORG_ID },
            },
          })),
        },
      },
      {
        "@type": "WebSite",
        "@id": WEBSITE_ID,
        url: SITE_URL,
        name: "Finsion",
        alternateName: ["Finsion GmbH", "finsion.ch"],
        inLanguage: "de-CH",
        publisher: { "@id": ORG_ID },
      },
      {
        "@type": "WebPage",
        "@id": `${pageUrl}#webpage`,
        url: pageUrl,
        name: "Unabhängige Versicherungs- & Finanzberatung | Finsion",
        isPartOf: { "@id": WEBSITE_ID },
        about: { "@id": ORG_ID },
        inLanguage: "de-CH",
      },
      {
        "@type": "FAQPage",
        "@id": `${pageUrl}#faq`,
        mainEntity: faq.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ],
  };
}

/** Schema.org für eine Sparten-Landingpage (Service, Breadcrumb, FAQ). */
export function serviceJsonLd({
  pageUrl,
  name,
  description,
  serviceType,
  breadcrumb,
  faq,
}: {
  pageUrl: string;
  name: string;
  description: string;
  serviceType: string;
  breadcrumb: string;
  faq: Faq[];
}) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Service",
        "@id": `${pageUrl}#service`,
        name,
        description,
        serviceType,
        url: pageUrl,
        provider: { "@id": ORG_ID },
        areaServed: { "@type": "Country", name: "Schweiz" },
        offers: { "@type": "Offer", price: "0", priceCurrency: "CHF", description: "Vergleich und Erstberatung kostenlos" },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Startseite", item: `${SITE_URL}/` },
          { "@type": "ListItem", position: 2, name: breadcrumb, item: pageUrl },
        ],
      },
      {
        "@type": "FAQPage",
        "@id": `${pageUrl}#faq`,
        mainEntity: faq.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ],
  };
}

/** Schema.org für Seiten ohne eigene Dienstleistung, z. B. Rechner (Seite + Breadcrumb). */
export function seiteJsonLd({
  pageUrl,
  name,
  description,
  breadcrumb,
}: {
  pageUrl: string;
  name: string;
  description: string;
  breadcrumb: string;
}) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${pageUrl}#webpage`,
        url: pageUrl,
        name,
        description,
        isPartOf: { "@id": WEBSITE_ID },
        about: { "@id": ORG_ID },
        inLanguage: "de-CH",
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Startseite", item: `${SITE_URL}/` },
          { "@type": "ListItem", position: 2, name: breadcrumb, item: pageUrl },
        ],
      },
    ],
  };
}

export function JsonLd({ data }: { data: unknown }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}
