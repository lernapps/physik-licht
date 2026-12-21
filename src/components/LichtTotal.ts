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
      return "Deine Auswahl passt zu einer Grenze, die für alle Stoffe gleich ist. Prüfe auf der Seite, ob das stimmt, und vergleiche jeden Strahl mit dem Grenzwinkel seines Stoffs.";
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

// Winkel zur Achse, bei denen der Strahl in der Faser bleibt oder austritt (Grenzwinkel Glas 42°, Wasser 49°; keiner knapp daneben)
const LEITER_WINKEL: Record<"glas" | "wasser", { bleibt: number[]; austritt: number[] }> = {
  glas: { bleibt: [25, 30, 35, 38, 40], austritt: [54, 56, 58, 60, 65] },
  wasser: { bleibt: [25, 30, 34, 36, 38], austritt: [46, 50, 54, 56, 58] },
};
/** Die Reihenfolge der Aufgaben: Winkel zum Lot (Z), bleibt (B), tritt aus (A); gemischt, damit keine Antwort immer gleich ist. */
const LEITER_FOLGE = "AZBAZAZBAZBZABZAZBAZ";

const leiter: ArtDef = {
  erzeuge(seed) {
    const next = zufall(seed);
    for (let i = 0; i < 4; i++) next(); // die ersten Zahlen kleiner Nummern liegen eng beieinander
    const stoff = wahl(next, ["glas", "glas", "wasser"] as ("glas" | "wasser")[]);
    const kind = LEITER_FOLGE[(seed - 1) % LEITER_FOLGE.length] as "A" | "Z" | "B";
    const liste =
      kind === "Z"
        ? [...LEITER_WINKEL[stoff].bleibt, ...LEITER_WINKEL[stoff].austritt]
        : LEITER_WINKEL[stoff][kind === "B" ? "bleibt" : "austritt"];
    const achse = wahl(next, liste);
    const vorzeichen = wahl(next, [1, -1]);
    const winkel = kind === "Z";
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
        ? "Das ist der Winkel zur Achse der Faser, nicht der gesuchte Winkel. Gefragt ist der Winkel zum Lot. Zeichne an der Wand das Lot ein und überlege, wie die beiden Winkel zusammenhängen."
        : "Zeichne an der Wand das Lot ein. Es steht senkrecht auf der Wand, die Achse der Faser läuft parallel zur Wand. Wie groß ist der Winkel zwischen Strahl und Lot?";
    return "Vergleiche den Winkel zum Lot an der Wand mit dem Grenzwinkel des Stoffs (Tabelle auf der Seite). Rechne ihn aus dem Winkel zur Achse aus, die Achse selbst ist nicht das Lot.";
  },
  // „Eine Glasfaser behält das Licht“: der Strahl bleibt immer in der Faser; beim Winkel nimmt man den gezeichneten
  naiv: (task) => (num(task, "winkel") === 1 ? num(task, "achse") : "bleibt"),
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
    mistake: "Eine Faser behält das Licht immer, und der Winkel zur Achse wird wie ein Winkel zum Lot behandelt.",
  },
};

// ---------------------------------------------------------------------------------------------------------------
// 3. Derselbe Strahl in zwei Stoffen

// Fälle je Klasse: N = nur der Stoff mit der stärkeren Brechung wirft zurück, B = beide, K = keiner. Grenzwinkel: Wasser 49°,
// Glas 42°, Diamant 24°. Die Winkel liegen so, dass weder „Diamant funkelt“ noch „ab 45°“ allein die Lösung gibt.
const STAERKE: Record<Stoff, number> = { luft: 0, wasser: 1, glas: 2, diamant: 3 };
const PAARE: Record<"N" | "B" | "K", { stoffe: [Stoff, Stoff]; winkel: number[] }[]> = {
  N: [
    { stoffe: ["wasser", "diamant"], winkel: [30, 36, 40, 44] },
    { stoffe: ["glas", "diamant"], winkel: [30, 34, 36, 40] },
    { stoffe: ["wasser", "glas"], winkel: [44, 46, 48] },
  ],
  B: [
    { stoffe: ["glas", "diamant"], winkel: [43, 44, 46] },
    { stoffe: ["wasser", "diamant"], winkel: [50, 54, 58] },
    { stoffe: ["wasser", "glas"], winkel: [50, 54, 58] },
  ],
  K: [
    { stoffe: ["glas", "diamant"], winkel: [12, 16, 20, 22] },
    { stoffe: ["wasser", "diamant"], winkel: [12, 16, 20, 22] },
    { stoffe: ["wasser", "glas"], winkel: [30, 34, 38, 40] },
  ],
};
/** Die Reihenfolge der Klassen: 5 von 20 Aufgaben haben „nur im Stoff mit der stärkeren Brechung“ als Lösung. */
const VERGLEICH_FOLGE = "BKNKBBNKBKNBKBNKBNKB";

