// Aufgaben zur Reflexion: Spiegel drehen, die Drehung des Strahls vorhersagen, Winkel zum Lot ablesen. Die Szene steht in
// `task.daten`; Zeichnung und Prüfung rechnen mit `spiegelRechnung` und `verfolge` aus LichtZeichnung.ts und Licht.ts.
import { wahl, zufall } from "./Licht.ts";
import {
  KETTE_MARKEN,
  ketteBild,
  ketteRechnung,
  markenNummer,
  spiegelBild,
  spiegelRechnung,
  trifftZiel,
} from "./LichtZeichnung.ts";
import type { KetteParam } from "./LichtZeichnung.ts";
import { ganz } from "./LichtTypen.ts";
import type { ArtDef, Task } from "./LichtTypen.ts";

const num = (task: Task, k: string): number => Number(task.daten[k]);
const wiederhole = <T>(versuche: number, f: () => T | undefined, notfall: T): T => {
  for (let i = 0; i < versuche; i++) {
    const x = f();
    if (x !== undefined) return x;
  }
  return notfall;
};

// ---------------------------------------------------------------------------------------------------------------
// 1. Den Spiegel so drehen, dass der Strahl das Ziel trifft

const drehen: ArtDef = {
  fest: true,
  erzeuge(seed) {
    const next = zufall(seed);
    const lampe = (next() < 0.5 ? -1 : 1) * wahl(next, [20, 30, 40, 50, 60]);
    // Das Ziel liegt zwischen den Marken der Skala (kein Vielfaches von 10°): die Mitte nach Augenmaß trifft den Ring nicht,
    // die Gradzahlen von Lampe und Ziel muss man ablesen und das Lot genau zwischen beide legen.
    const [ziel, lot] = wiederhole<[number, number]>(
      80,
      () => {
        const z = (next() < 0.5 ? -1 : 1) * (7 + Math.floor(next() * 64));
        const l = (z + lampe) / 2;
        return z % 10 !== 0 && Math.abs(l) <= 35 && Math.abs(z - lampe) >= 30 ? [z, Math.round(l)] : undefined;
      },
      [33, 1],
    );
    return {
      art: "spiegel-drehen",
      frage:
        "Drehe den Spiegel so, dass der zurückgeworfene Strahl den Ring trifft. Mit dem Regler legst du fest, wohin das Lot zeigt.",
      eingabe: "regler",
      regler: { min: -45, max: 45, name: "Lot zeigt", einheit: "°" },
      optionen: [],
      richtig: lot,
      einheit: "°",
      daten: { lampe, ziel },
      fall: Math.sign(lampe) === Math.sign(ziel) ? "gleiche-seite" : "gegenueber",
    };
  },
  pruefe: (task, answer) => typeof answer === "number" && trifftZiel(answer, num(task, "lampe"), num(task, "ziel")),
  grund(task, answer) {
    if (typeof answer !== "number") return "Stelle den Spiegel mit dem Regler ein.";
    if (answer === task.daten["ziel"])
      return "Du hast das Lot auf den Ring gerichtet. Der Strahl läuft aber so weit auf der anderen Seite des Lots weg, wie die Lampe auf ihrer Seite vom Lot entfernt ist.";
    const r = spiegelRechnung(answer, num(task, "lampe"));
    const seite = !r.trifft ? "" : r.aus < num(task, "ziel") ? "links vom Ring" : "rechts vom Ring";
    return `${seite === "" ? "Der Strahl trifft den Spiegel von hinten." : `Der Strahl geht ${seite} vorbei.`} Einfalls- und Ausfallswinkel sind gleich groß. Überlege, wo das Lot liegen muss, damit der Strahl zum Ring läuft.`;
  },
  naiv: (task) => num(task, "ziel"),
  falsch: (task) => (Number(task.richtig) > 0 ? Number(task.richtig) - 10 : Number(task.richtig) + 10),
  bild(task, answer, ms) {
    return spiegelBild({
      lot: typeof answer === "number" ? answer : 0,
      lampe: num(task, "lampe"),
      skala: "grad",
      ziel: num(task, "ziel"),
      winkel: true,
      lotZahl: true,
      aus: ganz(ms),
    });
  },
  angaben: (task) =>
    `Die Lampe steht bei ${Math.abs(num(task, "lampe"))}° ${num(task, "lampe") < 0 ? "links" : "rechts"}, der Ring bei ${Math.abs(num(task, "ziel"))}° ${num(task, "ziel") < 0 ? "links" : "rechts"} (gemessen vom Lot der Zeichnung nach oben).`,
  beschreibung: () =>
    "Ein kleiner Spiegel in der Mitte einer Winkelskala. Eine Lampe sendet einen Strahl auf den Spiegel. Auf der Skala steht ein Ring als Ziel. Das Lot, die Senkrechte auf dem Spiegel, ist gestrichelt.",
  about: {
    task: "Ein Spiegel liegt in der Mitte einer Winkelskala, eine Lampe leuchtet auf ihn, ein Ring auf der Skala ist das Ziel. Das Kind stellt mit einem Regler ein, wohin das Lot des Spiegels zeigt; danach läuft der zurückgeworfene Strahl in Echtzeit.",
    mistake: "Das Lot auf das Ziel gerichtet, als zeige der Spiegel wie ein Zeigefinger.",
  },
};

