# AE-DECISION-002 — Vereenvoudigen en terug naar onderzoek

Datum: 2026-12-23 | Status: **VOORGESTELD** — niet van kracht zonder expliciet owner-akkoord.
Basis: main `18aefb282d9144d31aa59385b2f39e28e7e614f5`; discussie [AE-DISCUSSION-001, PR #17](https://github.com/roelofgootjesgit/AgentEnsemble/pull/17) op `c97367d089b85a55c8b88554c10fcd84f8bf5b1b`.

## Wat dit herroept
Dit voorstel vervangt delen van [Autonomy First](decision-autonomy-first.md), van dezelfde dag:
- "geen tijdelijke terugkeer naar handmatige ontwikkeling" vervalt;
- "QuantMetrics gepauzeerd tot AE-STABILITY-001 geaccepteerd" vervalt;
- het einddoel (autonome ontwikkelloop) blijft, maar komt gefaseerd.

Akkoord op dit document is het nieuwe owner-besluit dat daarvoor nodig is.

## Reviewposities

| Onderwerp | Claude | Cursor |
| --- | --- | --- |
| Strikte native n8n-route | Stoppen | Stoppen |
| Voorkeur voor latere automatisering | GitHub Actions-controller | Vereenvoudigd n8n |
| Bescherming tegen de eigen beheerder | Geen eis | Geen eis |
| Dubbele starts en budget bewaken | Essentieel | Essentieel |
| Onafhankelijke review | Behouden | Behouden |
| Productie nu vrijgeven | Nee | Nee |

Herkomst: de Claude-kolom komt uit Claudes review op de PR #17-head. De Cursor-kolom komt uit de door de owner doorgegeven GPT-samenvatting; Claude heeft Cursors review niet zelf gelezen.

## Besluit (voorstel)
Eerst een ontwikkelcyclus met handmatige stappen (MVP). De keuze tussen GitHub Actions en n8n wordt uitgesteld tot een gemeten knelpunt die nodig maakt.

### De MVP-cyclus
1. GPT schrijft één issue: doel, `allowed_files`, acceptatiecriteria, basis-SHA.
2. Owner start Cursor handmatig vanuit Cursor zelf. Geen dispatch via n8n.
3. Cursor opent een PR.
4. CI draait op de PR-head, inclusief de tests van de geraakte module op de vereiste runtime.
5. Claude reviewt handmatig op de exacte SHA.
6. Bij REQUEST CHANGES: maximaal twee correctierondes, door de owner gestart.
7. Owner beslist over de merge. Geen auto-merge.

### Waarborgen
- Eén actieve taak; alleen de owner start betaalde runs.
- Vóór elke start: controleren dat er geen agent of actieve run voor het issue is.
- Cursor: on-demand uit en automatisch CI-herstel uit. Nagaan of agents zich op PR's abonneren en dat waar mogelijk uitzetten.
- Claude API: niet nodig in de MVP; auto-reload uit.
- Accounts van GitHub, Cursor en n8n met 2FA.
- Budget EUR 150 per maand. Geen harde limiet claimen buiten wat de provider afdwingt.

Dit voorkomt dubbele starts **procedureel**, niet technisch. Dat risico accepteert de owner met dit besluit.

## Wat stopt, wat blijft
- Stoppen: onderzoek naar de strikte n8n-grens (O3, customData/URL-guard, replaygrens) en verdere bouw aan CAS en dispatchregister.
- Blijven: bestaande code, tests en bewijs. Niets verwijderen.
- Alle gates voor geautomatiseerde n8n-dispatch blijven **BLOCKED**. Dit besluit geeft niets vrij.
- De oude live workflow met Cursor-POST niet starten; voorstel: na aparte toestemming archiveren of de POST-node verwijderen.

## Timebox en acceptatie
Maximaal **8 ontwikkeluren** AgentEnsemble-werk. Dit is een grens, geen bewezen schatting. Technisch afgedwongen dispatch valt er niet onder.

De MVP is geslaagd als één echte taak:
- van issue naar mergeklare PR gaat met groene CI op de exacte head;
- een Claude-review op diezelfde SHA heeft, na hooguit twee correctierondes;
- alle run-ID's en kosten vastgelegd heeft;
- 24 uur na afronding geen onbekende run toont.

Bij overschrijding van de timebox: stoppen met AgentEnsemble-werk en handmatig doorwerken.

## Terug naar QuantMetrics
De eerste MVP-taak is een kleine QuantData-taak (historische Dukascopy-data). Zo test dezelfde cyclus het gereedschap en levert die onderzoekswerk op, met WIP 1.

QD-003 blijft geparkeerd: incident, runtime-eis (CPython 3.13) en mergeblokkade blijven gelden. De MVP-taak raakt QD-003 niet.

Daarna: reproduceerbare experimentomgeving, niet-ML baseline op XAUUSD, pas dan ML. Er is geen edge bewezen.

## Later automatiseren
Alleen een stap die in minstens twee cycli aantoonbaar tijd kostte. Dan een kleine nieuwe ontwerpreview, waarin Actions en n8n tegen dat ene knelpunt worden vergeleken.

## Open owner-besluiten
1. Herroep je de twee regels uit Autonomy First hierboven?
2. Geldt de blokkade op nieuwe Cursor-dispatch na het extra-run-incident ook voor een handmatige start? Zo ja: wat is nodig om die op te heffen?
3. Accepteer je procedurele in plaats van technische bescherming tegen dubbele starts?

## Akkoord

| Partij | Stand |
| --- | --- |
| GPT | Optie E voorgesteld; akkoord op deze tekst open |
| Claude | Akkoord met deze tekst (mede-opsteller, dus geen onafhankelijke review ervan) |
| Cursor | Open |
| Owner | Open |

Na akkoord: STATUS.md en issue #6 bijwerken in een aparte wijziging.
