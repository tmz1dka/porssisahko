# Pörssisähköoptimoija – loppuraportti

Tietojenkäsittelytieteen projektikurssi (5 op), syksy 2026
Tekijä: tmz1dka

---

## 1. Johdanto

**Mikä ongelma ratkaistaan.** Suomessa myydään yhä enemmän pörssisähköä eli
sähkösopimusta, jossa hinta seuraa sähköpörssin hintaa ja vaihtelee
vuorokauden sisällä. Hinta voi olla aamuyöllä muutaman sentin ja alkuillasta
monikymmenkertainen. Moni kotitalous tietää tämän, mutta ei jaksa laskea
jokaiselle pesukoneelliselle erikseen, milloin se kannattaisi käynnistää.

**Mitä sovellus tekee.** Käyttäjä tallentaa kotitaloutensa laitteet – nimen,
tehon kilowatteina ja yhden käyttökerran keston – ja sovellus kertoo
jokaiselle laitteelle halvimman käynnistysajan, käyttökerran hinnan ja sen,
paljonko siinä säästää verrattuna heti käynnistämiseen.

**Julkinen osoite:** https://porssisahko-pink.vercel.app

**Lähdekoodi:** https://github.com/tmz1dka/porssisahko

Sovelluksen voi kokeilla luomalla tunnuksen. Hintasivun näkee ilman
tunnustakin.

---

## 2. Kurssin vaatimusten täyttyminen

| Vaatimus | Miten toteutettu | Missä koodissa |
|---|---|---|
| 1. Sovellus on julkaistu | Vercel-julkaisu, joka päivittyy automaattisesti `main`-haarasta | `package.json` (`vercel-build`), README:n julkaisuosio |
| 2. Käyttäjänhallinta: rekisteröityminen, kirjautuminen ja roolit | Auth.js, salasanat bcrypt-tiivisteinä, roolit `USER` ja `ADMIN` | `src/lib/auth.ts`, `src/app/register`, `src/app/login`, `src/app/admin` |
| 3. Reititys: useita palvelimella reititettyjä sivuja | Kymmenen sivua Next.js:n App Router -reitityksellä, jokainen oma osoitteensa, lisäksi omat virhesivut | `src/app/**/page.tsx` |
| 4. Versionhallinta, josta historia näkyy | 11 haaraa, 11 pull requestia, 71 committia kahden viikon ajalta | GitHub-repon historia |
| 5. Loppuraportti | Tämä dokumentti | `docs/loppuraportti.md` |

---

## 3. Toiminnallinen kuvaus ja käyttöohje

### 3.1 Etusivu

Etusivu kertoo, mitä sovellus tekee ja kenelle siitä on hyötyä. Sivun näkee
kirjautumatta.

[KUVA: etusivu]

### 3.2 Tunnuksen luominen ja kirjautuminen

Tunnus luodaan sähköpostilla ja salasanalla sivulla `/register`. Salasanan
on oltava vähintään kymmenen merkkiä, ja se kirjoitetaan kahteen kertaan
näppäilyvirheen varalta. Kirjautuminen tapahtuu sivulla `/login`.

[KUVA: rekisteröitymislomake]

### 3.3 Sähkön hinnat

Sivu `/prices` näyttää tämän päivän ja huomisen hinnat pylväskaaviona sekä
päivän halvimman, kalleimman ja keskihinnan. Halvin jakso on korostettu
vihreällä. Sivun näkee kirjautumatta.

Huomisen hinnat julkaistaan iltapäivällä. Ennen sitä sivu kertoo, ettei
huomisen hintoja ole vielä saatavilla, eikä näytä keskeneräisestä datasta
laskettuja lukuja.

[KUVA: hintasivu kaavioineen]

### 3.4 Laitteet

Sivulla `/devices` käyttäjä hallitsee omia laitteitaan. Uusi laite lisätään
sivulla `/devices/new` antamalla nimi, teho kilowatteina ja käyttökerran
kesto tunteina. Teho löytyy yleensä laitteen tyyppikilvestä. Desimaaliluvut
kirjoitetaan pilkulla, kuten suomalainen käyttäjä ne kirjoittaa.

[KUVA: laitelista]
[KUVA: laitteen lisäyslomake]

### 3.5 Koontinäkymä

Sivu `/dashboard` on sovelluksen tärkein näkymä. Se näyttää jokaiselle
laitteelle:

- käynnistysajan, esimerkiksi "Käynnistä huomenna klo 02.15"
- käyttökerran hinnan euroina
- keskihinnan sentteinä kilowattitunnilta
- säästön verrattuna siihen, että laite käynnistettäisiin heti

[KUVA: koontinäkymä laitekortteineen]

### 3.6 Asetukset

Sivulla `/settings` käyttäjä näkee oman tunnuksensa ja voi poistaa tilinsä.
Poisto vaatii salasanan ja erillisen vahvistuksen, koska sitä ei voi
peruuttaa. Tilin mukana poistuvat käyttäjän laitteet.

[KUVA: asetussivu]

### 3.7 Ylläpito

Sivu `/admin` näkyy vain ylläpitäjälle. Se listaa kaikki käyttäjät – roolin,
laitteiden määrän ja liittymispäivän – ja ylläpitäjä voi poistaa käyttäjän.

[KUVA: ylläpitosivu]

---

## 4. Arkkitehtuuri

**Yhdellä lauseella:** selain puhuu vain omalle palvelimelle, ja palvelin
hoitaa kaiken muun – tietokannan ja hintarajapinnan.

```mermaid
flowchart TD
    A[Selain] -->|HTTPS| B[Next.js-palvelin Vercelissä]
    B --> C[(PostgreSQL / Neon)]
    B -->|15 min välimuisti| D[api.porssisahko.net]
    B --> E[Reittisuojaus: src/proxy.ts]
    E --> B
```

