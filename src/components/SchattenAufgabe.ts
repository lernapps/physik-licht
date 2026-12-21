// Die Logik von SchattenAufgabe.vue: Aufgaben zu Lochblenden, Weg des Lichts ins Auge, Schatten, Streuung und Nebel. Rein
// und deterministisch: gleicher Seed, gleiche Aufgabe. Die Prüfung rechnet mit Schatten.ts und Licht.ts, wie die Anzeige.
// Die Zahlen einer Aufgabe stehen in der Zeichnung (Gitter in cm), nicht im Aufgabentext.
import { mische, v, wahl, zahl, zufall } from "./Licht.ts";
import {
  BUENDEL,
  abstandStrahl,
  augenSzene,
  breiten,
  buchstabe,
  fleckGerade,
  flaecheSzene,
  intervall,
  klasse,
  nebelSzene,
  schattenSzene,
  siehtBall,
  siehtFleck,
  siehtMarke,
  ballHell,
} from "./Schatten.ts";
import type { BoxProps, SchattenSzene, WegCode } from "./Schatten.ts";

export type Art = "fleck" | "ausrichten" | "weg" | "augen" | "punkte" | "aenderung" | "blickpunkte" | "nebel";

export interface Props {
  art: Art;
  /** Die Frage über der Zeichnung. */
  frage: string;
}

export type Answer = string | number;

export interface Task {
  art: Art;
  /** Die Zeichnungen: eine, bei „weg“ vier zur Auswahl. */
  boxen: BoxProps[];
  richtig: Answer;
  /** wahl: eine Marke oder ein Bild; mehrfach: mehrere Augen oder Marken; regler: eine Höhe; drei: drei Punkte einordnen. */
  eingabe: "wahl" | "mehrfach" | "regler" | "drei" | "bilder";
  optionen: { wert: string; text: string }[];
  /** Ein Satz über der Zeichnung: was geschieht oder was du siehst (leer: keiner). */
  lage: string;
  /** Was nach richtiger Antwort an der Zeichnung dazukommt. */
  danach: Partial<BoxProps>;
  /** Die Zahlen der Aufgabe für den Tutor und die Rückmeldung. */
  daten: Record<string, number | string>;
  fall: string;
}

const rng = (seed: number, salz: number) => zufall(seed * 7919 + salz * 104729);
const ganz = (next: () => number, lo: number, hi: number): number => lo + Math.floor(next() * (hi - lo + 1));
function suche<T>(next: () => number, f: (n: () => number) => T | undefined, max = 800): T {
  for (let i = 0; i < max; i++) {
    const r = f(next);
    if (r !== undefined) return r;
  }
  throw new Error("Keine Aufgabe gefunden");
}
const rund = (x: number): number => Math.round(x * 1e6) / 1e6;
const einzigartig = (liste: number[]): number[] => liste.filter((x, i) => liste.indexOf(x) === i);

/** Die Antwort einer Mehrfachwahl, geordnet: „A,C“ oder „keine“. */
const menge = (buchstaben: string[]): string => (buchstaben.length === 0 ? "keine" : [...buchstaben].sort().join(","));
const normal = (a: Answer): Answer =>
  typeof a === "string" && a.includes(",")
    ? a
        .split(",")
        .map((s) => s.trim())
        .sort()
        .join(",")
    : a;

// ---------------------------------------------------------------------------------------------------------------
// Fleck: wo trifft das Licht durch die Lochblende den Schirm?

function fleck(seed: number): Task {
  const next = rng(seed, 1);
  return suche(next, (n) => {
    const lx = wahl(n, [2, 3, 4, 5]);
    const a = wahl(n, [4, 6, 8, 12]);
    const k = 24 / a;
    const ly = ganz(n, 3, 10);
    const d = wahl(n, [-3, -2, -1, 1, 2, 3]);
    const hy = ly + d;
    const ziel = rund(fleckGerade(v(lx, ly), lx + a, hy, lx + 24));
    if (ziel < 1 || ziel > 12 || !Number.isInteger(ziel)) return undefined;
    // falsche Marken sind echte Fehlvorstellungen: gleiche Höhe wie die Lampe, Höhe des Lochs, nicht umgekehrt, Abstand vergessen
    // die Marken liegen mindestens 2 cm auseinander: der Strahl entscheidet, nicht ein Schätzen zwischen Nachbarn
    const kandidaten = einzigartig([ly, hy, ly - d * k, ly + 2 * d, ly + d * (k + 1), ly + d * (k - 1)]).filter(
      (h) => h >= 1 && h <= 12 && h !== ziel,
    );
    const gewaehlt: number[] = [ziel];
    for (const h of kandidaten) if (gewaehlt.every((g) => Math.abs(g - h) >= 2)) gewaehlt.push(h);
    if (gewaehlt.length < 5 || !gewaehlt.includes(ly)) return undefined;
    const marken = gewaehlt.slice(0, 5).sort((x, y) => x - y);
    const box: BoxProps = {
      name: "Eine Lampe, eine Blende mit einem Loch und ein Schirm mit fünf Marken",
      art: "blenden",
      lampeX: lx,
      lampeY: ly,
      blendeX: lx + a,
      lochY: hy,
      schirmX: lx + 24,
      marken,
    };
    return {
      art: "fleck",
      boxen: [box],
      richtig: buchstabe(marken.indexOf(ziel)),
      eingabe: "wahl",
      optionen: marken.map((_, i) => ({ wert: buchstabe(i), text: `Marke ${buchstabe(i)}` })),
      danach: { zeigen: ["strahl"] },
      lage: "",
      daten: { lampeX: lx, lampe: ly, blendeX: lx + a, loch: hy, schirmX: lx + 24, ziel, marken: marken.join(",") },
      fall: "fleck",
    };
  });
}

// ---------------------------------------------------------------------------------------------------------------
// Ausrichten: wo muss das Loch der mittleren Blende liegen?

