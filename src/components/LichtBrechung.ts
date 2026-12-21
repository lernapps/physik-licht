// Aufgaben zur Brechung: den Weg durch drei Stoffe wählen und den Weg durch einen Glasblock. Die Szene steht in
// `task.daten`; Zeichnung und Prüfung rechnen mit `schichtRechnung`, `blockRechnung` und `verfolge`.
import { STOFFNAME, mische, zufall } from "./Licht.ts";
import type { Stoff } from "./Licht.ts";
import {
  SCHICHT_WEGE,
  blockBild,
  blockRechnung,
  blockWege,
  schichtBild,
  schichtBrauchbar,
  schichtRechnung,
} from "./LichtZeichnung.ts";
import type { BlockWeg, SchichtWeg } from "./LichtZeichnung.ts";
import { BUCHSTABEN, einmal, nimm, reihum } from "./LichtTypen.ts";
import type { ArtDef, Task } from "./LichtTypen.ts";

const text = (task: Task, k: string): string => String(task.daten[k]);
const num = (task: Task, k: string): number => Number(task.daten[k]);
const stoff = (task: Task, k: string): Stoff => text(task, k) as Stoff;

// ---------------------------------------------------------------------------------------------------------------
// 1. Der Weg durch drei Stoffe: an jeder der zwei Grenzen zum Lot hin oder vom Lot weg. Vier Wege zur Wahl; welcher
// stimmt, folgt aus der Reihenfolge der Stoffe auf der Seite (Luft, Wasser, Glas, Diamant).

const STOFFE: Stoff[] = ["luft", "wasser", "glas", "diamant"];
/** Der Platz der richtigen Antwort: je 20 Aufgaben fünfmal A, B, C und D, in gemischter Folge. */
const PLAETZE = einmal(() => mische(zufall(5), [0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3]));
const WINKEL = [15, 18, 20, 22, 25, 28, 30, 32, 35, 38, 40, 42, 45, 48, 50, 55];
interface SchichtFall {
  stoffe: [Stoff, Stoff, Stoff];
  einfall: number;
  reihenfolge: SchichtWeg[];
}
const schichtListe = einmal(() => {
  const liste: Omit<SchichtFall, "reihenfolge">[] = [];
  for (const a of STOFFE)
    for (const b of STOFFE)
      for (const c of STOFFE) {
        if (a === b || b === c || a === c) continue;
        const stoffe: [Stoff, Stoff, Stoff] = [a, b, c];
        for (const einfall of WINKEL) if (schichtBrauchbar(stoffe, einfall)) liste.push({ stoffe, einfall });
      }
  // reihum nach der Art des richtigen Wegs; der richtige Weg steht reihum auf A bis D (in gemischter Folge)
  return reihum(liste, (f) => schichtRechnung(f.stoffe, f.einfall).richtig, 83).map((f, i): SchichtFall => {
    const richtig = schichtRechnung(f.stoffe, f.einfall).richtig;
    const andere = mische(
      zufall(1000 + i),
      SCHICHT_WEGE.filter((w) => w !== richtig),
    );
    const platz = PLAETZE()[i % PLAETZE().length] as number;
    return { ...f, reihenfolge: [...andere.slice(0, platz), richtig, ...andere.slice(platz)] };
  });
});
const wegVon = (task: Task, a: string): SchichtWeg | undefined =>
  text(task, "reihenfolge").split(",")[BUCHSTABEN.indexOf(a)] as SchichtWeg | undefined;
const buchstabeVon = (task: Task, w: SchichtWeg): string =>
  BUCHSTABEN[text(task, "reihenfolge").split(",").indexOf(w)] as string;
const stoffeVon = (task: Task): [Stoff, Stoff, Stoff] => [stoff(task, "s0"), stoff(task, "s1"), stoff(task, "s2")];

