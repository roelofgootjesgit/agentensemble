# Dispatchregister — AE-STABILITY-001 (#6)

> Historische technische referentie bij de voorgestelde GitHub-first V1-richting. Behoud alle onderstaande bewijs- en veiligheidsgrenzen; n8n-runtimeonderzoek is niet langer de voorgestelde hoofdroute. Geen start, import of productieactivatie. Zie [V1-routekaart](decision-autonomy-first.md) en [STATUS](../STATUS.md). Een andere route vereist aantoonbaar gelijkwaardige toepasselijke controles en expliciet gereviewd owner-besluit.

## Doel

Een taak mag maximaal één geautoriseerde Cursor-POST vanuit AgentEnsemble opleveren.
Een onduidelijk antwoord, crash of eerdere claim leidt uitsluitend tot status/reconciliatie,
nooit tot een automatische tweede start. Dit verhindert geen externe/provider-follow-ups.
QuantMetrics en het N6-incident blijven geblokkeerd.

## Status van deze wijziging

- Offline V2-contract in `scripts/dispatch-register.js` en
  `scripts/dispatch-ledger-state.js`: evidence, permanente keys, POST_STARTED CAS,
  receipt, recovery, settlement en capaciteitslimieten. Geen uitgaande verbindingen.
- De gegenereerde gecombineerde workflow weigert mode=start vóór externe aanroepen;
  de Cursor-POST-node is verwijderd. Off/status/review behouden hun bestaande gedrag.
  Owner-only autorisatie is niet bewezen; productie-dispatch blijft BLOCKED.
- De lokale adapter is uitsluitend een testreferentie. n8n Cloud heeft een native Data Table kandidaat en proefroute; atomische
  claimsemantiek is nog niet live bewezen.
- Geen live import, credentialwijziging, paid run of wijziging aan bestaande workflows.
  De eerdere live workflow is daarom niet technisch door deze PR geblokkeerd: niet starten.

## Preflight en claim

1. Lees open issue, immutable GitHub issue-ID, repository-ID, basis-SHA en volledige taakprompt.
   Hash deze identiteit/context (geen promptinhoud in het register). Bij gewijzigde basis
   of prompt is vorige toestemming ongeldig, maar het claimslot blijft hetzelfde.
2. Vereis een controleerbare, recente owner-autorisatie voor precies deze taak, actuele
   budgetgegevens inclusief bestaande verplichtingen en de gereserveerde bovengrens,
   maximaal EUR 150 per kalendermaand (Europe/Amsterdam), on-demand uit. Ontbrekend
   bewijs, onduidelijke kosten of incident = BLOCKED. Dit is geen provider-hardcap.
3. Verifieer incident-, project-, runtime- en provider-gates, complete accountinventaris,
   geen actieve/onbekende runs of bestaande agent voor de taak. Alle bewijsgegevens
   maximaal vijf minuten oud; geen onbewezen beweringen uit een prompt accepteren.
   Het offline contract valideert de vorm en consistentie van evidence, niet de bron ervan.
4. Maak het ene duurzame claimslot atomisch op immutable issue-ID, niet op run-ID,
   veranderlijke SHA of repositorynaam. Bewaar claim, contextdigest, approval-referentie,
   basis-SHA en reservering vóór de POST. Elke bestaande of onduidelijke claim blijft
   verbruikt, ook na een crash of onzeker netwerkresultaat. Geen TTL/reclaim/delete/retry.
5. Pas na bevestigde nieuwe claim en accountbrede WIP/budgetreservering: maximaal één
   POST, transport/retries uit, geen heruitvoering van die node. Bewaar het exacte
   eerste agent/run-antwoord duurzaam vóór handoff. Bij 401/404/409/422/timeout,
   onduidelijk antwoord of crash: STOP en read-only reconciliatie, geen extra POST.
   Houd ook bij terminale status het claimslot; nieuw zelfstandig werk vereist nieuwe taak.
6. Reconcile initiële/finale volledige Cursor-runlijst zoals bestaande PR #9. Bij extra
   run, onbekende status of incompleet bewijs blijft incidentstop actief.

## Productieadapter: private n8n Data Table (kandidaat)

De bestaande AgentEnsemble-repo is openbaar. Geen productieclaims, budgetgegevens of
private taakmetadata daarin bewaren. Gebruik een singleton-rij in een private n8n Data
Table binnen het bestaande project, zonder extra server en zonder wijzigingen aan
ChatGPT OAuth. GitHub blijft uitsluitend voor code en geanonimiseerd testbewijs.

