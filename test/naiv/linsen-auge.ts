import type { Naiv } from "./typ.ts";

const naiv: Record<string, Naiv> = {
  // „Das Bild ist so groß wie der Gegenstand“: Bildhöhe gleich Gegenstandshöhe
  bildhoehe: (w) => Number(w["G"]),
  // „Das Bild auf der Netzhaut ist so hoch wie der Baum“: dieselbe Zahl, nur mm statt m
  "baum-netzhaut": (w) => Number(w["G"]),
};
export default naiv;