**Mitä kaavio tarkoittaa.** Käyttäjän selain lähettää pyynnön sovelluksen
osoitteeseen. Ennen kuin sivua aletaan rakentaa, **reittisuojaus** tarkistaa,
onko käyttäjällä oikeus kyseiselle sivulle. Jos on, palvelin rakentaa sivun
valmiiksi: se hakee tarvittavat tiedot tietokannasta ja hinnat
hintarajapinnasta, ja lähettää selaimelle valmiin sivun.

**Miksi näin.** Selain ei ota yhteyttä tietokantaan eikä hintarajapintaan.
Tällä on kaksi seurausta:

1. **Tietoturva.** Tietokannan osoite ja salasana ovat vain palvelimella.
   Selaimeen lähetetään vain se tieto, jonka käyttäjä saa nähdä.
2. **Nopeus.** Hinnat haetaan rajapinnasta kerran 15 minuutissa, ei kerran
   jokaista kävijää kohden.

Sovellus ei ole yhden sivun sovellus (SPA, single-page application) eli
sovellus, jossa selain rakentaa kaikki näkymät itse. Jokaisella näkymällä on
oma osoitteensa ja palvelin rakentaa sen. Tämä oli myös kurssin vaatimus.

---

## 5. Teknologiavalinnat perusteluineen

| Väline | Versio | Mitä se on ja miksi valittu |
|---|---|---|
| Next.js (App Router) | 16.4.6 | Sovelluskehys, joka hoitaa reitityksen ja sivujen rakentamisen palvelimella. Palvelinpuolen reititys oli kurssin vaatimus, ja Next.js tekee siitä oletuksen. |
| TypeScript | 5.9 | JavaScript, johon on lisätty tyypit eli tieto siitä, millaista dataa muuttujassa saa olla. Kääntäjä löytää virheen ennen ajoa. |
| React | 19.3 | Käyttöliittymäkirjasto, jonka päälle Next.js rakentuu. |
| Tailwind CSS | 4.1 | Tyylit kirjoitetaan valmiina luokkina suoraan merkkaukseen. Nopea tapa saada yhtenäinen ulkoasu ilman erillisiä tyylitiedostoja. |
| Auth.js (next-auth) | 5.0.0-beta.32 | Kirjautumisen hoitava kirjasto. Versio 5 on ainoa, joka tukee App Routeria. |
| bcryptjs | 3.0 | Salasanojen tiivistäminen. Hidas tahallaan, mikä vaikeuttaa salasanojen arvaamista. |
| PostgreSQL (Neon) | – | Tietokanta. Neon tarjoaa ilmaisen pilvitietokannan, joka toimii Vercelin kanssa. |
| Prisma | 7.10 | Yhdistää tietokannan taulut ja koodin tyypit. Väärin kirjoitettu kentän nimi huomataan käännöksessä. |
| Zod | 4.6 | Syötteiden tarkistus. Samat säännöt toimivat sekä lomakkeella että palvelimella. |
| Recharts | 3.11 | Hintakaavio. Valmis kirjasto riitti, koska kaavio on yksinkertainen pylväskaavio. |
| Vitest | 5.1 | Yksikkötestien ajaminen. Nopea ja ymmärtää TypeScriptiä suoraan. |
| GitHub Actions | – | Automaattiset tarkistukset jokaisessa pull requestissa. |
| Vercel | – | Julkaisualusta. Tehty Next.js:ää varten, joten julkaisu on yksinkertainen. |

**Mitä tietoisesti jätettiin pois.** Auth.js:n Prisma-adapteria ei otettu
käyttöön. Se on tarkoitettu tilanteisiin, joissa istunnot tallennetaan
tietokantaan tai kirjaudutaan ulkopuolisella tunnuksella (esimerkiksi
Google). Tässä sovelluksessa kirjaudutaan sähköpostilla ja salasanalla,
jolloin istunto on evästeessä eikä adapteria tarvita.

---

## 6. Tietomalli

```mermaid
erDiagram
    User ||--o{ Device : "omistaa"
    User {
        string id PK
        string email UK
        string passwordHash
        Role   role
        DateTime createdAt
        DateTime updatedAt
    }
    Device {
        string id PK
        string name
        float  powerKw
        float  durationHours
        string userId FK
        DateTime createdAt
        DateTime updatedAt
    }
```

**User eli käyttäjä.** Sähköposti on uniikki, eli samaa osoitetta ei voi
rekisteröidä kahdesti. Osoite tallennetaan pieninä kirjaimina, jotta
"Maija@..." ja "maija@..." eivät ole kaksi eri tiliä.

Salasanaa **ei tallenneta luettavassa muodossa**. Kentän nimi on
`passwordHash` eikä `password`, koska nimi kertoo, mitä kenttä oikeasti
sisältää: bcrypt-tiivisteen, josta alkuperäistä salasanaa ei voi laskea
takaisin.

Rooli on oma tyyppinsä (`USER` tai `ADMIN`), ei vapaa teksti. Näin
kirjoitusvirhe, kuten "admin" pienellä, ei voi antaa vääriä oikeuksia.

**Device eli laite.** Teho ja kesto ovat liukulukuja, koska ne ovat käyttäjän
arvioita laitteen kyljestä, eivät rahasummia. Laite kuuluu aina täsmälleen
yhdelle käyttäjälle.

Laitteen ja käyttäjän välisessä suhteessa on sääntö `onDelete: Cascade`:
kun käyttäjä poistetaan, tietokanta poistaa samalla hänen laitteensa. Sääntö
on tietokannassa eikä sovelluksen koodissa, joten orpoja laitteita ei voi
jäädä silloinkaan, jos poisto tehtäisiin jostain muualta.

Taulussa on lisäksi hakemisto `userId`-kentälle. Se nopeuttaa kyselyä "hae
tämän käyttäjän laitteet", joka on sovelluksen yleisin haku.

