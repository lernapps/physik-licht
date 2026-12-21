// Naive Löser der generated-Blöcke von Kapitel 3 (Spiegel und Brechung): Alltagsregeln ohne die Seite.
import type { Naiv, Wert } from "./typ.ts";

const naiv: Record<string, Naiv> = {
  // „Der Strahl dreht sich so weit wie der Spiegel“: die Drehung des Strahls ist die Drehung des Spiegels
  "spiegel-drehen-rechnen": (w) => Number(w["b"]),
  // „Der Strahl dreht sich so weit wie der Spiegel“: nur die Drehung des Spiegels, nicht verdoppelt
  "drehung-zweimal": (w) => Number(w["a"]) - Number(w["c"]),
  // „Licht geht gerade durch“: der Winkel bleibt gleich
  "brechungswinkel-vergleich": () => "bei keinem",
  // „Eine Zeile fällt immer aus dem Rahmen“: die Außenseiter-Zeile ist die eine falsche (die Zahl ist 1)
  "messreihe-pruefen": () => 1,
  // „Ab 45° wird alles zurückgeworfen“, für jeden Stoff
  "total-ja-nein": (w) => {
    const ab = (e: Wert) => Number((e as Record<string, Wert>)["winkel"]) > 45;
    return ["bei keinem", "nur bei B", "nur bei A", "bei beiden"][
      2 * Number(ab(w["a"] as Wert)) + Number(ab(w["b"] as Wert))
    ] as string;
  },
  // „Der Grenzwinkel gilt für den Winkel zur Achse“
  "faser-hoechstwinkel": (w) => Number(w["g"]),
};
export default naiv;
