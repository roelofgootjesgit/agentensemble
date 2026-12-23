# Autonomy First — AgentEnsemble V1, GitHub-first

Datum: 2026-12-23. **Owner-richting in gesprek; documentatievoorstel ter review. Geen merge- of uitvoeringsmandaat.** Dit voorstel wijzigt de architectuurroute (n8n niet verplicht), niet de bestaande veiligheidsbesluiten. Autonomie blijft het doel. QuantMetrics-pauze en projectgates blijven geldig tot expliciete gereviewde wijziging.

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

## Afrondingsplan — AE-V1 (WIP=1 binnen #6)

Owner gaf op 23 december opdracht het plan te maken en stap voor stap te beginnen. Dit is een voorstel voor een begrensd eerste werkpakket; geen toestemming voor starts, betaalde API, secrets, workflowactivatie, gatewijzigingen of merge. Doel blijft een autonome loop zonder n8n-afhankelijkheid. Leg bewijs in #6 vast; geen nieuw parallel issue of controller.

**Eerste timebox: maximaal 8 actieve uren totaal (voorstel, geen leveringsgarantie).** Uren voor checks, design, actieve review en correcties tellen mee; wachttijd en 24h-observatie worden apart gemeten. Bij harde blokkade niet opvullen; STOP en één klein owner-besluit. Een volgende timebox vereist expliciete begroting/akkoord; als een stap alleen een ontwerp oplevert, wordt uitvoering daarvan afzonderlijk begroot en blijft V1 onvoltooid. Geen E1/E2-sprint of PROP-01/QD-003-werk in dit pakket.

| Stap | Max. actief | Concrete deliverable en toegang | Acceptatie / stop |
| --- | ---: | --- | --- |
| 1. Baseline en incidentpreflight | 1 uur | Read-only: pinned main, Gate 2/N6, actuele Cursor Automations/PR-subscriptions/autofix, usage/on-demand, volledig runoverzicht, intake-enable, 2FA; uitsluitend geredigeerde bewijsstatus in #6 | Accountbewijs en providerincidentverklaring ontbreken = BLOCKED. Geen claim dat historische of terminale runs vrijgave betekenen. Owner verzamelt privé ontbrekende gegevens. |
| 2. Bestaande intake accepteren of blokkeren | 2 uur | Hergebruik QuantMetrics `.github/workflows/agent-cursor-intake.yml`, WORKPLAN/DECISION_LOG en issue #171. Maak een bewijs-matrix voor Gate 2 en alle AE-gates (o.a. N1, O1–O3, B1, N4, CAS/claim, providercontract, settlement). Geen nieuwe runtimeproef in deze timebox zonder aparte toestemming. | Per gate concrete bron, PASS/BLOCKED/NOT RUN en reviewer. Eventuele vervanging van architectuurspecifieke gate vereist apart gelijkwaardig bewijs/owner-besluit. Een gap, onverklaarde run of niet-aantoonbare budgetpreflight of per-taakbudget/manual-stop blijft BLOCKED. |
| 3. Exact-head Claude-review | 2 uur | Ontwerp één minimale Gate 3-job; bouw uitsluitend binnen resterende uren na onafhankelijke design-review en afzonderlijke owner-autorisatie op bestaande GitHub Actions, alleen na Gate 2 exit of afzonderlijke gereviewde governancewijziging. Claude Pro via officieel ondersteund abonnements-OAuth als kandidaat; exacte hoofd-SHA, beperkte rechten, geen code-write/commenttrigger, maximaal één review per task/head, artifact buiten head. | Eén review-artifact met gebonden taak en SHA, controle stale/malformed/conflict, geen head-mutatie. Geen betaalde API/extra-verbruik of secret/app-installatie zonder expliciete aparte toestemming; implementatie en eventuele merge/activatie zijn afzonderlijke owner-besluiten. Geen standaard auto-review workflow die drafts overslaat als bewijs van DoD. |
| 4. GPT verdict en correctiemodel | 2 uur | Hergebruik GitHub-readconnector om artifact/CI/PR te vergelijken; bestaand offline bewijscontrolevoorstel QM #176 eerst inspecteren, niet opnieuw bouwen. Eén beslisroute APPROVE→owner; REQUEST_CHANGES→begrensd voorstel; BLOCK/unknown→STOP. | Exact repo/issue/base/head, review/CI, scope, correctietelling, kosten en actor. Max 2 (strenger manifest wint); nog geen automatische repair tenzij technisch afgedwongen, gereviewd en owner-geautoriseerd mandaat. Geen PR-commenttrigger of nieuwe controller. |
| 5. End-to-end bewijs / evaluatie | 1 uur actieve begeleiding | Alleen als alle eerdere gates bewezen zijn en afzonderlijke kleine pilot met budget is goedgekeurd: één docs-only canary in doelrepo met bestaand CI, unieke nieuwe task/manifest en één geautoriseerde start; echte review, GPT-uitkomst en eventueel strikt begrensde correctie. | Geen pilot bij open N6 of andere gate; CI/review exacte head; run- en kostenreconciliatie bij afloop en na 24h; geen auto-merge. Owner accepteert expliciet; zonder aantoonbaar automatische route V1 niet af. Bij timeboxoverschrijding STOP. |

