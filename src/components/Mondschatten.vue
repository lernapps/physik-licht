<script setup lang="ts">
// Wo auf der Erde man eine Finsternis sieht. sonne: die Erdscheibe von der Sonne aus gesehen, mit Kernschatten (schraffiert)
// und Halbschatten (Punkte) des Monds. mond: die Erde von oben, der Mond im Erdschatten, die Nachtseite schraffiert.
// Die Rechnung steht in Mond.ts, dieselbe, mit der MondAufgabe prüft.
import { computed, ref, useId } from "vue";
import { ERDE_R, HALB_R, KERN_R, mondSchatten, siehtVollmond } from "./Mond.ts";

type Ort = { name: string; x: number; y: number };

const props = defineProps<{
  /** Was die Zeichnung zeigt, für Bildschirmleser. */
  name: string;
  /** sonne: Erdscheibe mit dem Schatten des Monds; mond: Erde und Erdschatten von oben. */
  ansicht: "sonne" | "mond";
  /** Die Mitte des Mondschattens auf der Erdscheibe in Bildpunkten von der Mitte der Erde aus (nur sonne). */
  schattenX?: number;
  schattenY?: number;
  /** Orte, die die Zeichnung markiert: Lage von der Mitte der Erde aus in Bildpunkten. */
  orte?: Ort[];
  /** Lernende verschieben einen eigenen Ort „Du“ (sonne: zwei Regler, mond: ein Regler für die Lage am Rand). */
  stellbar?: boolean;
  /** Der Ort „Du“ am Anfang: sonne: Lage in Bildpunkten, mond: Winkel am Rand in Grad. */
  duX?: number;
  duY?: number;
  /** Unter der Zeichnung steht, was man am Ort „Du“ sieht. */
  ergebnis?: boolean;
}>();

const id = useId();
const sx = computed(() => props.schattenX ?? 14);
const sy = computed(() => props.schattenY ?? -10);
const du = ref({ x: props.duX ?? 40, y: props.duY ?? 20 });
const winkel = ref(props.duX ?? 0);

// Maße der Zeichnung
const W = 320;
const EX = computed(() => (props.ansicht === "sonne" ? 160 : 120));
const EY = computed(() => (props.ansicht === "sonne" ? 95 : 100));
const R = computed(() => (props.ansicht === "sonne" ? ERDE_R : 44));
const MOND_X = 255;

