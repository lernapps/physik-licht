import type { Naiv } from "./typ.ts";

const naiv: Record<string, Naiv> = {
  // „Was hell aussieht, leuchtet selbst“: hell heißt Lichtquelle, dunkel heißt beleuchteter Körper
  "quelle-oder-beleuchtet": (w) => ((w["e"] as { hell: boolean }).hell ? "Lichtquelle" : "beleuchteter Körper"),
  // „Der Schatten ist so groß wie der Gegenstand“: das Licht geht nicht auseinander
  schattengroesse: (w) => Number(w["h"]),
};
export default naiv;
