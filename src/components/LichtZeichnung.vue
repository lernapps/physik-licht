<script setup lang="ts">
// Die Zeichenfläche der Lichtbox: sie malt eine Zeichnung aus LichtZeichnung.ts. Keine eigenen Farben: Linien in
// `currentColor`, Strahlen in der Akzentfarbe der Seite, Stoffe als Muster. Die Rechnung steht nicht hier.
// Linien nach der Legende des Leitfadens: Strahl durchgezogen, Lot gestrichelt, Achse strichpunktiert, vorher gepunktet.
import { useId } from "vue";
import { BREITE } from "./LichtZeichnung.ts";
import type { Teil, Zeichnung } from "./LichtZeichnung.ts";

defineProps<{
  zeichnung: Zeichnung;
  /** Was die Zeichnung zeigt, für Bildschirmleser. */
  beschreibung: string;
}>();

// Die Muster der Stoffe: eigene ids je Zeichnung, damit zwei Zeichnungen auf einer Seite sich nicht stören
const id = useId();
const MUSTER = ["wasser", "glas", "diamant"];
const fuellung = (t: Teil): string | undefined =>
  t.t === "rechteck" && MUSTER.includes(t.stil) ? `url(#${id}-${t.stil})` : undefined;
</script>

<template>
  <svg :viewBox="`0 0 ${BREITE} ${zeichnung.hoehe}`" role="img" :aria-label="beschreibung" class="lichtbox">
    <defs>
      <pattern :id="`${id}-wasser`" width="10" height="10" patternUnits="userSpaceOnUse">
        <path d="M0 3Q2.5 0 5 3T10 3M0 8Q2.5 5 5 8T10 8" class="muster" />
      </pattern>
      <pattern :id="`${id}-glas`" width="8" height="8" patternUnits="userSpaceOnUse">
        <path d="M-2 2L2 -2M0 8L8 0M6 10L10 6" class="muster" />
      </pattern>
      <pattern :id="`${id}-diamant`" width="8" height="8" patternUnits="userSpaceOnUse">
        <path d="M-2 2L2 -2M0 8L8 0M6 10L10 6M0 0L8 8" class="muster" />
      </pattern>
    </defs>
    <template v-for="(t, i) in zeichnung.teile" :key="i">
      <path v-if="t.t === 'pfad'" :d="t.d" :class="t.stil" />
      <text
        v-else-if="t.t === 'text'"
        :x="t.x"
        :y="t.y"
        :text-anchor="t.anker ?? 'middle'"
        :class="['wort', { fett: t.fett }]"
      >
        {{ t.text }}
      </text>
      <circle v-else-if="t.t === 'kreis'" :cx="t.x" :cy="t.y" :r="t.r" :class="t.stil" />
      <rect v-else :x="t.x" :y="t.y" :width="t.b" :height="t.h" :class="t.stil" :style="{ fill: fuellung(t) }" />
    </template>
  </svg>
</template>

<style scoped>
.lichtbox {
  width: 100%;
  height: auto;
  border: 1px solid var(--page-border);
  border-radius: 0.25rem;
  background: var(--page-surface);
  color: var(--page-text);
}
.wort {
  font-size: 12px;
  fill: currentColor;
  paint-order: stroke;
  stroke: var(--page-surface);
  stroke-width: 3px;
  stroke-linejoin: round;
}
.fett {
  font-weight: 700;
}
path,
circle,
rect {
  fill: none;
  stroke: currentColor;
  stroke-width: 1.5;
}
.gitter {
  stroke: var(--page-border);
  stroke-width: 0.6;
  opacity: 0.7;
}
.strahl {
  stroke: var(--page-accent);
  stroke-width: 3;
  stroke-linecap: round;
  stroke-linejoin: round;
}
/* mögliche Wege zur Wahl: alle durchgezogen, der Buchstabe am Ende unterscheidet sie */
.s1,
.s2,
.s3,
.s4 {
  stroke-width: 2;
  stroke-linecap: round;
}
.duenn {
  stroke-width: 1.5;
}
/* vorher, ohne: gepunktet */
.alt {
  stroke-dasharray: 0.1 5;
  stroke-linecap: round;
  stroke-width: 2.6;
}
/* Achse: strichpunktiert */
.achse {
  stroke-dasharray: 12 4 2 4;
  stroke-width: 1.4;
}
.lot {
  stroke-dasharray: 5 4;
  stroke-width: 1.4;
}
.flaeche {
  stroke-width: 3.5;
  stroke-linecap: round;
}
.schraffur {
  stroke-width: 1.2;
  opacity: 0.8;
}
.skala {
  stroke-width: 1.2;
}
.lampe {
  fill: var(--page-accent);
  stroke-width: 2;
}
.punkt {
  fill: var(--page-on-accent);
  stroke: none;
}
.ziel {
  stroke-width: 2.5;
  stroke-dasharray: 3 2;
}
.marke {
  fill: var(--page-accent);
  stroke: var(--page-accent);
}
.ring {
  stroke-width: 1.2;
  stroke-dasharray: 2 2;
}
.luft {
  fill: none;
}
.wasser {
  stroke: none;
}
.glas {
  stroke: currentColor;
  stroke-width: 1;
}
.diamant {
  stroke: currentColor;
  stroke-width: 1;
}
.muster {
  fill: none;
  stroke: currentColor;
  stroke-width: 0.8;
  opacity: 0.45;
}
</style>
