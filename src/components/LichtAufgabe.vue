<script setup lang="ts">
// Aufgaben an der Lichtbox. Die Logik steht in LichtAufgabe.ts. Die Komponente ist nur die Eingabe der Aufgabe: sie zeigt
// die Zeichnung und sendet die Antwort mit `answer`; „Prüfen“, die Rückmeldung und „Neue Aufgabe“ kommen vom Explainer.
// Nach „Prüfen“ läuft der Strahl in Echtzeit (die Uhr ist `performance.now()`) und bleibt am Ende stehen.
import { computed, onBeforeUnmount, onMounted, ref, useId, watch } from "vue";
import LichtZeichnung from "./LichtZeichnung.vue";
import { beschreibung, bild, generate, params } from "./LichtAufgabe.ts";
import type { Answer } from "./LichtAufgabe.ts";

const props = defineProps<{
  /** Die Art der Aufgabe. */
  art:
    | "spiegel-drehen"
    | "spiegel-dreht"
    | "ausfall"
    | "spiegelkette"
    | "weg-waehlen"
    | "glasblock"
    | "total-strahlen"
    | "lichtleiter"
    | "stoffvergleich";
  /** Die Nummer der Aufgabe, die der Explainer gibt. */
  seed: number;
  /** Ob der Explainer die Antwort geprüft hat. */
  checked: boolean;
}>();
const emit = defineEmits<{ answer: [Answer | undefined] }>();

const task = computed(() => generate(props.seed, props));
// Eigene Namen je Aufgabe: zwei Aufgaben auf einer Seite teilen keine Gruppe und kein Feld
const id = useId();
/** Die Angaben der Zeichnung als Text für Bildschirmleser: dieselben Werte, die Sehende ablesen, ohne die Lösung. */
const angaben = computed(() => String(params(task.value, props, "de")["angaben"] ?? ""));
const antwort = ref<Answer | undefined>(undefined);
const text = ref("");
const gewaehlt = ref<string[]>([]);
const ms = ref<number | undefined>(undefined);

// Die Dauer, nach der jeder Strahl am Ziel ist: länger als der längste Weg (Weg höchstens 30 Rasterzeichen bei 8 je s).
const LAUFZEIT = 5000;
let uhr: ReturnType<typeof setInterval> | undefined;
let ruhig = false;
const stoppen = () => {
  if (uhr !== undefined) clearInterval(uhr);
  uhr = undefined;
};
watch(
  () => props.checked,
  (ja) => {
    stoppen();
    if (!ja) {
      ms.value = undefined;
      return;
    }
    if (ruhig) {
      ms.value = Infinity;
      return;
    }
    const start = performance.now();
    ms.value = 0;
    uhr = setInterval(() => {
      const t = performance.now() - start;
      if (t >= LAUFZEIT) {
        ms.value = Infinity;
        stoppen();
      } else ms.value = t;
    }, 16);
  },
);
watch(
  () => props.seed,
  () => {
    antwort.value = undefined;
    text.value = "";
    gewaehlt.value = [];
  },
);
onMounted(() => {
  ruhig = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
});
onBeforeUnmount(stoppen);

const zeichnung = computed(() => bild(task.value, antwort.value, ms.value));

// Regler mit Knöpfen: die Anzeige bleibt „noch nichts gewählt“, bis Lernende etwas einstellen
const regler = computed(() => task.value.regler ?? { min: 0, max: 1, name: "", einheit: "" });
const wert = computed(() =>
  typeof antwort.value === "number" ? antwort.value : Math.round((regler.value.min + regler.value.max) / 2),
);
function setze(n: number): void {
  const w = Math.min(regler.value.max, Math.max(regler.value.min, Math.round(n)));
  antwort.value = w;
  emit("answer", w);
}
const wertText = computed(() => {
  if (typeof antwort.value !== "number") return "noch nichts eingestellt";
  const n = antwort.value;
  if (task.value.art === "spiegel-drehen")
    return n === 0 ? "nicht gedreht" : `${Math.abs(n)}° ${n < 0 ? "gegen den Uhrzeigersinn" : "im Uhrzeigersinn"}`;
  return `${n}${regler.value.einheit}`;
});

