---
# Read by the hooks, the review, the evals. Schema: @lernapps/tooling/guidance/plan-front-matter.v1.schema.json
# Written by `lernapps plan` and the hooks. Never change a key or a value by hand.
# Archetype, as in the app's first plan. Allowed values: explainer, interactive, quiz.
archetype: explainer
# Current phase. Allowed values: explore, plan, code, commit.
phase: commit
# prePushFailures: failed pre-push runs of this increment, written by the hook.
prePushFailures: 0
# failedChecks: failed rules and runs, written by lernapps check and the hooks.
failedChecks: { checks-pass: 1 }
---

# Increment: runde-2

<!--
For you, the assistant. One increment of a published app: new competencies, chapters, pages, rounds, questions, or a
correction. The process is in AGENTS.md; this plan holds the method.
- `npx --no -- lernapps plan next` prints the task to do now, `plan done` ticks it and prints the next one.
- You write only below Goal, Key decisions, Notes, Answers, Content method and Retrospective, in the creator's
  language. Delete the comment of a section once the section is filled.
- The first version's decisions stand: archetype, content method, content guide. Never change an earlier plan.
- Work on the branch `increment/<NN>-<short name>`. Until Commit everything is local: push nothing.
-->

*Started 2026-12-21. Explore, Plan, Code, Commit.*

## Goal

Die Übungen verlangen die Seite: Die Dreisatz-Aufgaben lesen ihre Werte aus einer Zeichnung und brauchen die Regel oder Größe der Seite; jede Komponente wird beim ersten Einsatz mit einer kleinen Geschichte eingeführt und überall gleich bedient und beschriftet.

## Key decisions

- Branch `runde-2` ab `origin/main` statt `increment/02-runde-2`: Vorgabe des Orchestrators für alle Physik-Apps.
- Checkpoints beantwortet der Orchestrator (spricht für den Owner); Antworten mit „(Orchestrator)“.
- Keine neuen Bausteine, keine neuen Seiten; Seiten-IDs, URLs und Tutorregeln bleiben.
- Kein `scope`: keine offene Aufgabe, kein Material des Owners (wie in Version 1).
- Fachprüfung durch einen Sub-Agenten nur für Kapitel 1 (Musterseite); für Kapitel 2–5 je ein fremder Laientest, mehr Sub-Agenten untersagte der Orchestrator (Sparsamkeit). (Vorgabe)
- Übungs-IDs bleiben, auch wo die Art wechselt (`fleck-hoehe`, `bildhoehe`); nur `loch-drei` fällt weg (keine Tutorregel, kein Seitentext nennt es).

## Notes

Keine neuen Bausteine: Strang `physik/elektromagnetische-strahlung`, dieselben 13 Seiten und Kompetenz-IDs. Recherche nur für zwei neue Fakten: Grenzwinkel stehen schon in der Tabelle der Seite (Wasser 49°, Glas 42°, Diamant 24°); die Länge eines echten Auges (etwa 24 mm, reduziertes Auge) kommt neu in den Text der Seite Auge, weil die Aufgabe „Baum“ sie bisher nur im Aufgabentext nannte, während die Seite in Kästchen rechnet. Quelle: Wikipedia „Auge“ / „Reduziertes Auge“ (geprüft im Code-Schritt, sonst „nicht geprüft“).

### Didaktischer Weg je Fund (Issue #2)

Grundsatz: Die Aufgabe braucht eine Regel, Größe oder Begriffsdefinition der Seite, die nicht im Aufgabentext steht; Zahlen stehen in der Zeichnung, wo es eine gibt; der Lineal-Trick am Bildschirm reicht nicht mehr.