---

## 7. Reitit ja käyttöoikeudet

| Reitti | Mitä sivulla tehdään | Kuka pääsee |
|---|---|---|
| `/` | Esittely: mitä sovellus tekee | Kaikki |
| `/prices` | Tämän päivän ja huomisen hinnat kaaviona | Kaikki |
| `/register` | Tunnuksen luominen | Kaikki |
| `/login` | Kirjautuminen | Kaikki |
| `/dashboard` | Laitteiden halvimmat käyttöajat | Kirjautuneet |
| `/devices` | Omien laitteiden lista | Kirjautuneet |
| `/devices/new` | Uuden laitteen lisäys | Kirjautuneet |
| `/devices/[id]` | Laitteen muokkaus | Kirjautuneet, vain oma laite |
| `/settings` | Oma tunnus ja tilin poisto | Kirjautuneet |
| `/admin` | Käyttäjälista ja käyttäjän poisto | Vain `ADMIN` |
| 404-sivu | Osoitetta ei ole | Kaikki |

Osoite `/devices/[id]` sisältää laitteen tunnisteen. Tunnisteen voi vaihtaa
osoiteriviltä, joten sivu hakee laitteen aina ehdolla "tämä tunniste **ja**
tämä omistaja". Toisen käyttäjän laite ei siis löydy, ja sivu näyttää saman
404-virheen kuin kokonaan olematon laite. Tämä on tarkoituksellista: eri
virheilmoituksesta voisi päätellä, että laite on olemassa mutta kuuluu
jollekin muulle.

---

## 8. Käyttäjänhallinta ja tietoturva

### 8.1 Salasanat

Salasanaa ei tallenneta koskaan luettavassa muodossa. Siitä lasketaan
**bcrypt-tiiviste** eli merkkijono, josta alkuperäistä salasanaa ei voi
laskea takaisin. Kirjautumisessa annettu salasana tiivistetään uudelleen ja
tiivisteitä verrataan.

bcrypt on tahallaan hidas. Hitaus on tässä hyvä asia: jos tietokanta joskus
vuotaisi, salasanojen arvaaminen läpikäymällä olisi erittäin hidasta.
Kierrosmääräksi on asetettu 12.

### 8.2 Istunto

**Istunto** eli tieto siitä, kuka on kirjautuneena, tallennetaan selaimen
evästeeseen allekirjoitettuna. Allekirjoitus tehdään palvelimen salaisella
avaimella (`AUTH_SECRET`), joten evästettä ei voi muokata itse ja esiintyä
toisena käyttäjänä.

### 8.3 Pääsynhallinta kahdessa kohdassa

Suojaus tehdään kahdesti, ei kerran:

1. **Reittisuojaus** (`src/proxy.ts`) tarkistaa oikeuden ennen kuin sivua
   aletaan edes rakentaa. Kirjautumaton ohjataan kirjautumissivulle,
   väärällä roolilla oleva koontinäkymään.
2. **Sivu itse** tarkistaa oikeuden uudelleen palvelimella
   (`src/lib/istunto.ts`).

Miksi kahdesti? Kohdan 1 polkulistaan jää helposti uusi sivu lisäämättä, ja
silloin sivu itse estää pääsyn. Lisäksi lomakkeiden palvelintoimintoja voi
kutsua suoraan avaamatta sivua, joten pelkkä sivun suojaus ei riittäisi.

Säännöt siitä, kuka pääsee minne, ovat puhtaina funktioina tiedostossa
`src/lib/kayttooikeudet.ts`. **Puhdas funktio** tarkoittaa funktiota, joka
antaa samoilla syötteillä aina saman vastauksen eikä koske mihinkään
ulkopuoliseen. Siksi säännöt voidaan testata ilman selainta ja tietokantaa,
ja sama päätös tehdään joka paikassa samalla tavalla.

### 8.4 Kuusi tietoisesti tehtyä tietoturvaratkaisua

**1. Ylläpitäjän rooli luetaan tietokannasta, ei istunnosta.** Tämä löytyi
testaamalla: poistin ylläpito-oikeuden tietokannasta, mutta pääsin yhä
ylläpitosivulle, koska vanha rooli luki selaimen evästeessä. Nyt rooli
tarkistetaan tietokannasta jokaisella ylläpitosivun latauksella. Se on yksi
kysely sivulatausta kohden – pieni hinta siitä, että oikeuden poisto
vaikuttaa heti.

**2. Kirjautumisen virheilmoitus on sama** väärästä sähköpostista ja
väärästä salasanasta. Muuten ulkopuolinen voisi kokeilla osoitteita ja
päätellä vastauksista, kenellä on tunnus palvelussa.

**3. Vastaus kestää yhtä kauan** silloinkin, kun sähköpostia ei ole
olemassa: salasanaa verrataan valetiivisteeseen. Ilman tätä vastausajasta
voisi päätellä saman asian kuin kohdasta 2.

**4. Paluuosoite tarkistetaan.** Kirjautumissivun osoitteessa kulkee tieto
siitä, minne käyttäjä oli menossa. Hyväksytään vain oman sivuston sisäinen
polku. Muuten osoitteeseen voisi liittää ulkopuolisen sivuston, ja
kirjautunut käyttäjä ohjautuisi sinne – esimerkiksi kirjautumissivun
näköiselle huijaussivulle.

**5. Omistajuus on osa kyselyä, ei erillinen tarkistus.** Laitteen muokkaus
ja poisto tehdään kyselyllä, jossa ehtona on sekä laitteen tunniste että
omistajan tunniste. Jos laite kuuluu toiselle, kysely ei muuta yhtään riviä.
Erillinen "tarkista ensin, muuta sitten" -rakenne voisi unohtua jostakin
kohdasta; kyselyn ehto ei unohdu.

