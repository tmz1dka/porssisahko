// Sivu, joka näytetään kun sivun piirtämisessä tapahtuu odottamaton virhe
// (palvelinvirhe, virhekoodi 500). Next.js vaatii tältä selainkomponentin,
// koska sivulla on painike, joka yrittää piirtämistä uudelleen.
"use client";

import { useEffect } from "react";
import Link from "next/link";

type Props = {
  error: Error & { digest?: string };
  /** Next.js antaa tämän: yrittää piirtää saman sivun uudelleen. */
  reset: () => void;
};

export default function VirhePage({ error, reset }: Props) {
  useEffect(() => {
    // Virhe kirjataan palvelimen lokiin, jotta syy on jäljitettävissä.
    // Käyttäjälle ei näytetä virheen tekstiä: se voi paljastaa sovelluksen
    // sisäisiä yksityiskohtia eikä auta häntä mitenkään.
    console.error("Odottamaton virhe sivulla:", error);
  }, [error]);

  return (
    <main className="mx-auto max-w-2xl px-4 py-16">
      <p className="text-sm font-medium opacity-60">Virhe</p>

      <h1 className="mt-2 text-3xl font-bold tracking-tight">
        Jotain meni pieleen
      </h1>

      <p className="mt-4 opacity-80">
        Sivun näyttäminen epäonnistui. Vika on sovelluksessa, ei sinussa.
        Yritä hetken kuluttua uudelleen.
      </p>

      {/* Tunniste auttaa löytämään juuri tämän virheen lokista, jos
          käyttäjä ilmoittaa ongelmasta. */}
      {error.digest ? (
        <p className="mt-2 text-sm opacity-60">
          Virheen tunniste: {error.digest}
        </p>
      ) : null}

      <div className="mt-8 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={reset}
          className="rounded-md bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700"
        >
          Yritä uudelleen
        </button>
        <Link
          href="/"
          className="rounded-md border border-gray-400 px-4 py-2 font-medium hover:bg-gray-100 dark:border-gray-600 dark:hover:bg-gray-800"
        >
          Etusivulle
        </Link>
      </div>
    </main>
  );
}