| Aufgabe | Heute | Neu | Was die Seite liefert |
|---|---|---|---|
| `fleck-marke` (Kap. 1) | Lineal am Bildschirm trifft die Marke; 39 Aufgaben | Schirm steht weit weg hinter einer Bruchstelle (≈) der Zeichnung; Maße an der Zeichnung; mehr Abstände, ≥ 67 Aufgaben | Merke: auf dem doppelten Weg doppelte Höhenänderung |
| Blenden-Regler `loecher-ausrichten` | Lineal von Loch 1 zu Loch 3; 36 Aufgaben | Blende 3 hinter einer Bruchstelle; ≥ 67 Aufgaben | dieselbe Regel |
| `fleck-hoehe` | Dreisatz aus dem Text | Umkehrung in der Zeichnung: Der Fleck soll auf eine Marke am fernen Schirm; die Höhe der Lampe stellt man ein (Regler) | Gerade durch Loch, auf beiden Seiten gleich steil |
| `loch-drei` | Dreisatz aus dem Text, doppelt zu `loecher-ausrichten` | fällt weg (die Aufgabe ist jetzt `loecher-ausrichten` mit Bruchstelle) | – |
| `schattengroesse` | eine Lampe, Dreisatz aus dem Text | zwei Lampen: Wie breit ist der Kernschatten am Schirm? | Begriffe Kernschatten/Halbschatten, Regel „von jeder Lampe aus prüfen“ |
| `bildhoehe` (Kap. 4) | Dreisatz mit Schirmabstand im Text | Zeichnung mit Gegenstand, Linse und F, ohne Schirm; Bildhöhe in Kästchen erst nach Konstruktion | Parallel- und Mittelpunktstrahl, B : G = b : g |
| `baum-netzhaut` | 24 mm im Aufgabentext | Augenlänge steht nur auf der Seite | Augenlänge des Modells, B : G = b : g |
| `faser-hoechstwinkel` (Kap. 3) | 90° − Grenzwinkel aus dem Text | Faser aus einem Stoff der Tabelle, zwei Strahlen mit Winkel zur Achse: Welche bleiben in der Faser? | Grenzwinkel-Tabelle, Winkel zum Lot = 90° − Winkel zur Achse |
| `quelle-oder-beleuchtet` | 27 Dinge, eines je Aufgabe | drei Dinge je Aufgabe: Wie viele davon sind Lichtquellen? (über 2000 Aufgaben) | Unterschied Lichtquelle / beleuchteter Körper |

Pools unter 67 (gezählt über Seeds 1–67): `fleck` 39, `ausrichten` 36, `weg` 59, `aenderung` 36, Mond `marke` 55, `scheibe` 60, Licht `ausfall` 35, `spiegel-dreht` 52, `spiegelkette` 35, `lichtleiter` 49, Linsen `schirm` 26, `bildpunkt` 28, `brille` 24, `nah` 9, Farbe `prisma` 26, `spektrumfilter` 8, `spektrumkoerper` 54. Erweitern, wo der Generator mehr hergibt; die Linsen-Aufgaben auf dem Kästchengitter (nur ganze Konstruktionen) und die Farbfilter (wenige Filter im Modell) bleiben mit Begründung.


### Bestandsaufnahme der Komponenten (Punkte 2 bis 4)

Elf Komponenten auf den Seiten (Schattenbox, SchattenAufgabe, Mondbahn, Mondschatten, MondAufgabe, Lichtbox, LichtAufgabe, Linsenbox, LinsenAufgabe, Farbbox, FarbAufgabe; Mondscheibe und LichtZeichnung nur darin). Keine wird mit einer Geschichte eingeführt, alle nur beschrieben; die Aufgabenkomponenten gar nicht.

