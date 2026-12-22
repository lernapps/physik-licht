<script setup lang="ts">
// Die Linsenbox: Seitenansicht mit optischer Achse. `art="linse"`: Gegenstand, Sammellinse, Brennpunkte, Schirm mit Bild.
// `art="auge"`: Augenlinse, Netzhaut, Brille. Nur eine Anzeige; was Lernende stellen, steht in `stellbar`. Die Rechnung steht
// in Linsen.ts (mit verfolge aus Licht.ts), dieselbe, mit der LinsenAufgabe.ts prüft. Mit `erst` bleiben Strahlen und Bild
// weg, bis `ergebnis` wahr ist; dann läuft das Licht in Echtzeit (Linsen.ts, lageBei) und bleibt am Ende stehen.
import { computed, onBeforeUnmount, onMounted, ref, useId, watch } from "vue";
import { zahl } from "./Licht.ts";
import {
  AUGE_HALB,
  BRILLE_HALB,
  BRILLE_X,
  GEGENSTAND,
  HALB,
  X_LINKS,
  X_RECHTS,
  abbildung,
  augenBild,
  bildSpitze,
  ferne,
  kuerze,
  lageBei,
  schirmBild,
} from "./Linsen.ts";
import type { Deck, Stell, Zeige } from "./Linsen.ts";
import { augenLinien, gesamtWeg, imRahmen, linsenLinien, wegBisSchirm } from "./LinsenBild.ts";
import type { Linie } from "./LinsenBild.ts";
import type { V } from "./Licht.ts";

const props = defineProps<{
  /** Was die Box zeigt, für Bildschirmleser. */
  name: string;
  art: "linse" | "auge";
  /** Gegenstandsweite in Kästchen; beim Auge 0 oder weniger: sehr weit weg. */
  g: number;
  /** Brennweite der Linse (beim Auge: der Augenlinse) in Kästchen. */
  f: number;
  /** Höhe des Gegenstandspfeils in Kästchen (ohne Angabe 1,5). */
  G?: number;
  /** Ort des Schirms rechts von der Linse; ohne Angabe gibt es keinen Schirm. */
  schirm?: number;
  /** Der frühere Ort des Schirms (gestrichelt) und die frühere Stellung des Gegenstands (gestrichelt). */
  schirmAlt?: number;
  geist?: number;
  deckLinse?: Deck;
  deckGegenstand?: Deck;
  /** Beim Auge: Länge des Auges (Abstand Linse – Netzhaut), Brennweite der Brille (negativ: Zerstreuungslinse) und Stärke fürs Wählen. */
  L?: number;
  brille?: number;
  brilleStaerke?: number;
  /** Höhe der Pfeilspitze beim Auge. */
  quelleY?: number;
  zeigen?: Zeige[];
  /** Knöpfe, die einen Hilfsstrahl ein- und ausschalten. */
  hilfe?: ("parallel" | "mitte")[];
  stellbar?: Stell[];
  /** Strahlen A, B von der Pfeilspitze, die erst nach `ergebnis` ganz gezeigt werden. */
  einfall?: ("parallel" | "mitte" | "brenn")[];
  /** Strahlen und Bild erst zeigen, wenn `ergebnis` wahr ist. */
  erst?: boolean;
  ergebnis?: boolean;
}>();
const emit = defineEmits<{ stell: [string, number | string] }>();

const uid = useId();
const gruppe = `lb-${uid}`;
const idFlaeche = `lb-flaeche-${uid}`;
const idKasten = `lb-kasten-${uid}`;
const H = computed(() => props.G ?? GEGENSTAND);
const istAuge = computed(() => props.art === "auge");
const st = (k: Stell) => (props.stellbar ?? []).includes(k);
const zg = (k: Zeige) => (props.zeigen ?? []).includes(k);

// Stellwerte, aus den Props, und neu, wenn sich die Props ändern
const gW = ref(props.g);
const fW = ref(props.f);
const sW = ref(props.schirm ?? 1);
const deckW = ref<Deck>(props.deckLinse ?? "keine");
const deckGW = ref<Deck>(props.deckGegenstand ?? "keine");
const gA = ref(props.g <= 0 ? 14 : props.g);
const brilleW = ref<"keine" | "sammel" | "zerstreu">(
  props.brille ? (props.brille > 0 ? "sammel" : "zerstreu") : "keine",
);
const hParallel = ref(false);
const hMitte = ref(false);
const staerke = computed(() => Math.abs(props.brille || props.brilleStaerke || 12));
watch(
  () => [props.g, props.f, props.schirm, props.deckLinse, props.deckGegenstand, props.brille],
  () => {
    gW.value = props.g;
    fW.value = props.f;
    sW.value = props.schirm ?? 1;
    deckW.value = props.deckLinse ?? "keine";
    deckGW.value = props.deckGegenstand ?? "keine";
    gA.value = props.g <= 0 ? 14 : props.g;
    brilleW.value = props.brille ? (props.brille > 0 ? "sammel" : "zerstreu") : "keine";
  },
);

