# Agentensemble

Een gedeelde werkwijze voor softwareprojecten. Eén afgebakende opdracht, één review van de uiteindelijke commit en een menselijke mergebeslissing.

## Verdeling

- **Agentensemble** bevat herbruikbare instructies, taaktemplates en de n8n-reviewworkflow.
- **Het project** bevat de productcode, tests en eigen instructies in `AGENTS.md`.
- **n8n** voert de geconfigureerde review uit. Credentials blijven in n8n.
- **Cursor** gebruikt het taaktemplate en de projectcontext om te bouwen. De workflow start Cursor nog niet automatisch.

## Review uitvoeren

1. Importeer `n8n/agentensemble-review.json` in n8n. De workflow begint uitgeschakeld voor modelaanroepen.
2. Selecteer in de GitHub HTTP-nodes je GitHub-credential. Gebruik leesrechten voor reviews. Voor commentaar zijn ook schrijfrechten op issues nodig.
3. Selecteer in **Claude review** en, indien gewenst, **GPT triage** de bestaande Anthropic- en OpenAI-credentials.
4. Vul bij **Instellingen** de repository, het PR-nummer en de modelnamen in. Zet `review_enabled` alleen voor een bedoelde review op `true`. GPT wordt alleen aangeroepen als Claude problemen meldt en `gpt_triage` aan staat.
5. Start handmatig. Het resultaat staat bij **Resultaat**. Zet `publish_comment` alleen aan als het verslag op die PR mag worden geplaatst.

De workflow leest de projectinstructies op de basiscommit en alle beschikbare patches. Bij een gewijzigde head, ontbrekende patch, meer dan 100 bestanden of een te grote bundel stopt hij. Controleer of aanvullende projectspecifieke context nodig is en zet die bij `extra_context`. PR-inhoud gaat bij een ingeschakelde review naar de ingestelde modelproviders. Neem geen geheimen op in de context.

De review is adviserend. Er worden geen branches gemerged, regels gewijzigd of Cursor-runs gestart. De workflow bevat geen credentials. Modelaanroepen kunnen kosten veroorzaken. De teken- en uitvoerlimieten vormen geen harde geldlimiet.

## Werkwijze

Gebruik `templates/task.md` voor één samenhangende opdracht. Geef Cursor de opdracht en de relevante projectinstructies. Laat tests draaien en open een PR. De reviewworkflow gebruikt de PR-head als vaste referentie. GPT-triage is optioneel bij bevindingen. De eigenaar beslist over de merge en over het starten van betaalde runs.

## Controle

Met Node.js 20 of hoger voer je `node --test tests/*.test.js` uit. Deze tests gebruiken lokale voorbeeldgegevens en roepen geen externe diensten aan. Een echte n8n-import en credentialkoppeling moeten nog in je eigen omgeving worden getest.
