# Autonomy First — AgentEnsemble V1, GitHub-first

Datum: 2026-12-23. **Owner-richting in gesprek; documentatievoorstel ter review. Geen merge- of uitvoeringsmandaat.** Dit voorstel wijzigt de architectuurroute (n8n niet verplicht), niet de bestaande veiligheidsbesluiten. Autonomie blijft het doel. QuantMetrics-pauze en projectgates blijven geldig tot expliciete gereviewde wijziging.

## Scope of this historical automation route

The proposed automation-specific gates below remain in force for that future pilot. For direct human-directed development, use [lean workflow v2](werkwijze.md), as proposed by the owner on 2026-12-27: proportional review, no blanket Claude requirement for low-risk work. This does not release or amend any existing automation pilot or incident gate.

## Definitie van klaar

Eén opdracht vanuit GPT levert zelfstandig een mergeklare PR: scope en risico bepaald, Cursor bouwt/test, relevante CI groen, Claude onafhankelijk reviewt op de exacte head, GPT verwerkt verdict en stuurt zo nodig maximaal twee geautoriseerde correcties, owner beslist over merge. Geen handmatig kopiëren tussen de diensten als structurele voorwaarde voor V1. Alle taak-, run-, kosten- en reviewbewijzen traceerbaar in GitHub. Financieel en operationeel mandaat vooraf begrensd en technisch afgedwongen waar vereist. Een losse werkende koppeling, mock of handmatige browserreview is niet hetzelfde als een bewezen autonome cyclus.

## Minimale architectuur