const orteDa = computed(() => props.orte ?? []);
const duPunkt = computed(() => {
  if (props.ansicht === "mond") {
    const a = (winkel.value * Math.PI) / 180;
    return { x: R.value * Math.cos(a), y: -R.value * Math.sin(a) };
  }
  const l = Math.hypot(du.value.x, du.value.y);
  const k = l > ERDE_R - 6 ? (ERDE_R - 6) / l : 1;
  return { x: du.value.x * k, y: du.value.y * k };
});
const schattenDu = computed(() => mondSchatten(duPunkt.value.x, duPunkt.value.y, sx.value, sy.value));
const ergebnisText = computed(() => {
  if (props.ansicht === "mond")
    return siehtVollmond(winkel.value)
      ? "An deinem Ort steht der Mond über dem Horizont: Du siehst die Mondfinsternis."
      : "An deinem Ort steht der Mond unter dem Horizont: Du siehst die Mondfinsternis nicht.";
  return schattenDu.value === "kern"
    ? "An deinem Ort liegt der Kernschatten: Der Mond verdeckt die Sonne ganz."
    : schattenDu.value === "halb"
      ? "An deinem Ort liegt der Halbschatten: Der Mond verdeckt die Sonne nur zum Teil."
      : "An deinem Ort liegt kein Schatten: Die Sonne ist nicht verdeckt.";
});
const beschreibung = computed(() => {
  const orte = orteDa.value.map((o) => o.name).join(", ");
  return `${props.name}${orte ? `. Markierte Orte: ${orte}` : ""}.`;
});
// Der Buchstabe steht vom Rand der Erde nach außen (mond) oder in einer der acht Richtungen neben dem Ort (sonne): in der
// Richtung, in der er am weitesten von den anderen Orten und Buchstaben liegt. So gehört er immer zum nächsten Punkt.
const RICHTUNGEN = [0, 45, 90, 135, 180, 225, 270, 315].map((g) => [
  Math.cos((g * Math.PI) / 180),
  Math.sin((g * Math.PI) / 180),
]) as [number, number][];
const buchstaben = computed(() => {
  const orte = orteDa.value;
  if (props.ansicht === "mond")
    return orte.map((o) => {
      const l = Math.hypot(o.x, o.y) || 1;
      return { x: EX.value + o.x + (o.x / l) * 13, y: EY.value + o.y + (o.y / l) * 13 + 5 };
    });
  const gesetzt: { x: number; y: number }[] = [];
  return orte.map((o, i) => {
    let beste = { x: o.x + 13, y: o.y }; // Mitte des Buchstabens, relativ zur Mitte der Erde
    let weit = -1;
    for (const [dx, dy] of RICHTUNGEN) {
      const c = { x: o.x + 13 * dx, y: o.y + 13 * dy };
      let d = Math.min(...orte.filter((_, j) => j !== i).map((q) => Math.hypot(q.x - c.x, q.y - c.y)), 99);
      for (const g of gesetzt) d = Math.min(d, Math.hypot(g.x - c.x, g.y - c.y) * 1.3);
      // im Bild bleiben
      d = Math.min(d, (EY.value + c.y - 14) * 3 + 20, (190 - 14 - EY.value - c.y) * 3 + 20);
      if (d > weit) {
        weit = d;
        beste = c;
      }
    }
    gesetzt.push(beste);
    return { x: EX.value + beste.x, y: EY.value + beste.y + 5 };
  });
});
const strahlen = computed(() => (props.ansicht === "mond" ? [70, 100, 130] : []));
</script>

<template>
  <div class="mondschatten">
    <svg :viewBox="`0 0 ${W} 190`" role="img" :aria-label="beschreibung" class="bild">
      <defs>
        <pattern :id="'sch' + id" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="4" class="linie" />
        </pattern>
        <pattern :id="'pkt' + id" width="6" height="6" patternUnits="userSpaceOnUse">
          <circle cx="3" cy="3" r="1" fill="currentColor" />
        </pattern>
        <clipPath :id="'erde' + id"><circle :cx="EX" :cy="EY" :r="R" /></clipPath>
        <marker :id="'pf' + id" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M0 0L8 4L0 8Z" fill="currentColor" />
        </marker>
      </defs>

      <template v-if="ansicht === 'sonne'">
        <circle :cx="EX" :cy="EY" :r="R" class="erde" />
        <g :clip-path="`url(#erde${id})`">
          <circle :cx="EX + sx" :cy="EY + sy" :r="HALB_R" :fill="`url(#pkt${id})`" class="halb" />
          <circle :cx="EX + sx" :cy="EY + sy" :r="KERN_R" :fill="`url(#sch${id})`" class="kern" />
        </g>
        <circle :cx="EX" :cy="EY" :r="R" class="umriss" />
        <text x="6" y="18" class="klein">Erde, von der Sonne aus gesehen</text>
      </template>
      <template v-else>
        <line
          v-for="y in strahlen"
          :key="y"
          x1="6"
          x2="44"
          :y1="y"
          :y2="y"
          class="strahl"
          :marker-end="`url(#pf${id})`"
        />
        <rect :x="EX" :y="EY - R" :width="W - EX - 6" :height="2 * R" :fill="`url(#pkt${id})`" class="band" />
        <circle :cx="EX" :cy="EY" :r="R" class="erde" />
        <path :d="`M${EX} ${EY - R}A${R} ${R} 0 0 1 ${EX} ${EY + R}Z`" :fill="`url(#sch${id})`" class="rand" />
        <circle :cx="MOND_X" :cy="EY" r="13" :fill="`url(#sch${id})`" class="rand" />
        <text :x="EX" :y="EY + R + 24" text-anchor="middle" class="klein">Erde</text>
        <text :x="MOND_X" :y="EY - 22" text-anchor="middle" class="klein">Mond</text>
      </template>

      <g v-for="(o, i) in orteDa" :key="o.name">
        <circle :cx="EX + o.x" :cy="EY + o.y" r="3.5" class="ort" />
        <text :x="buchstaben[i]?.x" :y="buchstaben[i]?.y" text-anchor="middle" class="ortname">{{ o.name }}</text>
      </g>
      <g v-if="stellbar">
        <circle :cx="EX + duPunkt.x" :cy="EY + duPunkt.y" r="6" class="du" />
        <text
          :x="EX + duPunkt.x + (ansicht === 'mond' ? Math.sign(duPunkt.x || 1) * 18 : 9)"
          :y="EY + duPunkt.y + (ansicht === 'mond' ? 4 : -8)"
          :text-anchor="ansicht === 'mond' && duPunkt.x < 0 ? 'end' : 'start'"
          class="ortname"
        >
          Du
        </text>
      </g>
    </svg>
    <p v-if="ansicht === 'sonne'" class="hinweis">
      Punkte: Halbschatten. Schraffur: Kernschatten, hier viel zu groß gezeichnet.
    </p>
    <p v-else class="hinweis">Schraffur: Nachtseite der Erde und Mond im Erdschatten. Punkte: der Erdschatten.</p>
    <div v-if="stellbar" class="regler">
      <template v-if="ansicht === 'sonne'">
        <label>
          <span>Dein Ort: nach links oder rechts</span>
          <input v-model.number="du.x" type="range" min="-60" max="60" step="2" />
        </label>
        <label>
          <span>Dein Ort: nach oben oder unten</span>
          <input v-model.number="du.y" type="range" min="-60" max="60" step="2" />
        </label>
      </template>
      <label v-else>
        <span>Dein Ort am Rand der Erde</span>
        <input v-model.number="winkel" type="range" min="0" max="355" step="5" />
      </label>
    </div>
    <p v-if="ergebnis && stellbar" class="angabe">{{ ergebnisText }}</p>
  </div>
