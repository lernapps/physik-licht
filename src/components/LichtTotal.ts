// Aufgaben zur Totalreflexion: welche Strahlen im Stoff werden total zurückgeworfen, ein Strahl in der Glasfaser, derselbe
// Strahl in zwei Stoffen. Die Szene steht in `task.daten`; Zeichnung und Prüfung rechnen mit `grenzeRechnung`,
// `leiterRechnung` und `verfolge`. Die Grenzwinkel stehen als gerundete Werte auf der Seite (Glas 42°, Wasser 49°, Diamant 24°).
import { STOFFNAME, mische, wahl, zufall } from "./Licht.ts";
import type { Stoff } from "./Licht.ts";
import { dauerVon, faecherBild, grenzeRechnung, leiterBild, leiterRechnung, vergleichBild } from "./LichtZeichnung.ts";
import { BUCHSTABEN } from "./LichtTypen.ts";
import type { Answer, ArtDef, Task } from "./LichtTypen.ts";

/** Die Grenzwinkel gegen Luft, so gerundet, wie die Seite sie nennt. */
export const GRENZ: Record<"glas" | "wasser" | "diamant", number> = { glas: 42, wasser: 49, diamant: 24 };

const text = (task: Task, k: string): string => String(task.daten[k]);
const num = (task: Task, k: string): number => Number(task.daten[k]);
const stoffVon = (task: Task, k = "stoff"): Stoff => text(task, k) as Stoff;
const total = (stoff: Stoff, winkel: number): boolean => grenzeRechnung("luft", stoff, "unten", winkel).total;
const menge = (a: Answer): string[] =>
  String(a)
    .split(",")
    .filter((s) => s !== "")
    .sort();

// ---------------------------------------------------------------------------------------------------------------
// 1. Welche Strahlen werden total zurückgeworfen?

const FAECHER: Record<
  "glas" | "wasser" | "diamant",
  { zone: number[]; tir: number[]; aus: number[]; notfall: number[] }
> = {
  // zone: zwischen dem Grenzwinkel des Stoffs und 45° (Glas, Diamant) oder 45° und dem Grenzwinkel (Wasser)
  glas: { zone: [43, 44], tir: [50, 56, 62], aus: [22, 28, 34, 38], notfall: [22, 43, 56, 34] },
  wasser: { zone: [46, 47, 48], tir: [55, 60, 66], aus: [24, 30, 36, 42], notfall: [24, 47, 55, 36] },
  diamant: {
    zone: [28, 32, 36, 40, 44],
    tir: [28, 34, 40, 46, 52, 58],
    aus: [8, 12, 16, 20],
    notfall: [12, 28, 40, 52],
  },
};
/** Kleinster Abstand zweier Strahlen in Grad, damit ihre Beschriftungen sich nicht überdecken. */
export const FAECHER_ABSTAND = 8;
const STOFF_FOLGE = ["glas", "wasser", "diamant", "glas", "diamant", "wasser"] as const;

