<script setup lang="ts">
// Die Schattenbox: eine Bank mit Lampen, Blenden, Gegenstand, Schirm und Auge, in der Seitenansicht. Sie ist eine Anzeige:
// was Lernende stellen, steht in `stellbar`. Die Rechnung steht in Schatten.ts und Licht.ts, dieselbe, mit der die
// Aufgabenkomponente prüft. Läufe nach „Prüfen“ gehen in Echtzeit (2 s sind 2 s) und bleiben dann stehen.
import { computed, onBeforeUnmount, onMounted, ref, useId, watch } from "vue";
import { RAND_OBEN, brichLinie, bruchVon, lineal, zeichne } from "./SchattenZeichnung.ts";
import {
  blendenSzene,
  breiten,
  buchstabe,
  flaecheSzene,
  fleckHoehe,
  fortschritt,
  nebelSzene,
  schattenSzeneBei,
  siehtFleck,
  siehtMarke,
  siehtText,
} from "./Schatten.ts";
import { zahl } from "./Licht.ts";
import type { BoxProps, Stell, WegCode, Zeige } from "./Schatten.ts";

const props = defineProps<{
  /** Was die Zeichnung zeigt, für Bildschirmleser, zum Beispiel „Eine Lampe, eine Blende mit Loch und ein Schirm“. */
  name: string;
  /** Welche Anordnung die Zeichnung zeigt. */
  art: "blenden" | "sehen" | "schatten" | "streuung";
  /** Welche Regler es gibt. */
  stellbar?: Stell[];
  /** Was zusätzlich zu sehen ist. */
  zeigen?: Zeige[];
  lampeX?: number;
  lampeY?: number;
  blendeX?: number;
  lochY?: number;
  blende2X?: number;
  loch2Y?: number;
  blende3X?: number;
  loch3Y?: number;
  schirmX?: number;
  /** Höhen der Marken A, B, … am Schirm in cm. */
  marken?: number[];
  /** Die Höhe der gewählten Marke in cm. */
  tipp?: number;
  /** Eine Marke „Ziel“ am Schirm in dieser Höhe (cm). */
  zielY?: number;
  /** Bruchstelle: von … bis … (cm) fehlt ein Stück der Bank in der Zeichnung. */
  bruchVon?: number;
  bruchBis?: number;
  lampe2Y?: number;
  gegenstandX?: number;
  gegenstandVon?: number;
  gegenstandBis?: number;
  nachLampeX?: number;
  nachLampe2Y?: number;
  nachSchirmX?: number;
  nachGegenstandX?: number;
  bild?: "einstieg" | "weg" | "augen" | "flaeche" | "nebel";
  weg?: WegCode;
  quelle?: string;
  ding?: string;
  spiegel?: boolean;
  lichtAn?: boolean;
  ballDa?: boolean;
  ballX?: number;
  ballY?: number;
  pappeX?: number;
  pappeVon?: number;
  pappeBis?: number;
  pappe2X?: number;
  pappe2Von?: number;
  pappe2Bis?: number;
  punkteX?: number[];
  punkteY?: number[];
  rau?: boolean;
  nebel?: boolean;
  sehen?: number[];
  /** Zählt hoch, wenn die Zeichnung einen Ablauf in Echtzeit vorführen soll, zum Beispiel nach „Prüfen“. */
  abspielen?: number;
}>();

const st = (k: Stell) => (props.stellbar ?? []).includes(k);