Ungenutztes und Uneinheitliches (Auswahl, alles wird behoben):
- Beschriftung fehlt, obwohl der Text das Ding nennt: „Schirm“ bei den Blenden, „Gegenstand“ beim Schatten, „Mond“ in der Mondbahn, „Sonne“ in der Mondfinsternis-Ansicht, Lot im Glasblock und in der Faser-Aufgabe.
- Gezeigt, aber nie genutzt oder erklärt: Prozent der hellen Scheibe (Mondbahn), Knöpfe „Eine Marke weiter/zurück“ und „Mond laufen lassen“, „Strahl durch den Rand der Linse“ und „Fortsetzung hinter der Netzhaut“ in der Legende, Filter in den Einstiegen der Farben, Farbnamen „türkis“ und „magenta“, „Ball auf dem Tisch“, „Pappe“, Stoffe Wasser und Diamant als Faser.
- Gleiches heißt verschieden: Schirm/Wand/Weißer Schirm, Gegenstand/Pappe/Körper, „Felder“/„Streifen“, „schwarz“/„dunkel“, drei Unterschriften der Mondscheibe, „Gegenstandsweite g“/„Gegenstandsweite“, „Knöpfe“ für Kästchen zum Ankreuzen, „Lampen“ bei einer Lampe.
- Linienarten doppelt belegt: gestrichelt für Lot und Achse, für Ziel und Lampe 2, für Bezugslinie und grünen Strahl; Glasblock „gepunktet“ ist gestrichelt; Kernschatten schwarz (Schattenbox) gegen schraffiert (Mondschatten).
- Fehler: Optionsfelder von zwei LichtAufgaben auf einer Seite teilen eine Gruppe (Wahl in der einen löscht die andere); Ids doppelt.

Plan dafür: je Komponente eine Geschichte vor dem ersten Einsatz (z. B. Schattenbox: „Stell dir vor, du baust im dunklen Zimmer eine Lochwand vor die Taschenlampe …“), eine Tabelle je Komponente im Inhaltsleitfaden (Name, Bedienung, Begriffe, Beschriftung, Seite der Einführung), danach jede Seite gegen die Tabelle angleichen.

### Umfang

Drin: die Funde aus Issue #2, Einführung jeder Komponente mit Geschichte, gleiche Begriffe und Beschriftung, nichts Ungenutztes, Pools ≥ 67, fremder Laientest und Fachprüfung. Draußen: neue Seiten, neue Bausteine, Aussehen, Selbsteinschätzung.

## Explore

<!--
- All content questions belong here; Plan maps the answers onto the app. Ask; write no code.
- Skip what earlier answers or the app already tell. At most 2 questions per message, one topic each.
-->

### Tasks

- [x] Read the README of the archetype's template (its path is in skill `lernapps-app`): what the app can do now.
      Tell the creator what is new, if it matters for this increment.
- [x] Load the content guide `.agents/skills/app-content/SKILL.md` and read the earlier plans in `.vibe/plans/`: what
      the app teaches, how its content is made, what is open.
- [x] Interview, one topic per question, the creator's words under "Answers": which competencies, chapters or rounds,
      for which school years; hurdles and examples; the amount; any change of look and feel or of terms. No answer:
      ask once more, then write your assumption with "(guess)".
- [x] Load skill `lernapps-content-research`. Research what the content guide does not cover. Write under "Notes":
      the new competencies by chapter with their ids, the sources you opened.
- [x] Write under "Notes" the didactic approach per competency and the scope (in, out, data range).
- [x] The increment needs a kind of content the guide does not cover (a new page structure, screen, component or kind
      of exercise): load skills `lernapps-explainer-design` and `lernapps-exercise-patterns`. Else skip this task.
- [x] **Checkpoint:** research. Show in plain words: the new competencies by chapter, the didactic approach, the
      scope, every "(guess)", the sources and what is unchecked. Stop and wait. Changes: change them, then ask again.
      Creator: Ja, weiter zum Plan. loch-drei darf wegfallen, wenn keine Tutorregel und kein Seitentext die ID nennt und ein alter Stand die Seite nicht bricht. Kleine Pools mit Begründung, naiver Löser trotzdem ≥ 70 % falsch. Linienarten-Legende im Leitfaden festlegen. Radiogruppen-Bug mit Test beheben. Nachträge: Übungs-IDs bleiben, jede Falle lehrt die Seite vorher, mehrere naive Löser je Generator, keine konstante Antwort und nicht die größte Zahl über 30 %, Aufgaben mit 2 Antworten möglichst vermeiden (Orchestrator)

### Answers

