import type { Naiv } from "./typ.ts";

const naiv: Record<string, Naiv> = {
  // Dreisatz mit dem Abstand von Pfeil und Schirm als Bildweite: Bildhöhe = Höhe · D / g
  bildhoehe: (w) => (Number(w["G"]) * Number(w["D"])) / Number(w["g"]),
  // Dreisatz mit der alten Entfernung: der Schritt auf den Baum zu bleibt unbeachtet
  "baum-netzhaut": (w) => (Number(w["G"]) * 24) / Number(w["g"]),
};
export default naiv;
