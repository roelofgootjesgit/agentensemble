# AgentEnsemble — STATUS / start hier

23 december 2026 (CET). Documentatievoorstel voor de nieuwe owner-richting; **geen uitvoeringsvrijgave**.

## Huidige werkwijze

Owner-richting 2026-12-27: [lean workflow v2](docs/werkwijze.md) — review naar risico, maximaal twee reparaties, geen generieke Claude-loop. Dit is geen vrijgave van gepauzeerde projecten, incidenten, cloudstarts of automatisering. Historische status hieronder blijft als bewijs.

## Waar staan we?

- Doel: GPT → GitHub → Cursor → tests/CI → risicogestuurde review (Claude indien vereist) → owner-merge.
- Richting: GitHub-first; n8n niet langer verplichte schakel. Geen nieuwe infrastructuur voordat de kleinste bestaande route is onderzocht.
- [AE-STABILITY-001 #6](https://github.com/roelofgootjesgit/AgentEnsemble/issues/6) blijft de geregistreerde taak, WIP=1. Voorgesteld: stop verdere strikte n8n-runtimeproeven; behoud bewijs. Geen impliciete status- of gatewijziging van issue #6.
- [PR #18, revisie 4](https://github.com/roelofgootjesgit/AgentEnsemble/pull/18) kreeg aangeleverd APPROVE van Claude en Cursor op `a13bb587e1fca229c67cc0965bb5af265b038714`; alleen discussienota, niet uitvoering. Bij deze inventarisatie nog open/draft. E1/E2 niet gestart. De nieuwe richting kiest GitHub-first als doel, niet een permanente handmatige cyclus. De toepasselijke voorwaarden uit de review blijven behouden; PR #18 blijft intact.
- [V1-routekaart](docs/decision-autonomy-first.md) is de voorgestelde centrale architectuurcontext.

## Hervatten

1. Lees STATUS en de actieve taak, controleer actuele GitHub-head/base; lees alleen gerichte extra context.
2. Meld status, laatste bewijs, blokkade en eerstvolgende actie in maximaal vijf regels.
3. Bewaar beslissingen en bewijs in GitHub (issue, SHA, CI/run-ID, tijdstip, kostenstatus); geen geheimen en geen volledige chatgeschiedenis.
4. WIP=1 geldt voor werkelijk actieve werkzaamheden en nog niet gereconcilieerde runs. Open geparkeerde PR's zijn niet automatisch actief of bewijs dat WIP vrij is.

## Actuele bewijsgrenzen

| Onderdeel | Stand |
| --- | --- |
| GPT-regie, GitHub en handmatige Cursor/Claude-handoff | afzonderlijke onderdelen eerder bewezen |
| QuantMetrics owner-only intake | aanwezig op laatst gepinde main `220b4e1997143d96cc85b15553aff490db166727`, blob `99331aa7d90af28bfde7268b945e97765b7bbd92`; niet vrijgegeven |
| Automatische reviewoverdracht / GPT-terugkoppeling / reparaties | niet end-to-end bewezen |
| n8n | historisch MCP read-only hersteld; geen verplichte toegang meer, geen live meting in deze ronde |
| Offline AE-testbewijs | 62/62 volgens reviews op PR #18; geen CI-PASS of productiebewijs |
| Extra-runincident N6 | open; alle nieuwe cloudstarts BLOCKED |

## Harde grenzen

- O1–O3, B1/replay, N1-identiteit (alle drie), N4-provenance, providercontract, productie-CAS/claimsemantiek, settlement, budget, incident, runtime, evidenceherkomst en afzonderlijke pilotautorisatie blijven ongewijzigd. Geen herclassificatie van een gate omdat de architectuur eenvoudiger wordt.
- N6: geen nieuwe cloudstart op welke route ook, inclusief owner-UI; geen auto-retry of follow-up. Onbekende run/gebruik = STOP. Lokale AI alleen na afzonderlijk besluit over incidentbereik, budget en doelprojectgates.
- Budgetdoel EUR 150/maand, on-demand uit volgens laatste bevestiging; actuele private ruimte vóór betaalde actie controleren. Geen hardcap-claim. Exact-head verificatie volgens risiconiveau, max. twee correcties, owner-merge; specifieke gates blijven.
- n8n-2FA was volgens [owner-melding](https://github.com/roelofgootjesgit/AgentEnsemble/issues/6#issuecomment-7984066676) uit; actuele stand onbekend. Owner verifieert/herstelt apart. Oude live POST-workflow niet starten. Read-only MCP behouden; geen OAuth-verbreding.
- QuantMetrics blijft gepauzeerd tot toepasselijk gereviewd owner-besluit. QD-003 [#183](https://github.com/roelofgootjesgit/QuantMetrics-Suite/issues/183) / [#186](https://github.com/roelofgootjesgit/QuantMetrics-Suite/pull/186) geparkeerd: N6, CPython 3.13, correcte lock en onafhankelijke suite-reproductie vereist. 3.12.3/root-CI geen modulebewijs. Geen QD-003 repair, retry of merge.
- Eventuele PROP-01-route vereist Phase A-acceptatie inclusief afwijkingen #142/#146, Gate 5, overige toepasselijke gates, #104-safeguards, manifest op daadwerkelijke base, design-review, budget/2FA en vrij WIP; geen actuele vrijgave.

## Eerstvolgende actie

**Read-only gap-analyse van de vier koppelingen** volgens de V1-routekaart; voorstel voor kleinste uitvoerbare pakket met bewijs, uren, gates en owner-beslispunten. Geen nieuwe build, cloudstart, productiewijziging of betaalde API-call. Reconciliatie van issue #6 en verdere gatebesluiten uitsluitend afzonderlijk na review/owner-akkoord.

Historische context, links en runbewijs: [STATUS op de vorige main](https://github.com/roelofgootjesgit/AgentEnsemble/blob/18aefb282d9144d31aa59385b2f39e28e7e614f5/STATUS.md), [issue #6](https://github.com/roelofgootjesgit/AgentEnsemble/issues/6) en [dispatchregister](docs/dispatchregister.md). Gebruik die gericht voor incidenten/audit, niet als standaard sessiecontext.
