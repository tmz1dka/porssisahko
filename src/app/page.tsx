// Etusivu (/). Julkinen sivu, joka kertoo mihin sovellus on tarkoitettu ja
// miten se toimii. Tämä on usein ensimmäinen sivu, jonka uusi käyttäjä näkee.
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Pörssisähköoptimoija – halvin aika käyttää sähköä",
};

// Kolme askelta, joilla sovellusta käytetään. Omana listanaan, jotta
// etusivun rakenne on helppo nähdä yhdellä silmäyksellä.
const ASKELEET = [
  {
    otsikko: "1. Luo tunnus",
    teksti:
      "Tunnuksella tallentamasi laitteet säilyvät seuraavalle kerralle.",
  },
  {
    otsikko: "2. Lisää laitteesi",
    teksti:
      "Kerro laitteen teho kilowatteina ja se, kuinka kauan yksi käyttökerta kestää. Teho löytyy yleensä laitteen tyyppikilvestä.",
  },
  {
    otsikko: "3. Katso halvin aika",
    teksti:
      "Sovellus laskee jokaiselle laitteelle edullisimman käynnistysajan, käyttökerran hinnan ja säästön.",
  },
];

export default function EtusivuPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-16">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
        Milloin kannattaa pestä pyykkiä?
      </h1>

      <p className="mt-4 text-lg opacity-80">
        Pörssisähkön hinta vaihtelee tunneittain. Tallenna kotitaloutesi
        laitteet, niin sovellus kertoo, mihin kellonaikaan niiden käyttäminen
        on halvinta – ja paljonko siinä säästää.
      </p>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          href="/register"
          className="rounded-md bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700"
        >
          Luo tunnus
        </Link>
        <Link
          href="/prices"
          className="rounded-md border border-gray-400 px-4 py-2 font-medium hover:bg-gray-100 dark:border-gray-600 dark:hover:bg-gray-800"
        >
          Katso tämän päivän hinnat
        </Link>
      </div>

      <h2 className="mt-14 text-xl font-semibold">Näin se toimii</h2>

      <ol className="mt-4 flex flex-col gap-4">
        {ASKELEET.map((askel) => (
          <li
            key={askel.otsikko}
            className="rounded-md border border-gray-300 p-4 dark:border-gray-700"
          >
            <h3 className="font-medium">{askel.otsikko}</h3>
            <p className="mt-1 text-sm opacity-80">{askel.teksti}</p>
          </li>
        ))}
      </ol>

      <h2 className="mt-14 text-xl font-semibold">Mistä hinnat tulevat</h2>

      <p className="mt-4 text-sm opacity-80">
        Hinnat haetaan Suomen pörssisähkön avoimesta rajapinnasta. Ne
        sisältävät arvonlisäveron mutta eivät sähkönsiirtoa eivätkä
        sähköyhtiön marginaalia, joten laskettu hinta on pörssihinnan osuus
        käyttökerrasta. Säästö syntyy siitä, että sama sähkö ostetaan
        halvempaan kellonaikaan.
      </p>

      <p className="mt-4 text-sm opacity-80">
        Sovellus hyödyttää eniten niitä, joilla on pörssisähkösopimus eli
        sopimus, jossa hinta seuraa sähköpörssin tuntihintaa. Kiinteällä
        sopimuksella hinta ei muutu kellonajan mukaan.
      </p>
    </main>
  );
}
