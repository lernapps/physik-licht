<script setup lang="ts">
// Die Mondbahn: Draufsicht auf Sonne, Erde und Mond, daneben der Mond, wie die Erde ihn sieht, und die Seitenansicht der
// geneigten Bahn für Finsternisse. Linien und Flächen nach der Legende des Inhaltsleitfadens: Sonnenlicht durchgezogen mit
// Pfeil, Bahn dünn durchgezogen, Erdbahnebene strichpunktiert, Nachtseite dunkel gefüllt, der Finsternis-Streifen hell
// gefüllt. Die Rechnung steht in Mond.ts, dieselbe, mit der MondAufgabe prüft. Was Lernende stellen dürfen, steht in
// `stellbar`.
import { computed, onBeforeUnmount, onMounted, ref, useId, watch } from "vue";
import Mondscheibe from "./Mondscheibe.vue";
import {
  GRENZE,
  MARKEN,
  SCHRITT,
  bahnPunkt,
  dauerVon,
  finsternis,
  hoeheGrad,
  lageBei,
  markenWinkel,
  norm,
  PHASENNAMEN,
  phasenName,
  tageSeit,
} from "./Mond.ts";
import { rad } from "./Licht.ts";

type Stell = "winkel" | "stellung" | "monate";
type Zeige = "marken" | "scheibe" | "angaben" | "ergebnis";

const props = defineProps<{
  /** Was die Zeichnung zeigt, für Bildschirmleser. */
  name: string;
  /** phasen: Draufsicht mit der Scheibe; finsternis: Draufsicht und Seitenansicht der geneigten Bahn. */
  ansicht: "phasen" | "finsternis";
  /** Die Stellung des Monds in Grad, von der Sonne aus gezählt: 0 Neumond, 90 erstes Viertel, 180 Vollmond. */
  winkel?: number;
  /**
   * Aus welcher Richtung die Sonne scheint, in Grad gegen den Uhrzeigersinn von links (0: links, 90: unten, 180: rechts,
   * 270: oben). Die Marken bleiben, wo sie sind: Marke 1 liegt immer links.
   */
  sonne?: number;
  /** Monate nach einer Finsternis am Knoten (Seitenansicht). */
  monate?: number;
  /** Was Lernende ändern dürfen. winkel: Regler und Knöpfe; stellung: Neumond oder Vollmond; monate: Regler. */
  stellbar?: Stell[];
  /** Was sichtbar ist. */
  zeigen?: Zeige[];
  /** Der Mond fehlt in der Zeichnung (Aufgaben lassen ihn weg, bis die Antwort da ist). */
  ohneMond?: boolean;
  /** Eine Zeile unter der Draufsicht, zum Beispiel „Gesucht: in 11 Tagen“. */
  etikett?: string;
  /** Die Marken sind antippbar; `gewaehlt` ist die gewählte Marke (0 bis 7, 0 ist Marke 1). */
  waehlbar?: boolean;
  gewaehlt?: number;
  /** Zählt hoch, wenn der Mond in Echtzeit von Neumond bis `winkel` laufen soll, zum Beispiel nach „Prüfen“. */
  abspielen?: number;
  /** Blendet den Knopf „Mond laufen lassen“ aus. */
  ohneKnopf?: boolean;
  /** Erde und Mond ohne helle und dunkle Hälfte (Aufgaben: Die Zeichnung verrät die Phase nicht). */
  ohneTagNacht?: boolean;
}>();
const emit = defineEmits<{ marke: [number] }>();

const st = (k: Stell) => (props.stellbar ?? []).includes(k);
const zg = (k: Zeige) => (props.zeigen ?? []).includes(k);
const id = useId();

const w = ref(props.winkel ?? 0);
const monate = ref(props.monate ?? 0);
watch(
  () => props.winkel,
  (neu) => {
    stoppen();
    w.value = neu ?? 0;
  },
);
watch(
  () => props.monate,
  (neu) => (monate.value = neu ?? 0),
);

