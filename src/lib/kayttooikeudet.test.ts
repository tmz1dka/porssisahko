// Pääsysääntöjen testit. Nämä ovat tärkeimmät testit koko käyttäjänhallinnassa:
// jos sääntö menee väärin, väärä käyttäjä pääsee väärälle sivulle.
import { describe, expect, it } from "vitest";
import {
  kirjautumisenJalkeinenOsoite,
  tarkistaPaasy,
  voikoPoistaaKayttajan,
  voikoPoistaaOmanTilin,
  turvallinenPaluuosoite,
  vaatiiAdminin,
  vaatiiKirjautumisen,
} from "./kayttooikeudet";

describe("vaatiiKirjautumisen", () => {
  it("päästää julkiset sivut läpi", () => {
    expect(vaatiiKirjautumisen("/")).toBe(false);
    expect(vaatiiKirjautumisen("/prices")).toBe(false);
    expect(vaatiiKirjautumisen("/login")).toBe(false);
  });

  it("tunnistaa suojatut sivut ja niiden alasivut", () => {
    expect(vaatiiKirjautumisen("/dashboard")).toBe(true);
    expect(vaatiiKirjautumisen("/devices")).toBe(true);
    expect(vaatiiKirjautumisen("/devices/uusi-laite")).toBe(true);
    expect(vaatiiKirjautumisen("/settings")).toBe(true);
  });

  it("ei sekoita samalla tekstillä alkavaa julkista polkua suojattuun", () => {
    expect(vaatiiKirjautumisen("/dashboardkoe")).toBe(false);
    expect(vaatiiKirjautumisen("/settings-ohje")).toBe(false);
  });
});

describe("vaatiiAdminin", () => {
  it("koskee vain ylläpitosivua", () => {
    expect(vaatiiAdminin("/admin")).toBe(true);
    expect(vaatiiAdminin("/admin/kayttajat")).toBe(true);
    expect(vaatiiAdminin("/dashboard")).toBe(false);
  });
});

describe("tarkistaPaasy", () => {
  it("päästää kirjautumattoman julkiselle sivulle", () => {
    expect(tarkistaPaasy("/prices", null)).toEqual({ sallittu: true });
  });

  it("ohjaa kirjautumattoman kirjautumissivulle", () => {
    expect(tarkistaPaasy("/dashboard", null)).toEqual({
      sallittu: false,
      syy: "kirjautumaton",
      ohjaa: "/login",
    });
  });

  it("päästää tavallisen käyttäjän omille sivuilleen", () => {
    expect(tarkistaPaasy("/dashboard", "USER")).toEqual({ sallittu: true });
    expect(tarkistaPaasy("/settings", "USER")).toEqual({ sallittu: true });
  });

  it("estää tavallisen käyttäjän ylläpitosivulta", () => {
    expect(tarkistaPaasy("/admin", "USER")).toEqual({
      sallittu: false,
      syy: "vaara-rooli",
      ohjaa: "/dashboard",
    });
  });

  it("päästää ylläpitäjän ylläpitosivulle", () => {
    expect(tarkistaPaasy("/admin", "ADMIN")).toEqual({ sallittu: true });
  });

  it("ohjaa kirjautumattoman kirjautumiseen myös ylläpitosivulta", () => {
    // Kirjautumattomalle ei kerrota, että sivu vaatii erityisen roolin.
    expect(tarkistaPaasy("/admin", null)).toEqual({
      sallittu: false,
      syy: "kirjautumaton",
      ohjaa: "/login",
    });
  });
});

describe("turvallinenPaluuosoite", () => {
  it("hyväksyy oman sivuston polun", () => {
    expect(turvallinenPaluuosoite("/devices/uusi")).toBe("/devices/uusi");
  });

  it("hylkää tyhjän arvon", () => {
    expect(turvallinenPaluuosoite(null)).toBeNull();
    expect(turvallinenPaluuosoite("")).toBeNull();
  });

  it("hylkää ulkopuolisen osoitteen", () => {
    expect(turvallinenPaluuosoite("https://huijaus.example")).toBeNull();
    expect(turvallinenPaluuosoite("//huijaus.example")).toBeNull();
    expect(turvallinenPaluuosoite("/\\huijaus.example")).toBeNull();
  });
});