const strahlen: ArtDef = {
  erzeuge(seed) {
    const next = zufall(seed);
    const stoff = STOFF_FOLGE[(seed - 1) % STOFF_FOLGE.length] as keyof typeof FAECHER;
    const t = FAECHER[stoff];
    let winkel: number[] = t.notfall;
    for (let i = 0; i < 200; i++) {
      const wahlen = [wahl(next, t.zone), wahl(next, t.tir), wahl(next, t.aus), wahl(next, [...t.aus, ...t.tir])];
      const ok = wahlen.every((a, k) => wahlen.every((b, j) => j <= k || Math.abs(a - b) >= FAECHER_ABSTAND));
      if (ok) {
        winkel = wahlen;
        break;
      }
    }
    winkel = mische(next, winkel);
    const richtig = winkel.map((w, i) => (total(stoff, w) ? (BUCHSTABEN[i] as string) : "")).filter((x) => x !== "");
    const daten: Record<string, number | string> = { stoff };
    winkel.forEach((w, i) => (daten[`w${i}`] = w));
    return {
      art: "total-strahlen",
      frage: `Vier Strahlen im ${STOFFNAME[stoff]} treffen von innen auf die Grenze zur Luft. Der Winkel zum Lot steht an jedem Strahl. Welche Strahlen werden total zurückgeworfen?`,
      eingabe: "mehrfach",
      optionen: winkel.map((_, i) => ({ wert: BUCHSTABEN[i] as string, text: `Strahl ${BUCHSTABEN[i]}` })),
      richtig: richtig.sort().join(","),
      einheit: "",
      daten,
      fall: stoff,
    };
  },
  pruefe: (task, answer) => menge(answer).join(",") === menge(task.richtig).join(","),
  grund(task, answer) {
    const w = (b: string): number => num(task, `w${BUCHSTABEN.indexOf(b)}`);
    const stoff = stoffVon(task);
    if (menge(answer).join(",") === menge(strahlen.naiv(task)).join(","))
      return "Du hast für jeden Stoff denselben Winkel genommen. Jeder Stoff hat seinen eigenen Grenzwinkel, er steht auf der Seite.";
    if (menge(answer).some((b) => !total(stoff, w(b))))
      return "Ein Strahl mit kleinem Winkel zum Lot trifft fast senkrecht auf die Grenze und tritt aus. Totalreflexion gibt es erst bei Winkeln über dem Grenzwinkel dieses Stoffs.";
    return "Dir fehlt mindestens ein Strahl. Vergleiche den Winkel jedes Strahls mit dem Grenzwinkel dieses Stoffs.";
  },
  naiv(task) {
    // „Ab 45° wird alles zurückgeworfen“, für jeden Stoff
    return [0, 1, 2, 3]
      .filter((i) => num(task, `w${i}`) > 45)
      .map((i) => BUCHSTABEN[i] as string)
      .join(",");
  },
  falsch(task) {
    const richtig = menge(task.richtig);
    return [0, 1, 2, 3]
      .map((i) => BUCHSTABEN[i] as string)
      .filter((b) => !richtig.includes(b))
      .join(",");
  },
  bild(task, answer, ms) {
    const winkel = [0, 1, 2, 3].map((i) => num(task, `w${i}`));
    const richtig =
      ms !== undefined && answer !== undefined && menge(answer).join(",") === menge(task.richtig).join(",");
    return faecherBild({
      stoff: stoffVon(task),
      winkel,
      aus: richtig ? (ms as number) : "nein",
      gewaehlt: answer === undefined ? [] : menge(answer),
    });
  },
  angaben: (task) =>
    `Der Stoff ist ${STOFFNAME[stoffVon(task)]}. Die Winkel zum Lot: ${[0, 1, 2, 3].map((i) => `${BUCHSTABEN[i]} ${num(task, `w${i}`)}°`).join(", ")}.`,
  beschreibung: (task) =>
    `Vier Strahlen A bis D laufen im ${STOFFNAME[stoffVon(task)]} auf die Grenze zur Luft zu und treffen sich im selben Punkt. Unter der Zeichnung steht der Winkel zum Lot jedes Strahls.`,
  about: {
    task: "Vier Strahlen laufen in Glas, Wasser oder Diamant auf die Grenze zur Luft; der Winkel zum Lot steht im Bild. Das Kind kreuzt an, welche Strahlen total zurückgeworfen werden; danach laufen die Strahlen in Echtzeit.",
    mistake: "Für jeden Stoff gilt dieselbe Grenze von 45°.",
  },
};

// ---------------------------------------------------------------------------------------------------------------
// 2. Lichtleiter: bleibt der Strahl in der Faser?

const LEITER_WINKEL: Record<"glas" | "wasser", number[]> = {
  glas: [38, 40, 56, 58, 60],
  wasser: [30, 34, 36, 38, 54, 56, 58],
};

