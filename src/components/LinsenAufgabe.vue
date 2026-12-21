<script setup lang="ts">
// Aufgaben an der Linsenbox. Die Logik steht in LinsenAufgabe.ts. Die Komponente ist nur die Eingabe der Aufgabe: sie
// zeigt die Linsenbox und sendet die Antwort mit `answer`; „Prüfen“, die Rückmeldung und „Neue Aufgabe“ kommen vom
// Explainer. Nach „Prüfen“ läuft das Licht in Echtzeit, und das Ergebnis bleibt stehen.
import { computed, ref, useId, watch } from "vue";
import Linsenbox from "./Linsenbox.vue";
import { anzeigeNach, anzeigeVor, generate } from "./LinsenAufgabe.ts";
import type { Answer } from "./LinsenAufgabe.ts";

const props = defineProps<{
  /** Die Art der Aufgabe. */
  art: "schirm" | "bild" | "strahl" | "abdecken" | "naeher" | "bildpunkt" | "brille" | "nah";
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
const antwort = ref<Answer | undefined>(undefined);
// eine neue Aufgabe beginnt ohne Antwort; auch der Explainer vergisst die Antwort der vorigen Aufgabe
watch(
  () => props.seed,
  () => {
    antwort.value = undefined;
    emit("answer", undefined);
  },
);
const anzeige = computed(() =>
  props.checked ? anzeigeNach(task.value, antwort.value) : anzeigeVor(task.value, antwort.value),
);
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
</script>

<template>
  <div class="linsen-aufgabe">
    <p>{{ frage }}</p>
    <Linsenbox
      name="Seitenansicht mit optischer Achse, Kästchen als Skala"
      v-bind="anzeige"
      :ergebnis="checked"
      @stell="stell"
    />
    <fieldset v-if="task.eingabe === 'wahl'" class="wahl">
      <legend>Deine Antwort</legend>
      <label v-for="o in task.optionen" :key="o.wert">
        <input type="radio" :name="gruppe" :checked="antwort === o.wert" @change="wahl(o.wert)" />
        <span>{{ o.text }}</span>
      </label>
    </fieldset>
  </div>
</template>

<style scoped>
.linsen-aufgabe {
  display: grid;
  gap: 0.75rem;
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
