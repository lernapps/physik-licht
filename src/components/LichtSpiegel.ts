// Aufgaben zur Reflexion: Spiegel drehen, die Drehung des Strahls vorhersagen, Winkel zum Lot ablesen. Die Szene steht in
// `task.daten`; Zeichnung und Prüfung rechnen mit `spiegelRechnung` und `verfolge` aus LichtZeichnung.ts und Licht.ts.
import { mische, wahl, zufall } from "./Licht.ts";
import { ketteBild, ketteRechnung, markenNummer, spiegelBild, spiegelRechnung, trifftZiel } from "./LichtZeichnung.ts";
import type { Himmelsrichtung, KetteParam } from "./LichtZeichnung.ts";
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
    const [ziel, lot] = wiederhole<[number, number]>(
      60,
      () => {
        const z = wahl(next, [-70, -60, -50, -40, -30, -20, -10, 10, 20, 30, 40, 50, 60, 70]);
        const l = (z + lampe) / 2;
        return Math.abs(l) <= 35 && Math.abs(z - lampe) >= 30 ? [z, l] : undefined;
      },
      [30, -5],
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
        "Der Spiegel wird gedreht, die Lampe bleibt stehen. Die gestrichelte Linie ist der Spiegel von vorher, der Ring steht um die Marke von vorher. Auf welche Marke trifft der zurückgeworfene Strahl jetzt?",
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
      return "Du hast die Marke um so viele Grad weiter gelegt, wie der Spiegel gedreht wurde. Der Strahl dreht sich aber nicht genauso weit wie der Spiegel. Vergleiche den Winkel zum Lot vorher und nachher.";
    const richtung = typeof answer === "number" && answer > Number(task.richtig) ? "zu weit" : "nicht weit genug";
    return `Du hast den Strahl ${richtung} gedreht, oder in die falsche Richtung. Der Spiegel dreht sich im gleichen Sinn wie der zurückgeworfene Strahl. Lies den Winkel der Drehung ab und überlege, wie sich Einfalls- und Ausfallswinkel ändern.`;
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
const EINFALL = [20, 25, 30, 35, 40, 50, 55, 60, 65, 70];

const ausfall: ArtDef = {
  erzeuge(seed) {
    const next = zufall(seed);
    const fall = AUSFALL_FAELLE[(seed - 1) % AUSFALL_FAELLE.length] as (typeof AUSFALL_FAELLE)[number];
    const e = wahl(next, EINFALL);
    const links = next() < 0.5 ? -1 : 1;
    const text = {
      flaeche:
        "Eingezeichnet ist der Winkel zwischen dem einfallenden Strahl und der Spiegelfläche. Wie groß ist der Ausfallswinkel? Gib ihn in Grad an.",
      zwischen:
        "Eingezeichnet ist der Einfallswinkel. Wie groß ist der Winkel zwischen dem einfallenden und dem zurückgeworfenen Strahl? Gib ihn in Grad an.",
      halb: "Eingezeichnet ist der Winkel zwischen dem einfallenden und dem zurückgeworfenen Strahl. Wie groß ist der Einfallswinkel? Gib ihn in Grad an.",
    }[fall];
    return {
      art: "ausfall",
      frage: text,
      eingabe: "zahl",
      optionen: [],
      richtig: { flaeche: e, zwischen: 2 * e, halb: e }[fall],
      einheit: "°",
      daten: { e, links, gegeben: { flaeche: 90 - e, zwischen: e, halb: 2 * e }[fall], fall },
      fall,
    };
  },
  pruefe: (task, answer) => typeof answer === "number" && Math.abs(answer - Number(task.richtig)) <= 1,
  grund(task, answer) {
    if (answer === ausfall.naiv(task)) {
      return {
        flaeche:
          "Das ist der eingezeichnete Winkel selbst. Er liegt zwischen Strahl und Spiegelfläche. Einfalls- und Ausfallswinkel zählen aber vom Lot, und das steht senkrecht auf der Fläche.",
        zwischen:
          "Das ist nur der Winkel zwischen dem einfallenden Strahl und dem Lot. Der zurückgeworfene Strahl liegt auf der anderen Seite des Lots. Wie weit ist er vom Lot entfernt?",
        halb: "Das ist der Winkel zwischen den beiden Strahlen. Das Lot liegt zwischen ihnen. Was weißt du über die Winkel links und rechts vom Lot?",
      }[String(task.daten["fall"]) as "flaeche"];
    }
    return "Das passt nicht. Zeichne das Lot ein und vergleiche, welche Winkel gleich groß sind und welcher Winkel aus zwei gleichen Teilen besteht.";
  },
  naiv: (task) => num(task, "gegeben"),
  falsch: (task) => Number(task.richtig) + 10,
  bild(task) {
    const e = num(task, "e");
    const art = String(task.daten["fall"]) as "flaeche" | "zwischen" | "halb";
    const lampe = num(task, "links") * e;
    return spiegelBild({
      lot: 0,
      lampe,
      markiere: {
        art: art === "flaeche" ? "flaeche" : art === "zwischen" ? "einfall" : "zwischen",
        text: `${num(task, "gegeben")}°`,
      },
    });
  },
  angaben: (task) => {
    const fall = String(task.daten["fall"]);
    const g = num(task, "gegeben");
    return fall === "flaeche"
      ? `Der Strahl bildet mit der Spiegelfläche ${g}°.`
      : fall === "zwischen"
        ? `Der Einfallswinkel ist ${g}°.`
        : `Der einfallende und der zurückgeworfene Strahl bilden ${g}°.`;
  },
  beschreibung: () =>
    "Ein waagerechter Spiegel, ein einfallender und ein zurückgeworfener Strahl und das Lot als gestrichelte Senkrechte. Ein Winkel ist mit seiner Gradzahl eingezeichnet.",
  about: {
    task: "Ein Strahl fällt auf einen Spiegel; einfallender und zurückgeworfener Strahl und das Lot sind gezeichnet, ein Winkel steht mit Zahl daran: zur Fläche, zum Lot oder zwischen den Strahlen. Das Kind gibt einen anderen Winkel in Grad an.",
    mistake:
      "Die eingezeichnete Zahl als gesuchten Winkel genommen: Winkel zur Fläche statt zum Lot, ein Strahlwinkel statt zwei.",
  },
};

// ---------------------------------------------------------------------------------------------------------------
// 4. Drei Spiegel hintereinander: in welche Richtung läuft der Strahl am Ende?

const RICHTUNGEN: Record<Himmelsrichtung, string> = {
  rechts: "Er läuft nach rechts",
  links: "Er läuft nach links",
  oben: "Er läuft nach oben",
  unten: "Er läuft nach unten",
};
const kette = (task: Task): KetteParam => ({
  y0: num(task, "y0"),
  x1: num(task, "x1"),
  lage: [num(task, "l0"), num(task, "l1"), num(task, "l2")],
  abstand: [num(task, "a0"), num(task, "a1")],
});

const spiegelkette: ArtDef = {
  fest: true,
  erzeuge(seed) {
    const next = zufall(seed);
    const mach = (): KetteParam => ({
      y0: wahl(next, [3, 4, 5, 6, 7]),
      x1: wahl(next, [4, 5, 6]),
      lage: [wahl(next, [0, 1]), wahl(next, [0, 1]), wahl(next, [0, 1])],
      abstand: [wahl(next, [3, 4, 5]), wahl(next, [3, 4, 5, 6])],
    });
    const p = wiederhole<KetteParam>(
      300,
      () => {
        const q = mach();
        return ketteRechnung(q).gueltig ? q : undefined;
      },
      { y0: 5, x1: 5, lage: [0, 1, 0], abstand: [3, 4] },
    );
    const richtig = ketteRechnung(p).richtung;
    return {
      art: "spiegelkette",
      frage:
        "Der Strahl läuft von der Lampe nach rechts und trifft drei Spiegel, einen nach dem anderen. In welche Richtung läuft er nach dem dritten Spiegel?",
      eingabe: "wahl",
      optionen: mische(
        next,
        (Object.keys(RICHTUNGEN) as Himmelsrichtung[]).map((w) => ({ wert: w, text: RICHTUNGEN[w] })),
      ),
      richtig,
      einheit: "",
      daten: { y0: p.y0, x1: p.x1, l0: p.lage[0], l1: p.lage[1], l2: p.lage[2], a0: p.abstand[0], a1: p.abstand[1] },
      fall: richtig,
    };
  },
  pruefe: (task, answer) => answer === ketteRechnung(kette(task)).richtung,
  grund: (_task, answer) =>
    answer === "rechts"
      ? "Der Strahl läuft nur dann geradeaus weiter, wenn ihn kein Spiegel trifft. Hier lenkt jeder der drei Spiegel ihn ab. Verfolge ihn Spiegel für Spiegel."
      : "Verfolge den Strahl von Spiegel zu Spiegel und zeichne an jedem das Lot ein. Einfalls- und Ausfallswinkel sind gleich. Ein Spiegel in 45° lenkt den Strahl um einen rechten Winkel ab, nach welcher Seite, hängt von der Lage des Spiegels ab.",
  naiv: () => "rechts",
  falsch: (task) => (task.richtig === "oben" ? "unten" : "oben"),
  bild(task, answer, ms) {
    const richtig = ms !== undefined && answer === task.richtig;
    return ketteBild({ ...kette(task), aus: richtig ? (ms as number) : "nein" });
  },
  angaben: () => "Die drei Spiegel stehen im Bild, jeder in 45° zur Richtung des Strahls.",
  beschreibung: () =>
    "Eine Lampe links sendet einen Strahl nach rechts auf einen ersten Spiegel. Zwei weitere Spiegel stehen im Brett verteilt, jeder als schräger Strich in 45°. Der Strahl ist bis zum ersten Spiegel gezeichnet.",
  about: {
    task: "Drei Spiegel in 45° stehen auf einem Brett; der Strahl läuft von links auf den ersten. Das Kind wählt die Richtung nach dem dritten Spiegel (oben, unten, links, rechts); danach läuft der Strahl in Echtzeit.",
    mistake: "Der Strahl läuft nach den Spiegeln in seiner alten Richtung weiter.",
  },
};

export const SPIEGEL: Record<"spiegel-drehen" | "spiegel-dreht" | "ausfall" | "spiegelkette", ArtDef> = {
  "spiegel-drehen": drehen,
  "spiegel-dreht": dreht2,
  ausfall,
  spiegelkette,
};