const waehlen: ArtDef = {
  fest: true,
  erzeuge(seed) {
    const f = nimm(schichtListe(), seed);
    const r = schichtRechnung(f.stoffe, f.einfall);
    const [a, b, c] = f.stoffe;
    return {
      art: "weg-waehlen",
      frage:
        "Ein Strahl geht durch drei Stoffe. An jeder Grenze knickt er. Welcher Weg A bis D zeigt, wie das Licht weiterläuft?",
      eingabe: "wahl",
      optionen: f.reihenfolge.map((_, i) => ({ wert: BUCHSTABEN[i] as string, text: `Weg ${BUCHSTABEN[i]}` })),
      richtig: BUCHSTABEN[f.reihenfolge.indexOf(r.richtig)] as string,
      einheit: "",
      daten: { s0: a, s1: b, s2: c, einfall: f.einfall, reihenfolge: f.reihenfolge.join(",") },
      fall: r.richtig,
    };
  },
  pruefe: (task, answer) => answer === task.richtig,
  grund(task, answer) {
    const w = wegVon(task, String(answer));
    const richtig = wegVon(task, String(task.richtig)) as SchichtWeg;
    if (w === undefined) return "Wähle einen Weg A bis D.";
    const [s0, s1, s2] = stoffeVon(task).map((x) => STOFFNAME[x]);
    const [w1, w2] = w.split("-");
    const [r1, r2] = richtig.split("-");
    const grenze = w1 !== r1 ? `von ${s0} zu ${s1}` : `von ${s1} zu ${s2}`;
    const beide = w1 !== r1 && w2 !== r2;
    return `${beide ? "An beiden Grenzen" : `An der Grenze ${grenze}`} knickt dein Weg falsch herum. Prüfe an jeder Grenze, welcher der beiden Stoffe das Licht stärker bricht (Reihenfolge im Abschnitt „Der Strahl knickt an der Grenze“). In den Stoff, der stärker bricht, knickt der Strahl zum Lot hin.`;
  },
  // „Licht knickt in einem Stoff immer zum Lot hin“; „wie beim Block: erst hin, dann zurück“; „immer vom Lot weg“
  naiv: (task) => buchstabeVon(task, "zum-zum"),
  naivAlle: (task) => [buchstabeVon(task, "zum-zum"), buchstabeVon(task, "zum-vom"), buchstabeVon(task, "vom-vom")],
  falsch: (task) => (task.richtig === "A" ? "B" : "A"),
  bild(task, answer, ms) {
    const richtig = ms !== undefined && answer === task.richtig;
    return schichtBild({
      stoffe: stoffeVon(task),
      einfall: num(task, "einfall"),
      reihenfolge: text(task, "reihenfolge").split(",") as SchichtWeg[],
      richtig: richtig ? (ms as number) : undefined,
      gewaehlt: typeof answer === "string" ? answer : undefined,
    });
  },
  angaben: (task) => {
    const [s0, s1, s2] = stoffeVon(task).map((x) => STOFFNAME[x]);
    return `Oben ${s0}, in der Mitte ${s1}, unten ${s2}. Der Strahl kommt aus ${s0} und trifft die erste Grenze unter ${num(task, "einfall")}° zum Lot.`;
  },
  beschreibung: () =>
    "Drei Schichten aus durchsichtigen Stoffen übereinander, ihre Namen stehen links. Eine Lampe sendet einen Strahl schräg auf die erste Grenze, das Lot ist gestrichelt. Ab der ersten Grenze teilt sich der Weg in vier mögliche Wege, die an ihren Enden A bis D heißen.",
  about: {
    task: "Ein Strahl geht durch drei Schichten aus Luft, Wasser, Glas oder Diamant. Vier Wege A bis D sind gezeichnet: an jeder der zwei Grenzen zum Lot hin oder vom Lot weg. Das Kind wählt den Weg; danach läuft der Strahl in Echtzeit.",
    mistake: "„Licht knickt in einem Stoff immer zum Lot hin“, an beiden Grenzen.",
  },
};

// ---------------------------------------------------------------------------------------------------------------
// 2. Der Weg durch einen Glasblock: parallel verschoben

const BLOCK_WEGE: BlockWeg[] = ["richtig", "ohne", "nicht-parallel", "falsch-innen"];

/** Ob alle vier Wege im Brett bleiben und ihre Enden weit genug auseinander liegen. */
function blockBrauchbar(p: Parameters<typeof blockWege>[0]): boolean {
  const wege = blockWege(p);
  const lampe = blockRechnung(p).lampe;
  const ys = BLOCK_WEGE.flatMap((w) => wege[w].map((q) => q.y));
  if (![lampe.y, ...ys].every((y) => y > 0.6 && y < 11.4)) return false;
  const enden = BLOCK_WEGE.map((w) => (wege[w][wege[w].length - 1] as { y: number }).y).sort((a, b) => a - b);
  return enden.every((y, i) => i === 0 || y - (enden[i - 1] as number) >= 0.7);
}

