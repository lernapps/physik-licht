// Zeichnungen der Lichtbox für Spiegel, Brechung, Totalreflexion und Lichtleiter. Rein und deterministisch: Anzeige
// (Lichtbox.vue), Aufgaben (LichtAufgabe.vue) und Prüfung rechnen mit denselben Funktionen und mit `verfolge` aus
// Licht.ts. Eine Zeichnung ist eine Liste einfacher Teile in Bildpunkten (viewBox 320 breit, y nach unten); die Rechnung
// läuft in Rasterzeichen (20 Bildpunkte, y nach oben). Winkel „vom Lot“ zählen von der Senkrechten nach oben im
// Uhrzeigersinn: links ist negativ.
import {
  STOFF,
  STOFFNAME,
  brechungswinkel,
  einheit,
  grad,
  laenge,
  mal,
  minus,
  plus,
  rad,
  v,
  verfolge,
  winkelZwischen,
  zahl,
} from "./Licht.ts";
import type { Element, Stoff, V } from "./Licht.ts";

export const BREITE = 320;
/** Bildpunkte je Rasterzeichen. */
export const Z = 20;
/** Wie schnell ein Strahl läuft, in Rasterzeichen je Sekunde: ein Modell, das in Echtzeit abläuft. */
export const TEMPO = 8;

export type Stil =
  | "strahl"
  | "s1"
  | "s2"
  | "s3"
  | "s4"
  | "duenn"
  | "alt"
  | "lot"
  | "achse"
  | "flaeche"
  | "schraffur"
  | "gitter"
  | "skala"
  | "lampe"
  | "ziel"
  | "marke"
  | "ring"
  | "punkt"
  | "luft"
  | "wasser"
  | "glas"
  | "diamant";
export type Teil =
  | { t: "pfad"; d: string; stil: Stil }
  | { t: "text"; x: number; y: number; text: string; anker?: "start" | "middle" | "end"; fett?: boolean }
  | { t: "kreis"; x: number; y: number; r: number; stil: Stil }
  | { t: "rechteck"; x: number; y: number; b: number; h: number; stil: Stil };
export interface Zeichnung {
  hoehe: number;
  teile: Teil[];
}

// ---------------------------------------------------------------------------------------------------------------
// Grundlagen: Winkel, Pfade, Echtzeit

const f = (x: number): number => Math.round(x * 100) / 100;
const P = (p: V): string => `${f(p.x)} ${f(p.y)}`;
/** Die Richtung zu einem Winkel vom Lot (y nach oben): 0° ist nach oben, 90° nach rechts. */
export const lotRichtung = (winkel: number): V => v(Math.sin(rad(winkel)), Math.cos(rad(winkel)));
/** Der Winkel einer Richtung vom Lot, in (−180, 180]. */
export const winkelVomLot = (d: V): number => grad(Math.atan2(d.x, d.y));
/** Eine Lage in Rasterzeichen (y oben) als Bildpunkt, um den Ursprung `o` (Bildpunkte). */
export const bildpunkt =
  (o: V) =>
  (p: V): V =>
    v(o.x + p.x * Z, o.y - p.y * Z);
/** Ein Punkt im Abstand `r` (Bildpunkte) von `m` in Richtung `winkel` vom Lot (y nach unten). */
const aufKreis = (m: V, r: number, winkel: number): V =>
  v(m.x + r * Math.sin(rad(winkel)), m.y - r * Math.cos(rad(winkel)));
const polylinie = (punkte: readonly V[]): string => (punkte.length < 2 ? "" : "M" + punkte.map(P).join("L"));
const strecke = (a: V, b: V, stil: Stil): Teil => ({ t: "pfad", d: `M${P(a)}L${P(b)}`, stil });
const wort = (
  x: number,
  y: number,
  text: string,
  anker: "start" | "middle" | "end" = "middle",
  fett = false,
): Teil => ({
  t: "text",
  x: f(x),
  y: f(y),
  text,
  anker,
  fett,
});

/** Der Bogen von `a1` nach `a2` (Grad vom Lot) um `m` mit Radius `r`. */
export function bogen(m: V, r: number, a1: number, a2: number): string {
  const grossBogen = Math.abs(a2 - a1) > 180 ? 1 : 0;
  return `M${P(aufKreis(m, r, a1))}A${f(r)} ${f(r)} 0 ${grossBogen} ${a2 > a1 ? 1 : 0} ${P(aufKreis(m, r, a2))}`;
}

/** Ein Winkelbogen mit Zahl: kleine Winkel bekommen die Zahl weiter außen. */
function winkelzeichen(m: V, r: number, a1: number, a2: number, zahlText: string): Teil[] {
  const klein = Math.abs(a2 - a1) < 30;
  const bogenTeil: Teil = { t: "pfad", d: bogen(m, r, a1, a2), stil: "duenn" };
  if (!klein) {
    const q = aufKreis(m, r + 13, (a1 + a2) / 2);
    return [bogenTeil, wort(q.x, q.y + 4, zahlText)];
  }
  // kleine Winkel: die Zahl steht außen neben dem zweiten Schenkel, damit zwei Zahlen am Lot sich nicht überdecken
  const s = a2 > a1 ? 1 : -1;
  const q = aufKreis(m, r + 12, a2 + s * 7);
  return [bogenTeil, wort(q.x, q.y + 4, zahlText, s > 0 ? "start" : "end")];
}

const gitter = (hoehe: number, dy = 0): Teil => {
  let d = "";
  for (let x = 0; x <= BREITE; x += Z) d += `M${x} ${dy}V${dy + hoehe}`;
  for (let y = 0; y <= hoehe; y += Z) d += `M0 ${dy + y}H${BREITE}`;
  return { t: "pfad", d, stil: "gitter" };
};

/** Der Weg, gekürzt auf die Länge `bis` (Rasterzeichen). */
export function kuerze(punkte: readonly V[], bis: number): V[] {
  const aus: V[] = punkte.length > 0 ? [punkte[0] as V] : [];
  let rest = bis;
  for (let i = 1; i < punkte.length && rest > 1e-9; i++) {
    const a = punkte[i - 1] as V;
    const b = punkte[i] as V;
    const l = laenge(minus(b, a));
    if (l <= rest) {
      aus.push(b);
      rest -= l;
    } else {
      aus.push(plus(a, mal(minus(b, a), rest / l)));
      rest = 0;
    }
  }
  return aus;
}
export const wegLaenge = (punkte: readonly V[]): number =>
  punkte.slice(1).reduce((s, q, i) => s + laenge(minus(q, punkte[i] as V)), 0);
/** Wie weit ein Strahl nach `ms` Millisekunden gekommen ist, in Rasterzeichen: 2000 ms sind 2 s. */
export const laengeBei = (ms: number): number => (TEMPO * Math.max(0, ms)) / 1000;
/** Der Teil des Wegs, den der Strahl nach `ms` Millisekunden erreicht hat. */
export const lageBei = (punkte: readonly V[], ms: number): V[] => kuerze(punkte, laengeBei(ms));
/** Wie lange der Strahl für den ganzen Weg braucht, in Millisekunden. */
export const dauerVon = (punkte: readonly V[]): number => (wegLaenge(punkte) / TEMPO) * 1000;

/** Schneidet den Weg am Rand des Kastens (Bildpunkte in Rasterzeichen: x von 0 bis `b`, y von 0 bis `h`). */
export function amRand(punkte: readonly V[], b: number, h: number): V[] {
  const aus: V[] = [];
  for (let i = 0; i < punkte.length; i++) {
    const q = punkte[i] as V;
    const drin = q.x >= -1e-9 && q.x <= b + 1e-9 && q.y >= -1e-9 && q.y <= h + 1e-9;
    if (i === 0 || drin) {
      aus.push(q);
      continue;
    }
    const a = punkte[i - 1] as V;
    const d = minus(q, a);
    let t = 1;
    if (d.x > 0) t = Math.min(t, (b - a.x) / d.x);
    if (d.x < 0) t = Math.min(t, (0 - a.x) / d.x);
    if (d.y > 0) t = Math.min(t, (h - a.y) / d.y);
    if (d.y < 0) t = Math.min(t, (0 - a.y) / d.y);
    aus.push(plus(a, mal(d, Math.max(0, t))));
    break;
  }
  return aus;
}

const lampeZeichen = (p: V): Teil[] => [
  { t: "kreis", x: f(p.x), y: f(p.y), r: 7, stil: "lampe" },
  { t: "kreis", x: f(p.x), y: f(p.y), r: 2.5, stil: "punkt" },
];

