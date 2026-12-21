<script setup lang="ts">
// Die Lichtbox: eine Anzeige zum Ausprobieren. Draufsicht auf ein Brett mit Raster, eine Lampe mit Strahl und je nach
// `art` ein Spiegel, eine Grenzfläche oder ein Glasblock, oder eine Glasfaser. Was Lernende ändern dürfen, steht in
// `stellbar`. Die Strahlen kommen aus `verfolge` (Licht.ts), dieselbe Rechnung, mit der die Aufgaben prüfen.
import { computed, ref, useId } from "vue";
import LichtZeichnung from "./LichtZeichnung.vue";
import { STOFFNAME, zahl } from "./Licht.ts";
import {
  BL,
  blockBild,
  blockRechnung,
  grenzeBild,
  grenzeRechnung,
  leiterBild,
  leiterRechnung,
  spiegelBild,
  spiegelRechnung,
} from "./LichtZeichnung.ts";

const props = defineProps<{
  /** Was die Lichtbox zeigt, für Bildschirmleser. */
  name: string;
  /** Spiegel, Grenzfläche oder Glasblock (glas), Glasfaser (lichtleiter). */
  art: "spiegel" | "glas" | "lichtleiter";
  /** Was Lernende ändern dürfen. */
  stellbar?: ("spiegel" | "einfall" | "stoff" | "richtung")[];
  /** Spiegel: Neigung des Lots vom Lot der Zeichnung in Grad (rechts positiv) und Lage der Lampe (links negativ). */
  lot?: number;
  lampe?: number;
  /** Spiegel: die Skala mit Gradzahlen, und der erste Spiegel gestrichelt zum Vergleichen. */
  skala?: boolean;
  vergleich?: boolean;
  /** Glas: der Stoff, der Einfallswinkel zum Lot, und ob der Strahl aus dem Stoff kommt. */
  stoff?: "wasser" | "glas" | "diamant";
  einfall?: number;
  innen?: boolean;
  /** Glas: ein Block mit zwei Flächen statt einer Grenzfläche. */
  block?: boolean;
  /** Lichtleiter: Winkel des Strahls zur Achse der Faser. */
  achse?: number;
}>();

// Eigene ids je Lichtbox: zwei Lichtboxen auf einer Seite teilen kein Feld
const id = useId();
const st = (k: "spiegel" | "einfall" | "stoff" | "richtung") => (props.stellbar ?? []).includes(k);
const lot = ref(props.lot ?? 0);
const einfall = ref(props.einfall ?? (props.block ? 25 : 40));
const achse = ref(props.achse ?? 30);
const stoff = ref<"wasser" | "glas" | "diamant">(props.stoff ?? "glas");
const innen = ref(props.innen ?? false);
const lampe = props.lampe ?? -30;
const lot0 = props.lot ?? 0;

const zeichnung = computed(() => {
  if (props.art === "spiegel")
    return spiegelBild({
      lot: lot.value,
      lampe,
      winkel: true,
      lotZahl: true,
      skala: props.skala ? "grad" : undefined,
      alt: props.vergleich && lot.value !== lot0 ? lot0 : undefined,
    });
  if (props.art === "glas" && props.block)
    return blockBild({
      stoff: stoff.value,
      dicke: 5,
      winkel: einfall.value,
      vorzeichen: -1,
      hoehe: 8,
      aus: "ganz",
      verlaengerung: true,
      winkelZahlen: true,
    });
  if (props.art === "glas")
    return grenzeBild({
      oben: "luft",
      unten: stoff.value,
      von: innen.value ? "unten" : "oben",
      einfall: einfall.value,
      winkel: true,
    });
  // der Lichtleiter ist eine Faser aus Glas (so definiert ihn die Seite)
  return leiterBild({ stoff: "glas", achse: achse.value, aus: "ganz", winkelZahlen: true, lot: true });
});

const ergebnis = computed(() => {
  if (props.art === "spiegel") {
    const r = spiegelRechnung(lot.value, lampe);
    if (!r.trifft) return "Der Strahl trifft die Rückseite des Spiegels.";
    // die Skala: 0 ist oben (senkrecht über dem Spiegel), die Zahlen zählen nach links und rechts
    const wo =
      Math.abs(r.aus) <= 90
        ? `zeigt auf die Skala bei ${zahl(Math.abs(r.aus), 0)}° ${r.aus < 0 ? "links" : "rechts"}`
        : `läuft schräg nach unten ${r.aus < 0 ? "links" : "rechts"}, an der Skala vorbei`;
    return `Einfallswinkel ${r.einfall}°, Ausfallswinkel ${r.einfall}°. Der zurückgeworfene Strahl ${wo}.`;
  }
  if (props.art === "glas" && props.block) {
    const r = blockRechnung({ stoff: stoff.value, dicke: 5, winkel: einfall.value, vorzeichen: -1, hoehe: 8 });
    const gerade = 8 - Math.tan((einfall.value * Math.PI) / 180) * (BL.rand - BL.links);
    const versatz = Math.abs(gerade - (r.punkte[r.punkte.length - 1] as { y: number }).y);
    return `Der Strahl kommt parallel zum einfallenden Strahl wieder heraus, aber um ${zahl(versatz, 1)} Kästchen verschoben (gepunktet: der Weg ohne Block).`;
  }
  if (props.art === "glas") {
    const r = grenzeRechnung("luft", stoff.value, innen.value ? "unten" : "oben", einfall.value);
    if (r.total)
      return `Der Strahl kommt nicht aus dem ${STOFFNAME[stoff.value]} heraus: Er wird ganz zurückgeworfen, wie an einem Spiegel.`;
    const brech = Math.round(r.brech ?? 0);
    if (einfall.value === 0)
      return "Einfallswinkel 0°, Brechungswinkel 0°. Der Strahl trifft senkrecht auf die Grenze und knickt nicht ab.";
    return `Einfallswinkel ${Math.round(einfall.value)}°, Brechungswinkel ${brech}°. Der Strahl wird ${brech < einfall.value ? "zum Lot hin" : "vom Lot weg"} gebrochen.`;
  }
  const r = leiterRechnung({ stoff: "glas", achse: achse.value });
  return r.bleibt
    ? `Winkel zum Lot an der Wand: ${r.einfall}°. Der Strahl wird ganz zurückgeworfen und bleibt in der Faser.`
    : `Winkel zum Lot an der Wand: ${r.einfall}°. Der Strahl tritt aus der Faser aus.`;
});

