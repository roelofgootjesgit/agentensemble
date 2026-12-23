# Besluit — AgentEnsemble eerst autonoom afbouwen

Datum: 2026-12-23. Owner-besluit: bevestigd in gesprek. Actieve taak: [AE-STABILITY-001 #6](https://github.com/roelofgootjesgit/AgentEnsemble/issues/6).

## Strategische keuze
AgentEnsemble is het ontwikkelgereedschap voor QuantMetrics. Eerst de autonome ontwikkelloop afbouwen en aantoonbaar valideren; daarna QuantMetrics hervatten. Geen tijdelijke terugkeer naar handmatige ontwikkeling als vervanging voor dit doel. Handmatige stappen voor validatie blijven toegestaan binnen bestaande autorisatie. Heropen deze keuze uitsluitend bij een expliciet nieuw owner-besluit of een concreet aangetoonde technische blokkade; een blokkade geeft geen toestemming om gates te omzeilen.

## Definitie van klaar
Eén opdracht vanuit GPT leidt binnen een vooraf geautoriseerd financieel en operationeel mandaat zelfstandig tot plan, risicoclassificatie, Cursor-implementatie, tests, passende onafhankelijke Claude-review, begrensde correctierondes, CI en een mergeklare PR. Kosten, beslissingen, exacte SHA's en run-ID's zijn traceerbaar. Owner behoudt mergebesluit en financieel mandaat. Huidige regels voor afzonderlijke betaalde starts en reviews blijven gelden totdat een gereviewde, technisch afgedwongen mandaatregeling expliciet is goedgekeurd.

## Routekaart
1. Beveiligde dispatch en owner-autorisatie binnen bestaande n8n: haalbaarheid eerst; O3 blijft BLOCKED.
2. N1: legacy agent-ID verifiëren, issue_number aan immutable issue_id binden, agent-ID uit ledger lezen.
3. Providercontract, extra-run incident, bewijsherkomst, CAS-productievalidatie, budgetreservering en settlement afronden.
4. Autonome ontwikkelloop met begrensde correcties en fail-closed gedrag.
5. Importance Score (#13): risicogestuurde reviewrouting, geen bypass van bestaande reviewregels.
6. Afzonderlijk geautoriseerde end-to-end pilot; pas na bewezen acceptatie QuantMetrics hervatten.

## Bestaand bewijs behouden
PR #15 gemerged op 63713eb9cbfc435bfb41cfa00dfde49d1b0dcbbb; offline 62/62 tests gerapporteerd. CAS-proef 124/125 empirische PASS, geen algemene atomiciteitsgarantie. Runtimeproef 126–130 vijf scenario's PASS; zie [bewijs](https://github.com/roelofgootjesgit/AgentEnsemble/issues/6#issuecomment-7984597246). Lokale marker is geen bewijs voor een echte provider-POST of owner-identiteit. Bestaande live workflow niet gelijk aan offline V2.

## Werkdiscipline
WIP 1; bestaande infrastructuur en credentials hergebruiken. Geen nieuwe infrastructuur tenzij noodzaak bewezen. Budgetdoel EUR 150 per maand, on-demand uit volgens laatste bevestiging; geen hardcap claimen. Geen automatische retries, ongeautoriseerde betaalde calls of productieactivatie. QuantMetrics QD-003 blijft geparkeerd inclusief incident- en runtimegates. Volg AGENTS.md en STATUS.md. Bij hervatten dit besluit niet opnieuw ter discussie stellen zonder nieuwe concrete feiten.
