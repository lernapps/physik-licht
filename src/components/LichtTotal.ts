// Aufgaben zur Totalreflexion: welche Strahlen im Stoff werden total zurückgeworfen, welche Strahlen bleiben im
// Lichtleiter, derselbe Strahl in drei Stoffen. Die Szene steht in `task.daten`; Zeichnung und Prüfung rechnen mit `grenzeRechnung`,
// `leiterRechnung` und `verfolge`. Die Grenzwinkel stehen als gerundete Werte auf der Seite (Glas 42°, Wasser 49°, Diamant 24°).
import { STOFFNAME, mische, wahl, zufall } from "./Licht.ts";
import type { Stoff } from "./Licht.ts";
import { LEITERNAME, dreiBild, faecherBild, faserBild, faserTreffer, grenzeRechnung } from "./LichtZeichnung.ts";
import { BUCHSTABEN, einmal, nimm, reihum } from "./LichtTypen.ts";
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
// Glas seltener: für Glas gibt „42° gilt für jeden Stoff“ die richtige Antwort
const STOFF_FOLGE = ["wasser", "diamant", "glas", "wasser", "diamant"] as const;
const faecherListe = einmal(() => {
  const next = zufall(4711);
  const je: Record<string, number[][]> = {};
  for (const stoff of ["glas", "wasser", "diamant"] as const) {
    const t = FAECHER[stoff];
    const liste: number[][] = [];
    for (let i = 0; i < 4000 && liste.length < 40; i++) {
      const wahlen = [wahl(next, t.zone), wahl(next, t.tir), wahl(next, t.aus), wahl(next, [...t.aus, ...t.tir])];
      const ok = wahlen.every((a, k) => wahlen.every((b, j) => j <= k || Math.abs(a - b) >= FAECHER_ABSTAND));
      const winkel = mische(next, wahlen);
      if (ok && !liste.some((w) => w.join(",") === winkel.join(","))) liste.push(winkel);
    }
    je[stoff] = liste;
  }
  const zaehler: Record<string, number> = { glas: 0, wasser: 0, diamant: 0 };
  return Array.from({ length: 67 }, (_, i) => {
    const stoff = STOFF_FOLGE[i % STOFF_FOLGE.length] as keyof typeof FAECHER;
    const liste = je[stoff] as number[][];
    const k = zaehler[stoff] ?? 0;
    zaehler[stoff] = k + 1;
    return { stoff, winkel: liste[k % liste.length] as number[] };
  });
});