// ---------------------------------------------------------------------------------------------------------------
// 2. Der Spiegel dreht sich um α: auf welche Marke trifft der Strahl jetzt?

const MARKE_MIN = 1;
const MARKE_MAX = 17;

function dreht(task: Task): { lot0: number; lot1: number; lampe: number } {
  const lot0 = num(task, "lot0");
  return { lot0, lot1: lot0 + num(task, "drehung"), lampe: num(task, "lampe") };
}
const markeNach = (lot: number, lampe: number): number => markenNummer(spiegelRechnung(lot, lampe).aus);

const dreht2: ArtDef = {
  fest: true,
  erzeuge(seed) {
    const next = zufall(seed);
    const lampe = wahl(next, [-50, -40, -30, 30, 40, 50]);
    const [lot0, drehung] = wiederhole<[number, number]>(
      80,
      () => {
        const l0 = wahl(next, [-10, -5, 0, 5, 10]);
        const d = wahl(next, [-1, 1]) * wahl(next, [10, 15, 20, 25]);
        const a0 = spiegelRechnung(l0, lampe).aus;
        const a1 = spiegelRechnung(l0 + d, lampe).aus;
        const ok =
          Math.abs(a0) <= 70 &&
          Math.abs(a1) <= 70 &&
          Math.abs(a0 - lampe) >= 30 &&
          Math.abs(a1 - lampe) >= 20 &&
          Math.abs(l0 + d - lampe) < 80;
        return ok ? [l0, d] : undefined;
      },
      [0, 10],
    );
    const a1 = spiegelRechnung(lot0 + drehung, lampe).aus;
    return {
      art: "spiegel-dreht",
      frage:
        "Der Spiegel wird gedreht, die Lampe bleibt stehen. Die gestrichelte Linie ist der Spiegel von vorher, der Ring liegt um die Marke von vorher. Die Marken sind die Zahlen am Bogen, sie liegen 10° auseinander. Auf welche Marke trifft der zurückgeworfene Strahl jetzt?",
      eingabe: "regler",
      regler: { min: MARKE_MIN, max: MARKE_MAX, name: "Marke", einheit: "" },
      optionen: [],
      richtig: markenNummer(a1),
      einheit: "",
      daten: { lampe, lot0, drehung },
      fall: drehung > 0 ? "rechts-herum" : "links-herum",
    };
  },
  pruefe: (task, answer) => answer === task.richtig,
  grund(task, answer) {
    if (answer === dreht2.naiv(task))
      return "Du hast die Marke so viele Grad weitergelegt, wie der Spiegel gedreht wurde. Vergleiche den Winkel zum Lot vorher und nachher, und überlege, wie sich Einfalls- und Ausfallswinkel ändern.";
    return "Deine Marke passt nicht. Zeichne das Lot vorher und nachher ein und lies ab, wie sich der Einfallswinkel ändert. Achte auch darauf, nach welcher Seite sich der Strahl bewegt.";
  },
  naiv(task) {
    const { lot0, lampe } = dreht(task);
    const alt = markeNach(lot0, lampe);
    return alt + Math.round(num(task, "drehung") / 10);
  },
  falsch: (task) => (Number(task.richtig) < MARKE_MAX ? Number(task.richtig) + 1 : Number(task.richtig) - 1),
  bild(task, answer, ms) {
    const { lot0, lot1, lampe } = dreht(task);
    const richtig = ms !== undefined && answer === task.richtig;
    return spiegelBild({
      lot: lot1,
      lampe,
      alt: lot0,
      skala: "nummer",
      ring: markeNach(lot0, lampe),
      marke: typeof answer === "number" ? answer : undefined,
      aus: richtig ? (ms as number) : "nein",
    });
  },
  angaben(task) {
    const { lot0, lampe } = dreht(task);
    const d = num(task, "drehung");
    return `Der Spiegel dreht sich um ${Math.abs(d)}° ${d > 0 ? "im Uhrzeigersinn" : "gegen den Uhrzeigersinn"}. Vorher traf der Strahl Marke ${markeNach(lot0, lampe)}, die Lampe steht bei ${Math.abs(lampe)}° ${lampe < 0 ? "links" : "rechts"}.`;
  },
  beschreibung: () =>
    "Ein Spiegel in der Mitte einer Skala mit 17 nummerierten Marken. Der Spiegel von vorher ist gestrichelt, der Spiegel von jetzt durchgezogen, dazwischen steht der Winkel der Drehung. Ein Ring liegt um die Marke von vorher.",
  about: {
    task: "Ein Spiegel dreht sich um einen Winkel α; die Lampe bleibt. Eine Skala hat nummerierte Marken, eine Marke ist 10° von der nächsten entfernt. Das Kind wählt die Marke, auf die der Strahl jetzt trifft; danach läuft der Strahl in Echtzeit.",
    mistake: "Der Strahl dreht sich um α, wenn der Spiegel sich um α dreht (richtig: um 2α).",
  },
};