De n8n [Data Table row operations](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.datatable/rows/)
beschrijven een conditionele update op één of meer voorwaarden. Die documentatie
noemt geen compare-and-swap, geen lineariseerbaarheid en geen Cloud-atomiciteitsgarantie.

Broncodelezing, geen live runtimeproef:

- Tag [`n8n@3.7.4`](https://github.com/n8n-io/n8n/blob/n8n@3.7.4/packages/modules/data-table/backend/src/data-table-rows.repository.ts)
  (`updateRows`) wikkelt de update in een transactie.
- Op Postgres gebruikt die bron `UPDATE … WHERE filter RETURNING`.
- Op andere engines, waaronder SQLite, selecteert dezelfde functie eerst matching IDs,
  voert daarna de gefilterde UPDATE uit en leest die IDs opnieuw. Teruggegeven rijen
  zijn daardoor geen betrouwbaar winnaarsignaal zonder eigen nonce/stateJson-controle.
- De Data Table update-node in dezelfde tag geeft de repositoryrijen ongewijzigd door.

Niet vastgesteld voor deze Cloud-instantie: de werkelijke n8n-runtimeversie van de
Data Table-module, de database-engine, isolatieniveau, lockgedrag en of teruggegeven
rijen exact de door deze uitvoering gewijzigde rij zijn. Die opslag- en
concurrency-semantiek blijven **unverified**. Een geslaagde empirische fixtureproef
is geen algemene atomiciteitsgarantie.

Gebruik nooit get+insert of upsert als exclusief slot. Alleen AND-filters op de ene
bekende rij, namespace, revision, nonce en de gelezen stateJson. Geen force, delete
of reset van een echte claim.

`scripts/dispatch-ledger-state.js` plant één simultane claim en accountbrede WIP-
reservering in één rijmutatie. Bevestiging van een geslaagde productiemutatie vereist
zowel het exacte updateresultaat als een onafhankelijke readback van dezelfde
vervanging. Ontbrekende, afwijkende of ambigue readback faalt gesloten. Bij een
eerdere claim stopt elke nieuwe taak, ook een ander issue. De exacte eerste
providerrespons kan in een volgende CAS worden vastgelegd. Er is bewust geen
automatische vrijgave/settlement. Dit is nog een offline contract, niet gekoppeld
aan een Cursor-POST; evidencebron, settlement, provider-followups en herstel blijven
open. Productie-rij: scope `AE_DISPATCH_LEDGER_V1`, revision (number), nonce (string),
stateJson (string); beginstaat schema 1, activeKey null, claims []. Alleen private opslag.

### Isolatieproef op n8n Cloud — geen Cursor/Claude/GPT

De export heeft een aparte mode `ledger_probe` met native Data Table nodes. Startmodus
blijft geblokkeerd en de export bevat geen Cursor-POST-node. De eerdere live MCP
schema-validator keurde de toenmalige drie configuraties goed; dat is geen bewijs
dat een rij echt is veranderd en dekt de herziene stateJson-/vuurtijdroute niet.

Een conclusieve CAS-proef vereist dat **beide** uitvoeringen de conditionele update
bereiken met dezelfde initiële verwachte staat. Precies één uitvoering moet de
mutatie bevestigen; de andere moet een geverifieerde conditionele mismatch of leeg
updateresultaat plus onafhankelijke readback opleveren. Een uitvoering die stopt
vóór de conditionele update is INCONCLUSIVE, nooit PASS. Een gedeelde geplande tijd
alleen is geen bewijs van overlap of atomiciteit.

Na onafhankelijke review en eigenaarstoestemming (geen live import in deze PR):

1. Reserveer de bestaande private n8n-projectomgeving. Maak alleen een geïsoleerde
   fixture-table `AE_CAS_PROBE_ONLY` met custom kolommen scope (string),
   revision (number), nonce (string), stateJson (string). Voeg precies één fictieve
   rij toe: scope=`AE_CAS_PROBE_ONLY_V1`, revision=0, nonce=`seed`,
   stateJson=`{"schema":1,"activeKey":null,"claims":[]}`. Geen productiescope
   `AE_DISPATCH_LEDGER_V1` en geen echte taak- of budgetdata.
2. Gebruik de beoordeelde export zonder de oude live workflow te overschrijven totdat
   de owner die specifieke wijziging goedkeurt. Geen nieuwe productie-workflow;
   test de geïsoleerde route in een gecontroleerde draft. Stel mode=`ledger_probe`,
   table-ID van uitsluitend de fixture, expected_revision=0, expected_nonce=`seed`,
   expected_state_json exact gelijk aan de seed, en een gedeelde absolute UTC-vuurtijd
   `ledger_probe_fire_at` in ISO-8601 met `Z`. Ontbrekende, ongeldige of verlopen
   vuurtijd is STOP.
3. Start twee handmatige **fixture-only** uitvoeringen met dezelfde snapshot en
   dezelfde vuurtijd, beide vóór die vuurtijd, zodat beide de rij lezen en daarna
   tot hetzelfde UTC-tijdstip wachten. De workflow legt execution-ID, initiële
   revision/nonce/stateJson, verwachte staat en start/einde van de updatenode vast.
   Controleer beide execution logs. Classificeer het paar offline met
   `scripts/cas-probe.js`. Verwacht precies één bevestigde update met revision=1,
   eigen nonce en gewijzigde stateJson, plus onafhankelijke readback; de verliezer
   moet de update hebben bereikt en een geverifieerde mismatch tonen. Geen
   heruitvoering van een node of automatische retry. De workflow logt alleen
   fictieve nonce, revisie en stateJson; geen model- of GitHub-node is bereikbaar
   vanaf deze testtak. Dit gebruikt wel n8n-uitvoeringsquota.
4. Herhaal alleen als afzonderlijke vooraf afgesproken fixtureproef met een nieuwe
   fixture en echte overlap van updatepogingen. Bevestig dat stale snapshots niet
   kunnen overschrijven, nooit beide winners bestaan, en dat de rij duurzaam blijft.
   Als de echte update geen eenduidige rij teruggeeft, readback ontbreekt of
   overlap niet bewezen is: STOP, geen dispatch.
5. Zet na de proef mode=off. Leg bewijs en eventuele beperkingen in issue #6 vast.
   Geen productie-claim op basis van een proefuitkomst. Een empirische PASS blijft
   `atomicityGuarantee=false`.

Open vóór activering: betrouwbare evidence, beschermde singleton, productie-CAS
integratie plus exact één POST en duurzame run-ID-registratie, geen resume/retry
van de POST-node, settlement/recovery, accountbrede provider- en budgetgates,
onafhankelijke review en afzonderlijke live toestemming en pilot. QuantMetrics
blijft gepauzeerd. Geen provider-hardcap claimen.

De read-only AgentEnsemble Cloud-plugin heeft sinds 22 december 2026 alleen
`workflow:read` en `execution:read`. Die toegang blijft ongewijzigd.
[Live bewijs](https://github.com/roelofgootjesgit/AgentEnsemble/issues/6#issuecomment-7945824041).

## Productieadapter V2 — offline implementatie

Dit ontwerp is onafhankelijk goedgekeurd (PR #14, head
`340289ae59772e38651ffd79b70fe30f7e8e4ca0`). Owner accepteerde O1: permanente
WIP-blokkade en incident-only herstel zijn mogelijk. O2: een verbruikte key blijft
permanent; WIP gaat alleen vrij via `RELEASED_NO_RUN` of `SETTLED`, nooit via
receipt-overgangen. O3: owner-only trigger is de eerste implementatiegate en is
**niet bewezen**; die gate blijft BLOCKED. Geen productieautorisatie, geen
bereikbare Cursor-POST, geen live import.

Verplichte N1-gates **vóór productieactivatie**; in deze revisie alleen
vastgelegd, niet geïmplementeerd:
- verificatie van legacy agent-ID;
- binding van `issue_number` aan immutable `issue_id`;
- agent-ID rechtstreeks uit het ledger lezen, niet uit handmatige invoer.

Deze drie gates blijven BLOCKED. O3 owner-only blijft eveneens BLOCKED.

Offline contract: `scripts/dispatch-register.js` en `scripts/dispatch-ledger-state.js`.
Schema V2 bewaart permanent verbruikte keys `repositoryId:issueId`, een aparte
`activeKey` en reservering. Agent-ID is UUIDv5 over immutable repository-ID en
issue-ID; een opgeslagen agentId wordt nooit herberekend. Migratie van schema 1
is alleen offline en verliesloos voor keys en bestaande agentId. Limieten: 64
historische keys en 65536 UTF-8 bytes `stateJson`, fail-closed, geen pruning.
`productionDispatchAuthorized` blijft false. Status/review gebruiken de opgeslagen
V2-agentId. Legacy-identiteit alleen bij een expliciet geverifieerd historisch
record; geen automatische fallback. Recovery, reconciled receipt en settlement
eisen inventorybron, identiteit en maximaal vijf minuten oude evidence. Een
bronlabel is geen authenticiteitsbewijs. `RELEASED_NO_RUN` eist een expliciet
lege `runIds`-array; ontbrekend, geen array of niet-leeg blokkeert. Approval-ID
blijft eenmalig, ook na settlement of RELEASED_NO_RUN. Settlement vereist
budgetevidence.

### B1 — Dispatch en replay
Gebruik immutable repository-ID en issue-ID als canonieke UUIDv5 input (vast
namespace, versie en ondubbelzinnige serialisatie), niet repo-naam. Bewaar agentId
in de claim; bestaande claims nooit herleiden of migreren naar een nieuwe agentId.
Controleer ook legacy agents/inventaris; onbekende identiteit blokkeert.
Na bevestigde claim CAS, voer een tweede CAS CLAIMED_UNKNOWN -> POST_STARTED uit
met executionId, taskHash, unieke nonce en tijd. Exact resultaat en onafhankelijke
readback verplicht. Alleen dezelfde verse uitvoering mag de POST bereiken.
POST_STARTED is onherroepelijk, ook bij crash vóór POST. Geen hergebruik van
opgeslagen output als toestemming. Generator vereist retryOnFail=false,
onError=stopWorkflow, alwaysOutputData=false, vaste timeout 30s; geen vervolg-run
POST endpoint. Owner mag nooit retry/execute-step/resume gebruiken voor dispatch.
Deze regels en executionId alleen verhinderen geen directe replay van HTTP-node.
Daarom blijft de echte POST afwezig/onbereikbaar totdat een aantoonbare
runtimegrens ook partial execution, pinned data, retry en resume verhindert.
Als n8n die grens niet biedt, BLOCKED; geen beroep op discipline als technische
garantie. Provider create met dezelfde deterministische agentId en conflict 409
is een aanvullende kandidaat, geen bewezen idempotentie of kostenbescherming.
Verifieer providercontract en no-new-run/no-extra-charge gedrag vóór productie;
geen opzettelijke tweede betaalde POST zonder afzonderlijk proefplan en toestemming.
409 stopt altijd, geen vervolgactie behalve GET-reconciliatie.

### B2 — Recovery en settlement
Schema V2 bewaart permanent verbruikte immutable keys, afzonderlijke activeKey
en reservering. CLAIMED_UNKNOWN (nog geen POST_STARTED) kan na bevestigde
afwezigheid van dispatch, complete inventaris met expliciet lege `runIds`,
en ownerbesluit via CAS naar RELEASED_NO_RUN. POST_STARTED-recovery eist
dezelfde lege `runIds`-array; ontbrekend, geen array of bestaande runs
blokkeren. POST_STARTED kan naar RUN_RECORDED bij exacte eerste respons,
of RUN_RECORDED_RECONCILED bij onafhankelijk geverifieerde unieke agent/run,
passende claimtijd, identiteit en taakcontext, volledige inventaris zonder
extra/unknown runs. Reconciled receipt is expliciet geen originele respons.
GET is read-only bij provider; lokale receipt/settlement CAS mag na aparte
ownerautorisatie. POST_STARTED -> RELEASED_NO_RUN alleen met positief bewijs
dat provider geen create heeft verwerkt én geen pending verwerking mogelijk is,
complete inventaris, 404 en ownerbesluit. 404 of tijdsvenster alleen onvoldoende;
bij ontbrekend providerbewijs blijft WIP bezet. Geen handmatige tabelreset.
Terminale bekende run + volledige inventaris + gereconcilieerde kosten +
ownerbesluit -> SETTLED; behoud key en agentId, verwijder alleen actieve WIP
en reservering, boek werkelijke kosten. Onbekende kosten blokkeren vrijgave.
Alle overgangen vijf CAS-filters en exact resultaat/readback. Migratie alleen
offline gevalideerd, verliesloze keys, onbekende schema's blokkeren.
Voorlopige conservatieve ontwerpgrens: maximaal 64 historische keys en 65536
UTF-8 bytes stateJson, inclusief geplande mutatie; beide grenzen fail-closed.
Dit is geen bewezen Cloud-capaciteit. Fixtureproef met maximale representatieve
payload en grensgevallen vereist; verlaag grens bij onvoldoende bewijs.
Geen pruning of reset om ruimte te maken.

### B3 — Evidencebronnen
| Evidence | Bron en controle | Max leeftijd / aard |
|---|---|---|
| Repo/issue IDs, base, promptdigest | GitHub GET, open issue, canonical digest van exacte taak en base | 5 min, machine |
| Owner approval | Afzonderlijke private owner-only n8n handmatige trigger met exacte taskHash, budgetreservering, eenmalige approval-ID en vervaltijd; verifieer toegangsrechten en bind aan uitvoering | 5 min, expliciete menselijke autorisatie; GitHub-comment niet geldig |
| Providerinventaris | GET agents en volledige runs, pagination volledig of stop, geen unknown/active/legacy conflict | 5 min, machine |
| Incidentstatus | Actieve issue/incidentregister plus expliciet ownerbesluit; onopgelost incident blokkeert | 5 min, gemengd |
| Runtime | Werkelijke builder/reviewer runtime-probe tegen doelprojectcontract, geen promptclaim | 5 min, machine; ontbrekend blokkeert |
| Budget/on-demand | Owner-only actuele provider usage/billing en instellingen, met tijdstip en bestaande reserveringen | 5 min, menselijke attestatie tenzij rechtstreeks verifieerbaar |
| Ledger | Private singleton GET en exacte CAS/readback, scope/id vast, geen productiegegevens in publieke repo | Direct, machine |

Owner-only trigger is kandidaat: als integraties dezelfde trigger of invoer
kunnen schrijven of identiteit niet betrouwbaar is vast te stellen, BLOCKED.
Geen vertrouwen in GitHub-auteursnaam. Bewaar approval digest en bronmetadata
privaat. estimatedMaxCents is een conservatieve reservering op basis van
geverifieerde providerprijzen, toegestane model/runtime en aantoonbare
kostenbovengrens; als geen verdedigbare bovengrens bestaat, geen betaalde start.
Handmatige schatting is geen hardcap. Budget EUR150 per kalendermaand Amsterdam,
on-demand uit; bestaande verplichtingen meetellen. Settlement gebruikt actuele
provider usage/billing per run of aantoonbaar toerekenbare delta zonder andere
runs; onduidelijke toerekening blokkeert.

### B4 — Acceptatie en bewijs
Offline fixtures: claimrace, stale snapshot, verkeerde scope, ontbrekende/dubbele
readback, POST_STARTED CAS race, crash vóór/na POST, replay/partial/pinned/resume,
node-instellingen, afwezigheid vervolg-run endpoint, 409 stop zonder vervolg,
providercontract onbekend -> blokkade, beide recoverypaden en negatieve 404-only
case, extra/unknown runs, bronverificatie en verval per gate, spoofed GitHub
approval, budgetdrift, settlement, verliesloze migratie, immutable agentId bij
rename, 64-key/65536-byte grens en overschrijding. Generator/tests/export samen.
Geen live duplicate POST als test zonder aparte autorisatie.
Live fixtureproef op productieformaat afzonderlijk preregistreren; echte
runtimegrens en providerbewijs vereist vóór live dispatch. Exact-head
onafhankelijke code-review en afzonderlijke owner-pilotautorisatie verplicht.

### N4 — Provenance CAS PASS
De uitgevoerde draft is niet byte-identiek aan de export. Bekende afwijkingen:
drie Data Table-nodes vaste fixtureselectie in plaats van dynamische ID,
handmatig herstelde revision/nonce/stateJson mapping, editor-schema metadata
en weggelaten expliciete default resource/eq/id-velden; fixture-instellingen,
mode en vuurtijd gewijzigd voor proef. UI Equals/id bevestigd door uitvoerder,
execution logs en classifier rechtstreeks door GPT gecontroleerd. Volledige
gesaniteerde parameterdiff van de daadwerkelijk uitgevoerde workflowversie
tegen mergecommit nog vastleggen; huidige draft alleen is geen historisch bewijs.
PASS geldt uitsluitend voor de uitgevoerde configuratie. Geen productiepromotie
zolang provenance en aanvullende gates ontbreken.
