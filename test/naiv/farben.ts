// Naive Löser des Kapitels „Farben“ (Block-ID → Löser). Die Übungskomponente FarbAufgabe hat ihren eigenen naiven Löser in
// `FarbAufgabe.ts` (`naiv`) mit Test in `FarbAufgabe.test.ts`.
import type { Naiv } from "./typ.ts";

const naiv: Record<string, Naiv> = {
  // „Ein Körper hat seine Farbe, egal in welchem Licht“: zählt die Anteile des Körpers und fragt nicht nach der Lampe.
  // Die Aufgaben sind so gewählt, dass nie alle Anteile des Körpers ankommen.
  "anteile-am-auge": (w) => {
    const k = w["k"] as Record<string, number>;
    const namen = [
      "keiner",
      "nur Blau",
      "nur Grün",
      "Grün und Blau",
      "nur Rot",
      "Rot und Blau",
      "Rot und Grün",
      "alle drei",
    ];
    return namen[4 * Number(k["r"]) + 2 * Number(k["g"]) + Number(k["b"])] as string;
  },
};
export default naiv;
