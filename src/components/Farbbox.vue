<script setup lang="ts">
// Die Farbbox: Licht aus Anteilen (R, G, B) läuft von der Lampe durch Filter zu einem Körper, einem Schirm oder dem Auge,
// oder durch ein Prisma. Sie ist nur eine Anzeige. Die Rechnung steht in Farbe.ts, dieselbe, mit der die Aufgaben prüfen.
// Keine eigenen Farben: Strahlen sind durchgezogen und tragen ihren Namen (R, G, B) am Ende; neben jedem Strahl der Kette
// stehen drei Felder (gefüllt: da, leer: nicht da) und der Name der Farbe als Text. Gepunktet: der Weg ohne Prisma.
import { computed, onBeforeUnmount, onMounted, ref, useId, watch } from "vue";
import {
  ANTEILE,
  FILTER_OPTIONEN,
  FILTER_X,
  KOERPER_OPTIONEN,
  LAMPE_X,
  LICHT_OPTIONEN,
  SCHIRM_X,
  beschreibeBox,
  farbname,
  fortschrittBei,
  kette,
  legende,
  norm,
  prismaAnsicht,
  prismaSzene,
  teilweg,
  zeilenName,
  zeilen,
  zeilenBruch,
} from "./Farbe.ts";
import type { Anteil, Linie, Zeile } from "./Farbe.ts";

const props = defineProps<{
  /** Was die Box zeigt, für Bildschirmleser. */
  name: string;
  art: "kette" | "prisma";
  /** Die Anteile der Lampe, zum Beispiel „RGB“ (weiß), „RG“ (gelb), „“ (aus). */
  lampe: string;
  /** Der Durchlass jedes Filters; „RGB“ ist ein klarer Filter. */
  filter?: string[];
  /** Was der Körper zurückwirft („“: nichts); fehlt die Angabe, gibt es keinen Körper. */
  koerper?: string;
  koerperName?: string;
  koerperDurch?: string;
  sendet?: string;
  /** Wer am Ende hinsieht. */
  sicht?: "auge" | "schirm" | "keins";
  /** Beim Prisma: wohin die Spitze zeigt. */
  spitze?: "oben" | "unten";
  /** Was Lernende ändern dürfen. */
  stellbar?: ("lampe" | "filter" | "koerper" | "spitze")[];
  /** Das Ergebnis ist noch verdeckt (die Aufgabe ist noch nicht geprüft). */
  verdeckt?: boolean;
  /** Zählt hoch, wenn der Ablauf in Echtzeit vorgeführt werden soll. */
  abspielen?: number;
  /** Blendet den Knopf „Licht laufen lassen“ aus. */
  ohneKnopf?: boolean;
  /** Nennt bei jeder Stufe auch, was sie verschluckt. */
  verschluckt?: boolean;
  /** Solange verdeckt: nur die Farben von Lampe, Filter und Körper als Namen zeigen, ihre Felder erst nach „Prüfen“. */
  namen?: boolean;
}>();

const uid = useId();
const st = (k: "lampe" | "filter" | "koerper" | "spitze") => (props.stellbar ?? []).includes(k);
const lampe = ref(norm(props.lampe));
const filter = ref((props.filter ?? []).map(norm));
const koerper = ref<string | undefined>(props.koerper === undefined ? undefined : norm(props.koerper));
const spitze = ref<"oben" | "unten">(props.spitze ?? "oben");
watch(
  () => [props.lampe, props.filter, props.koerper, props.spitze],
  () => {
    lampe.value = norm(props.lampe);
    filter.value = (props.filter ?? []).map(norm);
    koerper.value = props.koerper === undefined ? undefined : norm(props.koerper);
    spitze.value = props.spitze ?? "oben";
  },
);
const sicht = computed(() => props.sicht ?? (koerper.value === undefined ? "schirm" : "auge"));
// In der Kette mit Knopf steht das Ergebnis erst da, wenn das Licht gelaufen ist: erst vorhersagen, dann prüfen.
const gelaufen = ref(props.ohneKnopf === true || props.art !== "kette");
const verdeckt = computed(() => props.verdeckt === true || !gelaufen.value);

