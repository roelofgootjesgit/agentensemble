# Agentensemble

Een gedeelde werkwijze voor softwareprojecten. Eén afgebakende opdracht, één onafhankelijke browserreview van de uiteindelijke commit en een menselijke mergebeslissing. Betaalde API-review is een expliciet geautoriseerde fallback, niet de standaard.

## Verdeling

- **Agentensemble** bevat herbruikbare instructies, taaktemplates en de n8n-reviewworkflow.
- **Het project** bevat de productcode, tests en eigen instructies in `AGENTS.md`.
- **n8n** voert de geconfigureerde review uit. Credentials blijven in n8n.
- **Cursor** gebruikt de taak en projectcontext om te bouwen. De nieuwe n8n-workflow kan Cursor starten en na een geslaagde run de PR aan Claude overdragen.

Lees [de volledige werkwijze](docs/werkwijze.md) voor de inrichting, kosten, contextoverdracht en beperkingen.

## Cursor en Claude samen

Importeer n8n/agentensemble-cursor-claude.json als nieuwe workflow. De standaardstand is off. Selecteer de bestaande credentials in n8n en vul de doelrepo en het issuenummer in bij Instellingen. In deze conceptversie is start technisch geblokkeerd totdat een productieadapter voor het [dispatchregister](docs/dispatchregister.md) is gevalideerd. De live workflow is niet gewijzigd. Laat review_enabled en publish_comment standaard false; de PR wordt doorgegeven voor handmatige browserreview. Status en review vereisen de oorspronkelijke `expected_run_id`; de workflow controleert de volledige opgevraagde runlijst vóór reviewoverdracht en blokkeert onverwachte runs of onvolledige antwoorden. Zie de volledige werkwijze voor beperkingen.

## API-review uitvoeren (optionele fallback)

1. Importeer `n8n/agentensemble-review.json` in n8n. De workflow begint uitgeschakeld voor modelaanroepen.
2. Selecteer in de GitHub HTTP-nodes je GitHub-credential. Gebruik leesrechten voor reviews. Voor commentaar zijn ook schrijfrechten op issues nodig.
3. Selecteer in **Claude review** en, indien gewenst, **GPT triage** de bestaande Anthropic- en OpenAI-credentials.
4. Vul bij **Instellingen** de repository, het PR-nummer en het Claude-model in. Zet `review_enabled` alleen voor een bedoelde review op `true`. Laat `gpt_triage` standaard op `false`; vul pas een GPT-model in en zet `gpt_triage` op `true` na afzonderlijke toestemming en budgetcontrole. GPT wordt dan alleen aangeroepen als Claude problemen meldt.
5. Start handmatig. Het resultaat staat bij **Resultaat**. Zet `publish_comment` alleen aan als het verslag op die PR mag worden geplaatst.

De workflow leest de projectinstructies op de basiscommit en alle beschikbare patches. Bij een gewijzigde head, ontbrekende patch, meer dan 100 bestanden of een te grote bundel stopt hij. Controleer of aanvullende projectspecifieke context nodig is en zet die bij `extra_context`. PR-inhoud gaat bij een ingeschakelde review naar de ingestelde modelproviders. Neem geen geheimen op in de context.

De review is adviserend. Er worden geen branches gemerged, regels gewijzigd of Cursor-runs gestart. De workflow bevat geen credentials. Modelaanroepen kunnen kosten veroorzaken. De teken- en uitvoerlimieten vormen geen harde geldlimiet.

## Werkwijze

Gebruik `templates/task.md` voor één samenhangende opdracht. Leg de taak vast in een GitHub-issue en de projectinstructies in AGENTS.md. De gecombineerde workflow kan de bouw uitvoeren; Claude-review verloopt standaard via de browser. Zie de [browser-first procedure](docs/werkwijze.md#browser-first-review-standaard). Voor losse PR's en optionele GPT-triage blijft de bestaande reviewworkflow beschikbaar. De eigenaar beslist over de merge en over het starten van betaalde runs.

## Controle

Met Node.js 20 of hoger voer je `node --test tests/*.test.js` uit. De gecombineerde workflow bouw je opnieuw met `node scripts/build-cursor-workflow.js`. De CAS-proefclassificatie staat in `scripts/cas-probe.js`. De tests gebruiken lokale voorbeeldgegevens en roepen geen externe diensten aan. Een n8n Cloud-import, een uitgeschakelde uitvoering en de Goudkompas-pilot zijn gecontroleerd. De pilot gebruikte bestaande credentials en vereiste herstel van twee koppelingsfouten. Zie de werkwijze voor de beperkingen en de handmatige herreview.
