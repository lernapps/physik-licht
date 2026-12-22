<script setup lang="ts">
// Aufgaben an der Linsenbox. Die Logik steht in LinsenAufgabe.ts. Die Komponente ist nur die Eingabe der Aufgabe: sie
// zeigt die Linsenbox (bei zwei Augen zwei) und sendet die Antwort mit `answer`; „Prüfen“, die Rückmeldung und „Neue
// Aufgabe“ kommen vom Explainer. Nach „Prüfen“ läuft das Licht in Echtzeit, und das Ergebnis bleibt stehen. Nach einer
// falschen Antwort bleibt alles bedienbar: ein zweiter Versuch geht.
import { computed, ref, useId, watch } from "vue";
import Linsenbox from "./Linsenbox.vue";
import { anzeigen, check, generate, params } from "./LinsenAufgabe.ts";
import type { Answer } from "./LinsenAufgabe.ts";

const props = defineProps<{
  /** Die Art der Aufgabe. */
  art: "schirm" | "bild" | "strahl" | "abdecken" | "naeher" | "bildpunkt" | "brille" | "nah" | "bildhoehe";
  /** Die Frage über der Zeichnung. */
  frage: string;
  /** Die Nummer der Aufgabe, die der Explainer gibt. */
  seed: number;
  /** Ob der Explainer die Antwort geprüft hat. */
  checked: boolean;
}>();
const emit = defineEmits<{ answer: [Answer | undefined] }>();

const gruppe = `linsen-${useId()}`;
const task = computed(() => generate(props.seed, props));
/** Die Angaben der Zeichnung als Text für Bildschirmleser: dieselben Werte, die Sehende ablesen, ohne die Lösung. */
const angaben = computed(() => String(params(task.value, props, "de")["angaben"] ?? ""));
const antwort = ref<Answer | undefined>(undefined);
/** Bei zwei Teilen: die Wahl je Teil. */
const teilWahl = ref<string[]>([]);
// eine neue Aufgabe beginnt ohne Antwort; auch der Explainer vergisst die Antwort der vorigen Aufgabe
watch(
  () => props.seed,
  () => {
    antwort.value = undefined;
    teilWahl.value = [];
    emit("answer", undefined);
  },
);
const boxen = computed(() => anzeigen(task.value, antwort.value, props.checked));
/** Das Licht läuft nur nach einer richtigen Antwort; nach einer falschen verrät die Zeichnung nichts. */
const richtig = computed(() => props.checked && antwort.value !== undefined && check(task.value, antwort.value));
const wirdGestellt = computed(() => task.value.eingabe === "regler");

function stell(key: string, wert: number | string): void {
  // Regler: die Zahl ist die Antwort; Abdecken und Brille sind in diesen Aufgaben nicht stellbar
  if (!wirdGestellt.value || typeof wert !== "number") return;
  if (key !== "schirm" && key !== "fe") return;
  antwort.value = wert;
  emit("answer", wert);
}
const wahl = (w: string) => {
  antwort.value = w;
  emit("answer", w);
};
function wahlTeil(i: number, w: string): void {
  const neu = [...teilWahl.value];
  neu[i] = w;
  teilWahl.value = neu;
  const fertig = task.value.teile.every((_, k) => neu[k] !== undefined);
  antwort.value = fertig ? neu.join(",") : undefined;
  emit("answer", antwort.value);
}
</script>

<template>
  <div class="linsen-aufgabe">
    <p>{{ frage }}</p>
    <p class="nur-vorlesen">{{ angaben }}</p>
    <div v-for="(a, i) in boxen" :key="i" class="box">
      <p v-if="task.titel[i]" class="titel">{{ task.titel[i] }}</p>
      <Linsenbox
        :name="`Seitenansicht mit optischer Achse, Kästchen als Skala${task.titel[i] ? ': ' + task.titel[i] : ''}`"
        v-bind="a"
        :ergebnis="richtig"
        @stell="stell"
      />
    </div>
    <fieldset v-if="task.eingabe === 'wahl'" class="wahl">
      <legend>Deine Antwort</legend>
      <label v-for="o in task.optionen" :key="o.wert">
        <input type="radio" :name="gruppe" :checked="antwort === o.wert" @change="wahl(o.wert)" />
        <span>{{ o.text }}</span>
      </label>
    </fieldset>
    <template v-if="task.eingabe === 'teile'">
      <fieldset v-for="(t, i) in task.teile" :key="t.name" class="wahl">
        <legend>Deine Antwort für {{ t.name }}</legend>
        <label v-for="o in t.optionen" :key="o.wert">
          <input
            type="radio"
            :name="`${gruppe}-${i}`"
            :checked="teilWahl[i] === o.wert"
            @change="wahlTeil(i, o.wert)"
          />
          <span>{{ o.text }}</span>
        </label>
      </fieldset>
    </template>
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
.linsen-aufgabe {
  display: grid;
  gap: 0.75rem;
}
.box {
  display: grid;
  gap: 0.25rem;
}
.titel {
  margin: 0;
  font-weight: bold;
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
</style>
