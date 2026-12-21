<script setup lang="ts">
// Aufgaben zur Mondbahn. Die Logik steht in MondAufgabe.ts. Die Komponente ist nur die Eingabe der Aufgabe: sie zeigt die
// Zeichnung und sendet die Antwort mit `answer`; „Prüfen“, die Rückmeldung und „Neue Aufgabe“ kommen vom Explainer.
// Bei „marke“ läuft der Mond nach „Prüfen“ in Echtzeit auf die Marke der Lernenden, und das Bild von der Erde aus steht
// daneben. Die Lösung steht dabei nicht in der Zeichnung.
import { computed, ref, useId, watch } from "vue";
import Mondbahn from "./Mondbahn.vue";
import Mondscheibe from "./Mondscheibe.vue";
import Mondschatten from "./Mondschatten.vue";
import { generate, markeVonNummer, nummerVon } from "./MondAufgabe.ts";
import type { Answer } from "./MondAufgabe.ts";
import { MARKEN, markenWinkel } from "./Mond.ts";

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
const wahl = ref<Answer | undefined>(undefined);
const abspielen = ref(0);
watch(
  () => props.checked,
  (ja) => {
    if (ja) abspielen.value += 1;
  },
);
const auswahl = (a: Answer) => {
  wahl.value = a;
  emit("answer", a);
};

/** Die Stellung, die die Marke der Lernenden bedeutet. */
const wahlWinkel = computed(() => {
  const n = typeof wahl.value === "number" ? wahl.value : 1;
  return props.art === "marke" ? markenWinkel(markeVonNummer(task.value, n)) : 0;
});
const mondDa = computed(() => props.art !== "marke" || (props.checked && wahl.value !== undefined));
const marken = computed(() => Array.from({ length: MARKEN }, (_, i) => i + 1));
const gewaehlt = computed(() =>
  props.art === "marke" && typeof wahl.value === "number" ? Math.round(wahlWinkel.value / 45) % MARKEN : undefined,
);
const klick = (i: number) => auswahl(nummerVon(task.value, markenWinkel(i)));
const bahnWinkel = computed(() => (props.art === "marke" ? wahlWinkel.value : task.value.winkel));
const bahnZeigen = computed(() =>
  props.art === "marke"
    ? props.checked && wahl.value !== undefined
      ? (["marken", "scheibe"] as const)
      : (["marken"] as const)
    : props.art === "tage"
      ? (["marken", "scheibe"] as const)
      : props.art === "scheibe"
        ? (["marken"] as const)
        : ([] as const),
);
</script>

<template>
  <div class="mond-aufgabe">
    <p>{{ frage }}</p>
    <p v-if="task.zusatz">{{ task.zusatz }}</p>

    <figure v-if="art === 'marke'" class="ziel">
      <Mondscheibe :winkel="task.winkel" :groesse="96" />
      <figcaption>So sieht die Erde den Mond</figcaption>
    </figure>

    <Mondbahn
      v-if="art === 'marke' || art === 'scheibe' || art === 'tage'"
      name="Die Mondbahn von oben: Sonne links, Erde in der Mitte, acht Marken auf der Bahn"
      ansicht="phasen"
      :winkel="bahnWinkel"
      :zeigen="[...bahnZeigen]"
      :marken-namen="art === 'marke' ? task.markenNamen : []"
      :ohne-mond="!mondDa"
      :etikett="task.etikett"
      :waehlbar="art === 'marke' && !checked"
      :gewaehlt="gewaehlt ?? -1"
      @marke="klick"
      :abspielen="abspielen"
      :scheiben-text="art === 'tage' ? 'Der Mond heute' : 'Dein Mond von der Erde aus'"
      :ohne-knopf="true"
    />
    <Mondbahn
      v-else-if="art === 'finsternis'"
      name="Sonne, Mond und Erde in einer Reihe, darunter die Seitenansicht der geneigten Mondbahn"
      ansicht="finsternis"
      :winkel="task.winkel"
      :monate="task.monate"
      :ohne-knopf="true"
    />
    <Mondschatten
      v-else-if="art === 'sonnenort'"
      name="Die Erdscheibe von der Sonne aus gesehen, mit Kernschatten und Halbschatten des Monds und vier Orten"
      ansicht="sonne"
      :schatten-x="task.schatten.x"
      :schatten-y="task.schatten.y"
      :orte="task.punkte"
    />
    <Mondschatten
      v-else
      name="Die Erde von oben mit vier Orten am Rand, der Mond im Erdschatten"
      ansicht="mond"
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
    <fieldset v-else-if="task.eingabe === 'zahl'" class="wahl reihe">
      <legend>Die Zahl der Orte</legend>
      <label v-for="n in 5" :key="n">
        <input type="radio" :name="gruppe" :checked="wahl === n - 1" @change="auswahl(n - 1)" />
        <span>{{ n - 1 }}</span>
      </label>
    </fieldset>
    <fieldset v-else class="wahl">
      <legend>Deine Antwort</legend>
      <label v-for="o in task.optionen" :key="o.wert">
        <input type="radio" :name="gruppe" :checked="wahl === o.wert" @change="auswahl(o.wert)" />
        <span>{{ o.text }}</span>
      </label>
    </fieldset>
  </div>
</template>

<style scoped>
.mond-aufgabe {
  display: grid;
  gap: 0.75rem;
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
