# AgentEnsemble — instructies voor GPT, Cursor en Claude

- Start bij [STATUS.md](STATUS.md), lees alleen de actieve taak en zo nodig de [routekaart](docs/decision-autonomy-first.md). GitHub is de centrale context; herhaal geen oude chatgeschiedenis.
- Richting: GitHub-first, zonder n8n als verplichte schakel. Hergebruik bestaande voorzieningen; geen nieuwe stack of workflow zonder aantoonbare noodzaak en gereviewd owner-besluit.
- Eén actieve taak (WIP=1 accountbreed). Lees AGENTS.md en de gates van het doelproject. Gebruik [taaktemplate](templates/task.md) en [werkwijze](docs/werkwijze.md).
- GPT ontwerpt; Cursor bouwt/test; review volgt importance 1–5 in [de lean werkwijze v2](docs/werkwijze.md). 1–2 GPT/Cursor + relevante CI, 3 gerichte onafhankelijke review, 4 inhoudelijke onafhankelijke review, 5 volledige onafhankelijke validatie. Exacte SHA, maximaal twee correctierondes; alleen delta-hercontrole. Strenger taakcontract/gate wint; owner beslist over merge.
- Autonomie is het einddoel, geen huidige vrijgave. N6 blokkeert alle nieuwe cloudstarts, ook via owner-UI, Actions, n8n of API. Geen lokale AI-sessie zonder afzonderlijk gereviewde toestemming en preflight.
- Geen impliciete gatewijziging: bestaande incident-, dispatch-, claim-, budget-, runtime-, specifieke review-, project- en pilotgates gelden. Onbekend bewijs, head/base-drift, extra/unknown run, ontbrekende checks of kostenonzekerheid = STOP/BLOCKED. Geen automatische retry.
- Browser-first Claude-review blijft de bewezen handmatige route; betaalde API-review/triage alleen afzonderlijk geautoriseerd na budgetcontrole. Geen credentials of privégegevens publiceren; read-only MCP behouden, geen OAuth-verbreding.
- n8n-workflows, generator, tests en oude bewijsstukken blijven behouden, maar niet activeren, importeren of opnieuw bouwen. Als later een workflowwijziging apart wordt toegestaan, generator, tests en gegenereerde JSON samen wijzigen.
- Geen merge, betaalde actie, agentstart of productieactivatie zonder toepasselijke owner-autorisatie.
