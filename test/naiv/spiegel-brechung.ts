// Naive Löser der generated-Blöcke von Kapitel 3 (Spiegel und Brechung): Alltagsregeln ohne die Seite.
import type { Naiv, Wert } from "./typ.ts";

const satz = (w: Record<string, Wert>): Record<string, Wert> => w["e"] as Record<string, Wert>;

const naiv: Record<string, Naiv> = {
  // „Der Strahl dreht sich so weit wie der Spiegel“: die Drehung des Strahls ist die Drehung des Spiegels
  "spiegel-drehen-rechnen": (w) => Number(w["b"]),
  // „Der Strahl dreht sich so weit wie der Spiegel“: nur die Drehung des Spiegels, nicht verdoppelt
  "drehung-zweimal": (w) => Number(w["a"]) - Number(w["c"]),
  // „Licht geht gerade durch“: der Winkel bleibt gleich
  "brechungswinkel-vergleich": () => "gleich",
  // „Das Licht wird immer in dieselbe Richtung gebrochen“: die Zeilen mit falscher Richtung sind die mit der anderen
  "messreihe-pruefen": (w) => 4 - Number(satz(w)["falsch"]),
  // „Ab 45° wird alles zurückgeworfen“, für jeden Stoff
  "total-ja-nein": (w) => (Number(satz(w)["winkel"]) > 45 ? "totalreflektiert" : "tritt aus"),
  // „Der Grenzwinkel gilt für den Winkel zur Achse“
  "faser-hoechstwinkel": (w) => Number(satz(w)["grenz"]),
};
export default naiv;
