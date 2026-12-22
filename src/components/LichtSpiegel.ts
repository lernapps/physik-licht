// Aufgaben zur Reflexion: Spiegel drehen, die Drehung des Strahls vorhersagen, Winkel zum Lot ablesen. Die Szene steht in
// `task.daten`; Zeichnung und Prüfung rechnen mit `spiegelRechnung` und `verfolge` aus LichtZeichnung.ts und Licht.ts.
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
import { einmal, ganz, nimm, reihum } from "./LichtTypen.ts";
import type { ArtDef, Task } from "./LichtTypen.ts";

const num = (task: Task, k: string): number => Number(task.daten[k]);

// ---------------------------------------------------------------------------------------------------------------
// 1. Den Spiegel so weit drehen, dass der Strahl das Ziel trifft. Gezeigt sind der Spiegel und der Strahl vorher
// (gepunktet) und das Ziel mit seiner Gradzahl. Der Strahl dreht sich doppelt so weit wie der Spiegel.

interface DrehenFall {
  lampe: number;
  lot0: number;
  drehung: number;
  ziel: number;
}
const DREH_MAX = 40;
const drehenListe = einmal(() => {
  const liste: DrehenFall[] = [];
  for (const lampe of [-60, -50, -40, -30, -20, 20, 30, 40, 50, 60])
    for (const lot0 of [-15, -10, -5, 0, 5, 10, 15])
      for (let d = -34; d <= 34; d++) {
        if (Math.abs(d) < 6) continue;
        const aus0 = 2 * lot0 - lampe;
        const ziel = aus0 + 2 * d;
        const ok =
          Math.abs(aus0) <= 75 &&
          Math.abs(ziel) <= 75 &&
          Math.abs(ziel - lampe) >= 25 &&
          Math.abs(aus0 - lampe) >= 25 &&
          Math.abs(lot0 + d) <= 35 &&
          Math.abs(lampe - lot0 - d) < 70 &&
          // die Zahl am Ziel steht nicht auf dem Lot und nicht auf der Lampe
          Math.abs(ziel - lot0 - d) >= 12 &&
          // vor der Antwort steht das Lot bei lot0: sein Wort „Lot“ und der Ring liegen auseinander
          Math.abs(ziel - lot0) >= 16 &&
          // das Wort „Lot“ und die Lampe liegen auseinander
          Math.abs(lampe - lot0) >= 25;
        if (ok) liste.push({ lampe, lot0, drehung: d, ziel });
      }
  return reihum(liste, (f) => f.drehung, 31);
});
const seite = (w: number): string => `${Math.abs(w)}° ${w < 0 ? "links" : "rechts"}`;

