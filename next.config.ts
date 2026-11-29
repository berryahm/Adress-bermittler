import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Prämiendaten (BAG) werden in /api/praemien zur Laufzeit gelesen und
  // müssen deshalb ins Serverless-Bundle (Vercel) mitgenommen werden.
  outputFileTracingIncludes: {
    "/api/praemien": ["./src/data/praemien/**/*.json"],
    // Server Action des Prämienrechners rechnet den Vergleich serverseitig nach
    "/krankenkasse": ["./src/data/praemien/**/*.json"],
    // PLZ-Erkennung und 3a-Lead (Ort zur PLZ)
    "/api/ort": ["./src/data/praemien/**/plz.json"],
    "/vorsorge": ["./src/data/praemien/**/plz.json"],
    "/steuererklaerung": ["./src/data/praemien/**/plz.json"],
    "/versicherungen": ["./src/data/praemien/**/plz.json"],
    "/hypothek": ["./src/data/praemien/**/plz.json"],
    "/kmu": ["./src/data/praemien/**/plz.json"],
  },
};

export default nextConfig;
