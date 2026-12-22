<script setup lang="ts">
// Die Mondscheibe, wie die Erde sie sieht (Nordhalbkugel). Hell ist weiß, die dunkle Hälfte ist dunkel gefüllt (Legende
// des Inhaltsleitfadens): das Bild kommt ohne eigene Farbe aus. Rechnung: Mond.ts. Eine reine Anzeige, die Mondbahn und MondAufgabe in Zeichnungen einsetzen.
import { computed } from "vue";
import { anteil, hellPfad, hellSeite } from "./Mond.ts";

const props = defineProps<{
  /** Die Stellung des Monds auf der Bahn in Grad: 0 Neumond, 180 Vollmond. */
  winkel: number;
  /** Die Breite in Bildpunkten. */
  groesse: number;
}>();

const r = 26;
const pfad = computed(() => hellPfad(props.winkel, r));
const text = computed(() => {
  const s = hellSeite(props.winkel);
  if (s === "neu") return "Mondscheibe, ganz dunkel";
  if (s === "voll") return "Mondscheibe, ganz hell";
  const a = anteil(props.winkel);
  const teil = a < 0.3 ? "schmal" : a < 0.7 ? "halb" : "fast voll";
  return `Mondscheibe, ${teil}, ${s === "rechts" ? "rechts" : "links"} hell`;
});
</script>

<template>
  <svg
    class="scheibe"
    viewBox="-30 -30 60 60"
    role="img"
    :aria-label="text"
    :style="{ width: groesse + 'px', height: groesse + 'px' }"
  >
    <circle cx="0" cy="0" :r="r" class="dunkel" />
    <path v-if="pfad" :d="pfad" class="hell" />
    <circle cx="0" cy="0" :r="r" class="rand" />
  </svg>
</template>

<style scoped>
.scheibe {
  display: block;
  color: var(--page-text);
}
.dunkel {
  fill: currentColor;
  fill-opacity: 0.75;
}
.hell {
  fill: var(--page-surface);
  stroke: currentColor;
  stroke-width: 1;
}
.rand {
  fill: none;
  stroke: currentColor;
  stroke-width: 1.5;
}
</style>
