// Säännöt siitä, kuka pääsee millekin sivulle. Säännöt on kerätty tähän
// yhteen tiedostoon puhtaiksi funktioiksi, jotta ne voidaan testata ilman
// selainta ja jotta sama päätös tehdään joka paikassa samalla tavalla.
import type { Role } from "@/generated/prisma/enums";

export type Rooli = Role;

// Sivut, joille pääsee vain kirjautuneena. Lista kattaa myös alasivut:
// "/devices" tarkoittaa myös "/devices/new" ja "/devices/123".
const VAATII_KIRJAUTUMISEN = ["/dashboard", "/devices", "/settings", "/admin"];

// Sivut, joille pääsee vain ADMIN-roolilla.
const VAIN_ADMIN = ["/admin"];

/**
 * Kertoo, osuuko polku annettuun juureen. Vertailu tehdään tarkasti, jotta
 * esimerkiksi "/dashboardkoe" ei vahingossa mene "/dashboard"-säännön alle.
 */
function osuu(polku: string, juuri: string): boolean {
  return polku === juuri || polku.startsWith(`${juuri}/`);
}

export function vaatiiKirjautumisen(polku: string): boolean {
  return VAATII_KIRJAUTUMISEN.some((juuri) => osuu(polku, juuri));
}

export function vaatiiAdminin(polku: string): boolean {
  return VAIN_ADMIN.some((juuri) => osuu(polku, juuri));
}

// Pääsyn tulos. Kun pääsyä ei ole, mukana kertyy myös osoite, johon käyttäjä
// ohjataan. Kirjautumaton ohjataan kirjautumiseen, mutta väärällä roolilla
// oleva ohjataan koontinäkymään: hän on jo kirjautunut, joten kirjautumissivu
// olisi hänelle umpikuja.
export type Paasy =
  | { sallittu: true }
  | { sallittu: false; syy: "kirjautumaton"; ohjaa: "/login" }
  | { sallittu: false; syy: "vaara-rooli"; ohjaa: "/dashboard" };

/**
 * Päättää, saako annetulla roolilla avata annetun polun.
 * Rooli on null, kun käyttäjä ei ole kirjautunut.
 */
export function tarkistaPaasy(polku: string, rooli: Rooli | null): Paasy {
  if (!vaatiiKirjautumisen(polku)) {
    return { sallittu: true };
  }

  if (rooli === null) {
    return { sallittu: false, syy: "kirjautumaton", ohjaa: "/login" };
  }

  if (vaatiiAdminin(polku) && rooli !== "ADMIN") {
    return { sallittu: false, syy: "vaara-rooli", ohjaa: "/dashboard" };
  }

  return { sallittu: true };
}

/**
 * Tarkistaa osoitteen, johon käyttäjä halutaan ohjata kirjautumisen jälkeen.
 *
 * Tämä on turvatarkistus: ilman sitä kirjautumissivun osoitteeseen voisi
 * liittää ulkopuolisen sivuston osoitteen ("?seuraava=https://..."), ja
 * kirjautumisen jälkeen käyttäjä ohjautuisi sinne. Hyökkääjä voisi näin
 * tehdä oman kirjautumissivun näköisen sivun ja kalastella salasanoja.
 * Siksi hyväksytään vain oman sivuston sisäinen polku.
 */
export function turvallinenPaluuosoite(osoite: string | null | undefined): string | null {
  if (!osoite || !osoite.startsWith("/")) {
    return null;
  }

  // "//toinen.example" ja "/\toinen.example" näyttävät polulta, mutta selain
  // tulkitsee ne osoitteeksi toiselle sivustolle.
  if (osoite.startsWith("//") || osoite.startsWith("/\\")) {
    return null;
  }

  return osoite;
}

/**
 * Kertoo, saako käyttäjä poistaa oman tilinsä.
 *
 * Viimeistä ylläpitäjää ei voi poistaa: muuten sovellukseen ei jäisi
 * ketään, joka voi hallita käyttäjiä, eikä tilannetta saisi korjattua
 * sovelluksen kautta lainkaan.
 */
export function voikoPoistaaOmanTilin(
  rooli: Rooli,
  yllapitajienMaara: number,
): boolean {
  if (rooli !== "ADMIN") {
    return true;
  }

  return yllapitajienMaara > 1;
}

// Ylläpitäjän tekemän käyttäjän poiston tulos. Kielto kertoo myös syyn,
// jotta käyttöliittymä voi näyttää ymmärrettävän perustelun eikä pelkkää
// "ei onnistunut" -ilmoitusta.
export type Poistopaatos =
  | { sallittu: true }
  | { sallittu: false; syy: "oma-tili" | "viimeinen-yllapitaja" };

/**
 * Kertoo, saako ylläpitäjä poistaa annetun käyttäjän ylläpitosivulta.
 *
 * Kaksi kieltoa:
 *
 * 1. Omaa tiliä ei poisteta tältä sivulta. Poisto on mahdollinen
 *    asetussivulla, jossa kysytään salasana. Ilman tätä yksi vahinkoklikkaus
 *    käyttäjälistassa voisi poistaa ylläpitäjän oman tunnuksen.
 * 2. Viimeistä ylläpitäjää ei voi poistaa. Muuten sovellukseen ei jäisi
 *    ketään, joka voi hallita käyttäjiä, eikä tilannetta saisi korjattua
 *    sovelluksen kautta lainkaan.
 *
 * Tavallisen käyttäjän poistoa ei rajoiteta: hänen poistaminen ei voi viedä
 * sovellukselta hallintaoikeutta.
 */
export function voikoPoistaaKayttajan(valinnat: {
  poistajanId: string;
  kohteenId: string;
  kohteenRooli: Rooli;
  yllapitajienMaara: number;
}): Poistopaatos {
  if (valinnat.poistajanId === valinnat.kohteenId) {
    return { sallittu: false, syy: "oma-tili" };
  }

  if (valinnat.kohteenRooli === "ADMIN" && valinnat.yllapitajienMaara <= 1) {
    return { sallittu: false, syy: "viimeinen-yllapitaja" };
  }

  return { sallittu: true };
}

/**
 * Päättää, mille sivulle käyttäjä viedään kirjautumisen jälkeen.
 *
 * Kirjautumissivulle voi tulla osoitteesta, jolle käyttäjällä ei ole
 * oikeutta: esimerkiksi kirjautumaton avaa "/admin", jolloin hänet
 * ohjataan kirjautumaan ja alkuperäinen osoite kulkee mukana. Jos hän
 * kirjautuu tavallisella tunnuksella, häntä ei pidä yrittää viedä
 * ylläpitosivulle lainkaan: muuten selain tekee kaksi peräkkäistä
 * ohjausta, ja osoiterivillä voi hetken lukea "/admin", vaikka näytöllä on
 * jo koontinäkymä. Sekava tilanne käyttäjälle.
 *
 * Kohde valitaan siis heti oikein. Tämä ei korvaa reittisuojausta, joka
 * estää pääsyn joka tapauksessa.
 */
export function kirjautumisenJalkeinenOsoite(
  pyydetty: string | null | undefined,
  rooli: Rooli | null,
): string {
  const turvallinen = turvallinenPaluuosoite(pyydetty);

  // Tuntematon rooli tarkoittaa, ettei käyttäjää löytynyt. Kirjautuminen
  // epäonnistuu joka tapauksessa, joten kohteella ei ole väliä.
  if (!turvallinen || rooli === null) {
    return "/dashboard";
  }

  return tarkistaPaasy(turvallinen, rooli).sallittu ? turvallinen : "/dashboard";
}