const leiter: ArtDef = {
  erzeuge(seed) {
    const next = zufall(seed);
    const stoff = wahl(next, ["glas", "glas", "wasser"] as ("glas" | "wasser")[]);
    const achse = wahl(next, LEITER_WINKEL[stoff]);
    const vorzeichen = wahl(next, [1, -1]);
    const winkel = seed % 3 === 0;
    const r = leiterRechnung({ stoff, achse, vorzeichen: vorzeichen as 1 | -1 });
    const optionen = mische(next, [
      { wert: "bleibt", text: "Er wird zurückgeworfen und bleibt in der Faser." },
      { wert: "austritt", text: "Er tritt an der Wand aus der Faser heraus." },
    ]);
    return {
      art: "lichtleiter",
      frage: winkel
        ? `Ein Strahl läuft in einer Faser aus ${STOFFNAME[stoff]}. Wie groß ist sein Winkel zum Lot, wenn er die Wand der Faser trifft? Gib ihn in Grad an.`
        : `Ein Strahl läuft in einer Faser aus ${STOFFNAME[stoff]}. Was geschieht an der ersten Wand der Faser?`,
      eingabe: winkel ? "zahl" : "wahl",
      optionen: winkel ? [] : optionen,
      richtig: winkel ? 90 - achse : r.bleibt ? "bleibt" : "austritt",
      einheit: winkel ? "°" : "",
      daten: { stoff, achse, vorzeichen, winkel: winkel ? 1 : 0 },
      fall: winkel ? "winkel" : r.bleibt ? "bleibt" : "austritt",
    };
  },
  pruefe: (task, answer) =>
    num(task, "winkel") === 1
      ? typeof answer === "number" && Math.abs(answer - Number(task.richtig)) <= 1
      : answer === task.richtig,
  grund(task, answer) {
    if (num(task, "winkel") === 1)
      return answer === num(task, "achse")
        ? "Das ist der Winkel zur Achse der Faser. Der Einfallswinkel zählt vom Lot, und das steht senkrecht auf der Wand."
        : "Zeichne an der Wand das Lot ein. Es steht senkrecht auf der Wand, die Achse der Faser läuft parallel zur Wand. Wie groß ist der Winkel zwischen Strahl und Lot?";
    return answer === "bleibt"
      ? "Der Strahl trifft die Wand unter einem zu kleinen Winkel zum Lot. Vergleiche diesen Winkel, nicht den zur Achse, mit dem Grenzwinkel des Stoffs."
      : "Hier ist der Winkel zum Lot an der Wand größer als der Grenzwinkel des Stoffs. Rechne den Winkel zum Lot aus dem Winkel zur Achse aus und vergleiche dann.";
  },
  naiv(task) {
    // Den Winkel zur Achse mit dem Grenzwinkel vergleichen, als wäre er der Winkel zum Lot
    if (num(task, "winkel") === 1) return num(task, "achse");
    return num(task, "achse") > GRENZ[stoffVon(task) as "glas"] ? "bleibt" : "austritt";
  },
  falsch: (task) =>
    num(task, "winkel") === 1 ? Number(task.richtig) + 10 : task.richtig === "bleibt" ? "austritt" : "bleibt",
  bild(task, answer, ms) {
    const p = { stoff: stoffVon(task), achse: num(task, "achse"), vorzeichen: num(task, "vorzeichen") as 1 | -1 };
    const r = leiterRechnung(p);
    const erst = dauerVon(r.punkte.slice(0, 2));
    const richtig = ms !== undefined && answer === task.richtig;
    return leiterBild({ ...p, winkelZahlen: true, aus: richtig ? (ms as number) : Math.ceil(erst) + 1 });
  },
  angaben: (task) => `Der Strahl läuft unter ${num(task, "achse")}° zur Achse der Faser.`,
  beschreibung: (task) =>
    `Eine lange, dünne Faser aus ${STOFFNAME[stoffVon(task)]}, gestrichelt ihre Achse. Ein Strahl läuft von links in die Faser, der Winkel zur Achse steht daran. Der Strahl ist bis zur ersten Wand gezeichnet.`,
  about: {
    task: "Ein Strahl läuft unter einem Winkel zur Achse in eine Faser aus Glas oder Wasser. Das Kind gibt entweder den Winkel zum Lot an der Wand an oder wählt, ob der Strahl in der Faser bleibt oder austritt; danach läuft der Strahl in Echtzeit.",
    mistake: "Der Winkel zur Achse der Faser wird wie ein Winkel zum Lot behandelt.",
  },
};

// ---------------------------------------------------------------------------------------------------------------
// 3. Derselbe Strahl in zwei Stoffen

