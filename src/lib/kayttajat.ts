// Käyttäjien haku ja poisto ylläpitoa varten. Vain tämä tiedosto tietää,
// miten käyttäjät luetaan tietokannasta, joten sivu ja server action eivät
// kirjoita omia kyselyitään.
import { prisma } from "@/lib/prisma";
import type { Rooli } from "@/lib/kayttooikeudet";

/**
 * Yhden käyttäjän tiedot ylläpitolistalle.
 *
 * Salasanan tiivistettä ei oteta mukaan edes ylläpitäjälle. Sitä ei tarvita
 * listalla mihinkään, ja tieto jota ei haeta, ei voi vahingossa päätyä
 * selaimeen.
 */
export type Yllapitokayttaja = {
  id: string;
  email: string;
  role: Rooli;
  createdAt: Date;
  /** Käyttäjän tallentamien laitteiden määrä. */
  laitteita: number;
};

/**
 * Hakee kaikki käyttäjät uusin ensin.
 *
 * Laitteiden määrä lasketaan samalla kyselyllä (Prisman _count), jotta
 * jokaista käyttäjää kohden ei tarvitse tehdä erillistä kyselyä.
 */
export async function haeKayttajat(): Promise<Yllapitokayttaja[]> {
  const kayttajat = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      email: true,
      role: true,
      createdAt: true,
      _count: { select: { devices: true } },
    },
  });

  return kayttajat.map((kayttaja) => ({
    id: kayttaja.id,
    email: kayttaja.email,
    role: kayttaja.role,
    createdAt: kayttaja.createdAt,
    laitteita: kayttaja._count.devices,
  }));
}

/** Kertoo, montako ylläpitäjää sovelluksessa on tällä hetkellä. */
export async function laskeYllapitajat(): Promise<number> {
  return prisma.user.count({ where: { role: "ADMIN" } });
}

/** Hakee yhden käyttäjän poistoa varten, tai null jos tunnusta ei ole. */
export async function haeKayttajaPoistoa(
  id: string,
): Promise<{ id: string; email: string; role: Rooli } | null> {
  return prisma.user.findUnique({
    where: { id },
    select: { id: true, email: true, role: true },
  });
}

/**
 * Poistaa käyttäjän. Palauttaa true, jos tunnus löytyi ja poistettiin.
 *
 * Käytetään deleteMany-kyselyä, koska se ei heitä virhettä silloin, kun
 * tunnus on jo poistettu – esimerkiksi jos ylläpitäjä klikkaa poistoa
 * kahdesti tai kaksi ylläpitäjää poistaa samaa käyttäjää yhtä aikaa.
 *
 * Käyttäjän laitteet poistuvat samalla, koska tietokannan säännössä on
 * onDelete: Cascade.
 */
export async function poistaKayttaja(id: string): Promise<boolean> {
  const tulos = await prisma.user.deleteMany({ where: { id } });

  return tulos.count > 0;
}

/**
 * Hakee käyttäjän roolin sähköpostilla, tai null jos tunnusta ei ole.
 *
 * Käytetään kirjautumisessa sen päättämiseen, mille sivulle käyttäjä
 * viedään. Tämä ei ole pääsyn tarkistus: pääsyn ratkaisee reittisuojaus ja
 * sivun oma tarkistus.
 */
export async function haeRooliSahkopostilla(
  email: string,
): Promise<Rooli | null> {
  const kayttaja = await prisma.user.findUnique({
    where: { email: email.toLowerCase().trim() },
    select: { role: true },
  });

  return kayttaja?.role ?? null;
}
