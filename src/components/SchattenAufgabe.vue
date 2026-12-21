<script setup lang="ts">
// Aufgaben an der Schattenbox. Die Logik steht in SchattenAufgabe.ts. Die Komponente ist nur die Eingabe der Aufgabe:
// sie zeigt die Zeichnung und sendet die Antwort mit `answer`; „Prüfen“, die Rückmeldung und „Neue Aufgabe“ kommen vom
// Explainer. Nach „Prüfen“ läuft bei richtiger Antwort der Vorgang in Echtzeit ab und bleibt stehen; bei falscher
// Antwort zeigt die Zeichnung die Lösung nicht.
import { computed, ref, useId, watch } from "vue";
import Schattenbox from "./Schattenbox.vue";
import { check, generate, params } from "./SchattenAufgabe.ts";
import type { Answer } from "./SchattenAufgabe.ts";
import type { BoxProps } from "./Schatten.ts";

const props = defineProps<{
  /** Die Art der Aufgabe. */
  art: "fleck" | "lampe" | "ausrichten" | "weg" | "augen" | "punkte" | "aenderung" | "blickpunkte" | "nebel";
  /** Die Frage über der Zeichnung. */
  frage: string;
  /** Die Nummer der Aufgabe, die der Explainer gibt. */
  seed: number;
  /** Ob der Explainer die Antwort geprüft hat. */
  checked: boolean;
}>();
const emit = defineEmits<{ answer: [Answer | undefined] }>();

/** Die Props der Zeichnung ohne die nicht gesetzten Werte. */
const rein = (b: BoxProps): { name: string; art: BoxProps["art"] } =>
  Object.fromEntries(Object.entries(b).filter(([, w]) => w !== undefined)) as { name: string; art: BoxProps["art"] };

const gruppe = useId();
/** Die Angaben der Zeichnung als Text für Bildschirmleser: dieselben Werte, die Sehende ablesen. */
const angaben = computed(() => String(params(task.value, props, "de")["angaben"] ?? ""));
const task = computed(() => generate(props.seed, props));
const wahl = ref<string | undefined>(undefined);
const menge = ref<string[]>([]);
const hoehe = ref(6);
const beruehrt = ref(false);
const drei = ref<(string | undefined)[]>([undefined, undefined, undefined]);
const abspielen = ref(0);

function zuruecksetzen(): void {
  wahl.value = undefined;
  menge.value = [];
  hoehe.value = 6;
  beruehrt.value = false;
  drei.value = [undefined, undefined, undefined];
  abspielen.value = 0;
  emit("answer", undefined);
}
watch(() => props.seed, zuruecksetzen);

/** Die aktuelle Antwort der Lernenden, oder `undefined`. */
const antwort = computed<Answer | undefined>(() => {
  switch (task.value.eingabe) {
    case "regler":
      return beruehrt.value ? hoehe.value : undefined;
    case "mehrfach":
      return menge.value.length === 0
        ? undefined
        : menge.value.includes("keine")
          ? "keine"
          : [...menge.value].sort().join(",");
    case "drei":
      return drei.value.every((x) => x !== undefined) ? drei.value.join("-") : undefined;
    default:
      return wahl.value;
  }
});
const loest = computed(() => props.checked && antwort.value !== undefined && check(task.value, antwort.value));
// nach „Prüfen“ läuft der Vorgang in Echtzeit ab: bei richtiger Antwort die Lösung, beim Fleck auch der gewählte Weg
watch(
  () => props.checked,
  (ja) => {
    if (ja && (loest.value || (props.art === "fleck" && antwort.value !== undefined))) abspielen.value += 1;
  },
);

const sende = () => emit("answer", antwort.value);
function waehle(w: string): void {
  wahl.value = w;
  sende();
}
function haken(w: string, an: boolean): void {
  const rest = menge.value.filter((x) => x !== w && x !== "keine");
  menge.value = an ? (w === "keine" ? ["keine"] : [...rest, w]) : rest;
  sende();
}
function stelle(h: number): void {
  hoehe.value = h;
  beruehrt.value = true;
  sende();
}
function ordne(i: number, k: string): void {
  drei.value = drei.value.map((x, j) => (j === i ? k : x));
  sende();
}