const linse = computed(() => ({
  g: gW.value,
  f: fW.value,
  s: props.schirm === undefined ? null : sW.value,
  deckLinse: deckW.value,
  deckGegenstand: deckGW.value,
  G: H.value,
}));
const brilleF = computed(() =>
  brilleW.value === "keine" ? 0 : brilleW.value === "sammel" ? staerke.value : -staerke.value,
);
const augeG = computed(() => (st("gAuge") ? (gA.value >= 14 ? Infinity : gA.value) : ferne(props.g)));
const auge = computed(() => ({
  L: props.L ?? 6,
  fe: fW.value,
  g: augeG.value,
  brille: st("brille") ? brilleF.value : (props.brille ?? 0),
  quelleY: Number.isFinite(augeG.value) ? (props.quelleY ?? 0) : 0,
}));

// Echtzeit: `ms` ist die Zeit seit „Prüfen“. Unendlich heißt: alles steht da (Standbild).
const sieht = computed(() => !props.erst || !!props.ergebnis);
const ms = ref(Infinity);
let uhr: ReturnType<typeof setInterval> | undefined;
let ruhig = false;
const stoppen = () => {
  if (uhr !== undefined) clearInterval(uhr);
  uhr = undefined;
};
watch(
  () => props.ergebnis,
  (ja) => {
    stoppen();
    if (!ja || !props.erst || ruhig) {
      ms.value = Infinity;
      return;
    }
    ms.value = 0;
    // die Zeit kommt von der Uhr, nicht vom Zählen der Bilder
    const start = performance.now();
    uhr = setInterval(() => {
      ms.value = performance.now() - start;
      if (lageBei(ms.value, gesamt.value).fertig) {
        ms.value = Infinity;
        stoppen();
      }
    }, 16);
  },
);
onMounted(() => {
  ruhig = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
});
onBeforeUnmount(stoppen);

// Linien
const augenErgebnis = computed(() =>
  istAuge.value
    ? augenLinien(auge.value, {
        strahlen: sieht.value && zg("strahlen"),
        bildpunkt: zg("bildpunkt"),
        parallelHilfe: hParallel.value,
        mitteHilfe: hMitte.value,
      })
    : { linien: [] as Linie[], punkt: null },
);
/** Der sichtbare Rahmen der Zeichnung in Kästchen: Strahlen enden dort, mit Pfeilspitze und Name. */
const Y_OBEN = 4.8;
const Y_UNTEN = -3.5;
const alleLinien = computed<Linie[]>(() =>
  (istAuge.value
    ? augenErgebnis.value.linien
    : linsenLinien(linse.value, {
        strahlen: sieht.value && zg("strahlen"),
        parallelHilfe: hParallel.value,
        mitteHilfe: hMitte.value,
        einfall: props.einfall,
        einfallVoll: sieht.value,
        konstruktion: sieht.value && zg("konstruktion"),
      })
  ).map((l) => ({ ...l, punkte: imRahmen(l.punkte, l.name ? X_RECHTS - 0.9 : X_RECHTS, Y_UNTEN, Y_OBEN) })),
);
const gesamt = computed(() => gesamtWeg(alleLinien.value));
const lage = computed(() => lageBei(ms.value, gesamt.value));

// Maß: ein Wert für beide Achsen
const W = 320;
const HM = 152;
/** Platz unter den Zahlen für die Einheit der Skala. */
const OFF = 16;
const AY = 72;
const xl = computed(() => (istAuge.value ? X_LINKS - 1 : X_LINKS));
const k = computed(() => (W - 16) / (X_RECHTS - xl.value));
const sx = (x: number) => 8 + (x - xl.value) * k.value;
const sy = (y: number) => AY - y * k.value;
const pfad = (p: readonly V[]) =>
  p.map((q, i) => `${i ? "L" : "M"}${sx(q.x).toFixed(1)} ${sy(q.y).toFixed(1)}`).join(" ");
