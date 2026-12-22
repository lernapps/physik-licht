<script setup lang="ts">
// Aufgaben zur Mondbahn und zu Finsternissen. Die Logik steht in MondAufgabe.ts. Die Komponente ist nur die Eingabe der
// Aufgabe: sie zeigt die Zeichnung und sendet die Antwort mit `answer`; „Prüfen“, die Rückmeldung und „Neue Aufgabe“
// kommen vom Explainer. Nach „Prüfen“ läuft bei „marke“ der Mond in Echtzeit auf die gewählte Marke. Erst nach einer
// richtigen Antwort zeigt die Zeichnung die Lösung (Finsternis-Streifen, Weg des Kernschattens, Nachtseite). Die Eingabe
// bleibt offen: Nach einer falschen Antwort geht ein zweiter Versuch.
import { computed, ref, useId, watch } from "vue";
import Mondbahn from "./Mondbahn.vue";
import Mondscheibe from "./Mondscheibe.vue";
import Mondschatten from "./Mondschatten.vue";
import { BUCHSTABEN, WAHL_TEXT, check, generate, params, winkelVonNummer } from "./MondAufgabe.ts";
import type { Answer, FinsternisWahl } from "./MondAufgabe.ts";
import { GRENZE, MARKEN } from "./Mond.ts";

const props = defineProps<{
  /** Die Art der Aufgabe. */
  art: "marke" | "scheibe" | "tage" | "finsternis" | "sonnenort" | "mondort";
  /** Die Frage über der Zeichnung. */
  frage: string;
  /** Die Nummer der Aufgabe, die der Explainer gibt. */
  seed: number;
  /** Ob der Explainer die Antwort geprüft hat. */
  checked: boolean;
}>();
const emit = defineEmits<{ answer: [Answer | undefined] }>();

const gruppe = useId();
const task = computed(() => generate(props.seed, props));
/** Die Angaben der Zeichnung als Text für Bildschirmleser: dieselben Werte, die Sehende ablesen. */
const angaben = computed(() => String(params(task.value, props, "de")["angaben"] ?? ""));
const wahl = ref<Answer | undefined>(undefined);
const menge = ref<string[]>([]);
const je = ref<(FinsternisWahl | undefined)[]>([undefined, undefined, undefined, undefined]);
const abspielen = ref(0);

function zuruecksetzen(): void {
  wahl.value = undefined;
  menge.value = [];
  je.value = [undefined, undefined, undefined, undefined];
  abspielen.value = 0;
  emit("answer", undefined);
}
watch(() => props.seed, zuruecksetzen);

const antwort = computed<Answer | undefined>(() => {
  switch (task.value.eingabe) {
    case "je":
      // auch halb ausgefüllt senden: Die Rückmeldung sagt dann, dass noch etwas fehlt
      return je.value.every((x) => x === undefined) ? undefined : je.value.map((x) => x ?? "?").join("-");
    case "mehrfach":
      return menge.value.length === 0
        ? undefined
        : menge.value.includes("keine")
          ? "keine"
          : [...menge.value].sort().join(",");
    default:
      return wahl.value;
  }
});
const loest = computed(() => props.checked && antwort.value !== undefined && check(task.value, antwort.value));
watch(
  () => props.checked,
  (ja) => {
    if (ja && props.art === "marke" && wahl.value !== undefined) abspielen.value += 1;
  },
);
const sende = () => emit("answer", antwort.value);
const auswahl = (a: Answer) => {
  wahl.value = a;
  sende();
};
function haken(w: string, an: boolean): void {
  const rest = menge.value.filter((x) => x !== w && x !== "keine");
  menge.value = an ? (w === "keine" ? ["keine"] : [...rest, w]) : rest;
  sende();
}
function setzeJe(i: number, k: FinsternisWahl): void {
  je.value = je.value.map((x, j) => (j === i ? k : x));
  sende();
}

/** Bei „marke“: die Stellung der gewählten Marke; der Mond erscheint erst nach „Prüfen“. */
const gewaehlteNummer = computed(() => (typeof wahl.value === "number" ? wahl.value : undefined));
const bahnWinkel = computed(() =>
  props.art === "marke" ? winkelVonNummer(task.value.sonne, gewaehlteNummer.value ?? 1) : task.value.winkel,
);
const mondDa = computed(() => props.art !== "marke" || (props.checked && wahl.value !== undefined));
const marken = Array.from({ length: MARKEN }, (_, i) => i + 1);
const klick = (i: number) => auswahl(i + 1);