type BlockFall = Parameters<typeof blockWege>[0] & { reihenfolge: BlockWeg[] };
const blockListe = einmal(() => {
  const liste: Parameters<typeof blockWege>[0][] = [];
  for (const stoff of ["glas", "wasser"] as Stoff[])
    for (const dicke of [3, 4, 5, 6])
      for (const winkel of [15, 18, 20, 22, 25, 28, 30, 32, 35])
        for (const vorzeichen of [1, -1] as (1 | -1)[])
          for (let hoehe = 1.5; hoehe <= 10.5; hoehe += 0.5) {
            const q = { stoff, dicke, winkel, vorzeichen, hoehe };
            if (blockBrauchbar(q)) liste.push(q);
          }
  return reihum(liste, (f) => `${f.stoff}-${f.winkel}`, 89).map((f, i): BlockFall => {
    const andere = mische(zufall(2000 + i), BLOCK_WEGE.slice(1));
    const platz = PLAETZE()[i % PLAETZE().length] as number;
    return { ...f, reihenfolge: [...andere.slice(0, platz), "richtig", ...andere.slice(platz)] };
  });
});

const block: ArtDef = {
  fest: true,
  erzeuge(seed) {
    const { reihenfolge, ...p } = nimm(blockListe(), seed);
    return {
      art: "glasblock",
      frage: "Ein Strahl trifft schräg auf einen Block. Welcher Weg zeigt den Strahl durch den Block und danach?",
      eingabe: "wahl",
      optionen: reihenfolge.map((_, i) => ({ wert: BUCHSTABEN[i] as string, text: `Weg ${BUCHSTABEN[i]}` })),
      richtig: BUCHSTABEN[reihenfolge.indexOf("richtig")] as string,
      einheit: "",
      daten: { ...p, reihenfolge: reihenfolge.join(",") },
      fall: `${p.stoff}-${p.vorzeichen < 0 ? "abwaerts" : "aufwaerts"}`,
    };
  },
  pruefe: (task, answer) => answer === task.richtig,
  grund(task, answer) {
    const art = text(task, "reihenfolge").split(",")[BUCHSTABEN.indexOf(String(answer))];
    switch (art) {
      case "ohne":
        return "Dieser Weg tut so, als wäre der Block nicht da. Der Strahl wechselt aber zweimal den Stoff und knickt an beiden Flächen.";
      case "nicht-parallel":
        return "Hier knickt der Strahl beim Eintritt, aber nicht beim Austritt. Auch beim Austritt wechselt der Stoff, und der Strahl knickt noch einmal.";
      default:
        return "Hier knickt der Strahl beim Eintritt in die falsche Richtung. Überlege, ob er beim Eintritt in den Block zum Lot hin oder vom Lot weg geht, und achte darauf, wie der Strahl den Block verlässt.";
    }
  },
  naiv: (task) => BUCHSTABEN[text(task, "reihenfolge").split(",").indexOf("ohne")] as string,
  // „gerade durch“; „knickt nur beim Eintritt“; „knickt beim Eintritt vom Lot weg“
  naivAlle: (task) =>
    (["ohne", "nicht-parallel", "falsch-innen"] as BlockWeg[]).map(
      (w) => BUCHSTABEN[text(task, "reihenfolge").split(",").indexOf(w)] as string,
    ),
  falsch: (task) => (task.richtig === "A" ? "B" : "A"),
  bild(task, answer, ms) {
    const reihenfolge = text(task, "reihenfolge").split(",") as BlockWeg[];
    const richtig = ms !== undefined && answer === task.richtig;
    return blockBild({
      stoff: stoff(task, "stoff"),
      dicke: num(task, "dicke"),
      winkel: num(task, "winkel"),
      vorzeichen: num(task, "vorzeichen") as 1 | -1,
      hoehe: num(task, "hoehe"),
      winkelZahlen: true,
      wege: {
        reihenfolge,
        richtig: richtig ? (ms as number) : undefined,
        gewaehlt: typeof answer === "string" ? answer : undefined,
      },
    });
  },
  angaben: (task) =>
    `Der Block besteht aus ${STOFFNAME[stoff(task, "stoff")]}, der Strahl trifft ihn unter ${num(task, "winkel")}° zum Lot.`,
  beschreibung: (task) =>
    `Ein Block aus ${STOFFNAME[stoff(task, "stoff")]} mit zwei senkrechten Flächen. Eine Lampe links sendet einen schrägen Strahl auf den Block. Rechts vom Block sind vier mögliche Wege A bis D gezeichnet.`,
  about: {
    task: "Ein Strahl trifft schräg auf einen Glas- oder Wasserblock mit zwei parallelen Flächen. Vier Wege A bis D sind gezeichnet (mit Knick an beiden Flächen, ohne Block, ohne Knick beim Austritt, mit falschem Knick). Das Kind wählt den Weg; danach läuft der Strahl in Echtzeit.",
    mistake: "Der Strahl geht gerade durch den Block, als wäre er nicht da.",
  },
};

export const BRECHUNG: Record<"weg-waehlen" | "glasblock", ArtDef> = { "weg-waehlen": waehlen, glasblock: block };