/** Pfeilspitze am Ende eines Linienzugs (Bildschirmkoordinaten) und der Ort für den Namen daneben. */
function ende(p: readonly V[]): { spitze: string; nx: number; ny: number } | null {
  if (p.length < 2) return null;
  const a = p[p.length - 2] as V;
  const b = p[p.length - 1] as V;
  const dx = sx(b.x) - sx(a.x);
  const dy = sy(b.y) - sy(a.y);
  const l = Math.hypot(dx, dy);
  if (l < 1) return null;
  const ux = dx / l;
  const uy = dy / l;
  const X = sx(b.x);
  const Y = sy(b.y);
  const f = (z: number) => z.toFixed(1);
  const spitze = `M${f(X - 7 * ux - 4 * uy)} ${f(Y - 7 * uy + 4 * ux)} L${f(X)} ${f(Y)} L${f(X - 7 * ux + 4 * uy)} ${f(Y - 7 * uy - 4 * ux)}`;
  // der Name steht hinter der Spitze, in Laufrichtung (rechts ist dafür Platz gelassen)
  const nx = Math.min(W - 6, Math.max(8, X + 8 * ux + 3));
  const ny = Math.min(HM - 30, Math.max(14, Y + 8 * uy + 5));
  return { spitze, nx, ny };
}
const sichtLinien = computed(() => {
  const liste = alleLinien.value.map((l) => {
    const p = l.animiert ? kuerze(l.punkte, lage.value.weg) : l.punkte;
    return { stil: l.stil, name: l.name, d: pfad(p), ende: ende(p) };
  });
  // Namen, die sich decken würden, rücken auseinander (eine Zeile Abstand)
  const namen = liste
    .map((l) => l.ende)
    .filter((e): e is NonNullable<typeof e> => e !== null && liste.some((l) => l.ende === e && l.name))
    .sort((a, b) => a.ny - b.ny);
  for (let i = 1; i < namen.length; i++)
    for (let j = 0; j < i; j++) {
      const a = namen[j]!;
      const b = namen[i]!;
      if (Math.abs(a.nx - b.nx) < 16 && b.ny - a.ny < 14) {
        if (a.ny - 14 >= 14) a.ny -= 14;
        else b.ny = a.ny + 14;
      }
    }
  return liste;
});
const ticks = computed(() =>
  Array.from({ length: Math.floor(X_RECHTS - xl.value) + 1 }, (_, i) => Math.ceil(xl.value) + i),
);
const zahlen = computed(() => ticks.value.filter((t) => t % 2 === 0 && t !== 0 && t <= X_RECHTS));
const raster = computed(() => Array.from({ length: 9 }, (_, i) => i - 4));
const fertig = computed(() => lage.value.fertig);
const NAMEN: Record<string, string> = {
  parallel: "1: Parallelstrahl",
  mitte: "2: Mittelpunktstrahl",
  brenn: "3: Brennpunktstrahl",
  einfall: "A, B: Strahlen von der Spitze",
  augeEin: "Strahl ins Auge",
  frei: "ohne Netzhaut weiter",
};
/** Welche Linienarten gerade gezeichnet sind: für die Legende unter der Figur. */
const legende = computed(() =>
  [...new Set(alleLinien.value.map((l) => l.stil))].map((stil) => ({ stil, name: NAMEN[stil] })),
);
/** Das Bild der Spitze, wenn es konstruiert wird (Aufgabe Bildhöhe): erst, wenn das Licht dort ist. */
const konstruiertesBild = computed(() =>
  !istAuge.value &&
  (zg("konstruktion") || (zg("strahlen") && props.schirm === undefined)) &&
  sieht.value &&
  fertig.value &&
  gW.value > fW.value &&
  bildSpitze(linse.value).x <= X_RECHTS
    ? bildSpitze(linse.value)
    : null,
);
/** „Schirm“ steht rechts neben dem Balken, am rechten Rand links davon. */
const schirmRechts = computed(() => sx(sW.value) + 7 + 44 <= W - 2);
/** Das Zeichen einer Linse: Doppelpfeil mit Spitzen nach außen (Sammellinse) oder nach innen (Zerstreuungslinse). */
const symbol = (x: number, halb: number, sammel: boolean) => {
  const X = sx(x);
  const o = sy(halb);
  const u = sy(-halb);
  const d = sammel ? 7 : -7;
  return `M${X} ${o} V${u} M${X - 4} ${o + d} L${X} ${o} L${X + 4} ${o + d} M${X - 4} ${u - d} L${X} ${u} L${X + 4} ${u - d}`;
};
const pfeil = (x: number, y0: number, y1: number) => {
  const r = y1 >= y0 ? 1 : -1;
  const X = sx(x);
  return `M${X} ${sy(y0)} L${X} ${sy(y1)} M${X - 4} ${sy(y1) + 7 * r} L${X} ${sy(y1)} L${X + 4} ${sy(y1) + 7 * r}`;
};