// ---------------------------------------------------------------------------------------------------------------
// Spiegel: Draufsicht auf einen kleinen Spiegel in der Mitte einer Winkelskala

/** Der Mittelpunkt (Spiegel) in Bildpunkten, die Höhe der Zeichnung und der Radius der Skala. */
export const SP = { mitte: v(160, 152), hoehe: 205, skala: 110, lampe: 4.6, spiegel: 3, ziel: 96 } as const;

export interface SpiegelRechnung {
  elemente: Element[];
  lampe: V;
  /** Ob der Strahl die Vorderseite trifft. */
  trifft: boolean;
  /** Der Winkel des zurückgeworfenen Strahls vom Lot der Zeichnung (nach oben), in Grad. */
  aus: number;
  /** Einfalls- und Ausfallswinkel zum Lot des Spiegels, gerundet. */
  einfall: number;
  /** Die Richtung des zurückgeworfenen Strahls (Einheitsvektor) und sein Weg von der Spiegelmitte. */
  richtung: V;
  punkte: V[];
}

/** Der Strahl einer Lampe an einem Spiegel durch den Nullpunkt. `lot` und `lampe` zählen vom Lot der Zeichnung. */
export function spiegelRechnung(lot: number, lampe: number): SpiegelRechnung {
  const k = v(Math.cos(rad(lot)), -Math.sin(rad(lot)));
  const elemente: Element[] = [{ art: "spiegel", a: mal(k, -SP.spiegel), b: mal(k, SP.spiegel) }];
  const quelle = mal(lotRichtung(lampe), SP.lampe);
  const weg = verfolge(quelle, minus(v(0, 0), quelle), elemente, 12);
  const trifft = Math.abs(lampe - lot) < 85 && weg.punkte.length >= 3;
  const ende = weg.punkte[2] ?? v(0, 0);
  const r = trifft ? einheit(minus(ende, v(0, 0))) : v(0, 1);
  return {
    elemente,
    lampe: quelle,
    trifft,
    aus: trifft ? winkelVomLot(r) : 0,
    einfall: Math.round(Math.abs(lampe - lot)),
    richtung: r,
    // der Strahl endet auf den Strichen der Skala, nicht davor
    punkte: trifft ? [v(0, 0), mal(r, (SP.skala + 4) / Z)] : [v(0, 0)],
  };
}

/** Radius des Rings und wie nah der Strahl an seiner Mitte vorbeigehen darf (innerhalb des Rings), in Bildpunkten. */
const ZIEL_RADIUS = 6;
const ZIEL_TREFFER = 5;

/** Ob der zurückgeworfene Strahl das Ziel (Ring auf der Skala) trifft. */
export function trifftZiel(lot: number, lampe: number, ziel: number): boolean {
  const r = spiegelRechnung(lot, lampe);
  if (!r.trifft) return false;
  const c = mal(lotRichtung(ziel), SP.ziel / Z);
  const t = c.x * r.richtung.x + c.y * r.richtung.y;
  const abstand = laenge(minus(c, mal(r.richtung, t)));
  return t > 0 && abstand <= ZIEL_TREFFER / Z;
}

export interface SpiegelParam {
  lot: number;
  lampe: number;
  /** Der zurückgeworfene Strahl: nicht, ganz oder nach so vielen Millisekunden. */
  aus?: "ganz" | "nein" | number;
  skala?: "grad" | "nummer" | undefined;
  /** Winkel des Ziels auf der Skala (Ring). */
  ziel?: number;
  /** Lot des früheren Spiegels: gestrichelt mit seinem Strahl, dazu der Bogen der Drehung. */
  alt?: number | undefined;
  /** Einfalls- und Ausfallswinkel als Bogen mit Zahl. */
  winkel?: boolean;
  /** Das Lot mit seiner Neigung beschriften. */
  lotZahl?: boolean;
  /** Nummer der gewählten Marke und Nummer der Marke, um die ein Ring steht. */
  marke?: number | undefined;
  ring?: number;
  /** Ein eingezeichneter Winkel mit Zahl: zwischen Strahl und Spiegelfläche, Strahl und Lot oder den beiden Strahlen. */
  markiere?: { art: "flaeche" | "flaecheAus" | "einfall" | "zwischen"; text: string };
  /** Das Lot auch neben dem Spiegel von vorher zeigen. */
  lotZeigen?: boolean;
  /** Am Ziel steht seine Gradzahl. */
  zielZahl?: boolean;
  /** Die Drehung gegen den Spiegel von vorher mit Richtung als Text. */
  drehText?: boolean;
}

/** Winkel der Marke Nummer n (1 bis 17), vom Lot. */
export const markenWinkel = (n: number): number => (n - 1) * 10 - 80;
export const markenNummer = (winkel: number): number => Math.round((winkel + 80) / 10) + 1;

function skalaTeile(art: "grad" | "nummer", p: SpiegelParam): Teil[] {
  const o = SP.mitte;
  const teile: Teil[] = [{ t: "pfad", d: bogen(o, SP.skala, -85, 85), stil: "skala" }];
  for (let a = -80; a <= 80; a += 10) {
    const q = aufKreis(o, 124, a);
    teile.push(strecke(aufKreis(o, SP.skala - 6, a), aufKreis(o, SP.skala + 2, a), "skala"));
    teile.push(wort(q.x, q.y + 4, art === "grad" ? String(Math.abs(a)) : String(markenNummer(a))));
  }
  if (p.ring !== undefined) {
    const q = aufKreis(o, 124, markenWinkel(p.ring));
    teile.push({ t: "kreis", x: f(q.x), y: f(q.y), r: 10, stil: "ring" });
  }
  if (p.marke !== undefined) {
    const q = aufKreis(o, SP.skala, markenWinkel(p.marke));
    teile.push({ t: "kreis", x: f(q.x), y: f(q.y), r: 5, stil: "marke" });
  }
  return teile;
}