const PAARE: { stoffe: [Stoff, Stoff]; winkel: number[] }[] = [
  { stoffe: ["glas", "diamant"], winkel: [30, 34, 36] },
  { stoffe: ["diamant", "glas"], winkel: [30, 34, 36] },
  { stoffe: ["wasser", "diamant"], winkel: [30, 36, 40, 44] },
  { stoffe: ["diamant", "wasser"], winkel: [30, 36, 40, 44] },
  { stoffe: ["wasser", "glas"], winkel: [44, 46] },
  { stoffe: ["glas", "wasser"], winkel: [44, 46] },
  // gleiches Verhalten: in beiden tritt der Strahl aus, oder in beiden wird er zurückgeworfen
  { stoffe: ["glas", "diamant"], winkel: [12, 16, 20, 52, 56, 60] },
  { stoffe: ["wasser", "diamant"], winkel: [12, 16, 20, 54, 58, 62] },
];
const VERGLEICH_FOLGE = [0, 1, 2, 3, 4, 5, 0, 2, 6, 1, 3, 5, 7, 4];

const vergleich: ArtDef = {
  erzeuge(seed) {
    const next = zufall(seed);
    const p = PAARE[VERGLEICH_FOLGE[(seed - 1) % VERGLEICH_FOLGE.length] as number] as (typeof PAARE)[number];
    const e = wahl(next, p.winkel);
    const [a, b] = p.stoffe;
    const ta = total(a, e);
    const tb = total(b, e);
    const richtig = ta && tb ? "beide" : ta ? "a" : tb ? "b" : "keiner";
    const optionen = mische(next, [
      { wert: "a", text: `Totalreflexion: nur im ${STOFFNAME[a]}` },
      { wert: "b", text: `Totalreflexion: nur im ${STOFFNAME[b]}` },
      { wert: "beide", text: "Totalreflexion: in beiden Stoffen" },
      { wert: "keiner", text: "Totalreflexion: in keinem Stoff" },
    ]);
    return {
      art: "stoffvergleich",
      frage: `Derselbe Strahl trifft im ${STOFFNAME[a]} (oben) und im ${STOFFNAME[b]} (unten) von innen auf die Grenze zur Luft. Wo wird er total zurückgeworfen?`,
      eingabe: "wahl",
      optionen,
      richtig,
      einheit: "",
      daten: { a, b, e },
      fall: richtig,
    };
  },
  pruefe: (task, answer) => answer === task.richtig,
  grund(task, answer) {
    if (answer === vergleich.naiv(task))
      return "Du hast für beide Stoffe dieselbe Grenze angenommen. Jeder Stoff hat einen eigenen Grenzwinkel. Der Strahl ist in beiden gleich, die Grenzwinkel sind es nicht.";
    return "Vergleiche den Winkel des Strahls mit dem Grenzwinkel jedes Stoffs einzeln, jeweils auf der Seite. Totalreflexion gibt es nur, wenn der Winkel größer ist.";
  },
  naiv: (task) => (num(task, "e") > 45 ? "beide" : "keiner"),
  falsch: (task) => (task.richtig === "beide" ? "keiner" : "beide"),
  bild(task, answer, ms) {
    const richtig = ms !== undefined && answer === task.richtig;
    return vergleichBild([stoffVon(task, "a"), stoffVon(task, "b")], num(task, "e"), richtig ? (ms as number) : "nein");
  },
  angaben: (task) => `Der Strahl trifft unter ${num(task, "e")}° zum Lot auf die Grenze.`,
  beschreibung: (task) =>
    `Zwei Bilder übereinander: oben ${STOFFNAME[stoffVon(task, "a")]}, unten ${STOFFNAME[stoffVon(task, "b")]}, jeweils mit der Grenze zur Luft. In beiden trifft ein Strahl unter demselben Winkel auf die Grenze.`,
  about: {
    task: "Derselbe Strahl trifft in zwei Stoffen (Glas, Wasser, Diamant) von innen auf die Grenze zur Luft. Das Kind wählt, wo er total zurückgeworfen wird; danach laufen beide Strahlen in Echtzeit.",
    mistake: "Der Stoff ist egal: überall gilt dieselbe Grenze von 45°.",
  },
};

export const TOTAL: Record<"total-strahlen" | "lichtleiter" | "stoffvergleich", ArtDef> = {
  "total-strahlen": strahlen,
  lichtleiter: leiter,
  stoffvergleich: vergleich,
};