// Anzeige des Schirms von vorn: gleicher Maßstab für Gegenstand und Bild
const KY = 10;
const BILD_Y = HM + 26 + 46;
const bd = computed(() => (props.art === "linse" && props.schirm !== undefined ? schirmBild(linse.value) : null));
const bildDa = computed(
  () =>
    sieht.value &&
    zg("bild") &&
    props.schirm !== undefined &&
    (ms.value === Infinity || lage.value.weg >= wegBisSchirm(gW.value, sW.value, H.value) - 1e-9),
);
const abb = computed(() => abbildung(gW.value, fW.value));
const hoehePx = (y: number) => BILD_Y - y * KY;
const spitzeDa = computed(() => linse.value.deckGegenstand !== "oben");
const augeScharf = computed(() => (istAuge.value ? augenBild(auge.value) : null));
const netzhaut = computed(() => props.L ?? 6);
const linseBreite = computed(() => Math.min(1.9, 0.2 + 2.6 / fW.value) * k.value);
const mitFeld = computed(() => !istAuge.value && zg("bild") && props.schirm !== undefined);
const hoehe = computed(() => (mitFeld.value ? SVG_H_LINSE : HM + OFF));
const SVG_H_LINSE = HM + OFF + 26 + 92 + 8;

const beschreibung = computed(() => {
  const teile = [props.name];
  if (!istAuge.value)
    teile.push(`Gegenstand ${zahl(gW.value)} Kästchen vor der Linse, Brennweite ${zahl(fW.value)} Kästchen.`);
  if (sieht.value && bd.value && zg("bild"))
    teile.push(bd.value.scharf ? "Das Bild auf dem Schirm ist scharf." : "Das Bild auf dem Schirm ist unscharf.");
  if (sieht.value && augeScharf.value && zg("strahlen"))
    teile.push(
      augeScharf.value.scharf
        ? "Der Lichtfleck auf der Netzhaut ist scharf."
        : "Der Lichtfleck auf der Netzhaut ist unscharf.",
    );
  return teile.join(" ");
});

// Regler
interface Regler {
  key: Stell;
  label: string;
  min: number;
  max: number;
  schritt: number;
  wert: number;
  text: string;
}
const regler = computed<Regler[]>(() => {
  const liste: Regler[] = [];
  const mk = (key: Stell, label: string, min: number, max: number, wert: number, text = `${zahl(wert)} Kästchen`) =>
    liste.push({ key, label, min, max, schritt: 0.5, wert, text });
  if (st("g")) mk("g", "Gegenstandsweite g", 2, 12, gW.value);
  if (st("f")) mk("f", "Brennweite f", 1.5, 4, fW.value);
  if (st("schirm")) mk("schirm", "Schirm", 1, 9, sW.value);
  if (st("fe")) mk("fe", "Brennweite f", 2, 9, fW.value);
  if (st("gAuge"))
    mk("gAuge", "Gegenstandsweite g", 3, 14, gA.value, gA.value >= 14 ? "sehr weit weg" : `${zahl(gA.value)} Kästchen`);
  return liste;
});
function setze(key: Stell, wert: number): void {
  const w = Math.round(wert * 2) / 2;
  if (key === "g") gW.value = w;
  else if (key === "f" || key === "fe") fW.value = w;
  else if (key === "schirm") sW.value = w;
  else gA.value = w;
  emit("stell", key, w);
}
const wahlDeckG = (d: Deck) => {
  deckGW.value = d;
  emit("stell", "deckG", d);
};
const wahlDeck = (d: Deck) => {
  deckW.value = d;
  emit("stell", "deck", d);
};
const wahlBrille = (b: "keine" | "sammel" | "zerstreu") => {
  brilleW.value = b;
  emit("stell", "brille", b);
};
const DECKEN: [Deck, string][] = [
  ["keine", "nicht abgedeckt"],
  ["oben", "obere Hälfte"],
  ["unten", "untere Hälfte"],
];
const BRILLEN: ["keine" | "sammel" | "zerstreu", string][] = [
  ["keine", "keine Brille"],
  ["sammel", "Sammellinse"],
  ["zerstreu", "Zerstreuungslinse"],
];
</script>