/** Die Zeichnung eines Spiegels mit Lampe, Lot, Strahlen und Skala. */
export function spiegelBild(p: SpiegelParam): Zeichnung {
  const o = SP.mitte;
  const ab = bildpunkt(o);
  const r = spiegelRechnung(p.lot, p.lampe);
  const teile: Teil[] = [gitter(SP.hoehe)];
  if (p.skala !== undefined) teile.push(...skalaTeile(p.skala, p));
  const spiegelLinie = (lot: number, stil: Stil): Teil => {
    const rr = spiegelRechnung(lot, p.lampe);
    const e = rr.elemente[0] as Extract<Element, { art: "spiegel" }>;
    return strecke(ab(e.a), ab(e.b), stil);
  };
  // früherer Spiegel und früherer Strahl
  if (p.alt !== undefined) {
    teile.push(spiegelLinie(p.alt, "alt"));
    // die Legende der gepunkteten Linien: oben rechts, frei von Spiegel und Strahlen
    teile.push(wort(BREITE - 6, 16, "gepunktet: vorher", "end"));
    const ra = spiegelRechnung(p.alt, p.lampe);
    if (ra.trifft) teile.push(strecke(o, ab(ra.punkte[1] as V), "alt"));
    const a1 = p.alt + 90;
    const a2 = p.lot + 90;
    if (a1 !== a2) {
      teile.push({ t: "pfad", d: bogen(o, 40, a1, a2), stil: "duenn" });
      // die Drehung mit Richtung steht unten links, nicht auf den Spiegellinien
      if (p.drehText) {
        const d = p.lot - p.alt;
        const richtung = d > 0 ? "im Uhrzeigersinn" : "gegen den Uhrzeigersinn";
        teile.push(wort(6, SP.hoehe - 8, `Drehung: ${zahl(Math.abs(d), 0)}° ${richtung}`, "start", true));
      }
    }
  }
  // Spiegel mit Schraffur auf der Rückseite
  const e = r.elemente[0] as Extract<Element, { art: "spiegel" }>;
  teile.push(strecke(ab(e.a), ab(e.b), "flaeche"));
  const k = einheit(minus(e.b, e.a));
  const rueck = v(-Math.sin(rad(p.lot)), -Math.cos(rad(p.lot)));
  let hatch = "";
  for (let s = -2.5; s <= 2.5; s += 1) {
    const fuss = ab(mal(k, s));
    const spitze = v(fuss.x + 7 * rueck.x + 5 * k.x, fuss.y - 7 * rueck.y - 5 * k.y);
    hatch += `M${P(fuss)}L${P(spitze)}`;
  }
  teile.push({ t: "pfad", d: hatch, stil: "schraffur" });
  // Lot (bei der Drehung vorher/nachher gibt es kein Lot: die Marken genügen)
  const lotEnde = ab(mal(lotRichtung(p.lot), 4.1));
  if (p.alt === undefined || p.lotZahl || p.lotZeigen)
    teile.push(strecke(ab(mal(lotRichtung(p.lot), -1.2)), lotEnde, "lot"));
  if (p.lotZahl) {
    const z = Math.round(p.lot);
    const seite = z === 0 ? "gerade" : z < 0 ? `${-z}° links` : `${z}° rechts`;
    const unten = ab(mal(lotRichtung(p.lot), -1.2));
    teile.push(wort(unten.x, unten.y + 16, `Lot ${seite}`, "middle", true));
  }
  if (!p.lotZahl && (p.alt === undefined || p.lotZeigen))
    teile.push(wort(lotEnde.x + 5, lotEnde.y - 2, "Lot", "start"));
  // Lampe und einfallender Strahl
  const lampeBild = ab(r.lampe);
  teile.push(strecke(lampeBild, o, "strahl"), ...lampeZeichen(lampeBild));
  // Ziel
  if (p.ziel !== undefined) {
    const q = aufKreis(o, SP.ziel, p.ziel);
    const t = aufKreis(o, SP.ziel - 20, p.ziel);
    teile.push({ t: "kreis", x: f(q.x), y: f(q.y), r: ZIEL_RADIUS, stil: "ziel" });
    if (p.zielZahl) {
      // die Gradzahl steht oben links, frei von Skala, Lot und Strahlen
      teile.push(wort(6, 16, `Ziel (Ring): ${Math.abs(p.ziel)}° ${p.ziel < 0 ? "links" : "rechts"}`, "start", true));
    } else teile.push(wort(t.x, t.y + 4, "Ziel", "middle", true));
  }
  // zurückgeworfener Strahl
  const aus = p.aus ?? "ganz";
  if (r.trifft && aus !== "nein") {
    const weg = aus === "ganz" ? r.punkte : lageBei(r.punkte, aus);
    teile.push({ t: "pfad", d: polylinie(weg.map(ab)), stil: "strahl" });
  }
  if (p.skala === "nummer") teile.push(wort(6, 16, "Von Marke zu Marke: 10°", "start"));
  if (p.markiere !== undefined && r.trifft) {
    const art = p.markiere.art;
    const seiteVon = (w: number): number => (w < p.lot ? p.lot - 90 : p.lot + 90);
    if (art === "zwischen") {
      // die Zahl steht neben dem Lot, nicht auf ihm
      teile.push({ t: "pfad", d: bogen(o, 58, p.lampe, r.aus), stil: "duenn" });
      const q = aufKreis(o, 66, p.lot + 4);
      teile.push(wort(q.x, q.y, p.markiere.text, "start"));
    } else {
      const von = art === "flaeche" ? seiteVon(p.lampe) : art === "flaecheAus" ? seiteVon(r.aus) : p.lot;
      const nach = art === "flaecheAus" ? r.aus : p.lampe;
      teile.push(...winkelzeichen(o, 40, von, nach, p.markiere.text));
    }
  }
  // Winkel
  if (p.winkel) {
    teile.push(...winkelzeichen(o, 34, p.lot, p.lampe, `${r.einfall}°`));
    if (r.trifft && aus !== "nein") teile.push(...winkelzeichen(o, 34, p.lot, r.aus, `${r.einfall}°`));
  }
  return { hoehe: SP.hoehe, teile };
}

// ---------------------------------------------------------------------------------------------------------------
// Grenzfläche zwischen zwei Stoffen: Brechung und Totalreflexion

export const GR = { mitte: v(160, 112), hoehe: 232, lampe: 4, ende: 4.2, lot: 92 } as const;
/** Die kleine Fassung für zwei Zeichnungen übereinander. */
export const GK = { mitte: v(160, 80), hoehe: 160, lampe: 3.2, ende: 3.4, lot: 70 } as const;
type Geo = { mitte: V; hoehe: number; lampe: number; ende: number; lot: number };

export interface GrenzeRechnung {
  lampe: V;
  /** Die Punkte des Strahls in Rasterzeichen: Lampe, Grenze, Ende. */
  punkte: V[];
  einfall: number;
  /** Brechungswinkel in Grad, `null` bei Totalreflexion. */
  brech: number | null;
  total: boolean;
  /** Die Richtung nach der Grenze. */
  richtung: V;
}

/** Ein Strahl, der unter `einfall` (zum Lot) von oben oder von unten auf die Grenze zwischen `oben` und `unten` trifft. */
export function grenzeRechnung(
  oben: Stoff,
  unten: Stoff,
  von: "oben" | "unten",
  einfall: number,
  geo: Geo = GR,
): GrenzeRechnung {
  const grenze: Element = { art: "grenze", a: v(-5, 0), b: v(5, 0), links: STOFF[oben], rechts: STOFF[unten] };
  const lampe = mal(lotRichtung(von === "oben" ? -einfall : 180 + einfall), geo.lampe);
  const weg = verfolge(lampe, minus(v(0, 0), lampe), [grenze], 12);
  const ende = weg.punkte[2] ?? v(0, 0);
  const richtung = einheit(minus(ende, v(0, 0)));
  const total = weg.totalreflexion;
  const brech = total ? null : winkelZwischen(richtung, v(0, richtung.y < 0 ? -1 : 1));
  return {
    lampe,
    punkte: [lampe, v(0, 0), mal(richtung, geo.ende)],
    einfall,
    brech,
    total,
    richtung,
  };
}

const stoffStil = (s: Stoff): Stil => (s === "luft" ? "luft" : s);

/** Der Rahmen einer Grenzfläche: die beiden Stoffe, die Grenze und das Lot. `dy`: Verschiebung nach unten. */
function grenzeRahmen(oben: Stoff, unten: Stoff, geo: Geo = GR, dy = 0): Teil[] {
  const mitteY = geo.mitte.y + dy;
  const teile: Teil[] = [gitter(geo.hoehe, dy)];
  if (oben !== "luft") teile.push({ t: "rechteck", x: 0, y: dy, b: BREITE, h: geo.mitte.y, stil: stoffStil(oben) });
  if (unten !== "luft")
    teile.push({ t: "rechteck", x: 0, y: mitteY, b: BREITE, h: geo.hoehe - geo.mitte.y, stil: stoffStil(unten) });
  teile.push(strecke(v(0, mitteY), v(BREITE, mitteY), "flaeche"));
  teile.push(strecke(v(160, mitteY - geo.lot), v(160, mitteY + geo.lot), "lot"));
  teile.push(wort(173, mitteY + geo.lot - 4, "Lot", "start"));
  teile.push(
    wort(6, dy + 16, STOFFNAME[oben], "start", true),
    wort(6, dy + geo.hoehe - 8, STOFFNAME[unten], "start", true),
  );
  return teile;
}

export interface GrenzeParam {
  oben: Stoff;
  unten: Stoff;
  von: "oben" | "unten";
  einfall: number;
  /** Winkelbögen mit Zahl. */
  winkel?: boolean;
  /** Der Strahl nach der Grenze: nicht, ganz oder nach so vielen Millisekunden. */
  aus?: "ganz" | "nein" | number;
}

