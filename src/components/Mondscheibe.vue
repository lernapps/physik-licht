<script setup lang="ts">
// Die Mondscheibe, wie die Erde sie sieht (Nordhalbkugel). Hell ist das leere Feld, dunkel ist schraffiert: das Bild
// kommt ohne Farbe aus. Rechnung: Mond.ts. Eine reine Anzeige, die Mondbahn und MondAufgabe in Zeichnungen einsetzen.
import { computed, useId } from "vue";
import { anteil, hellPfad, hellSeite, phasenName } from "./Mond.ts";

const props = defineProps<{
  /** Die Stellung des Monds auf der Bahn in Grad: 0 Neumond, 180 Vollmond. */
  winkel: number;
  /** Die Breite in Bildpunkten. */
  groesse: number;
}>();

const id = useId();
const r = 26;
const pfad = computed(() => hellPfad(props.winkel, r));
const text = computed(() => {
  const s = hellSeite(props.winkel);
  const wo = s === "neu" ? "ganz dunkel" : s === "voll" ? "ganz hell" : s === "rechts" ? "rechts hell" : "links hell";
  return `Mondscheibe, ${wo}, ${Math.round(anteil(props.winkel) * 100)} Prozent der Scheibe hell, ${phasenName(props.winkel)}`;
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
    <defs>
      <pattern :id="'schraffur' + id" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <line x1="0" y1="0" x2="0" y2="4" class="linie" />
      </pattern>
    </defs>
    <circle cx="0" cy="0" :r="r" :fill="`url(#schraffur${id})`" />
    <path v-if="pfad" :d="pfad" class="hell" />
    <circle cx="0" cy="0" :r="r" class="rand" />
  </svg>
</template>

<style scoped>
.scheibe {
  display: block;
  color: var(--page-text);
}
.linie {
  stroke: currentColor;
  stroke-width: 1;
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