// Echtzeit: Eine Marke braucht eine Sekunde (Mond.ts: lageBei). Die Zeit kommt von der Uhr, nicht vom Zählen der Bilder.
const laeuft = ref(false);
let uhr: ReturnType<typeof setInterval> | undefined;
let ruhig = false;
function stoppen(): void {
  if (uhr !== undefined) clearInterval(uhr);
  uhr = undefined;
  laeuft.value = false;
}
function lauf(von: number, bis: number): void {
  stoppen();
  if (ruhig || bis <= von) {
    w.value = bis;
    return;
  }
  laeuft.value = true;
  const start = performance.now();
  const ende = dauerVon(von, bis);
  uhr = setInterval(() => {
    const ms = performance.now() - start;
    w.value = lageBei(ms, von, bis);
    if (ms >= ende) stoppen();
  }, 16);
}
function knopf(): void {
  if (laeuft.value) return stoppen();
  const von = norm(w.value);
  lauf(von, von + 360);
}
watch(
  () => props.abspielen,
  () => lauf(0, norm(props.winkel ?? 0) || 0),
);
onMounted(() => {
  ruhig = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
});
onBeforeUnmount(stoppen);

const wn = computed(() => norm(w.value));
const schritt = (d: number) => {
  stoppen();
  w.value = norm(Math.round(wn.value / SCHRITT) * SCHRITT + d * SCHRITT);
};
function regler(e: Event): void {
  stoppen();
  w.value = Number((e.target as HTMLInputElement).value);
}
function stellung(neu: number): void {
  stoppen();
  w.value = neu;
}

// ---- Draufsicht: die Erde in (0, 0), die viewBox umfasst alles
const R = 68;
const SONNE_ABSTAND = 175;
const s = computed(() => norm(props.sonne ?? 0));
const P = (a: number, r: number) => bahnPunkt(a, r);
const sonneP = computed(() => P(s.value, SONNE_ABSTAND));
const mond = computed(() => P(s.value + wn.value, R));
/** Der Name „Mond“ steht über dem Mond, in der unteren Hälfte darunter: Die Nummern der Marken stehen innen. */
const mondName = computed(() => {
  const m = mond.value;
  return { x: m.x, y: m.y > 0.3 * R ? m.y + 24 : m.y - 14 };
});
const marken = Array.from({ length: MARKEN }, (_, i) => {
  const p = P(markenWinkel(i), R);
  const t = P(markenWinkel(i), R - 19);
  return { i, x: p.x, y: p.y, tx: t.x, ty: t.y + 5 };
});
/** Fünf parallele Strahlen von der Sonne zur Erde; sie enden vor den Nummern der Marken. */
const strahlen = computed(() => {
  const d = { x: -sonneP.value.x / SONNE_ABSTAND, y: -sonneP.value.y / SONNE_ABSTAND };
  const q = { x: -d.y, y: d.x };
  return [-44, -22, 0, 22, 44].map((o) => ({
    x1: -d.x * (SONNE_ABSTAND - 36) + q.x * o,
    y1: -d.y * (SONNE_ABSTAND - 36) + q.y * o,
    x2: -d.x * (R + 34) + q.x * o,
    y2: -d.y * (R + 34) + q.y * o,
  }));
});
/** Der Name „Sonne“: unter der Sonne, wenn sie links oder rechts steht, rechts daneben, wenn sie oben oder unten steht, sonst außen. */
const sonneName = computed(() => {
  const p = sonneP.value;
  if (Math.abs(p.x) > 0.9 * SONNE_ABSTAND) return { x: p.x, y: p.y + 32, anker: "middle", x0: p.x - 24, x1: p.x + 24 };
  if (Math.abs(p.y) > 0.9 * SONNE_ABSTAND) return { x: p.x + 20, y: p.y + 5, anker: "start", x0: p.x, x1: p.x + 70 };
  const a = P(s.value, SONNE_ABSTAND + 40);
  return { x: a.x, y: a.y + 5, anker: "middle", x0: a.x - 24, x1: a.x + 24 };
});
const box = computed(() => {
  const xs = [-R - 30, R + 30, sonneP.value.x - 20, sonneP.value.x + 20, sonneName.value.x0, sonneName.value.x1];
  const ys = [-R - 30, R + 36, sonneP.value.y - 20, sonneP.value.y + 20, sonneName.value.y - 14, sonneName.value.y + 6];
  const x0 = Math.min(...xs);
  const y0 = Math.min(...ys);
  const x1 = Math.max(...xs);
  const y1 = Math.max(...ys) + (props.etikett ? 20 : 0);
  return { x0, y0, b: x1 - x0, h: y1 - y0 };
});
/** Drehung der Tagseite: Die helle Hälfte zeigt zur Sonne (SVG dreht im Uhrzeigersinn, die Winkel hier dagegen). */
const drehung = computed(() => -s.value);
/** Der Name der Phase an einer Marke; zwischen zwei Marken beide Namen. */
const phase = computed(() => {
  const n = wn.value / SCHRITT;
  if (Math.abs(n - Math.round(n)) < 0.06) return phasenName(wn.value);
  const vor = Math.floor(n);
  return `zwischen ${PHASENNAMEN[vor % MARKEN]} und ${PHASENNAMEN[(vor + 1) % MARKEN]}`;
});

