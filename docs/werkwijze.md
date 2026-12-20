# Agentensemble voor nieuwe projecten

## Doel en rollen

Agentensemble bewaart de herbruikbare werkwijze. Ieder product blijft in zijn eigen repository. Zo kunnen nieuwe projecten dezelfde bouw- en reviewroute gebruiken zonder afhankelijk te worden van QuantMetrics.

| Rol | Verantwoordelijkheid |
| --- | --- |
| GPT / opdrachtgever | Maakt een afgebakende taak met acceptatiecriteria en relevante context. GPT-triage kan bij onopgeloste bevindingen apart worden ingezet. |
| Cursor | Leest de taak en projectinstructies, bouwt op een nieuwe branch, test en opent een PR. |
| Claude | Beoordeelt de volledige beschikbare diff tegen de taak en projectinstructies op de vastgelegde PR-head. |
| n8n | Verbindt de diensten, bewaakt runstatus en commitidentiteit en kan het reviewverslag op GitHub plaatsen. |
| Eigenaar | Bepaalt budget en toestemming voor betaalde runs en beslist over de merge. |

Een ChatGPT-projectgesprek wordt niet automatisch meegestuurd naar Cursor of Claude. Leg beslissingen, scope en acceptatiecriteria vast in het issue en in de projectinstructies. Geef beide modellen dezelfde relevante context via de workflow. Neem geen sleutels, privégesprekken of klantgegevens op.

## Een nieuw project voorbereiden

1. Maak een afzonderlijke GitHub-repository met een basisbranch main en een beknopt AGENTS.md. Leg hierin de projectgrenzen en testcommando's vast.
2. Maak één issue met het doel, toegestane bestanden, uitgesloten acties, acceptatiecriteria en testgegevens. Gebruik een nieuw issue voor een nieuwe zelfstandige taak.
3. Controleer of Cursor toegang heeft tot de gekozen repository en of de eigenaar het budget en de uitvoering toestaat.
4. Gebruik de n8n-workflow hieronder. De oorspronkelijke reviewworkflow blijft beschikbaar voor losse PR's en eventuele GPT-triage.

## n8n instellen

Importeer n8n/agentensemble-cursor-claude.json als nieuwe workflow. Deze is uitgeschakeld en start in de stand off. De bestaande workflows blijven intact.

Selecteer eenmaal de bestaande credentials in de betreffende HTTP-nodes.

| Nodes | Credential |
| --- | --- |
| Lees basis, Lees AGENTS basis, Lees issue, Lees PR, Lees AGENTS, Lees bestanden, Herlees PR, Herlees eindhead | GitHub, met leesrechten voor de doelrepo |
| Plaats commentaar | GitHub, met recht om PR-conversatiecommentaar te plaatsen |
| Start Cursor, Lees Cursor agent, Lees Cursor run, Controleer laatste Cursor-agent | De bestaande Cursor Custom Auth-credential voor api.cursor.com |
| Claude review | Anthropic API-credential |

Credentials horen uitsluitend in n8n. Controleer bij Custom Auth dat alleen de bedoelde Cursor-authenticatie wordt gebruikt. Plak geen sleutel in een workflow, issue of repository. Als een credential ontbreekt, configureer die via het n8n-credentials-scherm. De workflow bevat geen credentials of accountgegevens.

## Draaien

Open Instellingen en vul repository en issue_number in. Voor Goudkompas zijn dat roelofgootjesgit/goldbump en 1. De standaardwaarde van mode is off. De eigenaar zet mode alleen voor een bedoelde uitvoering op start.

| mode | Gedrag |
| --- | --- |
| off | Geen externe aanroepen. Geschikt voor een eerste controle van de import. |
| start | Leest main, AGENTS.md en het open issue. Start één Cursor-agent op de vastgelegde basiscommit. Cursor krijgt opdracht een branch en PR te maken. Na FINISHED kan Claude de gekoppelde PR reviewen. |
| status | Leest de bestaande agent en diens laatste run. Start geen Cursor-run of Claude-review. |
| review | Leest de bestaande agent en diens laatste run en reviewt de gevonden PR opnieuw wanneer alle controles slagen. Dit kan opnieuw modelkosten veroorzaken. |

Review_enabled bepaalt of Claude wordt aangeroepen. Publish_comment bepaalt of het adviserende verslag op GitHub wordt geplaatst. Beide staan standaard aan voor start en review. Zet ze uit als dat niet de bedoeling is. Het model staat standaard op claude-sonnet-4-6 en kan worden aangepast aan een beschikbaar Anthropic API-model.

Start handmatig in n8n. De workflow controleert maximaal 30 keer met ongeveer 20 seconden tussenruimte. Een actieve run kan daarna doorlopen. Gebruik status om te kijken zonder een nieuwe run te starten. Een ontbrekende PR, foutstatus of gewijzigde agent stopt de automatische overdracht. Gebruik na controle zo nodig review voor de bestaande run of de losse reviewworkflow voor een bekende PR.