**6. Lomakkeiden piilokenttiin ei luoteta.** Ne voi muuttaa selaimessa kuka
tahansa. Palvelin hakee kohteen itse ja päättää säännöt itse. Tämä
testattiin käytännössä, ks. luku 11.

### 8.5 Syötteiden tarkistus

Kaikki käyttäjän syöttämät tiedot tarkistetaan **palvelimella**, ei
pelkästään lomakkeella. Selaimen tarkistukset voi ohittaa, palvelimen ei.
Säännöt ovat yhdessä tiedostossa (`src/lib/validointi.ts`) ja niille on
yksikkötestit.

Esimerkki harkitusta rajasta: laitteen tehon yläraja on 50 kW. Se ei ole
tekninen pakko vaan virheen esto – ilman rajaa käyttäjä voisi kirjoittaa
tehon vahingossa watteina (2000) ja saada tuhatkertaisen hinnan uskomatta
sen olevan virhe.

### 8.6 Salaisuuksien säilytys

Tietokannan osoite, `AUTH_SECRET` ja ylläpitäjän alkusalasana ovat
ympäristömuuttujia. Ne ovat paikallisesti tiedostossa `.env`, **jota ei
koskaan viedä versionhallintaan**, ja julkaisussa Vercelin omassa
asetusnäkymässä. Repossa on vain `.env.example`, jossa on muuttujien nimet
ja selitykset mutta ei arvoja.

---

## 9. Hintarajapinta ja välimuisti

**Mistä hinnat tulevat.** Hinnat haetaan avoimesta rajapinnasta
`api.porssisahko.net`. Rajapinta antaa noin 48 tunnin hinnat sentteinä
kilowattitunnilta, arvonlisävero mukaan luettuna.

Rajapinnasta käytetään kahta versiota:

| Versio | Jakson pituus | Rooli |
|---|---|---|
| v2 | 15 minuuttia | Ensisijainen |
| v1 | 60 minuuttia | Varalla, jos v2 ei vastaa |

Sähkön hinnoittelu siirtyi vuonna 2025 varttitaseeseen eli 15 minuutin
jaksoihin, joten v2 on tarkempi. Jos se ei vastaa, sovellus kokeilee
tuntidataa. Tuntidatalla sovellus toimii yhtä lailla, koska laskenta ei
oleta jakson pituutta.

**Välimuisti eli tallennettu kopio hinnoista**, jotta niitä ei tarvitse
hakea joka kerta uudelleen. Hinnat haetaan enintään kerran 15 minuutissa.
Perustelu: hinnat eivät muutu useammin, joten tiheämpi haku vain kuormittaisi
maksutonta rajapintaa ja hidastaisi sivua.

**Virheet palautetaan arvona, ei heitetä poikkeuksena.** Hakufunktio
palauttaa joko hinnat tai virheen syyn. Näin jokainen sivu joutuu
miettimään, mitä se tekee, jos hintoja ei saada – eikä virhe voi vahingossa
kaataa koko sivua. Haussa on myös 8 sekunnin aikakatkaisu, jottei sivu jää
odottamaan hidasta rajapintaa loputtomiin.

**Vastaus tarkistetaan Zodilla.** Ulkopuolisen rajapinnan vastaukseen ei
luoteta sellaisenaan: jos kenttä puuttuu tai on väärän tyyppinen, se
havaitaan heti eikä vasta laskennassa oudon tuloksen muodossa.

**Aikavyöhyke.** Kaikki kellonajat näytetään Suomen aikaa
(`Europe/Helsinki`). Tämä on tärkeää kellonsiirron päivinä, jolloin
vuorokaudessa on 23 tai 25 tuntia. Siksi "päivä on kokonaan saatavilla"
-tarkistus vaatii vähintään 20 tunnin kattavuuden eikä tasan 24:ää.

---

## 10. Halvimman käyttöajan laskenta

Tämä on sovelluksen ydin.

### 10.1 Toimintaperiaate esimerkin avulla

Oletetaan pyykinpesukone, teho 2 kW, kesto 2 tuntia, ja neljä tunnin
hintajaksoa:

| Kello | Hinta (snt/kWh) |
|---|---|
| 00–01 | 10 |
| 01–02 | 4 |
| 02–03 | 2 |
| 03–04 | 8 |

Laskenta kokeilee jokaista mahdollista aloitushetkeä vuorotellen:

| Aloitus | Laskutoimitus | Hinta |
|---|---|---|
| 00.00 | 2 kWh × 10 snt + 2 kWh × 4 snt | 0,28 € |
| 01.00 | 2 kWh × 4 snt + 2 kWh × 2 snt | 0,12 € |
| 02.00 | 2 kWh × 2 snt + 2 kWh × 8 snt | 0,20 € |

Halvin on siis aloitus klo 01.00 ja hinta 0,12 €. Heti käynnistettynä hinta
olisi 0,28 €, joten säästö on 0,16 €.

**Hinta lasketaan jakso kerrallaan, ei keskiarvona.** Tämä on tärkeää:
keskiarvo antaisi saman tuloksen vain, jos kaikki jaksot ovat yhtä pitkiä ja
käyttökerta osuu tarkalleen jaksojen rajoille.

**Viimeisestä jaksosta otetaan vain tarvittava osa.** Jos käyttökerta kestää
1,5 tuntia, ensimmäinen tunti käytetään kokonaan ja toisesta puolet. Juuri
tämän ansiosta sama koodi toimii sekä 15 minuutin että 60 minuutin datalle –
jakson pituutta ei oleteta missään vakioksi.

**Aloitusajat ovat hintajaksojen rajoja.** Tämä on tietoinen
yksinkertaistus. Hinta ei muutu jakson sisällä, joten jakson keskeltä
aloittaminen ei voisi tuottaa halvempaa tulosta, ja "käynnistä klo 02.15" on
käyttäjälle selkeämpi ohje kuin "klo 02.07".

