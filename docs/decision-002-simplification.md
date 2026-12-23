# AE-DECISION-002 — Simplification & Return to Research

Revisie 3 | 2026-12-23 | **DISCUSSION / PROPOSED — niet van kracht**.

Geen uitvoeringsmandaat, geen productieautorisatie, geen review-APPROVE, geen betaalde start. Zelfs merge van deze nota zou geen start, gatewijziging of nieuw owner-besluit impliceren. Alle bestaande besluiten blijven gelden totdat de specifieke wijziging expliciet gereviewd en door de owner vastgelegd is.

## 1. Doel, besluitbasis en verificatie

AgentEnsemble is ontwikkelgereedschap voor QuantMetrics. Het latere einddoel blijft Autonomy First: één opdracht vanuit GPT tot een mergeklare, geteste, onafhankelijk beoordeelde PR binnen een begrensd mandaat. De huidige keuze gaat alleen over de kleinste **ontwikkelcyclus** die de tijd tot onderzoek reduceert, niet over een nieuwe autonome dispatcharchitectuur.

GitHub-verificatie op 23 december:
- [PR #17 — AE-DISCUSSION-001](https://github.com/roelofgootjesgit/AgentEnsemble/pull/17), besproken head `c97367d089b85a55c8b88554c10fcd84f8bf5b1b`.
- [PR #18](https://github.com/roelofgootjesgit/AgentEnsemble/pull/18) is open/draft, uitsluitend `docs/decision-002-simplification.md`. Beide nieuwe REQUEST CHANGES reviews betreffen revisie 2, head `a29ee7b8da13f0a7cb1707acb247b9b1e0597bd8`, base `18aefb282d9144d31aa59385b2f39e28e7e614f5`. AgentEnsemble-main is nog identiek aan die base.
- Geldend: [AGENTS.md](../AGENTS.md), [STATUS.md](../STATUS.md), [Autonomy First](decision-autonomy-first.md), [dispatchregister](dispatchregister.md), [werkwijze](werkwijze.md), [AE-STABILITY-001 #6](https://github.com/roelofgootjesgit/AgentEnsemble/issues/6).
- QuantMetrics-main is geverifieerd op `220b4e1997143d96cc85b15553aff490db166727`; relevante [AGENTS.md](https://github.com/roelofgootjesgit/QuantMetrics-Suite/blob/220b4e1997143d96cc85b15553aff490db166727/AGENTS.md), [WORKPLAN](https://github.com/roelofgootjesgit/QuantMetrics-Suite/blob/220b4e1997143d96cc85b15553aff490db166727/docs/agent-loop/WORKPLAN.md), [SPEC](https://github.com/roelofgootjesgit/QuantMetrics-Suite/blob/220b4e1997143d96cc85b15553aff490db166727/docs/plans/AGENT_WORK_LOOP_AUTOMATION_SPEC_PLAN_DRAFT.md) en [PROP-roadmap](https://github.com/roelofgootjesgit/QuantMetrics-Suite/blob/220b4e1997143d96cc85b15553aff490db166727/docs/PROP_ROADMAP.md) gelezen.
- [QD-003 #183](https://github.com/roelofgootjesgit/QuantMetrics-Suite/issues/183) / [PR #186](https://github.com/roelofgootjesgit/QuantMetrics-Suite/pull/186) blijft open/draft, head `72a5bcafb45a559601a77479bf0325799946e45e`. Geen wijziging of hervatting.

Bewijsgrenzen: beide eerdere reviewers meldden 62/62 offline tests; Cursor meldt opnieuw 62/62 op revisie 2 en nul AE Actions-workflows. GitHub-codezoekactie naar workflow-runners in AE levert geen treffers; geen volledige workflow-inventaris onafhankelijk vastgesteld. Behandel AE-CI als niet beschikbaar/aangetoond, niet als groen. GPT heeft de suite in deze documentatieronde niet opnieuw uitgevoerd. CAS 124/125 is empirische fixture-PASS, geen formele atomiciteitsgarantie. Markers 126–130 bewijzen geen HTTP-dispatch. Guard 131 weigerde de geldige fixture; acht gevallen bleven BLOCKED. N6: één geautoriseerde start, twee extra runs, oorzaak onverklaard. V2-export bevat geen create-POST, oude live workflow is niet daardoor beveiligd. Live n8n, private providerinstellingen, 2FA, budgetruimte en actieve runs niet gemeten. Geen privégesprekken, claims, facturatie of secrets publiceren; beide reviews zijn aangeleverd buiten GitHub.

## 2. Synthese van de reviews

| Onderwerp | Cursor | Claude | Revisie 3 (GPT-voorstel) |
| --- | --- | --- | --- |
| Strikte n8n-route A | Stop nieuwe runtimeproeven | Stop | Bevries onderzoek, behoud code/bewijs |
| Later automatiseren | B (proportionele n8n) als default | Bestaande QuantMetrics Actions-intake hergebruiken i.p.v. nieuwe controller | Geen platformkeuze/activatie nu; evalueer bestaande routes bij gemeten noodzaak |
| Optie E | Offline handoff, 6–8 uur | Lokale echte docs-PR, 4,5–7,5 uur | Bij voorkeur lokale onderzoeks-PR indien alle gates aantoonbaar open; anders OFFLINE fallback |
| CI | AE heeft geen CI; niet bouwen in timebox | QuantMetrics heeft bestaande CI | Verifieer echte checks; ontbrekende CI nooit PASS |
| N6 | Ook handmatige cloudstart BLOCKED | Lokale editor overwegen, incident afbakenen | Alle cloudstarts BLOCKED; lokale route uitsluitend met expliciet besluit en preflight |
| Research/WIP | Alleen prep tijdens AE-bouw | PROP-01 als eerste lokale taak | Eén uitvoerende taak; PROP-01 is kandidaat, niet vrijgegeven |
| 2FA | Stand verifiëren | Verplicht | Voorgestelde verplichte preconditie voor lokale route en latere pilot |
| Review/merge | Exact head, owner, geen gateverlaging | Zelfde | Beide reviews opnieuw op revisie 3; geen mergeautorisatie |

Historische vergelijking A–D (reviews #17): strikte A onbewezen/onbegrensd; B 16–32 uur (Claude) versus 36–64 uur tot pilot plus 32–56 uur autonomie (Cursor); C 20–40 versus 64–120 uur; D nieuwe private Actions-controller 10–20 uur (Claude) versus niet eenvoudiger (Cursor). Dit zijn verschillende scopes en ruwe schattingen. De ontdekking hieronder maakt een nieuwe D-controller voorlopig overbodig. De operationele risico's, onder andere permanente claimkeys, WIP-blokkade, dubbele starts, providerfollow-ups en budgetafdwinging, blijven bestaan.

## 3. Nieuwe geverifieerde vondst: QuantMetrics heeft al intake en CI

Op QuantMetrics-main `220b4e1997143d96cc85b15553aff490db166727` staat [Owner-only Cursor intake](https://github.com/roelofgootjesgit/QuantMetrics-Suite/blob/220b4e1997143d96cc85b15553aff490db166727/.github/workflows/agent-cursor-intake.yml), blob `99331aa7d90af28bfde7268b945e97765b7bbd92`. De gehele YAML is gelezen. [Decision Log](https://github.com/roelofgootjesgit/QuantMetrics-Suite/blob/220b4e1997143d96cc85b15553aff490db166727/docs/agent-loop/DECISION_LOG.md) legt bootstrap PR #150 en stoproute PR #153 vast.

**Wat de code daadwerkelijk doet:** startjob alleen bij issue-label-event, expliciete enable-variabele, owner als actor én triggering actor, ready-label, geen PR/stoplabel. Vertrouwde main-manifesten, exacte task/base-SHA/linked issue en allowlist; per-issue concurrency, bot-authored duurzame issue-lock vóór create, deterministische agent-ID en geen automatische herstart bij ambigue respons. Er is een afzonderlijke owner-only stopjob, ook als intake uit staat; start controleert stoplabel vóór/na create en legt ontvangst vast. De stopcode verifieert bekende run-identiteit en maakt bij ambiguïteit alleen begrensde lookups; geen garantie op annulering.

**Wat dit niet bewijst:** geen actuele enable-status, credentialstatus of providerlimiet; comment-locks zijn wijzigbaar; per-issue concurrency is geen accountbrede WIP-garantie, geen formele atomiciteit of exactly-once; private budgetpreflight en afzonderlijk owner-startbesluit worden niet technisch afgedwongen. De route verhindert providerfollow-ups niet. Bestaande Gate 2 exit-voorwaarden (actor, idempotency/scope, per-task budget/stop, response- en cancelgedrag, raceproeven) zijn niet vervallen. Het Decision Log bevat expliciet open voorwaarden.

**Er is historische pilotuitvoering, maar geen bewezen volledige acceptatie.** Issue [#171](https://github.com/roelofgootjesgit/QuantMetrics-Suite/issues/171) bevat een afzonderlijke [owner one-start decision](https://github.com/roelofgootjesgit/QuantMetrics-Suite/issues/171#issuecomment-7876073554) en [bot-lock ACCEPTED](https://github.com/roelofgootjesgit/QuantMetrics-Suite/issues/171#issuecomment-7876085538) voor PHASE-A-006. Resulterende [PR #175](https://github.com/roelofgootjesgit/QuantMetrics-Suite/pull/175) is open, niet gemerged; actuele head `9e58699105c55e07d72d300c4c854e1949ea380f` verschilt van `b386d0fc3a8bf1230df1dd4999168711e39cabb0` in de PR-body en eerdere [triage](https://github.com/roelofgootjesgit/QuantMetrics-Suite/pull/175#issuecomment-7882450615). Die triage meldde onopgeloste bevindingen, ontbrekende onafhankelijke API/usage-verificatie en nul reparatierondes. #167 staat eveneens nog open. #171 draagt nog een ready-label; dat is geen nieuwe autorisatie. Geen pilot herstarten en geen labels aanraken. Gate 1 heeft geregistreerde dry-run-evidence maar ook expliciete review/SHA-afwijkingen (#142/#146); de vereiste acceptatie voor PROP-01 is niet zelfstandig aangetoond. Gate 2 en N6 blijven BLOCKED voor nieuwe starts. Verifieer privé de actuele intake-status en runinventaris vóór een toekomstige activiteit; nu geen configuratie wijzigen.

**CI bestaat in QuantMetrics:** [CI workflow](https://github.com/roelofgootjesgit/QuantMetrics-Suite/blob/220b4e1997143d96cc85b15553aff490db166727/.github/workflows/ci.yml) heeft `test-and-demo` op push/PR (Python 3.11, root-tests, #104 negatieve/mutatiesuites, demo en quantanalytics/quantlog/quantbuild/quantresearch-suites; géén QD-003 3.13-suite). [agent-path-policy](https://github.com/roelofgootjesgit/QuantMetrics-Suite/blob/220b4e1997143d96cc85b15553aff490db166727/.github/workflows/agent-path-policy.yml) gebruikt vertrouwde PR-base en changed-path-metadata; hard-deny voor alle PRs, agent-signalen verscherpen met manifest-allowlist. Lokale AI-ondersteuning mag deze policy niet omzeilen door markers weg te laten of een andere branchnaam te kiezen. Een ontbrekend base-tree manifest blokkeert indien vereist. WORKPLAN beschrijft protect-main met vereiste checks, menselijke review en beperkte PR-only adminroute; AGENTS.md bevat een oudere tegenstrijdige melding over branch protection. Actuele ruleset en permissions zijn niet live geverifieerd: vóór een toekomstige PR/merge expliciet controleren en bij conflict stoppen. Geen bypass of workflowwijziging in deze sprint.

Conclusie: hergebruik de bestaande intake pas na afzonderlijke gereviewde promotie/acceptatie van alle relevante gates, incidentresolutie, preflight en startautorisatie. Geen tweede controller of credentiallocatie bouwen.

## 4. Optie E — Minimum Viable Development Cycle

Geen vervanging van het autonomiedoel, geen dispatch-MVP. Twee alternatieve proof tiers, **niet parallel uitvoeren**:

### E1 — OFFLINE fallback (nu de enige kandidaat zonder nieuwe uitvoeringsvrijgave)

Eén credentialvrije handoff en reviewpakket op grond van bestaande tests, geen cloud-agent, geen netwerk-POST, geen n8n-run/import, geen QuantMetrics-code of data. Ook dit pakket wordt pas uitgevoerd na het toepasselijke owner-akkoord; deze PR is alleen het besluitvoorstel. Geen echte bouw-PR of CI-PASS claimen.

### E2 — LOCAL RESEARCH DOCS PR (voorkeur, voorwaardelijk)

Na gereviewd expliciet owner-besluit om Autonomy First gefaseerd te wijzigen én afzonderlijk aantoonbaar voldoen aan relevante QuantMetrics-gates: één echte lokale, owner-aangestuurde editor/docs-taak in QuantMetrics. Geen cloud-agent, background/remote agent, agent:ready, n8n-start of Cursor-create/follow-up API. Lokale Cursor-editor is niet per se offline, gratis of vrij van provider-inference. Controleer modus, automatische follow-ups/PR-subscriptions/autofix, account/preflight en inbegrepen gebruik; bij onbekend gedrag/kosten of vereiste betaalde API: STOP. Geen agentstart of betaalde API binnen dit voorstel. Gebruik zo nodig handmatig lokaal editen; technische/financiële toestemming moet per werkvorm expliciet zijn.

Voor E2 moet vóór ieder werk de owner het bereik van N6 en toestemming voor precies deze lokale, niet-dispatchende route vastleggen; een open N6 mag nooit worden omzeild. N6 blokkeert **alle nieuwe cloudstarts, ook een handmatige owner-click in Cursor UI, via Actions, n8n of API**. Als huidige incidentregels lokale AI/editor-activiteit mede blokkeren of onduidelijk zijn, blijft E2 BLOCKED tot een afzonderlijk gereviewd owner-besluit dat de bestaande veiligheidsregels niet stilzwijgend verlaagt. Geen cloudpilot totdat N6 verklaard en afgesloten is.

Voorwaardelijke werkvolgorde: GPT scope/spec → verplichte onafhankelijke design-review (high-impact) → owner autoriseert lokale werkvorm en exacte taak/base → lokale doc op taskbranch → één draft PR met correcte taakmetadata/allowlist → bestaande relevante CI/tests → handmatige onafhankelijke Claude-review op exacte SHA, resultaat buiten head → max. twee handmatig geautoriseerde correcties (strenger manifest wint) → owner-besluit, geen merge in timebox. Bij onduidelijke policy, head/base-drift, ontbrekende review/CI, scopeafwijking of kosten/incident: STOP. Geen PR-comment, mention of event dat ongewenste agentruns kan activeren; vóór eventuele verplichte publicatie de follow-up-risico's verifiëren of blokkeren.

Gebruik een schone, gecontroleerde werkmap, uitsluitend benodigde rechten, geen brokercredentials of live-execution gate keys in agentomgeving/checkout, geen live/paper-orders, broker-smoke, deployment, betaald dataverkeer of challenge. Controleer 2FA als **voorgestelde verplichte preconditie** voor E2 en latere pilots; onbekend = BLOCKED. Geen accountinstellingen aanpassen door deze nota.

## 5. PROP-01 is bestaand werk, geen nieuwe taak aanmaken

[Issue #109 — PROP-01: official FTMO rules and existing simulator audit](https://github.com/roelofgootjesgit/QuantMetrics-Suite/issues/109) is open en beschrijft officiële productregels, herbeoordeling van SUSPENDED en audit van account policy/state machine. Roadmap, [PR #140](https://github.com/roelofgootjesgit/QuantMetrics-Suite/pull/140) en SPEC §7/§10 noemen PROP-01 gevolgd door PROP-02 vóór strategie-preregistratie. Geen afzonderlijke PROP-01-implementatie-PR geïdentificeerd in GitHub-zoekresultaten; de intake-manifestnaam `docs/agent-loop/tasks/PROP-01-RULEBOOK-AUDIT.md` is op de gepinde main niet gevonden (404). Dit is dus een bestaande kandidaat, geen nieuwe issue, geen intake-ready taak, geen bewijs dat er nergens voorbereidend werk is.

**Cruciale projectgate:** SPEC §7 Phase E, §10 en WORKPLAN Gate 5 eisen geaccepteerde Phase A dry-run vóór PROP-01-RULEBOOK-AUDIT. Gate 1 registreert bewijs en afwijkingen maar huidige acceptatie is niet aangetoond. Eerst vereiste acceptatie/historische afwijkingen, actieve WIP en prep-afhankelijkheden verifiëren. Indien de bestaande regels niet toelaten rechtstreeks lokaal met #109 te starten: E2 blijft BLOCKED, gebruik E1. Een eventuele andere route vereist een afzonderlijk, expliciet gereviewd owner-besluit in QuantMetrics; geen impliciete afwijking via AE-PR #18. Zelfs een manuele docs-PR is hier high-impact wegens propfirm-regelsemantiek en vereist onafhankelijke design-review vóór uitvoering plus eindreview.

**Beoogde eerste lokale taak, alleen na clearing:** PROP-01-RULEBOOK-AUDIT uitsplitsen tot één docs-only PR: gedateerde officiële productregelmatrix (SPEC stelt FTMO Challenge 2-Step als scope; product/phase/accounttype/currency/platform expliciet bevestigen), audit van de bestaande SUSPENDED-frequentienota en account policy/state machine/simulatoren, deterministische simulatorspecificatie met DST, dagreset, equity/balance, drawdown en fail/pass-grensgevallen als toekomstige tests. Record provider/product/accounttype, officiële source URL, controle-/effectieve datum, timezone, regelversie en bewijsstatus. Onbekend/ambigu blijft UNVERIFIED/BLOCKED. Geen actuele FTMO-regelwaarden in deze nota, geen implementatie, backtest, resultaten, empirische run of live-trade; testspecificatie is geen uitgevoerde simulatortest. Behoud bestaande SUSPENDED/legacy-oordelen totdat bewijs herbeoordeling rechtvaardigt. Benodigde bronnen/paden uit PROP-roadmap zijn `quantresearch/docs/FTMO_FREQUENCY_PLAN_2026.md`, `quantbridge/src/quantbridge/accounts/account_policy.py`, `account_state_machine.py` en bestaande FTMO-simulators in `quantbuild/scripts/`; lees de actuele bestanden pas in de toegestane #109-taak, niet blind herbouwen. Allowed docs-paden en base-tree manifest afzonderlijk vooraf vastleggen.

## 6. Maximaal acht actieve ontwikkeluren totaal

Geen verplicht bestedingsdoel, geen optelsom van twee routes, geen betaalde calls. Timebox omvat ontwerp, inspectie, schrijven, testen en actieve review/correctie-uren; wacht-/24h-observatietijd apart meten. Kies E2 alleen als alle voorwaarden in de eerste gatecontrole bewezen zijn; anders E1. Reeds bestede uren tellen mee bij een eventuele wissel; geen reset, geen nieuwe taak zonder vrij WIP en toestemming.

| Tijd | E2: lokale docs-PR (indien toegestaan) | E1: offline fallback (indien toegestaan) |
| --- | --- | --- |
| 1u | Gatecheck: #109, Phase A-acceptatie, N6/lokale scope, 2FA, runtime, budget, CI/path-policy, exacte base en manifest | Scope, proof tier OFFLINE, gates en WIP; maak compacte STATUS/issue-handoff als toekomstig voorstel |
| 4u | Officiële bronmatrix, audit bestaande simulator, docs-SPEC/PLAN; geen simulatorcode | Hergebruik `templates/task.md` (1u: immutable repo/issue-ID, base, allowed files, runtime, tests, proof tier), handoffchecklist in `docs/werkwijze.md` óf `docs/mvp-offline-cycle.md` (2u), bestaande negatieve checks (1u) |
| 2u | Relevante checks/CI, onafhankelijke exact-head review en max. twee correcties binnen resterende tijd | Node 20+; `node --test tests/*.test.js`; bestaand bewijs voor blocked start, extra-run/claim; reviewpakket op exacte SHA |
| 1u | Evaluatie en gate voor eventuele volgende sprint | Evaluatie, ontbrekende CI, N6, eigenaarbesluit en stop |
| **8u max** | Eén concrete docs-PR, alleen bij bewezen gates | Eén offline handoffpakket, geen echte PR/CI-PASS vereist |

E1-paden zijn voorgestelde toekomstige scope; nu geen STATUS/template/testwijziging. Hergebruik geverifieerde bestanden in AE: `scripts/dispatch-register.js` (`claimKey`, `taskHash`, `claimOffline`); `scripts/dispatch-ledger-state.js` (`agentIdFor`, `planClaim`), `scripts/cas-probe.js`, `scripts/build-cursor-workflow.js` (Reconcile initieel/eind), `n8n/agentensemble-review.json` en reviewparser. Tests: `tests/cursor-workflow.test.js`, `tests/dispatch-register.test.js`, `tests/dispatch-ledger-state.test.js` plus bestaande suite. Geen mock-engine, geen nieuwe CAS- of guard-runtimeproef, geen generator/exportwijziging, geen CI-bouw. Alleen een aantoonbaar bestaand testgat kan als aparte owner-goedgekeurde offline testtaak worden voorgesteld; niet in stilte uitbreiden. Geen technische idempotentie, N6-verklaring, nieuwe CI of productie-CAS beloven binnen tijd.

### OFFLINE DoD (E1)

1. Exacte lokale head/base, Node 20+ en echte suite-uitvoer (minimaal bestaande 62 tests); als niet gerund, NOT RUN en DoD niet gehaald.
2. V2-export zonder Cursor-create-POST, start BLOCKED, extra-runfixture INCIDENT; dubbele claim bestaande offline test of expliciet geen startpad; correctieteller >2 procedureel STOP, geen claim van technische afdwinging.
3. Taaktemplate/handoff met immutable ids, runtime, scope, tests, proof tier, reviewpakket met exacte SHA, verdict of REVIEW_NOT_RUN en reden. Geen review-PASS zonder werkelijk bewijs.
4. Geen netwerk-POST, cloud-agent, n8n-run, QuantMetrics-diff, nieuwe workflow of kosten. AE-CI ontbreekt/niet bewezen, dus geen merge-ready of CI-PASS claim.
5. Uren, ownerhandelingen, ontbrekende CI/N6 en eerstvolgende beslissing geregistreerd. Geen DoD binnen 8 uur → BLOCKED, stop.

### LOCAL RESEARCH DOCS PR DoD (E2, niet dispatchpilot)

1. Eén draft PR, exact toegestaan docs-diff, gepinde base/head, geldige taakmetadata/path-policy zonder bypass; officiële gedateerde bronmatrix, bestaande audit, simulator-SPEC en unresolved items.
2. Relevante tests (werkelijke commando's, resultaten of gemotiveerd NOT RUN waar niet vereist) en bestaande `test-and-demo` + `agent-path-policy` groen op toepasselijke actuele SHA, onafhankelijke Claude exact-head APPROVE na maximaal twee toegestane correcties; owner-merge blijft apart.
3. Privé volledige provider-runinventaris en usage vóór/na relevante activiteit en controle na 24h: geen onbekende run, geen onverwachte kosten; aantoonbaar geen cloud-agentstart. Observatie is apart, geen startautorisatie; onbekende inventaris = BLOCKED. Geen claim van merge-ready bij ontbrekende checks/review of open incident dat deze route verhindert.
4. Geen QuantData-implementatie, simulatorcode, research-run, brokerverbinding, paid challenge, nieuwe infra/CI of merge. Bij overschrijding of niet bewezen gates: STOP/BLOCKED; alleen toegestane offline fallback binnen resterende uren.

**CREDENTIAL-FREE RUNTIME en AUTHORIZED CLOUD PILOT zijn aparte toekomstige proof tiers**, niet onderdeel van acht uur. Eventuele runtimeproef behoeft aparte toestemming; voor echte cloudpilot moet N6 afgesloten zijn plus alle dispatch/actor/claim/budget/runtime-reviewvoorwaarden, exact één afzonderlijk geautoriseerde start, daadwerkelijke run-ID's en kosten, volledige reconciliatie bij afloop en na 24 uur. Geen mock als productiebewijs.

## 7. Gates, incidentafsluiting en latere automatisering

- **N6/extra-runstop:** nieuwe cloudstart verboden over alle routes; ook geen handmatige UI-start. Incidentafsluiting vereist volledige account- en relevante agent/runinventaris met exacte IDs, tijdstippen, terminale status en verklaring van niet-geautoriseerde runs (niet enkel tijdcorrelatie), verifieerbare providerinstellingen/stopgedrag, gereconcilieerde kosten en expliciet ownerbesluit op bewijs. Onzeker/actief/unknown/extra of onvolledige paginering → STOP, geen start/retry/reset. Stop/cancel uitsluitend apart geautoriseerd op geverifieerde identiteit; succes verifiëren. Geen N6-oplossing claimen. Lokale activiteit alleen §4 E2, geen incidentomweg.
- **Budget:** bestaand EUR 150/maand planningsdoel (Europe/Amsterdam), providerstatus/actuele resterende allowance, reserveringen, on-demand uit, geen automatische API-refill; onduidelijke kosten = STOP. Werkelijke billing privé. Geen hardcap, geen exactly-once belofte. Geen betaalde start of betaalde review zonder huidige afzonderlijke toestemming en preflight. Geen auto-retry.
- **WIP=1 accountbreed** voor uitvoerend werk. Eén actieve taak, geen gelijktijdige AE-bouw/QuantMetrics-PR. Researchprep kan enkel leeswerk/allowlist/preregistratievoorbereiding zijn na expliciete wijziging van de pauze; zodra code, data of een PR wordt bewerkt is dat de enige uitvoerende taak en AE-bouw pauzeert.
- **Bestaande blokkerende gates:** O1/O2/O3, B1/replay, drie N1-gates, N4-provenance, productie-CAS, providercontract, evidenceherkomst, settlement, budget, incident, runtime en afzonderlijke pilotautorisatie blijven ongewijzigd. Bestaande offline code/tests/ledger/CAS-bewijs behouden; N1/identiteit en reconciliatie blijven relevant. Geen stop van bewijsbehoud, wel voorstel om verdere strikte A-runtimeonderzoekslijn te stoppen. Oude live POST-workflow niet starten; archiveren of verwijderen alleen apart toegestaan. Read-only MCP behouden, geen OAuth-verbreding.
- **Kwaliteit:** high-impact design-review waar vereist, exacte head/base, relevante runtime, volledige checks, onafhankelijke eindreview, max. twee correcties (strenger taakcontract wint), owner-merge. Geen importance-score als bypass. Geen third repair, geen automatische review of merge. 2FA-verificatie vooraf voor E2/pilot als voorgestelde aanvullende eis; onbekend blijft blokkerend.
- **Later:** geen nieuwe Actions-controller of Worker. B (bestaande n8n) is eerste hergebruikkandidaat voor algemene orkestratie; bestaande QuantMetrics Actions-intake is aanvullende kandidaat voor die repo, niet vrijgegeven. Vergelijk alleen de concrete bottleneck na minstens twee gemeten cycli, of eerder bij aantoonbare veiligheidsnoodzaak/credentialisolatie-eis. Nieuwe D/C alleen bij bewezen noodzaak, afzonderlijke design-review, permission/credential- en kostenanalyse. Geen nieuw startpad. Autonoom mandaat (24h, max. 4h taak, 1 create + 2 follow-ups, 3 reviews, WIP=1) blijft toekomstoptie; eerst gereviewde technische afdwinging én owner-akkoord.

## 8. Return to Research en owner-besluiten

Huidige [Autonomy First](decision-autonomy-first.md) en STATUS pauzeren QuantMetrics tot AE-acceptatie. Voorstel is niet een algemene hervatting maar een expliciet begrensde, lokale docs-route naast read-only voorbereiding, WIP=1. QD-003/#186 blijft onaangeroerd; N6 en CPython 3.13/lock/§6.7 onafhankelijke reproductie blijven onverminderd vereist. 3.12.3-smokechecks en groene root-CI zijn geen modulebewijs. Geen QD-003 repair/retry/merge, Dukascopy-inname, nieuwe QuantData-module of QD-005-omweg. Geen proef met echte data. Roadmap: PROP-01/02 → QuantData afhankelijkheden → reproduceerbare research → preregistreerde niet-ML XAUUSD Liquidity Response baseline → ML tegen baseline → out-of-sample, kosten/drawdown/regimes. Geen bewezen edge of FTMO-slaaggarantie.

**Expliciete, afzonderlijke owner-besluiten (open):**
1. Gefaseerde ontwikkelcyclus in plaats van autonomie als directe voorwaarde; exact welke bestaande pauze/strategie wordt gewijzigd en wat onveranderd blijft. Geen herroeping bij docmerge alleen.
2. Stop verdere A-runtimeproeven; behoud alle code/gates. Kies E1 of E2 pas na toepasselijke vrijgave. Bevestig totaalplafond acht uur en één actieve taak.
3. E2: expliciete beoordeling lokale werkvorm versus N6, Phase A-acceptatie / Gate 5 en overige QM-planvoorwaarden, 2FA, actuele budget/run/triggerstatus, schone omgeving, exact task/base/allowlist en high-impact design-review. Bij onvoldoende bewijs: E1, geen cloudstart. Geen bestaande gate wijzigen in deze PR; eventuele afzonderlijke afwijking alleen via normaal gereviewd governanceproces.
4. Incidentafsluiting, toekomstige B/D/C, budget-/providerlimieten, review-API, credentialisolatie, automatische correcties en productiepilot uitsluitend afzonderlijk. Geen procedurele dubbele-startbescherming als technisch equivalent.

Na gereviewd expliciet owner-akkoord: STATUS.md, Autonomy First en issue #6 afzonderlijk reconciliëren, met exacte gate-impact. Geen wijziging aan QuantMetrics of bovenstaande bestanden in PR #18.

## 9. Reviewverzoek revisie 3 en falsificatie

Beide aangeleverde REQUEST CHANGES op revisie 2 zijn verwerkt als voorstel. Cursor: toets OFFLINE DoD, hergebruik, N6 en WIP=1. Claude: toets feitelijke bestaande intake, Phase A/Gate 5, de lokale docs-route en 2FA/preflight. Claude was mede-opsteller van de eerste versie van #18; diens eerdere oordeel is geen onafhankelijke goedkeuring van deze head. Beiden herbeoordelen onafhankelijk, exact actuele PR-head/base en volledige diff; verdict APPROVE / REQUEST CHANGES / BLOCK met bewijs, resterende risico's en concreet kleinste vervolgstap. Geen code, betaalde API, agentstart, activatie, merge of automatische publicatie. Gebruik handmatige reviewroute zonder triggerende mentions.

Falsificatie/STOP: een echte PR eisen terwijl gates dicht zijn; bestaande tests of startblokkade falen; onverklaarde run/kosten; ontbrekende CI of review; 2FA/veilig lokaal werken niet vastgesteld; PROP-01-gate niet aantoonbaar vrij; researchprep wordt tweede uitvoerende taak; mock als dispatchbewijs; nieuwe stack zonder aantoonbare noodzaak; 8 uur overschreden. Rapporteer BLOCKED en kleinste beslispunt, geen scope-uitbreiding.

| Partij | Stand |
| --- | --- |
| GPT | Revisie 3 als discussievoorstel, geen onafhankelijk APPROVE |
| Cursor | REQUEST CHANGES op revisie 2; nieuwe exact-head review open |
| Claude | REQUEST CHANGES op revisie 2; nieuwe exact-head review open |
| Owner | Besluiten en eventuele merge open |

Uitsluitend dit document wijzigen. Geen implementatie, gatevrijgave, merge, paid calls, agentstarts, productieactivatie of veranderingen aan externe workflows/settings.