interface Ausricht {
  x1: number;
  x2: number;
  x3: number;
  y1: number;
  y2: number;
  y3: number;
  yl: number;
}
let AUSRICHT: Ausricht[] | undefined;
function ausrichtListe(): Ausricht[] {
  if (AUSRICHT) return AUSRICHT;
  const liste: Ausricht[] = [];
  for (const x1 of [5, 6, 7, 8, 9, 10])
    for (const x2 of [9, 10, 11, 12, 13, 14, 15, 16, 17])
      for (const x3 of [17, 18, 19, 20, 21, 22, 23, 24])
        for (let y1 = 1; y1 <= 12; y1++)
          for (let y3 = 1; y3 <= 12; y3++) {
            if (!(x1 < x2 && x2 < x3 && x2 - x1 !== x3 - x2)) continue;
            const dy = y3 - y1;
            if (Math.abs(dy) < 2 || Math.abs(dy) > 8) continue;
            const y2 = y1 + (dy * (x2 - x1)) / (x3 - x1);
            const yl = y1 - (dy * (x1 - 2)) / (x3 - x1);
            const ys = y1 + (dy * (28 - x1)) / (x3 - x1);
            if (!Number.isInteger(y2) || !Number.isInteger(yl)) continue;
            if (y2 < 1 || y2 > 12 || yl < 1 || yl > 12 || ys < 1 || ys > 12) continue;
            // der Regler startet bei 6 cm: der Startwert ist nie die Lösung
            if (y2 === 6) continue;
            // die Mitte der beiden Löcher und die Höhe der Lampe sind falsche Antworten
            if (Math.abs(y2 - (y1 + y3) / 2) < 1 || Math.abs(y2 - yl) < 1) continue;
            liste.push({ x1, x2, x3, y1, y2, y3, yl });
          }
  AUSRICHT = liste;
  return liste;
}

