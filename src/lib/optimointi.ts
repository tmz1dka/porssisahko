// Halvimman käyttöajan etsiminen. Tämä on sovelluksen ydin: kun tiedetään
// laitteen teho ja käyttökerran kesto sekä tulevien tuntien hinnat,
// etsitään se yhtäjaksoinen ajankohta, jolloin käyttö on halvinta.
//
// Koko tiedosto on puhtaita funktioita: ne eivät hae mitään verkosta
// eivätkä lue kelloa itse, vaan nykyhetki annetaan niille. Siksi ne
// voidaan testata täsmälleen ja toistettavasti.
import { laskeHintaEuroina } from "@/lib/hinta";
import { kestoMinuutteina, type Hintajakso } from "@/lib/hintajaksot";

/** Yksi mahdollinen käynnistysajankohta ja sen hinta. */
export type Ajoitus = {
  alku: Date;
  loppu: Date;
  /** Koko käyttökerran hinta euroina. */
  hintaEuroa: number;
  /** Käyttöajan painotettu keskihinta, vertailua varten. */
  keskihintaSntPerKwh: number;
};

export type OptimointiTulos =
  | {
      ok: true;
      /** Halvin löytynyt ajankohta. */
      halvin: Ajoitus;
      /** Kallein löytynyt ajankohta, säästön havainnollistamiseksi. */
      kallein: Ajoitus;
      /** Aikaisin mahdollinen aloitus, eli vertailukohta "jos käynnistän heti". */
      aikaisin: Ajoitus;
    }
  | {
      ok: false;
      syy: "ei-hintoja" | "ei-riittavasti-aikaa";
    };

// Kuinka suuri aukko jaksojen välillä sallitaan. Rajapinta päättää jakson
// millisekunnin ennen seuraavan alkua, joten pieni ero on normaali.
const SALLITTU_AUKKO_MS = 1000;

/**
 * Laskee yhden käyttökerran hinnan, kun se aloitetaan annetun jakson alusta.
 *
 * Palauttaa null, jos hintadata loppuu kesken: silloin loppuosan hintaa ei
 * tiedetä, eikä arvausta saa esittää käyttäjälle hintana.
 */
function laskeIkkuna(
  jaksot: Hintajakso[],
  aloitusIndeksi: number,
  tarvittavatMinuutit: number,
  tehoKw: number,
): Ajoitus | null {
  let jaljella = tarvittavatMinuutit;
  let hintaEuroa = 0;
  let kwhYhteensa = 0;

  const alku = jaksot[aloitusIndeksi].alku;
  let loppu = alku;

  for (let i = aloitusIndeksi; i < jaksot.length && jaljella > 0; i++) {
    // Jaksojen pitää olla peräkkäisiä. Jos hintadatassa on aukko, käyttöä
    // ei voi suunnitella sen yli, koska välin hintaa ei tiedetä.
    if (i > aloitusIndeksi) {
      const aukko = jaksot[i].alku.getTime() - jaksot[i - 1].loppu.getTime();
      if (aukko > SALLITTU_AUKKO_MS) {
        return null;
      }
    }

    const jakso = jaksot[i];

    // Viimeisestä jaksosta käytetään vain tarvittava osa: esimerkiksi
    // 1,5 tunnin pesu käyttää toisesta tunnista vain puolet.
    const minuutitKaytossa = Math.min(kestoMinuutteina(jakso), jaljella);

    const kwh = (tehoKw * minuutitKaytossa) / 60;

    hintaEuroa += laskeHintaEuroina(kwh, jakso.sntPerKwh);
    kwhYhteensa += kwh;
    jaljella -= minuutitKaytossa;

    loppu = new Date(jakso.alku.getTime() + minuutitKaytossa * 60_000);
  }

  // Hintadata loppui ennen kuin käyttökerta ehti päättyä.
  if (jaljella > 0) {
    return null;
  }

  return {
    alku,
    loppu,
    hintaEuroa,
    // Painotettu keskihinta: snt/kWh koko käyttökerralle.
    keskihintaSntPerKwh: kwhYhteensa === 0 ? 0 : (hintaEuroa * 100) / kwhYhteensa,
  };
}

/**
 * Etsii laitteelle halvimman yhtäjaksoisen käyttöajan.
 *
 * Käynnistysajat ovat hintajaksojen alkuja (vartin tai tunnin tarkkuus).
 * Tämä on tietoinen yksinkertaistus: hinta ei muutu jakson sisällä, joten
 * jakson alusta aloittaminen on luonnollinen ja käyttäjälle ymmärrettävä
 * ajankohta – "käynnistä klo 02.00", ei "klo 02.07".
 *
 * @param jaksot          Hinnat aikajärjestyksessä.
 * @param tehoKw          Laitteen teho kilowatteina.
 * @param kestoTuntia     Yhden käyttökerran kesto tunteina.
 * @param aikaisintaan    Nykyhetki: tätä aiempia ajankohtia ei ehdoteta.
 */
export function etsiHalvinAika(
  jaksot: Hintajakso[],
  tehoKw: number,
  kestoTuntia: number,
  aikaisintaan: Date,
): OptimointiTulos {
  if (jaksot.length === 0) {
    return { ok: false, syy: "ei-hintoja" };
  }

  const tarvittavatMinuutit = Math.round(kestoTuntia * 60);

  let halvin: Ajoitus | null = null;
  let kallein: Ajoitus | null = null;
  let aikaisin: Ajoitus | null = null;

  for (let i = 0; i < jaksot.length; i++) {
    // Menneitä ajankohtia ei ehdoteta: niitä ei voi enää valita.
    if (jaksot[i].alku.getTime() < aikaisintaan.getTime()) {
      continue;
    }

    const ikkuna = laskeIkkuna(jaksot, i, tarvittavatMinuutit, tehoKw);

    if (!ikkuna) {
      continue;
    }

    if (!aikaisin) {
      aikaisin = ikkuna;
    }

    if (!halvin || ikkuna.hintaEuroa < halvin.hintaEuroa) {
      halvin = ikkuna;
    }

    if (!kallein || ikkuna.hintaEuroa > kallein.hintaEuroa) {
      kallein = ikkuna;
    }
  }

  // Hintoja on, mutta yksikään käyttökerta ei mahdu jäljellä olevaan aikaan.
  if (!halvin || !kallein || !aikaisin) {
    return { ok: false, syy: "ei-riittavasti-aikaa" };
  }

  return { ok: true, halvin, kallein, aikaisin };
}

/**
 * Säästö euroina verrattuna siihen, että laite käynnistettäisiin heti.
 * Tämä on käyttäjälle se kiinnostava luku: paljonko odottaminen kannattaa.
 */
export function saastoEuroa(tulos: Extract<OptimointiTulos, { ok: true }>): number {
  return tulos.aikaisin.hintaEuroa - tulos.halvin.hintaEuroa;
}
