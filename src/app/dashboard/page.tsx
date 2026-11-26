// Koontinäkymä (/dashboard). Yhdistää käyttäjän laitteet ja pörssisähkön
// hinnat: jokaiselle laitteelle kerrotaan halvin käyttöaika, sen hinta ja
// se, paljonko odottaminen säästää heti käynnistämiseen verrattuna.
import type { Metadata } from "next";
import Link from "next/link";
import { muotoileEuroa, muotoileSnt } from "@/lib/hinta";
import { suomenKellonaika, suomenPaiva } from "@/lib/hintajaksot";
import { haeHinnat } from "@/lib/hintalahde";
import { vaadiIstunto } from "@/lib/istunto";
import { haeLaitteet, type Laite } from "@/lib/laitteet";
import {
  etsiHalvinAika,
  saastoEuroa,
  type OptimointiTulos,
} from "@/lib/optimointi";
import type { Hintajakso } from "@/lib/hintajaksot";

export const metadata: Metadata = {
  title: "Koontinäkymä – Pörssisähköoptimoija",
};

/** Näyttää luvun suomalaisittain pilkulla: 1.5 -> "1,5". */
function pilkulla(luku: number): string {
  return String(Math.round(luku * 100) / 100).replace(".", ",");
}

/**
 * Kertoo ajankohdan käyttäjälle ymmärrettävästi: "tänään klo 02.00".
 * Pelkkä kellonaika olisi epäselvä, koska halvin aika on usein yöllä
 * eli seuraavan vuorokauden puolella.
 */
function ajankohta(hetki: Date, nyt: Date): string {
  const huomenna = new Date(nyt.getTime() + 24 * 60 * 60 * 1000);
  const paiva = suomenPaiva(hetki);

  const nimi =
    paiva === suomenPaiva(nyt)
      ? "tänään"
      : paiva === suomenPaiva(huomenna)
        ? "huomenna"
        : paiva;

  return `${nimi} klo ${suomenKellonaika(hetki)}`;
}

/** Yhden laitteen kortti koontinäkymässä. */
function LaiteKortti({
  laite,
  jaksot,
  nyt,
}: {
  laite: Laite;
  jaksot: Hintajakso[];
  nyt: Date;
}) {
  const tulos: OptimointiTulos = etsiHalvinAika(
    jaksot,
    laite.powerKw,
    laite.durationHours,
    nyt,
  );

  return (
    <li className="rounded-md border border-gray-300 p-4 dark:border-gray-700">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="font-medium">{laite.name}</h2>
        <p className="text-sm opacity-70">
          {pilkulla(laite.powerKw)} kW · {pilkulla(laite.durationHours)} h
        </p>
      </div>

      {!tulos.ok ? (
        <p className="mt-3 text-sm opacity-80">
          {tulos.syy === "ei-hintoja"
            ? "Hintoja ei ole saatavilla juuri nyt."
            : "Hintatietoja ei riitä tämän pituiselle käyttökerralle. Huomisen hinnat julkaistaan iltapäivällä."}
        </p>
      ) : (
        <>
          <p className="mt-3 text-lg font-semibold text-green-700 dark:text-green-400">
            Käynnistä {ajankohta(tulos.halvin.alku, nyt)}
          </p>

          <dl className="mt-3 flex flex-wrap gap-x-8 gap-y-2 text-sm">
            <div>
              <dt className="opacity-70">Hinta</dt>
              <dd className="font-medium">
                {muotoileEuroa(tulos.halvin.hintaEuroa)}
              </dd>
            </div>
            <div>
              <dt className="opacity-70">Keskihinta</dt>
              <dd className="font-medium">
                {muotoileSnt(tulos.halvin.keskihintaSntPerKwh)}
              </dd>
            </div>
            <div>
              <dt className="opacity-70">Säästö heti käynnistämiseen</dt>
              <dd className="font-medium">
                {muotoileEuroa(saastoEuroa(tulos))}
              </dd>
            </div>
          </dl>

          <p className="mt-3 text-xs opacity-60">
            Käyttökerta päättyy {ajankohta(tulos.halvin.loppu, nyt)}. Heti
            käynnistettynä hinta olisi{" "}
            {muotoileEuroa(tulos.aikaisin.hintaEuroa)} ja kalleimpaan aikaan{" "}
            {muotoileEuroa(tulos.kallein.hintaEuroa)}.
          </p>
        </>
      )}
    </li>
  );
}

export default async function KoontinakymaPage() {
  // Reittisuojaus on jo ohjannut kirjautumattoman pois, mutta tarkistus
  // tehdään myös tässä. Sivun oma tarkistus on se, joka varmasti pitää.
  const istunto = await vaadiIstunto();

  // Laitteet ja hinnat haetaan rinnakkain, koska ne eivät riipu toisistaan.
  // Peräkkäin haettuna sivu latautuisi turhaan hitaammin.
  const [laitteet, hinnat] = await Promise.all([
    haeLaitteet(istunto.user.id),
    haeHinnat(),
  ]);

  const nyt = new Date();

  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-2xl font-bold">Koontinäkymä</h1>
      <p className="mt-2 text-sm opacity-80">
        Olet kirjautunut osoitteella {istunto.user.email}.
      </p>

      {laitteet.length === 0 ? (
        <p className="mt-8 rounded-md border border-gray-300 p-4 text-sm dark:border-gray-700">
          Et ole vielä tallentanut laitteita.{" "}
          <Link href="/devices/new" className="underline">
            Lisää ensimmäinen laite
          </Link>
          , niin kerron sille halvimman käyttöajan.
        </p>
      ) : !hinnat.ok ? (
        <p
          role="alert"
          className="mt-8 rounded-md border border-red-500 bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300"
        >
          {hinnat.virhe} Laitteesi ovat tallessa, mutta halvinta käyttöaikaa
          ei voi laskea ilman hintoja. Kokeile hetken kuluttua uudelleen.
        </p>
      ) : (
        <>
          <ul className="mt-8 flex flex-col gap-3">
            {laitteet.map((laite) => (
              <LaiteKortti
                key={laite.id}
                laite={laite}
                jaksot={hinnat.jaksot}
                nyt={nyt}
              />
            ))}
          </ul>

          <p className="mt-6 text-sm opacity-70">
            Laskelmat perustuvat {hinnat.jaksonPituusMinuutteina} minuutin
            hintajaksoihin. Käynnistysaika ehdotetaan jakson alkuun, koska
            hinta ei muutu jakson sisällä.
          </p>

          <p className="mt-2 text-xs opacity-60">
            Hinnat sisältävät arvonlisäveron mutta eivät sähkönsiirtoa eivätkä
            sähköyhtiön marginaalia. Säästö on laskettu pörssihinnan osuudesta.
          </p>
        </>
      )}

      <p className="mt-8 text-sm">
        <Link href="/devices" className="underline">
          Hallitse laitteita
        </Link>
      </p>
    </main>
  );
}