### 10.2 Nopeus

Olkoon `n` hintajaksojen määrä ja `k` se, montako jaksoa yksi käyttökerta
kattaa. Jokaiselle aloituskohdalle käydään läpi enintään `k` jaksoa, joten
aikavaativuus on **O(n · k)**.

Käytännössä `n` on enintään 192 (48 tuntia 15 minuutin jaksoina) ja `k`
muutamia kymmeniä, joten laskenta on muutama tuhat kertolaskua ja kestää
alle millisekunnin. Monimutkaisemmalle algoritmille ei ollut tarvetta;
yksinkertainen koodi, joka on helppo todeta oikeaksi, on tässä arvokkaampi.

### 10.3 Reunatapaukset

| Tilanne | Mitä tapahtuu | Miksi näin |
|---|---|---|
| Hintadata loppuu kesken käyttökerran | Ajankohtaa ei ehdoteta | Arvausta ei saa näyttää hintana |
| Käyttökerta ei mahdu jäljellä olevaan aikaan | Kerrotaan käyttäjälle | Esim. 5 tunnin käyttö, kun dataa on 2 tuntia |
| Hintadatassa aukko | Käyttöä ei suunnitella aukon yli | Aukon hinta ei ole tiedossa |
| Negatiivinen hinta | Käsitellään oikeana arvona | Negatiivisia hintoja esiintyy aidosti |
| Halvin aika on jo mennyt | Menneitä ajankohtia ei ehdoteta | Ohje olisi hyödytön |
| Huomisen hintoja ei ole vielä | Lasketaan sillä datalla, joka on | Hinnat julkaistaan vasta iltapäivällä |
| Hintojen haku epäonnistuu | Laitteet näkyvät, laskennan tilalla virheilmoitus | Osittainen sivu on parempi kuin kaatunut sivu |

**Nykyhetki annetaan funktiolle parametrina**, eikä funktio lue kelloa itse.
Ilman tätä testit antaisivat eri tuloksen joka ajokerralla, eikä menneen
ajan käsittelyä voisi testata lainkaan.

---

## 11. Testaus

Testaus tehtiin kahdella tavalla: automaattisilla yksikkötesteillä ja
käsin selaimessa. Kumpikin löysi sellaista, mitä toinen ei olisi löytänyt.

### 11.1 Yksikkötestit

**Yksikkötesti** tarkoittaa automaattista testiä, joka kokeilee yhtä
funktiota tunnetuilla syötteillä ja tarkistaa vastauksen. Testejä on 85
kappaletta viidessä tiedostossa, ja ne ajetaan komennolla `npm test`.

| Tiedosto | Testejä | Mitä testataan |
|---|---|---|
| `src/lib/kayttooikeudet.test.ts` | 27 | Kuka pääsee millekin sivulle, poiston kiellot, paluuosoitteen turvallisuus |
| `src/lib/hintajaksot.test.ts` | 20 | Aikavyöhyke, päivän rajat, tilastot, datan kattavuus |
| `src/lib/validointi.test.ts` | 20 | Sähköposti, salasana, laitteen nimi, teho ja kesto |
| `src/lib/optimointi.test.ts` | 12 | Halvimman ajan laskenta ja sen reunatapaukset |
| `src/lib/hinta.test.ts` | 6 | Kulutuksen ja hinnan peruslaskenta |

Testaus kohdistuu tarkoituksella **puhtaisiin funktioihin**. Juuri ne
sisältävät päätökset, joissa virhe olisi vakava: kuka pääsee minne ja mikä
on halvin aika. Niiden testaaminen ei vaadi selainta eikä tietokantaa, joten
testit ovat nopeita (alle sekunti) ja luotettavia.

### 11.2 Laskennan varmistaminen riippumattomalla toteutuksella

Yksikkötestit voivat olla väärässä samalla tavalla kuin koodi: jos
ymmärsin laskennan väärin, kirjoitan todennäköisesti myös testin väärin.
Siksi laskenta varmistettiin toisella tavalla.

Kirjoitin erillisen laskennan, joka ei käytä sovelluksen koodia lainkaan, ja
ajoin molemmat samalla oikealla hintadatalla:

| Laite | Sovellus | Riippumaton laskenta |
|---|---|---|
| Pyykinpesukone 2 kW / 2 h | 02.15–04.15, 0,59 € | 02.15–04.15, 0,59 € |
| Astianpesukone 1,2 kW / 2,5 h | 01.45–04.15, 0,44 € | 01.45–04.15, 0,44 € |

Myös vertailuluvut (heti käynnistettynä ja kalleimpaan aikaan) täsmäsivät
sentilleen.

### 11.3 Käsin tehty testaus selaimessa

Jokainen vaihe testattiin selaimessa sekä tietokoneen että puhelimen
levyisellä näytöllä, ja yhdistämisen jälkeen vielä julkaistussa versiossa.

Tärkeimmät tietoturvatestit:

| Testi | Tulos |
|---|---|
| Toisen käyttäjän laitteen avaaminen osoiterivin kautta | 404, ei näy |
| Toisen käyttäjän laitteen poisto suoralla pyynnöllä | 0 riviä muuttui |
| Tavallinen tunnus ylläpitosivulle | Ohjataan koontinäkymään |
| Ylläpito-oikeus poistettu kesken istunnon | Pääsy katkesi heti |
| Poistolomakkeen piilokenttä vaihdettu omaksi tunnisteeksi | Palvelin esti, mitään ei poistettu |

Viimeinen testi tehtiin sekä paikallisesti että julkaistussa versiossa. Siinä
poistolomakkeen piilokentän arvo vaihdettiin selaimen kehitystyökaluilla
ylläpitäjän omaksi tunnisteeksi ja lomake lähetettiin ohi painikkeen, jolloin
myös selaimen vahvistus ohittui. Palvelin kieltäytyi poistosta.