// ---------------------------------------------------------------------------------------------------------------
// 3. Winkel ablesen: zur Fläche, zum Lot, zwischen den Strahlen

const AUSFALL_FAELLE = ["flaeche", "zwischen", "halb"] as const;
const EINFALL = [20, 25, 35, 40, 50, 55, 60, 65, 70];
const BEGRIFF =
  "Das Lot steht senkrecht auf dem Spiegel. Der Einfallswinkel ist der Winkel zwischen einfallendem Strahl und Lot, der Ausfallswinkel der Winkel zwischen Lot und zurückgeworfenem Strahl.";

const ausfall: ArtDef = {
  erzeuge(seed) {
    const next = zufall(seed);
    const fall = AUSFALL_FAELLE[(seed - 1) % AUSFALL_FAELLE.length] as (typeof AUSFALL_FAELLE)[number];
    const e = wahl(next, EINFALL);
    const links = next() < 0.5 ? -1 : 1;
    const text = {
      flaeche: `${BEGRIFF} Eingezeichnet ist der Winkel zwischen dem einfallenden Strahl und der Spiegelfläche. Wie groß ist der Ausfallswinkel? Gib ihn in Grad an.`,
      zwischen: `${BEGRIFF} Eingezeichnet ist der Winkel zwischen dem einfallenden Strahl und der Spiegelfläche. Wie groß ist der Winkel zwischen dem einfallenden und dem zurückgeworfenen Strahl? Gib ihn in Grad an.`,
      halb: `${BEGRIFF} Eingezeichnet ist der Winkel zwischen dem einfallenden und dem zurückgeworfenen Strahl. Wie groß ist der Einfallswinkel? Gib ihn in Grad an.`,
    }[fall];
    return {
      art: "ausfall",
      frage: text,
      eingabe: "zahl",
      optionen: [],
      richtig: { flaeche: e, zwischen: 2 * e, halb: e }[fall],
      einheit: "°",
      daten: { e, links, gegeben: { flaeche: 90 - e, zwischen: 90 - e, halb: 2 * e }[fall], fall },
      fall,
    };
  },
  pruefe: (task, answer) => typeof answer === "number" && Math.abs(answer - Number(task.richtig)) <= 1,
  grund(task, answer) {
    const gegeben = num(task, "gegeben");
    if (answer === gegeben || (task.daten["fall"] === "zwischen" && answer === 2 * gegeben)) {
      return {
        flaeche:
          "Das ist die eingezeichnete Zahl selbst. Sie gehört zu einem anderen Winkel als dem gefragten. Schau, wo das Lot steht und von wo aus Einfalls- und Ausfallswinkel zählen.",
        zwischen:
          "Das gehört zu der eingezeichneten Zahl, nicht zu dem gefragten Winkel. Schau, von wo aus Einfalls- und Ausfallswinkel zählen, und wo der zurückgeworfene Strahl liegt.",
        halb: "Das ist die eingezeichnete Zahl selbst. Sie ist der Winkel zwischen den beiden Strahlen, der Einfallswinkel ist ein Teil davon. Schau, wo das Lot zwischen den Strahlen steht.",
      }[String(task.daten["fall"]) as "flaeche"];
    }
    return "Das passt nicht. Zeichne das Lot ein und vergleiche, welche Winkel gleich groß sind und welcher Winkel aus zwei gleichen Teilen besteht.";
  },
  naiv: (task) => (task.daten["fall"] === "zwischen" ? 2 * num(task, "gegeben") : num(task, "gegeben")),
  falsch: (task) => Number(task.richtig) + 10,
  bild(task) {
    const e = num(task, "e");
    const art = String(task.daten["fall"]) as "flaeche" | "zwischen" | "halb";
    const lampe = num(task, "links") * e;
    return spiegelBild({
      lot: 0,
      lampe,
      markiere: {
        art: art === "halb" ? "zwischen" : "flaeche",
        text: `${num(task, "gegeben")}°`,
      },
    });
  },
  angaben: (task) => {
    const fall = String(task.daten["fall"]);
    const g = num(task, "gegeben");
    return fall === "halb"
      ? `Der einfallende und der zurückgeworfene Strahl bilden ${g}°.`
      : `Der Strahl bildet mit der Spiegelfläche ${g}°.`;
  },
  beschreibung: () =>
    "Ein waagerechter Spiegel, ein einfallender und ein zurückgeworfener Strahl und das Lot als gestrichelte Senkrechte. Ein Winkel ist mit seiner Gradzahl eingezeichnet.",
  about: {
    task: "Ein Strahl fällt auf einen Spiegel; einfallender und zurückgeworfener Strahl und das Lot sind gezeichnet, ein Winkel steht mit Zahl daran: zur Fläche oder zwischen den Strahlen. Das Kind gibt einen anderen Winkel in Grad an: Einfalls- oder Ausfallswinkel zum Lot oder den Winkel zwischen den Strahlen.",
    mistake:
      "Die eingezeichnete Zahl als gesuchten Winkel genommen: Winkel zur Fläche statt zum Lot, ein Strahlwinkel statt zwei.",
  },
};

