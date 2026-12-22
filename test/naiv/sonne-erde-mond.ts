import type { Naiv } from "./typ.ts";

const PHASEN = [
  "Neumond",
  "zunehmende Sichel",
  "zunehmender Halbmond",
  "zunehmender Dreiviertelmond",
  "Vollmond",
  "abnehmender Dreiviertelmond",
  "abnehmender Halbmond",
  "abnehmende Sichel",
];

const naiv: Record<string, Naiv> = {
  // „Ein Monat sind vier Wochen“: 28 Tage für den Umlauf, geteilt durch acht Marken, mal die Marken bis zur Phase
  "tage-bis-phase": (w) =>
    Math.round(28 * (Number((w["e"] as { schritte: number }).schritte) / 8 + Number(w["z"]) - 1) * 10) / 10,
  // „Ein Monat hat vier Wochen, in denen acht Phasen vorbeigehen“: 3,5 Tage je Marke, ganze Umläufe zählen mit
  "phase-nach-tagen": (w) => {
    const e = w["e"] as { start: string; tage: number };
    return PHASEN[(PHASEN.indexOf(e.start) + Math.round(e.tage / 3.5)) % 8] as string;
  },
  // „Eine Finsternis gibt es einmal im Jahr“: ganze Jahre in den Monaten
  "finsternisse-zaehlen": (w) => Math.floor(Number((w["e"] as { monate: number }).monate) / 12),
};
export default naiv;