// Werte der Regler: sie starten bei den Props und folgen ihnen, wenn die Aufgabe wechselt
const lampeY = ref(props.lampeY ?? 7);
const lochY = ref(props.lochY ?? 5);
const lampe2Y = ref(props.lampe2Y ?? 0);
const abstand = ref((props.gegenstandX ?? 10) - (props.lampeX ?? 2));
const lichtAn = ref(props.lichtAn ?? true);
const ballDa = ref(props.ballDa ?? true);
const rau = ref(props.rau ?? false);
const nebel = ref(props.nebel ?? false);
const mitLineal = ref(false);
watch(
  () => [
    props.lampeY,
    props.lochY,
    props.lampe2Y,
    props.gegenstandX,
    props.lampeX,
    props.lichtAn,
    props.ballDa,
    props.rau,
    props.nebel,
  ],
  () => {
    lampeY.value = props.lampeY ?? 7;
    lochY.value = props.lochY ?? 5;
    lampe2Y.value = props.lampe2Y ?? 0;
    abstand.value = (props.gegenstandX ?? 10) - (props.lampeX ?? 2);
    lichtAn.value = props.lichtAn ?? true;
    ballDa.value = props.ballDa ?? true;
    rau.value = props.rau ?? false;
    nebel.value = props.nebel ?? false;
  },
);

/** Die Props mit den Werten der Regler. */
const eff = computed<BoxProps>(() => ({
  ...props,
  lampeY: st("lampe") ? lampeY.value : props.lampeY,
  lochY: st("loch") ? lochY.value : props.lochY,
  lampe2Y: st("lampe2") ? lampe2Y.value : props.lampe2Y,
  lampeX: st("abstand") ? (props.gegenstandX ?? 10) - abstand.value : props.lampeX,
  lichtAn: st("lichtAn") ? lichtAn.value : props.lichtAn,
  ballDa: st("ballDa") ? ballDa.value : props.ballDa,
  rau: st("rau") ? rau.value : props.rau,
  nebel: st("nebel") ? nebel.value : props.nebel,
}));

// Echtzeit: `ms` ist die Zeit seit Beginn des Ablaufs, Unendlich heißt: fertig (Standbild).
const ms = ref(Infinity);
let uhr: ReturnType<typeof setInterval> | undefined;
let ruhig = false;
const stoppen = () => {
  if (uhr !== undefined) clearInterval(uhr);
  uhr = undefined;
};
function los(): void {
  stoppen();
  if (ruhig) {
    ms.value = Infinity;
    return;
  }
  ms.value = 0;
  // die Zeit kommt von der Uhr, nicht vom Zählen der Bilder: so läuft der Ablauf in Echtzeit
  const start = performance.now();
  uhr = setInterval(() => {
    ms.value = performance.now() - start;
    if (fortschritt(ms.value) >= 1) stoppen();
  }, 16);
}
watch(
  () => props.abspielen,
  (n) => {
    if (n) los();
    else {
      stoppen();
      ms.value = Infinity;
    }
  },
);
onMounted(() => {
  ruhig = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
});
onBeforeUnmount(stoppen);

const hatNach = computed(() => !!(props.nachLampeX || props.nachLampe2Y || props.nachSchirmX || props.nachGegenstandX));
/** Bei Zeichnungen mit „nach“-Werten ist der Anfang vor dem Ablauf, sonst steht alles fertig da. */
const t = computed(() => (hatNach.value && !props.abspielen ? 0 : fortschritt(ms.value)));
const z = computed(() => zeichne(eff.value, t.value));

