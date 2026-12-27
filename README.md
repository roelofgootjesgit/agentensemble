# AgentEnsemble

Eén opdracht vanuit GPT naar Cursor, tests en CI, risicogestuurde review volgens importance 1–5, maximaal twee gerichte correcties en een mergeklare PR voor de owner.

**Doelarchitectuur: GitHub-first, zonder verplichte n8n-afhankelijkheid.** De volledige automatische loop is nog niet operationeel bewezen. Geen implementatie- of startvrijgave door deze documentatie.

## Start hier

- [STATUS.md](STATUS.md) — actuele taak, blokkades en volgende stap.
- [Autonomy First / V1-routekaart](docs/decision-autonomy-first.md) — definitie van klaar, gap-analyse en acceptatie.
- [Werkwijze](docs/werkwijze.md) — rollen, handoff en review.
- [AGENTS.md](AGENTS.md) — bindende werkgrenzen.
- [Taaktemplate](templates/task.md) — minimale taakcontext.

GitHub bewaart issues, exacte SHA's, PR's en bewijs. De bestaande owner-only Cursor-intake en CI in QuantMetrics zijn hergebruikkandidaten, niet vrijgegeven. De huidige handmatige Claude-review blijft bruikbaar voor taken die onafhankelijke review vereisen; automatisering daarvan en correcties zijn nog te verifiëren.

## Behouden legacy

n8n-exports, scripts, dispatchregister, CAS-bewijs en tests blijven in de repository. Zie [dispatchregister](docs/dispatchregister.md) en de [historische n8n-instructies](https://github.com/roelofgootjesgit/AgentEnsemble/blob/18aefb282d9144d31aa59385b2f39e28e7e614f5/docs/werkwijze.md). Niet starten of importeren. De oude live POST-route is niet bewezen veilig.

Lokale regressies: Node.js 20+ en `node --test tests/*.test.js`. Dit is geen bewijs van CI, runtime of veilige dispatch. AE heeft volgens laatst gerapporteerde inventaris geen Actions-CI. Ontbrekende CI is geen PASS.