/** Eine Lampe, ein Strahl, eine Grenzfläche: der Strahl bricht oder wird total zurückgeworfen. */
function grenzeTeile(p: GrenzeParam, geo: Geo, dy: number): Teil[] {
  const o = v(geo.mitte.x, geo.mitte.y + dy);
  const ab = bildpunkt(o);
  const r = grenzeRechnung(p.oben, p.unten, p.von, p.einfall, geo);
  const teile = grenzeRahmen(p.oben, p.unten, geo, dy);
  const lampeBild = ab(r.lampe);
  teile.push(strecke(lampeBild, o, "strahl"), ...lampeZeichen(lampeBild));
  const aus = p.aus ?? "ganz";
  if (aus !== "nein") {
    const weg = aus === "ganz" ? r.punkte.slice(1) : lageBei(r.punkte.slice(1), aus);
    teile.push({ t: "pfad", d: polylinie(weg.map(ab)), stil: "strahl" });
  }
  if (p.winkel && p.einfall !== 0) {
    const a0 = p.von === "oben" ? -p.einfall : 180 + p.einfall;
    teile.push(...winkelzeichen(o, 30, p.von === "oben" ? 0 : 180, a0, `${Math.round(p.einfall)}°`));
    if (aus !== "nein") {
      const a1 = winkelVomLot(r.richtung);
      const lotRef = r.richtung.y < 0 ? 180 : 0;
      teile.push(
        ...winkelzeichen(o, 30, lotRef, a1, r.brech === null ? `${Math.round(p.einfall)}°` : `${Math.round(r.brech)}°`),
      );
    }
  }
  if (r.total && aus !== "nein")
    teile.push(wort(314, o.y + (p.von === "unten" ? geo.lot - 20 : -geo.lot + 20), "ganz zurückgeworfen", "end", true));
  return teile;
}
export const grenzeBild = (p: GrenzeParam): Zeichnung => ({ hoehe: GR.hoehe, teile: grenzeTeile(p, GR, 0) });
/** Zwei Grenzflächen übereinander mit demselben Einfallswinkel: oben der erste Stoff, unten der zweite. */
export function vergleichBild(stoffe: [Stoff, Stoff], einfall: number, aus: "ganz" | "nein" | number): Zeichnung {
  const [a, b] = stoffe;
  return {
    hoehe: 2 * GK.hoehe + 4,
    teile: [
      ...grenzeTeile({ oben: "luft", unten: a, von: "unten", einfall, aus, winkel: true }, GK, 0),
      ...grenzeTeile({ oben: "luft", unten: b, von: "unten", einfall, aus, winkel: true }, GK, GK.hoehe + 4),
    ],
  };
}

export interface WegWahl {
  /** Buchstabe → Art des Wegs. */
  art: "gerade" | "zum-lot" | "vom-lot" | "spiegel";
  buchstabe: string;
  punkte: V[];
}

/** Die vier Wege, die ein Strahl nach der Grenze nehmen könnte: gerade, zum Lot, vom Lot weg, wie am Spiegel. */
export function wegeRechnung(
  oben: Stoff,
  unten: Stoff,
  von: "oben" | "unten",
  einfall: number,
): Record<WegWahl["art"], V[]> {
  const r = grenzeRechnung(oben, unten, von, einfall);
  const hinab = von === "oben" ? -1 : 1;
  const winkelWeg = (w: number): V[] => {
    const links = Math.sin(rad(w));
    return [v(0, 0), mal(v(links, hinab * Math.cos(rad(w))), GR.ende)];
  };
  const echt = r.brech ?? einfall;
  const unterschied = Math.abs(einfall - echt);
  const zum = echt < einfall ? echt : Math.max(2, einfall - unterschied);
  const vom = echt > einfall ? echt : Math.min(82, einfall + unterschied);
  return {
    gerade: winkelWeg(einfall),
    "zum-lot": winkelWeg(zum),
    "vom-lot": winkelWeg(vom),
    spiegel: [v(0, 0), mal(v(Math.sin(rad(einfall)), -hinab * Math.cos(rad(einfall))), GR.ende)],
  };
}

export interface WegeParam {
  oben: Stoff;
  unten: Stoff;
  von: "oben" | "unten";
  einfall: number;
  /** Die vier Wege in der Reihenfolge der Buchstaben A bis D. */
  reihenfolge: WegWahl["art"][];
  /** Der richtige Weg wird hervorgehoben: nicht, ganz oder nach so vielen Millisekunden. */
  richtig?: { art: WegWahl["art"]; ms: number | "ganz" } | undefined;
  gewaehlt?: string | undefined;
}

export function wegeBild(p: WegeParam): Zeichnung {
  const o = GR.mitte;
  const ab = bildpunkt(o);
  const teile = grenzeRahmen(p.oben, p.unten);
  const r = grenzeRechnung(p.oben, p.unten, p.von, p.einfall);
  const lampeBild = ab(r.lampe);
  teile.push(strecke(lampeBild, o, "strahl"), ...lampeZeichen(lampeBild));
  const wege = wegeRechnung(p.oben, p.unten, p.von, p.einfall);
  const stile: Stil[] = ["s1", "s2", "s3", "s4"];
  // die Buchstaben stehen auf zwei Kreisen, damit nahe Wege sich nicht überdecken
  const nachWinkel = p.reihenfolge
    .map((art, i) => ({ art, i, winkel: Math.atan2((wege[art][1] as V).x, (wege[art][1] as V).y) }))
    .sort((a, b) => a.winkel - b.winkel);
  p.reihenfolge.forEach((art, i) => {
    const punkte = wege[art];
    const richtig = p.richtig?.art === art;
    teile.push({ t: "pfad", d: polylinie(punkte.map(ab)), stil: richtig ? "duenn" : (stile[i] as Stil) });
    const dir = einheit(punkte[1] as V);
    const radius = nachWinkel.findIndex((q) => q.i === i) % 2 === 0 ? 96 : 111;
    const aussen = v(o.x + dir.x * radius, o.y - dir.y * radius);
    const buchstabe = String.fromCharCode(65 + i);
    teile.push({ t: "kreis", x: f(aussen.x), y: f(aussen.y), r: 8, stil: p.gewaehlt === buchstabe ? "marke" : "ring" });
    teile.push(wort(aussen.x, aussen.y + 4, buchstabe, "middle", true));
  });
  if (p.richtig) {
    const punkte = wege[p.richtig.art];
    const weg = p.richtig.ms === "ganz" ? punkte : lageBei(punkte, p.richtig.ms);
    teile.push({ t: "pfad", d: polylinie(weg.map(ab)), stil: "strahl" });
  }
  return { hoehe: GR.hoehe, teile };
}

// Mehrere Strahlen im Stoff, die auf die Grenze zur Luft treffen: welche werden total zurückgeworfen?
export interface FaecherParam {
  stoff: Stoff;
  /** Einfallswinkel der Strahlen A, B, C ... zum Lot. */
  winkel: number[];
  /** Wie weit die Strahlen nach der Grenze gekommen sind: nicht, ganz oder nach so vielen Millisekunden. */
  aus?: "ganz" | "nein" | number;
  gewaehlt?: string[];
}
export const FAECHER_HOEHE = 262;

export function faecherBild(p: FaecherParam): Zeichnung {
  const o = GR.mitte;
  const ab = bildpunkt(o);
  const teile = grenzeRahmen("luft", p.stoff, { ...GR, hoehe: FAECHER_HOEHE });
  const aus = p.aus ?? "nein";
  const legende: string[] = [];
  p.winkel.forEach((w, i) => {
    const buchstabe = String.fromCharCode(65 + i);
    const r = grenzeRechnung("luft", p.stoff, "unten", w);
    // die Lampe jedes Strahls trägt seinen Buchstaben; nahe Strahlen stehen abwechselnd auf zwei Kreisen
    const rang = [...p.winkel].sort((a, b) => a - b).indexOf(w);
    const aussen = ab(mal(lotRichtung(180 + w), rang % 2 === 0 ? 3.8 : 5.8));
    teile.push(strecke(aussen, o, "strahl"));
    const ring = p.gewaehlt?.includes(buchstabe) ?? false;
    teile.push({ t: "kreis", x: f(aussen.x), y: f(aussen.y), r: 8, stil: ring ? "marke" : "ring" });
    teile.push(wort(aussen.x, aussen.y + 4, buchstabe, "middle", true));
    legende.push(`${buchstabe}: ${w}°`);
    if (aus !== "nein") {
      const weg = aus === "ganz" ? r.punkte.slice(1) : lageBei(r.punkte.slice(1), aus);
      teile.push({ t: "pfad", d: polylinie(weg.map(ab)), stil: "strahl" });
    }
  });
  legende.forEach((text, i) => teile.push(wort(100 + i * 62, FAECHER_HOEHE - 8, text, "middle", true)));
  return { hoehe: FAECHER_HOEHE, teile };
}

// ---------------------------------------------------------------------------------------------------------------
// Glasblock: der Strahl tritt ein und aus; vier mögliche Wege zur Wahl

export const BL = { hoehe: 240, links: 4, rand: 13.7, lampeX: 1.6 } as const;

