import type { Naiv } from "./typ.ts";

const naiv: Record<string, Naiv> = {
  // Dreisatz mit der alten Entfernung: der Schritt auf den Baum zu bleibt unbeachtet (die Augenlänge steht nur auf der Seite)
  "baum-netzhaut": (w) => (Number(w["G"]) * 24) / Number(w["g"]),
};
export default naiv;