De agent-ID wordt uit repository en issuenummer afgeleid. Een herhaalde start gebruikt dezelfde ID. Een conflict of onduidelijke netwerkfout vraagt eerst controle van de bestaande agent. De workflow herhaalt de startaanroep niet automatisch. Dit beperkt dubbele starts zolang de API de aangeleverde ID accepteert en bewaart.

## Review en afronding

- De workflow controleert of de laatste Cursor-run overeenkomt, of precies één passende PR is gevonden en of de PR naar main wijst vanuit de verwachte branch in dezelfde repository.
- Claude krijgt de projectinstructies op de PR-basis, de oorspronkelijke taakcontext en alle opgehaalde patches. De workflow stopt bij ontbrekende of onvolledige patches, meer dan 100 gewijzigde bestanden of overschrijding van de ingestelde bundellimiet.
- De PR-head en basis worden vlak voor en na de review opnieuw vergeleken. Bij wijziging wordt het verslag niet gepubliceerd.
- Claude geeft APPROVE, REQUEST_CHANGES of BLOCK met bevindingen. Dit is een adviserend verslag, geen formele GitHub-goedkeuring. De eigenaar beslist over merge.
- Bij bevindingen past Cursor de bestaande PR aan. Dit gebeurt in deze versie handmatig. Controleer daarna de nieuwe head met mode review of de losse reviewworkflow. Er is geen automatische herstel- of mergelus.

## Kosten en veiligheid

Cursor en Claude kunnen afzonderlijk kosten veroorzaken. Neem niet aan dat API-gebruik binnen een abonnement valt. Controleer de actuele voorwaarden, gebruiksgegevens en eventuele limieten bij beide aanbieders vóór een start. Deze workflow legt geen harde geldlimiet per run op.

Een grove raming gebruikt voor ieder model de verwachte input- en outputtokens maal de toepasselijke tarieven. Tel eventuele cachetarieven en andere gebruiksposten apart mee. Bekijk na afloop de beschikbare gebruiksgegevens en de facturatie. Een token- of tekenlimiet is geen gegarandeerd kostenplafond.

Gebruik alleen vertrouwde issues en repositories. Code, issues en patches worden voor de ingeschakelde stappen naar de betrokken modelprovider gestuurd. Let ook op n8n-executielogs en bewaartermijnen. De instructies aan Cursor zijn werkafspraken en vormen geen technische sandbox. Beperk GitHub- en Cursor-toegang tot de benodigde repositories. De workflow mergeert of deployt niet zelf.

## Verificatie en beperkingen

Met Node.js 20 of hoger kun je de workflow opnieuw opbouwen met `node scripts/build-cursor-workflow.js` en de lokale controles uitvoeren met `node --test tests/*.test.js`. De generator gebruikt de bestaande reviewworkflow als bron. Bewerk bij wijzigingen de generator en controleer de gegenereerde JSON in dezelfde PR.

De lokale tests controleren configuratie, identiteit, statusovergangen en foutpaden. De workflow is in n8n Cloud geïmporteerd en in stand off uitgevoerd. De Goudkompas-pilot is met bestaande credentials uitgevoerd. Cursor voltooide de run en op [PR 2](https://github.com/roelofgootjesgit/goldbump/pull/2) is een [Claude-verslag](https://github.com/roelofgootjesgit/goldbump/pull/2#issuecomment-7887076401) gepubliceerd voor de beoordeelde commit.

Tijdens de pilot herkende de eerste PR-controle de geldige link niet. De controle gebruikt nu een strikte GitHub-linkvergelijking zonder afhankelijkheid van een URL-global. Claude gaf toelichting gevolgd door een geldig JSON-codeblok. De parser accepteert nu ook die vorm en blijft de volledigheid en het schema controleren. De bestaande Claude-respons is voor publicatie hergebruikt met een controle op dezelfde head en basis. De tijdelijke pin is daarna verwijderd.

De volledige route bevat geen automatische herstel- of mergelus. Bij nieuwe wijzigingen is een nieuwe review nodig. Een modeloordeel blijft adviserend en geeft geen formele GitHub-goedkeuring. Bewaak kosten bij de providers en controleer actuele limieten.

## Eerste toepassing

Het afzonderlijke project Goudkompas staat in roelofgootjesgit/goldbump. Issue 1 bevat de opdracht en vaste fictieve testdata. PR 2 bevat de eerste versie en is niet automatisch gemerged. De n8n-kopie is na de proef teruggezet op off. De herbruikbare export bevat geen credentials.

## Referenties

- [Cursor Cloud Agents API](https://cursor.com/docs/cloud-agent/api/endpoints), versie 1, met agent- en runstatus via api.cursor.com.
- [n8n HTTP Request](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.httprequest/) en [credentials](https://docs.n8n.io/integrations/builtin/credentials/httprequest/).
- [Claude API-model-ID's](https://platform.claude.com/docs/en/about-claude/models/model-ids-and-versions).