/** Die Zeichnung: vor „Prüfen“ offen; danach, wenn es richtig war, mit dem Vorgang. */
const box = computed<BoxProps>(() => {
  const b = task.value.boxen[0] as BoxProps;
  if (props.art === "ausrichten") {
    const mit = { ...b, loch2Y: hoehe.value };
    return loest.value ? { ...mit, ...task.value.danach, loch2Y: hoehe.value } : mit;
  }
  if (props.art === "lampe") {
    const mit = { ...b, lampeY: hoehe.value };
    return loest.value ? { ...mit, ...task.value.danach, lampeY: hoehe.value } : mit;
  }
  if (loest.value) return { ...b, ...task.value.danach };
  // Vorhersage: gestrichelt steht, wohin Lampen oder Schirm rücken, was dann geschieht, zeigt erst „Prüfen“
  if (props.art === "aenderung") return { ...b, ...task.value.danach, zeigen: [...(b.zeigen ?? []), "wohin"] };
  if (props.art === "fleck" && props.checked && wahl.value !== undefined) {
    const marken = b.marken ?? [];
    return { ...b, zeigen: ["eigener", "namen"], tipp: marken[wahl.value.charCodeAt(0) - 65] };
  }
  return b;
});
const mehrName = computed(() =>
  props.art === "augen"
    ? "Welche Augen sehen den Ball?"
    : props.art === "nebel"
      ? "Welche Marken siehst du leuchten?"
      : "Von welchen Beobachtern aus siehst du den Lichtfleck?",
);
</script>

<template>
  <div class="schatten-aufgabe">
    <p v-if="task.lage">{{ task.lage }}</p>
    <p>{{ frage }}</p>
    <p class="nur-vorlesen">{{ angaben }}</p>
    <template v-if="task.eingabe === 'bilder'">
      <div v-for="(b, i) in task.boxen" :key="i" class="bild">
        <label class="wahlzeile">
          <input type="radio" :name="gruppe" :checked="wahl === String(i + 1)" @change="waehle(String(i + 1))" />
          <span>Bild {{ i + 1 }}</span>
        </label>
        <Schattenbox v-bind="rein(b)" />
      </div>
    </template>
    <Schattenbox v-else v-bind="rein(box)" :abspielen="abspielen" />
    <fieldset v-if="task.eingabe === 'wahl'" class="wahl" :class="{ reihe: art === 'fleck' }">
      <legend>Deine Antwort</legend>
      <label v-for="o in task.optionen" :key="o.wert" class="wahlzeile">
        <input type="radio" :name="gruppe" :checked="wahl === o.wert" @change="waehle(o.wert)" />
        <span>{{ o.text }}</span>
      </label>
    </fieldset>
    <fieldset v-else-if="task.eingabe === 'mehrfach'" class="wahl reihe">
      <legend>{{ mehrName }}</legend>
      <label v-for="o in task.optionen" :key="o.wert" class="wahlzeile">
        <input
          type="checkbox"
          :checked="menge.includes(o.wert)"
          @change="haken(o.wert, ($event.target as HTMLInputElement).checked)"
        />
        <span>{{ o.text }}</span>
      </label>
    </fieldset>
    <label v-else-if="task.eingabe === 'regler'" class="regler">
      <span
        >{{ art === "lampe" ? "Höhe der Lampe" : "Höhe des Lochs in Blende 2" }}: <b>{{ hoehe }}</b> cm</span
      >
      <input
        type="range"
        min="1"
        max="12"
        step="1"
        :value="hoehe"
        @input="stelle(Number(($event.target as HTMLInputElement).value))"
      />
    </label>
    <div v-else-if="task.eingabe === 'drei'" class="drei">
      <fieldset v-for="(buch, i) in ['A', 'B', 'C']" :key="buch" class="wahl reihe">
        <legend>Punkt {{ buch }}</legend>
        <label v-for="o in task.optionen" :key="o.wert" class="wahlzeile">
          <input type="radio" :name="gruppe + buch" :checked="drei[i] === o.wert" @change="ordne(i, o.wert)" />
          <span>{{ o.text }}</span>
        </label>
      </fieldset>
    </div>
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
.schatten-aufgabe {
  display: grid;
  gap: 0.75rem;
}
.bild {
  display: grid;
  gap: 0.25rem;
}
.wahl {
  display: grid;
  gap: 0.25rem;
  border: 1px solid var(--page-border);
  border-radius: 0.25rem;
  padding: 0.5rem 0.75rem;
}
.wahl.reihe {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 1rem;
}
.drei {
  display: grid;
  gap: 0.5rem;
}
.wahlzeile {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 2.75rem;
}
.wahlzeile input {
  width: 1.5rem;
  height: 1.5rem;
}
.regler {
  display: grid;
  gap: 0.25rem;
  max-width: 24rem;
}
.regler input {
  min-height: 2.75rem;
}
</style>