// Echtzeit: `ms` ist die Zeit seit dem Start. Unendlich heißt: alles steht da (Standbild).
const ms = ref(Infinity);
const laeuft = ref(false);
let uhr: ReturnType<typeof setInterval> | undefined;
let ruhig = false;
const stoppen = () => {
  if (uhr !== undefined) clearInterval(uhr);
  uhr = undefined;
  laeuft.value = false;
};
function los(): void {
  stoppen();
  gelaufen.value = true;
  if (ruhig) {
    ms.value = Infinity;
    return;
  }
  ms.value = 0;
  laeuft.value = true;
  // die Zeit kommt von der Uhr, nicht vom Zählen der Bilder
  const start = performance.now();
  uhr = setInterval(() => {
    ms.value = performance.now() - start;
    if (fortschrittBei(ms.value) >= 1) {
      ms.value = Infinity;
      stoppen();
    }
  }, 16);
}
// nach den anderen Beobachtern, damit ein gleichzeitiges Umstellen (Prisma drehen) den Ablauf nicht abbricht
watch(() => props.abspielen, los, { flush: "post" });
watch([lampe, filter, koerper, spitze], () => {
  stoppen();
  ms.value = Infinity;
  if (props.art === "kette" && props.ohneKnopf !== true) gelaufen.value = false;
});
onMounted(() => {
  ruhig = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
});
onBeforeUnmount(stoppen);
const p = computed(() => (ms.value === Infinity ? 1 : fortschrittBei(ms.value)));

// ---------------------------------------------------------------------------------------------------------------
// Kette

const BX = 44;
const ketteSzene = computed(() => ({
  lampe: lampe.value,
  filter: filter.value,
  koerper: koerper.value,
  koerperName: props.koerperName,
  koerperDurch: props.koerperDurch,
  sendet: props.sendet,
  sicht: sicht.value,
}));
const lauf = computed(() => kette(ketteSzene.value));
const layout = computed(() => zeilen(lauf.value, sicht.value, props.verschluckt === true));
const nAnim = computed(() => layout.value.zeilen.filter((z) => z.anim >= 0).length);
const bruch = (z: Zeile): number => (z.anim < 0 ? 1 : zeilenBruch(p.value, z.anim, nAnim.value));
const mitte = (z: Zeile): number => z.y + z.h / 2;
/** Ein Strahl läuft von der Mitte der Stufe davor bis zur Mitte der Stufe danach. */
const strahlVon = (i: number): { y1: number; y2: number } => {
  const z = layout.value.zeilen[i] as Zeile;
  const davor = layout.value.zeilen[i - 1];
  const danach = layout.value.zeilen[i + 1];
  return { y1: davor ? mitte(davor) : z.y, y2: danach ? mitte(danach) : z.y + z.h };
};
const base = (z: Zeile, i: number): number => z.y + 4 + 17 * i + 13;
/** Die Felder und der Name einer Linie stehen da, wenn ihr Ergebnis nicht mehr verdeckt ist und der Strahl angekommen ist. */
const nurNamen = computed(() => verdeckt.value && props.namen === true);
const streifenDa = (z: Zeile, l: Linie): boolean =>
  !((z.ergebnis || l.ergebnis) && verdeckt.value) && !nurNamen.value && bruch(z) >= 1;
/** Vor „Prüfen“ in einer Aufgabe mit Namen: die Farbe der Stufe als Wort statt der Felder. */
const nameDa = (z: Zeile, l: Linie): boolean => nurNamen.value && !(z.ergebnis || l.ergebnis);
/** Die Zeilen einer Stufe: in einer Aufgabe mit Namen vor „Prüfen“ nur „Farbe: …“ (oder „leuchtet selbst: …“). */
const sichtbar = (z: Zeile): Linie[] => (nurNamen.value && z.name ? [z.name] : z.linien);
/** Der Name neben den Feldern: bei Lampe und Stufen „nichts“ statt „dunkel“, bei Strahl, Auge und Schirm die Farbe. */
const wort = (z: Zeile, l: Linie): string =>
  ["lampe", "filter", "koerper"].includes(z.typ) ? zeilenName(l.licht) : farbname(l.licht);
