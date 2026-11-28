import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Prämiendaten (BAG) werden in /api/praemien zur Laufzeit gelesen und
  // müssen deshalb ins Serverless-Bundle (Vercel) mitgenommen werden.
  outputFileTracingIncludes: {
    "/api/praemien": ["./src/data/praemien/**/*.json"],
    // Server Action des Prämienrechners rechnet den Vergleich serverseitig nach
    "/krankenkasse": ["./src/data/praemien/**/*.json"],
  },
};

export default nextConfig;
