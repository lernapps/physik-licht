// Aufgaben zur Brechung: den Weg an einer Grenzfläche wählen und den Weg durch einen Glasblock. Die Szene steht in
// `task.daten`; Zeichnung und Prüfung rechnen mit `grenzeRechnung`, `blockRechnung` und `verfolge`.
import { STOFF, STOFFNAME, brechungswinkel, mische, wahl, zufall } from "./Licht.ts";
import type { Stoff } from "./Licht.ts";
import { blockBild, blockRechnung, blockWege, grenzeRechnung, wegeBild } from "./LichtZeichnung.ts";
import type { BlockWeg, WegWahl } from "./LichtZeichnung.ts";
import { BUCHSTABEN } from "./LichtTypen.ts";
import type { ArtDef, Task } from "./LichtTypen.ts";

const text = (task: Task, k: string): string => String(task.daten[k]);
const num = (task: Task, k: string): number => Number(task.daten[k]);
const stoff = (task: Task, k: string): Stoff => text(task, k) as Stoff;

// ---------------------------------------------------------------------------------------------------------------
// 1. Den Weg des Strahls an einer Grenzfläche wählen: gerade, zum Lot hin, vom Lot weg, wie am Spiegel

interface Uebergang {
  oben: Stoff;
  unten: Stoff;
  von: "oben" | "unten";
}
const UEBERGAENGE: Uebergang[] = [
  { oben: "luft", unten: "glas", von: "oben" },
  { oben: "luft", unten: "wasser", von: "oben" },
  { oben: "luft", unten: "glas", von: "unten" },
  { oben: "luft", unten: "wasser", von: "unten" },
  { oben: "wasser", unten: "glas", von: "oben" },
  { oben: "wasser", unten: "glas", von: "unten" },
  { oben: "luft", unten: "diamant", von: "oben" },
];
const WINKEL = [15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70];
const WEG_ARTEN: WegWahl["art"][] = ["gerade", "zum-lot", "vom-lot", "spiegel"];

/** Die Winkel, bei denen die Wege gut zu unterscheiden sind und der Strahl nicht total zurückgeworfen wird. */
function brauchbar(u: Uebergang, e: number): boolean {
  const n1 = STOFF[u.von === "oben" ? u.oben : u.unten];
  const n2 = STOFF[u.von === "oben" ? u.unten : u.oben];
  const r = brechungswinkel(e, n1, n2);
  return r !== null && Math.abs(e - r) >= 9 && e <= 70;
}