// Finsternis: vier Streifen, je 80 hoch; 1° sind 7,8 Bildpunkte nach oben, siebenmal so hoch wie in Wirklichkeit,
// wie in der Seitenansicht der Mondbahn (Mondbahn.vue: HOEHENFAKTOR 7, Bahnradius 64)
const STREIFEN_H = 80;
const GRAD = (7 * 64 * Math.PI) / 180;
const streifen = computed(() =>
  task.value.stellungen.map((st, i) => {
    const y0 = i * STREIFEN_H;
    const sy = y0 + 40;
    const mx = st.lage === "neu" ? 118 : 290;
    const my = sy - st.hoehe * GRAD;
    const text = `Mond ${st.hoehe === 0 ? "in der Ebene" : `${String(Math.abs(st.hoehe)).replace(".", ",")}° ${st.hoehe > 0 ? "darüber" : "darunter"}`}`;
    // der Text steht auf der anderen Seite der Erdbahnebene als der Mond; beim Vollmond bündig am rechten Rand
    const tx = st.lage === "neu" ? mx : 346;
    const anker = st.lage === "neu" ? "middle" : "end";
    return { ...st, y0, sy, mx, my, text, tx, anker, ty: st.hoehe > 0 ? sy + 28 : sy - 16 };
  }),
);
const WAHLEN: FinsternisWahl[] = ["S", "M", "K"];
</script>

<template>
  <div class="mond-aufgabe">
    <p>{{ frage }}</p>
    <p class="nur-vorlesen">{{ angaben }}</p>

    <figure v-if="art === 'marke'" class="ziel">
      <Mondscheibe :winkel="task.winkel" :groesse="96" />
      <figcaption>So sieht die Erde den Mond</figcaption>
    </figure>

    <Mondbahn
      v-if="art === 'marke' || art === 'scheibe' || art === 'tage'"
      name="Die Mondbahn von oben: die Sonne auf einer Seite, die Erde in der Mitte, acht Marken mit Nummern auf der Bahn"
      ansicht="phasen"
      :winkel="bahnWinkel"
      :sonne="task.sonne"
      :zeigen="art === 'tage' ? ['marken', 'scheibe'] : ['marken']"
      :ohne-mond="!mondDa"
      :etikett="task.etikett"
      :waehlbar="art === 'marke'"
      :gewaehlt="art === 'marke' && gewaehlteNummer !== undefined ? gewaehlteNummer - 1 : -1"
      :abspielen="abspielen"
      :ohne-knopf="true"
      :ohne-tag-nacht="true"
      @marke="klick"
    />
    <svg
      v-else-if="art === 'finsternis'"
      :viewBox="`0 0 350 ${4 * STREIFEN_H}`"
      role="img"
      aria-label="Vier Stellungen A bis D von der Seite: Sonne, Erde und Mond mit der Erdbahnebene"
      class="bild"
    >
      <g v-for="st in streifen" :key="st.name">
        <line v-if="st.y0 > 0" x1="0" :x2="350" :y1="st.y0" :y2="st.y0" class="trenner" />
        <rect v-if="loest" x="44" :y="st.sy - GRENZE * GRAD" width="300" :height="2 * GRENZE * GRAD" class="streifen" />
        <line x1="44" x2="344" :y1="st.sy" :y2="st.sy" class="ebene" />
        <text x="2" :y="st.sy + 6" class="name">{{ st.name }}</text>
        <circle cx="28" :cy="st.sy" r="9" class="hell" />
        <text x="28" :y="st.sy + 28" text-anchor="middle" class="klein">Sonne</text>
        <circle cx="198" :cy="st.sy" r="10" class="dunkel" />
        <path :d="`M198 ${st.sy - 10}A10 10 0 0 0 198 ${st.sy + 10}Z`" class="hell" />
        <text x="198" :y="st.sy + 28" text-anchor="middle" class="klein">Erde</text>
        <circle :cx="st.mx" :cy="st.my" r="5" class="dunkel" />
        <path :d="`M${st.mx} ${st.my - 5}A5 5 0 0 0 ${st.mx} ${st.my + 5}Z`" class="hell" />
        <text :x="st.tx" :y="st.ty" :text-anchor="st.anker" class="klein">{{ st.text }}</text>
      </g>
    </svg>
    <p v-if="art === 'finsternis'" class="hinweis">
      Strichpunktiert: die Erdbahnebene. Nach oben und unten ist alles siebenmal so weit gezeichnet wie in Wirklichkeit.
    </p>
    <Mondschatten
      v-else-if="art === 'sonnenort'"
      name="Die Erdscheibe von der Sonne aus gesehen, mit Kernschatten und Halbschatten des Monds, dem Ort des Kernschattens danach und vier Orten"
      ansicht="sonne"
      :schatten-x="task.schatten.x"
      :schatten-y="task.schatten.y"
      :danach-x="task.danach.x"
      :danach-y="task.danach.y"
      :weg="loest"
      :orte="task.punkte"
    />
    <Mondschatten
      v-else-if="art === 'mondort'"
      name="Die Erde von oben mit vier Orten am Rand, die Sonne auf einer Seite, der Mond auf der anderen"
      ansicht="mond"
      :sonne="task.sonne"
      :ohne-nacht="!loest"
      :orte="task.punkte"
    />

    <fieldset v-if="task.eingabe === 'marke'" class="wahl reihe">
      <legend>Auf welche Marke gehört der Mond?</legend>
      <label v-for="n in marken" :key="n">
        <input type="radio" :name="gruppe" :checked="wahl === n" @change="auswahl(n)" />
        <span>Marke {{ n }}</span>
      </label>
    </fieldset>
    <fieldset v-else-if="task.eingabe === 'scheibe'" class="wahl scheiben">
      <legend>Welche Scheibe sieht die Erde?</legend>
      <label v-for="o in task.optionen" :key="o.wert" class="scheibe">
        <input type="radio" :name="gruppe" :checked="wahl === o.wert" @change="auswahl(o.wert)" />
        <Mondscheibe :winkel="o.winkel" :groesse="72" />
      </label>
    </fieldset>
    <div v-else-if="task.eingabe === 'je'" class="je">
      <fieldset v-for="(b, i) in BUCHSTABEN" :key="b" class="wahl reihe">
        <legend>Stellung {{ b }}</legend>
        <label v-for="k in WAHLEN" :key="k">
          <input type="radio" :name="gruppe + b" :checked="je[i] === k" @change="setzeJe(i, k)" />
          <span>{{ WAHL_TEXT[k] }}</span>
        </label>
      </fieldset>
    </div>
    <fieldset v-else-if="task.eingabe === 'mehrfach'" class="wahl reihe">
      <legend>Wo wird es ganz dunkel?</legend>
      <label v-for="o in task.optionen" :key="o.wert">
        <input
          type="checkbox"
          :checked="menge.includes(o.wert)"
          @change="haken(o.wert, ($event.target as HTMLInputElement).checked)"
        />
        <span>{{ o.text }}</span>
      </label>
      <label>
        <input
          type="checkbox"
          :checked="menge.includes('keine')"
          @change="haken('keine', ($event.target as HTMLInputElement).checked)"
        />
        <span>an keinem Ort</span>
      </label>
    </fieldset>
    <fieldset v-else class="wahl reihe">
      <legend>Die Zahl der Orte</legend>
      <label v-for="n in 5" :key="n">
        <input type="radio" :name="gruppe" :checked="wahl === n - 1" @change="auswahl(n - 1)" />
        <span>{{ n - 1 }}</span>
      </label>
    </fieldset>
  </div>
