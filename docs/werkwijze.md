# AgentEnsemble — herbruikbare GitHub-first werkwijze

**Doelroute, nog niet volledig operationeel.** [STATUS](../STATUS.md) en [V1-routekaart](decision-autonomy-first.md) bepalen de huidige blokkades. Geen startautorisatie door dit document.

## Eén taak en één overdrachtspakket

1. GPT legt doel, scope, risico, immutable repository-/issue-ID, base-SHA, toegestane bestanden, runtime, testcommando's, proof tier en uitsluitingen vast in het taakissue ([template](../templates/task.md)). Geen complete chatgeschiedenis. Lees de AGENTS.md van het doelproject; strenger contract wint.
2. High-impact vereist onafhankelijke design-review vooraf. Owner geeft de specifieke toepassing, werkvorm en eventueel financieel mandaat vrij. Controleer alle dispatch-, project-, incident-, runtime-, 2FA-, runinventaris- en budgetgates. Dichte gate = BLOCKED.
3. Cursor bouwt na geldige vrijgave op taskbranch. De bestaande QuantMetrics-intake is kandidaat, geen starttoestemming; geen cloudstart zolang N6 open is. Lokale AI alleen na afzonderlijke toestemming en preflight.
4. Geef de reviewer de juiste PR, immutable taakidentiteit, exacte base/head, volledige diff, relevante instructies en echte test-/CI-resultaten. Ontbrekende of onvolledige diff, onduidelijke identiteit, extra run of drift = STOP.
5. Claude geeft APPROVE / REQUEST_CHANGES / BLOCK op exact dezelfde SHA. Leg bron, verdict, tijdstip en bevindingen vast; hercontroleer base/head vóór registratie. Browser-first blijft de bewezen handmatige route. Automatische overdracht en terugkoppeling zijn nog niet gevalideerd; geen betaalde API-fallback zonder aparte toestemming en budgetcontrole.
6. GPT verwerkt bevindingen. Maximaal twee correcties, alleen met toepasselijke expliciete autorisatie; niet automatisch opnieuw starten of retryen. Nieuwe head vereist relevante CI en eindreview; oude APPROVE telt niet.
7. Owner beslist over merge. Geen automatische merge/deployment. Bewaar uren, run-ID's, kostenstatus en bewijs in GitHub; stop bij incident/kostenonzekerheid.

## Kosten, veiligheid en bewijs

WIP=1 accountbreed. Budgetdoel EUR 150/maand, on-demand uit, actuele private allowance en verplichtingen controleren vóór betaalde actie; geen hardcap-claim. Geen geheimen of persoonsgegevens in GitHub, geen onnodige credentialrechten. Geen N6/gatebypass via lokale of andere routes.

AE offline regressies: Node.js 20+, `node --test tests/*.test.js`; geen CI- of dispatchbewijs. Bestaande QuantMetrics CI inclusief path-policy is niet hetzelfde als toepasselijke module-CI (QD-003 CPython 3.13 blijft verplicht). Exacte head-checks vereist; ontbrekende CI geen PASS.

## Historisch n8n-handboek

De [volledige vroegere werkwijze](https://github.com/roelofgootjesgit/AgentEnsemble/blob/18aefb282d9144d31aa59385b2f39e28e7e614f5/docs/werkwijze.md) bevat inrichting, modes, credentialgrenzen, polling, reviewparser, Goudkompas-pilot en bewijsbeperkingen. Alleen lezen voor audit of apart geautoriseerd onderhoud; geen operationele setupinstructie voor V1. De [dispatchregisterdocumentatie](dispatchregister.md), generator, workflows en tests blijven behouden. Niet importeren, starten of activeren; oude live POST-route is niet door V2 beveiligd.