const textY = (z: Zeile, j: number): number => (z.typ === "strahl" ? mitte(z) + 4 : base(z, j + 1));
const strahlZeigt = (z: Zeile, a: Anteil): boolean => z.licht.includes(a) && !(z.ergebnis && verdeckt.value);
const feld = (licht: string, a: Anteil): boolean => licht.includes(a);

// ---------------------------------------------------------------------------------------------------------------
// Prisma

const SC = 3.7;
const XMIN = -32;
const sz = computed(() => prismaSzene(spitze.value));
const vz = computed(() => (spitze.value === "oben" ? 1 : -1));
const ymax = computed(() => (spitze.value === "oben" ? 22 : 18));
const ymin = computed(() => (spitze.value === "oben" ? -18 : -22));
const hoehePrisma = computed(() => (ymax.value - ymin.value) * SC);
const px = (x: number): number => (x - XMIN) * SC;
const py = (y: number): number => (ymax.value - y) * SC;
const pfad = (pts: readonly { x: number; y: number }[]): string =>
  pts.map((q) => `${px(q.x).toFixed(1)},${py(q.y).toFixed(1)}`).join(" ");
const plattenFilter = computed(() => filter.value[0]);
const filterDurch = computed(() => plattenFilter.value ?? "");
/** Die Felder des Filters stehen links neben der Platte, auf der Seite, auf der keine Strahlen laufen. */
const feldX = computed(() => px(FILTER_X) - 8 - 54);
const feldY = computed(() => (vz.value > 0 ? py(pa.value.plateMitte - 7) + 4 : py(pa.value.plateMitte + 7) - 19));
const pa = computed(() =>
  prismaAnsicht(sz.value, lampe.value, plattenFilter.value, koerper.value, verdeckt.value, props.namen === true),
);

// ---------------------------------------------------------------------------------------------------------------
// Auswahlfelder und Beschreibung

const setLampe = (e: Event): void => void (lampe.value = norm((e.target as HTMLSelectElement).value.replace("-", "")));
const setFilter = (i: number, e: Event): void =>
  void (filter.value = filter.value.map((f, j) => (j === i ? norm((e.target as HTMLSelectElement).value) : f)));
const setKoerper = (e: Event): void => {
  const w = (e.target as HTMLSelectElement).value;
  koerper.value = w === "-" ? undefined : norm(w.replace("+", ""));
};
const beschreibung = computed(() =>
  beschreibeBox(
    props.art,
    props.name,
    lampe.value,
    spitze.value,
    verdeckt.value ? undefined : { sicht: sicht.value, licht: lauf.value.ende },
    nurNamen.value,
  ),
);
</script>