describe("voikoPoistaaOmanTilin", () => {
  it("antaa tavallisen käyttäjän poistaa tilinsä", () => {
    expect(voikoPoistaaOmanTilin("USER", 1)).toBe(true);
  });

  it("estää viimeisen ylläpitäjän poistamisen", () => {
    expect(voikoPoistaaOmanTilin("ADMIN", 1)).toBe(false);
  });

  it("antaa ylläpitäjän poistaa tilinsä, kun ylläpitäjiä on useampi", () => {
    expect(voikoPoistaaOmanTilin("ADMIN", 2)).toBe(true);
  });
});

describe("voikoPoistaaKayttajan", () => {
  // Oletusarvot, joista jokainen testi muuttaa vain tutkittavan asian.
  const perus = {
    poistajanId: "admin-1",
    kohteenId: "kayttaja-2",
    kohteenRooli: "USER" as const,
    yllapitajienMaara: 1,
  };

  it("sallii tavallisen käyttäjän poiston", () => {
    expect(voikoPoistaaKayttajan(perus)).toEqual({ sallittu: true });
  });

  it("estää oman tilin poiston ylläpitosivulta", () => {
    expect(
      voikoPoistaaKayttajan({ ...perus, kohteenId: "admin-1" }),
    ).toEqual({ sallittu: false, syy: "oma-tili" });
  });

  it("estää oman tilin poiston myös silloin, kun ylläpitäjiä on useampi", () => {
    // Tämä kielto ei johdu ylläpitäjien määrästä vaan siitä, että oma tili
    // poistetaan asetussivulla salasanaa vasten.
    expect(
      voikoPoistaaKayttajan({
        ...perus,
        kohteenId: "admin-1",
        kohteenRooli: "ADMIN",
        yllapitajienMaara: 3,
      }),
    ).toEqual({ sallittu: false, syy: "oma-tili" });
  });

  it("estää viimeisen ylläpitäjän poiston", () => {
    expect(
      voikoPoistaaKayttajan({
        ...perus,
        kohteenRooli: "ADMIN",
        yllapitajienMaara: 1,
      }),
    ).toEqual({ sallittu: false, syy: "viimeinen-yllapitaja" });
  });

  it("sallii toisen ylläpitäjän poiston, kun ylläpitäjiä on useampi", () => {
    expect(
      voikoPoistaaKayttajan({
        ...perus,
        kohteenRooli: "ADMIN",
        yllapitajienMaara: 2,
      }),
    ).toEqual({ sallittu: true });
  });

  it("ei päästä läpi, jos ylläpitäjien määrä on jostain syystä nolla", () => {
    // Tämän ei pitäisi olla mahdollista, mutta sääntö on silti kirjoitettu
    // niin, ettei virheellinen luku avaa poistoa.
    expect(
      voikoPoistaaKayttajan({
        ...perus,
        kohteenRooli: "ADMIN",
        yllapitajienMaara: 0,
      }),
    ).toEqual({ sallittu: false, syy: "viimeinen-yllapitaja" });
  });
});

describe("kirjautumisenJalkeinenOsoite", () => {
  it("vie pyydetylle sivulle, kun rooli riittää", () => {
    expect(kirjautumisenJalkeinenOsoite("/devices", "USER")).toBe("/devices");
    expect(kirjautumisenJalkeinenOsoite("/admin", "ADMIN")).toBe("/admin");
  });

  it("vie koontinäkymään, jos pyydetty sivu vaatii ylläpitäjän", () => {
    // Ilman tätä selain tekisi kaksi ohjausta peräkkäin ja osoiterivillä
    // voisi hetken lukea "/admin".
    expect(kirjautumisenJalkeinenOsoite("/admin", "USER")).toBe("/dashboard");
  });

  it("vie koontinäkymään, kun osoitetta ei annettu", () => {
    expect(kirjautumisenJalkeinenOsoite(null, "USER")).toBe("/dashboard");
    expect(kirjautumisenJalkeinenOsoite("", "USER")).toBe("/dashboard");
  });

  it("hylkää ulkopuolisen osoitteen", () => {
    expect(kirjautumisenJalkeinenOsoite("https://paha.example", "USER")).toBe(
      "/dashboard",
    );
    expect(kirjautumisenJalkeinenOsoite("//paha.example", "USER")).toBe(
      "/dashboard",
    );
  });

  it("vie koontinäkymään, kun roolia ei tiedetä", () => {
    expect(kirjautumisenJalkeinenOsoite("/admin", null)).toBe("/dashboard");
  });
});