Virhesivu testattiin lisäämällä väliaikainen sivu, joka kaatuu tahallaan.
Sivu näytti suomenkielisen ilmoituksen, palvelin vastasi koodilla 500, ja
lokiin kirjattu virheen tunniste oli sama kuin sivulla näkynyt. Väliaikainen
sivu poistettiin heti.

### 11.4 Mitä testaus löysi

Nämä virheet löytyivät testaamalla, eivät koodia lukemalla:

1. **Ylläpito-oikeuden poisto ei vaikuttanut heti** (aito tietoturva-aukko).
   Rooli luki selaimen evästeessä. Korjattu lukemalla rooli tietokannasta.
2. **"Huomenna" näytti harhaanjohtavat tilastot.** Rajapinnan 48 tunnin
   ikkuna ulottui keskiyön yli, joten huomiselle osui neljä varttia ja sivu
   kertoi niistä "halvimman hinnan". Korjattu vaatimalla päivältä vähintään
   20 tunnin kattavuus.
3. **Lomakkeen kentät tyhjenivät virheen jälkeen.** Yhdestä näppäilyvirheestä
   seurasi koko lomakkeen täyttäminen uudelleen. Korjattu palauttamalla
   käyttäjän kirjoittamat arvot takaisin lomakkeelle.
4. **Hintakaavio oli lukukelvoton puhelimella.** 96 aikaleimaa meni
   päällekkäin. Korjattu näyttämällä vain joka neljäs tasatunti.

---

## 12. Julkaisu ja automaattiset tarkistukset (CI/CD)

### 12.1 Automaattiset tarkistukset

**CI** (continuous integration, jatkuva integraatio) tarkoittaa sitä, että
palvelin tarkistaa koodin automaattisesti jokaisen muutoksen yhteydessä.
Tarkistukset ajetaan GitHub Actionsilla jokaisessa pull requestissa ja
jokaisessa `main`-haaran muutoksessa:

1. `npm ci` – asentaa riippuvuudet täsmälleen lukitun version mukaan
2. `npm run lint` – tarkistaa koodin tyylisäännöt
3. `npm run build` – kääntää sovelluksen
4. `npm run typecheck` – tarkistaa tyypit
5. `npm test` – ajaa yksikkötestit

Järjestys on harkittu: **käännös ajetaan ennen tyyppitarkistusta**, koska
käännös luo reittien tyypit. Toisin päin tyyppitarkistus epäonnistuisi.

CI löysi yhden oikean virheen: tietokantayhteys muodostettiin heti tiedoston
latautuessa, jolloin käännös kaatui ilman tietokannan osoitetta. Korjaus oli
muodostaa yhteys vasta ensimmäisellä käyttökerralla. Virhe ei olisi näkynyt
omalla koneella, jossa osoite on aina olemassa.

### 12.2 Julkaisu

Julkaisu tapahtuu Vercelissä automaattisesti, kun `main`-haara muuttuu.
Julkaisukomento on `prisma migrate deploy && next build`, eli
**tietokantamuutokset ajetaan ennen käännöstä**. Näin julkaistu versio ei voi
odottaa tietokannalta rakennetta, jota siellä ei vielä ole.

Jokaisesta pull requestista syntyy lisäksi oma esikatseluosoitteensa, jossa
muutoksen voi nähdä ennen yhdistämistä.

**Opittu asia:** Vercelin "Redeploy" käyttää alkuperäisen julkaisun
ympäristömuuttujia. Uusi muuttuja vaikuttaa vasta uudesta commitista tehtyyn
julkaisuun. Kaksi julkaisua kaatui tähän ennen kuin syy selvisi.

---

## 13. Versionhallinta ja kehityshistoria

Työ tehtiin kahden viikon aikana vaihe kerrallaan. Jokainen vaihe on oma
haaransa, joka yhdistettiin `main`-haaraan pull requestilla. Commiteja on
71 ja pull requesteja 11.

| # | Vaihe | Haara | PR | Yhdistetty | Committeja |
|---|---|---|---|---|---|
| 1 | Suunnitteludokumentti | `docs/suunnitelma` | #1 | 15.11. | 3 |
| 2 | Projektipohja | `feature/setup` | #2 | 15.11. | 5 |
| 3 | CI ja julkaisu | `feature/ci-deploy` | #3 | 16.11. | 6 |
| 4 | Tietokanta | `feature/database` | #4 | 16.11. | 6 |
| 5 | Kirjautuminen | `feature/auth` | #5 | 18.11. | 8 |
| 6 | Roolit ja suojatut reitit | `feature/auth-roles` | #6 | 20.11. | 8 |
| 7 | Hintadata ja hintasivu | `feature/prices` | #7 | 20.11. | 5 |
| 8 | Laitteet | `feature/devices` | #8 | 24.11. | 7 |
| 9 | Halvimman ajan laskenta | `feature/optimizer` | #9 | 29.11. | 3 |
| 10 | Ylläpito | `feature/admin` | #10 | 29.11. | 4 |
| 11 | Viimeistely | `feature/polish` | #11 | 29.11. | 4 |
| 12 | Loppuraportti | `docs/loppuraportti` | #12 | kesken | – |

Commit-viestit noudattavat Conventional Commits -käytäntöä, jossa viestin
alussa on muutoksen laji: `feat:` uusi ominaisuus, `fix:` korjaus, `docs:`
dokumentaatio, `test:` testit, `chore:` muu ylläpito.

**Historiaa ei ole siistitty jälkikäteen.** Se näyttää työn sellaisena kuin
se eteni, myös korjaukset ja ne kohdat, joissa jokin meni ensin väärin.
Esimerkiksi yhteen committiin (`2c38d55`) päätyi kaksi erillistä loogista
muutosta. Huomasin sen jälkikäteen, mutta en muuttanut historiaa, koska
historian kuuluu vastata oikeaa työtä.