const drehen: ArtDef = {
  fest: true,
  erzeuge(seed) {
    const { lampe, lot0, drehung, ziel } = nimm(drehenListe(), seed);
    return {
      art: "spiegel-drehen",
      frage:
        "Der Strahl soll das Ziel treffen. Um wie viel Grad drehst du den Spiegel? Stelle es mit dem Regler „Spiegel drehen“ ein. Gepunktet: Spiegel und Strahl vorher.",
      eingabe: "regler",
      regler: { min: -DREH_MAX, max: DREH_MAX, name: "Spiegel drehen", einheit: "°" },
      optionen: [],
      richtig: drehung,
      einheit: "°",
      daten: { lampe, lot0, ziel },
      fall: drehung > 0 ? "rechts" : "links",
    };
  },
  pruefe: (task, answer) =>
    typeof answer === "number" && trifftZiel(num(task, "lot0") + answer, num(task, "lampe"), num(task, "ziel")),
  grund(task, answer) {
    if (typeof answer !== "number")
      return "Stelle mit dem Regler „Spiegel drehen“ ein, wie weit du den Spiegel drehst.";
    const [strahl, lot] = drehen.naivAlle?.(task) ?? [];
    if (answer === strahl)
      return "Du hast den Spiegel so weit gedreht, wie der Strahl wandern soll. Lies im Kasten „Merke“ nach, wie weit sich der Strahl dreht, wenn sich der Spiegel dreht.";
    if (answer === lot)
      return "Du hast das Lot auf das Ziel gedreht. Der Strahl läuft aber auf der anderen Seite des Lots weg, unter demselben Winkel wie die Lampe auf ihrer Seite.";
    const r = spiegelRechnung(num(task, "lot0") + answer, num(task, "lampe"));
    const vorbei = !r.trifft
      ? "Der Strahl trifft den Spiegel von hinten."
      : `Der Strahl geht ${r.aus < num(task, "ziel") ? "links" : "rechts"} am Ziel vorbei.`;
    return `${vorbei} Lies ab, wie weit der Strahl von vorher bis zum Ziel wandern muss, und denk an die Regel im Kasten „Merke“.`;
  },
  naiv: (task) => num(task, "ziel") - (2 * num(task, "lot0") - num(task, "lampe")),
  // „Der Strahl dreht sich so weit wie der Spiegel“; „das Lot zeigt auf das Ziel“
  naivAlle: (task) => [drehen.naiv(task), num(task, "ziel") - num(task, "lot0")],
  falsch: (task) => -Number(task.richtig),
  bild(task, answer, ms) {
    const lot0 = num(task, "lot0");
    return spiegelBild({
      lot: lot0 + (typeof answer === "number" ? answer : 0),
      lampe: num(task, "lampe"),
      alt: lot0,
      lotZeigen: true,
      skala: "grad",
      ziel: num(task, "ziel"),
      zielZahl: true,
      aus: ganz(ms),
    });
  },
  angaben: (task) => {
    const vorher = 2 * num(task, "lot0") - num(task, "lampe");
    return `Die Lampe steht bei ${seite(num(task, "lampe"))}. Vorher traf der Strahl die Skala bei ${seite(vorher)}. Das Ziel liegt bei ${seite(num(task, "ziel"))}. Die Grade zählen vom höchsten Punkt der Skala.`;
  },
  beschreibung: () =>
    "Ein kleiner Spiegel in der Mitte einer Winkelskala. Eine Lampe sendet einen Strahl auf den Spiegel. Gepunktet sind der Spiegel und der zurückgeworfene Strahl von vorher. Auf der Skala steht ein Ring als Ziel mit seiner Gradzahl. Das Lot ist gestrichelt.",
  about: {
    task: "Ein Spiegel liegt in der Mitte einer Winkelskala, eine Lampe leuchtet auf ihn. Gepunktet sind der Spiegel und der zurückgeworfene Strahl von vorher, ein Ring auf der Skala mit Gradzahl ist das Ziel. Das Kind stellt mit dem Regler „Spiegel drehen“ ein, um wie viel Grad es den Spiegel dreht; danach läuft der zurückgeworfene Strahl in Echtzeit.",
    mistake: "Den Spiegel so weit gedreht, wie der Strahl wandern soll (richtig: halb so weit).",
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

interface DrehtFall {
  lampe: number;
  lot0: number;
  drehung: number;
}
const drehtListe = einmal(() => {
  const liste: DrehtFall[] = [];
  for (const lampe of [-50, -40, -30, 30, 40, 50])
    for (const lot0 of [-10, -5, 0, 5, 10])
      for (const d of [-25, -20, -15, -10, 10, 15, 20, 25]) {
        const a0 = spiegelRechnung(lot0, lampe).aus;
        const a1 = spiegelRechnung(lot0 + d, lampe).aus;
        const ok =
          Math.abs(a0) <= 70 &&
          Math.abs(a1) <= 70 &&
          Math.abs(a0 - lampe) >= 30 &&
          Math.abs(a1 - lampe) >= 20 &&
          Math.abs(lot0 + d - lampe) < 80;
        if (ok) liste.push({ lampe, lot0, drehung: d });
      }
  return reihum(liste, (f) => markeNach(f.lot0 + f.drehung, f.lampe), 47);
});

const dreht2: ArtDef = {
  fest: true,
  erzeuge(seed) {
    const { lampe, lot0, drehung } = nimm(drehtListe(), seed);
    return {
      art: "spiegel-dreht",
      frage:
        "Der Spiegel wird gedreht, die Lampe bleibt stehen. Gepunktet ist der Spiegel von vorher, der Ring liegt um die Marke von vorher. Die Marken sind die Zahlen am Bogen, sie liegen 10° auseinander. Auf welche Marke trifft der zurückgeworfene Strahl jetzt?",
      eingabe: "regler",
      regler: { min: MARKE_MIN, max: MARKE_MAX, name: "Marke", einheit: "" },
      optionen: [],
      richtig: markeNach(lot0 + drehung, lampe),
      einheit: "",
      daten: { lampe, lot0, drehung },
      fall: drehung > 0 ? "rechts-herum" : "links-herum",
    };
  },
  pruefe: (task, answer) => answer === task.richtig,
  grund(task, answer) {
    if (answer === dreht2.naiv(task))
      return "Du hast die Marke so viele Grad weitergelegt, wie der Spiegel gedreht wurde. Vergleiche den Winkel zum Lot vorher und nachher, und überlege, wie sich Einfalls- und Ausfallswinkel ändern.";
    return "Deine Marke passt nicht. Vergleiche das gezeichnete Lot mit dem Lot von vorher (senkrecht auf dem gepunkteten Spiegel) und überlege, wie sich der Einfallswinkel ändert. Achte auch darauf, nach welcher Seite sich der Strahl bewegt.";
  },
  naiv(task) {
    const { lot0, lampe } = dreht(task);
    return markeNach(lot0, lampe) + Math.round(num(task, "drehung") / 10);
  },
  // „Der Strahl dreht so weit wie der Spiegel“; „er dreht doppelt, aber zur anderen Seite“; „der Strahl bleibt“
  naivAlle(task) {
    const { lot0, lampe } = dreht(task);
    const alt = markeNach(lot0, lampe);
    return [dreht2.naiv(task), alt - Math.round(num(task, "drehung") / 5), alt];
  },
  falsch: (task) => (Number(task.richtig) < MARKE_MAX ? Number(task.richtig) + 1 : Number(task.richtig) - 1),
  bild(task, answer, ms) {
    const { lot0, lot1, lampe } = dreht(task);
    const richtig = ms !== undefined && answer === task.richtig;
    return spiegelBild({
      lot: lot1,
      lampe,
      alt: lot0,
      lotZeigen: true,
      drehText: true,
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
    "Ein Spiegel in der Mitte einer Skala mit 17 nummerierten Marken. Der Spiegel von vorher ist gepunktet, der Spiegel von jetzt durchgezogen, dazwischen ein Bogen; unten links steht die Drehung mit ihrer Richtung. Das Lot des Spiegels von jetzt ist gestrichelt. Ein Ring liegt um die Marke von vorher.",
  about: {
    task: "Ein Spiegel dreht sich um einen Winkel α; die Lampe bleibt. Eine Skala hat nummerierte Marken, eine Marke ist 10° von der nächsten entfernt. Das Kind wählt die Marke, auf die der Strahl jetzt trifft; danach läuft der Strahl in Echtzeit.",
    mistake: "Der Strahl dreht sich um α, wenn der Spiegel sich um α dreht (richtig: um 2α).",
  },
};

// ---------------------------------------------------------------------------------------------------------------
// 3. Winkel ablesen: gefragt ist immer ein Winkel zum Lot (Einfalls- oder Ausfallswinkel); eingezeichnet ist ein Winkel
// zur Spiegelfläche oder zwischen den Strahlen. Der Winkel zwischen den Strahlen wird nicht gefragt: Den findet man mit
// Geometrie allein, ohne das Lot.

const AUSFALL_FAELLE = ["flaeche", "flaecheAus", "halb"] as const;
type AusfallFall = (typeof AUSFALL_FAELLE)[number];
// ohne 30° und 45°: dort wäre die eingezeichnete Zahl schon die Lösung
const EINFALL = [10, 15, 20, 25, 35, 40, 50, 55, 60, 65, 70, 75];
const ausfallListe = einmal(() =>
  reihum(
    AUSFALL_FAELLE.flatMap((fall) => EINFALL.flatMap((e) => [-1, 1].map((links) => ({ fall, e, links })))),
    (x) => `${x.fall}-${x.e}`,
    61,
  ),
);

const ausfall: ArtDef = {
  erzeuge(seed) {
    const { fall, e, links } = nimm(ausfallListe(), seed) as { fall: AusfallFall; e: number; links: number };
    const text = {
      flaeche:
        "Eingezeichnet ist der Winkel zwischen dem einfallenden Strahl und der Spiegelfläche. Wie groß ist der Ausfallswinkel? Gib ihn in Grad an.",
      flaecheAus:
        "Eingezeichnet ist der Winkel zwischen dem zurückgeworfenen Strahl und der Spiegelfläche. Wie groß ist der Einfallswinkel? Gib ihn in Grad an.",
      halb: "Eingezeichnet ist der Winkel zwischen dem einfallenden und dem zurückgeworfenen Strahl. Wie groß ist der Einfallswinkel? Gib ihn in Grad an.",
    }[fall];
    return {
      art: "ausfall",
      frage: text,
      eingabe: "zahl",
      optionen: [],
      richtig: e,
      einheit: "°",
      daten: { e, links, gegeben: { flaeche: 90 - e, flaecheAus: 90 - e, halb: 2 * e }[fall], fall },
      fall,
    };
  },
  pruefe: (task, answer) => typeof answer === "number" && Math.abs(answer - Number(task.richtig)) <= 1,
  grund(task, answer) {
    const gegeben = num(task, "gegeben");
    if (answer === gegeben) {
      return {
        flaeche:
          "Das ist die eingezeichnete Zahl selbst. Sie gehört zu einem anderen Winkel als dem gefragten. Schau, wo das Lot steht und von wo aus Einfalls- und Ausfallswinkel zählen.",
        flaecheAus:
          "Das ist die eingezeichnete Zahl selbst. Sie gehört zum zurückgeworfenen Strahl und zählt von der Spiegelfläche. Schau, wo das Lot steht und von wo aus der Einfallswinkel zählt.",
        halb: "Das ist die eingezeichnete Zahl selbst. Sie ist der Winkel zwischen den beiden Strahlen, der Einfallswinkel ist ein Teil davon. Schau, wo das Lot zwischen den Strahlen steht.",
      }[String(task.daten["fall"]) as "flaeche"];
    }
    if (task.daten["fall"] === "halb" && answer === 90 - Number(task.richtig))
      return "Du hast von der Spiegelfläche aus gemessen. Der Einfallswinkel zählt vom Lot, und das Lot steht genau zwischen den beiden Strahlen.";
    return "Das passt nicht. Schau, wo das Lot steht: Einfalls- und Ausfallswinkel zählen vom Lot, das Lot steht senkrecht auf dem Spiegel. Vergleiche, welche Winkel gleich groß sind.";
  },
  naiv: (task) => num(task, "gegeben"),
  // „die eingezeichnete Zahl ist der Winkel“; „der Winkel zählt von der Fläche, nicht vom Lot“
  naivAlle: (task) => [ausfall.naiv(task), 90 - Number(task.richtig)],
  falsch: (task) => Number(task.richtig) + 10,
  bild(task) {
    const e = num(task, "e");
    const art = String(task.daten["fall"]) as AusfallFall;
    const lampe = num(task, "links") * e;
    return spiegelBild({
      lot: 0,
      lampe,
      markiere: {
        art: art === "halb" ? "zwischen" : art,
        text: `${num(task, "gegeben")}°`,
      },
    });
  },
  angaben: (task) => {
    const fall = String(task.daten["fall"]);
    const g = num(task, "gegeben");
    return fall === "halb"
      ? `Der einfallende und der zurückgeworfene Strahl bilden ${g}°.`
      : `Der ${fall === "flaeche" ? "einfallende" : "zurückgeworfene"} Strahl bildet mit der Spiegelfläche ${g}°.`;
  },
  beschreibung: () =>
    "Ein waagerechter Spiegel, ein einfallender und ein zurückgeworfener Strahl und das Lot als gestrichelte Senkrechte. Ein Winkel ist mit seiner Gradzahl eingezeichnet.",
  about: {
    task: "Ein Strahl fällt auf einen Spiegel; einfallender und zurückgeworfener Strahl und das Lot sind gezeichnet, ein Winkel steht mit Zahl daran: zwischen einem Strahl und der Spiegelfläche oder zwischen den Strahlen. Das Kind gibt den Einfalls- oder den Ausfallswinkel in Grad an.",
    mistake:
      "Die eingezeichnete Zahl als gesuchten Winkel genommen: Winkel zur Fläche statt zum Lot, der Winkel zwischen den Strahlen statt der Hälfte.",
  },
};

// ---------------------------------------------------------------------------------------------------------------
// 4. Zwei Spiegel: der zweite ist gegen seine 45°-Lage gedreht, auf welche Marke trifft der Strahl?

const kette = (task: Task): KetteParam => ({
  aufwaerts: num(task, "aufwaerts") === 1,
  drehung: num(task, "drehung"),
  abstand: num(task, "abstand"),
});
const KETTE_WINKEL = [5, 10, 15, 20, 25];
const ketteListe = einmal(() => {
  const liste: KetteParam[] = [];
  for (const aufwaerts of [true, false])
    for (const w of KETTE_WINKEL)
      for (const s of [-1, 1])
        for (const abstand of [2, 3, 4, 5]) {
          const q: KetteParam = { aufwaerts, drehung: s * w, abstand };
          if (ketteRechnung(q).gueltig) liste.push(q);
        }
  return reihum(liste, (q) => ketteRechnung(q).marke, 73);
});

const spiegelkette: ArtDef = {
  fest: true,
  erzeuge(seed) {
    const p = nimm(ketteListe(), seed);
    return {
      art: "spiegelkette",
      frage:
        "Ein Strahl läuft von der Lampe über Spiegel 1 und Spiegel 2. Spiegel 1 steht schräg, 45° gegen den Strahl der Lampe, und lenkt ihn um 90° auf Spiegel 2. Spiegel 2 stand vorher genauso schräg und wurde gedreht. Gepunktet: Spiegel 2 und sein Strahl vorher. Die Marken am Bogen liegen 10° auseinander. Auf welche Marke trifft der Strahl jetzt?",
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
      : "Das passt nicht. Der erste Spiegel lenkt den Strahl um 90° auf den zweiten. Zeichne am zweiten Spiegel das Lot vorher und nachher ein und beachte, in welche Richtung sich der Spiegel gedreht hat.",
  // „Der Strahl dreht sich so weit wie der Spiegel“: nur die Drehung des Spiegels, nicht verdoppelt
  naiv: (task) => 6 + Math.trunc(num(task, "drehung") / 10),
  // dazu: „er dreht doppelt, aber zur anderen Seite“; „der Strahl bleibt auf der Marke von vorher“
  naivAlle: (task) => [spiegelkette.naiv(task), 6 - (2 * num(task, "drehung")) / 10, 6],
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
    "Eine Lampe links sendet einen Strahl nach rechts auf Spiegel 1 in 45°. Der Strahl läuft von dort senkrecht zu Spiegel 2, der gegen seine gepunktete 45°-Lage gedreht ist. Um den zweiten Spiegel liegt ein Bogen mit nummerierten Marken. Der Strahl ist bis zum zweiten Spiegel gezeichnet.",
  about: {
    task: "Zwei Spiegel; der erste steht in 45°, der zweite ist gegenüber seiner 45°-Lage um einen Winkel gedreht (gepunktet: vorher). Ein Bogen um den zweiten Spiegel hat nummerierte Marken, 10° auseinander. Das Kind wählt die Marke, auf die der Strahl trifft; danach läuft der Strahl in Echtzeit.",
    mistake: "Der Strahl dreht sich um α, wenn der Spiegel sich um α dreht (richtig: um 2α).",
  },
};

export const SPIEGEL: Record<"spiegel-drehen" | "spiegel-dreht" | "ausfall" | "spiegelkette", ArtDef> = {
  "spiegel-drehen": drehen,
  "spiegel-dreht": dreht2,
  ausfall,
  spiegelkette,
};
