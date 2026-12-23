# AE-DISCUSSION-001 — Autonomie, proportionaliteit en ontwikkelsnelheid

Datum: 2026-12-23 | Status: DISCUSSION — geen implementatieautorisatie
Besluitbasis: [Autonomy First](decision-autonomy-first.md), [dispatchregister](dispatchregister.md), [actieve taak #6](https://github.com/roelofgootjesgit/AgentEnsemble/issues/6).

## 1. Aanleiding en doel
AgentEnsemble is persoonlijk ontwikkelgereedschap voor QuantMetrics, geen publiek multi-tenant platform. Eén opdracht vanuit GPT moet leiden tot planning, Cursor-implementatie, onafhankelijke Claude-review waar vereist, begrensde correcties, CI en een mergeklare PR. Owner behoudt financieel mandaat en mergebesluit. Eerst AgentEnsemble autonoom afbouwen, daarna QuantMetrics hervatten. Dit strategische besluit staat niet ter discussie.

De owner is het overzicht kwijtgeraakt doordat de ontwikkeling vooral draait om beveiliging van dispatch. De architect (GPT) wil laten toetsen of de huidige eisen en implementatiecomplexiteit proportioneel zijn. Geen vooraf bepaalde uitkomst.

## 2. Feiten en beperkingen
- Eerdere integraties en bouw/reviewruns werkten; dat bewijst geen veilige autonome productie.
- QD-003: één geautoriseerde start met twee extra runs; oorzaak niet bewezen. Runtime mismatch CPython 3.12.3 versus 3.13; incident blijft open.
- PR #15 gemerged op 63713eb9cbfc435bfb41cfa00dfde49d1b0dcbbb; 62/62 offline tests gerapporteerd; Cursor POST ontbreekt in V2-export.
- CAS executions 124/125: empirische PASS voor één concurrerende claim; geen algemene atomiciteitsgarantie.
- Runtime executions 126–130: vijf lokale markerscenario's PASS; geen bewijs voor echte HTTP-dispatch. [Bewijs](https://github.com/roelofgootjesgit/AgentEnsemble/issues/6#issuecomment-7984597246).
- HTTP guard execution 131: geldige fixture geweigerd met AE_GUARD_DENY_READ_API; URL-validatie blokkeerde. Acht overige tests BLOCKED. customData is volgens brononderzoek overschrijfbaar en niet atomisch; geen onafhankelijke netwerkmeting. [Bewijs](https://github.com/roelofgootjesgit/AgentEnsemble/issues/6#issuecomment-8001253015).
- n8n Cloud owner-only omgeving volgens owner-relayed inspectie; read-only MCP. Owner-identiteitsbinding en technische dispatchautorisatie O3 blijven BLOCKED. Oude workflow bevat onveilige POST-route en mag niet worden gestart.
- N1 legacy agent-ID verificatie, immutable issue-ID binding, agent-ID uit ledger; providercontract, bewijsherkomst, kostenreconciliatie en productie-CAS blijven open.
- Budgetdoel EUR 150/maand; on-demand uit volgens eerdere bevestiging. Geen bewezen harde kostenlimiet. Geen nieuwe betaalde calls geautoriseerd.

## 3. Centrale discussie: welk dreigingsmodel is passend?
Onderscheid operationele fouten (dubbele dispatch, timeouts, retries, stale approvals, crashes, extra provider-runs, verkeerde payload, budgetoverschrijding) van opzettelijke manipulatie door een vertrouwde owner/editor met volledige workflow- en credentialrechten, en van onbevoegde externe actoren. Beoordeel per risico actor, kans, impact, bestaande controle, resterend risico en minimale noodzakelijke maatregel. Onderzoek expliciet of de huidige eisen een onhaalbare bescherming tegen de eigen beheerder veronderstellen. Maak geen aanname dat owner-only gelijkstaat aan veilige uitvoering. Geen gate verwijderen zonder expliciet gereviewd owner-besluit.

## 4. Te vergelijken opties
A. Huidige strikte native n8n-route: aantonen of een ondersteunde vertrouwde uitvoergrens nog haalbaar is; geen herhaling van gefaalde customData-constructie zonder nieuwe concrete aanwijzing.
B. Proportionele native n8n-route: expliciet afgebakend vertrouwd-owner dreigingsmodel, duurzame claim, beperkte mandaten, fail-closed recovery, providerinventaris en budgetcontrole. Beoordeel welke bestaande gates hiervoor gewijzigd zouden moeten worden en welke risico's overblijven. Geen impliciete vrijgave.
C. Minimale aparte dispatchgateway (bijvoorbeeld Cloudflare Worker + Durable Object): behoud n8n orchestration en V2-semantiek; onderzoek credentialisolatie, authenticatie, durable state, kosten, operationele last en crash/POST-onzekerheid. Geen exactly-once claim voor externe POST.
D. Andere aantoonbaar eenvoudigere bestaande oplossing: alleen indien concrete technische basis; geen nieuw platform omwille van voorkeur.

Vergelijk op veiligheid tegen operationele fouten, onbevoegde toegang, budgetrisico, autonome werking, hergebruik, implementatie-uren (bandbreedte), maandkosten (onderbouwd of onbekend), onderhoud, testbaarheid en tijd tot eerste gecontroleerde pilot. Geef expliciet aan welke risico's niet worden opgelost, inclusief provider-generated runs.

## 5. Vragen aan beide reviewers
1. Is het huidige dreigingsmodel proportioneel? Welke eisen zijn essentieel, welke mogelijk te zwaar en waarom?
2. Wat is de werkelijke kritieke route naar autonomie? Welke open gates zijn afhankelijk van elkaar?
3. Welke bestaande onderdelen kunnen ongewijzigd worden hergebruikt?
4. Is een externe gateway noodzakelijk of slechts een kandidaat? Wat is het bewijs?
5. Hoe begrenzen we kosten en onverwachte runs zonder een onbewezen hardcap of exactly-once garantie?
6. Hoe kan een vooraf geautoriseerd mandaat autonome correctierondes toelaten zonder onbeperkte starts? Specificeer scope, expiry, WIP, maximaal aantal pogingen, budget en stopcondities.
7. Geef de kleinste concrete vervolgsprint met deliverables, acceptatiecriteria en stopcondities. Maak onderscheid tussen offline, credentialvrije runtime en afzonderlijk geautoriseerde betaalde pilot.
8. Welke beslissingen moet de owner expliciet nemen? Welke bewijsstukken ontbreken?

## 6. Onafhankelijke rollen
Claude: architectuur-, security- en risicoreview. Challenge aannames, dreigingsmodel, bewijs en gatewijzigingen. Geef verdict per optie en blokkerende bevindingen.
Cursor: technische haalbaarheidsreview vanuit bestaande repo, generator, tests en workflowexport. Geef concrete hergebruikbare modules, minimale wijzigingen, afhankelijkheden en realistische effortbandbreedtes. Geen code schrijven of runs starten.
Beide lezen AGENTS.md, STATUS.md, dit document en relevante exacte bronnen. Review onafhankelijk voordat elkaars antwoorden worden gedeeld. Vermeld exacte beoordeelde commit-SHA, bronpaden, feiten versus aannames. Geen betaalde API-calls, productieactivatie, workflowwijzigingen, merges of implementatie.

## 7. Gevraagde antwoordstructuur
- Samenvatting en voorkeursoptie met onderbouwing.
- Dreigingsmodel en risicomatrix.
- Vergelijking A–D.
- Must-have / uitstelbaar / niet nodig (met motivatie en expliciete gate-impact).
- Minimale sprint, meetbare DoD, geschatte inspanning en kosten.
- Blokkerende onzekerheden en owner-besluiten.
- Wat zou je advies falsificeren?

GPT consolideert beide reviews, legt verschillen en besluitvoorstel voor aan owner. Geen architectuurwijziging of gateverlaging vóór expliciete goedkeuring. WIP=1; QuantMetrics blijft gepauzeerd.
