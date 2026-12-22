# Dispatchregister — AE-STABILITY-001 (#6)

## Doel

Een taak mag maximaal één geautoriseerde Cursor-POST vanuit AgentEnsemble opleveren.
Een onduidelijk antwoord, crash of eerdere claim leidt uitsluitend tot status/reconciliatie,
nooit tot een automatische tweede start. Dit verhindert geen externe/provider-follow-ups.
QuantMetrics en het N6-incident blijven geblokkeerd.

## Status van deze wijziging

- Offline contract in `scripts/dispatch-register.js` met echte exclusieve lokale
  directoryclaim, record en sync; fixtures testen simultane claims, replay en een
  achtergelaten incomplete claim. Geen uitgaande verbindingen.
- De gegenereerde gecombineerde workflow weigert mode=start vóór externe aanroepen;
  de Cursor-POST-node is verwijderd. Off/status/review behouden hun bestaande gedrag.
- De lokale adapter is uitsluitend een testreferentie. n8n Cloud heeft in deze
  wijziging geen bewezen persistente opslag of atomische claimadapter.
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

## Productieadapter: ontwerpkeuze ter review, nog niet goedgekeurd

Gebruik eerst bestaande GitHub-opslag, geen nieuwe service/database. Onderzoek een
create-only Git-ref in de bestaande AgentEnsemble-repo, bijvoorbeeld een unieke tag
`refs/tags/agentensemble-dispatch/v1/issue-<id>` verwijzend naar een immutable commit
met minimale claimmetadata. GitHub [Create a reference](https://docs.github.com/en/rest/git/refs#create-a-reference)
documenteert 201/409/422; uitsluitend een bevestigde nieuwe creatie van de bedoelde
ref én commit mag doorgang geven. Een GET achteraf mag geen toestemming voor een
POST herstellen. Geen force-update of delete. De nieuw te bouwen adapter mag geen
credentialverbreding vereisen zonder afzonderlijke owner-toestemming.

Openstaande harde acceptatiecriteria vóór activering:
- Bewijs atomische create-only semantiek onder gelijktijdige requests op de echte
  opslag, persistentie en een niet-herbruikbaar slot bij timeout/crash. Verifieer
  bescherming tegen wijziging/verwijdering van claims en geen GitHub/Cursor/webhook
  neveneffecten van registerrefs; geen test op betaalde dispatch.
- Bewijs accountbrede exclusiviteit en budgetreservering ook voor twee verschillende
  issues, betrouwbare evidencebronnen, provider-followupinstellingen en recovery.
  De lokale fixture is per issue, geen accountbrede lock en geen live budgetmonitor.
- Integreer en test adapter, exact-eenmalige POST en duurzame run-ID-registratie in
  generator/export, inclusief concurrentie, rollback, onbekende uitkomst, status-only
  en no-auto-retry. Geen automatische start via herstart/resume of node retry.
- Onafhankelijke review van exacte head, owner-merge, aparte owner-toestemming voor
  live import en kleine niet-QuantMetrics pilot na verified budget. Pas dan een
  eventuele productie-startpoort openen.

De read-only AgentEnsemble Cloud-plugin heeft sinds 22 december 2026 alleen
`workflow:read` en `execution:read`; geen schrijf- of execute-scope. Die toegang
blijft ongewijzigd. [Live bewijs](https://github.com/roelofgootjesgit/AgentEnsemble/issues/6#issuecomment-7945824041).