</template>

<style scoped>
.nur-vorlesen {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  clip-path: inset(50%);
  white-space: nowrap;
}
.mond-aufgabe {
  display: grid;
  gap: 0.75rem;
  color: var(--page-text);
}
.mond-aufgabe p {
  margin: 0;
}
.ziel {
  margin: 0;
  display: flex;
  align-items: center;
  gap: 0.75rem;
}
.bild {
  width: 100%;
  max-width: 40rem;
  height: auto;
  border: 1px solid var(--page-border);
  border-radius: 0.25rem;
  background: var(--page-surface);
  color: var(--page-text);
}
.trenner {
  stroke: var(--page-border);
  stroke-width: 1;
}
.ebene {
  stroke: currentColor;
  stroke-width: 1.2;
  stroke-dasharray: 10 3 2 3;
}
.streifen {
  fill: currentColor;
  fill-opacity: 0.16;
}
.hell {
  fill: var(--page-surface);
  stroke: currentColor;
  stroke-width: 1.2;
}
.dunkel {
  fill: currentColor;
  fill-opacity: 0.75;
  stroke: currentColor;
  stroke-width: 1.2;
}
.klein {
  /* 13,5 in einer viewBox von 350 sind bei 300 px Bildbreite 11,6 px */
  font-size: 13.5px;
  fill: currentColor;
  paint-order: stroke;
  stroke: var(--page-surface);
  stroke-width: 3px;
  stroke-linejoin: round;
}
.name {
  font-size: 16px;
  font-weight: 700;
  fill: currentColor;
}
.hinweis {
  font-size: 0.875rem;
  color: var(--page-muted);
}
.je {
  display: grid;
  gap: 0.5rem;
}
/* drei lange Wörter: umbrechen statt in enge Spalten */
.je .wahl.reihe {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1rem;
}
.je .wahl label {
  white-space: nowrap;
}
.wahl {
  display: grid;
  gap: 0.25rem;
  border: 1px solid var(--page-border);
  border-radius: 0.25rem;
  padding: 0.5rem 0.75rem;
}
.wahl.reihe {
  grid-template-columns: repeat(auto-fit, minmax(6.5rem, 1fr));
}
.wahl.scheiben {
  grid-template-columns: repeat(auto-fit, minmax(5.5rem, 1fr));
}
.wahl label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 2.75rem;
}
.wahl label.scheibe {
  flex-direction: column;
  justify-content: center;
  padding: 0.25rem;
}
</style>