export interface BlockParam {
  stoff: Stoff;
  /** Dicke des Blocks in Rasterzeichen. */
  dicke: number;
  /** Winkel des Strahls zum Lot der Flächen (waagerecht), und ob er nach unten (−1) oder oben (1) läuft. */
  winkel: number;
  vorzeichen: 1 | -1;
  /** Höhe, in der der Strahl in den Block tritt, in Rasterzeichen von unten. */
  hoehe: number;
}
export type BlockWeg = "richtig" | "ohne" | "nicht-parallel" | "falsch-innen";
export interface BlockRechnung {
  /** Lampe, Eintritt, Austritt, Ende am Rand. */
  punkte: V[];
  lampe: V;
}
/** Der Strahl durch den Block, mit `verfolge`: er bricht an beiden Flächen und kommt parallel verschoben heraus. */
export function blockRechnung(p: BlockParam): BlockRechnung {
  const n = STOFF[p.stoff];
  const x2 = BL.links + p.dicke;
  const elemente: Element[] = [
    { art: "grenze", a: v(BL.links, 0.4), b: v(BL.links, 11.6), links: 1, rechts: n },
    { art: "grenze", a: v(x2, 0.4), b: v(x2, 11.6), links: n, rechts: 1 },
    { art: "schirm", a: v(BL.rand, 0), b: v(BL.rand, 12) },
  ];
  const d = v(Math.cos(rad(p.winkel)), p.vorzeichen * Math.sin(rad(p.winkel)));
  const eintritt = v(BL.links, p.hoehe);
  const lampe = minus(eintritt, mal(d, (BL.links - BL.lampeX) / d.x));
  const weg = verfolge(lampe, d, elemente, 30);
  return { lampe, punkte: weg.punkte };
}

/** Die vier Wege ab dem Eintritt: der richtige, einer ohne Block, einer ohne Knick beim Austritt, einer mit falschem Knick beim Eintritt. */
export function blockWege(p: BlockParam): Record<BlockWeg, V[]> {
  const n = STOFF[p.stoff];
  const x2 = BL.links + p.dicke;
  const s = p.vorzeichen;
  const eintritt = v(BL.links, p.hoehe);
  const innen = brechungswinkel(p.winkel, 1, n) ?? p.winkel;
  const weg = (drin: number, draussen: number): V[] => {
    const f2 = v(x2, eintritt.y + s * p.dicke * Math.tan(rad(drin)));
    return [eintritt, f2, v(BL.rand, f2.y + s * (BL.rand - x2) * Math.tan(rad(draussen)))];
  };
  return {
    richtig: weg(innen, p.winkel),
    ohne: [eintritt, v(BL.rand, eintritt.y + s * (BL.rand - BL.links) * Math.tan(rad(p.winkel)))],
    "nicht-parallel": weg(innen, innen),
    "falsch-innen": weg(Math.min(80, p.winkel + (p.winkel - innen)), p.winkel),
  };
}

export interface BlockBildParam extends BlockParam {
  /** Der Strahl im und hinter dem Block: nicht, ganz oder nach so vielen Millisekunden. */
  aus?: "ganz" | "nein" | number;
  /** Die Verlängerung des Strahls ohne Block, gepunktet. */
  verlaengerung?: boolean;
  winkelZahlen?: boolean;
  /** Vier Wege zur Wahl (Buchstaben A bis D in der Reihenfolge) statt eines Strahls; der richtige läuft nach „Prüfen“. */
  wege?: { reihenfolge: BlockWeg[]; richtig?: number | "ganz" | undefined; gewaehlt?: string | undefined };
}

/** Buchstaben am rechten Rand: mindestens `abstand` Bildpunkte auseinander, innerhalb der Zeichnung. */
function staffeln(ys: number[], abstand: number, unten: number): number[] {
  const reihe = ys.map((y, i) => ({ y, i })).sort((a, b) => a.y - b.y);
  reihe.forEach((q, k) => {
    if (k > 0) q.y = Math.max(q.y, (reihe[k - 1] as { y: number }).y + abstand);
  });
  for (let k = reihe.length - 1; k >= 0; k--) {
    const q = reihe[k] as { y: number };
    q.y = Math.min(q.y, unten - (reihe.length - 1 - k) * abstand);
  }
  const aus = ys.map(() => 0);
  reihe.forEach((q) => (aus[q.i] = q.y));
  return aus;
}

export function blockBild(p: BlockBildParam): Zeichnung {
  const ab = bildpunkt(v(0, BL.hoehe));
  const r = blockRechnung(p);
  const teile: Teil[] = [gitter(BL.hoehe)];
  const x1 = BL.links * Z;
  teile.push({ t: "rechteck", x: x1, y: 8, b: p.dicke * Z, h: BL.hoehe - 16, stil: stoffStil(p.stoff) });
  teile.push(wort(x1 + (p.dicke * Z) / 2, 24, STOFFNAME[p.stoff], "middle", true));
  // die Linie rechts, an der die vier Wege enden, gibt es nur in der Aufgabe
  if (p.wege !== undefined) teile.push(strecke(ab(v(BL.rand, 0)), ab(v(BL.rand, 12)), "skala"));
  const lampeBild = ab(r.lampe);
  const eintritt = ab(r.punkte[1] as V);
  teile.push(strecke(lampeBild, eintritt, "strahl"), ...lampeZeichen(lampeBild));
  if (p.verlaengerung) {
    const gerade = p.hoehe + p.vorzeichen * Math.tan(rad(p.winkel)) * (BL.rand - BL.links);
    teile.push(strecke(eintritt, ab(v(BL.rand, gerade)), "alt"));
  }
  if (p.wege !== undefined) {
    const wege = blockWege(p);
    const stile: Stil[] = ["s1", "s2", "s3", "s4"];
    const enden = p.wege.reihenfolge.map((art) => ab(wege[art][wege[art].length - 1] as V).y);
    const buchstabenY = staffeln(enden, 19, BL.hoehe - 12);
    p.wege.reihenfolge.forEach((art, i) => {
      const punkte = wege[art];
      const richtig = p.wege?.richtig !== undefined && art === "richtig";
      teile.push({ t: "pfad", d: polylinie(punkte.map(ab)), stil: richtig ? "duenn" : (stile[i] as Stil) });
      const buchstabe = String.fromCharCode(65 + i);
      const y = buchstabenY[i] as number;
      teile.push({ t: "kreis", x: 300, y: f(y), r: 8, stil: p.wege?.gewaehlt === buchstabe ? "marke" : "ring" });
      teile.push(wort(300, y + 4, buchstabe, "middle", true));
    });
    if (p.wege.richtig !== undefined) {
      const punkte = wege.richtig;
      const weg = p.wege.richtig === "ganz" ? punkte : lageBei(punkte, p.wege.richtig);
      teile.push({ t: "pfad", d: polylinie(weg.map(ab)), stil: "strahl" });
    }
  } else {
    const aus = p.aus ?? "nein";
    if (aus !== "nein") {
      const rest = amRand(r.punkte.slice(1), BREITE / Z, BL.hoehe / Z);
      const weg = aus === "ganz" ? rest : lageBei(rest, aus);
      teile.push({ t: "pfad", d: polylinie(weg.map(ab)), stil: "strahl" });
    }
  }
  // das Lot an der Eintrittsfläche (waagerecht, denn die Fläche steht senkrecht), beim ganzen Strahl auch am Austritt
  const lotAn = (q: V): void => {
    teile.push(strecke(v(q.x - 34, q.y), v(q.x + 34, q.y), "lot"));
  };
  lotAn(eintritt);
  // die Zahl steht auf der Seite des einfallenden Strahls, das Wort „Lot“ auf der anderen
  const strahlSeite = p.vorzeichen < 0 ? -8 : 16;
  teile.push(wort(x1 - 34, eintritt.y + (p.vorzeichen < 0 ? 16 : -8), "Lot", "start"));
  if (p.wege === undefined && (p.aus ?? "nein") !== "nein" && r.punkte.length >= 3) lotAn(ab(r.punkte[2] as V));
  if (p.winkelZahlen) teile.push(wort(x1 - 6, eintritt.y + strahlSeite, `${p.winkel}°`, "end"));
  return { hoehe: BL.hoehe, teile };
}

// ---------------------------------------------------------------------------------------------------------------
// Zwei Spiegel: der erste steht in 45°, der zweite ist gegen seine 45°-Lage gedreht; auf welche Marke trifft der Strahl?