// ---------------------------------------------------------------------------------------------------------------
// 4. Zwei Spiegel: der zweite ist gegen seine 45°-Lage gedreht, auf welche Marke trifft der Strahl?

const kette = (task: Task): KetteParam => ({
  aufwaerts: num(task, "aufwaerts") === 1,
  drehung: num(task, "drehung"),
  abstand: num(task, "abstand"),
});
const KETTE_WINKEL = [10, 15, 20, 25];

const spiegelkette: ArtDef = {
  fest: true,
  erzeuge(seed) {
    const next = zufall(seed);
    const p = wiederhole<KetteParam>(
      100,
      () => {
        const q: KetteParam = {
          aufwaerts: next() < 0.5,
          drehung: (next() < 0.5 ? -1 : 1) * wahl(next, KETTE_WINKEL),
          abstand: wahl(next, [2, 3, 4]),
        };
        return ketteRechnung(q).gueltig ? q : undefined;
      },
      { aufwaerts: true, drehung: 10, abstand: 3 },
    );
    return {
      art: "spiegelkette",
      frage:
        "Ein Strahl läuft von der Lampe über zwei Spiegel. Der erste Spiegel steht in 45°. Der zweite stand vorher auch in 45° (gestrichelt) und wurde gedreht. Die Marken am Bogen liegen 10° auseinander. Auf welche Marke trifft der Strahl?",
      eingabe: "regler",
      regler: { min: 1, max: KETTE_MARKEN, name: "Marke", einheit: "" },
      optionen: [],
      richtig: ketteRechnung(p).marke,
      einheit: "",
      daten: { aufwaerts: p.aufwaerts ? 1 : 0, drehung: p.drehung, abstand: p.abstand },
      fall: `${p.aufwaerts ? "auf" : "ab"}-${p.drehung > 0 ? "links" : "rechts"}`,
    };
  },
  pruefe: (task, answer) => answer === ketteRechnung(kette(task)).marke,
  grund: (task, answer) =>
    answer === spiegelkette.naiv(task)
      ? "Du hast die Marke so viele Grad weitergelegt, wie der zweite Spiegel gedreht wurde. Vergleiche, wie sich der Winkel zum Lot am zweiten Spiegel ändert, wenn er sich dreht, und überlege, wie sich der zurückgeworfene Strahl dann ändert."
      : "Das passt nicht. Der erste Spiegel schickt den Strahl senkrecht auf den zweiten. Zeichne am zweiten Spiegel das Lot vorher und nachher ein und beachte, in welche Richtung sich der Spiegel gedreht hat.",
  // „Der Strahl dreht sich so weit wie der Spiegel“: nur die Drehung des Spiegels, nicht verdoppelt
  naiv: (task) => 6 + Math.trunc(num(task, "drehung") / 10),
  falsch: (task) => (Number(task.richtig) < KETTE_MARKEN ? Number(task.richtig) + 1 : Number(task.richtig) - 1),
  bild(task, answer, ms) {
    const richtig = ms !== undefined && answer === task.richtig;
    return ketteBild({
      ...kette(task),
      aus: richtig ? (ms as number) : "nein",
      gewaehlt: typeof answer === "number" ? answer : undefined,
    });
  },
  angaben: (task) =>
    `Der zweite Spiegel ist um ${Math.abs(num(task, "drehung"))}° ${num(task, "drehung") > 0 ? "gegen den Uhrzeigersinn" : "im Uhrzeigersinn"} gedreht.`,
  beschreibung: () =>
    "Eine Lampe links sendet einen Strahl nach rechts auf einen ersten Spiegel in 45°. Der Strahl läuft von dort senkrecht zu einem zweiten Spiegel, der gegen seine gestrichelte 45°-Lage gedreht ist. Um den zweiten Spiegel liegt ein Bogen mit nummerierten Marken. Der Strahl ist bis zum zweiten Spiegel gezeichnet.",
  about: {
    task: "Zwei Spiegel; der erste steht in 45°, der zweite ist gegenüber seiner 45°-Lage um einen Winkel gedreht (gestrichelt: vorher). Ein Bogen um den zweiten Spiegel hat nummerierte Marken, 10° auseinander. Das Kind wählt die Marke, auf die der Strahl trifft; danach läuft der Strahl in Echtzeit.",
    mistake: "Der Strahl dreht sich um α, wenn der Spiegel sich um α dreht (richtig: um 2α).",
  },
};

export const SPIEGEL: Record<"spiegel-drehen" | "spiegel-dreht" | "ausfall" | "spiegelkette", ArtDef> = {
  "spiegel-drehen": drehen,
  "spiegel-dreht": dreht2,
  ausfall,
  spiegelkette,
};