const waehlen: ArtDef = {
  erzeuge(seed) {
    const next = zufall(seed);
    const u = UEBERGAENGE[(seed - 1) % UEBERGAENGE.length] as Uebergang;
    const e = wahl(
      next,
      WINKEL.filter((w) => brauchbar(u, w)),
    );
    const reihenfolge = mische(next, WEG_ARTEN);
    const r = grenzeRechnung(u.oben, u.unten, u.von, e);
    const richtigArt: WegWahl["art"] = (r.brech ?? e) < e ? "zum-lot" : "vom-lot";
    const von = u.von === "oben" ? u.oben : u.unten;
    const nach = u.von === "oben" ? u.unten : u.oben;
    return {
      art: "weg-waehlen",
      frage: `Ein Strahl geht von ${STOFFNAME[von]} in ${STOFFNAME[nach]} über. Welcher Weg zeigt, wie das Licht weiterläuft?`,
      eingabe: "wahl",
      optionen: reihenfolge.map((_, i) => ({ wert: BUCHSTABEN[i] as string, text: `Weg ${BUCHSTABEN[i]}` })),
      richtig: BUCHSTABEN[reihenfolge.indexOf(richtigArt)] as string,
      einheit: "",
      daten: { oben: u.oben, unten: u.unten, von: u.von, einfall: e, reihenfolge: reihenfolge.join(","), richtigArt },
      fall: `${von}-${nach}`,
    };
  },
  pruefe: (task, answer) => answer === task.richtig,
  grund(task, answer) {
    const art = text(task, "reihenfolge").split(",")[BUCHSTABEN.indexOf(String(answer))];
    switch (art) {
      case "gerade":
        return "Der Strahl läuft nur gerade weiter, wenn er senkrecht auftrifft oder im selben Stoff bleibt. Hier wechselt der Stoff, und der Strahl knickt an der Grenze ab.";
      case "spiegel":
        return "Dieser Weg bleibt im ersten Stoff: so läuft ein zurückgeworfener Strahl (Reflexion). Gesucht ist der Weg des Lichts, das in den zweiten Stoff übergeht.";
      default:
        return "Der Strahl knickt hier in die falsche Richtung. Prüfe, aus welchem Stoff er kommt und in welchen er geht: Welcher der beiden bricht das Licht stärker (siehe die Reihenfolge auf der Seite)? Danach legst du fest, ob der Strahl zum Lot hin oder vom Lot weg knickt.";
    }
  },
  naiv: (task) => BUCHSTABEN[text(task, "reihenfolge").split(",").indexOf("gerade")] as string,
  falsch: (task) => (task.richtig === "A" ? "B" : "A"),
  bild(task, answer, ms) {
    const reihenfolge = text(task, "reihenfolge").split(",") as WegWahl["art"][];
    const richtig = ms !== undefined && answer === task.richtig;
    return wegeBild({
      oben: stoff(task, "oben"),
      unten: stoff(task, "unten"),
      von: text(task, "von") as "oben" | "unten",
      einfall: num(task, "einfall"),
      reihenfolge,
      richtig: richtig ? { art: text(task, "richtigArt") as WegWahl["art"], ms: ms as number } : undefined,
      gewaehlt: typeof answer === "string" ? answer : undefined,
    });
  },
  angaben: (task) =>
    `Der Strahl kommt unter ${num(task, "einfall")}° zum Lot aus ${STOFFNAME[text(task, "von") === "oben" ? stoff(task, "oben") : stoff(task, "unten")]}.`,
  beschreibung: (task) =>
    `Eine Grenzfläche zwischen ${STOFFNAME[stoff(task, "oben")]} (oben) und ${STOFFNAME[stoff(task, "unten")]} (unten) mit dem Lot als gestrichelter Senkrechter. Eine Lampe sendet einen Strahl auf die Grenze. Vier mögliche Wege sind mit A bis D beschriftet.`,
  about: {
    task: "Ein Strahl trifft auf die Grenze zweier Stoffe (Luft, Wasser, Glas, Diamant). Vier Wege A bis D sind gezeichnet: gerade weiter, zum Lot hin, vom Lot weg, wie am Spiegel. Das Kind wählt den Weg; danach läuft der Strahl in Echtzeit.",
    mistake: "„Licht geht gerade weiter“: der Strahl knickt an der Grenze nicht ab.",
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
  if (![lampe.y, ...ys].every((y) => y > 0.9 && y < 11.1)) return false;
  const enden = BLOCK_WEGE.map((w) => (wege[w][wege[w].length - 1] as { y: number }).y).sort((a, b) => a - b);
  return enden.every((y, i) => i === 0 || y - (enden[i - 1] as number) >= 0.7);
}

const block: ArtDef = {
  fest: true,
  erzeuge(seed) {
    const next = zufall(seed);
    let p = { stoff: "glas" as Stoff, dicke: 5, winkel: 25, vorzeichen: -1 as 1 | -1, hoehe: 6 };
    for (let i = 0; i < 80; i++) {
      const q = {
        stoff: wahl(next, ["glas", "wasser", "glas"] as Stoff[]),
        dicke: wahl(next, [4, 5, 6]),
        winkel: wahl(next, [25, 30, 35, 40]),
        vorzeichen: wahl(next, [1, -1] as (1 | -1)[]),
        hoehe: wahl(next, [3, 4, 5, 6, 7, 8, 9]),
      };
      if (blockBrauchbar(q)) {
        p = q;
        break;
      }
    }
    const reihenfolge = mische(next, BLOCK_WEGE);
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