export const KE = { hoehe: 280, lampeX: 1.2, x1: 4, mitteY: 7, radius: 110 } as const;
/** Die Marken auf dem Bogen: 11 Marken, 10° auseinander, von −50° (Marke 1) bis +50° (Marke 11) gegen die Waagerechte. */
export const KETTE_MARKEN = 11;
export const ketteMarkenWinkel = (n: number): number => (n - 6) * 10;
export interface KetteParam {
  /** Ob der erste Spiegel den Strahl nach oben lenkt (sonst nach unten). */
  aufwaerts: boolean;
  /** Drehung des zweiten Spiegels gegen seine 45°-Lage in Grad, gegen den Uhrzeigersinn positiv. */
  drehung: number;
  /** Abstand der beiden Spiegel in Rasterzeichen. */
  abstand: number;
}
export interface KetteRechnung {
  spiegel: { a: V; b: V; mitte: V }[];
  /** Der zweite Spiegel in seiner 45°-Lage (gestrichelt gezeichnet). */
  vorher: { a: V; b: V };
  lampe: V;
  /** Lampe, erster Spiegel, zweiter Spiegel, Marke (Rasterzeichen). */
  punkte: V[];
  /** Ob der Strahl genau beide Spiegel in der Reihenfolge trifft und auf einer der Marken endet. */
  gueltig: boolean;
  /** Die Marke, auf die der Strahl trifft. */
  marke: number;
}
const spiegelStueck = (m: V, winkel: number, halb = 1.1): { a: V; b: V } => {
  const k = v(Math.cos(rad(winkel)), Math.sin(rad(winkel)));
  return { a: minus(m, mal(k, halb)), b: plus(m, mal(k, halb)) };
};
export function ketteRechnung(p: KetteParam): KetteRechnung {
  const m2 = v(KE.x1, KE.mitteY);
  const m1 = v(KE.x1, p.aufwaerts ? KE.mitteY - p.abstand : KE.mitteY + p.abstand);
  const lampe = v(KE.lampeX, m1.y);
  const basis = p.aufwaerts ? 45 : -45;
  const s1 = spiegelStueck(m1, basis);
  const s2 = spiegelStueck(m2, basis + p.drehung);
  const elemente: Element[] = [
    { art: "spiegel", a: s1.a, b: s1.b },
    { art: "spiegel", a: s2.a, b: s2.b },
  ];
  const weg = verfolge(lampe, v(1, 0), elemente, 30);
  const reihenfolge = weg.beruehrt.map((b) => b.element).join(",") === "0,1";
  const letzte = weg.punkte[weg.punkte.length - 1] as V;
  const hinter = weg.punkte[weg.punkte.length - 2] as V;
  const r = einheit(minus(letzte, hinter));
  const winkel = grad(Math.atan2(r.y, r.x));
  const marke = Math.round(winkel / 10) + 6;
  return {
    spiegel: [
      { ...s1, mitte: m1 },
      { ...s2, mitte: m2 },
    ],
    vorher: spiegelStueck(m2, basis, 1.7),
    lampe,
    // der Strahl endet auf den Strichen des Bogens
    punkte: [lampe, m1, m2, plus(m2, mal(r, (KE.radius + 3) / Z))],
    gueltig: reihenfolge && weg.punkte.length === 4 && marke >= 1 && marke <= KETTE_MARKEN,
    marke,
  };
}
export interface KetteBildParam extends KetteParam {
  /** Der Strahl nach dem zweiten Spiegel: nicht, ganz oder nach so vielen Millisekunden. */
  aus?: "ganz" | "nein" | number;
  /** Die gewählte Marke. */
  gewaehlt?: number | undefined;
}
export function ketteBild(p: KetteBildParam): Zeichnung {
  const ab = bildpunkt(v(0, KE.hoehe));
  const r = ketteRechnung(p);
  const teile: Teil[] = [gitter(KE.hoehe)];
  const mitte = ab(r.spiegel[1]?.mitte as V);
  // die Marken auf dem Bogen um den zweiten Spiegel
  teile.push({
    t: "pfad",
    d: bogen(mitte, KE.radius, 90 - ketteMarkenWinkel(1) + 5, 90 - ketteMarkenWinkel(KETTE_MARKEN) - 5),
    stil: "skala",
  });
  for (let n = 1; n <= KETTE_MARKEN; n++) {
    const w = 90 - ketteMarkenWinkel(n);
    const q = aufKreis(mitte, KE.radius + 14, w);
    teile.push(strecke(aufKreis(mitte, KE.radius - 6, w), aufKreis(mitte, KE.radius + 2, w), "skala"));
    teile.push(wort(q.x, q.y + 4, String(n)));
  }
  // der zweite Spiegel in seiner 45°-Lage und sein Strahl von vorher, gepunktet
  teile.push(strecke(ab(r.vorher.a), ab(r.vorher.b), "alt"));
  teile.push(strecke(mitte, aufKreis(mitte, KE.radius, 90), "alt"));
  const a1 = p.aufwaerts ? 45 : -45;
  const w1 = 90 - a1;
  const w2 = 90 - (a1 + p.drehung);
  // der Bogen der Drehung; Zahl und Richtung stehen als Satz am Rand, nicht auf den Spiegeln
  teile.push({ t: "pfad", d: bogen(mitte, 32, w1, w2), stil: "duenn" });
  const richtung = p.drehung > 0 ? "gegen den Uhrzeigersinn" : "im Uhrzeigersinn";
  teile.push(wort(6, p.aufwaerts ? 32 : KE.hoehe - 24, `Drehung: ${Math.abs(p.drehung)}° ${richtung}`, "start", true));
  r.spiegel.forEach((m, i) => {
    teile.push(strecke(ab(m.a), ab(m.b), "flaeche"));
    // der Name links vom Spiegel, auf der Seite ohne Strahl
    const q = ab(m.mitte);
    // Spiegel 1: auf der Seite, die von Spiegel 2 weg zeigt, links neben dem Strahl der Lampe
    if (i === 0) teile.push(wort(q.x - 24, q.y + (p.aufwaerts ? 26 : -14), "Spiegel 1", "end", true));
    else teile.push(wort(q.x - 10, q.y + (p.aufwaerts ? -26 : 34), "Spiegel 2", "end", true));
  });
  const lampeBild = ab(r.lampe);
  teile.push(strecke(lampeBild, ab(r.punkte[1] as V), "strahl"), ...lampeZeichen(lampeBild));
  teile.push(strecke(ab(r.punkte[1] as V), ab(r.punkte[2] as V), "strahl"));
  const aus = p.aus ?? "nein";
  if (aus !== "nein") {
    const rest = r.punkte.slice(2);
    const weg = aus === "ganz" ? rest : lageBei(rest, aus);
    teile.push({ t: "pfad", d: polylinie(weg.map(ab)), stil: "strahl" });
  }
  if (p.gewaehlt !== undefined) {
    const q = aufKreis(mitte, KE.radius, 90 - ketteMarkenWinkel(p.gewaehlt));
    teile.push({ t: "kreis", x: f(q.x), y: f(q.y), r: 5, stil: "marke" });
  }
  // Legende und Drehung oben, wenn Spiegel 1 unten steht, sonst unten: nie auf der Höhe von Spiegel 1
  teile.push(wort(6, p.aufwaerts ? 16 : KE.hoehe - 8, "gepunktet: Spiegel 2 und Strahl vorher", "start"));
  return { hoehe: KE.hoehe, teile };
}

// ---------------------------------------------------------------------------------------------------------------
// Lichtleiter: ein Strahl in einer Glasfaser

export const LL = { hoehe: 150, mitteY: 75, x0: 1, x1: 15, halb: 1 } as const;

export interface LeiterParam {
  stoff: Stoff;
  /** Winkel des Strahls zur Achse der Faser. */
  achse: number;
  vorzeichen?: 1 | -1;
  aus?: "ganz" | "nein" | number;
  winkelZahlen?: boolean;
  /** Das Lot an der ersten Wand, gestrichelt. */
  lot?: boolean;
}
export interface LeiterRechnung {
  punkte: V[];
  /** Winkel zum Lot an der ersten Wand: 90° minus Winkel zur Achse. */
  einfall: number;
  /** Ob der Strahl in der Faser bleibt (an der ersten Wand totalreflektiert wird). */
  bleibt: boolean;
  /** Wie oft er an einer Wand zurückgeworfen wird. */
  reflexionen: number;
}
/** Der Name des Lichtleiters: eine Faser aus Glas, ein dünner Wasserstrahl, ein Stab aus Diamant. */
export const LEITERNAME: Record<Stoff, string> = {
  luft: "Luft",
  glas: "Faser aus Glas",
  wasser: "Wasserstrahl",
  diamant: "Stab aus Diamant",
};