// ---- Seitenansicht: die Höhe ist siebenmal so groß gezeichnet wie in Wirklichkeit
const HOEHENFAKTOR = 7;
const SW = 350;
const SX = 234;
const SR = 64;
const SY = 72;
const hoeheMm = (grad: number) => HOEHENFAKTOR * SR * Math.sin(rad(grad));
const lage = computed(() => {
  const g = hoeheGrad(wn.value, monate.value);
  return { x: SX - SR * Math.cos(rad(wn.value)), y: SY - hoeheMm(g), grad: g };
});
const bandBreite = hoeheMm(GRENZE);
const schleife = computed(() => {
  // die Bahn von der Seite: eine flache Schleife; ihre Lage hängt vom Monat ab
  const punkte: string[] = [];
  for (let a = 0; a <= 360; a += 10)
    punkte.push(`${(SX - SR * Math.cos(rad(a))).toFixed(1)} ${(SY - hoeheMm(hoeheGrad(a, monate.value))).toFixed(1)}`);
  return "M" + punkte.join("L");
});
const ergebnis = computed(() => finsternis(wn.value, monate.value));
const ergebnisText = computed(() => {
  const g = lage.value.grad;
  const wo =
    Math.abs(g) < 0.05
      ? "genau in der Erdbahnebene"
      : `${Math.abs(g).toFixed(1).replace(".", ",")}° ${g > 0 ? "über" : "unter"} der Erdbahnebene`;
  const was =
    ergebnis.value === "sonne"
      ? "Es gibt eine Sonnenfinsternis."
      : ergebnis.value === "mond"
        ? "Es gibt eine Mondfinsternis."
        : "Es gibt keine Finsternis.";
  return `Der Mond steht ${wo}. ${was}`;
});

const beschreibung = computed(() =>
  props.ansicht === "phasen"
    ? `${props.name}. ${props.ohneMond ? "" : `Der Mond steht ${tageSeit(wn.value).toFixed(1).replace(".", ",")} Tage nach Neumond auf der Bahn, ${phase.value}.`}`
    : `${props.name}. ${ergebnisText.value}`,
);
const seitenText = computed(
  () =>
    `Seitenansicht: links die Sonne, rechts die Erde, die Erdbahnebene als Linie, darum der Finsternis-Streifen. ${ergebnisText.value}`,
);
</script>