<template>
  <div class="linsenbox">
    <svg :viewBox="`0 0 ${W} ${hoehe}`" role="img" :aria-label="beschreibung">
      <defs>
        <clipPath :id="idFlaeche"><rect x="0" y="4" :width="W" :height="HM - 30" /></clipPath>
        <clipPath :id="idKasten"><rect x="170" :y="HM + 26" width="140" height="92" /></clipPath>
      </defs>
      <!-- Kästchen, Achse, Skala -->
      <g class="raster">
        <line v-for="t in ticks" :key="'rx' + t" :x1="sx(t)" :y1="sy(4)" :x2="sx(t)" :y2="sy(-4)" />
        <line v-for="t in raster" :key="'ry' + t" :x1="sx(xl)" :y1="sy(t)" :x2="sx(X_RECHTS)" :y2="sy(t)" />
      </g>
      <line :x1="sx(xl)" :y1="sy(0)" :x2="sx(X_RECHTS)" :y2="sy(0)" class="achse" />
      <g>
        <line
          v-for="t in ticks"
          :key="'t' + t"
          :x1="sx(t)"
          :y1="sy(0) - 3"
          :x2="sx(t)"
          :y2="sy(0) + 3"
          class="strich"
        />
        <text v-for="t in zahlen" :key="'z' + t" :x="sx(t)" :y="HM - 6" text-anchor="middle" class="klein">
          {{ Math.abs(t) }}
        </text>
        <text :x="W / 2" :y="HM + OFF - 6" text-anchor="middle" class="klein">Abstand von der Linse in Kästchen</text>
      </g>

      <g :clip-path="`url(#${idFlaeche})`">
        <!-- Schirm (unter den Brennpunkten, damit F lesbar bleibt) -->
        <g v-if="schirm !== undefined">
          <line :x1="sx(sW)" :y1="sy(HALB + 0.6)" :x2="sx(sW)" :y2="sy(-HALB - 0.6)" class="schirm" />
          <text
            :x="sx(sW) + (schirmRechts ? 7 : -7)"
            :y="sy(HALB + 0.6) + 12"
            :text-anchor="schirmRechts ? 'start' : 'end'"
            class="klein halo"
          >
            Schirm
          </text>
        </g>
        <line
          v-if="schirmAlt !== undefined"
          :x1="sx(schirmAlt)"
          :y1="sy(HALB + 0.6)"
          :x2="sx(schirmAlt)"
          :y2="sy(-HALB - 0.6)"
          class="schirm geist"
        />

        <!-- Brennpunkte: die Striche hier, die Buchstaben nach den Strahlen -->
        <g v-if="!istAuge || zg('f')">
          <line
            v-for="s in istAuge ? [1] : [-1, 1]"
            :key="'f' + s"
            :x1="sx(s * fW)"
            :y1="sy(0) - 6"
            :x2="sx(s * fW)"
            :y2="sy(0) + 6"
            class="strich dick"
          />
        </g>
        <g v-if="zg('zweif') && !istAuge">
          <line
            v-for="s in [-1, 1]"
            :key="'zf' + s"
            :x1="sx(s * 2 * fW)"
            :y1="sy(0) - 6"
            :x2="sx(s * 2 * fW)"
            :y2="sy(0) + 6"
            class="strich dick"
          />
        </g>

        <!-- Linse und Deckel -->
        <template v-if="!istAuge">
          <path :d="symbol(0, HALB, true)" class="linse" />
          <rect
            v-if="deckW === 'oben'"
            :x="sx(0) - 8"
            :y="sy(HALB)"
            width="16"
            :height="sy(0) - sy(HALB)"
            class="deckel"
          />
          <rect
            v-if="deckW === 'unten'"
            :x="sx(0) - 8"
            :y="sy(0)"
            width="16"
            :height="sy(0) - sy(HALB)"
            class="deckel"
          />
        </template>
        <template v-else>
          <ellipse :cx="sx(0)" :cy="sy(0)" :rx="linseBreite" :ry="AUGE_HALB * k" class="augenlinse" />
          <ellipse
            :cx="sx((-1.2 + netzhaut + 0.7) / 2)"
            :cy="sy(0)"
            :rx="((netzhaut + 1.9) / 2) * k"
            :ry="3.8 * k"
            class="augapfel"
          />
          <line :x1="sx(netzhaut)" :y1="sy(3.6)" :x2="sx(netzhaut)" :y2="sy(-3.6)" class="netzhaut" />
          <path v-if="auge.brille !== 0" :d="symbol(BRILLE_X, BRILLE_HALB, auge.brille > 0)" class="linse" />
        </template>

        <!-- Gegenstand -->
        <template v-if="!istAuge || Number.isFinite(auge.g)">
          <path :d="pfeil(-(istAuge ? auge.g : gW), 0, istAuge ? auge.quelleY : H)" class="gegenstand" />
          <text
            v-if="!istAuge && zg('hoehe')"
            :x="sx(-gW) > 56 ? sx(-gW) - 6 : sx(-gW) + 6"
            :y="sy(H / 2) + 5"
            :text-anchor="sx(-gW) > 56 ? 'end' : 'start'"
            class="klein halo"
          >
            G = {{ zahl(H) }}
          </text>
          <rect
            v-if="!istAuge && deckGW === 'oben'"
            :x="sx(-gW) - 6"
            :y="sy(H)"
            width="12"
            :height="sy(H / 2) - sy(H)"
            class="deckel"
          />
          <rect
            v-if="!istAuge && deckGW === 'unten'"
            :x="sx(-gW) - 6"
            :y="sy(H / 2)"
            width="12"
            :height="sy(0) - sy(H / 2)"
            class="deckel"
          />
        </template>
        <template v-if="geist !== undefined">
          <path :d="pfeil(-geist, 0, H)" class="gegenstand geist" />
          <text :x="sx(-geist)" :y="sy(H) - 6" text-anchor="middle" class="klein halo">
            {{ ergebnis && erst ? "vorher" : "danach" }}
          </text>
        </template>
        <text v-if="istAuge && !Number.isFinite(auge.g)" :x="sx(xl) + 4" :y="sy(2.2)" class="klein">
          ferner Gegenstand →
        </text>
        <text v-else-if="istAuge" :x="sx(xl) + 4" :y="sy(2.2)" class="klein">naher Gegenstand</text>

        <!-- Strahlen -->
        <g v-for="(l, i) in sichtLinien" :key="'l' + i">
          <path :d="l.d" :class="['strahl', l.stil]" />
          <path v-if="l.ende && l.stil !== 'frei'" :d="l.ende.spitze" class="spitze" />
          <text v-if="l.ende && l.name" :x="l.ende.nx" :y="l.ende.ny" text-anchor="middle" class="klein halo name">
            {{ l.name }}
          </text>
        </g>
        <g v-if="konstruiertesBild">
          <path :d="pfeil(konstruiertesBild.x, 0, konstruiertesBild.y)" class="gegenstand" />
          <text
            :x="sx(konstruiertesBild.x)"
            :y="Math.min(HM - 30, Math.max(sy(konstruiertesBild.y) + 15, sy(0) + 36))"
            text-anchor="middle"
            class="klein halo"
          >
            Bild
          </text>
        </g>
        <g v-if="istAuge && augenErgebnis.punkt && fertig && zg('bildpunkt')">
          <path
            :d="`M${sx(augenErgebnis.punkt.x) - 5} ${sy(augenErgebnis.punkt.y) - 5} l10 10 m0 -10 l-10 10`"
            class="punkt"
          />
        </g>

        <!-- Beschriftung der Brennpunkte über den Strahlen -->
        <g v-if="!istAuge || zg('f')">
          <text
            v-for="s in istAuge ? [1] : [-1, 1]"
            :key="'ft' + s"
            :x="sx(s * fW) + (istAuge && Math.abs(fW - netzhaut) < 1 ? -5 : 0)"
            :y="sy(0) + 20"
            :text-anchor="istAuge && Math.abs(fW - netzhaut) < 1 ? 'end' : 'middle'"
            class="klein halo"
          >
            F
          </text>
        </g>
        <g v-if="zg('zweif') && !istAuge">
          <text
            v-for="s in [-1, 1]"
            :key="'zft' + s"
            :x="sx(s * 2 * fW)"
            :y="sy(0) + 20"
            text-anchor="middle"
            class="klein halo"
          >
            2F
          </text>
        </g>

        <text v-if="istAuge" :x="sx(netzhaut) - 6" :y="sy(3.6) + 12" text-anchor="end" class="klein halo">
          Netzhaut
        </text>
        <text
          v-if="istAuge && auge.brille !== 0"
          :x="sx(BRILLE_X)"
          :y="sy(BRILLE_HALB) - 5"
          text-anchor="middle"
          class="klein halo"
        >
          Brille
        </text>
        <g v-if="istAuge && sieht && augeScharf && zg('strahlen') && fertig">
          <line
            :x1="sx(netzhaut) + 5"
            :y1="sy(augeScharf.yNetzhaut + augeScharf.r)"
            :x2="sx(netzhaut) + 5"
            :y2="sy(augeScharf.yNetzhaut - augeScharf.r)"
            class="fleck"
          />
          <text :x="sx(netzhaut) - 8" :y="sy(-3.2)" text-anchor="end" class="klein halo">
            {{ augeScharf.scharf ? "scharf" : "unscharf" }}
          </text>
        </g>
      </g>

      <!-- Der Schirm von vorn -->
      <g v-if="mitFeld" :transform="`translate(0 ${OFF})`">
        <text x="10" :y="HM + 20" class="klein">Gegenstand</text>
        <text x="170" :y="HM + 20" class="klein">Bild auf dem Schirm</text>
        <rect x="10" :y="HM + 26" width="140" height="92" class="kasten" />
        <rect x="170" :y="HM + 26" width="140" height="92" class="kasten" />
        <circle cx="80" :cy="BILD_Y" r="2" class="punkt-voll" />
        <circle v-if="bildDa && abb.real" cx="240" :cy="BILD_Y" r="2" class="punkt-voll" />
        <path :d="`M80 ${BILD_Y} V${hoehePx(H)} m-4 7 l4 -7 l4 7`" class="gegenstand" />
        <rect
          v-if="deckGW === 'oben'"
          x="73"
          :y="hoehePx(H)"
          width="14"
          :height="hoehePx(H / 2) - hoehePx(H)"
          class="deckel"
        />
        <rect
          v-if="deckGW === 'unten'"
          x="73"
          :y="hoehePx(H / 2)"
          width="14"
          :height="BILD_Y - hoehePx(H / 2)"
          class="deckel"
        />
        <text v-if="bildDa && !abb.real" x="240" :y="BILD_Y + 4" text-anchor="middle" class="klein">kein Bild</text>
        <g v-else-if="bildDa && bd" :clip-path="`url(#${idKasten})`" :opacity="0.3 + 0.7 * bd.hell">
          <template v-if="bd.scharf">
            <path :d="`M240 ${hoehePx(bd.kern[0])} V${hoehePx(bd.kern[1])}`" class="gegenstand" />
            <path v-if="spitzeDa" :d="`M236 ${hoehePx(bd.kern[1]) - 7} l4 7 l4 -7`" class="gegenstand" />
          </template>
          <template v-else>
            <path
              :d="`M240 ${hoehePx(bd.kern[0])} V${hoehePx(bd.kern[1])}`"
              class="halo-bild"
              :style="{ strokeWidth: Math.min(2 * bd.r * KY + 3, 120) + 'px' }"
            />
            <circle
              v-if="spitzeDa"
              cx="240"
              :cy="hoehePx(bd.kern[1])"
              :r="Math.min(bd.r * KY, 60)"
              class="fleck-kreis"
            />
          </template>
        </g>
        <text v-if="bildDa && bd && abb.real" x="304" :y="HM + 42" text-anchor="end" class="klein halo">
          {{ bd.scharf ? "scharf" : "unscharf" }}
        </text>
        <text v-if="bildDa && bd && bd.hell < 1" x="304" :y="HM + 112" text-anchor="end" class="klein halo">
          halb so hell
        </text>
      </g>
    </svg>

    <ul class="legende" aria-label="Legende der Linien">
      <li>
        <svg viewBox="0 0 30 8" width="30" height="8" aria-hidden="true">
          <line x1="1" y1="4" x2="29" y2="4" class="achse" />
        </svg>
        <span>Achse</span>
      </li>
      <li v-for="e in legende" :key="e.stil">
        <svg viewBox="0 0 30 8" width="30" height="8" aria-hidden="true">
          <line x1="1" y1="4" x2="29" y2="4" :class="['strahl', e.stil]" />
        </svg>
        <span>{{ e.name }}</span>
      </li>
    </ul>

    <div v-if="regler.length || st('deck') || st('deckG') || st('brille') || (hilfe ?? []).length" class="regler">
      <div v-for="r in regler" :key="r.key" class="reihe">
        <span class="kopf"
          >{{ r.label }}: <b>{{ r.text }}</b></span
        >
        <span class="knoepfe">
          <button type="button" :aria-label="`${r.label} kleiner`" @click="setze(r.key, r.wert - r.schritt)">−</button>
          <input
            type="range"
            :aria-label="r.label"
            :min="r.min"
            :max="r.max"
            :step="r.schritt"
            :value="r.wert"
            @input="setze(r.key, Number(($event.target as HTMLInputElement).value))"
          />
          <button type="button" :aria-label="`${r.label} größer`" @click="setze(r.key, r.wert + r.schritt)">+</button>
        </span>
      </div>
      <fieldset v-if="st('deck')" class="wahl">
        <legend>Linse abdecken</legend>
        <label v-for="[d, t] in DECKEN" :key="d">
          <input type="radio" :name="gruppe + 'd'" :checked="deckW === d" @change="wahlDeck(d)" /><span>{{ t }}</span>
        </label>
      </fieldset>
      <fieldset v-if="st('deckG')" class="wahl">
        <legend>Gegenstand abdecken</legend>
        <label v-for="[d, t] in DECKEN" :key="d">
          <input type="radio" :name="gruppe + 'g'" :checked="deckGW === d" @change="wahlDeckG(d)" /><span>{{ t }}</span>
        </label>
      </fieldset>
      <fieldset v-if="st('brille')" class="wahl">
        <legend>Brille</legend>
        <label v-for="[b, t] in BRILLEN" :key="b">
          <input type="radio" :name="gruppe + 'b'" :checked="brilleW === b" @change="wahlBrille(b)" /><span>{{
            t
          }}</span>
        </label>
      </fieldset>
      <div v-if="(hilfe ?? []).length" class="wahl hilfen">
        <label v-if="(hilfe ?? []).includes('parallel')"
          ><input v-model="hParallel" type="checkbox" /><span>Parallelstrahl zeigen</span></label
        >
        <label v-if="(hilfe ?? []).includes('mitte')"
          ><input v-model="hMitte" type="checkbox" /><span>Mittelpunktstrahl zeigen</span></label
        >
      </div>
    </div>
  </div>
