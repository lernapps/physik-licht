// Die Logik von LichtAufgabe.vue: Aufgaben an der Lichtbox zu Spiegel, Brechung, Totalreflexion und Lichtleiter. Rein und
// deterministisch: gleicher Seed, gleiche Aufgabe. Anzeige und Prüfung rechnen mit LichtZeichnung.ts und Licht.ts. Die
// Zahlen einer Aufgabe stehen in der Zeichnung, nicht im Aufgabentext. Jede Art steht in einer eigenen Datei
// (LichtSpiegel.ts, LichtBrechung.ts, LichtTotal.ts) mit `generate`, Prüfung, Rückmeldung, Zeichnung und naivem Löser.
import { zahl } from "./Licht.ts";
import { BRECHUNG } from "./LichtBrechung.ts";
import { SPIEGEL } from "./LichtSpiegel.ts";
import { TOTAL } from "./LichtTotal.ts";
import type { Answer, Art, ArtDef, Task } from "./LichtTypen.ts";
import type { Zeichnung } from "./LichtZeichnung.ts";

export type { Answer, Art, Task };

export interface Props {
  art: Art;
}

const ARTEN: Art[] = [
  "spiegel-drehen",
  "spiegel-dreht",
  "ausfall",
  "spiegelkette",
  "weg-waehlen",
  "glasblock",
  "total-strahlen",
  "lichtleiter",
  "stoffvergleich",
];
const ALLE: Record<Art, ArtDef> = { ...SPIEGEL, ...BRECHUNG, ...TOTAL };
const art = (task: Task): ArtDef => ALLE[task.art];

/** Die Aufgabe zu einer Nummer. */
export const generate = (seed: number, props?: Props): Task => ALLE[props?.art ?? "spiegel-drehen"].erzeuge(seed);

/** Ob die Antwort richtig ist: was die Zeichnung zeigt, nicht der Vergleich mit der Lösung. */
export function check(task: Task, answer: Answer): boolean {
  if (typeof answer === "number" && !Number.isFinite(answer)) return false;
  return art(task).pruefe(task, answer);
}
export const solution = (task: Task): Answer => task.richtig;
export const wrong = (task: Task): Answer => art(task).falsch(task);
/** Die Antwort nach einer Alltagsregel, ohne die Seite. */
export const naiv = (task: Task): Answer => art(task).naiv(task);
/** Die Antworten aller naiven Löser dieser Art (Alltagsregeln ohne die Seite); der erste ist `naiv`. */
export const naivAlle = (task: Task): Answer[] => art(task).naivAlle?.(task) ?? [naiv(task)];

export function reason(task: Task, answer: Answer, _props?: Props, _lang?: string): string | undefined {
  return check(task, answer) ? undefined : art(task).grund(task, answer);
}

/** Die Zeichnung der Aufgabe. `ms`: `undefined` vor „Prüfen“, sonst die Zeit seit „Prüfen“ (`Infinity`: fertig). */
export const bild = (task: Task, answer: Answer | undefined, ms: number | undefined): Zeichnung =>
  art(task).bild(task, answer, ms);
export const beschreibung = (task: Task): string => art(task).beschreibung(task);

export function show(answer: Answer, task?: Task, _props?: Props, _lang?: string): string {
  if (typeof answer === "number") {
    if (task?.regler?.name === "Marke") return `Marke ${answer}`;
    return `${zahl(answer, 1)}${task?.einheit ?? ""}`;
  }
  const namen = answer.split(",").map((w) => task?.optionen.find((o) => o.wert === w)?.text ?? w);
  return namen.join(", ");
}

export function describe(task: Task, _props: Props, _lang: string): { task: string; solution: string } {
  return { task: `${task.frage} ${art(task).angaben(task)}`, solution: show(task.richtig, task) };
}

export const template = (props: Props, _l: string): string => {
  const def = ALLE[props.art];
  return def.fest === true ? `${generate(1, props).frage} {angaben}` : "{aufgabe} {angaben}";
};
export function params(task: Task, _props: Props, _l: string): Record<string, string | number> {
  const angaben = art(task).angaben(task);
  return art(task).fest === true ? { angaben } : { aufgabe: task.frage, angaben };
}

/** Je Eintrag von about.mistakes die Antwort, die dieser Fehler gibt: nur der Eintrag der Art dieser Aufgabe. */
export function mistakes(task: Task, _props?: Props): (Answer | undefined)[] {
  const n = naiv(task);
  const gilt = !check(task, n) && show(n, task) !== "";
  return ARTEN.map((a) => (a === task.art && gilt ? n : undefined));
}

export const about = {
  task: ARTEN.map((a) => ALLE[a].about.task).join(" Oder: "),
  answer:
    "Je nach Aufgabe: einen Regler einstellen, eine Zahl eingeben, eine Auswahl treffen oder mehrere Felder ankreuzen; danach „Prüfen“.",
  correct:
    "Richtig ist, was die Rechnung aus Licht.ts und LichtZeichnung.ts für die gezeigte Zeichnung ergibt, bei Winkeln mit höchstens 1° Abstand, beim Ziel, wenn der Strahl den Ring trifft.",
  mistakes: ARTEN.map((a) => ALLE[a].about.mistake),
};
