# AgentEnsemble — STATUS / start hier

Bijgewerkt 2026-12-21 (CET). Dit bestand is het korte operationele overdrachtspunt, niet het volledige handboek. Projectregels in AGENTS.md blijven leidend. Werkplan en beslislog: [AE-STABILITY-001 #6](https://github.com/roelofgootjesgit/AgentEnsemble/issues/6). Algemene werkwijze: [docs/werkwijze.md](docs/werkwijze.md).

## Hervatten in een nieuw gesprek
1. Lees dit bestand en uitsluitend de gelinkte actieve taak/PR. Lees extra bestanden pas bij een concrete ontbrekende vraag.
2. Meld in maximaal vijf regels: status, laatste bewezen actie, blokkade, volgende actie, eventueel één open besluit. Verifieer actuele externe toestand vóór een mutatie of betaalde actie; herhaal geen oude review of ongewijzigd besluit.
3. Werk één taak af. Leg na elke toestandsovergang bewijs, exacte SHA/PR/run-ID, tijdstip, kostenstatus en volgende actie vast. Update STATUS; log details in het issue, niet in chatgeschiedenis. Geen automatische start vanuit dit bestand.

## Besluiten
- QuantMetrics gepauzeerd tot AE-STABILITY-001 geaccepteerd is. QD-003 behouden, niet opnieuw bouwen of mergen.
- GPT regie/triage; Cursor bouwt; Claude onafhankelijke, exact-head review; owner beslist over betaalde starts en merges.
- Bestaande n8n en credentials behouden; geen credentialwaarden in repo/chat. Browser-first review, betaalde API alleen expliciet opt-in. Behoud veiligheids- en projectspecifieke gates; geen automatische retries.
- Budgetdoel owner €150/maand, on-demand uit volgens laatste bevestiging; actuele private ruimte vóór een betaalde actie opnieuw controleren. Geen harde limiet claimen zonder technische afdwinging. Niet bij iedere read-only status opnieuw vragen.

## Koppelingen (laatst bewezen, geen garantie van huidige toegang)
| Koppeling | Laatste bewijs / status |
|---|---|
| GitHub | AgentEnsemble main op 625e8f80b97877ff781a34f6a6821a68ca8448cd gecontroleerd 21 dec. |
| n8n AgentEnsemble | [Bestaande workflow](https://gtsafbouw.app.n8n.cloud/workflow/xrBwehekO01VBypr), mode off, issue 183, review/publish false na laatste controle. Status-only GET mogelijk via bestaande credential. Geen nieuwe import zonder noodzaak. |
| Cursor API | GET /agents en /runs en één POST bewezen 21 dec. Extra runs incident; geen nieuwe dispatch. |
| Claude | Handmatige chatreview bewezen; GitHub-link retrieval kan falen. Lever minimale volledige relevante tekst/diff en exacte head aan; geen claim van review op niet-gelezen inhoud. API betaalde review niet opnieuw getest. |
| GPT API | Niet opnieuw geverifieerd; geen betaalde API-call nodig voor handmatige GPT-regie. |

## Actieve taak: AE-STABILITY-001
- [Issue #6](https://github.com/roelofgootjesgit/AgentEnsemble/issues/6) — WIP 1.
- Eerst bestaande [PR #5](https://github.com/roelofgootjesgit/AgentEnsemble/pull/5) (draft, head bbbbed8882cbe9ba6c33d2fee0b2cf0610532790) beoordelen op opt-in defaults, 16 offline tests gemeld, geen deploy/merge. Main heeft oudere defaults. [PR #3](https://github.com/roelofgootjesgit/AgentEnsemble/pull/3) oudere parserfix, niet mergeable; niet blind opnieuw implementeren. 
- Vervolgens read-only incidentanalyse en runtime contract; dan gerichte offline workflow-tests; alleen daarna één owner-goedgekeurde pilot. Zie #6 voor acceptatiecriteria.
- Open: technische oorzaak extra runs, actuele kosten, vaste ondersteunde builder/reviewer runtime, duurzaam status-only en idempotency, pilotbewijs.

## Geparkeerde QuantMetrics
- QD-003 [issue #183](https://github.com/roelofgootjesgit/QuantMetrics-Suite/issues/183), base 220b4e1997143d96cc85b15553aff490db166727, [draft PR #186](https://github.com/roelofgootjesgit/QuantMetrics-Suite/pull/186), head 72a5bcafb45a559601a77479bf0325799946e45e.
- Eén geautoriseerde POST/run, twee extra finished runs; [N6 incident en exacte IDs](https://github.com/roelofgootjesgit/QuantMetrics-Suite/issues/183#issuecomment-7926571755). [Tijdcorrelatie](https://github.com/roelofgootjesgit/QuantMetrics-Suite/issues/183#issuecomment-7926632027) wijst mogelijk op PR-gerelateerde vervolgruns, onbewezen.
- Builder CPython 3.12.3, spec vereist 3.13; verplichte suites NOT RUN; root CI groen is geen modulebewijs. Geen review-/merge-goedkeuring, geen repair of retry.
- Hervatten pas na stabilisatiebesluit en afzonderlijke incidentresolutie; behoud QD-003 gates.

## Eerstvolgende actie
Laat STATUS.md incorporeren in main via docs-PR met owner-merge. Beoordeel daarna bestaande PR #5 op exact head, zonder paid run; hergebruik de reeds gemaakte fix. Na afhandeling PR #5 voeg één verwijzing naar STATUS.md toe aan AGENTS.md, zodat nieuwe gesprekken dezelfde route volgen.