- GPT: opdrachtgever, besluitvorming, triage en regie.
- GitHub: issues, immutable taakidentiteit, base/head, PR, checks, status en bewijs.
- Cursor: implementatie op taskbranch en tests. Bestaande [QuantMetrics owner-only Actions-intake](https://github.com/roelofgootjesgit/QuantMetrics-Suite/blob/220b4e1997143d96cc85b15553aff490db166727/.github/workflows/agent-cursor-intake.yml) (blob `99331aa7d90af28bfde7268b945e97765b7bbd92`) hergebruikkandidaat, niet vrijgegeven. Geen nieuwe controller.
- Claude: onafhankelijke design-review waar vereist, en exacte-head eindreview. Browser-first is de huidige bewezen handmatige route; automatische overdracht en verdict-terugkoppeling niet bewezen. Geen betaalde API of nieuwe secrets zonder afzonderlijke toestemming.
- Owner: autorisaties, risicobesluiten en merge.
- n8n: legacy, niet nodig als verplichte schakel. Geen nieuwe guard/CAS-runtimeproeven, geen import, geen start. Bestaande code, tests, ledger/CAS-bewijs en read-only MCP behouden. Oude POST-route niet starten.

## Gap-analyse vóór bouwen

| Koppeling | Bekend | Kleinste te verifiëren vraag (read-only) |
| --- | --- | --- |
| GPT → GitHub → Cursor | Bestaande intake met owner-actor, enable, trusted base-manifest, comment-lock, geen retry bij ambigue create en stopjob | Welke bestaande controls zijn afdoende, welke nog niet? Gate 2, N6, account-WIP, task/claim-identiteit, budget en runreconciliatie aantonen. Geen label of start. |
| Cursor → Claude | PR en handmatige exacte-head review bekend | Hoe wordt één juiste PR, base/head, volledige diff en testbewijs betrouwbaar overgedragen zonder nieuwe stack of betaalde API? |
| Claude → GPT | Handmatig verdict bekend | Welke bestaande ondersteunde overdracht kan exact-head verdict en bewijs betrouwbaar teruggeven? Geen onbewezen API/abonnementsclaim of gefingeerd verdict. |
| GPT → Cursor (correctie) | Handmatige follow-up, geen bewezen autonoom mandaat | Hoe bind je maximaal twee geautoriseerde correcties aan dezelfde taak/PR, nieuwe head, budget en run-ID's zonder ongeautoriseerde tweede start? |

Lever één gap-overzicht per koppeling (bron, bewezen/niet bewezen, ontbrekend bewijs, kleinste bestaande route, uren/risico). Kies pas daarna één bounded bouwpakket met owner-akkoord en onafhankelijke review. Stop bij ontbrekende noodzakelijke informatie; geen nieuwe infrastructuur als default. De acht uur in [AE-DECISION-002 revisie 4](https://github.com/roelofgootjesgit/AgentEnsemble/blob/a13bb587e1fca229c67cc0965bb5af265b038714/docs/decision-002-simplification.md) betreft E1/E2, niet volledige automatisering. Een V1-urenplafond wordt pas na de gap-analyse voorgesteld. Geen nieuwe implementatie door deze nota.

## Werkmodel en acceptatie

READY → BUILDING → TESTING → REVIEW → eventueel REPAIR (max. twee; daarna opnieuw TESTING en REVIEW) → APPROVED → MERGED (alleen owner). Iedere toestand kan BLOCKED worden. Deze toestanden zijn een voorstel voor een kleine cyclus, geen bewezen technische lock. Een review op oude SHA vervalt; ontbrekende CI is geen PASS.

Afzonderlijk geautoriseerde pilot is pas mogelijk na N6-afsluiting en alle toepasselijke gates. Acceptatie: één vooraf geautoriseerde taak; exacte repo/issue/base/head; correcte build, relevante runtime/tests en bestaande CI; onafhankelijke exacte-head Claude-review; maximaal twee afzonderlijk geautoriseerde correcties tenzij later technisch begrensd mandaat goedgekeurd; unieke traceerbare run-ID's; budgetpreflight en gereconcilieerde kosten; negatieve paden (dubbele/unknown start, retry, head drift, correctielimiet, budget) fail-closed; volledige runreconciliatie bij afloop én na 24 uur; geen auto-merge. Owner accepteert expliciet het eindbewijs voordat V1 als af wordt gemarkeerd.

## Veiligheidsbesluiten blijven

N6, O1/O2/O3, B1/replay, N1 (legacy-ID, immutable issue-ID, agent-ID uit ledger), N4, productie-CAS/claim, providercontract, evidenceherkomst, settlement, budget, runtime en afzonderlijke pilotautorisatie blijven van kracht. De routekeuze maakt geen gate automatisch niet van toepassing. Eventuele architectuurspecifieke vervanging vereist afzonderlijk gereviewd gelijkwaardig bewijs plus owner-besluit. Onverklaarde extra runs blokkeren alle cloudstarts, inclusief owner-click, Actions, n8n, API. Geen automatische retry/follow-up, geen onbekende kosten, WIP=1, on-demand uit, EUR 150/maand doel (geen hardcap). 2FA verifiëren/herstellen apart; geen secrets in repo, geen bredere MCP/OAuth. Lokale Cursor alleen na expliciet N6-scopebesluit en toepasselijke preflight.

QuantMetrics QD-003 blijft geparkeerd. Ook de PROP-01-manifest/Phase A/Gate 5/#104/design-review en overige gates uit AE-DECISION-002 blijven voor eventuele lokale onderzoeksroute gelden. Geen automatische hervatting of gatevrijgave. Importance Score (#13) is de voorgestelde default voor directe ontwikkeling volgens lean workflow v2; voor deze automatiseringspilot blijft wijziging van reviewgates apart te autoriseren.

## Historische besluiten en bewijs

[Vorige Autonomy First-routekaart](https://github.com/roelofgootjesgit/AgentEnsemble/blob/18aefb282d9144d31aa59385b2f39e28e7e614f5/docs/decision-autonomy-first.md) en [vorige STATUS](https://github.com/roelofgootjesgit/AgentEnsemble/blob/18aefb282d9144d31aa59385b2f39e28e7e614f5/STATUS.md) blijven als exacte historische bron beschikbaar. [PR #17](https://github.com/roelofgootjesgit/AgentEnsemble/pull/17) en [PR #18](https://github.com/roelofgootjesgit/AgentEnsemble/pull/18) behouden hun historie. De 62 tests, CAS 124/125, markers 126–130 en guard 131 blijven bewijs met hun oorspronkelijke grenzen, geen veilige productiedispatch. Deze PR meldt geen wijziging aan live workflows, credentials of incidentstatus.