<template>
  <div class="mondbahn">
    <div class="zeile">
      <svg
        :viewBox="`${box.x0} ${box.y0} ${box.b} ${box.h}`"
        role="img"
        :aria-label="beschreibung"
        class="bild draufsicht"
      >
        <defs>
          <marker :id="'pf' + id" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M0 0L8 4L0 8Z" fill="currentColor" />
          </marker>
        </defs>
        <!-- Sonne mit Strahlen -->
        <circle :cx="sonneP.x" :cy="sonneP.y" r="15" class="hellflaeche" />
        <text :x="sonneName.x" :y="sonneName.y" :text-anchor="sonneName.anker" class="klein">Sonne</text>
        <line
          v-for="(l, i) in strahlen"
          :key="i"
          :x1="l.x1"
          :y1="l.y1"
          :x2="l.x2"
          :y2="l.y2"
          class="strahl"
          :marker-end="`url(#pf${id})`"
        />
        <!-- Bahn und Marken: Marke 1 liegt immer links, die Nummern laufen gegen den Uhrzeigersinn -->
        <circle cx="0" cy="0" :r="R" class="bahn" />
        <g v-if="zg('marken')">
          <g v-for="m in marken" :key="m.i">
            <circle :cx="m.x" :cy="m.y" r="3" class="marke" />
            <circle v-if="gewaehlt === m.i" :cx="m.x" :cy="m.y" r="8" class="gewaehlt" />
            <text :x="m.tx" :y="m.ty" text-anchor="middle" class="klein">{{ m.i + 1 }}</text>
          </g>
        </g>
        <g v-if="waehlbar">
          <circle
            v-for="m in marken"
            :key="'k' + m.i"
            :cx="m.x"
            :cy="m.y"
            r="14"
            class="tippflaeche"
            @click="emit('marke', m.i)"
          />
        </g>
        <!-- Erde: die Seite zur Sonne ist hell, die Nachtseite dunkel -->
        <circle v-if="ohneTagNacht" r="15" class="hellflaeche" />
        <g v-else :transform="`rotate(${drehung})`">
          <circle r="15" class="dunkel" />
          <path d="M0 -15A15 15 0 0 0 0 15Z" class="hellflaeche" />
        </g>
        <text x="0" y="33" text-anchor="middle" class="klein">Erde</text>
        <!-- Mond -->
        <circle v-if="!ohneMond && ohneTagNacht" :cx="mond.x" :cy="mond.y" r="9" class="hellflaeche" />
        <g v-else-if="!ohneMond" :transform="`translate(${mond.x} ${mond.y}) rotate(${drehung})`">
          <circle r="9" class="dunkel" />
          <path d="M0 -9A9 9 0 0 0 0 9Z" class="hellflaeche" />
        </g>
        <text v-if="!ohneMond" :x="mondName.x" :y="mondName.y" text-anchor="middle" class="klein">Mond</text>
        <text v-if="etikett" :x="box.x0 + box.b - 6" :y="box.y0 + box.h - 6" text-anchor="end" class="klein">
          {{ etikett }}
        </text>
      </svg>
      <figure v-if="zg('scheibe')" class="scheibenbox">
        <Mondscheibe :winkel="wn" :groesse="96" />
        <figcaption class="klein-text">So sieht die Erde den Mond</figcaption>
      </figure>
    </div>

    <svg
      v-if="ansicht === 'finsternis'"
      :viewBox="`0 0 ${SW} 150`"
      role="img"
      :aria-label="seitenText"
      class="bild seitlich"
    >
      <rect x="46" :y="SY - bandBreite" :width="SW - 52" :height="2 * bandBreite" class="streifen" />
      <line x1="46" :x2="SW - 6" :y1="SY" :y2="SY" class="ebene" />
      <text x="56" :y="SY - bandBreite - 6" class="klein">Erdbahnebene</text>
      <text x="56" :y="SY + bandBreite + 16" class="klein">Finsternis-Streifen</text>
      <circle cx="28" :cy="SY" r="14" class="hellflaeche" />
      <text x="28" :y="SY - 22" text-anchor="middle" class="klein">Sonne</text>
      <path :d="schleife" class="bahn" />
      <circle :cx="SX" :cy="SY" r="15" class="dunkel" />
      <path :d="`M${SX} ${SY - 15}A15 15 0 0 0 ${SX} ${SY + 15}Z`" class="hellflaeche" />
      <text :x="SX" :y="SY + 62" text-anchor="middle" class="klein">Erde</text>
      <g :transform="`translate(${lage.x} ${lage.y})`">
        <circle r="9" class="dunkel" />
        <path d="M0 -9A9 9 0 0 0 0 9Z" class="hellflaeche" />
      </g>
      <text :x="lage.x" :y="lage.y > SY ? lage.y + 24 : lage.y - 14" text-anchor="middle" class="klein">Mond</text>
    </svg>
    <p v-if="ansicht === 'finsternis'" class="klein-text">
      Unten die Seitenansicht. Die strichpunktierte Linie ist die Erdbahnebene: die flache Fläche, in der die Erde um
      die Sonne läuft. Die dünne Linie ist die Bahn des Monds. Liegt der Mond im hellen Finsternis-Streifen, ist er
      höchstens 1,5° über oder unter der Erdbahnebene. Nach oben und unten ist alles siebenmal so weit gezeichnet wie in
      Wirklichkeit, sonst sähe man den Unterschied kaum.
    </p>

    <p v-if="zg('angaben') && ansicht === 'phasen'" class="angabe">
      {{ phase }} · {{ tageSeit(wn).toFixed(1).replace(".", ",") }} Tage nach Neumond
    </p>
    <p v-if="zg('ergebnis') && ansicht === 'finsternis'" class="angabe ergebnis">{{ ergebnisText }}</p>

    <div class="regler">
      <label v-if="st('winkel')" class="breit">
        <span>Stellung des Monds auf der Bahn</span>
        <input type="range" min="0" max="355" step="5" :value="(Math.round(wn / 5) * 5) % 360" @input="regler" />
        <span class="enden" aria-hidden="true"><span>Neumond</span><span>einmal herum</span></span>
      </label>
      <div v-if="st('winkel')" class="knoepfe">
        <button type="button" @click="schritt(-1)">Eine Marke zurück</button>
        <button type="button" @click="schritt(1)">Eine Marke weiter</button>
        <button v-if="!ohneKnopf" type="button" @click="knopf">
          {{ laeuft ? "Anhalten" : "Mond laufen lassen" }}
        </button>
      </div>
      <fieldset v-if="st('stellung')" class="wahl">
        <legend>Stellung des Monds</legend>
        <label>
          <input type="radio" :name="'st' + id" :checked="wn === 0" @change="stellung(0)" />
          <span>Neumond</span>
        </label>
        <label>
          <input type="radio" :name="'st' + id" :checked="wn === 180" @change="stellung(180)" />
          <span>Vollmond</span>
        </label>
      </fieldset>
      <label v-if="st('monate')" class="breit">
        <span>Monate später: {{ monate }}</span>
        <input v-model.number="monate" type="range" min="0" max="12" step="1" />
        <span class="enden" aria-hidden="true"><span>0</span><span>12</span></span>
      </label>
    </div>
  </div>
