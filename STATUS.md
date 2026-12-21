# AgentEnsemble — STATUS / start hier

Bijgewerkt 2026-12-21 (CET). Dit bestand is het korte operationele overdrachtspunt, niet het volledige handboek. Projectregels in AGENTS.md blijven leidend. Werkplan en beslislog: [AE-STABILITY-001 #6](https://github.com/roelofgootjesgit/AgentEnsemble/issues/6). Algemene werkwijze: [docs/werkwijze.md](docs/werkwijze.md).

## Hervatten in een nieuw gesprek
1. Lees dit bestand en uitsluitend de gelinkte actieve taak/PR. Lees extra bestanden pas bij een concrete ontbrekende vraag.
2. Meld in maximaal vijf regels: status, laatste bewezen actie, blokkade, volgende actie, eventueel één open besluit. Verifieer actuele externe toestand vóór een mutatie of betaalde actie; herhaal geen oude review of ongewijzigd besluit.
3. Werk één taak af. Leg na elke toestandsovergang bewijs, exacte SHA/PR/run-ID, tijdstip, kostenstatus en volgende actie vast. Update STATUS; log details in het issue, niet in chatgeschiedenis. Geen automatische start vanuit dit bestand.

## Vaste toegang bij ieder nieuw gesprek
- GitHub: https://github.com/roelofgootjesgit/AgentEnsemble — lees STATUS.md op main en de actieve taak; controleer de nieuwste PR voordat je verder bouwt.
- n8n Cloud: https://gtsafbouw.app.n8n.cloud
- Bestaande AgentEnsemble-workflow: https://gtsafbouw.app.n8n.cloud/workflow/xrBwehekO01VBypr (ID `xrBwehekO01VBypr`).
- Open deze bestaande workflow via de beschikbare browser/toegang; hergebruik de daarin ingestelde GitHub-, Cursor- en Anthropic-credentials. Geen nieuwe workflow, sleutels of koppelingen aanmaken alleen omdat een nieuw gesprek begint.
- Controleer eerst read-only de actuele workflowstand, actieve runs en toegang. Ontbreekt browser- of API-bediening in de huidige sessie, meld precies welke toegang ontbreekt; claim niet dat de bestaande koppelingen weg zijn. Geen geheimen ophalen of publiceren.
- Betaalde starts blijven onder de bestaande autorisatie-, budget- en incidentgates vallen. Een link is geen startautorisatie.

## Besluiten
- QuantMetrics gepauzeerd tot AE-STABILITY-001 geaccepteerd is. QD-003 behouden, niet opnieuw bouwen of mergen.
- GPT regie/triage; Cursor bouwt; Claude onafhankelijke, exact-head review; owner beslist over betaalde starts en merges.
- Bestaande n8n en credentials behouden; geen credentialwaarden in repo/chat. Browser-first review, betaalde API alleen expliciet opt-in. Behoud veiligheids- en projectspecifieke gates; geen automatische retries.
- Budgetdoel owner €150/maand, on-demand uit volgens laatste bevestiging; actuele private ruimte vóór een betaalde actie opnieuw controleren. Geen harde limiet claimen zonder technische afdwinging. Niet bij iedere read-only status opnieuw vragen.

## Koppelingen (laatst bewezen, geen garantie van huidige toegang)
| Koppeling | Laatste bewijs / status |
|---|---|
| GitHub | AgentEnsemble PR #8 gemerged op 53a1409db10eb42c397f81b2ff8950959ed8bcbb op 21 dec. |
| n8n AgentEnsemble | [Bestaande workflow](https://gtsafbouw.app.n8n.cloud/workflow/xrBwehekO01VBypr), mode off, issue 183, review/publish false na laatste controle. Status-only GET mogelijk via bestaande credential. Geen nieuwe import zonder noodzaak. |
| Cursor API | GET /agents en /runs en één POST bewezen 21 dec. Extra runs incident; geen nieuwe dispatch. |
| Claude | Handmatige chatreview bewezen; anonieme git-diff werkt, GitHub-API/links kunnen falen. Lever exacte head/base en administratief bewijs, expliciet als doorgegeven bewijs; review via git of volledige relevante tekst/diff. Geen schrijfrechten alleen voor lezen. API betaalde review niet opnieuw getest. |
| GPT API | Niet opnieuw geverifieerd; geen betaalde API-call nodig voor handmatige GPT-regie. |

## Actieve taak: AE-STABILITY-001
- [Issue #6](https://github.com/roelofgootjesgit/AgentEnsemble/issues/6) — WIP 1.
- [PR #5](https://github.com/roelofgootjesgit/AgentEnsemble/pull/5) gemerged na onafhankelijke Claude-review op head bbbbed8882cbe9ba6c33d2fee0b2cf0610532790 en 16 lokale tests door GPT. [Reviewbewijs](https://github.com/roelofgootjesgit/AgentEnsemble/pull/5#issuecomment-7927450947). Betaalde API-review en publicatie standaard uit in repo; live n8n niet bij deze merge gewijzigd. [PR #3](https://github.com/roelofgootjesgit/AgentEnsemble/pull/3) oudere parserfix, niet blind opnieuw implementeren.
- PR #8 gemerged (18 lokale tests); [incidentonderzoek](https://github.com/roelofgootjesgit/AgentEnsemble/issues/6#issuecomment-7927707726): automatische Cursor PR-subscriptions gedocumenteerd, precieze oorzaak niet bewezen. n8n-historie leeg; Cursor-accountinstellingen nog door owner te controleren.
- Nieuwe offline runreconciliatie: initiale en finale GET-runlijst, originele run-ID verplicht bij status/review, onbekende of extra runs blokkeren handoff; paginering fail-closed. 24 lokale tests op Node 24.24.0, geen live import. Dit is detectie, nog geen preventie of duurzaam dispatchregister.
- Open: technische oorzaak extra runs, actuele kosten, vaste ondersteunde builder/reviewer runtime, duurzaam status-only en idempotency, pilotbewijs.

## Geparkeerde QuantMetrics
- QD-003 [issue #183](https://github.com/roelofgootjesgit/QuantMetrics-Suite/issues/183), base 220b4e1997143d96cc85b15553aff490db166727, [draft PR #186](https://github.com/roelofgootjesgit/QuantMetrics-Suite/pull/186), head 72a5bcafb45a559601a77479bf0325799946e45e.
- Eén geautoriseerde POST/run, twee extra finished runs; [N6 incident en exacte IDs](https://github.com/roelofgootjesgit/QuantMetrics-Suite/issues/183#issuecomment-7926571755). [Tijdcorrelatie](https://github.com/roelofgootjesgit/QuantMetrics-Suite/issues/183#issuecomment-7926632027) wijst mogelijk op PR-gerelateerde vervolgruns, onbewezen.
- Builder CPython 3.12.3, spec vereist 3.13; verplichte suites NOT RUN; root CI groen is geen modulebewijs. Geen review-/merge-goedkeuring, geen repair of retry.
- Hervatten pas na stabilisatiebesluit en afzonderlijke incidentresolutie; behoud QD-003 gates.

## Eerstvolgende actie
PR #9 is gemerged op 09a070b3b3b2bbf5e590f703f5c27764095cb264 (21 december 2026; GitHub PR-metadata geverifieerd). Volgende bouwstap: duurzaam dispatchregister/preflight en runtime contract volgens #6; Cursor-accountinstellingen en kostenbewijs nog uit te zoeken. Geen nieuwe dispatch of QD-003-merge.