- Auftrag (Orchestrator, Issue #2): die Dreisatz-Aufgaben Fleckhöhe (`fleck-hoehe`), `loch-drei`, Schattengröße, Bildhöhe, Baum, Faser schwerer machen; dazu die begründeten Reste aus Kapitel 1 (`fleck-marke`, Blenden-Regler) und die Pools unter 67 (`quelle-oder-beleuchtet`, `fleck-marke`).
- Gemeinsame Regeln Runde 2: Komponente beim ersten Einsatz mit Geschichte einführen; gleiche Bedienung, Begriffe, Beschriftung, Liste je Komponente im Inhaltsleitfaden; nichts Ungenutztes; fremder Laientest und Fachprüfung, Funde in `.vibe/laientest.md` „Runde 2“.
- Klassenstufen und Umfang bleiben (Kapitel 1: 5–6, Kapitel 2–5: 7–8). Aussehen bleibt.

## Plan

<!--
- Map the new content onto the app with the guide's patterns. The creator confirms the plan in one read.
- After the yes you work on your own.
-->

### Tasks

- [x] Load skill `lernapps-content-growth`. Add the tasks of Code as slices, one per competency, in the guide's
      order, one call each: `npx --no -- lernapps plan add --at slices "<task>"`. Say in each which sub-agent may
      write it in parallel, if any.
- [x] Write "Content method": the guide's patterns, figures and components per slice. Anything new: map it as skill
      `lernapps-explainer-design` says, and say why the guide's patterns do not fit.
- [x] Draw a sketch of each new component or interactive exercise, in `.vibe/sketches/`.
- [x] Show the creator, short: goal, new competencies by chapter, slices; in plain words what learners see and do and
      what is new. At most 2 questions.
- [x] **Checkpoint:** confirm the plan and the content method. Stop and wait for an explicit yes. Changes: change
      them, then ask again.
      Creator: Plan: Ja, bau so; Leitfaden zuerst, dann Musterseite, dann Checkpoint Musterseite mit Screenshots (360 px, Desktop) und Bericht des fremden Laientests. Legende ja, mit zwei Änderungen: Kernschatten und Unbeleuchtetes dunkel gefüllt, Halbschatten hell gefüllt, je mit Namen, gepunktet nur für Linien; Faser mit 4 Antworten (beide / nur der flachere / nur der steilere / keiner). Sub-Agenten für Kapitel 2–5 erlaubt, mit fertigem Leitfaden (Orchestrator)

### Content method

Linien und Flächen, in jeder Komponente gleich (kommt als Legende in den Leitfaden):
- Lichtstrahl: durchgezogen. Mehrere Strahlen in einer Zeichnung tragen am Ende ihren Namen (A–D, R/G/B, „Lampe 1“); ein zweites Muster nur, wenn die Legende unter der Zeichnung es nennt, und nie gestrichelt oder gepunktet.
- Lot: gestrichelt, beschriftet „Lot“. Gestrichelt heißt nur Lot.
- Achse und Bezugsebene (Linsenachse, Faserachse, Erdbahnebene): strichpunktiert, beschriftet.
- Vorher, ohne, eigene Antwort (Spiegel vorher, Weg ohne Block/Prisma, Ort danach, dein Strahl): gepunktet, beschriftet.
- Bahn, Ränder, Gegenstände: dünn durchgezogen ohne Pfeil; Gegenstände (Pappe, Blende, Abdeckung) grau gefüllt und beschriftet.
- Flächen: unbeleuchtet (Kernschatten, Nachtseite, dunkle Mondhälfte) dunkel gefüllt; Halbschatten hell gefüllt (grau); je mit Namen an der Fläche; hell weiß. Muster zusätzlich nur, wo der Kontrast es braucht. Gepunktet gibt es nur für Linien.

Muster je Slice:
- Geschichte vor dem ersten Einsatz jeder Komponente, 2–4 Sätze, aus dem Alltag der Stufe („Stell dir vor …“), danach was man sieht und was man bedient. Aufgabenkomponenten: ein Satz Geschichte vor der ersten Aufgabe der Seite, auf der sie zuerst vorkommt, plus „So antwortest du“.
- Bruchstelle (Kapitel 1, neu in Schattenbox): Zwei schräge Striche (≈) auf Tisch und Strahl; links und rechts maßstäblich, dazwischen fehlt ein Stück, die Maße stehen an der Zeichnung (Bemaßungspfeil „40 cm“). Grund: Der Lineal-Trick ersetzt sonst die Regel der Seite. Die Seite führt sie in der Erklärung mit einer Schattenbox ein (Lernaktion: Schirm wegrücken, bis er hinter die Bruchstelle springt; Merke: auf dem doppelten Weg doppelte Höhenänderung). Kann: Werte zeigen, Strahl nach „Prüfen“ durch die Lücke weiterführen. Kann nicht: Ablesen mit dem Lineal über die Lücke.
- Umkehraufgabe (`fleck-hoehe`, SchattenAufgabe art `lampe`): Regler für die Höhe der Lampe, Ziel ist eine Marke am fernen Schirm.
- Konstruktionsaufgabe Bildhöhe (`bildhoehe`, LinsenAufgabe art `bildhoehe`): Zeichnung wie `schirm`, ohne Schirm; Auswahl der Bildhöhe aus vier Kästchen-Werten (richtig, so groß wie der Gegenstand, Bild im Brennpunkt, Weiten vertauscht).
- Generated mit Seitenwissen: `schattengroesse` (zwei Lampen, Breite des Kernschattens), `baum-netzhaut` (Augenlänge nur auf der Seite), `faser-hoechstwinkel` (Stoff aus der Tabelle, zwei Strahlen, vier Antworten: beide / nur der flachere / nur der steilere / keiner), `quelle-oder-beleuchtet` (drei Dinge, Anzahl der Lichtquellen 0–3). Je Generator mehrere naive Löser (Alltag, Dreisatz mit Textzahlen, konstante Antwort, größte Zahl), jeder ≥ 70 % falsch.
- Seitenwissen vorher: Was eine Aufgabe neu braucht, steht vorher auf der Seite (Bruchstelle und Merke Kap. 1, Kernschatten-Breite mit zwei Lampen als Beispiel in der Erklärung Schatten, Augenlänge 24 mm auf der Seite Auge).
- Alte gespeicherte Stände: Test, dass eine Seite mit altem Stand (alte Art, `loch-drei`) lädt; Browser-Check mit altem localStorage.
- Radiogruppen: Name aus `useId()`, Test mit zwei Komponenten auf einer Seite.

Je Seite Voraussetzungen: unverändert (kein Recap).

## Code

Musterseite: alter Link `?loch-drei=5&fleck-hoehe=999` und gespeicherter Stand mit `loch-drei` im Browser geprüft: keine Fehler, die Seite lädt, `fleck-hoehe` springt auf eine gültige Nummer.

<!--
- Build locally on the branch, on your own. After each task: `plan done`, then one commit with the work and this
  plan. The hooks check each commit; a failing check is fixed from its message, as skill `lernapps-cli` says.
- What you cannot decide: choose, write it under "Key decisions" with "(guess)", go on.
- The creator asks for a change: say your reading in one sentence first.
-->

### Tasks

- [x] (skipped: Branch runde-2 nach Vorgabe des Orchestrators, schon angelegt) `git switch -c increment/<NN>-<short name>` from `main`. Commit this plan on it.
- [x] Load skill `lernapps-cli`. Update the app as its section "Update" says. Commit the update alone and fix its
      findings before any content. The update replaces the `lernapps-*` skills: read again those you use.
- [x] Load skill `lernapps-explainer` and the content guide.
- [x] Load skill `lernapps-content-questions`. Read whole, with your file tool, each reference that "Read when" of
      skill `lernapps-explainer` names for this app's content.
- [x] Decide whether the app needs `scope`, as "`scope`" in
      `.agents/skills/lernapps-explainer/references/structure.md` says. Write the choice under "Key decisions".
- [x] Leitfaden zuerst: Linienarten-Legende, Tabelle je Komponente (Name, Bedienung, Begriffe, Beschriftung, Seite der Einführung), Muster Geschichte und Übungs-Umbau in .agents/skills/app-content/SKILL.md (ich selbst, kein Sub-Agent)
- [x] Musterseite strahlen/geradlinige-lichtausbreitung: Geschichte für Schattenbox und SchattenAufgabe, Bruchstelle in der Zeichnung, fleck-marke und loecher-ausrichten mit fernem Schirm/Blende und Pool ≥ 67, fleck-hoehe als Umkehraufgabe (ID bleibt), loch-drei raus, Schirm-Beschriftung, naive Löser, Test alter gespeicherter Stand (ich selbst)
- [x] strahlen/lichtquellen-und-sehen, schatten, streuung: quelle-oder-beleuchtet mit drei Dingen, schattengroesse mit zwei Lampen (Kernschatten), Pools weg und aenderung ≥ 67, Beschriftungen (Gegenstand, Schirm statt Wand/Pappe), Linienarten, „Abstand Lampe“ (ich selbst, nach der Musterseite)
- [x] sonne-erde-mond: Geschichte für Mondbahn, MondAufgabe, Mondschatten; Mond und Sonne beschriften, Prozent und ungenutzte Knöpfe einbinden oder entfernen, eine Unterschrift der Mondscheibe, Linienarten Seitenansicht, Pools marke und scheibe (Sub-Agent A möglich, eigener Worktree)
- [x] spiegel-brechung: Geschichte für Lichtbox und LichtAufgabe; Radiogruppen-Bug mit Test; faser-hoechstwinkel mit Grenzwinkel-Tabelle (ID bleibt); Lot im Glasblock und in der Faser-Aufgabe; Achse und Lot unterscheidbar; Faser nur aus Glas; Pools ausfall, spiegel-dreht, spiegelkette, lichtleiter (Sub-Agent B möglich)
- [x] linsen-auge: Geschichte für Linsenbox und LinsenAufgabe; bildhoehe als Konstruktionsaufgabe ohne Schirm (ID bleibt); baum-netzhaut ohne 24 mm im Text, Augenlänge auf der Seite; Legende nur mit Genutztem; Kästchen statt Knöpfe; Regler-Namen gleich (Sub-Agent C möglich)
- [x] farben: Geschichte für Farbbox und FarbAufgabe; Filter im Einstieg nennen; türkis/magenta erklären oder vermeiden; Felder statt Streifen, Körper statt Gegenstand, schwarz/dunkel; Bezugslinie im Prisma unterscheidbar; Pools prisma, spektrumkoerper (Sub-Agent D möglich)
- [x] Fremder Laientest (lernapps-learner-check) und Fachprüfung je Kapitel nach dessen erster überarbeiteter Seite; Funde in .vibe/laientest.md „Runde 2“ beheben
<!-- tasks: slices (8 added): one per competency, as written in Plan -->
- [x] A new pattern: load skill `lernapps-learner-check`, do its learner check on the page. Fix what it finds.
- [x] A new pattern: do the subject check of skill `lernapps-learner-check` on the page. Fix what it finds.
- [x] **Checkpoint:** the pattern page, after the first slice. Show it to the creator. A new pattern: ask whether
      the others may follow it, and wait.
      Creator: Musterseite: Ja, die anderen Seiten und Kapitel folgen diesem Muster. Bruchstelle gut, Einführung mit Beispiel und Regler direkt danach so auch bei den anderen Komponenten; den Rahmensatz vor mehreren Übungen beibehalten. Nächster Checkpoint erst bei Veröffentlichen (Orchestrator)
- [x] Update the content guide so that it describes the app as it is now (`app-content-matches`).
- [x] Run `npx --no -- lernapps check` until it passes.
- [x] Look at every changed screen, at 360 px and on a desktop, as "Look at the app" of skill `lernapps-cli` says.

## Commit

<!--
- Publish with the creator's yes. A push to `main` publishes.
- Open the pull requests (to `main`, to the catalog) without asking: they publish nothing.
-->

### Tasks

- [x] (skipped: Die App hat keine Selbsteinschätzung (Entscheidung Version 1); Runde 2 lässt sie laut Umfang draußen) If pages or exercises changed, load skill `lernapps-explainer-self-assessment` and update the self-assessment
      as it says. Commit.
- [x] Load skill `lernapps-github`. Push the branch, open the preview pull request and see its checks to green, as it
      says.
- [x] **Checkpoint:** publish. Show what the increment adds and the preview link. Ask whether it may go online. Stop
      and wait for the yes.
      Creator: Orchestrator hat PR #4 nach grünen Checks gemergt (Squash) (Orchestrator)
- [x] (skipped: Merge hat der Orchestrator selbst gemacht) Load skill `lernapps-commit`. Publish as skill `lernapps-github` says: the pull request squash-merged into
      `main`, the run of `Pages` watched to its end.
- [x] Open the address the job `deploy` printed and confirm the new content. Never use a derived address.
- [x] (skipped: Eintrag unverändert: gleiche Klassen, gleiche Seiten, gleiche Kompetenzen) The app is listed and its entry changes (school years, summary): load skill `lernapps-listing` and write the
      changed entry. Else skip this task.
- [x] Fill the retrospective.
- [x] (skipped: Push auf main ist dieser Runde nicht erlaubt; der Plan liegt auf runde-2) Commit this plan on `main` and push it. A push of only `.vibe/` publishes nothing.
- [x] (skipped: entry unchanged) The entry changed: open the pull request to the catalog as skill `lernapps-listing` says, without asking first,
      and see it to "bestanden". Else skip this task: `npx --no -- lernapps plan skip "entry unchanged"`.
- [x] **Checkpoint:** list. Tell the creator the result: the pull request and its result, or, when the entry did not
      change, that the catalog takes over the app by itself. Tick it with their reply.
      Creator: PR #4 gemergt (b7755fc), Pages grün, live geprüft, Issue #2 geschlossen. Retrospektive als Commit auf runde-2, Orchestrator bringt sie nach main (Orchestrator)
- [x] (skipped: Plan wurde nicht auf main gepusht; der Orchestrator übernimmt ihn von runde-2) If the plan changed since its last push, commit it on `main` and push again.

## Retrospective

<!-- At the end of Commit. Facts, short, no names. Read by review and evals. -->

### Phases reached

commit; Checkpoints Recherche, Plan, Musterseite und Veröffentlichen bestätigt (Orchestrator); PR #4 nach grünen Checks vom Orchestrator gemergt, Pages-Lauf erfolgreich, neue Fassung unter http://lernapps.net/physik-licht/ online.

### Creator turns after the plan

5 Nachrichten des Orchestrators: Musterseite freigegeben; Fortsetzung nach Nutzungslimit (zweimal); Veröffentlichen mit zwei Auflagen (Fachprüfung Kap. 2–5, Diamant 24°); Merge. Dazu Sammelhinweise an alle Apps (Sperren nach Prüfen, Screenreader-Text, 30-%-Regel, Rückmeldung ohne Gegenantwort).

### Where I had to guess

- Branch `runde-2` statt `increment/02-runde-2` (Vorgabe des Orchestrators).
- Plan auf `main` committen: nicht gemacht, Push nur auf `runde-2` erlaubt; der Plan liegt auf `runde-2`.
- Selbsteinschätzung: weiter keine (Entscheidung Version 1, Umfang dieser Runde).
- Diamant-Grenzwinkel: zuerst 25° (Unteragent, damit Tabelle und Modell passen), auf Wunsch des Orchestrators 24° mit Modell n = 2,42.
- Fachprüfung: zuerst nur Musterseite (Sparsamkeit), dann auf Verlangen für Kapitel 2–5 nachgeholt.
- Fund an der Vorlage (Einheit eines generated-Zahlenfelds rutscht bei 360 px unter das Feld) gemeldet, nicht selbst behoben.
- Fehler unterwegs: Arbeitskopien der Unteragenten einmal mit eingecheckt (sofort wieder entfernt).
