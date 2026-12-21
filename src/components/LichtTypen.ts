// Gemeinsame Typen der Aufgaben der Lichtbox (LichtAufgabe.ts und die Dateien je Kapitel).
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
}

/** Wie eine Art der Aufgaben arbeitet. Anzeige und Prüfung rechnen mit derselben Szene (`daten`). */
export interface ArtDef {
  erzeuge(seed: number): Task;
  pruefe(task: Task, answer: Answer): boolean;
  /** Was nicht passt, nach einer falschen Antwort: der Fehler und der Weg, nie das Ergebnis. */
  grund(task: Task, answer: Answer): string;
  /** Die Antwort nach einer Alltagsregel, ohne die Seite. */
  naiv(task: Task): Answer;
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