<template>
  <div class="farbbox">
    <svg v-if="art === 'kette'" :viewBox="`0 0 320 ${layout.hoehe}`" role="img" :aria-label="beschreibung">
      <defs>
        <pattern :id="`${uid}-R`" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="6" stroke="currentColor" stroke-width="2" stroke-opacity="0.45" />
        </pattern>
        <pattern :id="`${uid}-G`" width="5" height="5" patternUnits="userSpaceOnUse">
          <circle cx="2.5" cy="2.5" r="1.3" fill="currentColor" fill-opacity="0.5" />
        </pattern>
        <pattern :id="`${uid}-B`" width="5" height="5" patternUnits="userSpaceOnUse">
          <line x1="0" y1="2.5" x2="5" y2="2.5" stroke="currentColor" stroke-width="1.5" stroke-opacity="0.45" />
        </pattern>
      </defs>
      <!-- Strahlen unter den Stufen -->
      <g v-for="(z, i) in layout.zeilen" :key="'s' + i">
        <g v-if="z.typ === 'strahl'">
          <line
            v-if="ANTEILE.some((a) => strahlZeigt(z, a))"
            :x1="BX"
            :y1="strahlVon(i).y1"
            :x2="BX"
            :y2="strahlVon(i).y1 + (strahlVon(i).y2 - strahlVon(i).y1) * bruch(z)"
            class="strahl"
          />
        </g>
      </g>
      <g v-for="(z, i) in layout.zeilen" :key="i">
        <g v-if="z.typ === 'lampe'">
          <circle :cx="BX" :cy="mitte(z)" r="10" class="koerper" />
          <path
            :d="`M${BX - 15} ${mitte(z)} h-4 M${BX + 15} ${mitte(z)} h4 M${BX - 11} ${mitte(z) - 11} l-3 -3 M${BX + 11} ${mitte(z) - 11} l3 -3`"
            class="strich"
          />
        </g>
        <rect v-else-if="z.typ === 'filter'" :x="BX - 30" :y="mitte(z) - 5" width="60" height="10" class="koerper" />
        <g v-else-if="z.typ === 'koerper' && sendet">
          <!-- Leuchtschild: eckig, mit Strichen wie die Lampe, weil es selbst Licht sendet -->
          <rect :x="BX - 18" :y="mitte(z) - 10" width="36" height="20" rx="2" class="koerper" />
          <path
            :d="`M${BX - 23} ${mitte(z)} h-4 M${BX + 23} ${mitte(z)} h4 M${BX - 20} ${mitte(z) - 13} l-3 -3 M${BX + 20} ${mitte(z) - 13} l3 -3`"
            class="strich"
          />
        </g>
        <rect
          v-else-if="z.typ === 'koerper'"
          :x="BX - 18"
          :y="mitte(z) - 12"
          width="36"
          height="24"
          :rx="12"
          class="koerper"
        />
        <g v-else-if="z.typ === 'auge'">
          <ellipse :cx="BX" :cy="mitte(z)" rx="18" ry="9" class="koerper" />
          <circle :cx="BX" :cy="mitte(z)" r="4" class="voll" />
        </g>
        <rect
          v-else-if="z.typ === 'schirm'"
          :x="BX - 30"
          :y="mitte(z) - 4"
          width="60"
          height="8"
          class="koerper schirmbalken"
        />

        <text v-if="z.typ !== 'strahl'" x="88" :y="base(z, 0)" class="titel">{{ z.titel }}</text>
        <g v-for="(l, j) in sichtbar(z)" :key="j">
          <text x="88" :y="textY(z, j)" class="klein">{{ l.text }}</text>
          <g v-if="streifenDa(z, l)">
            <g v-for="(a, k) in ANTEILE" :key="a">
              <rect
                :x="186 + k * 18"
                :y="textY(z, j) - 12"
                width="18"
                height="15"
                :fill="feld(l.licht, a) ? `url(#${uid}-${a})` : 'none'"
                :class="['feld', { da: feld(l.licht, a) }]"
              />
              <text
                :x="195 + k * 18"
                :y="textY(z, j) - 1"
                text-anchor="middle"
                :class="['buchstabe', { da: feld(l.licht, a) }]"
              >
                {{ a }}
              </text>
            </g>
            <text x="246" :y="textY(z, j)" class="klein">{{ wort(z, l) }}</text>
          </g>
          <text v-else-if="nameDa(z, l)" x="186" :y="textY(z, j)" class="titel">{{ zeilenName(l.licht) }}</text>
          <text v-else-if="(z.ergebnis || l.ergebnis) && verdeckt" x="186" :y="textY(z, j)" class="klein">?</text>
        </g>
      </g>
    </svg>

    <svg v-else :viewBox="`0 0 320 ${hoehePrisma}`" role="img" :aria-label="beschreibung">
      <defs>
        <pattern :id="`${uid}-F`" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="5" stroke="currentColor" stroke-width="1" />
        </pattern>
        <pattern :id="`${uid}-R`" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="6" stroke="currentColor" stroke-width="2" stroke-opacity="0.45" />
        </pattern>
        <pattern :id="`${uid}-G`" width="5" height="5" patternUnits="userSpaceOnUse">
          <circle cx="2.5" cy="2.5" r="1.3" fill="currentColor" fill-opacity="0.5" />
        </pattern>
        <pattern :id="`${uid}-B`" width="5" height="5" patternUnits="userSpaceOnUse">
          <line x1="0" y1="2.5" x2="5" y2="2.5" stroke="currentColor" stroke-width="1.5" stroke-opacity="0.45" />
        </pattern>
      </defs>
      <!-- Linie ohne Prisma -->
      <line :x1="px(LAMPE_X)" :y1="py(sz.lampeY)" :x2="px(SCHIRM_X)" :y2="py(sz.lampeY)" class="gepunktet strich" />
      <text :x="px(8)" :y="py(sz.lampeY) + (vz > 0 ? -5 : 14)" class="klein">ohne Prisma</text>
      <!-- Lampe -->
      <circle :cx="px(LAMPE_X)" :cy="py(sz.lampeY)" r="6" class="koerper" />
      <text :x="px(LAMPE_X) - 6" :y="py(sz.lampeY) + (vz > 0 ? -10 : 18)" class="klein">
        Lampe: {{ zeilenName(lampe) }}
      </text>
      <!-- Prisma -->
      <polygon :points="pfad(sz.prisma)" class="koerper" />
      <!-- Strahlen -->
      <polyline
        v-for="s in pa.strahlen"
        :key="s.a"
        :points="pfad(teilweg(s.punkte, verdeckt ? 1 : p))"
        class="strahl"
        fill="none"
      />
      <!-- Filter -->
      <g v-if="plattenFilter !== undefined">
        <rect
          :x="px(FILTER_X) - 3"
          :y="py(pa.plateMitte + 7)"
          width="6"
          :height="14 * SC"
          class="koerper"
          :fill="`url(#${uid}-F)`"
        />
        <text
          :x="px(FILTER_X)"
          :y="vz > 0 ? py(pa.plateMitte + 7) - 4 : py(pa.plateMitte - 7) + 14"
          text-anchor="middle"
          class="klein halo"
        >
          Filter
        </text>
        <!-- welche Anteile der Filter durchlässt: gefülltes Feld = geht durch; in einer Aufgabe mit Namen erst nach „Prüfen“ -->
        <text v-if="nurNamen" :x="feldX + 27" :y="feldY + 11" text-anchor="middle" class="titel halo">
          {{ zeilenName(filterDurch) }}
        </text>
        <g v-for="(a, k) in nurNamen ? [] : ANTEILE" :key="'ff' + a">
          <rect
            :x="feldX + k * 18"
            :y="feldY"
            width="18"
            height="15"
            :fill="feld(filterDurch, a) ? `url(#${uid}-${a})` : 'none'"
            :class="['feld', { da: feld(filterDurch, a) }]"
          />
          <text
            :x="feldX + 9 + k * 18"
            :y="feldY + 11"
            text-anchor="middle"
            :class="['buchstabe', { da: feld(filterDurch, a) }]"
          >
            {{ a }}
          </text>
        </g>
      </g>
      <!-- Schirm und Flecken -->
      <line :x1="px(SCHIRM_X)" :y1="py(pa.schirmOben)" :x2="px(SCHIRM_X)" :y2="py(pa.schirmUnten)" class="schirm" />
      <text
        v-if="koerper !== undefined"
        :x="px(SCHIRM_X)"
        :y="py(vz > 0 ? pa.schirmOben : pa.schirmUnten) + (vz > 0 ? -4 : 12)"
        text-anchor="middle"
        class="klein"
      >
        {{ nurNamen ? `Karte: ${zeilenName(koerper)}` : "Karte" }}
      </text>
      <g v-for="a in ANTEILE" :key="'m' + a">
        <template v-if="p >= 1 || verdeckt">
          <line
            v-if="pa.hell[a] === undefined"
            :x1="px(SCHIRM_X) - 5"
            :x2="px(SCHIRM_X) + 5"
            :y1="py(sz.treffer[a].y)"
            :y2="py(sz.treffer[a].y)"
            class="strich"
          />
          <circle
            v-else
            :cx="px(SCHIRM_X)"
            :cy="py(sz.treffer[a].y)"
            r="4.5"
            :class="pa.hell[a] ? 'voll' : 'koerper'"
          />
          <text :x="px(SCHIRM_X) + 9" :y="py(sz.treffer[a].y) + 4" class="klein">{{ pa.text[a] }}</text>
        </template>
      </g>
    </svg>

    <p class="legende">
      {{
        legende(art, koerper !== undefined, art === "prisma" && plattenFilter !== undefined, verdeckt, namen === true)
      }}
    </p>
    <div v-if="stellbar && stellbar.length > 0" class="regler">
      <label v-if="st('lampe')">
        <span>Lampe</span>
        <select :value="lampe === '' ? '-' : lampe" @change="setLampe">
          <option v-for="o in LICHT_OPTIONEN" :key="o.wert" :value="o.wert">{{ o.text }}</option>
        </select>
      </label>
      <label v-for="(f, i) in st('filter') ? filter : []" :key="'f' + i">
        <span>{{ filter.length > 1 ? `Filter ${i + 1}` : "Filter" }}</span>
        <select :value="f" @change="setFilter(i, $event)">
          <option v-for="o in FILTER_OPTIONEN" :key="o.wert" :value="o.wert">{{ o.text }}</option>
        </select>
      </label>
      <label v-if="st('koerper')">
        <span>{{ art === "prisma" ? "Karte" : "Körper" }}</span>
        <select :value="koerper === undefined ? '-' : koerper === '' ? '+' : koerper" @change="setKoerper">
          <option v-for="o in KOERPER_OPTIONEN" :key="o.wert" :value="o.wert">{{ o.text }}</option>
        </select>
      </label>
      <label v-if="st('spitze')">
        <span>Prisma</span>
        <select v-model="spitze">
          <option value="oben">Spitze oben</option>
          <option value="unten">Spitze unten</option>
        </select>
      </label>
    </div>
    <div v-if="!ohneKnopf" class="aktionen">
      <button type="button" @click="los">{{ laeuft ? "Neu starten" : "Licht laufen lassen" }}</button>
    </div>
  </div>
