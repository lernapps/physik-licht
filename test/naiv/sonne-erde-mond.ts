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
  // „Jede Woche kommt eine neue Phase“: eine Marke je sieben Tage weiter
  "phase-nach-tagen": (w) => {
    const e = w["e"] as { start: string; tage: number };
    return PHASEN[(PHASEN.indexOf(e.start) + Math.round(e.tage / 7)) % 8] as string;
  },
};
export default naiv;