Keskeisiä commiteja:

| Commit | Merkitys |
|---|---|
| `9ae3cca` | Halvimman käyttöajan laskenta ja sen yksikkötestit – sovelluksen ydin |
| `ba3f732` | Ylläpitäjän roolin luku tietokannasta – korjasi aidon tietoturva-aukon |
| `1d7c422` | Lomakkeen arvot säilyvät virheen jälkeen |
| `945a267` | Kirjautumisen jälkeinen ohjaus valitaan heti roolin mukaan |

---

## 14. Tunnetut puutteet ja rajoitukset

Nämä ovat tiedossa olevia rajoituksia, eivät yllätyksiä:

1. **Hinta on vain pörssihinnan osuus.** Laskelmasta puuttuvat sähkönsiirto
   ja sähköyhtiön marginaali. Säästön suuruus on silti oikein, koska
   puuttuvat osat ovat samat kellonajasta riippumatta. Kokonaishinta on
   todellisuudessa suurempi kuin sovellus näyttää.
2. **Laite oletetaan tasatehoiseksi.** Oikea pesukone käyttää eniten
   sähköä veden lämmityksen aikana. Tarkempi malli vaatisi laitekohtaisen
   kulutuskäyrän, jota tavallinen käyttäjä ei tiedä.
3. **Ei toistuvia ajastuksia.** Sovellus kertoo halvimman ajan, mutta ei
   muista valintaa eikä muistuta siitä myöhemmin.
4. **Käynnistysaika on aina hintajakson alku.** Tietoinen yksinkertaistus,
   perusteltu luvussa 10.
5. **Ylläpitäjä ei voi muuttaa käyttäjän roolia käyttöliittymästä.** Uusia
   ylläpitäjiä lisätään tällä hetkellä vain tietokannan kautta.
6. **Kehitysaikainen haavoittuvuus.** `npm audit` ilmoittaa kolmesta
   korkean tason haavoittuvuudesta, jotka tulevat Prisman kehitystyökalun
   riippuvuudesta. Ainoa tarjottu korjaus olisi Prisman suuri versiolasku,
   joka rikkoisi projektin. Haavoittuvuus ei koske julkaistua sovellusta,
   vaan ainoastaan kehitystyökalua omalla koneella.
7. **Yksi tietokanta kehitykselle ja tuotannolle.** Opiskelijaprojektissa
   tämä on käytännöllistä, mutta oikeassa palvelussa nämä pitäisi erottaa.

---

## 15. Jatkokehitys

### 15.1 Oma hintaennustemalli

**Mitä.** Arvio huomisen hinnoista jo ennen kuin ne julkaistaan
iltapäivällä.

**Miksi.** Tällä hetkellä aamulla ei voi suunnitella illan pesukonetta,
koska huomisen hinnat puuttuvat. Tämä on sovelluksen selvin käytännön
puute.

**Miten.** Erillinen Python-palvelu, joka opetetaan historiallisilla
hinnoilla ja säädatalla (tuulennopeus, lämpötila, auringonpaiste –
tuulivoiman määrä on Suomessa hinnan tärkein yksittäinen selittäjä).
Mallina aluksi gradient boosting (scikit-learn), joka toimii hyvin
taulukkomuotoisella datalla ja on helppo selittää. Palvelu tarjoaisi
ennusteen rajapintana, jota Next.js-sovellus kutsuisi samalla tavalla kuin
nykyistä hintarajapintaa. Ennuste näytettäisiin selvästi erotettuna
varmasta hinnasta, esimerkiksi katkoviivalla ja merkinnällä "arvio".

### 15.2 Ilmoitukset halvimman ajan lähestyessä

**Mitä.** Sähköposti tai puhelimen ilmoitus esimerkiksi 15 minuuttia ennen
halvinta aikaa.

**Miksi.** Tieto halvimmasta ajasta on hyödytön, jos sen unohtaa.

**Miten.** Ajastettu tehtävä (Vercel Cron) tarkistaisi tunnin välein
tulevat halvimmat ajat ja lähettäisi ilmoitukset. Sähköpostiin esimerkiksi
Resend, selainilmoituksiin Web Push -rajapinta. Tietomalliin tarvittaisiin
taulu lähetetyistä ilmoituksista, jottei samaa ilmoitusta lähetetä kahdesti.

### 15.3 Marginaali ja siirtomaksut mukaan laskentaan

**Mitä.** Käyttäjä syöttäisi asetuksiin oman sopimuksensa marginaalin
(snt/kWh) ja siirtomaksunsa, myös mahdollisen yö- ja päivätariffin.

**Miksi.** Silloin sovellus näyttäisi todellisen hinnan eikä vain
pörssihinnan osuutta. Yösähkötariffi voi myös muuttaa sitä, mikä aika on
oikeasti halvin.

**Miten.** `User`-tauluun kentät marginaalille ja siirtohinnoille.
Laskentafunktio saisi ne parametreina – se on jo nyt puhdas funktio, joten
muutos olisi pieni eivätkä nykyiset testit rikkoutuisi.

### 15.4 Toistuvat ajastukset ja kalenteri

**Mitä.** "Pyykki joka tiistai" ja halvimman ajan vienti kalenteriin.

**Miksi.** Kotitalouden arki on toistuvaa, ja kalenterimerkintä on
luonteva muistutus.

**Miten.** Uusi taulu toistuville ajoille (viikonpäivä, aikaikkuna,
laite). Kalenteriin vienti ICS-tiedostona, joka toimii kaikissa
kalenteriohjelmissa ilman erillistä integraatiota.

### 15.5 Integraatio älykotiin

