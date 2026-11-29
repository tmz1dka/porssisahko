// Ylläpitosivu (/admin). Vain ADMIN-roolilla. Näyttää kaikki käyttäjät ja
// antaa poistaa käyttäjän.
import type { Metadata } from "next";
import { vaadiAdmin } from "@/lib/istunto";
import { haeKayttajat, laskeYllapitajat } from "@/lib/kayttajat";
import { KayttajaLista } from "./KayttajaLista";

export const metadata: Metadata = {
  title: "Ylläpito – Pörssisähköoptimoija",
};

export default async function YllapitoPage() {
  // Jos tänne pääsee tavallisella tunnuksella, roolien suojaus on rikki.
  // Siksi tarkistus tehdään tässä, ei pelkästään reittisuojauksessa.
  const istunto = await vaadiAdmin();

  // Molemmat haut ovat toisistaan riippumattomia, joten ne tehdään
  // rinnakkain eikä peräkkäin.
  const [kayttajat, yllapitajia] = await Promise.all([
    haeKayttajat(),
    laskeYllapitajat(),
  ]);

  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-2xl font-bold">Ylläpito</h1>

      <p className="mt-2 text-sm opacity-80">
        Olet kirjautunut osoitteella {istunto.user.email}. Sovelluksessa on{" "}
        {kayttajat.length} {kayttajat.length === 1 ? "käyttäjä" : "käyttäjää"}.{" "}
        {/* Määrät kahtena lauseena: yhteen lauseeseen taivutettuna
            "1 käyttäjä, joista yksi on ylläpitäjä" olisi väärää suomea. */}
        Ylläpitäjiä on {yllapitajia}.
      </p>

      <p className="mt-4 rounded-md border border-gray-300 p-3 text-sm dark:border-gray-700">
        Käyttäjän poisto poistaa samalla hänen laitteensa, eikä sitä voi
        peruuttaa. Omaa tunnusta ei voi poistaa tältä sivulta, eikä viimeistä
        ylläpitäjää voi poistaa lainkaan.
      </p>

      <KayttajaLista kayttajat={kayttajat} omaId={istunto.user.id} />
    </main>
  );
}