export function leiterRechnung(p: LeiterParam, h: number = LL.halb): LeiterRechnung {
  const n = STOFF[p.stoff];
  const elemente: Element[] = [
    { art: "grenze", a: v(LL.x0, h), b: v(LL.x1, h), links: 1, rechts: n },
    { art: "grenze", a: v(LL.x0, -h), b: v(LL.x1, -h), links: n, rechts: 1 },
    { art: "grenze", a: v(LL.x1, -h), b: v(LL.x1, h), links: n, rechts: 1 },
  ];
  const d = v(Math.cos(rad(p.achse)), (p.vorzeichen ?? 1) * Math.sin(rad(p.achse)));
  const weg = verfolge(v(LL.x0, 0), d, elemente, 30);
  const im = weg.punkte.filter((q) => Math.abs(q.y) <= h + 1e-6 && q.x <= LL.x1 + 1e-6);
  const reflexionen = weg.totalreflexion
    ? im.filter((q) => Math.abs(Math.abs(q.y) - h) < 1e-6 && q.x < LL.x1 - 1e-6).length
    : 0;
  return { punkte: weg.punkte, einfall: 90 - p.achse, bleibt: weg.totalreflexion, reflexionen };
}

export function leiterBild(p: LeiterParam): Zeichnung {
  const ab = bildpunkt(v(0, LL.mitteY));
  const r = leiterRechnung(p);
  const teile: Teil[] = [gitter(LL.hoehe)];
  const x = LL.x0 * Z;
  teile.push({ t: "rechteck", x, y: LL.mitteY - Z, b: (LL.x1 - LL.x0) * Z, h: 2 * Z, stil: stoffStil(p.stoff) });
  teile.push(
    strecke(v(x, LL.mitteY - Z), v(LL.x1 * Z, LL.mitteY - Z), "flaeche"),
    strecke(v(x, LL.mitteY + Z), v(LL.x1 * Z, LL.mitteY + Z), "flaeche"),
    // die Enden der Faser: hier tritt das Licht aus
    strecke(v(x, LL.mitteY - Z), v(x, LL.mitteY + Z), "duenn"),
    strecke(v(LL.x1 * Z, LL.mitteY - Z), v(LL.x1 * Z, LL.mitteY + Z), "duenn"),
  );
  teile.push(strecke(v(x, LL.mitteY), v(LL.x1 * Z, LL.mitteY), "achse"));
  teile.push(wort(LL.x1 * Z - 4, LL.mitteY + Z + 34, "Achse: strichpunktiert", "end"));
  teile.push(wort(160, 16, LEITERNAME[p.stoff], "middle", true));
  const aus = p.aus ?? "ganz";
  if (aus !== "nein") {
    const stueck = amRand(
      r.punkte.map((q) => v(q.x, q.y + LL.mitteY / Z)),
      BREITE / Z,
      LL.hoehe / Z,
    ).map((q) => v(q.x, q.y - LL.mitteY / Z));
    const weg = aus === "ganz" ? stueck : lageBei(stueck, aus);
    teile.push({ t: "pfad", d: polylinie(weg.map(ab)), stil: "strahl" });
  }
  if (p.lot) {
    const q = ab(r.punkte[1] as V);
    teile.push(strecke(v(q.x, q.y - 17), v(q.x, q.y + 17), "lot"));
    const oben = q.y < LL.mitteY;
    teile.push(wort(q.x + 5, oben ? q.y - 17 : q.y + 29, "Lot", "start"));
  }
  if (p.winkelZahlen) {
    // der Bogen am Anfang des Strahls; die Zahl steht unter der Faser, nicht auf der Achse
    const s = p.vorzeichen ?? 1;
    const m = ab(v(LL.x0, 0));
    teile.push({ t: "pfad", d: bogen(m, 26, 90, 90 - s * p.achse), stil: "duenn" });
    teile.push(wort(m.x, LL.mitteY + Z + 16, `Winkel zur Achse: ${p.achse}°`, "start"));
  }
  return { hoehe: LL.hoehe, teile };
}

// ---------------------------------------------------------------------------------------------------------------
// Drei Schichten: ein Strahl geht durch zwei Grenzen; vier mögliche Wege (zum Lot hin oder vom Lot weg an jeder Grenze)

/** Bildpunkte: Grenze 1 bei y = `g1`, Grenze 2 bei y = `g1 + dicke`; der Strahl trifft Grenze 1 bei x = `x`. */
export const SCH = { hoehe: 262, x: 90, g1: 96, dicke: 3.5, unten: 4, lampe: 3.6, rechts: 300 } as const;
export type Knick = "zum" | "vom";
export type SchichtWeg = `${Knick}-${Knick}`;
export const SCHICHT_WEGE: SchichtWeg[] = ["zum-zum", "zum-vom", "vom-zum", "vom-vom"];

export interface SchichtRechnung {
  /** Die echten Winkel zum Lot in den drei Stoffen; `null`, wenn der Strahl an Grenze 2 total zurückgeworfen wird. */
  winkel: [number, number, number] | null;
  /** Der echte Weg: zum Lot hin oder vom Lot weg an jeder Grenze. */
  richtig: SchichtWeg;
  /** Die vier Wege in Rasterzeichen ab dem Punkt an Grenze 1 (y nach oben). */
  wege: Record<SchichtWeg, V[]>;
  /** Die Winkel zum Lot jedes Wegs in der mittleren und der unteren Schicht. */
  knicke: Record<SchichtWeg, [number, number]>;
  lampe: V;
}

/** Die Rechnung zu drei Stoffen von oben nach unten und dem Einfallswinkel an Grenze 1. */
export function schichtRechnung(stoffe: readonly [Stoff, Stoff, Stoff], e1: number): SchichtRechnung {
  const [a, b, c] = stoffe.map((s) => STOFF[s]) as [number, number, number];
  const e2 = brechungswinkel(e1, a, b) as number;
  const e3 = brechungswinkel(e2, b, c);
  const k1: Knick = b > a ? "zum" : "vom";
  const k2: Knick = c > b ? "zum" : "vom";
  const d1 = Math.abs(e1 - e2);
  const d2 = Math.abs(e2 - (e3 ?? e2));
  const breite = (SCH.rechts - SCH.x) / Z;
  const weg = (w1: number, w2: number): V[] => {
    const p2 = v(SCH.dicke * Math.tan(rad(w1)), -SCH.dicke);
    const p3 = plus(p2, v(SCH.unten * Math.tan(rad(w2)), -SCH.unten));
    return amRand(
      [v(0, 0), p2, p3].map((q) => v(q.x, q.y + SCH.dicke + SCH.unten)),
      breite,
      99,
    ).map((q) => v(q.x, q.y - SCH.dicke - SCH.unten));
  };
  // ein gedachter Knick um `d`, höchstens halb so weit wie bis zum Lot (0°) oder bis zur Grenze (85°)
  const nach = (w: number, k: Knick, d: number): number =>
    k === "zum" ? w - Math.min(d, w / 2) : w + Math.min(d, (85 - w) / 2);
  const wege = {} as Record<SchichtWeg, V[]>;
  const knicke = {} as Record<SchichtWeg, [number, number]>;
  for (const w of SCHICHT_WEGE) {
    const [x1, x2] = w.split("-") as [Knick, Knick];
    const w1 = x1 === k1 ? e2 : nach(e1, x1, d1);
    const w2 = x1 === k1 && x2 === k2 && e3 !== null ? e3 : nach(w1, x2, d2);
    wege[w] = weg(w1, w2);
    knicke[w] = [w1, w2];
  }
  return {
    winkel: e3 === null ? null : [e1, e2, e3],
    richtig: `${k1}-${k2}`,
    wege,
    knicke,
    lampe: mal(lotRichtung(-e1), SCH.lampe),
  };
}

/** Ob die Wege gut zu unterscheiden sind: Knicke von mindestens 6°, Enden mindestens 22 Bildpunkte auseinander. */
export function schichtBrauchbar(stoffe: readonly [Stoff, Stoff, Stoff], e1: number): boolean {
  const r = schichtRechnung(stoffe, e1);
  if (r.winkel === null) return false;
  const [w1, w2, w3] = r.winkel;
  if (Math.abs(w1 - w2) < 5 || Math.abs(w2 - w3) < 5 || w3 > 78) return false;
  // jeder gezeichnete Weg läuft nach rechts unten weiter, keiner kippt über das Lot
  if (!SCHICHT_WEGE.every((w) => r.knicke[w].every((x) => x >= 4 && x <= 80))) return false;
  const ab = bildpunkt(v(SCH.x, SCH.g1));
  const enden = SCHICHT_WEGE.map((w) => ab(r.wege[w][r.wege[w].length - 1] as V));
  return enden.every((p, i) => enden.every((q, j) => j <= i || laenge(minus(p, q)) >= 24));
}

