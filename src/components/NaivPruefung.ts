// Prüfhilfe für die Tests der Aufgabenkomponenten: Wie oft treffen naive Löser, konstante Antworten und „die größte
// Zahl“, und wie viele verschiedene Aufgaben gibt ein Generator über die Seeds her. Rein, ohne Anzeige.

export const SEEDS = Array.from({ length: 67 }, (_, i) => i + 1);

/** Anteil der Seeds, auf denen `antwort` richtig ist. */
export function trifft<T, A>(
  aufgaben: readonly T[],
  check: (t: T, a: A) => boolean,
  antwort: (t: T) => A | undefined,
): number {
  return (
    aufgaben.filter((t) => {
      const a = antwort(t);
      return a !== undefined && check(t, a);
    }).length / Math.max(1, aufgaben.length)
  );
}

/** Der größte Anteil, den eine einzige feste Antwort (aus den Lösungen aller Seeds) trifft. */
export function besteKonstante<T, A>(
  aufgaben: readonly T[],
  check: (t: T, a: A) => boolean,
  loesung: (t: T) => A,
): number {
  const kandidaten = new Map<string, A>();
  for (const t of aufgaben) kandidaten.set(JSON.stringify(loesung(t)), loesung(t));
  let best = 0;
  for (const a of kandidaten.values())
    best = Math.max(
      best,
      trifft(aufgaben, check, () => a),
    );
  return best;
}

/** Wie viele verschiedene Aufgaben die Seeds ergeben (ohne die Lösung zu vergleichen). */
export function verschieden<T>(aufgaben: readonly T[], sicht: (t: T) => unknown): number {
  return new Set(aufgaben.map((t) => JSON.stringify(sicht(t)))).size;
}
