# AE-DECISION-002 — Simplification & Return to Research

Datum: 2026-12-23 | Status: **DISCUSSION / PROPOSED — niet van kracht**.
Owner: besluit open. Deze nota is geen uitvoeringsmandaat, review-APPROVE, productieautorisatie of toestemming voor een betaalde start.

## 1. Doel en besluitbasis

AgentEnsemble is gereedschap voor QuantMetrics, niet het primaire product. Het einddoel blijft één opdracht vanuit GPT tot een mergeklare, geteste, onafhankelijk beoordeelde PR, binnen een financieel en operationeel mandaat. We willen de tijd tot daadwerkelijk onderzoeksbewijs verkorten, niet de controle op betaalde acties of de kwaliteit van research laten vervallen.

Gecontroleerd op GitHub (23 december):
- [PR #17 — AE-DISCUSSION-001](https://github.com/roelofgootjesgit/AgentEnsemble/pull/17): open, draft, uitsluitend `docs/AE-DISCUSSION-001.md`; head `c97367d089b85a55c8b88554c10fcd84f8bf5b1b`, base `18aefb282d9144d31aa59385b2f39e28e7e614f5`. Main is identiek aan die base.
- [AGENTS.md](../AGENTS.md), [STATUS.md](../STATUS.md), [Autonomy First](decision-autonomy-first.md), [dispatchregister](dispatchregister.md), [werkwijze](werkwijze.md) en [AE-STABILITY-001 #6](https://github.com/roelofgootjesgit/AgentEnsemble/issues/6) zijn de geldende bronnen. De repo is publiek; geen private claims, kostenoverzichten, prompts of credentials publiceren.
- Deze nota bouwt voort op de bestaande draft PR #18; geen parallel besluitdocument. De twee aangeleverde technische reviews zijn afzonderlijk door GPT gelezen en beide verwijzen naar de exacte PR #17-head. Ze staan niet als GitHub-review op #17; hieronder staat een zakelijke synthese, niet de privégesprekken.
- [QuantMetrics QD-003 #183](https://github.com/roelofgootjesgit/QuantMetrics-Suite/issues/183) en [PR #186](https://github.com/roelofgootjesgit/QuantMetrics-Suite/pull/186) zijn nog open; #186 is draft, head `72a5bcafb45a559601a77479bf0325799946e45e`, base `220b4e1997143d96cc85b15553aff490db166727`. QuantMetrics AGENTS.md is eveneens gelezen.

### Huidig bewijs en grenzen

Beide reviewers rapporteren onafhankelijk 62/62 geslaagde offline tests. Claude reproduceerde daarnaast de permanente WIP-blokkade na een extra run en de limiet van 64 historische claims. GPT heeft die tests in deze documentatieronde niet opnieuw uitgevoerd. CAS 124/125 is empirische fixture-PASS, geen formele atomiciteitsgarantie. Markerproeven 126–130 bewijzen geen echte HTTP-dispatch. Guard 131 weigerde de geldige fixture; acht overige gevallen bleven BLOCKED. Het N6-incident (één geautoriseerde start, twee extra runs) is niet verklaard. De offline V2-export bevat geen bereikbare create-POST; de oude live workflow is niet daardoor beveiligd. Live n8n, providerinstellingen, actuele budgetruimte en API-gedrag zijn in deze nota niet opnieuw gevalideerd.

## 2. Beide onafhankelijke adviezen

| Onderwerp | Claude (architectuur/risico) | Cursor (technische haalbaarheid) |
| --- | --- | --- |
| A: strikte native n8n | Afwijzen; onbegrensde inspanning | Nu niet haalbaar; geen herhaling zonder nieuwe technische aanwijzing |
| B: proportionele native n8n | Terugvaloptie, 16–32 uur | Voorkeur, maximaal hergebruik; 36–64 uur tot dispatchpilot, daarna 32–56 uur autonomie |
| C: Worker + Durable Object | Niet nodig, 20–40 uur | Alleen bij noodzaak credentialisolatie; 64–120 uur |
| D: andere oplossing | Voorwaardelijke voorkeur: kleine private GitHub Actions-controller, 10–20 uur | Geen aantoonbaar eenvoudigere kandidaat; Actions introduceert extra startpad |
| Essentiële controles | Duurzame claim, WIP 1, incidentherstel, budget, CI, exact-head review | Immutable identiteit, claim/readback, één POST, inventaris, budget/runtime, begrensd mandaat |
| Productie nu | BLOCKED | BLOCKED |

De uren zijn ruwe reviewramingen met verschillende scopes, geen gemeten levertijden en niet rechtstreeks vergelijkbaar. Claude benadrukt permanent verbruikte keys, onmogelijke correcties, vastgelopen WIP, ontbrekende CI, handmatige review en zwakke budgetafdwinging. Cursor benadrukt hergebruik van generator, V2-ledger, CAS-fixtures en bestaande status/reviewroute, maar erkent dat de editor de HTTP-node kan omzeilen en dat providerfollow-ups buiten het register vallen.

Beide onderscheiden operationele fouten en onbevoegde externe actoren van opzettelijke omzeiling door de vertrouwde beheerder. Het schrappen van bescherming tegen die laatste is uitsluitend een voorstel; bescherming tegen onbedoelde replay, onbevoegde toegang, budgetoverschrijding en verkeerd werk blijft noodzakelijk. Geen van beide voorstellen lost provider-gegenereerde runs, POST-onzekerheid of een harde geldlimiet bewezen op.

## 3. Optie E — Minimum Viable Autonomy (voorkeursvoorstel GPT)

Kies nog geen nieuwe dispatcharchitectuur. Realiseer eerst de kleinste **herhaalbare ontwikkelcyclus** met bestaande hulpmiddelen, desnoods met handmatige overdrachten. Dit is bewust geen volledige autonomie. Automatiseer daarna één gemeten bottleneck per sprint. B en D blijven kandidaten; C alleen bij aantoonbare noodzaak.

Voorgestelde cyclus, uitsluitend nadat eventuele vereiste owner-besluiten en bestaande gates zijn vervuld:
1. GPT formuleert taak, immutable repo/issue-identiteit, exacte base-SHA, toegestane bestanden, acceptatiecriteria, vereiste runtime, tests, risico en uitsluitingen.
2. Cursor bouwt op een taakbranch en opent een draft PR. Zolang agent-dispatch door N6, budget, runtime of andere gates geblokkeerd is: geen nieuwe cloud-agent, ook niet via handmatige Cursor-start. Gebruik dan uitsluitend toegestane credentialvrije lokale/offline werkzaamheden of documentatievoorbereiding.
3. Relevante tests en CI op de exacte head; ontbrekende CI of verplichte module-tests is geen PASS. Ontbrekende CI is een gemeten knelpunt, geen toestemming haar te wijzigen.
4. Claude beoordeelt volledige relevante diff op exacte head via bestaande browser-first route; high-impact design-review vooraf indien het doelproject dat vereist.
5. REQUEST CHANGES: maximaal twee correctierondes, uitsluitend via de volgens bestaande regels toegestane route en opnieuw beoordeeld op nieuwe SHA. Elke betaalde start/correctie/review vereist de huidige afzonderlijke toestemming en preflight; geen automatische retries.
6. Owner neemt mergebesluit. MVP eindigt bij mergeklare PR; geen automatische merge.

Hergebruik tasktemplate, taskHash/agentId-logica waar passend, runreconciliatie, verdictparser, tests en reviewhandoff. Bewaar alle bestaande code en bewijs. Geen nieuwe infrastructuur, secretsverplaatsing, workflow-import of OAuth-scopewijziging in deze nota. n8n blijft eventueel voor aantoonbaar veilige status/reviewvoorbereiding; startmodus blijft dicht. Het voorstel om de oude live POST-route te archiveren/verwijderen vereist afzonderlijke toestemming.

## 4. Veiligheid: bestaande gates blijven leidend

| Controle | MVP / huidig | Mogelijke latere automatisering (nieuw besluit en bewijs vereist) |
| --- | --- | --- |
| WIP=1 en scope | Eén actieve bouwtaak accountbreed, geen parallelle agentruns; exacte taak/base/head | Duurzame exclusieve claim per poging, historiek bewaren |
| Dubbele betaalde starts | Geen dispatch zolang geblokkeerd; volledige private preflight, geen retry/repair bij onzekerheid | Claim vóór elke create/follow-up, receipt duurzaam; timeout/409 uitsluitend GET-reconciliatie |
| Extra/unknown runs | Incidentstop, geen nieuwe start; volledige inventaris, incl. paginering; geen comment/review-event dat ongewenste agentruns kan activeren | Detectie + aantoonbaar geautoriseerd stop/cancel-pad; incidentafsluiting na terminale inventaris, kosten en ownerbesluit, nooit blind resetten |
| Budget | Doel EUR 150 per kalendermaand (Europe/Amsterdam); actuele private providerstatus, reserveringen, kostenbewijs, on-demand uit; onbekend = STOP | Bewezen providerlimieten plus conservatieve reservering; geen hardcap of exactly-once claim |
| Toegang | Bestaande read-only MCP, credentials en beperkte rechten; 2FA aanbevolen, stand te verifiëren; onbetrouwbare publieke input geen autorisatie | Eventuele controller buiten builderbereik; dreigingsmodel expliciet |
| Kwaliteit | Exact-head onafhankelijke review, CI en juiste runtime; owner-merge | Zelfde eisen, niet omzeilen via importance score |
| Autonome correcties | **Niet vrijgegeven**; huidige per-actie-autorisaties en limieten gelden | Voorstel: 24h mandaat, max. 4h taak, 1 create + 2 follow-ups, 3 reviews, WIP=1, scope/expiry/budget/stop; pas na gereviewde technische afdwinging |

Een handmatige cyclus biedt geen technisch bewijs van idempotentie. Gebruik haar niet als omweg rond een geblokkeerde dispatch. O1/O2/O3, B1/replaygrens, drie N1-gates, N4-provenance, providercontract, productie-CAS, evidenceherkomst, settlement, budget, N6 en afzonderlijke pilotautorisatie blijven ongewijzigd. B/C/D mogen pas na een nieuw gereviewd owner-besluit een andere gate-invulling voorstellen. Geen tests, flags, status of workflow aanpassen in deze PR.

## 5. Kleinste vervolgsprint — maximaal acht ontwikkeluren

De acht uur is een voorgestelde timebox voor AgentEnsemble-MVP-werk, geen verwachting dat volledige autonomie of productie-dispatch haalbaar is. Gebruik bestaande assets; tel actieve ontwerp-, implementatie-, test- en reviewtijd op. Noteer wachttijd en verbruik afzonderlijk. Geen budget uit deze nota beschikbaar.

| Deeltaak | Voorgesteld tijdplafond | Resultaat |
| --- | ---: | --- |
| Scope en gates bepalen | 1 uur | Eén veilige, onafhankelijke taak; ontbrekende toestemming expliciet BLOCKED |
| Bestaande handoff stroomlijnen | 2 uur | Compacte taak-/status-/reviewhandoff; geen nieuw platform |
| Credentialvrije demonstratie | 3 uur | Eén lokale/mockcyclus; test scope/head-drift, geweigerde dubbele start, incidentstop en maximaal twee correcties zonder netwerk-POST |
| Evaluatie en keuze bottleneck | 2 uur | Meetbare uitkomst, exacte SHA/testbewijs, vervolgbesluit of STOP |

Dit is een te challengen verdeling, geen opdracht om code te schrijven. Een mock kan geen echte dispatchveiligheid, kostenlimiet of volledige autonome werking bewijzen. Credentialvrije runtimeproeven alleen met aparte goedkeuring, geen externe validatie/probe via betaalde API. Een echte pilot is een afzonderlijke toekomstige taak na acceptatie van de toepasselijke gates, met expliciete autorisatie en geverifieerd budget.

**DoD MVP:** één gecontroleerde cyclus (credentialvrij indien gates dicht blijven) met taak, testbewijs, scopecontrole, exacte head en onafhankelijke reviewhandoff; verdict en correctieronden traceerbaar; geen onverwachte side-effect. Voor een later geautoriseerde echte pilot aanvullend: mergeklare PR, echte relevante CI, exact-head review, bekende run-ID's en kosten, volledige reconciliatie bij afloop en na 24 uur; geen onbekende run. Rapporteer proof tier: OFFLINE / CREDENTIAL-FREE RUNTIME / AUTHORIZED PILOT; nooit gelijkstellen.

Meet: actieve ontwikkeluren, wachttijd, aantal ownerhandelingen, herhaalde context, tests/CI, reviews, expliciete starts en onverwachte runs, beschikbare usage-delta (privé). Bij 8 uur zonder DoD: stop AgentEnsemble-bouw, rapporteer BLOCKED en kleinste volgende beslispunt; geen uitbreiding van scope. Alleen reeds toegestane werkzaamheden kunnen doorlopen. Automatiseer een stap pas na bij voorkeur minimaal twee gemeten cycli, tenzij aantoonbare veiligheidsnoodzaak eerder ingrijpen vereist.

## 6. Return to Research — parallel, zonder gateverlaging

Autonomy First zegt nu: eerst AE-acceptatie, daarna QuantMetrics, geen handmatige terugkeer als vervanging. **Voorgestelde expliciete wijziging:** gefaseerde MVP en parallel hervatten van niet-geblokkeerde researchvoorbereiding, met WIP=1 voor daadwerkelijk uitvoerend bouwwerk. Parallel betekent twee voortgangssporen, niet twee betaalde actieve agents. Zolang owner dit niet uitdrukkelijk accepteert, blijft de bestaande QuantMetrics-pauze van kracht; deze PR heeft geen operationele werking.

Na gereviewd nieuw owner-besluit:
- Eerst lijst van zelfstandig toegestane offline research-/preregistratievoorbereiding (hypothese, datacontract, baseline- en validatiecriteria) die geen QD-003-implementatie, echte data-inname of opvolger vereist.
- QD-003 #183 / #186 blijft geparkeerd: N6 apart oplossen; CPython 3.13 met vastgelegde dependency-lock en onafhankelijke §6.7-reproductie vereist. De huidige 3.12.3-smokechecks en groene root-CI zijn geen modulebewijs. Geen repair, retry, merge of downstream data-eligibility claim.
- Geen nieuw QuantData-implementatiewerk dat de geblokkeerde QD-003/QD-005-gates omzeilt. Selectie van een eerste echte onderzoekstaak volgt pas na toetsing aan QuantMetrics AGENTS.md, preregistratie/design-review waar vereist, afhankelijkheden en separate owner-autorisatie.
- Roadmap: QuantData (bewezen provenance, Dukascopy/kwaliteit/PIT) → reproduceerbare experimentomgeving → vooraf geregistreerde niet-ML XAUUSD Liquidity Response baseline → ML alleen tegen baseline → robuuste out-of-sample, kosten- en drawdowntests. Geen bewezen edge of FTMO-slaaggarantie; geen brokerverbinding, paid challenge of live trade.

## 7. Gevraagde onafhankelijke review: Claude én Cursor

Beoordeel deze nota op de **actuele exacte PR #18-head en base**. Geen code schrijven, run starten, betaalde API gebruiken, commentaar automatisch publiceren, productie activeren of mergen. Lever het oordeel via de bestaande handmatige reviewroute aan de owner/GPT, niet via een triggerende agentmention. Een eerdere review van #17 geldt niet als akkoord op #18.

**Claude (architectuur/risico):** challenge optie E, vooral of dit een werkelijke MVP is en niet een impliciete gateverlaging. Geef minimum van essentiële controles, de precieze betekenis van incidentstop en acceptabel restrisico, en wanneer B of D aantoonbaar nodig wordt.

**Cursor (technische haalbaarheid):** bied het kleinste uitvoerbare pakket met hergebruik van de huidige repo, exacte bestandspaden en testcommando's, benodigde runtime, afhankelijkheden en uren. Splits offline, credentialvrije runtime en apart geautoriseerde pilot. Geen nieuwe stack als bestaande onderdelen volstaan.

**Voor beide:**
1. Wat is het kleinste uitvoerbare alternatief binnen acht uur, met meetbare DoD en stopcriteria? Wat kan aantoonbaar niet?
2. Welke controles/gates blijven verplicht, welke wijzigingen vragen later expliciet ownerbesluit? Benoem bewijs en resterend risico per wijziging.
3. Hoe hervatten we researchvoorbereiding parallel zonder N6, QD-003, WIP of overige projectgates te omzeilen?
4. Welk bewijs zou je voorkeursoptie falsificeren? Wat is de fallback bij geblokkeerde dispatch of overschrijding van timebox?

Antwoord: APPROVE / REQUEST CHANGES / BLOCK op de exacte head, concrete bevindingen, alternatief, geschatte uren (geen garantie), kosten/risico en ontbrekend bewijs. Beide reviewers beoordelen onafhankelijk; GPT consolideert. Claude was mede-opsteller van de eerste versie van #18, dus zijn eventuele akkoord daarop is geen onafhankelijke verificatie van deze revisie.

## 8. Open owner-besluiten en acceptatie

- Expliciet akkoord op gefaseerd einddoel, handmatige MVP en beperkte parallelle researchvoorbereiding in afwijking van Autonomy First.
- Stop verdere strikte n8n/CAS/HTTP-guard-bouw als onderzoekslijn (behoud code, bewijs en gates); nieuw bewijs mag later heroverweging rechtvaardigen.
- Bevestig timebox en toegestane taak. Geen handmatige uitzondering op incident-/provider-/budgetgates; incidentresolutie afzonderlijk.
- Laat browser-first onafhankelijk reviewen; aparte keuze over toekomstige API-review, controller-/credentialisolatie, dreigingsmodel en mandaat uitsluitend na voorstel en bewijs.

| Partij | Stand |
| --- | --- |
| GPT | Optie E als discussievoorstel; geen formeel besluit of onafhankelijke review |
| Claude | Review #17 ontvangen; nieuwe exact-head review #18 gevraagd |
| Cursor | Review #17 ontvangen; nieuwe exact-head review #18 gevraagd |
| Owner | Besluiten en merge open |

Na gereviewd owner-akkoord: afzonderlijk STATUS.md, Autonomy First en issue #6 reconciliëren, met expliciete gate-impact. Pas dan een afgebakende taak voorstellen. Tot die tijd geen productie-dispatch, betaalde calls, nieuwe workflow of QuantMetrics-implementatie. Deze PR wijzigt uitsluitend deze discussienota.
