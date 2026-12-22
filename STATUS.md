# AgentEnsemble — STATUS / start hier

Bijgewerkt 2026-12-22 (CET). Dit bestand is het korte operationele overdrachtspunt, niet het volledige handboek. Projectregels in AGENTS.md blijven leidend. Werkplan en beslislog: [AE-STABILITY-001 #6](https://github.com/roelofgootjesgit/AgentEnsemble/issues/6). Algemene werkwijze: [docs/werkwijze.md](docs/werkwijze.md).

## Hervatten in een nieuw gesprek
1. Lees dit bestand en uitsluitend de gelinkte actieve taak/PR. Lees extra bestanden pas bij een concrete ontbrekende vraag.
2. Meld in maximaal vijf regels: status, laatste bewezen actie, blokkade, volgende actie, eventueel één open besluit. Verifieer actuele externe toestand vóór een mutatie of betaalde actie; herhaal geen oude review of ongewijzigd besluit.
3. Werk één taak af. Leg na elke toestandsovergang bewijs, exacte SHA/PR/run-ID, tijdstip, kostenstatus en volgende actie vast. Update STATUS; log details in het issue, niet in chatgeschiedenis. Geen automatische start vanuit dit bestand.

## Vaste toegang bij ieder nieuw gesprek
- GitHub: https://github.com/roelofgootjesgit/AgentEnsemble — lees STATUS.md op main en de actieve taak; controleer de nieuwste PR voordat je verder bouwt.
- n8n Cloud: https://gtsafbouw.app.n8n.cloud
- Bestaande AgentEnsemble-workflow: https://gtsafbouw.app.n8n.cloud/workflow/xrBwehekO01VBypr (ID `xrBwehekO01VBypr`).
- **MCP-first:** selecteer de bestaande accountplugin **AgentEnsemble Cloud** (ChatGPT Web, OAuth, v1.0.0). MCP-server: `https://gtsafbouw.app.n8n.cloud/mcp-server/http`. Geen lokale token, nieuwe workflow of nieuwe credentials. De losse AgentEnsemble Controller v0.1.1 is niet de bewezen cloudkoppeling. Hergebruik de bestaande n8n-credentials.
- Controleer eerst via de MCP-leesfuncties `search_workflows`, `get_workflow_details` (execution metadata) en `search_workflow_executions` de hoofdworkflow en actieve n8n-runs. Als MCP niet beschikbaar is, meld de ontbrekende toegang; herconfigureer niet blind. Geen geheimen ophalen of publiceren. Nieuwe OAuth-grant bevat uitsluitend workflow:read en execution:read; geen execute/test/update/publish of andere mutaties. Server-side blokkering niet actief getest.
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
| n8n AgentEnsemble | **Native cloud-MCP met beperkte OAuth-scopes hersteld op 22 dec.** [Herstelbewijs](https://github.com/roelofgootjesgit/AgentEnsemble/issues/6#issuecomment-7945824041): workflow:read en execution:read; directe reads geslaagd. [Testbewijs AE-CONNECT-001](https://github.com/roelofgootjesgit/AgentEnsemble/issues/6#issuecomment-7944450653): 77 tools, 3 AgentEnsemble-workflows, hoofdworkflow 39 nodes, not_published, active=false, 0 actieve/onbekende n8n-uitvoeringen. `canExecute=true`: account/metadata-veld; end-to-end weigering van writes niet actief getest. Geen uitvoering of betaalde API-call in de test. |
| Cursor API | GET /agents en /runs en één POST bewezen 21 dec. Extra runs incident; geen nieuwe dispatch. |
| Claude | Handmatige chatreview bewezen; anonieme git-diff werkt, GitHub-API/links kunnen falen. Lever exacte head/base en administratief bewijs, expliciet als doorgegeven bewijs; review via git of volledige relevante tekst/diff. Geen schrijfrechten alleen voor lezen. API betaalde review niet opnieuw getest. |
| GPT API | Niet opnieuw geverifieerd; geen betaalde API-call nodig voor handmatige GPT-regie. |

## Actieve taak: AE-STABILITY-001
- [Issue #6](https://github.com/roelofgootjesgit/AgentEnsemble/issues/6) — WIP 1.
- [PR #5](https://github.com/roelofgootjesgit/AgentEnsemble/pull/5) gemerged na onafhankelijke Claude-review op head bbbbed8882cbe9ba6c33d2fee0b2cf0610532790 en 16 lokale tests door GPT. [Reviewbewijs](https://github.com/roelofgootjesgit/AgentEnsemble/pull/5#issuecomment-7927450947). Betaalde API-review en publicatie standaard uit in repo; live n8n niet bij deze merge gewijzigd. [PR #3](https://github.com/roelofgootjesgit/AgentEnsemble/pull/3) oudere parserfix, niet blind opnieuw implementeren.
- PR #8 gemerged (18 lokale tests); [incidentonderzoek](https://github.com/roelofgootjesgit/AgentEnsemble/issues/6#issuecomment-7927707726): automatische Cursor PR-subscriptions gedocumenteerd, precieze oorzaak niet bewezen. n8n-historie bleek toen niet toegankelijk via de UI; via MCP is nu historische uitvoeringsmetadata beschikbaar. Cursor-accountinstellingen nog door owner te controleren.
- Nieuwe offline runreconciliatie: initiale en finale GET-runlijst, originele run-ID verplicht bij status/review, onbekende of extra runs blokkeren handoff; paginering fail-closed. 24 lokale tests op Node 24.24.0, geen live import. Dit is detectie, nog geen preventie of duurzaam dispatchregister.
- Open: productiehandhaving van OAuth en dispatchclaims, technische oorzaak extra runs, actuele kosten, vaste ondersteunde builder/reviewer runtime, duurzaam status-only en idempotency, pilotbewijs. Mobiele toegang nog niet getest.

## Geparkeerde QuantMetrics
- QD-003 [issue #183](https://github.com/roelofgootjesgit/QuantMetrics-Suite/issues/183), base 220b4e1997143d96cc85b15553aff490db166727, [draft PR #186](https://github.com/roelofgootjesgit/QuantMetrics-Suite/pull/186), head 72a5bcafb45a559601a77479bf0325799946e45e.
- Eén geautoriseerde POST/run, twee extra finished runs; [N6 incident en exacte IDs](https://github.com/roelofgootjesgit/QuantMetrics-Suite/issues/183#issuecomment-7926571755). [Tijdcorrelatie](https://github.com/roelofgootjesgit/QuantMetrics-Suite/issues/183#issuecomment-7926632027) wijst mogelijk op PR-gerelateerde vervolgruns, onbewezen.
- Builder CPython 3.12.3, spec vereist 3.13; verplichte suites NOT RUN; root CI groen is geen modulebewijs. Geen review-/merge-goedkeuring, geen repair of retry.
- Hervatten pas na stabilisatiebesluit en afzonderlijke incidentresolutie; behoud QD-003 gates.

## Eerstvolgende actie
PR #12 gemerged op 8993232664474ac93d2bac5b7c0a5622c1cbb7b9. Geïsoleerde CAS-proef: formele PASS, winner 125, loser 124, 120 ms meetvensteroverlap, 106 ms nodeoverlap. atomicityGuarantee=false; productionDispatchAuthorized=false. [Retrospective](https://github.com/roelofgootjesgit/AgentEnsemble/issues/6#issuecomment-7968933798), [classifierbewijs](https://github.com/roelofgootjesgit/AgentEnsemble/issues/6#issuecomment-7968992499). Actieve gate: productieadapter-designreview. Geen betaalde start, productieactivatie of QD-003-merge.

## Productieadapter — ontwerp ter review
- Hergebruik private singleton Data Table en bestaande planClaim/planReceipt/confirmMutation. Geen nieuwe infrastructuur. Houd fixture en productie strikt gescheiden; productieformaat fixtureproef vereist afzonderlijke toestemming. Empirische PASS is geen algemene garantie.
- Trusted preflight: immutable repository/issue-ID, exacte base/promptdigest, owner-autorisatie, volledige providerinventaris, incidentstatus, runtime en budgetbewijs maximaal vijf minuten oud. EUR150 per kalendermaand Amsterdam, on-demand uit; reservering inclusief bestaande verplichtingen. Ontbrekende bron of bewijs blokkeert. Geen provider-hardcap claimen.
- Lees exact één beschermde singleton; CAS op scope/id/revision/nonce/exact stateJson. Claim plus WIP en budgetreservering vóór POST. Exact updateresultaat én onafhankelijke readback verplicht. Geen start op basis van een eerder opgeslagen claim of een hervatte uitvoering. Ontwerp moet aantonen hoe n8n node retry/resume/manual partial execution wordt uitgesloten of fail-closed gehouden; zolang dat niet bewezen is blijft POST onbereikbaar.
- Eerste providerrespons valideren en duurzaam via receipt-CAS opslaan. Timeout/crash/401/404/409/422/ambiguïteit: claim blijft verbruikt, uitsluitend read-only reconciliatie. Geen automatische tweede POST, reset, TTL of reclaim. Volledige runlijst vóór/na handoff, extra/unknown run blokkeert.
- Settlement: huidige schema ondersteunt bewust één claim en geen release. Ontwerp schema-evolutie met permanent verbruikte immutable issue-keys, afzonderlijke actieve WIP en budgetreservering. Vrijgave alleen na geverifieerde terminale run, volledige inventaris, kostenreconciliatie en expliciet ownerbesluit; onzekere claims blijven bezet. Geen verlies van historische keys bij migratie; onbekende schema's blokkeren. Bepaal begrensde opslagcapaciteit en fail-closed grens vóór implementatie.
- Acceptatie: offline tests voor races, stale snapshots, verkeerde scope, ontbrekende/dubbele readback, crash vóór/na POST, replay/resume, extra runs, evidence/budgetdrift, settlement en migratie. Generator/tests/export samen. Onafhankelijke designreview vóór bouw; exact-head codereview en afzonderlijke pilottoestemming vóór live start.
- Werkafspraken: capability-check vooraf, één complete opdracht per uitvoerder, geen herhaling van capability-blocker, opgeslagen configuratie verifiëren, GitHub leidend. WIP=1; #13 en QuantMetrics blijven wachten.
