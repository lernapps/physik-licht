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
  // „Der Grenzwinkel gilt für den Winkel zur Achse“: ein Strahl bleibt, wenn sein Winkel zur Achse größer ist
  "faser-hoechstwinkel": (w) => faser(w, (x, g) => x > g),
  // Weitere naive Löser desselben Blocks. test/naiv.test.ts prüft nur den Eintrag mit der Block-ID; die Daten in
  // licht-faserpaare.yaml sind so ausgesucht, dass auch diese beiden nie stimmen (nachgerechnet beim Erzeugen der Daten):
  // „ab 45° bleibt alles drin“ (am Winkel zur Achse) und „flach bleibt drin“ (unter 45° zur Achse)
  "faser-hoechstwinkel/ab-45": (w) => faser(w, (x) => x > 45),
  "faser-hoechstwinkel/flach": (w) => faser(w, (x) => x < 45),
};

/** Die Antwort „nur A / nur B / beide / keiner“, wenn ein Strahl nach der Regel `bleibt` im Lichtleiter bleibt. */
function faser(w: Record<string, Wert>, bleibt: (achse: number, grenz: number) => boolean): string {
  const e = w["e"] as Record<string, Wert>;
  const g = Number(e["grenz"]);
  const a = bleibt(Number(e["a"]), g);
  const b = bleibt(Number(e["b"]), g);
  return a && b ? "beide" : a ? "nur A" : b ? "nur B" : "keiner";
}
export default naiv;
