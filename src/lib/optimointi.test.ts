// Halvimman käyttöajan laskennan testit. Nämä ovat sovelluksen tärkeimmät
// testit: laskenta on se, jonka takia koko sovellus on olemassa, ja virhe
// siinä näkyisi käyttäjälle oikealta vastaukselta.
import { describe, expect, it } from "vitest";
import { etsiHalvinAika, saastoEuroa } from "./optimointi";
import type { Hintajakso } from "./hintajaksot";

/** Luo peräkkäiset tunnin jaksot annetuilla hinnoilla, alkaen klo 00 UTC. */
function tunnit(hinnat: number[], alkuTunti = 0): Hintajakso[] {
  return hinnat.map((sntPerKwh, i) => ({
    alku: new Date(Date.UTC(2026, 10, 20, alkuTunti + i)),
    loppu: new Date(Date.UTC(2026, 10, 20, alkuTunti + i + 1)),
    sntPerKwh,
  }));
}

/** Luo peräkkäiset 15 minuutin jaksot annetuilla hinnoilla. */
function vartit(hinnat: number[]): Hintajakso[] {
  return hinnat.map((sntPerKwh, i) => ({
    alku: new Date(Date.UTC(2026, 10, 20, 0, i * 15)),
    // Rajapinta päättää jakson millisekunnin ennen seuraavan alkua.
    loppu: new Date(Date.UTC(2026, 10, 20, 0, (i + 1) * 15) - 1),
    sntPerKwh,
  }));
}

const ALKUHETKI = new Date(Date.UTC(2026, 10, 20, 0));

describe("etsiHalvinAika: tunnin hinnat", () => {
  it("löytää halvimman tunnin", () => {
    // Halvin tunti on kolmas (indeksi 2), hinta 2 snt/kWh.
    const jaksot = tunnit([10, 8, 2, 7]);

    const tulos = etsiHalvinAika(jaksot, 2, 1, ALKUHETKI);

    expect(tulos.ok).toBe(true);
    if (!tulos.ok) return;

    expect(tulos.halvin.alku.toISOString()).toBe("2026-11-20T02:00:00.000Z");
    // 2 kW × 1 h = 2 kWh, 2 kWh × 2 snt = 4 snt = 0,04 €
    expect(tulos.halvin.hintaEuroa).toBeCloseTo(0.04, 10);
    expect(tulos.halvin.keskihintaSntPerKwh).toBeCloseTo(2, 10);
  });

  it("laskee kahden tunnin käytön kahdesta peräkkäisestä jaksosta", () => {
    // Halvin kahden tunnin jakso on 2+3 = keskimäärin 2,5.
    const jaksot = tunnit([10, 9, 2, 3, 8]);

    const tulos = etsiHalvinAika(jaksot, 1, 2, ALKUHETKI);

    expect(tulos.ok).toBe(true);
    if (!tulos.ok) return;

    expect(tulos.halvin.alku.toISOString()).toBe("2026-11-20T02:00:00.000Z");
    expect(tulos.halvin.loppu.toISOString()).toBe("2026-11-20T04:00:00.000Z");
    // 1 kW: 1 kWh × 2 snt + 1 kWh × 3 snt = 5 snt = 0,05 €
    expect(tulos.halvin.hintaEuroa).toBeCloseTo(0.05, 10);
  });

  it("käyttää viimeisestä jaksosta vain tarvittavan osan", () => {
    // 1,5 tunnin käyttö: koko ensimmäinen tunti ja puolet toisesta.
    const jaksot = tunnit([4, 10, 20]);

    const tulos = etsiHalvinAika(jaksot, 2, 1.5, ALKUHETKI);

    expect(tulos.ok).toBe(true);
    if (!tulos.ok) return;

    // 2 kWh × 4 snt + 1 kWh × 10 snt = 18 snt = 0,18 €
    expect(tulos.halvin.hintaEuroa).toBeCloseTo(0.18, 10);
    expect(tulos.halvin.loppu.toISOString()).toBe("2026-11-20T01:30:00.000Z");
  });

  it("ei ehdota mennyttä ajankohtaa", () => {
    // Halvin tunti on klo 00, mutta kello on jo 02.
    const jaksot = tunnit([1, 9, 5, 7]);

    const tulos = etsiHalvinAika(jaksot, 1, 1, new Date(Date.UTC(2026, 10, 20, 2)));

    expect(tulos.ok).toBe(true);
    if (!tulos.ok) return;

    expect(tulos.halvin.alku.toISOString()).toBe("2026-11-20T02:00:00.000Z");
  });
});

