# Werkwijze voor Agentensemble

Houd wijzigingen klein en samenhangend. Gebruik één taak met doel, scope en acceptatiecriteria.

- Begin met [STATUS.md](STATUS.md) en alleen de daarin gelinkte actieve taak; hergebruik vastgelegde besluiten en lees extra context alleen indien nodig.
- Gebruik bij hervatten de vaste n8n-workflowlink en bestaande credentials zoals vastgelegd in STATUS.md. Controleer actuele toegang en nieuwste PR; maak geen nieuwe koppelingen vanwege een nieuw gesprek.
- Lees de projectinstructies van het doelproject voordat je werk uitvoert.
- Bouw en test binnen de afgesproken scope.
- Geef de reviewer de volledige diff en de exacte commit-SHA.
- Laat Claude de eindversie via de browser beoordelen; gebruik de API-route uitsluitend na afzonderlijke toestemming en budgetcontrole. Gebruik GPT-triage in chat; betaalde triage is afzonderlijke opt-in.
- Stop bij ontbrekende context, veranderde SHA, onduidelijke toestemming of onverwachte kosten.
- De eigenaar beslist over merges en toestemming voor betaalde runs.
- Plaats nooit credentials, privégesprekken of klantgegevens in deze repository.
- Lees docs/werkwijze.md voor de herbruikbare bouw- en reviewroute.
- Wijzig bij aanpassingen aan de gecombineerde workflow de generator, tests en gegenereerde JSON samen.