const strahlen: ArtDef = {
  erzeuge(seed) {
    const { stoff, winkel } = nimm(faecherListe(), seed);
    const richtig = winkel.map((w, i) => (total(stoff, w) ? (BUCHSTABEN[i] as string) : "")).filter((x) => x !== "");
    const daten: Record<string, number | string> = { stoff };
    winkel.forEach((w, i) => (daten[`w${i}`] = w));
    return {
      art: "total-strahlen",
      frage: `Vier Strahlen im ${STOFFNAME[stoff]} treffen von innen auf die Grenze zur Luft. Der Winkel zum Lot steht an jedem Strahl. Welche Strahlen werden total zurückgeworfen?`,
      eingabe: "mehrfach",
      legende: "Deine Antwort: Diese Strahlen werden total zurückgeworfen",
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
  // dazu „der Grenzwinkel von Glas (42°) gilt für jeden Stoff“ und „flache Strahlen treten aus, steile werden zurückgeworfen“
  naivAlle: (task) => {
    const g = GRENZ[stoffVon(task) as keyof typeof GRENZ];
    const wo = (regel: (w: number) => boolean): string =>
      [0, 1, 2, 3]
        .filter((i) => regel(num(task, `w${i}`)))
        .map((i) => BUCHSTABEN[i] as string)
        .join(",");
    return [strahlen.naiv(task), wo((w) => w > 42), wo((w) => w < g)];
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
// 2. Lichtleiter: vier Strahlen laufen unter verschiedenen Winkeln zur Achse in eine Faser aus Glas oder einen
// Wasserstrahl. Welche bleiben drin? Man braucht: Winkel zum Lot = 90° − Winkel zur Achse, und den Grenzwinkel.

type LeiterStoff = "glas" | "wasser";
/** Winkel zur Achse, die nicht knapp am Rand liegen (Glas bleibt bis 48°, Wasser bis 41°). */
const LEITER_WINKEL: Record<LeiterStoff, { drin: number[]; raus: number[]; falle: number[] }> = {
  // falle: zwischen 45° und dem Rand; dort irren „flach bleibt drin“ und „ab 45° …“
  glas: { drin: [12, 18, 24, 30, 36, 40], raus: [52, 56, 60, 64, 70], falle: [46] },
  wasser: { drin: [12, 18, 24, 30, 36], raus: [48, 52, 56, 60, 66, 70], falle: [43] },
};
const leiterBleibt = (stoff: Stoff, achse: number): boolean => 90 - achse > GRENZ[stoff as LeiterStoff];
interface LeiterFall {
  stoff: LeiterStoff;
  winkel: number[];
  seiten: (1 | -1)[];
}
/** Ob die Treffpunkte an derselben Wand weit genug auseinander liegen (Bildpunkte), damit die Buchstaben lesbar sind. */
function leiterLesbar(winkel: number[], seiten: number[]): boolean {
  return winkel.every((a, i) =>
    winkel.every((b, j) => j <= i || seiten[i] !== seiten[j] || Math.abs(faserTreffer(a) - faserTreffer(b)) * 20 >= 22),
  );
}
const leiterListe = einmal(() => {
  const liste: LeiterFall[] = [];
  const next = zufall(4242);
  for (const stoff of ["glas", "wasser"] as LeiterStoff[]) {
    const t = LEITER_WINKEL[stoff];
    const alle = [...t.drin, ...t.raus, ...t.falle];
    for (let i = 0; i < 600; i++) {
      // ein Strahl in der Falle, die anderen drei aus allen Winkeln
      const w = [
        t.falle[0] as number,
        ...mische(
          next,
          alle.filter((x) => !t.falle.includes(x)),
        ).slice(0, 3),
      ];
      const winkel = mische(next, w);
      const drin = winkel.filter((a) => leiterBleibt(stoff, a)).length;
      if (drin === 0 || drin === 4) continue;
      // abwechselnd nach oben und unten, nach der Größe geordnet
      const rang = [...winkel].sort((a, b) => a - b);
      const s0 = next() < 0.5 ? 1 : -1;
      const seiten = winkel.map((a) => (rang.indexOf(a) % 2 === 0 ? s0 : -s0) as 1 | -1);
      if (!leiterLesbar(winkel, seiten)) continue;
      const schluessel = `${stoff}:${winkel.join(",")}`;
      if (liste.some((f) => `${f.stoff}:${f.winkel.join(",")}` === schluessel)) continue;
      liste.push({ stoff, winkel, seiten });
    }
  }
  return reihum(liste, (f) => f.winkel.map((a) => (leiterBleibt(f.stoff, a) ? 1 : 0)).join(""), 97);
});
const leiterWinkel = (task: Task): number[] => [0, 1, 2, 3].map((i) => num(task, `w${i}`));
const auswahl = (task: Task, regel: (a: number) => boolean): string =>
  leiterWinkel(task)
    .map((a, i) => (regel(a) ? (BUCHSTABEN[i] as string) : ""))
    .filter((b) => b !== "")
    .join(",");

const leiter: ArtDef = {
  fest: true,
  erzeuge(seed) {
    const f = nimm(leiterListe(), seed);
    const daten: Record<string, number | string> = { stoff: f.stoff };
    f.winkel.forEach((w, i) => {
      daten[`w${i}`] = w;
      daten[`s${i}`] = f.seiten[i] as number;
    });
    const richtig = f.winkel
      .map((a, i) => (leiterBleibt(f.stoff, a) ? (BUCHSTABEN[i] as string) : ""))
      .filter((b) => b !== "");
    return {
      art: "lichtleiter",
      frage:
        "Vier Strahlen laufen von links in den Lichtleiter. Unter der Zeichnung steht der Winkel jedes Strahls zur Achse. Welche Strahlen bleiben im Lichtleiter?",
      eingabe: "mehrfach",
      legende: "Deine Antwort: Diese Strahlen bleiben im Lichtleiter",
      optionen: f.winkel.map((_, i) => ({ wert: BUCHSTABEN[i] as string, text: `Strahl ${BUCHSTABEN[i]}` })),
      richtig: richtig.join(","),
      einheit: "",
      daten,
      fall: f.stoff,
    };
  },
  pruefe: (task, answer) => menge(answer).join(",") === menge(task.richtig).join(","),
  grund(task, answer) {
    const stoff = stoffVon(task);
    const w = (b: string): number => num(task, `w${BUCHSTABEN.indexOf(b)}`);
    const n = leiter.naivAlle?.(task) ?? [];
    if (menge(answer).join(",") === menge(n[0] ?? "").join(","))
      return "Du hast den Winkel zur Achse mit dem Grenzwinkel verglichen. Der Grenzwinkel gilt aber zum Lot, und das Lot steht senkrecht auf der Wand.";
    if (menge(answer).some((b) => !leiterBleibt(stoff, w(b))))
      return "Mindestens einer deiner Strahlen tritt an der Wand aus. Rechne für jeden Strahl den Winkel zum Lot aus und vergleiche ihn mit dem Grenzwinkel in der Tabelle.";
    return "Dir fehlt mindestens ein Strahl, der drin bleibt. Rechne für jeden Strahl den Winkel zum Lot aus und vergleiche ihn mit dem Grenzwinkel in der Tabelle.";
  },
  // „Der Grenzwinkel gilt zur Achse“: bleibt, wenn der Winkel zur Achse größer als der Grenzwinkel ist
  naiv: (task) => auswahl(task, (a) => a > GRENZ[stoffVon(task) as LeiterStoff]),
  // dazu „ab 45° bleibt alles drin“ (am Winkel zur Achse) und „flach bleibt drin“ (unter 45° zur Achse)
  naivAlle: (task) => [leiter.naiv(task), auswahl(task, (a) => a > 45), auswahl(task, (a) => a < 45)],
  falsch(task) {
    const richtig = menge(task.richtig);
    return [0, 1, 2, 3]
      .map((i) => BUCHSTABEN[i] as string)
      .filter((b) => !richtig.includes(b))
      .join(",");
  },
  bild(task, answer, ms) {
    const richtig =
      ms !== undefined && answer !== undefined && menge(answer).join(",") === menge(task.richtig).join(",");
    return faserBild({
      stoff: stoffVon(task),
      winkel: leiterWinkel(task),
      seiten: [0, 1, 2, 3].map((i) => num(task, `s${i}`) as 1 | -1),
      aus: richtig ? (ms as number) : "nein",
      gewaehlt: answer === undefined ? [] : menge(answer),
    });
  },
  angaben: (task) =>
    `Der Lichtleiter ist ein${stoffVon(task) === "glas" ? "e Faser aus Glas" : " dünner Wasserstrahl"}. Winkel zur Achse: ${[0, 1, 2, 3].map((i) => `${BUCHSTABEN[i]} ${num(task, `w${i}`)}°`).join(", ")}.`,
  beschreibung: (task) =>
    `Ein Lichtleiter (${LEITERNAME[stoffVon(task)]}), seine Achse strichpunktiert. Vier Strahlen A bis D laufen vom linken Ende schräg zur Wand, an jedem Treffpunkt steht das Lot gestrichelt. Unter der Zeichnung steht der Winkel jedes Strahls zur Achse.`,
  about: {
    task: "Vier Strahlen laufen unter verschiedenen Winkeln zur Achse in eine Faser aus Glas oder einen Wasserstrahl; die Winkel stehen unter der Zeichnung, an jedem Treffpunkt ist das Lot gezeichnet. Das Kind kreuzt an, welche Strahlen im Lichtleiter bleiben; danach laufen die Strahlen in Echtzeit.",
    mistake: "Der Grenzwinkel gilt für den Winkel zur Achse (richtig: zum Lot, also 90° minus Winkel zur Achse).",
  },
};

// ---------------------------------------------------------------------------------------------------------------
// 3. Derselbe Strahl in Wasser, Glas und Diamant: wo wird er total zurückgeworfen? Möglich sind nur vier Antworten:
// in keinem Stoff, nur im Diamant, im Glas und im Diamant, in allen drei.

type Klasse = "keiner" | "diamant" | "glas-diamant" | "alle";
const KLASSE_TEXT: Record<Klasse, string> = {
  keiner: "Totalreflexion in keinem Stoff",
  diamant: "Totalreflexion nur im Diamant",
  "glas-diamant": "Totalreflexion im Glas und im Diamant",
  alle: "Totalreflexion in allen drei Stoffen",
};
const KLASSEN: Klasse[] = ["keiner", "diamant", "glas-diamant", "alle"];
/** Winkel zum Lot je Klasse, keiner knapp am Grenzwinkel (Wasser 49°, Glas 42°, Diamant 24°). */
const KLASSE_WINKEL: Record<Klasse, number[]> = {
  keiner: [8, 12, 16, 20],
  diamant: [28, 30, 32, 34, 36, 38, 40],
  "glas-diamant": [43, 44, 45, 46, 47, 48],
  alle: [52, 56, 60, 64],
};
/** Wie oft jede Klasse vorkommt (je 20 Aufgaben): „nur Diamant“ und die Fälle über und unter allen Grenzwinkeln seltener. */
const KLASSE_FOLGE = "GDGGDGGAKDGAKDGKADGD";
const KLASSE_VON: Record<string, Klasse> = { G: "glas-diamant", D: "diamant", A: "alle", K: "keiner" };
const REIHEN: Stoff[][] = [
  ["glas", "wasser", "diamant"],
  ["diamant", "glas", "wasser"],
  ["wasser", "diamant", "glas"],
  ["glas", "diamant", "wasser"],
  ["wasser", "glas", "diamant"],
  ["diamant", "wasser", "glas"],
];
/** Der Platz der richtigen Antwort: je 20 Aufgaben fünfmal A, B, C und D, in gemischter Folge. */
const PLATZ = einmal(() => mische(zufall(7), [0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3]));
const klasseVon = (e: number): Klasse =>
  total("wasser", e) ? "alle" : total("glas", e) ? "glas-diamant" : total("diamant", e) ? "diamant" : "keiner";

const vergleich: ArtDef = {
  fest: true,
  erzeuge(seed) {
    const klasse = KLASSE_VON[KLASSE_FOLGE[(seed - 1) % KLASSE_FOLGE.length] as string] as Klasse;
    // die wievielte Aufgabe dieser Klasse: Winkel und Reihenfolge der Stoffe wechseln von Mal zu Mal
    const k = Array.from(
      { length: seed },
      (_, i) => KLASSE_VON[KLASSE_FOLGE[i % KLASSE_FOLGE.length] as string],
    ).filter((x) => x === klasse).length;
    const winkel = KLASSE_WINKEL[klasse];
    const e = winkel[(k - 1) % winkel.length] as number;
    // die Reihenfolge der Stoffe wechselt erst, wenn alle Winkel der Klasse einmal dran waren
    const stoffe = REIHEN[Math.floor((k - 1) / winkel.length) % REIHEN.length] as Stoff[];
    // die richtige Antwort steht reihum auf A, B, C, D; die anderen in fester Folge dahinter
    const platz = PLATZ()[(seed - 1) % 20] as number;
    const andere = KLASSEN.filter((x) => x !== klasse);
    const folge = [...andere.slice(0, platz), klasse, ...andere.slice(platz)];
    return {
      art: "stoffvergleich",
      frage:
        "Derselbe Strahl trifft in drei Stoffen von innen auf die Grenze zur Luft, immer unter demselben Winkel zum Lot. Wo wird er total zurückgeworfen?",
      eingabe: "wahl",
      optionen: folge.map((x, i) => ({ wert: BUCHSTABEN[i] as string, text: KLASSE_TEXT[x] })),
      richtig: BUCHSTABEN[platz] as string,
      einheit: "",
      daten: { e, stoffe: stoffe.join(","), folge: folge.join(",") },
      fall: klasse,
    };
  },
  pruefe: (task, answer) => answer === task.richtig,
  grund(task, answer) {
    const k = klasseAus(task, String(answer));
    if (k === "diamant" && klasseVon(num(task, "e")) !== "diamant")
      return "Du hast nur auf den Stoff geschaut, der das Licht am stärksten bricht. Ob es zur Totalreflexion kommt, hängt auch vom Winkel ab. Vergleiche ihn mit dem Grenzwinkel jedes Stoffs.";
    return "Vergleiche den Winkel zum Lot mit dem Grenzwinkel jedes Stoffs einzeln (Tabelle „Grenzwinkel gegen Luft“). Totalreflexion gibt es nur, wenn der Winkel größer ist als der Grenzwinkel.";
  },
  // „Diamant funkelt“: nur im Diamant
  naiv: (task) => platzVon(task, "diamant"),
  // dazu „ab 45° überall, sonst nirgends“ und „der Grenzwinkel von Glas (42°) gilt für jeden Stoff“
  naivAlle: (task) => {
    const e = num(task, "e");
    return [
      vergleich.naiv(task),
      platzVon(task, e > 45 ? "alle" : "keiner"),
      platzVon(task, e > 42 ? "alle" : "keiner"),
    ];
  },
  falsch: (task) => (task.richtig === "A" ? "B" : "A"),
  bild(task, answer, ms) {
    const richtig = ms !== undefined && answer === task.richtig;
    return dreiBild(text(task, "stoffe").split(",") as Stoff[], num(task, "e"), richtig ? (ms as number) : "nein");
  },
  angaben: (task) =>
    `Von oben nach unten: ${(text(task, "stoffe").split(",") as Stoff[]).map((x) => STOFFNAME[x]).join(", ")}. Der Strahl trifft jedes Mal unter ${num(task, "e")}° zum Lot auf die Grenze zur Luft.`,
  beschreibung: () =>
    "Drei kleine Bilder übereinander, je ein durchsichtiger Stoff unten und Luft oben. In jedem trifft ein Strahl unter demselben Winkel zum Lot auf die Grenze, der Winkel steht daran. Die Namen der Stoffe stehen links unten.",
  about: {
    task: "Derselbe Strahl trifft in Wasser, Glas und Diamant (in wechselnder Reihenfolge übereinander) von innen auf die Grenze zur Luft; der Winkel zum Lot steht an der Zeichnung. Das Kind wählt, in welchen Stoffen er total zurückgeworfen wird (keiner, nur Diamant, Glas und Diamant, alle drei); danach laufen die Strahlen in Echtzeit.",
    mistake: "Nur der Stoff, der das Licht am stärksten bricht („Diamant funkelt“), wirft den Strahl zurück.",
  },
};
const klasseAus = (task: Task, b: string): Klasse | undefined =>
  text(task, "folge").split(",")[BUCHSTABEN.indexOf(b)] as Klasse | undefined;
const platzVon = (task: Task, k: Klasse): string => BUCHSTABEN[text(task, "folge").split(",").indexOf(k)] as string;

export const TOTAL: Record<"total-strahlen" | "lichtleiter" | "stoffvergleich", ArtDef> = {
  "total-strahlen": strahlen,
  lichtleiter: leiter,
  stoffvergleich: vergleich,
};
