import type { Naiv } from "./typ.ts";

const naiv: Record<string, Naiv> = {
  // „Was hell aussieht, leuchtet selbst“: hell heißt Lichtquelle, dunkel heißt beleuchteter Körper
  "quelle-oder-beleuchtet": (w) => [w["a"], w["b"], w["c"]].filter((x) => (x as { hell: boolean }).hell).length,
  // Dreisatz mit einer Lampe: „Schatten = Höhe der Pappe mal Abstandsverhältnis“, die zweite Lampe unbeachtet
  schattengroesse: (w) => (Number(w["g"]) * (Number(w["a"]) + Number(w["b"]))) / Number(w["a"]),
};
export default naiv;
