// Naive Löser des Kapitels „Farben“ (Block-ID → Löser). Die Übungskomponente FarbAufgabe hat ihren eigenen naiven Löser in
// `FarbAufgabe.ts` (`naiv`) mit Test in `FarbAufgabe.test.ts`.
import type { Naiv } from "./typ.ts";

const naiv: Record<string, Naiv> = {
  // „Ein Körper hat seine Farbe, egal in welchem Licht“: zählt die Anteile des Körpers und fragt nicht nach der Lampe.
  // Die Aufgaben sind so gewählt, dass nie alle Anteile des Körpers ankommen (Antwort 0, 1 oder 2 von mehr).
  "anteile-am-auge": (w) => {
    const k = w["k"] as Record<string, number>;
    return Number(k["r"]) + Number(k["g"]) + Number(k["b"]);
  },
};
export default naiv;