</template>

<style scoped>
.mondschatten {
  display: grid;
  gap: 0.5rem;
  max-width: 40rem;
  color: var(--page-text);
}
.bild {
  width: 100%;
  height: auto;
  border: 1px solid var(--page-border);
  border-radius: 0.25rem;
  background: var(--page-surface);
  color: var(--page-text);
}
.linie {
  stroke: currentColor;
  stroke-width: 1;
}
.erde {
  fill: var(--page-surface);
  stroke: currentColor;
  stroke-width: 1.5;
}
.umriss {
  fill: none;
  stroke: currentColor;
  stroke-width: 1.5;
}
.rand {
  stroke: currentColor;
  stroke-width: 1.5;
}
.halb {
  stroke: currentColor;
  stroke-width: 1;
  stroke-dasharray: 3 3;
}
.kern {
  stroke: currentColor;
  stroke-width: 1.2;
}
.band {
  stroke: currentColor;
  stroke-width: 1;
  stroke-dasharray: 3 3;
}
.strahl {
  stroke: currentColor;
  stroke-width: 1.2;
}
.klein {
  font-size: 14px;
  fill: currentColor;
  paint-order: stroke;
  stroke: var(--page-surface);
  stroke-width: 3px;
}
.ortname {
  font-size: 16px;
  font-weight: 700;
  fill: currentColor;
  paint-order: stroke;
  stroke: var(--page-surface);
  stroke-width: 3px;
}
.ort {
  fill: currentColor;
  stroke: var(--page-surface);
  stroke-width: 1;
}
.du {
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
}
.hinweis {
  margin: 0;
  font-size: 0.875rem;
  color: var(--page-muted);
}
.angabe {
  margin: 0;
}
.regler {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
  gap: 0.5rem;
}
.regler label {
  display: grid;
  gap: 0.25rem;
}
.regler input {
  min-height: 2.75rem;
  width: 100%;
}
</style>