</template>

<style scoped>
.mondbahn {
  display: grid;
  gap: 0.5rem;
  max-width: 40rem;
  color: var(--page-text);
}
.zeile {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: center;
}
.bild {
  width: 100%;
  height: auto;
  border: 1px solid var(--page-border);
  border-radius: 0.25rem;
  background: var(--page-surface);
  color: var(--page-text);
}
.draufsicht {
  flex: 1 1 18rem;
  min-width: 0;
  width: auto;
}
.scheibenbox {
  margin: 0 auto;
  display: grid;
  gap: 0.25rem;
  justify-items: center;
}
.klein {
  font-size: 14px;
  fill: currentColor;
  paint-order: stroke;
  stroke: var(--page-surface);
  stroke-width: 3px;
  stroke-linejoin: round;
}
.klein-text {
  margin: 0;
  font-size: 0.875rem;
  color: var(--page-muted);
}
.hellflaeche {
  fill: var(--page-surface);
  stroke: currentColor;
  stroke-width: 1.5;
}
/* kein Licht: Nachtseite, dunkle Mondhälfte (Legende: dunkel gefüllt) */
.dunkel {
  fill: currentColor;
  fill-opacity: 0.75;
  stroke: currentColor;
  stroke-width: 1.5;
}
.strahl {
  stroke: currentColor;
  stroke-width: 1.2;
}
/* Bahn: dünn durchgezogen, ohne Pfeil */
.bahn {
  fill: none;
  stroke: currentColor;
  stroke-width: 0.8;
}
.marke {
  fill: currentColor;
}
.gewaehlt {
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
}
.tippflaeche {
  fill: transparent;
  cursor: pointer;
}
/* Bezugsebene: strichpunktiert */
.ebene {
  stroke: currentColor;
  stroke-width: 1.2;
  stroke-dasharray: 10 3 2 3;
}
/* der Finsternis-Streifen: hell gefüllt */
.streifen {
  fill: currentColor;
  fill-opacity: 0.16;
  stroke: none;
}
.angabe {
  margin: 0;
}
/* Platz für drei Zeilen: Der Rahmen springt nicht, wenn der Satz kürzer oder länger wird. */
.ergebnis {
  min-height: 5.4em;
}
.regler {
  display: grid;
  gap: 0.5rem;
}
.regler label.breit {
  display: grid;
  gap: 0.25rem;
}
.regler input[type="range"] {
  min-height: 2.75rem;
  width: 100%;
}
.enden {
  display: flex;
  justify-content: space-between;
  font-size: 0.875rem;
  color: var(--page-muted);
}
.knoepfe {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.knoepfe button {
  min-height: 2.75rem;
  padding: 0 1rem;
  border: 1px solid var(--page-accent);
  border-radius: 0.25rem;
  background: var(--page-accent);
  color: var(--page-on-accent);
}
.wahl {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 1.5rem;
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
</style>