export interface SchichtParam {
  stoffe: [Stoff, Stoff, Stoff];
  einfall: number;
  /** Die Wege in der Reihenfolge der Buchstaben A bis D. */
  reihenfolge: SchichtWeg[];
  /** Nach richtiger Antwort: wie weit der Strahl gekommen ist (ms seit „Prüfen“). */
  richtig?: number | undefined;
  gewaehlt?: string | undefined;
}

export function schichtBild(p: SchichtParam): Zeichnung {
  const o = v(SCH.x, SCH.g1);
  const ab = bildpunkt(o);
  const r = schichtRechnung(p.stoffe, p.einfall);
  const g2 = SCH.g1 + SCH.dicke * Z;
  const teile: Teil[] = [gitter(SCH.hoehe)];
  const flaechen: [number, number][] = [
    [0, SCH.g1],
    [SCH.g1, g2],
    [g2, SCH.hoehe],
  ];
  p.stoffe.forEach((s, i) => {
    const [y0, y1] = flaechen[i] as [number, number];
    if (s !== "luft") teile.push({ t: "rechteck", x: 0, y: y0, b: BREITE, h: y1 - y0, stil: stoffStil(s) });
  });
  teile.push(strecke(v(0, SCH.g1), v(BREITE, SCH.g1), "flaeche"), strecke(v(0, g2), v(BREITE, g2), "flaeche"));
  teile.push(
    wort(6, 16, STOFFNAME[p.stoffe[0]], "start", true),
    wort(6, (SCH.g1 + g2) / 2 + 4, STOFFNAME[p.stoffe[1]], "start", true),
    wort(6, SCH.hoehe - 8, STOFFNAME[p.stoffe[2]], "start", true),
  );
  // das Lot an Grenze 1, und kurze Lote an Grenze 2 dort, wo die beiden Wege ankommen
  teile.push(strecke(v(o.x, o.y - 70), v(o.x, o.y + 40), "lot"), wort(o.x + 5, o.y - 58, "Lot", "start"));
  const lampeBild = ab(r.lampe);
  teile.push(strecke(lampeBild, o, "strahl"), ...lampeZeichen(lampeBild));
  teile.push(...winkelzeichen(o, 30, 0, -p.einfall, `${p.einfall}°`));
  const zweite = new Set<string>();
  p.reihenfolge.forEach((w, i) => {
    const punkte = r.wege[w];
    const q = punkte[1] as V;
    if (q.y <= -SCH.dicke + 1e-6 && !zweite.has(w.split("-")[0] as string)) {
      zweite.add(w.split("-")[0] as string);
      const b = ab(q);
      teile.push(strecke(v(b.x, b.y - 22), v(b.x, b.y + 22), "lot"));
    }
    teile.push({ t: "pfad", d: polylinie(punkte.map(ab)), stil: "s1" });
    const ende = ab(punkte[punkte.length - 1] as V);
    const buchstabe = BUCHSTABE(i);
    teile.push({ t: "kreis", x: f(ende.x), y: f(ende.y), r: 8, stil: p.gewaehlt === buchstabe ? "marke" : "ring" });
    teile.push(wort(ende.x, ende.y + 4, buchstabe, "middle", true));
  });
  if (p.richtig !== undefined) {
    const punkte = r.wege[r.richtig];
    teile.push({ t: "pfad", d: polylinie(lageBei(punkte, p.richtig).map(ab)), stil: "strahl" });
  }
  return { hoehe: SCH.hoehe, teile };
}
const BUCHSTABE = (i: number): string => String.fromCharCode(65 + i);

// ---------------------------------------------------------------------------------------------------------------
// Derselbe Strahl in drei Stoffen: drei kleine Grenzflächen übereinander

export const GD = { mitte: v(160, 46), hoehe: 128, lampe: 3.6, ende: 2.1, lot: 42 } as const;

export function dreiBild(
  stoffe: readonly Stoff[],
  einfall: number | readonly number[],
  aus: "ganz" | "nein" | number,
): Zeichnung {
  const w = (i: number): number => (typeof einfall === "number" ? einfall : (einfall[i] as number));
  return {
    hoehe: stoffe.length * (GD.hoehe + 6) - 6,
    teile: stoffe.flatMap((s, i) =>
      grenzeTeile({ oben: "luft", unten: s, von: "unten", einfall: w(i), aus, winkel: true }, GD, i * (GD.hoehe + 6)),
    ),
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Vier Strahlen in einem Lichtleiter: welche bleiben drin?

/** Die Faser ist hier höher gezeichnet, damit die vier Treffpunkte an der Wand auseinander liegen. */
export const FA = { hoehe: 206, mitteY: 92, halb: 2.4, x0: 1, x1: 15 } as const;

/** Wo ein Strahl mit dem Winkel `achse` zur Achse die Wand trifft, in Rasterzeichen ab dem Anfang der Faser. */
export const faserTreffer = (achse: number): number => FA.halb / Math.tan(rad(achse));

export interface FaserParam {
  stoff: Stoff;
  /** Winkel zur Achse der Strahlen A bis D, und ob jeder nach oben (1) oder unten (−1) läuft. */
  winkel: number[];
  seiten: (1 | -1)[];
  aus?: "nein" | number;
  gewaehlt?: string[];
}

export function faserBild(p: FaserParam): Zeichnung {
  const ab = bildpunkt(v(0, FA.mitteY));
  const teile: Teil[] = [gitter(FA.hoehe)];
  const x0 = FA.x0 * Z;
  const x1 = FA.x1 * Z;
  const oben = FA.mitteY - FA.halb * Z;
  const unten = FA.mitteY + FA.halb * Z;
  teile.push({ t: "rechteck", x: x0, y: oben, b: x1 - x0, h: unten - oben, stil: stoffStil(p.stoff) });
  teile.push(
    strecke(v(x0, oben), v(x1, oben), "flaeche"),
    strecke(v(x0, unten), v(x1, unten), "flaeche"),
    strecke(v(x0, oben), v(x0, unten), "duenn"),
    strecke(v(x1, oben), v(x1, unten), "duenn"),
    strecke(v(x0, FA.mitteY), v(x1, FA.mitteY), "achse"),
    wort(160, 14, LEITERNAME[p.stoff], "middle", true),
  );
  const aus = p.aus ?? "nein";
  const legende: string[] = [];
  p.winkel.forEach((w, i) => {
    const s = p.seiten[i] ?? 1;
    const x = FA.x0 + faserTreffer(w);
    const treffer = ab(v(x, s * FA.halb));
    const start = ab(v(FA.x0, 0));
    if (aus === "nein") teile.push(strecke(start, treffer, "strahl"));
    else {
      const r = leiterRechnung({ stoff: p.stoff, achse: w, vorzeichen: s }, FA.halb);
      const stueck = amRand(
        r.punkte.map((q) => v(q.x, q.y + FA.mitteY / Z)),
        BREITE / Z,
        FA.hoehe / Z,
      ).map((q) => v(q.x, q.y - FA.mitteY / Z));
      teile.push({ t: "pfad", d: polylinie(lageBei(stueck, aus).map(ab)), stil: "strahl" });
    }
    // das Lot an der Wand, nach innen, und der Buchstabe außen an der Wand
    teile.push(strecke(treffer, v(treffer.x, treffer.y + s * 26), "lot"));
    const b = BUCHSTABE(i);
    const ring = v(treffer.x, treffer.y - s * 16);
    teile.push({ t: "kreis", x: f(ring.x), y: f(ring.y), r: 8, stil: p.gewaehlt?.includes(b) ? "marke" : "ring" });
    teile.push(wort(ring.x, ring.y + 4, b, "middle", true));
    legende.push(`${b}: ${w}°`);
  });
  teile.push(wort(x1, unten + 38, "Achse: strichpunktiert, Lot: gestrichelt", "end"));
  teile.push(wort(6, FA.hoehe - 8, "zur Achse:", "start", true));
  legende.forEach((text, i) => teile.push(wort(112 + i * 56, FA.hoehe - 8, text, "middle", true)));
  return { hoehe: FA.hoehe, teile };
}
