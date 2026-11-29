// Ylläpitosivun käyttäjälista poistopainikkeineen. Selainkomponentti, koska
// poiston tulos (ilmoitus tai virhe) näytetään ilman sivun uudelleenlatausta
// ja poisto vahvistetaan selaimessa.
"use client";

import { useActionState } from "react";
import { poistaKayttajaToiminto, type YllapitoTila } from "./actions";
import type { Yllapitokayttaja } from "@/lib/kayttajat";

type Props = {
  kayttajat: Yllapitokayttaja[];
  /** Kirjautuneen ylläpitäjän tunniste, jotta oma rivi voidaan merkitä. */
  omaId: string;
};

/** Näyttää päivämäärän muodossa "29.11.2026". */
function paivamaara(hetki: Date): string {
  return new Intl.DateTimeFormat("fi-FI", {
    day: "numeric",
    month: "numeric",
    year: "numeric",
    timeZone: "Europe/Helsinki",
  }).format(hetki);
}

export function KayttajaLista({ kayttajat, omaId }: Props) {
  const [tila, toiminto, odottaa] = useActionState<YllapitoTila, FormData>(
    poistaKayttajaToiminto,
    {},
  );

  return (
    <div className="mt-8">
      {tila.virhe ? (
        <p
          role="alert"
          className="mb-4 rounded-md border border-red-400 bg-red-50 p-3 text-sm text-red-800 dark:bg-red-950 dark:text-red-200"
        >
          {tila.virhe}
        </p>
      ) : null}

      {tila.ilmoitus ? (
        <p
          role="status"
          className="mb-4 rounded-md border border-green-500 bg-green-50 p-3 text-sm text-green-900 dark:bg-green-950 dark:text-green-200"
        >
          {tila.ilmoitus}
        </p>
      ) : null}

      <ul className="flex flex-col gap-3">
        {kayttajat.map((kayttaja) => {
          const omaTunnus = kayttaja.id === omaId;

          return (
            <li
              key={kayttaja.id}
              className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-md border border-gray-300 p-4 dark:border-gray-700"
            >
              <div className="min-w-0">
                <p className="truncate font-medium">
                  {kayttaja.email}
                  {omaTunnus ? (
                    <span className="ml-2 text-xs font-normal opacity-70">
                      (sinä)
                    </span>
                  ) : null}
                </p>
                <p className="text-sm opacity-70">
                  {kayttaja.role === "ADMIN" ? "Ylläpitäjä" : "Käyttäjä"} ·{" "}
                  {kayttaja.laitteita}{" "}
                  {kayttaja.laitteita === 1 ? "laite" : "laitetta"} ·
                  liittyi {paivamaara(kayttaja.createdAt)}
                </p>
              </div>

              {/* Oman tunnuksen kohdalla ei näytetä painiketta lainkaan.
                  Tämä on vain käyttöliittymän selkeyttä: sama kielto
                  tarkistetaan palvelimella. */}
              {omaTunnus ? (
                <p className="text-sm opacity-70">
                  Poista asetuksista
                </p>
              ) : (
                <form action={toiminto}>
                  {/* Tunniste kulkee piilokentässä, mutta siihen ei luoteta:
                      palvelin hakee käyttäjän ja tarkistaa säännöt itse. */}
                  <input type="hidden" name="id" value={kayttaja.id} />
                  <button
                    type="submit"
                    disabled={odottaa}
                    // Vahvistus siksi, ettei yksi vahinkoklikkaus poista
                    // toisen ihmisen tunnusta ja laitteita. Poistoa ei voi
                    // peruuttaa.
                    onClick={(tapahtuma) => {
                      const varmaa = window.confirm(
                        `Poistetaanko käyttäjä ${kayttaja.email} ja hänen laitteensa? Poistoa ei voi peruuttaa.`,
                      );

                      if (!varmaa) {
                        tapahtuma.preventDefault();
                      }
                    }}
                    className="text-sm text-red-700 underline disabled:opacity-50 dark:text-red-400"
                  >
                    {odottaa ? "Poistetaan…" : "Poista"}
                  </button>
                </form>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
