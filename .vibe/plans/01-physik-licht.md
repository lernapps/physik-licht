---
# Read by the hooks, the review, the evals. Schema: @lernapps/tooling/guidance/plan-front-matter.v1.schema.json
# Written by `lernapps plan` and the hooks: never change a key or a value by hand.
archetype: explainer
phase: code
prePushFailures: 0
failedChecks: { app-content-guide: 15, checks-pass: 19 }
---

# Plan: physik-licht, first version

<!--
For you, the assistant. The process is in AGENTS.md; this plan holds the method.
- You write only below Goal, Key decisions, Notes, Answers, Entry draft, Content method and Retrospective, in the
  creator's language. Delete the comment of a section once the section is filled.
- Work on the branch `work`, locally: push nothing before Commit.
-->

*Started 2026-12-20. Explore, Plan, Code, Commit.*

## Goal

Lernende der Klassen 5 bis 8 bauen das Lichtstrahlmodell Schritt für Schritt auf: Sie lassen Lichtstrahlen an Blenden, Spiegeln, Glas, Linsen und Filtern laufen, sagen vorher, was passiert, und sehen dann nach. Der Explainer übt die 13 Bausteine des Strangs `physik/elektromagnetische-strahlung` von der geradlinigen Lichtausbreitung bis zu den Farben (Issue lernapps/apps#369, Epic #376).

## Key decisions

- Archetyp `explainer`, Format 2, `strand: physik/elektromagnetische-strahlung`: Erklärseiten mit Übungen auf jeder Seite; Komponenten für alles, was kein Block kann (Strahlen laufen lassen, Spiegel drehen, Schirm verschieben, Mond auf die Bahn stellen).
- Nur Deutsch (Auftrag des Owners).
- Fünf Kapitel wie im Issue, eine Seite je Baustein (13 Seiten). Reihenfolge nach `requires`; kein Baustein verlangt etwas außerhalb des Strangs, also kein Recap.
- Rechenkerne: `Licht.ts` (Strahlen, Spiegel, Brechung, Linse, Schatten), `Mond.ts` (Mondbahn, Phasen, Finsternisse), `Farbe.ts` (Spektrum, Filter). Anzeige und Prüfung rechnen mit demselben Code, ohne Zufall.
- Das Strahlenmodell wird am Ende als Modell mit Grenze benannt; ein Schlusssatz in Kapitel 5 weist auf die Wellenlänge im Explainer „Strahlung und Klima" (#371), ohne das Wellenmodell einzuführen.
- Keine Selbsteinschätzung in der ersten Version (optional). (guess)
- Keine Geschichte: die Lichtbox trägt die Seiten. (guess)
- Mondphasen entstehen nicht durch den Erdschatten: diese Fehlvorstellung ist eine falsche Option.
- Farben ohne eigene Farben der App: Beschriftung, Muster und Strichart; Farbnamen stehen immer im Text.
- `absorption-emission-transmission` und `geradlinige-lichtausbreitung` lehrt dieser Explainer; #371 holt sie per Recap ab.

## Notes

Strang `physik/elektromagnetische-strahlung`, Karte von origin/main. Kapitel und Bausteine (Stufe):

1. Licht breitet sich geradlinig aus (5-6): geradlinige-lichtausbreitung, lichtquellen-und-sehen, schatten, streuung
2. Sonne, Erde und Mond (7-8): mondphasen, finsternisse
3. Spiegel und Brechung (7-8): reflexion, brechung, totalreflexion-lichtleiter
4. Linsen und Auge (7-8): sammellinse-abbildung, auge-und-sehhilfen
5. Farben (7-8): absorption-emission-transmission, farben-und-spektralzerlegung

Didaktik: Das Lichtstrahlmodell (Sender, Strahl, Empfänger) in einer virtuellen Lichtbox. Lernende sagen vorher, lassen die Strahlen laufen und vergleichen. Ein Übungsstrahl wird erst nach „Prüfen“ in Echtzeit gezeigt.

Komponenten (alle mit Rechenkern, feste Schritte, ohne Zufall; je eine Anzeige und eine Aufgabenkomponente mit `generate/check/solution/wrong/reason/describe`):
Schattenbox (Blenden, Sehen, Schatten, Streuung), Mondbahn, Lichtbox (Spiegel, Glas, Lichtleiter, Linse mit Schirm, Auge), Farbbox (Lampen, Filter, Körper, Prisma). Grenzen: 20 kB gzip je Komponente, keine eigenen Farben, kein Punktestand, kein Zeitdruck, `describe` für den Text ohne JavaScript.

Umfang: Deutsch, alle 13 Bausteine, Zahlenbereiche mit nahen Werten. Quellen: Karte (iCan, requires), Fachwissen; keine Fremdtexte, keine Bilder von Dritten.

Qualität (harte Bedingung des Owners): `exercise-needs-the-page` wie ein Fehler; Test mit naivem Löser je generated-Block und je Übungskomponente; Laientest durch frische Sub-Agenten nach dem ersten Kapitel und am Ende; Fachprüfung mit der Prüfliste (Modell mit Grenze, Brücke zur Wellenlänge, Mondphasen nicht durch Erdschatten, Handykamera und Fernbedienung nicht mit jedem Gerät, Wellenmodell nicht einführen). Bericht in `.vibe/laientest.md`.

### Seiten, Herleitung und Fehlvorstellung je Baustein

Ein Baustein, eine Seite (Ordner = Kapitel). Voraussetzungen außerhalb des Strangs gibt es nicht; kein Recap.

| Seite | Wie Lernende hinkommen | Fehlvorstellung, die das Feedback fängt |
|---|---|---|
| strahlen/geradlinige-lichtausbreitung | Lampe, Lochblenden und Schirm: Blende verschieben, bis Licht ankommt; Strahlen mit dem Lineal zeichnen | Licht biegt um Ecken; der Fleck liegt auf gleicher Höhe wie die Lampe (Lochblende kehrt um) |
| strahlen/lichtquellen-und-sehen | Lampe, Ball, Auge: den Weg des Lichts ins Auge legen; Dinge sortieren | Das Auge sendet Strahlen aus; Mond und Spiegel sind Lichtquellen; Strahlen sind in klarer Luft sichtbar |
| strahlen/schatten | zwei Lampen, Gegenstand, Schirm: Punkte auf dem Schirm einordnen (hell, Halbschatten, Kernschatten); Lampe verschieben | Dunkel hinter dem Gegenstand heißt Kernschatten; ein Schatten ist ein Ding, das wandert |
| strahlen/streuung | raue und glatte Fläche: viele Strahlen, viele Augenpunkte; Strahl im Nebel | Raue Flächen werfen kein Licht zurück; Strahlen sieht man auch in klarer Luft |
| sonne-erde-mond/mondphasen | Mond auf die Bahn stellen, die Phase von der Erde aus ablesen und umgekehrt | Phasen entstehen durch den Erdschatten; Neumond ist „Mond hinter der Erde“; zunehmend und abnehmend vertauscht |
| sonne-erde-mond/finsternisse | Stellung und Seitenansicht der geneigten Bahn; Kern- und Halbschatten des Monds | Jeder Neumond bringt eine Sonnenfinsternis; Mondfinsternis ist der Mond im Schatten der Erde bei Neumond |
| spiegel-brechung/reflexion | Spiegel drehen, bis der Strahl das Ziel trifft; Winkel zum Lot messen; Drehung des Spiegels gegen Drehung des Strahls | Winkel zur Spiegelfläche statt zum Lot; Strahl dreht sich so viel wie der Spiegel |
| spiegel-brechung/brechung | Strahl in Glas und Wasser: Weg wählen, Winkel vergleichen, Glasblock | Strahl geht gerade durch; wird vom Lot weg gebrochen beim Eintritt in dichteren Stoff; Austritt ändert nichts |
| spiegel-brechung/totalreflexion-lichtleiter | Strahl im Glas an der Grenze zur Luft, Grenzwinkel suchen; Lichtleiter | 45° als Grenzwinkel für alle Stoffe; totalreflektiert wird bei kleinem Winkel |
| linsen-auge/sammellinse-abbildung | Gegenstand, Linse, Schirm: Schirmstellung vorhersagen, dann prüfen; Hilfsstrahlen wählen | Bild entsteht im Brennpunkt; Bild steht aufrecht; halbe Linse gibt halbes Bild |
| linsen-auge/auge-und-sehhilfen | Auge als Linse mit Netzhaut: Bildpunkt vor, auf oder hinter der Netzhaut; Brille wählen | Sammellinse hilft bei Kurzsichtigkeit; kurz- und weitsichtig vertauscht |
| farben/absorption-emission-transmission | Lampe, Filter, Körper: was kommt durch, was wird verschluckt, was strahlt selbst | Ein roter Körper ist auch in grünem Licht rot; Filter „färben“ weißes Licht |
| farben/farben-und-spektralzerlegung | Prisma zerlegt weißes Licht; Filter vor dem Schirm; Körperfarbe aus dem Spektrum | Das Prisma färbt das Licht; Rot wird am stärksten gebrochen |

Umfang: alle Bausteine, deutsch, Zahlenbereiche mit nahen Werten (Grenzwinkel, f und g, Mondstellungen in 45°-Schritten, Lampenabstände).


## Explore

<!--
- Find out what the app teaches, for whom, how much and how it looks. Ask; write no code, run no `create`.
- An answer counts only in the creator's words under "Answers". At most 2 questions per message, one topic each.
-->

### Tasks

- [x] Check the start: the folder `.agents/skills/lernapps-app` exists (else stop and tell the creator that the folder
      was not started with `init`), and `git branch --show-current` prints `work` (else `git switch -c work`).
- [x] Load skill `lernapps-app`. Tell the creator in two sentences what a lernapps app is and where it will live,
      and that you do the technical part (GitHub) at the end.
- [x] Interview: ask the topics "Goal" and "Learners" of "Answers".
- [x] Load skill `lernapps-map-assignment` and do what it says: the map's competencies under "Notes", or its
      assignment. A subject without a map: skip this task and say so.
- [x] Load skill `lernapps-exercise-patterns` and read its reference for the subject. Note under "Notes" how learners
      will practise what the goal names.
- [x] Choose the archetype as skill `lernapps-app` says. Write it and its reason under "Key decisions".
- [x] Run `npx --no -- lernapps skills --archetype <name>` with the chosen archetype. It installs the archetype's
      skills and adds the archetype's tasks to this plan.
- [x] Load skill `lernapps-explainer-design`. An explainer has the look of the runtime: write "fixed by the
      archetype" under the topic "Look and feel" of "Answers".
- [x] Interview: ask every other topic of "Answers", in order. Leave out only a topic that an answer of the creator
      already covers, and note which answer. A topic nobody answered is asked once before you write an assumption
      with "(guess)".
- [x] Load skill `lernapps-content-research` and research as it says. Write under "Notes": the strand or subject, the
      competencies by chapter with their ids, the sources you opened.
- [x] Write under "Notes" which competency goes on which page and which pages form a chapter, as "Map the content" of
      skill `lernapps-explainer-design` says. Per page, name the prerequisites the app does not practise.
- [x] Write under "Notes", one line per competency: how learners get there (they derive it, they do not only read it
      off), and which misconception the feedback catches.
- [x] Write under "Notes" the scope: what is in, what is out and why, the data range (for example "all main-group
      elements", never a silent "1–20"), the languages.
- [x] **Checkpoint:** research. Show in plain words: the strand or why none, the competencies by chapter, the didactic
      approach, the scope, every "(guess)", the sources and what is unchecked, the archetype and its reason. Stop and
      wait. Changes: change them, then ask again.
      Creator: Du arbeitest selbständig; es gibt keinen Checkpoint mit Screenshots. (Auftrag des Owners)

### Answers

<!-- The interview: per topic the creator's answer, in their words. Keep the topics. -->

- Goal: Auftrag lernapps/apps#369 und Prompt des Owners: Lichtstrahlmodell aufbauen, möglichst viele generated Übungen mit eigenen Komponenten, die echte Vorgänge zeigen.
- Learners: Klassen 5 bis 8, Alltag und Voraussetzungen der Karte.
- Model and focus: `lernapps/physik-bewegung-kraft`; Übungen und Komponenten zuerst.
- Hurdles: Fehlvorstellungen je Seite siehe Content method.
- Content: der Assistent schreibt, Fachwissen; keine Fremdmaterialien.
- Amount: alle 13 Bausteine.
- Languages: nur Deutsch.
- Look and feel: fixed by the archetype.
- Terms: Lichtbox, Strahl, Lot, Schirm, Kernschatten, Halbschatten.
- Finding the app: Licht, Schatten, Spiegel, Linse, Mondphasen, Farben, Physik Klasse 5 bis 8.

## Plan

<!--
- Map the confirmed content onto the archetype. No new content questions: a gap in the content goes back to Explore.
- The creator confirms the plan in one read.
-->

### Tasks

- [x] Map the content as "Map the content" of skill `lernapps-explainer-design` says, and write the result under
      "Content method".
- [x] Choose a pattern per competency as skill `lernapps-exercise-patterns` says, and add it to "Content method".
- [x] Add to "Content method" one line per page, as "Engagement" of skill `lernapps-explainer-design` says: the
      opening task, the change of activity, the reward, the story.
- [x] Add the tasks of Code, each one a piece of work that ends in a commit. First the pattern: one complete page or
      screen, `npx --no -- lernapps plan add --at pattern "<task>"`. Then the others, one call each:
      `npx --no -- lernapps plan add --at pages "<task>"`. Each task says what it builds and what it shows.
- [x] Draw a sketch of each screen, component or interactive exercise: a static SVG or image, or the steps with what
      learners see after each. Keep the files in `.vibe/sketches/`.
- [x] Show the creator, short: goal, competencies by chapter, the Code tasks, the sketches, and the content method in
      plain words (what learners see and do, what the app cannot do). At most 2 questions.
- [x] **Checkpoint:** confirm the plan and the content method. Stop and wait for an explicit yes. Changes: change
      them, then ask again.
      Creator: Du arbeitest selbständig; es gibt keinen Checkpoint mit Screenshots. (Auftrag des Owners)

### Content method

Muster: Jede Seite beginnt mit einem Ausprobieren (Anzeigekomponente, Lernende stellen etwas ein), dann kurze Erklärung, dann Übung mit mindestens einer Aufgabenkomponente und einer Frage oder einem generated-Block. Aufgaben nennen ihre Zahlen nur in der Zeichnung; Rückmeldungen nennen Fehler und Weg, nie das Ergebnis; Vorgänge laufen in Echtzeit nach „Prüfen“ und bleiben stehen. Anzeige und Prüfung rechnen mit `Licht.ts`, `Mond.ts` oder `Farbe.ts`. Komponenten: Schattenbox/SchattenAufgabe (Kapitel 1), Mondbahn/MondAufgabe (Kapitel 2), Lichtbox/LichtAufgabe (Kapitel 3 und 4), Farbbox/FarbAufgabe (Kapitel 5). Ein Kapitel spätere Seiten fügt ein Agent aus dem Inhaltsleitfaden hinzu.
<!-- An explainer: per figure, model and component its learning action in two to four sentences
(`explainer-representation-explained`); per page its prerequisites the app does not practise, and which get a recap
page, which a link. -->

## Code

<!--
- Build the app, locally on `work`, on your own. After each task: `plan done`, then one commit with the work and this
  plan. The hooks check each commit; a failing check is fixed from its message, as skill `lernapps-cli` says.
-->

### Tasks

- [x] Load skill `lernapps-cli`. Create the app as its section "Create" says:
      `npx --no -- lernapps create --archetype explainer`.
- [x] Fill the content guide `.agents/skills/app-content/SKILL.md` from "Notes" and "Content method": every heading,
      no "FILL IN" left. Commit it before any content.
- [x] Load skill `lernapps-explainer`.
- [ ] Load skill `lernapps-content-questions`. Read whole, with your file tool, each reference that "Read when" of
      skill `lernapps-explainer` names for this app's content.
- [ ] Decide whether the app needs `scope`, as "`scope`" in
      `.agents/skills/lernapps-explainer/references/structure.md` says. Write the choice under "Key decisions".
- [ ] Rechenkern Licht.ts, Seite strahlen/geradlinige-lichtausbreitung mit Schattenbox und SchattenAufgabe (Blenden): Muster für Aufgaben, Tests und naiven Löser
<!-- tasks: pattern (1 added): the one page or screen that is the pattern for the others -->
- [ ] Load skill `lernapps-learner-check` and do its learner check on the pattern page. Fix what it finds.
- [ ] Do the subject check of skill `lernapps-learner-check` on the pattern page. Fix what it finds.
- [ ] **Checkpoint:** the pattern page. Show the creator the page and ask whether the others may follow it. Stop
      and wait. A change: change the pattern first.
- [ ] Kapitel 1 fertig: Seiten lichtquellen-und-sehen, schatten, streuung mit Schattenbox, SchattenAufgabe und Tests
- [ ] Kapitel 2: Mond.ts, Mondbahn, MondAufgabe, Seiten mondphasen und finsternisse
- [ ] Kapitel 3: Lichtbox (Spiegel, Glas, Lichtleiter), LichtAufgabe, Seiten reflexion, brechung, totalreflexion-lichtleiter
- [ ] Kapitel 4: Lichtbox mit Linse, Schirm und Auge, Seiten sammellinse-abbildung und auge-und-sehhilfen
- [ ] Kapitel 5: Farb.ts, Farbbox, FarbAufgabe, Seiten absorption-emission-transmission und farben-und-spektralzerlegung
<!-- tasks: pages (5 added): the other pages or screens, after the pattern -->
- [ ] Update the content guide so that it describes the app as built (`app-content-matches`).
- [ ] Run `npx --no -- lernapps check` until it passes.
- [ ] Look at every screen and state, at 360 px and on a desktop, as "Look at the app" of skill `lernapps-cli` says.
      Compare each with its sketch.
- [ ] Do the whole-app check of skill `lernapps-learner-check`. Fix what it finds; write under "Notes" what.
- [ ] Do the subject check of skill `lernapps-learner-check` on all pages. Fix what it finds; write under "Notes" what.

## Commit

<!--
- Put the app on GitHub, publish it with the creator's yes, then list it. A push to `main` publishes.
- Open the pull requests (to `main`, to the catalog) without asking: they publish nothing.
- The creator asked to stop before publishing (a trial): stop here and say so.
-->

### Tasks

- [ ] Load skill `lernapps-explainer-self-assessment`. Add the self-assessment as it says, or write under "Key
      decisions" why the app has none. Commit.
- [ ] Load skill `lernapps-github`. Set up the repository and Pages as it says.
- [ ] Push `work`, open the preview pull request and see its checks to green, as skill `lernapps-github` says.
- [ ] **Checkpoint:** publish. Show what the app does and the preview link from the comment "Vorschau der App". Ask
      whether it may go online. Stop and wait for the yes.
- [ ] Load skill `lernapps-commit`. Publish as skill `lernapps-github` says, and confirm at the address it names that
      the app shows.
- [ ] Load skill `lernapps-listing`. Write the entry under "Entry draft" as it says, with the creator's answer to
      "Finding the app".
- [ ] Fill the retrospective.
- [ ] Commit this plan on `main` and push it: the listing check and the review read it there.
- [ ] **Checkpoint:** list. Open the listing pull request as skill `lernapps-listing` says, without asking first: the
      pull request is the review. See it to "bestanden", then show the creator the pull request and its result.
- [ ] If the plan changed since its last push, commit it on `main` and push again.

### Entry draft

<!-- YAML valid against the entry schema the listing skill names. Only known values, never invented. -->

```yaml
```

## Retrospective

<!-- At the end of Commit, before the listing pull request. Facts, short, no names. Read by review and evals. -->

### Phases reached

<!-- Last phase completed, checkpoints passed. E.g. "commit; confirmed, published". -->

### Creator turns after the plan

<!-- Number of creator messages after the confirmation, topic of each. Target: at most 3. -->

### Where I had to guess

<!-- Each gap in plan, skills, messages or answers, and your choice. "None" if none. -->