function ausrichten(seed: number): Task {
  const next = rng(seed, 2);
  const l = wahl(next, ausrichtListe());
  const box: BoxProps = {
    name: "Eine Lampe, drei Blenden mit je einem Loch und ein Schirm; das Loch der mittleren Blende kannst du verschieben",
    art: "blenden",
    lampeX: 2,
    lampeY: l.yl,
    blendeX: l.x1,
    lochY: l.y1,
    blende2X: l.x2,
    blende3X: l.x3,
    loch3Y: l.y3,
    schirmX: 28,
  };
  return {
    art: "ausrichten",
    boxen: [box],
    richtig: l.y2,
    eingabe: "regler",
    optionen: [],
    danach: { zeigen: ["strahl"], loch2Y: l.y2 },
    lage: "",
    daten: { lampe: l.yl, x1: l.x1, y1: l.y1, x2: l.x2, x3: l.x3, y3: l.y3, ziel: l.y2 },
    fall: "ausrichten",
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Weg des Lichts ins Auge: vier Bilder zur Auswahl

interface WegFall {
  quelle: string;
  ding: string;
  spiegel?: boolean;
  /** Was man sieht: das Ding (beleuchtet) oder die Quelle selbst. */
  sieht: "ding" | "quelle";
  text: string;
}
const WEGE: readonly WegFall[] = [
  {
    quelle: "Lampe",
    ding: "Ball",
    sieht: "ding",
    text: "Der Raum ist dunkel, nur die Lampe leuchtet. Du siehst den Ball.",
  },
  {
    quelle: "Lampe",
    ding: "Ball",
    sieht: "quelle",
    text: "Der Raum ist dunkel, nur die Lampe leuchtet. Du siehst die Lampe.",
  },
  {
    quelle: "Sonne",
    ding: "Mond",
    sieht: "ding",
    text: "Es ist Nacht. Die Sonne scheint auf den Mond. Du siehst den Mond.",
  },
  {
    quelle: "Lampe",
    ding: "Spiegel",
    spiegel: true,
    sieht: "ding",
    text: "Du blickst in einen Spiegel und siehst darin die Lampe.",
  },
  { quelle: "Kerze", ding: "Apfel", sieht: "quelle", text: "Im dunklen Raum brennt eine Kerze. Du siehst die Kerze." },
  {
    quelle: "Sonne",
    ding: "Venus",
    sieht: "ding",
    text: "Am Abend siehst du den Planeten Venus. Die Sonne scheint auf ihn.",
  },
  {
    quelle: "Taschenlampe",
    ding: "Apfel",
    sieht: "ding",
    text: "Im dunklen Raum leuchtet eine Taschenlampe auf einen Apfel. Du siehst den Apfel.",
  },
  {
    quelle: "Scheinwerfer",
    ding: "Ball",
    sieht: "quelle",
    text: "In der Nacht steht ein Auto mit Scheinwerfern am Weg. Du siehst die Scheinwerfer.",
  },
];

function weg(seed: number): Task {
  const next = rng(seed, 3);
  const f = WEGE[(seed - 1) % WEGE.length] as WegFall;
  const richtigCode: WegCode = f.sieht === "ding" ? "QDA" : "QA";
  const falsch: WegCode[] = f.sieht === "ding" ? ["AD", "DA", "QD"] : ["AQ", "QDA", "QD"];
  const codes = mische(next, [richtigCode, ...falsch]);
  const boxen = codes.map((code): BoxProps => ({
    name: `Weg des Lichts: ${CODE_TEXT[code]}`,
    art: "sehen",
    bild: "weg",
    weg: code,
    quelle: f.quelle,
    ding: f.ding,
    spiegel: f.spiegel ?? false,
  }));
  return {
    art: "weg",
    boxen,
    richtig: String(codes.indexOf(richtigCode) + 1),
    eingabe: "bilder",
    optionen: codes.map((_, i) => ({ wert: String(i + 1), text: `Bild ${i + 1}` })),
    danach: {},
    lage: f.text,
    daten: { fall: (seed - 1) % WEGE.length, codes: codes.join(","), text: f.text, quelle: f.quelle },
    fall: f.sieht,
  };
}
const CODE_TEXT: Record<WegCode, string> = {
  QDA: "Pfeile von der Quelle zum Ding und vom Ding zum Auge",
  QA: "Pfeil von der Quelle zum Auge",
  AD: "Pfeil vom Auge zum Ding",
  DA: "Pfeil vom Ding zum Auge, keiner von der Quelle",
  QD: "Pfeil von der Quelle zum Ding, keiner zum Auge",
  AQ: "Pfeil vom Auge zur Quelle",
};

// ---------------------------------------------------------------------------------------------------------------
// Augen: wer sieht den Ball?

function augen(seed: number): Task {
  const next = rng(seed, 4);
  const dunkel = seed % 5 === 0 || seed % 5 === 3;
  return suche(next, (n) => {
    const ly = ganz(n, 5, 11);
    const by = ganz(n, 3, 6);
    // die Augen liegen übereinander mit Platz zwischen sich
    const unten = ganz(n, 4, 7) / 2;
    const ys = [unten];
    for (let k = 0; k < 3; k++) ys.push((ys[k] as number) + wahl(n, [2.5, 3, 3.5]));
    if ((ys[3] as number) > 11) return undefined;
    ys.reverse();
    const px = wahl(n, [19, 20, 21]);
    const von = ganz(n, 2, 6);
    const bis = von + ganz(n, 3, 5);
    const box: BoxProps = {
      name: "Eine Lampe, ein Ball, eine Pappe und vier Augen A bis D",
      art: "sehen",
      bild: "augen",
      lampeX: 3,
      lampeY: ly,
      ballX: 14,
      ballY: by,
      punkteX: [27, 27, 27, 27],
      punkteY: ys,
    };
    if (dunkel) {
      // die Pappe steht zwischen Lampe und Ball: der Ball bleibt dunkel
      const c = ly + ((by - ly) * (8 - 3)) / (14 - 3);
      Object.assign(box, { pappeX: 8, pappeVon: Math.max(0, c - 1.7), pappeBis: c + 1.7 });
    } else {
      Object.assign(box, { pappeX: px, pappeVon: von, pappeBis: bis });
      // jede Sichtlinie vom Ball zu einem Auge muss mit Abstand an der Pappe vorbei oder durch sie gehen
      for (const y of ys) {
        const c = by + ((y - by) * (px - 14)) / (27 - 14);
        if (Math.abs(c - von) < 0.7 || Math.abs(c - bis) < 0.7) return undefined;
      }
    }
    const s = augenSzene(box);
    // und das Licht der Lampe muss den Ball mit Abstand erreichen oder mit Abstand verfehlen
    if (!dunkel) {
      if (!ballHell(s)) return undefined;
    } else if (ballHell(s)) return undefined;
    const sehen = ys.map((_, i) => i).filter((i) => siehtBall(s, i));
    if (!dunkel && (sehen.length === 0 || sehen.length === ys.length)) return undefined;
    return {
      art: "augen",
      boxen: [box],
      richtig: menge(sehen.map(buchstabe)),
      eingabe: "mehrfach",
      optionen: [
        ...ys.map((_, i) => ({ wert: buchstabe(i), text: `Auge ${buchstabe(i)}` })),
        { wert: "keine", text: "kein Auge" },
      ],
      danach: { zeigen: ["strahl"], sehen },
      lage: "",
      daten: { lampe: ly, ball: by, pappeX: dunkel ? 8 : px, augen: ys.join(","), dunkel: dunkel ? 1 : 0 },
      fall: dunkel ? "dunkel" : "frei",
    };
  });
}

// ---------------------------------------------------------------------------------------------------------------
// Punkte: hell, Halbschatten oder Kernschatten?

const KLASSEN = ["hell", "halb", "kern"] as const;
const KLASSE_TEXT: Record<string, string> = { hell: "hell", halb: "Halbschatten", kern: "Kernschatten" };
const kurz = (k: string): string => (k === "halbschatten" ? "halb" : k === "kernschatten" ? "kern" : "hell");

function punkte(seed: number): Task {
  const next = rng(seed, 5);
  return suche(next, (n) => {
    const gx = wahl(n, [8, 10, 12]);
    const sx = gx + wahl(n, [6, 8, 10, 12]);
    const delta = wahl(n, [3, 4, 5, 6]);
    const h = wahl(n, [2, 3, 4]);
    const l1 = ganz(n, 2, 11 - delta);
    const von = ganz(n, 3, 9 - h);
    const s: SchattenSzene = { lampen: [v(2, l1), v(2, l1 + delta)], gx, von, bis: von + h, sx };
    const rand = s.lampen.flatMap((l) => intervall(l, s));
    const gut = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter((y) => rand.every((r) => Math.abs(y - r) >= 0.35));
    if (gut.length < 3) return undefined;
    // die Punkte liegen mindestens 2 cm auseinander: ihre Buchstaben und Linien rücken nicht zusammen
    const drei: number[] = [];
    for (const y of mische(n, gut)) if (drei.every((q) => Math.abs(q - y) >= 2) && drei.length < 3) drei.push(y);
    if (drei.length < 3) return undefined;
    const ks = drei.map((y) => kurz(klasse(s, y)));
    if (new Set(ks).size < 2) return undefined;
    const box: BoxProps = {
      name: "Zwei Lampen übereinander, ein Gegenstand und ein Schirm mit den Punkten A, B und C",
      art: "schatten",
      lampeX: 2,
      lampeY: l1,
      lampe2Y: l1 + delta,
      gegenstandX: gx,
      gegenstandVon: von,
      gegenstandBis: von + h,
      schirmX: sx,
      marken: drei,
    };
    return {
      art: "punkte",
      boxen: [box],
      richtig: ks.join("-"),
      eingabe: "drei",
      optionen: KLASSEN.map((k) => ({ wert: k, text: KLASSE_TEXT[k] as string })),
      danach: { zeigen: ["grenzen", "bereiche"] },
      lage: "",
      daten: {
        l1,
        l2: l1 + delta,
        gx,
        von,
        bis: von + h,
        sx,
        punkte: drei.join(","),
        kern: breiten(s).kern > 0 ? 1 : 0,
      },
      fall: breiten(s).kern > 0 ? "mit-kern" : "ohne-kern",
    } satisfies Task;
  });
}

/** Der naive Löser für „punkte“: dunkel ist es direkt hinter dem Gegenstand, am Rand etwas weniger, sonst hell. */
function naivKlasse(d: Task["daten"], y: number): string {
  const von = Number(d["von"]);
  const bis = Number(d["bis"]);
  if (y >= von && y <= bis) return "kern";
  return y > bis - 0 && y <= bis + 1.5 ? "halb" : y < von && y >= von - 1.5 ? "halb" : "hell";
}

// ---------------------------------------------------------------------------------------------------------------
// Änderung: was geschieht mit Kern- und Halbschatten?

const AENDERUNGEN = ["naeher", "weiter", "auseinander", "zusammen", "schirm-weg", "schirm-heran"] as const;
const AEND_TEXT: Record<string, string> = {
  naeher: "Du schiebst beide Lampen näher an den Gegenstand.",
  weiter: "Du schiebst beide Lampen weiter vom Gegenstand weg.",
  auseinander: "Du hebst die obere Lampe an: Die Lampen stehen weiter auseinander.",
  zusammen: "Du senkst die obere Lampe ab: Die Lampen stehen näher beieinander.",
  "schirm-weg": "Du schiebst den Schirm weiter vom Gegenstand weg.",
  "schirm-heran": "Du schiebst den Schirm näher an den Gegenstand.",
};
const AEND_OPTIONEN = [
  { wert: "kg", text: "Der Kernschatten wird kleiner, der Halbschatten größer." },
  { wert: "gk", text: "Der Kernschatten wird größer, der Halbschatten kleiner." },
  { wert: "gg", text: "Kernschatten und Halbschatten werden beide größer." },
  { wert: "kk", text: "Kernschatten und Halbschatten werden beide kleiner." },
];

function aenderung(seed: number): Task {
  const next = rng(seed, 6);
  const fall = AENDERUNGEN[(seed - 1) % AENDERUNGEN.length] as (typeof AENDERUNGEN)[number];
  return suche(next, (n) => {
    const gx = wahl(n, [10, 12]);
    const a = wahl(n, [6, 7, 8]);
    const lx = gx - a;
    const delta = wahl(n, [5, 6]);
    const h = wahl(n, [2, 3]);
    const von = ganz(n, 4, 7);
    // die Lampen stehen um die Mitte des Gegenstands, damit die Schatten auf dem Schirm bleiben
    const l1 = Math.round(von + h / 2 - delta / 2);
    const sx = gx + wahl(n, [4, 6, 8, 10]);
    const vor: BoxProps = {
      name: "Zwei Lampen übereinander, ein Gegenstand und ein Schirm",
      art: "schatten",
      lampeX: lx,
      lampeY: l1,
      lampe2Y: l1 + delta,
      gegenstandX: gx,
      gegenstandVon: von,
      gegenstandBis: von + h,
      schirmX: sx,
      zeigen: ["grenzen", "bereiche"],
    };
    const nach: Partial<BoxProps> = {};
    if (fall === "naeher") nach.nachLampeX = lx + 3;
    if (fall === "weiter") nach.nachLampeX = lx - 3;
    if (fall === "auseinander") nach.nachLampe2Y = l1 + delta + 2;
    if (fall === "zusammen") nach.nachLampe2Y = l1 + delta - 2;
    if (fall === "schirm-weg") nach.nachSchirmX = sx + 4;
    if (fall === "schirm-heran") nach.nachSchirmX = sx - 4;
    if ((nach.nachLampeX ?? 2) < 1 || (nach.nachLampe2Y ?? 1) > 12 || (nach.nachSchirmX ?? 28) > 28) return undefined;
    if ((nach.nachLampe2Y ?? 99) - l1 <= h || (nach.nachSchirmX ?? 99) < gx + 3) return undefined;
    const s0 = schattenSzene(vor);
    const s1 = schattenSzene({
      ...vor,
      lampeX: nach.nachLampeX ?? lx,
      lampe2Y: nach.nachLampe2Y ?? l1 + delta,
      schirmX: nach.nachSchirmX ?? sx,
    });
    const alle = [s0, s1].flatMap((s) => s.lampen.flatMap((l) => intervall(l, s)));
    if (alle.some((y) => y < 0.5 || y > 12.5)) return undefined;
    const b0 = breiten(s0);
    const b1 = breiten(s1);
    const dk = b1.kern - b0.kern;
    const dh = b1.halb - b0.halb;
    if (Math.abs(dk) < 0.6 || Math.abs(dh) < 0.6 || Math.max(b0.kern, b1.kern) < 1) return undefined;
    const richtig = `${dk < 0 ? "k" : "g"}${dh < 0 ? "k" : "g"}`;
    return {
      art: "aenderung",
      boxen: [vor],
      richtig,
      eingabe: "wahl",
      optionen: AEND_OPTIONEN,
      danach: nach,
      lage: `${AEND_TEXT[fall]} Gestrichelt ist der Ort danach.`,
      daten: {
        fall,
        lampenAbstand: a,
        delta,
        h,
        kern0: rund(b0.kern),
        kern1: rund(b1.kern),
        halb0: rund(b0.halb),
        halb1: rund(b1.halb),
      },
      fall,
    } satisfies Task;
  });
}

// ---------------------------------------------------------------------------------------------------------------
// Blickpunkte: von wo sieht man den Lichtfleck?

function blickpunkte(seed: number): Task {
  const next = rng(seed, 7);
  const rau = seed % 5 === 0 || seed % 5 === 3;
  return suche(next, (n) => {
    const [dx, dy] = wahl(n, [
      [8, 8],
      [6, 6],
      [10, 8],
      [8, 6],
      [10, 6],
    ] as const);
    const fx = ganz(n, 12, 16);
    // der Fleck liegt auf der Fläche (y = 0); die Lampe steht über ihm
    const lx = fx - dx;
    if (lx < 2) return undefined;
    const box: BoxProps = {
      name: `Eine Lampe wirft Licht auf eine ${rau ? "raue" : "glatte"} Fläche. Fünf Beobachter A bis E sehen auf den Fleck`,
      art: "streuung",
      bild: "flaeche",
      lampeX: lx,
      lampeY: dy,
      ballX: fx,
      rau,
    };
    const pts: { x: number; y: number }[] = [];
    if (!rau) {
      const s = wahl(n, [0.5, 1]);
      pts.push({ x: fx + s * dx, y: s * dy });
    }
    const ref = flaecheSzene({ ...box, punkteX: [0], punkteY: [1] });
    for (let i = 0; i < 40 && pts.length < 5; i++) {
      const x = ganz(n, 6, 29);
      const y = ganz(n, 2, 10);
      const p = v(x, y);
      const u = { x: dx / Math.hypot(dx, dy), y: -dy / Math.hypot(dx, dy) };
      // die Beobachter liegen frei: nicht auf der Lampe, dem einfallenden Strahl, dem Fleck, der Beschriftung oder einander
      if (Math.hypot(x - lx, y - dy) < 4 || Math.hypot(x - fx, y) < 7) continue;
      if (abstandStrahl(v(lx, dy), u, p) < 2.6 || (x > 22 && y < 3.5)) continue;
      if (pts.some((q) => Math.hypot(q.x - x, q.y - y) < 3.5)) continue;
      if (!rau && abstandStrahl(ref.fleck, { x: dx / Math.hypot(dx, dy), y: dy / Math.hypot(dx, dy) }, p) < 2.6)
        continue;
      pts.push({ x, y });
    }
    if (pts.length < 5) return undefined;
    const reihe = mische(n, pts);
    box.punkteX = reihe.map((p) => p.x);
    box.punkteY = reihe.map((p) => p.y);
    const s = flaecheSzene(box);
    const sehen = reihe.map((_, i) => i).filter((i) => siehtFleck(s, i));
    if (!rau && sehen.length !== 1) return undefined;
    return {
      art: "blickpunkte",
      boxen: [box],
      richtig: menge(sehen.map(buchstabe)),
      eingabe: "mehrfach",
      optionen: [
        ...reihe.map((_, i) => ({ wert: buchstabe(i), text: `Beobachter ${buchstabe(i)}` })),
        { wert: "keine", text: "keiner" },
      ],
      danach: { zeigen: ["faecher"] },
      lage: "",
      daten: {
        rau: rau ? 1 : 0,
        lampeX: lx,
        lampe: dy,
        fleckX: fx,
        punkte: reihe.map((p) => `${p.x}/${p.y}`).join(";"),
      },
      fall: rau ? "rau" : "glatt",
    } satisfies Task;
  });
}

// ---------------------------------------------------------------------------------------------------------------
// Nebel: welche Marken siehst du leuchten?

const NEBEL_FAELLE = [
  "klar-pappe",
  "nebel-pappe",
  "klar",
  "nebel-pappe",
  "klar-pappe",
  "nebel-pappe",
  "klar",
  "nebel",
] as const;

function nebelAufgabe(seed: number): Task {
  const next = rng(seed, 8);
  const fall = NEBEL_FAELLE[(seed - 1) % NEBEL_FAELLE.length] as (typeof NEBEL_FAELLE)[number];
  const mitPappe = fall.endsWith("pappe");
  const nebel = fall.startsWith("nebel");
  return suche(next, (n) => {
    const y = wahl(n, [4, 5, 6, 7]);
    const px = mitPappe ? wahl(n, [14, 16, 18]) : 0;
    const wand = 26;
    const ende = mitPappe ? px : wand;
    const luft = mische(
      n,
      [6, 8, 10, 12, 14, 17, 20, 23].filter((x) => x < ende - 1.9),
    );
    const marken: { x: number; y: number }[] = [
      { x: luft[0] as number, y: y + wahl(n, [-0.5, 0, 0.5]) },
      { x: luft[1] as number, y: y + wahl(n, [-0.5, 0, 0.5]) },
      { x: ende, y: y + wahl(n, [-0.5, 0.5]) },
    ];
    const seite = y >= 6 ? -1 : 1;
    const bx = wahl(n, [8, 11, 14, 18, 21]);
    if (mitPappe && Math.abs(bx - px) < 3.5) return undefined;
    marken.push({ x: bx, y: y + seite * 3 });
    if (mitPappe) marken.push({ x: wahl(n, [px + 3, px + 5, px + 7]), y: y + wahl(n, [-0.5, 0, 0.5]) });
    else marken.push({ x: luft[2] as number, y: y + wahl(n, [-0.5, 0, 0.5]) });
    if (marken.some((m) => m.x === undefined)) return undefined;
    // keine Marke deckt eine andere zu
    if (marken.some((m, i) => marken.some((q, j) => j > i && Math.hypot(m.x - q.x, m.y - q.y) < 2.2))) return undefined;
    const reihe = mische(n, marken);
    const box: BoxProps = {
      name: `Eine Lampe wirft ein Lichtbündel auf eine Wand${mitPappe ? ", eine Pappe steht im Weg" : ""}, ${nebel ? "die Luft ist voller Nebel" : "die Luft ist klar"}. Fünf Marken A bis E`,
      art: "streuung",
      bild: "nebel",
      lampeX: 3,
      lampeY: y,
      schirmX: wand,
      pappeX: px,
      nebel,
      punkteX: reihe.map((m) => m.x),
      punkteY: reihe.map((m) => m.y),
    };
    const s = nebelSzene(box);
    const sehen = reihe.map((_, i) => i).filter((i) => siehtMarke(s, i));
    return {
      art: "nebel",
      boxen: [box],
      richtig: menge(sehen.map(buchstabe)),
      eingabe: "mehrfach",
      optionen: [
        ...reihe.map((_, i) => ({ wert: buchstabe(i), text: `Marke ${buchstabe(i)}` })),
        { wert: "keine", text: "keine Marke" },
      ],
      danach: {},
      lage: "",
      daten: { y, pappeX: px, nebel: nebel ? 1 : 0, punkte: reihe.map((p) => `${p.x}/${p.y}`).join(";") },
      fall,
    } satisfies Task;
  });
}

// ---------------------------------------------------------------------------------------------------------------

/** Die Aufgabe zu einer Nummer. */
export function generate(seed: number, props?: Props): Task {
  switch (props?.art ?? "fleck") {
    case "ausrichten":
      return ausrichten(seed);
    case "weg":
      return weg(seed);
    case "augen":
      return augen(seed);
    case "punkte":
      return punkte(seed);
    case "aenderung":
      return aenderung(seed);
    case "blickpunkte":
      return blickpunkte(seed);
    case "nebel":
      return nebelAufgabe(seed);
    default:
      return fleck(seed);
  }
}

/** Ob die Antwort richtig ist. Mengen zählen unabhängig von der Reihenfolge. */
export function check(task: Task, answer: Answer): boolean {
  if (typeof task.richtig === "number") return typeof answer === "number" && Math.abs(answer - task.richtig) < 0.01;
  return typeof answer === "string" && normal(answer) === normal(task.richtig);
}

export const solution = (task: Task): Answer => task.richtig;

export function wrong(task: Task): Answer {
  if (typeof task.richtig === "number") return task.richtig > 6 ? task.richtig - 1 : task.richtig + 1;
  if (task.eingabe === "mehrfach") return task.richtig === "A" ? "B" : "A";
  if (task.eingabe === "drei") {
    const k = task.richtig.split("-");
    return [k[0] === "hell" ? "kern" : "hell", k[1], k[2]].join("-");
  }
  return (task.optionen.map((o) => o.wert).find((w) => w !== task.richtig) ?? "A") as Answer;
}

/**
 * Die Antwort, die ein Mensch nach einer Alltagsregel gibt, ohne die Seite: das Licht kommt in Höhe der Lampe an, das
 * Auge sendet Strahlen aus, jeder sieht den Ball, dunkel ist es direkt hinter dem Gegenstand, alles wird zugleich größer,
 * Licht wird an einer glatten Fläche überall gesehen und an einer rauen nirgends, Strahlen sieht man auf ihrem ganzen Weg.
 */
export function naiv(task: Task): Answer {
  const d = task.daten;
  switch (task.art) {
    case "fleck": {
      const marken = String(d["marken"]).split(",").map(Number);
      return buchstabe(marken.indexOf(Number(d["lampe"])));
    }
    case "ausrichten":
      return Math.round((Number(d["y1"]) + Number(d["y3"])) / 2);
    case "weg": {
      const codes = String(d["codes"]).split(",");
      return String(codes.findIndex((c) => c === "AD" || c === "AQ") + 1);
    }
    case "augen":
      return menge(
        String(d["augen"])
          .split(",")
          .map((_, i) => buchstabe(i)),
      );
    case "punkte":
      return String(d["punkte"])
        .split(",")
        .map((y) => naivKlasse(d, Number(y)))
        .join("-");
    case "aenderung":
      return d["fall"] === "naeher" || d["fall"] === "auseinander" || d["fall"] === "schirm-weg" ? "gg" : "kk";
    case "blickpunkte": {
      const n = String(d["punkte"]).split(";").length;
      return Number(d["rau"]) ? "keine" : menge(Array.from({ length: n }, (_, i) => buchstabe(i)));
    }
    default: {
      // Strahlen sieht man auf ihrem ganzen Weg: jede Marke im Bündel zwischen Lampe und Wand
      const s = nebelSzene(boxVon(task));
      return menge(
        s.marken
          .map((m, i) => ({ m, i }))
          .filter(({ m }) => Math.abs(m.y - s.y) <= BUENDEL && m.x > s.lampe.x && m.x <= s.wandX)
          .map(({ i }) => buchstabe(i)),
      );
    }
  }
}
const boxVon = (task: Task): BoxProps => task.boxen[0] as BoxProps;

// ---------------------------------------------------------------------------------------------------------------
// Rückmeldung

export function reason(task: Task, answer: Answer, _props?: Props, _lang?: string): string | undefined {
  if (check(task, answer)) return undefined;
  const falsch = normal(answer) === normal(naiv(task));
  const d = task.daten;
  switch (task.art) {
    case "fleck": {
      const marken = String(d["marken"]).split(",").map(Number);
      const hoehe = marken[typeof answer === "string" ? answer.charCodeAt(0) - 65 : 0];
      if (falsch)
        return "Du hast die Höhe der Lampe genommen. Das Licht geht durch das Loch und weiter geradeaus. Es kehrt nicht in die Höhe der Lampe zurück. Halte ein Lineal an den Bildschirm: an die Lampe und das Loch.";
      if (hoehe === Number(d["loch"]))
        return "Hinter dem Loch geht das Licht nicht waagerecht weiter. Es behält die Richtung, die es von der Lampe zum Loch hat.";
      if (hoehe !== undefined && (hoehe - Number(d["loch"])) * (Number(d["loch"]) - Number(d["lampe"])) < 0)
        return "Die Richtung stimmt nicht: Liegt das Loch unter der Lampe, geht das Licht dahinter weiter nach unten. Es geht nicht wieder nach oben.";
      return "Halte ein Lineal an den Bildschirm: an die Lampe und das Loch. Achte darauf, wie weit der Schirm hinter der Blende steht: Je weiter, desto weiter geht das Licht in seine Richtung.";
    }
    case "ausrichten":
      if (falsch)
        return "Du hast die Mitte zwischen Loch 1 und Loch 3 genommen. Das passt nur, wenn Blende 2 genau in der Mitte zwischen den beiden steht.";
      if (answer === Number(d["lampe"]))
        return "Das ist die Höhe der Lampe. Das Licht geht aber schräg von der Lampe durch Loch 1. Halte ein Lineal an den Bildschirm.";
      return "Halte ein Lineal an den Bildschirm: an die Lampe und an Loch 1. Das Licht geht an dem Lineal entlang. Geht es durch Loch 3? Dann zeigt das Lineal, wo das Loch der mittleren Blende liegen muss.";
    case "weg": {
      const codes = String(d["codes"]).split(",");
      const code = codes[Number(answer) - 1];
      if (code === "AD" || code === "AQ")
        return "In diesem Bild geht der Pfeil vom Auge weg. Beim Sehen geht nichts vom Auge aus. Das Licht muss in das Auge hinein kommen. Achte auf die Richtung der Pfeile.";
      if (code === "DA")
        return "In diesem Bild leuchtet der Gegenstand selbst. Er ist aber keine Lichtquelle. Woher bekommt er das Licht, das er ins Auge schickt?";
      if (code === "QD")
        return "In diesem Bild endet das Licht am Gegenstand. Du siehst den Gegenstand aber nur, wenn Licht von ihm in dein Auge kommt.";
      return `Hier siehst du die Lichtquelle selbst (${d["quelle"]}). Ihr Licht muss nicht erst einen anderen Gegenstand treffen, um in dein Auge zu kommen.`;
    }
    case "augen":
      if (falsch)
        return "Nicht jeder sieht den Ball. Das Licht geht geradlinig: von der Lampe zum Ball und vom Ball zum Auge. Prüfe für jedes Auge beide Wege. Steht etwas im Weg?";
      return "Prüfe für jedes Auge zwei Wege mit einem Lineal am Bildschirm: von der Lampe zum Ball und vom Ball zum Auge. Der Ball ist nur zu sehen, wenn beide Wege frei sind.";
    case "punkte":
      if (falsch)
        return "Dunkel ist es nicht überall direkt hinter dem Gegenstand gleich. Prüfe für jeden Punkt: Wie viele der beiden Lampen erreichen ihn? Halte ein Lineal an den Bildschirm: von jeder Lampe zum Punkt. Berührt die Linie den Gegenstand?";
      return "Prüfe für jeden Punkt einzeln, wie viele Lampen ihn erreichen: beide (hell), eine (Halbschatten) oder keine (Kernschatten). Halte ein Lineal an den Bildschirm: von jeder Lampe zum Punkt.";
    case "aenderung":
      return "Prüfe Kernschatten und Halbschatten getrennt. Kernschatten: der Streifen, den keine Lampe erreicht. Halbschatten: die Streifen, die nur eine Lampe erreicht. Zeichne die Strahlen beider Lampen am Rand des Gegenstands vorbei, vorher und nachher: Was geschieht mit jedem Streifen?";
    case "blickpunkte":
      if (falsch && Number(d["rau"]))
        return "Frage dich, wie eine raue Fläche das Licht zurückwirft: in eine Richtung oder in mehrere? Von welchen Orten kann dann Licht vom Fleck in ein Auge kommen?";
      if (falsch)
        return "Eine glatte Fläche wirft das Licht nur in eine Richtung zurück. Du siehst den Fleck nur, wenn das zurückgeworfene Licht dein Auge erreicht. Folge dem gezeichneten Strahl.";
      return Number(d["rau"])
        ? "Die Fläche ist rau: Das Licht geht in sehr viele Richtungen. Auch zwischen den gezeichneten Strahlen geht Licht."
        : "Die Fläche ist glatt. Folge dem Strahl, der von der Fläche zurückgeworfen wird, und prüfe, wer in seiner Richtung steht.";
    default:
      if (falsch)
        return "Ein Lichtbündel sieht man nicht überall auf seinem Weg. Frage bei jeder Marke: Kommt Licht dorthin? Und kann das Licht von dort in dein Auge kommen? Was lenkt es zur Seite?";
      return "Prüfe bei jeder Marke zwei Dinge: Kommt Licht hin? Und trifft es dort auf etwas, das es in alle Richtungen zurückwirft, auf eine Fläche oder Nebeltröpfchen?";
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Text ohne JavaScript und Tutor

const ABSTAENDE = (xs: string): string => xs.split(",").join(", ");
const lang = (task: Task): string => {
  const d = task.daten;
  switch (task.art) {
    case "fleck":
      return `Die Lampe steht bei ${d["lampeX"]} cm in ${d["lampe"]} cm Höhe. Die Blende steht bei ${d["blendeX"]} cm, ihr Loch liegt in ${d["loch"]} cm Höhe. Der Schirm steht bei ${d["schirmX"]} cm. Die Marken A bis E liegen in den Höhen ${ABSTAENDE(String(d["marken"]))} cm (von unten nach oben).`;
    case "ausrichten":
      return `Die Lampe steht bei 2 cm in ${d["lampe"]} cm Höhe. Blende 1 steht bei ${d["x1"]} cm mit dem Loch in ${d["y1"]} cm Höhe, Blende 2 steht bei ${d["x2"]} cm, Blende 3 bei ${d["x3"]} cm mit dem Loch in ${d["y3"]} cm Höhe. Das Licht soll durch alle drei Löcher gehen.`;
    case "weg":
      return `${d["text"]} Vier Bilder zeigen Pfeile für den Weg des Lichts: ${String(d["codes"])
        .split(",")
        .map((c, i) => `Bild ${i + 1}: ${CODE_TEXT[c as WegCode]}`)
        .join("; ")}.`;
    case "augen": {
      const e = String(d["augen"]).split(",");
      return d["dunkel"]
        ? `Die Lampe steht bei 3 cm in ${d["lampe"]} cm Höhe, der Ball bei 14 cm in ${d["ball"]} cm Höhe. Die Pappe steht bei 8 cm zwischen Lampe und Ball. Die Augen stehen bei 27 cm in den Höhen ${e.map((y, i) => `${buchstabe(i)}: ${zahl(Number(y))} cm`).join(", ")}.`
        : `Die Lampe steht bei 3 cm in ${d["lampe"]} cm Höhe, der Ball bei 14 cm in ${d["ball"]} cm Höhe. Die Pappe steht bei ${d["pappeX"]} cm zwischen Ball und Augen. Die Augen stehen bei 27 cm in den Höhen ${e.map((y, i) => `${buchstabe(i)}: ${zahl(Number(y))} cm`).join(", ")}.`;
    }
    case "punkte":
      return `Die Lampen stehen bei 2 cm in den Höhen ${d["l1"]} cm und ${d["l2"]} cm. Der Gegenstand steht bei ${d["gx"]} cm von ${d["von"]} cm bis ${d["bis"]} cm Höhe. Der Schirm steht bei ${d["sx"]} cm. Die Punkte A, B und C liegen in den Höhen ${ABSTAENDE(String(d["punkte"]))} cm.`;
    case "aenderung":
      return `${AEND_TEXT[String(d["fall"])]} Die Zeichnung zeigt den Zustand davor mit Kernschatten (${zahl(Number(d["kern0"]))} cm) und Halbschatten (zusammen ${zahl(Number(d["halb0"]))} cm) am Schirm.`;
    case "blickpunkte":
      return `Die Lampe steht bei ${d["lampeX"]} cm in ${d["lampe"]} cm Höhe, der Lichtfleck liegt bei ${d["fleckX"]} cm. Die Fläche ist ${Number(d["rau"]) ? "rau" : "glatt"}. Die Beobachter A bis E stehen an den Orten (Lage in cm, Höhe in cm) ${String(d["punkte"]).split(";").join(", ")}.`;
    default:
      return `Die Lampe steht bei 3 cm in ${d["y"]} cm Höhe. Die Wand steht bei 26 cm${Number(d["pappeX"]) ? `, eine Pappe steht bei ${d["pappeX"]} cm im Weg` : ""}. Die Luft ist ${Number(d["nebel"]) ? "voller Nebel" : "klar"}. Die Marken A bis E stehen an den Orten (Lage in cm, Höhe in cm) ${String(d["punkte"]).split(";").join(", ")}.`;
  }
};

const DREI_NAMEN: Record<string, string> = KLASSE_TEXT;
export function show(answer: Answer, task?: Task, _props?: Props, _lang?: string): string {
  if (typeof answer === "number") return `Loch 2 in ${zahl(answer)} cm Höhe`;
  if (task?.art === "punkte")
    return answer
      .split("-")
      .map((k, i) => `${buchstabe(i)}: ${DREI_NAMEN[k] ?? k}`)
      .join(", ");
  if (task?.art === "aenderung") return task.optionen.find((o) => o.wert === answer)?.text ?? answer;
  if (task?.art === "weg") return `Bild ${answer}`;
  if (task?.art === "fleck") return `Marke ${answer}`;
  if (answer === "keine") return "keine";
  return answer.split(",").join(", ");
}

export function describe(task: Task, props: Props, _lang: string): { task: string; solution: string } {
  return { task: `${props.frage} ${lang(task)}`, solution: show(task.richtig, task) };
}

export const template = (props: Props, _l: string): string => `${props.frage} {angaben}`;

export function params(task: Task, _props: Props, _l: string): Record<string, string | number> {
  return { angaben: lang(task) };
}

const ARTEN: Art[] = ["fleck", "ausrichten", "weg", "augen", "punkte", "aenderung", "blickpunkte", "nebel"];

/** Je Eintrag von about.mistakes die Antwort, die dieser Fehler gibt: nur der Eintrag der Art dieser Aufgabe. */
export function mistakes(task: Task, _props?: Props): (Answer | undefined)[] {
  const n = naiv(task);
  const gilt = !check(task, n);
  return ARTEN.map((art) => (art === task.art && gilt ? n : undefined));
}

const ABOUT: Record<Art, { task: string; mistake: string }> = {
  fleck: {
    task: "Eine Lampe, eine Blende mit einem Loch und ein Schirm mit den Marken A bis E, alles mit Höhen und Orten in cm im Gitter. Das Kind wählt die Marke, auf die das Licht trifft.",
    mistake: "Der Fleck liegt in Höhe der Lampe: das Licht werde durch das Loch nicht umgekehrt.",
  },
  ausrichten: {
    task: "Eine Lampe und drei Blenden. Löcher der ersten und dritten Blende sind gegeben. Das Kind stellt die Höhe des Lochs in der mittleren Blende so ein, dass das Licht durch alle drei Löcher geht.",
    mistake: "Das Loch in die Mitte zwischen die beiden anderen gelegt, obwohl die Blende nicht in der Mitte steht.",
  },
  weg: {
    task: "Vier Bilder mit Pfeilen für den Weg des Lichts zwischen Quelle, Gegenstand und Auge. Das Kind wählt das Bild, das zeigt, wie Licht ins Auge kommt.",
    mistake: "Der Pfeil geht vom Auge zum Gegenstand: das Auge sende Strahlen aus.",
  },
  augen: {
    task: "Eine Lampe, ein Ball, eine Pappe und vier Augen. Das Kind wählt, welche Augen den Ball sehen.",
    mistake: "Alle Augen sehen den Ball, ohne auf Pappe oder Lichtweg zu achten.",
  },
  punkte: {
    task: "Zwei Lampen, ein Gegenstand, ein Schirm mit den Punkten A, B und C. Das Kind ordnet jeden Punkt als hell, Halbschatten oder Kernschatten ein.",
    mistake: "Direkt hinter dem Gegenstand ist es immer Kernschatten, am Rand Halbschatten, sonst hell.",
  },
  aenderung: {
    task: "Zwei Lampen, ein Gegenstand, ein Schirm mit Kern- und Halbschatten. Das Kind sagt voraus, wie sich beide ändern, wenn Lampen, Abstand oder Schirm verschoben werden.",
    mistake: "Alles wird zugleich größer oder kleiner: Kernschatten und Halbschatten ändern sich gleich.",
  },
  blickpunkte: {
    task: "Eine Lampe wirft Licht auf eine glatte oder raue Fläche. Fünf Beobachter. Das Kind wählt, von wo man den Lichtfleck sieht.",
    mistake: "Eine raue Fläche werfe kein Licht zurück; eine glatte sieht man von überall.",
  },
  nebel: {
    task: "Ein Lichtbündel von der Lampe zur Wand, vielleicht mit einer Pappe im Weg, in klarer Luft oder Nebel. Fünf Marken. Das Kind wählt, welche man von der Seite leuchten sieht.",
    mistake: "Das Lichtbündel sieht man auf seinem ganzen Weg, auch in klarer Luft und hinter der Pappe.",
  },
};

export const about = {
  task: Object.values(ABOUT)
    .map((a) => a.task)
    .join(" Oder: "),
  answer: "Eine Auswahl, mehrere Häkchen, ein Regler oder drei Einordnungen; danach „Prüfen“.",
  correct:
    "Richtig ist, was die Rechnung aus Schatten.ts und Licht.ts für die gezeigte Zeichnung ergibt: Licht geht geradeaus, ein Punkt ist hell, im Halbschatten oder im Kernschatten, je nachdem, wie viele Lampen ihn erreichen.",
  mistakes: Object.values(ABOUT).map((a) => a.mistake),
};