### Stap 1 — gestart, gerapporteerde meting 23 december

- AE-main `ada83c768376850736dec1a32d36f0cfdae7dd81` en QM-main `220b4e1997143d96cc85b15553aff490db166727` bij meting identiek aan bekende basis. PR #19 docs-only gemerged met eenmalige uitzondering, niet doorlopend.
- Owner bevestigde Claude Pro. [Officiële Claude Code Actions-documentatie](https://code.claude.com/docs/en/github-actions) beschrijft abonnementstoken; actuele toegang, usage/extra-kosten, repo-app en credential nog niet aangetoond. Geen token aangemaakt/opgevraagd.
- [N6/QD-003](https://github.com/roelofgootjesgit/QuantMetrics-Suite/issues/183#issuecomment-7926571755): één geautoriseerde run, twee onverwachte terminale runs; oorzaak open. [Cursor release-informatie](https://cursor.com/changelog/08-19-26) beschrijft automatische PR-follow-ups; hypothese, geen oorzaaksbewijs. Owner heeft automations/autofix nog niet gecontroleerd. Beoogde read-only dashboardinspectie via browser faalde (netwerkfout, URL-policyblok; geen workaround). Actuele accountstatus onbekend; niets gewijzigd.
- [QM #175](https://github.com/roelofgootjesgit/QuantMetrics-Suite/pull/175): huidige head `9e58699105c55e07d72d300c4c854e1949ea380f`, open/unmerged, CI-workflow success op deze head; eerdere [review](https://github.com/roelofgootjesgit/QuantMetrics-Suite/pull/175#pullrequestreview-6428889311) betreft `b386d0fc3a8bf1230df1dd4999168711e39cabb0`. Concrete read-only negatieve controle: **STALE REVIEW → BLOCK**. Niet opnieuw reviewen/herstellen/starten of mergen.
- [QM #176](https://github.com/roelofgootjesgit/QuantMetrics-Suite/pull/176): draft, head `2580b954c3a48b613c5d6c889c01792fc400c2de`, oudere base `8ebecde1a3e6007b4ff239a1b194daf19b7d0fdb`; CI-workflow success op head, geen onafhankelijke review gevonden. Bestaande offline snapshotvalidator blijft hergebruikkandidaat, niet vrijgegeven, geen productieprovenancebewijs. Geen nieuwe tests gedraaid.

### V1 beslispunt nu

Stap 1 **BLOCKED (gedeeltelijke repositorycheck voltooid)** totdat owner de private accountgegevens heeft aangeleverd of een ondersteunde read-only route beschikbaar is. Controleren: actieve/geschiedenis-automations en PR-subscriptions, Bugbot-autofix, huidige usage/on-demand en volledige runinventaris incl. incidenten, intake-enable, 2FA. Geen geheimen of private bedragen in openbare repo. Onbekend blijft BLOCKED; N6 alleen sluiten met bestaand vereist bewijs en gereviewd owner-besluit. De overige fases zijn voorwaardelijk, geen parallelle uitvoering. Zie [bewijs in #6](https://github.com/roelofgootjesgit/AgentEnsemble/issues/6#issuecomment-8010387731).

## Werkmodel en acceptatie

READY → BUILDING → TESTING → REVIEW → eventueel REPAIR (max. twee; daarna opnieuw TESTING en REVIEW) → APPROVED → MERGED (alleen owner). Iedere toestand kan BLOCKED worden. Deze toestanden zijn een voorstel voor een kleine cyclus, geen bewezen technische lock. Een review op oude SHA vervalt; ontbrekende CI is geen PASS.

Afzonderlijk geautoriseerde pilot is pas mogelijk na N6-afsluiting en alle toepasselijke gates. Acceptatie: één vooraf geautoriseerde taak; exacte repo/issue/base/head; correcte build, relevante runtime/tests en bestaande CI; onafhankelijke exacte-head Claude-review; maximaal twee afzonderlijk geautoriseerde correcties tenzij later technisch begrensd mandaat goedgekeurd; unieke traceerbare run-ID's; budgetpreflight en gereconcilieerde kosten; negatieve paden (dubbele/unknown start, retry, head drift, correctielimiet, budget) fail-closed; volledige runreconciliatie bij afloop én na 24 uur; geen auto-merge. Owner accepteert expliciet het eindbewijs voordat V1 als af wordt gemarkeerd.

## Veiligheidsbesluiten blijven

N6, O1/O2/O3, B1/replay, N1 (legacy-ID, immutable issue-ID, agent-ID uit ledger), N4, productie-CAS/claim, providercontract, evidenceherkomst, settlement, budget, runtime en afzonderlijke pilotautorisatie blijven van kracht. De routekeuze maakt geen gate automatisch niet van toepassing. Eventuele architectuurspecifieke vervanging vereist afzonderlijk gereviewd gelijkwaardig bewijs plus owner-besluit. Onverklaarde extra runs blokkeren alle cloudstarts, inclusief owner-click, Actions, n8n, API. Geen automatische retry/follow-up, geen onbekende kosten, WIP=1, on-demand uit, EUR 150/maand doel (geen hardcap). 2FA verifiëren/herstellen apart; geen secrets in repo, geen bredere MCP/OAuth. Lokale Cursor alleen na expliciet N6-scopebesluit en toepasselijke preflight.

QuantMetrics QD-003 blijft geparkeerd. Ook de PROP-01-manifest/Phase A/Gate 5/#104/design-review en overige gates uit AE-DECISION-002 blijven voor eventuele lokale onderzoeksroute gelden. Geen automatische hervatting of gatevrijgave. Importance Score (#13) blijft latere optie, geen reviewbypass.

## Historische besluiten en bewijs

[Vorige Autonomy First-routekaart](https://github.com/roelofgootjesgit/AgentEnsemble/blob/18aefb282d9144d31aa59385b2f39e28e7e614f5/docs/decision-autonomy-first.md) en [vorige STATUS](https://github.com/roelofgootjesgit/AgentEnsemble/blob/18aefb282d9144d31aa59385b2f39e28e7e614f5/STATUS.md) blijven als exacte historische bron beschikbaar. [PR #17](https://github.com/roelofgootjesgit/AgentEnsemble/pull/17) en [PR #18](https://github.com/roelofgootjesgit/AgentEnsemble/pull/18) behouden hun historie. De 62 tests, CAS 124/125, markers 126–130 en guard 131 blijven bewijs met hun oorspronkelijke grenzen, geen veilige productiedispatch. Deze PR meldt geen wijziging aan live workflows, credentials of incidentstatus.