**Mitä.** Laite käynnistyisi itse halvimpaan aikaan.

**Miksi.** Tämä poistaisi viimeisenkin manuaalisen vaiheen.

**Miten.** Home Assistant -lisäosa tai suora ohjaus älypistorasiaan.
Sovellus tarjoaisi rajapinnan, josta älykoti kysyy halvimman ajan.
Turvallisuussyistä ohjaus rajattaisiin laitteisiin, jotka voi turvallisesti
käynnistää ilman valvontaa – pesukone kyllä, liesi ei.

### 15.6 Mobiilisovellusmainen käyttö (PWA)

**Mitä.** Sovelluksen voisi lisätä puhelimen aloitusnäytölle ja se avautuisi
kuin sovellus.

**Miksi.** Sovellusta käytetään luontevimmin puhelimella keittiössä.

**Miten.** Manifest-tiedosto ja service worker eli taustaskripti, joka
tallentaa sivut välimuistiin. Käyttöliittymä on jo tehty toimimaan puhelimen
levyisellä näytöllä, joten työ olisi pieni.

---

## 16. Pohdinta

### 16.1 Mitä opin

**Testaaminen kannattaa kohdistaa päätöksiin.** Testit kirjoitettiin
puhtaille funktioille: pääsysäännöille ja halvimman ajan laskennalle. Juuri
niissä virhe olisi vakava, ja juuri ne on helppo testata. Käyttöliittymän
testaaminen automaattisesti olisi vienyt moninkertaisen ajan ja tuottanut
vähemmän varmuutta.

**Oma testi voi olla väärässä samalla tavalla kuin koodi.** Tämän takia
laskenta varmistettiin erillisellä toteutuksella, joka ei käyttänyt
sovelluksen koodia. Se oli työn hyödyllisin yksittäinen tarkistus.

**Tietoturvaa ei voi päätellä lukemalla.** Vakavin löydetty virhe – vanha
rooli jäi voimaan evästeeseen – löytyi vasta, kun oikeus poistettiin
oikeasti ja sivua yritettiin uudelleen. Koodi näytti lukemalla täysin
oikealta.

**Sama sääntö kahteen kertaan ei ole turhaa työtä.** Pääsy tarkistetaan sekä
ennen sivun rakentamista että sivulla itsellään. Jälkimmäinen on se, joka
oikeasti estää väärinkäytön, koska palvelintoimintoja voi kutsua avaamatta
sivua.

### 16.2 Mikä onnistui

- Laskenta toimii oikein myös reunatapauksissa, ja se on todennettu
  riippumattomasti.
- Automaattiset tarkistukset olivat käytössä jo kolmannesta vaiheesta
  alkaen, ja ne löysivät oikean virheen.
- Työ eteni pienissä paloissa, joten kehityshistoriasta näkee, mitä tehtiin
  ja missä järjestyksessä.

### 16.3 Mikä oli vaikeaa

**Kirjastojen tuoreet versiot.** Next.js 16 on uudelleennimennyt
reittisuojauksen tiedoston, Prisma 7 vaatii erillisen tietokanta-ajurin, ja
Auth.js:n versio 5 on vielä beta-vaiheessa. Jokainen näistä vei aikaa, koska
verkosta löytyvät ohjeet koskivat vanhempia versioita.

**Aikavyöhykkeet ja vuorokauden rajat.** "Tämän päivän hinnat" on
yllättävän monimutkainen käsite, kun rajapinta antaa 48 tunnin liukuvan
ikkunan ja kellonsiirron päivinä vuorokaudessa on 23 tai 25 tuntia.

**Ympäristömuuttujat julkaisussa.** Kaksi julkaisua kaatui, ennen kuin
selvisi, että Vercelin uudelleenjulkaisu käyttää vanhoja muuttujia.

### 16.4 Ajankäyttö

Työ tehtiin 15.–29.11.2026 kahdentoista vaiheen jaksoissa. Aikataulu venyi
alkuperäisestä muutamalla päivällä: vaiheet 1–7 pysyivät suunnitellussa
tahdissa, mutta vaiheet 8–11 siirtyivät viikolla eteenpäin. Suurin syy oli
se, että kirjastojen tuoreet versiot vaativat selvittelyä, jota
suunnitelmassa ei ollut varattu.

Työmäärä jakautui karkeasti näin:

| Osa-alue | Osuus |
|---|---|
| Käyttäjänhallinta ja tietoturva (vaiheet 5, 6, 10) | noin kolmannes |
| Hintadata ja laskenta (vaiheet 7, 9) | noin neljännes |
| Pohjatyöt: projektipohja, CI, tietokanta (vaiheet 2–4) | noin viidennes |
| Laitteet, viimeistely ja dokumentaatio | loput |

Käyttäjänhallinta vei selvästi eniten aikaa. Se on myös se osa, jossa virhe
olisi vakavin, joten jako tuntuu jälkikäteen oikealta.

---

## 17. Lähteet

**Dokumentaatio**

- Next.js -dokumentaatio: https://nextjs.org/docs
- Auth.js -dokumentaatio: https://authjs.dev
- Prisma-dokumentaatio: https://www.prisma.io/docs
- Zod-dokumentaatio: https://zod.dev
- Tailwind CSS -dokumentaatio: https://tailwindcss.com/docs
- Recharts-dokumentaatio: https://recharts.org
- Vitest-dokumentaatio: https://vitest.dev
- Vercel-dokumentaatio: https://vercel.com/docs
- Neon-dokumentaatio: https://neon.tech/docs

**Rajapinnat ja data**

- Pörssisähkön hintarajapinta: https://porssisahko.net (api.porssisahko.net)

**Käytännöt**

- Conventional Commits: https://www.conventionalcommits.org
- OWASP Top Ten (tietoturvan tarkistuslista): https://owasp.org/www-project-top-ten/