const einfallBereich = computed(() => (props.block ? { min: 10, max: 35 } : { min: 0, max: 85 }));
/** Die Knöpfe − und + neben den Reglern: ein Schritt von 1°, innerhalb der Grenzen des Reglers. */
function schritt(was: "lot" | "einfall" | "achse", d: number): void {
  const grenzen = { lot: [-40, 40], einfall: [einfallBereich.value.min, einfallBereich.value.max], achse: [10, 80] }[
    was
  ];
  const ziel = { lot, einfall, achse }[was];
  ziel.value = Math.min(grenzen[1] as number, Math.max(grenzen[0] as number, ziel.value + d));
}
</script>

<template>
  <div class="lichtbox-block">
    <LichtZeichnung :zeichnung="zeichnung" :beschreibung="`${name}. ${ergebnis}`" />
    <p class="ergebnis" aria-live="polite">{{ ergebnis }}</p>
    <div class="regler">
      <div v-if="st('spiegel') && art === 'spiegel'" class="reihe">
        <label :for="`${id}-spiegel`"
          >Spiegel drehen:
          <b>{{ lot === 0 ? "nicht gedreht" : `${Math.abs(lot)}° ${lot < 0 ? "links" : "rechts"}` }}</b></label
        >
        <div class="stell">
          <button type="button" aria-label="Spiegel nach links drehen" @click="schritt('lot', -1)">−</button>
          <input :id="`${id}-spiegel`" v-model.number="lot" type="range" min="-40" max="40" step="1" />
          <button type="button" aria-label="Spiegel nach rechts drehen" @click="schritt('lot', 1)">+</button>
        </div>
      </div>
      <div v-if="st('einfall') && art === 'glas'" class="reihe">
        <label :for="`${id}-einfall`"
          >Einfallswinkel: <b>{{ einfall }}</b
          >°</label
        >
        <div class="stell">
          <button type="button" aria-label="Einfallswinkel kleiner" @click="schritt('einfall', -1)">−</button>
          <input
            :id="`${id}-einfall`"
            v-model.number="einfall"
            type="range"
            :min="einfallBereich.min"
            :max="einfallBereich.max"
            step="1"
          />
          <button type="button" aria-label="Einfallswinkel größer" @click="schritt('einfall', 1)">+</button>
        </div>
      </div>
      <div v-if="st('einfall') && art === 'lichtleiter'" class="reihe">
        <label :for="`${id}-achse`"
          >Winkel zur Achse: <b>{{ achse }}</b
          >°</label
        >
        <div class="stell">
          <button type="button" aria-label="Winkel kleiner" @click="schritt('achse', -1)">−</button>
          <input :id="`${id}-achse`" v-model.number="achse" type="range" min="10" max="80" step="1" />
          <button type="button" aria-label="Winkel größer" @click="schritt('achse', 1)">+</button>
        </div>
      </div>
      <label v-if="st('stoff') && art === 'glas'" class="auswahl">
        <span>Stoff</span>
        <select v-model="stoff">
          <option value="wasser">Wasser</option>
          <option value="glas">Glas</option>
          <option value="diamant">Diamant</option>
        </select>
      </label>
      <label v-if="st('richtung') && art === 'glas' && !block" class="auswahl">
        <span>Der Strahl kommt aus</span>
        <select v-model="innen">
          <option :value="false">der Luft</option>
          <option :value="true">dem Stoff</option>
        </select>
      </label>
    </div>
  </div>
</template>

<style scoped>
.lichtbox-block {
  display: grid;
  gap: 0.5rem;
  max-width: 40rem;
}
.ergebnis {
  margin: 0;
}
.regler {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
  gap: 0.75rem 1rem;
}
.reihe,
.auswahl {
  display: grid;
  gap: 0.25rem;
}
.stell {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.stell input {
  flex: 1;
  min-width: 0;
  min-height: 2.75rem;
}
.stell button {
  flex: none;
  min-width: 2.75rem;
  min-height: 2.75rem;
  border: 1px solid var(--page-accent);
  border-radius: 0.25rem;
  background: var(--page-accent);
  color: var(--page-on-accent);
  font-size: 1.25rem;
}
.auswahl select {
  min-height: 2.75rem;
  max-width: 100%;
}
</style>