describe("etsiHalvinAika: 15 minuutin hinnat", () => {
  it("löytää halvimman puolen tunnin jakson", () => {
    // Halvin puoli tuntia on vartit 2 ja 3: 1 ja 2.
    const jaksot = vartit([9, 8, 1, 2, 7, 6]);

    const tulos = etsiHalvinAika(jaksot, 4, 0.5, ALKUHETKI);

    expect(tulos.ok).toBe(true);
    if (!tulos.ok) return;

    expect(tulos.halvin.alku.toISOString()).toBe("2026-11-20T00:30:00.000Z");
    // 4 kW × 0,25 h = 1 kWh per vartti: 1×1 + 1×2 = 3 snt = 0,03 €
    expect(tulos.halvin.hintaEuroa).toBeCloseTo(0.03, 10);
  });
});

describe("etsiHalvinAika: reunatapaukset", () => {
  it("kertoo, jos hintoja ei ole lainkaan", () => {
    const tulos = etsiHalvinAika([], 2, 1, ALKUHETKI);

    expect(tulos).toEqual({ ok: false, syy: "ei-hintoja" });
  });

  it("kertoo, jos käyttökerta ei mahdu jäljellä olevaan aikaan", () => {
    // Kolme tuntia hintoja, mutta laite tarvitsee neljä.
    const tulos = etsiHalvinAika(tunnit([5, 5, 5]), 2, 4, ALKUHETKI);

    expect(tulos).toEqual({ ok: false, syy: "ei-riittavasti-aikaa" });
  });

  it("kertoo, jos kaikki hinnat ovat jo menneisyydessä", () => {
    const tulos = etsiHalvinAika(
      tunnit([5, 5, 5]),
      2,
      1,
      new Date(Date.UTC(2026, 10, 21)),
    );

    expect(tulos).toEqual({ ok: false, syy: "ei-riittavasti-aikaa" });
  });

  it("käsittelee negatiivisen hinnan oikein", () => {
    // Negatiivinen hinta on oikea arvo: silloin sähkön käytöstä saa rahaa.
    const jaksot = tunnit([5, -3, 4]);

    const tulos = etsiHalvinAika(jaksot, 2, 1, ALKUHETKI);

    expect(tulos.ok).toBe(true);
    if (!tulos.ok) return;

    expect(tulos.halvin.alku.toISOString()).toBe("2026-11-20T01:00:00.000Z");
    // 2 kWh × -3 snt = -6 snt = -0,06 €
    expect(tulos.halvin.hintaEuroa).toBeCloseTo(-0.06, 10);
  });

  it("ei suunnittele käyttöä hintadatan aukon yli", () => {
    // Klo 00 ja 01 ovat peräkkäisiä, mutta klo 03 jälkeen on aukko.
    const jaksot = [...tunnit([9, 9]), ...tunnit([1, 1], 4)];

    const tulos = etsiHalvinAika(jaksot, 1, 2, ALKUHETKI);

    expect(tulos.ok).toBe(true);
    if (!tulos.ok) return;

    // Halvin kahden tunnin jakso on klo 04-06, ei aukon yli menevä.
    expect(tulos.halvin.alku.toISOString()).toBe("2026-11-20T04:00:00.000Z");
    expect(tulos.halvin.hintaEuroa).toBeCloseTo(0.02, 10);
  });
});

describe("saastoEuroa", () => {
  it("kertoo, paljonko odottaminen säästää", () => {
    // Heti aloitettuna 10 snt/kWh, halvimmillaan 2 snt/kWh.
    const jaksot = tunnit([10, 6, 2]);

    const tulos = etsiHalvinAika(jaksot, 1, 1, ALKUHETKI);

    expect(tulos.ok).toBe(true);
    if (!tulos.ok) return;

    // 1 kWh × 10 snt = 0,10 €, halvin 1 kWh × 2 snt = 0,02 €
    expect(tulos.aikaisin.hintaEuroa).toBeCloseTo(0.1, 10);
    expect(saastoEuroa(tulos)).toBeCloseTo(0.08, 10);
  });

  it("on nolla, kun halvin aika on juuri nyt", () => {
    const jaksot = tunnit([2, 6, 9]);

    const tulos = etsiHalvinAika(jaksot, 1, 1, ALKUHETKI);

    expect(tulos.ok).toBe(true);
    if (!tulos.ok) return;

    expect(saastoEuroa(tulos)).toBeCloseTo(0, 10);
  });
});