const S = 10;
const OX = 24;
const W = 352;
const OY = computed(() => RAND_OBEN * S + z.value.hoch * S);
const H = computed(() => OY.value + z.value.boden * S);
const X = (x: number) => OX + x * S;
const Y = (y: number) => OY.value - y * S;
const punkte = (liste: { x: number; y: number }[]) => liste.map((p) => `${X(p.x)},${Y(p.y)}`).join(" ");
const lin = computed(() => {
  if (!(st("lineal") && mitLineal.value && props.art === "blenden")) return [];
  const l = lineal(eff.value);
  const b = bruchVon(eff.value);
  return b ? brichLinie(l, b) : [l];
});
const uid = useId();
const pid = `schraffur-${uid}`;
const cid = `rahmen-${uid}`;
const satz = computed(() => {
  if (props.art === "blenden" && props.stellbar && props.stellbar.length > 0) {
    const h = fleckHoehe(blendenSzene(eff.value));
    return h === undefined ? "Das Licht trifft den Schirm nicht." : `Der Fleck liegt in ${zahl(h, 1)} cm Höhe.`;
  }
  if (props.art === "streuung" && props.stellbar && props.stellbar.length > 0) {
    const e = eff.value;
    const n = (props.punkteX ?? []).length;
    const wer = Array.from({ length: n }, (_, i) => i).filter((i) =>
      e.bild === "nebel" ? siehtMarke(nebelSzene(e), i) : siehtFleck(flaecheSzene(e), i),
    );
    const liste = wer.map(buchstabe).join(", ");
    if (e.bild === "nebel")
      return wer.length ? `Von der Seite leuchten: ${liste}.` : "Von der Seite leuchtet keine Marke.";
    return wer.length ? `Den Lichtfleck sehen: ${liste}.` : "Den Lichtfleck sieht keiner.";
  }
  if (props.art === "sehen" && props.bild === "einstieg") return siehtText(lichtAn.value, ballDa.value);
  if (props.art === "schatten" && props.stellbar && props.stellbar.length > 0) {
    const sz = schattenSzeneBei(eff.value, 0);
    const b = breiten(sz);
    // mit einer Lampe gibt es nur einen Schatten; die Wörter Kern- und Halbschatten kommen erst mit der zweiten Lampe
    return sz.lampen.length === 1
      ? `Der Schatten am Schirm ist ${zahl(b.kern, 1)} cm hoch.`
      : `Am Schirm: Kernschatten ${zahl(b.kern, 1)} cm, Halbschatten zusammen ${zahl(b.halb, 1)} cm.`;
  }
  return "";
});
</script>

<template>
  <div class="schattenbox">
    <svg :viewBox="`0 0 ${W} ${H}`" role="img" :aria-label="name">
      <defs>
        <pattern :id="pid" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="4" stroke="currentColor" stroke-width="1.4" />
        </pattern>
      </defs>
      <template v-for="(l, i) in lin" :key="'lineal' + i">
        <line :x1="X(l.a.x)" :y1="Y(l.a.y)" :x2="X(l.b.x)" :y2="Y(l.b.y)" class="l lineal-band" />
        <line :x1="X(l.a.x)" :y1="Y(l.a.y)" :x2="X(l.b.x)" :y2="Y(l.b.y)" class="l l-hilfs lineal" />
      </template>
      <clipPath :id="cid"><rect :x="0" :y="Y(z.hoch)" :width="W" :height="z.hoch * S" /></clipPath>
      <template v-for="(teil, i) in z.teile" :key="i">
        <line
          v-if="teil.art === 'linie'"
          :clip-path="['bank', 'tick', 'gitter'].includes(teil.stil) ? undefined : `url(#${cid})`"
          :x1="X(teil.a.x)"
          :y1="Y(teil.a.y)"
          :x2="X(teil.b.x)"
          :y2="Y(teil.b.y)"
          :class="['l', 'l-' + teil.stil]"
        />
        <ellipse
          v-else-if="teil.art === 'ellipse'"
          :cx="X(teil.c.x)"
          :cy="Y(teil.c.y)"
          :rx="teil.rx * S"
          :ry="teil.ry * S"
          :class="['f', 'f-' + teil.fuellung]"
        />
        <polygon
          v-else-if="teil.art === 'pfad'"
          :points="punkte(teil.punkte)"
          :class="['f', 'p-' + teil.fuellung]"
          :clip-path="`url(#${cid})`"
          :fill="teil.fuellung === 'schraffur' ? `url(#${pid})` : undefined"
        />
        <text v-else :x="X(teil.p.x)" :y="Y(teil.p.y)" :text-anchor="teil.anker" class="t">{{ teil.text }}</text>
      </template>
    </svg>
    <p v-if="satz" class="satz" :class="art === 'sehen' ? 'drei' : art === 'blenden' ? '' : 'zwei'" aria-live="polite">
      {{ satz }}
    </p>
    <div class="regler">
      <label v-if="st('lampe')">
        <span
          >Höhe der Lampe: <b>{{ zahl(lampeY) }}</b> cm</span
        >
        <input v-model.number="lampeY" type="range" min="1" max="12" step="1" />
      </label>
      <label v-if="st('lampe2')">
        <span
          >Höhe der Lampe 2: <b>{{ zahl(lampe2Y) }}</b> cm</span
        >
        <input v-model.number="lampe2Y" type="range" min="1" max="12" step="1" />
      </label>
      <label v-if="st('loch')">
        <span
          >Höhe des Lochs: <b>{{ zahl(lochY) }}</b> cm</span
        >
        <input v-model.number="lochY" type="range" min="1" max="12" step="1" />
      </label>
      <label v-if="st('abstand')">
        <span
          >{{ lampe2Y || props.lampe2Y ? "Abstand Lampen – Gegenstand" : "Abstand Lampe – Gegenstand" }}:
          <b>{{ zahl(abstand) }}</b> cm</span
        >
        <input v-model.number="abstand" type="range" min="4" max="8" step="1" />
      </label>
      <label v-if="st('lichtAn')" class="schalter">
        <input v-model="lichtAn" type="checkbox" />
        <span>Lampe an</span>
      </label>
      <label v-if="st('ballDa')" class="schalter">
        <input v-model="ballDa" type="checkbox" />
        <span>Ball da</span>
      </label>
      <label v-if="st('rau')" class="schalter">
        <input v-model="rau" type="checkbox" />
        <span>Fläche ist rau</span>
      </label>
      <label v-if="st('nebel')" class="schalter">
        <input v-model="nebel" type="checkbox" />
        <span>Nebel in der Luft</span>
      </label>
      <label v-if="st('lineal')" class="schalter">
        <input v-model="mitLineal" type="checkbox" />
        <span>Lineal anlegen</span>
      </label>
    </div>
  </div>
