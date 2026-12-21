// Gemeinsame Typen und Hilfen der Aufgaben der Lichtbox (LichtAufgabe.ts, LichtSpiegel.ts, LichtBrechung.ts, LichtTotal.ts).
import { mische, zufall } from "./Licht.ts";
import type { Zeichnung } from "./LichtZeichnung.ts";

export type Art =
  | "spiegel-drehen"
  | "spiegel-dreht"
  | "ausfall"
  | "spiegelkette"
  | "weg-waehlen"
  | "glasblock"
  | "total-strahlen"
  | "lichtleiter"
  | "stoffvergleich";

/** Eine Antwort: eine Zahl (Regler, Eingabe) oder ein Text (Auswahl; bei Mehrfachwahl die Buchstaben, durch Komma getrennt). */
export type Answer = string | number;

export interface Task {
  art: Art;
  /** Die Frage dieser Aufgabe, über der Zeichnung. */
  frage: string;
  /** regler: Zahl mit Regler und Knöpfen; zahl: Zahl tippen; wahl: eine Auswahl; mehrfach: mehrere Felder ankreuzen. */
  eingabe: "regler" | "zahl" | "wahl" | "mehrfach";
  regler?: { min: number; max: number; name: string; einheit: string };
  optionen: { wert: string; text: string }[];
  richtig: Answer;
  einheit: string;
  /** Die Zahlen der Aufgabe: Grundlage der Zeichnung und für die Rückmeldung. */
  daten: Record<string, number | string>;
  /** Der Fall der Aufgabe, für den Test. */
  fall: string;
  /** Bei Mehrfachwahl: was die angekreuzten Felder bedeuten. */
  legende?: string;
}

/** Wie eine Art der Aufgaben arbeitet. Anzeige und Prüfung rechnen mit derselben Szene (`daten`). */
export interface ArtDef {
  erzeuge(seed: number): Task;
  pruefe(task: Task, answer: Answer): boolean;
  /** Was nicht passt, nach einer falschen Antwort: der Fehler und der Weg, nie das Ergebnis. */
  grund(task: Task, answer: Answer): string;
  /** Die Antwort nach einer Alltagsregel, ohne die Seite. */
  naiv(task: Task): Answer;
  /** Die Antworten aller naiven Löser (Alltagsregeln, ohne die Seite); der erste ist `naiv`. */
  naivAlle?(task: Task): Answer[];
  /** Eine falsche Antwort, die nie besteht. */
  falsch(task: Task): Answer;
  /**
   * Die Zeichnung zur Aufgabe. `ms` ist `undefined` vor „Prüfen“, sonst die Zeit seit „Prüfen“ in Millisekunden
   * (`Infinity`: der Vorgang ist fertig, ein Standbild).
   */
  bild(task: Task, answer: Answer | undefined, ms: number | undefined): Zeichnung;
  /** Die Zahlen der Zeichnung als Text, für den Tutor und die Seite ohne JavaScript. */
  angaben(task: Task): string;
  /** Was die Zeichnung zeigt, für Bildschirmleser, ohne die Lösung. */
  beschreibung(task: Task): string;
  about: { task: string; mistake: string };
  /** Ob die Frage bei jeder Nummer gleich lautet: dann steht sie in der Vorlage des Tutors, nicht in jeder Zeile. */
  fest?: boolean;
}

export const ganz = (ms: number | undefined): "nein" | number => (ms === undefined ? "nein" : ms);
export const BUCHSTABEN = ["A", "B", "C", "D", "E", "F"];

/**
 * Eine feste Reihenfolge aller Aufgaben einer Liste: gemischt, dann reihum nach der Lösung. So bekommen die Seeds
 * 1 bis 67 verschiedene Aufgaben, und keine Lösung kommt viel öfter vor als die anderen.
 */
export function reihum<T>(liste: readonly T[], loesung: (x: T) => string | number, salz: number): T[] {
  const gruppen = new Map<string, T[]>();
  for (const x of mische(zufall(salz), [...liste])) {
    const k = String(loesung(x));
    gruppen.set(k, [...(gruppen.get(k) ?? []), x]);
  }
  const reihen = mische(zufall(salz + 1), [...gruppen.values()]);
  const aus: T[] = [];
  for (let i = 0; aus.length < liste.length; i++) for (const r of reihen) if (i < r.length) aus.push(r[i] as T);
  // in Fenstern von zwei Runden mischen: die Lösungen bleiben gleich verteilt, folgen aber keinem Takt
  const fenster = 2 * reihen.length;
  const n = zufall(salz + 2);
  const gemischt: T[] = [];
  for (let i = 0; i < aus.length; i += fenster) gemischt.push(...mische(n, aus.slice(i, i + fenster)));
  return gemischt;
}
/** Das Element zur Nummer: Nummer 1 ist das erste, danach reihum. */
export const nimm = <T>(liste: readonly T[], seed: number): T => liste[(seed - 1) % liste.length] as T;
/** Eine Liste nur einmal ausrechnen. */
export function einmal<T>(f: () => T): () => T {
  let wert: T | undefined;
  return () => (wert ??= f());
}