function auswahl(a: string): void {
  antwort.value = a;
  emit("answer", a);
}
function mehrfach(b: string, an: boolean): void {
  const liste = an ? [...gewaehlt.value, b] : gewaehlt.value.filter((x) => x !== b);
  gewaehlt.value = liste;
  const a = [...liste].sort().join(",");
  antwort.value = a === "" ? undefined : a;
  emit("answer", antwort.value);
}
function eingabe(e: Event): void {
  text.value = (e.target as HTMLInputElement).value;
  // auch „40°“, „40 °“, „+40“ und das Minuszeichen U+2212 gelten als Zahl
  const n = Number(
    text.value
      .trim()
      .replace(/\s*°$/, "")
      .replace("\u2212", "-")
      .replace(/^\+/, "")
      .replace(",", "."),
  );
  antwort.value = text.value.trim() === "" || Number.isNaN(n) ? undefined : n;
  emit("answer", antwort.value);
}
</script>

<template>
  <div class="licht-aufgabe">
    <p>{{ task.frage }}</p>
    <p class="nur-vorlesen">{{ angaben }}</p>
    <LichtZeichnung :zeichnung="zeichnung" :beschreibung="beschreibung(task)" />
    <div v-if="task.eingabe === 'regler'" class="regler">
      <label :for="`${id}-regler`">
        {{ regler.name }}: <b>{{ wertText }}</b>
      </label>
      <div class="stell">
        <button type="button" :aria-label="`${regler.name}: einen Schritt kleiner`" @click="setze(wert - 1)">−</button>
        <input
          :id="`${id}-regler`"
          type="range"
          :min="regler.min"
          :max="regler.max"
          step="1"
          :value="wert"
          @input="setze(Number(($event.target as HTMLInputElement).value))"
        />
        <button type="button" :aria-label="`${regler.name}: einen Schritt größer`" @click="setze(wert + 1)">+</button>
      </div>
    </div>
    <label v-else-if="task.eingabe === 'zahl'" class="zahl">
      <span>Deine Antwort in {{ task.einheit === "°" ? "Grad" : task.einheit }}</span>
      <input type="text" inputmode="decimal" autocomplete="off" :value="text" @input="eingabe" />
    </label>
    <fieldset v-else-if="task.eingabe === 'wahl'" class="wahl">
      <legend>Deine Antwort</legend>
      <label v-for="o in task.optionen" :key="o.wert">
        <input type="radio" :name="`${id}-wahl`" :checked="antwort === o.wert" @change="auswahl(o.wert)" />
        <span>{{ o.text }}</span>
      </label>
    </fieldset>
    <fieldset v-else class="wahl">
      <legend>{{ task.legende ?? "Deine Antwort" }}</legend>
      <label v-for="o in task.optionen" :key="o.wert">
        <input
          type="checkbox"
          :checked="gewaehlt.includes(o.wert)"
          @change="mehrfach(o.wert, ($event.target as HTMLInputElement).checked)"
        />
        <span>{{ o.text }}</span>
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
.licht-aufgabe {
  display: grid;
  gap: 0.75rem;
  max-width: 40rem;
}
.regler {
  display: grid;
  gap: 0.25rem;
}
.stell {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.stell input {
  flex: 1;
  min-width: 0;
  min-height: 2.75rem;
}
.stell button {
  flex: none;
  min-width: 2.75rem;
  min-height: 2.75rem;
  border: 1px solid var(--page-accent);
  border-radius: 0.25rem;
  background: var(--page-accent);
  color: var(--page-on-accent);
  font-size: 1.25rem;
}
.wahl {
  display: grid;
  gap: 0.25rem;
  border: 1px solid var(--page-border);
  border-radius: 0.25rem;
  padding: 0.5rem 0.75rem;
}
.wahl label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 2.75rem;
}
.zahl {
  display: grid;
  gap: 0.25rem;
  max-width: 16rem;
}
.zahl input {
  min-height: 2.75rem;
}
</style>