const vergleich: ArtDef = {
  erzeuge(seed) {
    const next = zufall(seed);
    for (let i = 0; i < 4; i++) next(); // die ersten Zahlen kleiner Nummern liegen eng beieinander
    const klasse = VERGLEICH_FOLGE[(seed - 1) % VERGLEICH_FOLGE.length] as "N" | "B" | "K";
    const p = wahl(next, PAARE[klasse]);
    const e = wahl(next, p.winkel);
    const [a, b] = next() < 0.5 ? p.stoffe : ([p.stoffe[1], p.stoffe[0]] as [Stoff, Stoff]);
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
      frage: `Derselbe Strahl trifft im ${STOFFNAME[a]} (oben) und im ${STOFFNAME[b]} (unten) von innen auf die Grenze zur Luft. Der Winkel zum Lot steht an der Zeichnung. Wo wird der Strahl total zurückgeworfen?`,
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
      return "Du hast nur auf den Stoff geschaut, der das Licht stärker bricht. Ob es zur Totalreflexion kommt, hängt auch vom Winkel ab. Lies ihn an der Zeichnung ab und vergleiche ihn mit dem Grenzwinkel jedes Stoffs.";
    return "Vergleiche den Winkel des Strahls mit dem Grenzwinkel jedes Stoffs einzeln (Tabelle auf der Seite). Totalreflexion gibt es nur, wenn der Winkel größer ist als der Grenzwinkel.";
  },
  // „Diamant funkelt“: nur der Stoff, der das Licht stärker bricht, wirft zurück
  naiv: (task) => (STAERKE[stoffVon(task, "a")] > STAERKE[stoffVon(task, "b")] ? "a" : "b"),
  falsch: (task) => (task.richtig === "beide" ? "keiner" : "beide"),
  bild(task, answer, ms) {
    const richtig = ms !== undefined && answer === task.richtig;
    return vergleichBild([stoffVon(task, "a"), stoffVon(task, "b")], num(task, "e"), richtig ? (ms as number) : "nein");
  },
  angaben: (task) => `Der Strahl trifft unter ${num(task, "e")}° zum Lot auf die Grenze.`,
  beschreibung: (task) =>
    `Zwei Bilder übereinander: oben ${STOFFNAME[stoffVon(task, "a")]}, unten ${STOFFNAME[stoffVon(task, "b")]}, jeweils mit der Grenze zur Luft. In beiden trifft ein Strahl unter demselben Winkel auf die Grenze, der Winkel zum Lot steht daran.`,
  about: {
    task: "Derselbe Strahl trifft in zwei Stoffen (Glas, Wasser, Diamant) von innen auf die Grenze zur Luft; der Winkel zum Lot steht an der Zeichnung. Das Kind wählt, wo er total zurückgeworfen wird; danach laufen beide Strahlen in Echtzeit.",
    mistake:
      "Nur der Stoff, der das Licht stärker bricht („Diamant funkelt“), wirft den Strahl zurück, der andere nie.",
  },
};

export const TOTAL: Record<"total-strahlen" | "lichtleiter" | "stoffvergleich", ArtDef> = {
  "total-strahlen": strahlen,
  lichtleiter: leiter,
  stoffvergleich: vergleich,
};