</template>

<style scoped>
.linsenbox {
  display: grid;
  gap: 0.5rem;
  max-width: 40rem;
}
svg {
  width: 100%;
  height: auto;
  border: 1px solid var(--page-border);
  border-radius: 0.25rem;
  background: var(--page-surface);
  color: var(--page-text);
}
.raster line {
  stroke: currentColor;
  stroke-width: 0.5;
  opacity: 0.15;
}
.achse {
  stroke: currentColor;
  stroke-width: 1.2;
  /* strichpunktiert: Achse (Legende des Leitfadens) */
  stroke-dasharray: 10 3 2 3;
}
.strich {
  stroke: currentColor;
  stroke-width: 1;
}
.strich.dick {
  stroke-width: 2;
}
.klein {
  /* 13,5 im viewBox von 320: in der schmalsten Aufgabenkarte bei 360 px noch 11 px */
  font-size: 13.5px;
  fill: currentColor;
}
.halo {
  paint-order: stroke;
  stroke: var(--page-surface);
  stroke-width: 4px;
}
.legende {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 1rem;
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: 0.875rem;
}
.legende li {
  display: flex;
  align-items: center;
  gap: 0.375rem;
}
.legende svg {
  flex: none;
  width: 30px;
  height: 8px;
  border: 0;
  border-radius: 0;
  background: none;
  color: var(--page-text);
}
.linse {
  fill: none;
  stroke: currentColor;
  stroke-width: 2.5;
}
.deckel {
  /* grau gefüllt: Gegenstand im Licht, hier die Abdeckung */
  fill: currentColor;
  fill-opacity: 0.65;
  stroke: currentColor;
  stroke-width: 1.5;
}
.augenlinse {
  fill: none;
  stroke: currentColor;
  stroke-width: 2.5;
}
.augapfel {
  fill: none;
  stroke: currentColor;
  stroke-width: 1.5;
}
.netzhaut {
  stroke: currentColor;
  stroke-width: 5;
  stroke-dasharray: 2 2;
}
.gegenstand {
  fill: none;
  stroke: currentColor;
  stroke-width: 2.5;
}
/* gepunktet: vorher oder danach (Legende des Leitfadens) */
.geist {
  stroke-dasharray: 2 3;
  stroke-linecap: round;
  stroke-width: 3;
}
.schirm {
  stroke: currentColor;
  stroke-width: 5;
}
.schirm.geist {
  stroke-width: 3;
}
.strahl {
  fill: none;
  stroke: currentColor;
  stroke-width: 1.6;
}
/* alle Strahlen durchgezogen; nur „ohne Netzhaut weiter“ ist gepunktet */
.strahl.frei {
  stroke-width: 1.2;
  stroke-dasharray: 1.5 3;
}
.spitze {
  fill: none;
  stroke: currentColor;
  stroke-width: 1.6;
  stroke-linejoin: round;
}
.name {
  font-weight: bold;
}
.strahl.einfall,
.strahl.augeEin {
  stroke-width: 2;
}
.punkt,
.fleck {
  fill: none;
  stroke: currentColor;
  stroke-width: 2.5;
}
.punkt-voll {
  fill: currentColor;
}
.kasten {
  fill: none;
  stroke: currentColor;
  stroke-width: 1;
}
.halo-bild {
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-dasharray: 2 3;
  opacity: 0.7;
}
.fleck-kreis {
  fill: none;
  stroke: currentColor;
  stroke-width: 1.5;
  stroke-dasharray: 3 3;
}
.regler {
  display: grid;
  gap: 0.5rem;
}
.reihe {
  display: grid;
  gap: 0.25rem;
}
.knoepfe {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.knoepfe input {
  flex: 1;
  min-width: 0;
  min-height: 2.75rem;
}
.knoepfe button {
  min-width: 2.75rem;
  min-height: 2.75rem;
  border: 1px solid var(--page-accent);
  border-radius: 0.25rem;
  background: var(--page-accent);
  color: var(--page-on-accent);
  font-size: 1.25rem;
}
.wahl {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 1rem;
  border: 1px solid var(--page-border);
  border-radius: 0.25rem;
  padding: 0.25rem 0.75rem;
}
.wahl label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 2.75rem;
}
.hilfen {
  flex-direction: column;
}
</style>
