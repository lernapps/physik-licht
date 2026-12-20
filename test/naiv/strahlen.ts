import type { Naiv } from "./typ.ts";

const naiv: Record<string, Naiv> = {
  // „Das Licht kommt in der Höhe der Lampe am Schirm an“: das Loch lenke nichts um
  "fleck-hoehe": (w) => Number(w["L"]),
  // „Von Loch zu Loch geht es immer gleich viel höher“: die Stufe von Loch 1 zu Loch 2 noch einmal, egal wie weit Blende 3 steht
  "loch-drei": (w) => Number(w["y2"]) + (Number(w["y2"]) - Number(w["y1"])),
  // „Was hell aussieht, leuchtet selbst“: hell heißt Lichtquelle, dunkel heißt beleuchteter Körper
  "quelle-oder-beleuchtet": (w) => ((w["e"] as { hell: boolean }).hell ? "Lichtquelle" : "beleuchteter Körper"),
  // „Der Schatten ist so groß wie der Gegenstand“: das Licht geht nicht auseinander
  schattengroesse: (w) => Number(w["h"]),
};
export default naiv;