</template>

<style scoped>
.farbbox {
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
.klein,
.titel,
.buchstabe {
  font-size: 12px;
  fill: currentColor;
}
.titel,
.buchstabe.da {
  font-weight: 700;
}
.halo,
.buchstabe {
  paint-order: stroke;
  stroke: var(--page-surface);
  stroke-width: 3px;
  stroke-linejoin: round;
}
.buchstabe:not(.da) {
  fill: var(--page-muted);
}
.feld {
  stroke: currentColor;
  stroke-width: 1.2;
}
.feld:not(.da) {
  stroke-dasharray: 3 2;
  opacity: 0.8;
}
.strahl {
  stroke: currentColor;
  stroke-width: 2.4;
  fill: none;
}
.koerper {
  fill: var(--page-surface);
  stroke: currentColor;
  stroke-width: 2;
}
.gepunktet {
  stroke-dasharray: 1.5 3;
}
.schirmbalken {
  stroke-width: 3;
}
.schirm {
  stroke: currentColor;
  stroke-width: 4;
}
.voll {
  fill: currentColor;
  stroke: currentColor;
}
.strich {
  stroke: currentColor;
  stroke-width: 1.5;
  fill: none;
}
.legende {
  margin: 0;
  font-size: 0.9rem;
  color: var(--page-muted);
}
.regler {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(13rem, 100%), 1fr));
  gap: 0.5rem;
}
.regler label {
  display: grid;
  gap: 0.25rem;
  min-width: 0;
}
.regler select {
  min-height: 2.75rem;
  width: 100%;
  min-width: 0;
}
.aktionen button {
  min-height: 2.75rem;
  padding: 0 1rem;
  border: 1px solid var(--page-accent);
  border-radius: 0.25rem;
  background: var(--page-accent);
  color: var(--page-on-accent);
}
</style>
