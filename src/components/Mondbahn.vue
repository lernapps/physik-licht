<script setup lang="ts">
// Die Mondbahn: Draufsicht auf Sonne, Erde und Mond, daneben der Mond, wie die Erde ihn sieht, und die Seitenansicht der
// geneigten Bahn für Finsternisse. Hell ist das leere Feld, dunkel ist schraffiert. Die Rechnung steht in Mond.ts, dieselbe,
// mit der MondAufgabe prüft. Was Lernende stellen dürfen, steht in `stellbar`.
import { computed, onBeforeUnmount, onMounted, ref, useId, watch } from "vue";
import Mondscheibe from "./Mondscheibe.vue";
import {
  MARKEN,
  SCHRITT,
  anteil,
  bahnPunkt,
  dauerVon,
  finsternis,
  hoeheGrad,
  lageBei,
  markenWinkel,
  norm,
  phasenName,
  tageSeit,
} from "./Mond.ts";
import { rad } from "./Licht.ts";

type Stell = "winkel" | "stellung" | "monate";
type Zeige = "marken" | "scheibe" | "angaben" | "sichtlinie" | "ergebnis";

const props = defineProps<{
  /** Was die Zeichnung zeigt, für Bildschirmleser. */
  name: string;
  /** phasen: Draufsicht mit der Scheibe; finsternis: Draufsicht und Seitenansicht der geneigten Bahn. */
  ansicht: "phasen" | "finsternis";
  /** Die Stellung des Monds in Grad: 0 Neumond, 90 erstes Viertel, 180 Vollmond. */
  winkel?: number;
  /** Monate nach einer Finsternis am Knoten (Seitenansicht). */
  monate?: number;
  /** Was Lernende ändern dürfen. winkel: Regler und Knöpfe; stellung: Neumond oder Vollmond; monate: Regler. */
  stellbar?: Stell[];
  /** Was sichtbar ist. */
  zeigen?: Zeige[];
  /** Die Beschriftung der acht Marken (Aufgaben nummerieren sie verschoben). Leer: keine Beschriftung. */
  markenNamen?: string[];
  /** Der Mond fehlt in der Zeichnung (Aufgaben lassen ihn weg, bis die Antwort da ist). */
  ohneMond?: boolean;
  /** Eine Zeile unter der Draufsicht, zum Beispiel „in 11 Tagen“. */
  etikett?: string;
  /** Die Unterschrift der Mondscheibe. */
  scheibenText?: string;
  /** Die Marken sind antippbar; `gewaehlt` ist die gewählte Marke (0 bis 7). */
  waehlbar?: boolean;
  gewaehlt?: number;
  /** Zählt hoch, wenn der Mond in Echtzeit von Neumond bis `winkel` laufen soll, zum Beispiel nach „Prüfen“. */
  abspielen?: number;
  /** Blendet den Knopf „Mond laufen lassen“ aus. */
  ohneKnopf?: boolean;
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

// ---- Draufsicht
const W = 320;
const CX = 190;
const CY = 100;
const R = 68;
const mond = computed(() => bahnPunkt(wn.value, R));
const marken = Array.from({ length: MARKEN }, (_, i) => {
  const p = bahnPunkt(markenWinkel(i), R);
  const t = bahnPunkt(markenWinkel(i), R + 19);
  return { i, x: CX + p.x, y: CY + p.y, tx: CX + t.x, ty: CY + t.y + 4 };
});
const strahlen = [-48, -24, 0, 24, 48].map((dy) => CY + dy);
const phase = computed(() => phasenName(wn.value));
const prozent = computed(() => Math.round(anteil(wn.value) * 100));

// ---- Seitenansicht: die Höhe ist fünfmal so groß gezeichnet wie in Wirklichkeit
const HOEHENFAKTOR = 5;
const SY = 70;
const hoeheMm = (grad: number) => HOEHENFAKTOR * R * Math.sin(rad(grad));
const lage = computed(() => {
  const g = hoeheGrad(wn.value, monate.value);
  return { x: CX - R * Math.cos(rad(wn.value)), y: SY - hoeheMm(g), grad: g };
});
const bandBreite = hoeheMm(1.5);
const schleife = computed(() => {
  // die Bahn von der Seite: eine flache Schleife; ihre Lage hängt vom Monat ab
  const punkte: string[] = [];
  for (let a = 0; a <= 360; a += 10)
    punkte.push(`${(CX - R * Math.cos(rad(a))).toFixed(1)} ${(SY - hoeheMm(hoeheGrad(a, monate.value))).toFixed(1)}`);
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
    ? `${props.name}. Der Mond steht ${tageSeit(wn.value).toFixed(1).replace(".", ",")} Tage nach Neumond auf der Bahn, ${phase.value}.`
    : `${props.name}. ${ergebnisText.value}`,
);
</script>

<template>
  <div class="mondbahn">
    <div class="zeile">
      <svg :viewBox="`0 0 ${W} 200`" role="img" :aria-label="beschreibung" class="bild draufsicht">
        <defs>
          <pattern :id="'sch' + id" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="4" class="linie" />
          </pattern>
          <marker :id="'pf' + id" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M0 0L8 4L0 8Z" fill="currentColor" />
          </marker>
        </defs>
        <!-- Sonne mit Strahlen -->
        <circle cx="24" :cy="CY" r="15" class="hellflaeche" />
        <text x="24" :y="CY + 31" text-anchor="middle" class="klein">Sonne</text>
        <line
          v-for="y in strahlen"
          :key="y"
          x1="46"
          :x2="CX - R - 28"
          :y1="y"
          :y2="y"
          class="strahl"
          :marker-end="`url(#pf${id})`"
        />
        <!-- Bahn und Marken -->
        <circle :cx="CX" :cy="CY" :r="R" class="bahn" />
        <g v-if="zg('marken')">
          <g v-for="m in marken" :key="m.i">
            <circle :cx="m.x" :cy="m.y" r="3" class="marke" />
            <circle v-if="gewaehlt === m.i" :cx="m.x" :cy="m.y" r="8" class="gewaehlt" />
            <text v-if="markenNamen && markenNamen[m.i]" :x="m.tx" :y="m.ty" text-anchor="middle" class="klein">
              {{ markenNamen[m.i] }}
            </text>
          </g>
        </g>
        <g v-if="waehlbar">
          <circle
            v-for="m in marken"
            :key="'k' + m.i"
            :cx="m.tx"
            :cy="m.ty - 4"
            r="14"
            class="tippflaeche"
            @click="emit('marke', m.i)"
          />
        </g>
        <!-- Erde: die Seite zur Sonne ist hell, die Nachtseite schraffiert -->
        <circle :cx="CX" :cy="CY" r="15" :fill="`url(#sch${id})`" class="kugel" />
        <path :d="`M${CX} ${CY - 15}A15 15 0 0 0 ${CX} ${CY + 15}Z`" class="hellflaeche" />
        <text :x="CX" :y="CY + 33" text-anchor="middle" class="klein">Erde</text>
        <!-- Sichtlinie und Mond -->
        <line
          v-if="zg('sichtlinie') && !ohneMond"
          :x1="CX"
          :y1="CY"
          :x2="CX + mond.x"
          :y2="CY + mond.y"
          class="sicht"
        />
        <g v-if="!ohneMond" :transform="`translate(${CX + mond.x} ${CY + mond.y})`">
          <circle r="9" :fill="`url(#sch${id})`" class="kugel" />
          <path d="M0 -9A9 9 0 0 0 0 9Z" class="hellflaeche" />
        </g>
        <text v-if="etikett" :x="W - 6" y="194" text-anchor="end" class="klein">{{ etikett }}</text>
      </svg>
      <figure v-if="zg('scheibe')" class="scheibenbox">
        <Mondscheibe :winkel="wn" :groesse="96" />
        <figcaption class="klein-text">{{ scheibenText || "So sieht die Erde den Mond" }}</figcaption>
      </figure>
    </div>

    <svg v-if="ansicht === 'finsternis'" :viewBox="`0 0 ${W} 140`" role="img" aria-hidden="true" class="bild seitlich">
      <defs>
        <pattern :id="'sch2' + id" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="4" class="linie" />
        </pattern>
      </defs>
      <circle cx="24" :cy="SY" r="15" class="hellflaeche" />
      <text x="24" :y="SY + 31" text-anchor="middle" class="klein">Sonne</text>
      <line x1="44" :x2="W - 6" :y1="SY" :y2="SY" class="ebene" />
      <line x1="44" :x2="W - 6" :y1="SY - bandBreite" :y2="SY - bandBreite" class="band" />
      <line x1="44" :x2="W - 6" :y1="SY + bandBreite" :y2="SY + bandBreite" class="band" />
      <path :d="schleife" class="bahn flach" />
      <circle :cx="CX" :cy="SY" r="15" :fill="`url(#sch2${id})`" class="kugel" />
      <path :d="`M${CX} ${SY - 15}A15 15 0 0 0 ${CX} ${SY + 15}Z`" class="hellflaeche" />
      <text :x="CX" :y="SY + 50" text-anchor="middle" class="klein">Erde</text>
      <g :transform="`translate(${lage.x} ${lage.y})`">
        <circle r="9" :fill="`url(#sch2${id})`" class="kugel" />
        <path d="M0 -9A9 9 0 0 0 0 9Z" class="hellflaeche" />
      </g>
    </svg>
    <p v-if="ansicht === 'finsternis'" class="klein-text">
      Unten die Seitenansicht. Die gestrichelte Linie ist die Erdbahnebene: die flache Fläche, in der die Erde um die
      Sonne läuft. Zwischen den gepunkteten Linien liegt der Mond „in der Linie“. Nach oben und unten ist alles fünfmal
      so weit gezeichnet wie in Wirklichkeit, sonst sähe man den Unterschied kaum.
    </p>

    <p v-if="zg('angaben') && ansicht === 'phasen'" class="angabe">
      {{ phase }} · {{ prozent }} % der Scheibe hell · {{ tageSeit(wn).toFixed(1).replace(".", ",") }} Tage nach Neumond
    </p>
    <p v-if="zg('ergebnis') && ansicht === 'finsternis'" class="angabe ergebnis">{{ ergebnisText }}</p>

    <div class="regler">
      <label v-if="st('winkel')" class="breit">
        <span>Stellung des Monds auf der Bahn</span>
        <input type="range" min="0" max="355" step="5" :value="(Math.round(wn / 5) * 5) % 360" @input="regler" />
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
}
.klein-text {
  margin: 0;
  font-size: 0.875rem;
  color: var(--page-muted);
}
.linie {
  stroke: currentColor;
  stroke-width: 1;
}
.hellflaeche {
  fill: var(--page-surface);
  stroke: currentColor;
  stroke-width: 1.5;
}
.kugel {
  stroke: currentColor;
  stroke-width: 1.5;
}
.strahl {
  stroke: currentColor;
  stroke-width: 1.2;
}
.bahn {
  fill: none;
  stroke: currentColor;
  stroke-width: 1;
  stroke-dasharray: 5 4;
}
.bahn.flach {
  opacity: 0.7;
  stroke-dasharray: 2 3;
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
.sicht {
  stroke: currentColor;
  stroke-width: 1;
  stroke-dasharray: 1 3;
}
.ebene {
  stroke: currentColor;
  stroke-width: 1.2;
  stroke-dasharray: 6 4;
}
.band {
  stroke: currentColor;
  stroke-width: 1;
  stroke-dasharray: 1 3;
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
