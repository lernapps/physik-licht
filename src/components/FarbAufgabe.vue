<script setup lang="ts">
// Aufgaben an der Farbbox. Die Logik steht in FarbAufgabe.ts. Die Komponente ist nur die Eingabe der Aufgabe: sie zeigt
// die Farbbox und sendet die Antwort mit `answer`; „Prüfen“, die Rückmeldung und „Neue Aufgabe“ kommen vom Explainer.
// Nach „Prüfen“ läuft das Licht in Echtzeit von der Lampe zum Ende, und das Ergebnis bleibt stehen.
import { computed, ref, useId, watch } from "vue";
import Farbbox from "./Farbbox.vue";
import { generate, params } from "./FarbAufgabe.ts";
import type { Answer } from "./FarbAufgabe.ts";

const props = defineProps<{
  /** Die Art der Aufgabe. */
  art: "anteil" | "koerper" | "kette" | "prisma" | "spektrumfilter" | "spektrumkoerper";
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
/** Die Angaben der Zeichnung als Text für Bildschirmleser: dieselben Namen und Lagen, die Sehende ablesen, ohne Lösung. */
const angaben = computed(() => String(params(task.value, props, "de")["angaben"] ?? ""));
// nur gesetzte Felder an die Farbbox geben (optionale Props nehmen kein `undefined`)
const boxProps = computed(() => {
  const { koerper, koerperName, sendet, ...rest } = task.value.szene;
  return {
    ...rest,
    // fragt die Aufgabe nach dem gedrehten Prisma, zeigt die Zeichnung es erst nach „Prüfen“ so
    ...(props.checked && task.value.spitzeNach !== undefined && { spitze: task.value.spitzeNach }),
    ...(koerper !== undefined && { koerper }),
    ...(koerperName !== undefined && { koerperName }),
    ...(sendet !== undefined && { sendet }),
  };
});
const wahl = ref<Answer | undefined>(undefined);
const abspielen = ref(0);
// nach „Prüfen“ läuft der Vorgang in Echtzeit ab
watch(
  () => props.checked,
  (ja) => {
    if (ja) abspielen.value += 1;
  },
);
watch(
  () => props.seed,
  () => (wahl.value = undefined),
);
const auswahl = (a: string) => {
  wahl.value = a;
  emit("answer", a);
};
</script>

<template>
  <div class="farb-aufgabe">
    <p>{{ frage }}</p>
    <p v-if="task.zusatz" class="zusatz">{{ task.zusatz }}</p>
    <p class="nur-vorlesen">{{ angaben }}</p>
    <Farbbox
      v-bind="boxProps"
      :verdeckt="!checked"
      :verschluckt="art === 'anteil'"
      :namen="task.namen"
      :ohne-knopf="true"
      :abspielen="abspielen"
    />
    <fieldset class="wahl">
      <legend>Deine Antwort</legend>
      <label v-for="o in task.optionen" :key="o.wert">
        <input type="radio" :name="gruppe" :checked="wahl === o.wert" @change="auswahl(o.wert)" />
        <span>{{ o.text }}</span>
      </label>
    </fieldset>
  </div>
</template>

<style scoped>
.farb-aufgabe {
  display: grid;
  gap: 0.75rem;
}
.farb-aufgabe p {
  margin: 0;
}
.nur-vorlesen {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  clip-path: inset(50%);
  white-space: nowrap;
}
.zusatz {
  font-weight: 700;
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
