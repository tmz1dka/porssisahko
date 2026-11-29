// Sivu, joka näytetään kun osoitetta ei ole olemassa (virhekoodi 404).
// Ilman tätä Next.js näyttäisi oman englanninkielisen oletussivunsa.
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Sivua ei löytynyt – Pörssisähköoptimoija",
};

export default function EiLoytynytPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-16">
      <p className="text-sm font-medium opacity-60">Virhe 404</p>

      <h1 className="mt-2 text-3xl font-bold tracking-tight">
        Sivua ei löytynyt
      </h1>

      <p className="mt-4 opacity-80">
        Etsimääsi sivua ei ole. Osoitteessa voi olla kirjoitusvirhe, tai sivu
        on poistettu. Jos tulit tänne linkistä, linkki on vanhentunut.
      </p>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          href="/"
          className="rounded-md bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700"
        >
          Etusivulle
        </Link>
        <Link
          href="/prices"
          className="rounded-md border border-gray-400 px-4 py-2 font-medium hover:bg-gray-100 dark:border-gray-600 dark:hover:bg-gray-800"
        >
          Sähkön hinnat
        </Link>
      </div>
    </main>
  );
}
