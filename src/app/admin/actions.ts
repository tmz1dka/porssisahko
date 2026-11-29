// Ylläpitosivun palvelinpuolen toiminnot: käyttäjän poisto.
"use server";

import { revalidatePath } from "next/cache";
import { vaadiAdmin } from "@/lib/istunto";
import {
  haeKayttajaPoistoa,
  laskeYllapitajat,
  poistaKayttaja,
} from "@/lib/kayttajat";
import { voikoPoistaaKayttajan } from "@/lib/kayttooikeudet";

export type YllapitoTila = {
  virhe?: string;
  ilmoitus?: string;
};

/**
 * Poistaa käyttäjän ylläpitäjän pyynnöstä.
 *
 * Kaikki tarkistukset tehdään tässä uudelleen, vaikka sivu olisi jo
 * tarkistanut ne. Server actionia voi kutsua suoraan ilman sivun avaamista,
 * joten pelkkä sivulla tehty tarkistus tai piilotettu painike ei ole suoja.
 */
export async function poistaKayttajaToiminto(
  _edellinenTila: YllapitoTila,
  lomake: FormData,
): Promise<YllapitoTila> {
  // Tämä tarkistaa roolin tietokannasta ja ohjaa pois, jos oikeus on
  // poistettu kirjautumisen jälkeen.
  const istunto = await vaadiAdmin();

  const id = String(lomake.get("id") ?? "");

  if (id.length === 0) {
    return { virhe: "Käyttäjää ei valittu." };
  }

  const kohde = await haeKayttajaPoistoa(id);

  if (!kohde) {
    // Tunnus on voitu poistaa sen jälkeen, kun lista ladattiin. Tämä ei ole
    // virhe ylläpitäjän kannalta: lopputulos on se, mitä hän halusi.
    revalidatePath("/admin");
    return { ilmoitus: "Käyttäjä oli jo poistettu." };
  }

  const yllapitajia = await laskeYllapitajat();

  const paatos = voikoPoistaaKayttajan({
    poistajanId: istunto.user.id,
    kohteenId: kohde.id,
    kohteenRooli: kohde.role,
    yllapitajienMaara: yllapitajia,
  });

  if (!paatos.sallittu) {
    return {
      virhe:
        paatos.syy === "oma-tili"
          ? "Omaa tunnusta ei voi poistaa tältä sivulta. Poista se asetuksista, jossa poisto vahvistetaan salasanalla."
          : "Viimeistä ylläpitäjää ei voi poistaa. Tee ensin toisesta käyttäjästä ylläpitäjä.",
    };
  }

  const poistettiin = await poistaKayttaja(kohde.id);

  // Lista on palvelimella muodostettu sivu, joten se pitää merkitä
  // vanhentuneeksi. Muuten poistettu käyttäjä näkyisi listalla vielä.
  revalidatePath("/admin");

  return poistettiin
    ? { ilmoitus: `Käyttäjä ${kohde.email} ja hänen laitteensa poistettiin.` }
    : { ilmoitus: "Käyttäjä oli jo poistettu." };
}