</template>

<style scoped>
.schattenbox {
  display: grid;
  gap: 0.5rem;
  max-width: 40rem;
}
svg {
  width: 100%;
  height: auto;
  border: 1px solid var(--page-border);
  border-radius: 0.25rem;
  background: var(--page-surface);
  color: var(--page-text);
}
.l {
  stroke: currentColor;
  stroke-linecap: round;
}
.l-strahl {
  stroke-width: 2;
}
.l-strich {
  stroke-width: 2;
  stroke-dasharray: 6 4;
}
.l-duenn {
  stroke-width: 1.2;
}
.l-hilfs {
  stroke-width: 1.5;
  stroke-dasharray: 2 4;
}
.l-wand {
  stroke-width: 4.5;
  stroke-linecap: butt;
}
.l-gitter {
  stroke-width: 0.6;
  opacity: 0.22;
}
.l-tick {
  stroke-width: 1.2;
}
.l-bank {
  stroke-width: 2.5;
}
.f {
  stroke: currentColor;
  stroke-width: 1.5;
}
.f-leer,
.p-leer {
  fill: var(--page-surface);
}
.f-strich {
  fill: none;
  stroke-dasharray: 1.5 3;
}
.p-hell {
  fill: currentColor;
  fill-opacity: 0.22;
}
.p-grau {
  fill: currentColor;
  fill-opacity: 0.5;
}
.lineal-band {
  stroke-width: 9;
  stroke-linecap: butt;
  opacity: 0.16;
}
.f-voll,
.p-voll {
  fill: currentColor;
}
.t {
  /* SCHRIFT in SchattenZeichnung.ts: 13,5 in einer viewBox von 352 sind bei 360 px Seitenbreite 11,3 px */
  font-size: 13.5px;
  fill: currentColor;
  paint-order: stroke;
  stroke: var(--page-surface);
  stroke-width: 3px;
  stroke-linejoin: round;
}
.satz {
  margin: 0;
  /* Platz für den längsten Satz: wird ein Satz kürzer, springt nichts darunter */
  min-height: 1.5em;
}
.satz.zwei {
  min-height: 3em;
}
.satz.drei {
  min-height: 4.5em;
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
.regler .schalter {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 2.75rem;
}
.regler input[type="range"] {
  min-height: 2.75rem;
  max-width: 100%;
}
.regler input[type="checkbox"] {
  width: 1.5rem;
  height: 1.5rem;
}
</style>
