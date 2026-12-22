<script setup lang="ts">
// Wo auf der Erde man eine Finsternis sieht. sonne: die Erdscheibe von der Sonne aus gesehen, mit Kernschatten (dunkel
// gefüllt) und Halbschatten (hellgrau) des Monds; gepunktet, wo der Kernschatten danach liegt. mond: die Erde von oben, die
// Sonne auf einer Seite, der Mond im Erdschatten auf der anderen, die Nachtseite dunkel gefüllt. Linien und Flächen nach der
// Legende des Inhaltsleitfadens. Die Rechnung steht in Mond.ts, dieselbe, mit der MondAufgabe prüft.
import { computed, ref, useId } from "vue";
import { ERDE_R, HALB_R, KERN_R, bahnPunkt, mondSchatten, norm, siehtVollmond } from "./Mond.ts";

type Ort = { name: string; x: number; y: number };

const props = defineProps<{
  /** Was die Zeichnung zeigt, für Bildschirmleser. */
  name: string;
  /** sonne: Erdscheibe mit dem Schatten des Monds; mond: Erde und Erdschatten von oben. */
  ansicht: "sonne" | "mond";
  /** Die Mitte des Mondschattens auf der Erdscheibe in Bildpunkten von der Mitte der Erde aus (nur sonne). */
  schattenX?: number;
  schattenY?: number;
  /** Wo die Mitte des Kernschattens ein paar Minuten später liegt (nur sonne): gepunkteter Kreis „danach“. */
  danachX?: number;
  danachY?: number;
  /** Zeigt gepunktet den ganzen Weg des Kernschattens ab jetzt bis zum Rand der Erde (nur sonne, mit danach). */
  weg?: boolean;
  /** Aus welcher Richtung die Sonne scheint (nur mond), in Grad gegen den Uhrzeigersinn von links. */
  sonne?: number;
  /** Ob Nachtseite und Erdschatten gefüllt sind (nur mond). Aufgaben zeigen sie erst nach der richtigen Antwort. */
  ohneNacht?: boolean;
  /** Orte, die die Zeichnung markiert: Lage von der Mitte der Erde aus in Bildpunkten. */
  orte?: Ort[];
  /** Lernende verschieben einen eigenen Ort „Du“ (sonne: zwei Regler, mond: ein Regler für die Lage am Rand). */
  stellbar?: boolean;
  /** Der Ort „Du“ am Anfang: sonne: Lage in Bildpunkten, mond: Winkel am Rand in Grad (0: zum Mond hin). */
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
const s = computed(() => norm(props.sonne ?? 0));

// Maße: die Erde in (0, 0), die viewBox umfasst alles
const R = computed(() => (props.ansicht === "sonne" ? ERDE_R : 44));
const SONNE_ABSTAND = 128;
const MOND_ABSTAND = 118;
const sonneP = computed(() => bahnPunkt(s.value, SONNE_ABSTAND));
const mondP = computed(() => bahnPunkt(s.value + 180, MOND_ABSTAND));
/** Namen von Sonne und Mond: darunter, wenn sie links oder rechts stehen, sonst außen daneben. */
const nameBei = (a: number, abstand: number, r: number) => {
  const p = bahnPunkt(a, abstand);
  if (Math.abs(p.x) > 0.9 * abstand) return { x: p.x, y: p.y + r + 18 };
  const q = bahnPunkt(a, abstand + r + 16);
  return { x: q.x, y: q.y + 5 };
};
const sonneName = computed(() => nameBei(s.value, SONNE_ABSTAND, 15));
/** „Erde“ steht quer zur Richtung der Sonne neben der Erde, nicht im Licht und nicht im Schatten. */
const erdeNameBox = () => {
  const p = bahnPunkt(s.value + 90, R.value + 30);
  return { x: p.x, y: p.y + 5 };
};
const erdeName = computed(erdeNameBox);
const mondName = computed(() => nameBei(s.value + 180, MOND_ABSTAND, 13));
const box = computed(() => {
  if (props.ansicht === "sonne") return { x0: -160, y0: -95, b: 320, h: 190 };
  const xs = [
    -R.value - 40,
    R.value + 40,
    sonneP.value.x - 20,
    sonneP.value.x + 20,
    mondP.value.x - 18,
    mondP.value.x + 18,
  ];
  const ys = [
    -R.value - 30,
    R.value + 30,
    sonneP.value.y - 20,
    sonneP.value.y + 20,
    mondP.value.y - 18,
    mondP.value.y + 18,
  ];
  for (const n of [sonneName.value, mondName.value, erdeNameBox()]) {
    xs.push(n.x - 26, n.x + 26);
    ys.push(n.y - 14, n.y + 6);
  }
  const x0 = Math.min(...xs);
  const y0 = Math.min(...ys);
  return { x0, y0, b: Math.max(...xs) - x0, h: Math.max(...ys) - y0 };
});

// mond: Strahlen der Sonne, Erdschatten als Band hinter der Erde, Nachtseite
const drehung = computed(() => -s.value);
const strahlen = computed(() => {
  const d = { x: -sonneP.value.x / SONNE_ABSTAND, y: -sonneP.value.y / SONNE_ABSTAND };
  const q = { x: -d.y, y: d.x };
  return [-30, 0, 30].map((o) => ({
    x1: -d.x * (SONNE_ABSTAND - 34) + q.x * o,
    y1: -d.y * (SONNE_ABSTAND - 34) + q.y * o,
    x2: -d.x * (R.value + 30) + q.x * o,
    y2: -d.y * (R.value + 30) + q.y * o,
  }));
});
const erdschattenName = computed(() => {
  const p = bahnPunkt(s.value + 180, R.value + 30);
  const q = bahnPunkt(s.value + 270, R.value - 12);
  return { x: p.x + q.x, y: p.y + q.y + 5 };
});

// sonne: der Weg des Kernschattens ab jetzt bis zum Rand der Erde
const danach = computed(() =>
  props.danachX === undefined || props.danachY === undefined ? undefined : { x: props.danachX, y: props.danachY },
);
const wegLinien = computed(() => {
  const d = danach.value;
  if (!d) return [];
  const l = Math.hypot(d.x - sx.value, d.y - sy.value) || 1;
  const e = { x: (d.x - sx.value) / l, y: (d.y - sy.value) / l };
  // bis zum Rand: Abstand t, bei dem |s + t e| = ERDE_R
  const b = sx.value * e.x + sy.value * e.y;
  const c = sx.value ** 2 + sy.value ** 2 - ERDE_R ** 2;
  const t = -b + Math.sqrt(Math.max(0, b * b - c));
  const n = { x: -e.y, y: e.x };
  return [-1, 1].map((k) => ({
    x1: sx.value + k * n.x * KERN_R,
    y1: sy.value + k * n.y * KERN_R,
    x2: sx.value + t * e.x + k * n.x * KERN_R,
    y2: sy.value + t * e.y + k * n.y * KERN_R,
  }));
});
/** Namen der Schatten: „Halbschatten“ am oberen oder unteren Rand des Halbschattens, „Kernschatten“ daneben. */
const halbName = computed(() => {
  // gegenüber der Richtung, in die der Kernschatten wandert; ohne „danach“ dort, wo mehr Platz ist
  const oben = danach.value ? danach.value.y >= sy.value : sy.value > -20;
  return { x: sx.value, y: oben ? sy.value - HALB_R + 15 : sy.value + HALB_R - 6 };
});
const kernName = computed(() => {
  const links = (danach.value?.x ?? sx.value + 1) > sx.value;
  return { x: links ? sx.value - KERN_R - 3 : sx.value + KERN_R + 3, y: sy.value + 5, anker: links ? "end" : "start" };
});

const orteDa = computed(() => props.orte ?? []);
const duPunkt = computed(() => {
  if (props.ansicht === "mond") return bahnPunkt(s.value + 180 + winkel.value, R.value);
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
// Richtung, in der er am weitesten von den anderen Orten, Buchstaben und Namen liegt. So gehört er immer zum nächsten Punkt.
const RICHTUNGEN = [0, 45, 90, 135, 180, 225, 270, 315].map((g) => [
  Math.cos((g * Math.PI) / 180),
  Math.sin((g * Math.PI) / 180),
]) as [number, number][];
const buchstaben = computed(() => {
  const orte = orteDa.value;
  if (props.ansicht === "mond")
    return orte.map((o) => {
      const l = Math.hypot(o.x, o.y) || 1;
      return { x: o.x + (o.x / l) * 13, y: o.y + (o.y / l) * 13 + 5 };
    });
  // die Namen „Halbschatten“, „Kernschatten“, „danach“ und die Kreise als Punkte, denen ein Buchstabe ausweicht
  const gesetzt: { x: number; y: number }[] = [];
  for (const dx of [-36, -18, 0, 18, 36]) gesetzt.push({ x: halbName.value.x + dx, y: halbName.value.y - 5 });
  const k = kernName.value.anker === "end" ? -1 : 1;
  for (const dx of [10, 30, 50, 70, 88]) gesetzt.push({ x: kernName.value.x + k * dx, y: sy.value });
  gesetzt.push({ x: sx.value, y: sy.value });
  if (danach.value) {
    gesetzt.push({ x: danach.value.x, y: danach.value.y });
    for (const dx of [-16, 0, 16]) gesetzt.push({ x: danach.value.x + dx, y: danach.value.y + KERN_R + 10 });
  }
  return orte.map((o, i) => {
    let beste = { x: o.x + 13, y: o.y };
    let weit = -1;
    for (const [dx, dy] of RICHTUNGEN) {
      const c = { x: o.x + 13 * dx, y: o.y + 13 * dy };
      let d = Math.min(...orte.filter((_, j) => j !== i).map((q) => Math.hypot(q.x - c.x, q.y - c.y)), 99);
      for (const g of gesetzt) d = Math.min(d, Math.hypot(g.x - c.x, g.y - c.y) * 1.3);
      d = Math.min(d, Math.hypot(c.x - sx.value, c.y - sy.value) * 1.5);
      d = Math.min(d, (95 + c.y - 14) * 3 + 20, (95 - 14 - c.y) * 3 + 20);
      if (d > weit) {
        weit = d;
        beste = c;
      }
    }
    gesetzt.push(beste);
    return { x: beste.x, y: beste.y + 5 };
  });
});
</script>

<template>
  <div class="mondschatten">
    <svg :viewBox="`${box.x0} ${box.y0} ${box.b} ${box.h}`" role="img" :aria-label="beschreibung" class="bild">
      <defs>
        <clipPath :id="'erde' + id"><circle cx="0" cy="0" :r="R" /></clipPath>
        <marker :id="'pf' + id" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M0 0L8 4L0 8Z" fill="currentColor" />
        </marker>
      </defs>

      <template v-if="ansicht === 'sonne'">
        <circle cx="0" cy="0" :r="R" class="hell" />
        <g :clip-path="`url(#erde${id})`">
          <circle :cx="sx" :cy="sy" :r="HALB_R" class="halb" />
          <circle :cx="sx" :cy="sy" :r="KERN_R" class="dunkel" />
          <line
            v-for="(l, i) in weg ? wegLinien : []"
            :key="i"
            :x1="l.x1"
            :y1="l.y1"
            :x2="l.x2"
            :y2="l.y2"
            class="danach"
          />
          <circle v-if="danach" :cx="danach.x" :cy="danach.y" :r="KERN_R" class="danach" />
        </g>
        <circle cx="0" cy="0" :r="R" class="umriss" />
        <text :x="halbName.x" :y="halbName.y" text-anchor="middle" class="klein">Halbschatten</text>
        <text :x="kernName.x" :y="kernName.y" :text-anchor="kernName.anker" class="klein">Kernschatten</text>
        <text v-if="danach" :x="danach.x" :y="danach.y + KERN_R + 15" text-anchor="middle" class="klein">danach</text>
        <text x="-154" y="-77" class="klein">Erde, von der Sonne aus gesehen</text>
      </template>
      <template v-else>
        <circle :cx="sonneP.x" :cy="sonneP.y" r="15" class="hell" />
        <text :x="sonneName.x" :y="sonneName.y" text-anchor="middle" class="klein">Sonne</text>
        <line
          v-for="(l, i) in strahlen"
          :key="i"
          :x1="l.x1"
          :y1="l.y1"
          :x2="l.x2"
          :y2="l.y2"
          class="strahl"
          :marker-end="`url(#pf${id})`"
        />
        <g :transform="`rotate(${drehung})`">
          <rect v-if="!ohneNacht" x="0" :y="-R" :width="MOND_ABSTAND + 26" :height="2 * R" class="erdschatten" />
          <circle cx="0" cy="0" :r="R" class="hell" />
          <path v-if="!ohneNacht" :d="`M0 ${-R}A${R} ${R} 0 0 1 0 ${R}Z`" class="dunkel" />
        </g>
        <circle :cx="mondP.x" :cy="mondP.y" r="13" class="dunkel" />
        <text v-if="!ohneNacht" :x="erdschattenName.x" :y="erdschattenName.y" text-anchor="middle" class="klein">
          Erdschatten
        </text>
        <text :x="erdeName.x" :y="erdeName.y" text-anchor="middle" class="klein">Erde</text>
        <text :x="mondName.x" :y="mondName.y" text-anchor="middle" class="klein">Mond</text>
      </template>

      <g v-for="(o, i) in orteDa" :key="o.name">
        <circle :cx="o.x" :cy="o.y" r="3.5" class="ort" />
        <text :x="buchstaben[i]?.x" :y="buchstaben[i]?.y" text-anchor="middle" class="ortname">{{ o.name }}</text>
      </g>
      <g v-if="stellbar">
        <circle :cx="duPunkt.x" :cy="duPunkt.y" r="6" class="du" />
        <text
          :x="ansicht === 'mond' ? duPunkt.x * 0.6 : duPunkt.x + 9"
          :y="ansicht === 'mond' ? duPunkt.y * 0.6 + 6 : duPunkt.y - 8"
          :text-anchor="ansicht === 'mond' ? 'middle' : 'start'"
          class="ortname"
        >
          Du
        </text>
      </g>
    </svg>
    <p v-if="ansicht === 'sonne'" class="hinweis">Der Kernschatten ist hier viel zu groß gezeichnet.</p>
    <div v-if="stellbar" class="regler">
      <template v-if="ansicht === 'sonne'">
        <label>
          <span>Dein Ort: nach links oder rechts</span>
          <input v-model.number="du.x" type="range" min="-60" max="60" step="2" />
          <span class="enden" aria-hidden="true"><span>links</span><span>rechts</span></span>
        </label>
        <label>
          <span>Dein Ort: nach unten oder oben</span>
          <input
            type="range"
            min="-60"
            max="60"
            step="2"
            :value="-du.y"
            @input="du.y = -Number(($event.target as HTMLInputElement).value)"
          />
          <span class="enden" aria-hidden="true"><span>unten</span><span>oben</span></span>
        </label>
      </template>
      <label v-else>
        <span>Dein Ort am Rand der Erde</span>
        <input v-model.number="winkel" type="range" min="0" max="355" step="5" />
        <span class="enden" aria-hidden="true"><span>zum Mond hin</span><span>einmal herum</span></span>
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
.hell {
  fill: var(--page-surface);
  stroke: currentColor;
  stroke-width: 1.5;
}
.umriss {
  fill: none;
  stroke: currentColor;
  stroke-width: 1.5;
}
/* kein Licht: Kernschatten, Nachtseite, Mond im Erdschatten (Legende: dunkel gefüllt) */
.dunkel {
  fill: currentColor;
  fill-opacity: 0.75;
  stroke: currentColor;
  stroke-width: 1.2;
}
.erdschatten {
  fill: currentColor;
  fill-opacity: 0.45;
  stroke: none;
}
/* Halbschatten: hellgrau gefüllt */
.halb {
  fill: currentColor;
  fill-opacity: 0.22;
  stroke: none;
}
/* danach: gepunktet */
.danach {
  fill: none;
  stroke: currentColor;
  stroke-width: 1.5;
  stroke-dasharray: 1.5 3;
  stroke-linecap: round;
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
  stroke-linejoin: round;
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
.enden {
  display: flex;
  justify-content: space-between;
  font-size: 0.875rem;
  color: var(--page-muted);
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
