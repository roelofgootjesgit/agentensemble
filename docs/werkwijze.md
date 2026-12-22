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
4. Gebruik de n8n-workflow hieronder voor Cursor. Browserreview is standaard; de oorspronkelijke API-reviewworkflow blijft beschikbaar als expliciet goedgekeurde fallback.

## n8n instellen

Importeer n8n/agentensemble-cursor-claude.json als nieuwe workflow. Deze is uitgeschakeld en start in de stand off. De bestaande workflows blijven intact.

Selecteer eenmaal de bestaande credentials in de betreffende HTTP-nodes.

| Nodes | Credential |
| --- | --- |
| Lees basis, Lees AGENTS basis, Lees issue, Lees PR, Lees AGENTS, Lees bestanden, Herlees PR, Herlees eindhead | GitHub, met leesrechten voor de doelrepo |
| Plaats commentaar | GitHub, met recht om PR-conversatiecommentaar te plaatsen |
| Start Cursor, Lees Cursor agent, Lees Cursor run, Lees runlijst initieel, Lees runlijst eind, Controleer laatste Cursor-agent | De bestaande Cursor Custom Auth-credential voor api.cursor.com |
| Claude review | Anthropic API-credential |

Credentials horen uitsluitend in n8n. Controleer bij Custom Auth dat alleen de bedoelde Cursor-authenticatie wordt gebruikt. Plak geen sleutel in een workflow, issue of repository. Als een credential ontbreekt, configureer die via het n8n-credentials-scherm. De workflow bevat geen credentials of accountgegevens.

## Draaien

Open Instellingen en vul repository en issue_number in. Voor Goudkompas zijn dat roelofgootjesgit/goldbump en 1. De standaardwaarde van mode is off. **Start is in de dispatchregister-conceptversie geblokkeerd:** de productieadapter voor een atomische claim is nog niet gevalideerd. Zie [dispatchregister](dispatchregister.md).

| mode | Gedrag |
| --- | --- |
| off | Geen externe aanroepen. Geschikt voor een eerste controle van de import. |
| start | BLOCKED vóór externe aanroepen in deze export; geen Cursor-POST-node. |
| ledger_probe | Geïsoleerde fictieve Data Table-proef; geen GitHub-, Cursor- of modelnodes. Vereist gedeelde UTC-vuurtijd, stateJson en onafhankelijke readback. Geen productiestart. |
| status | Leest de bestaande agent en de vastgelegde, oorspronkelijk geautoriseerde `expected_run_id`. Start geen Cursor-run of Claude-review. |
| review | Leest de bestaande agent en de vastgelegde, oorspronkelijk geautoriseerde `expected_run_id`. Geeft de gevonden PR door voor browserreview; alleen bij expliciete `review_enabled=true` en geslaagde controles volgt een betaalde API-review. |

Review_enabled bepaalt of Claude wordt aangeroepen. Publish_comment bepaalt of het adviserende verslag op GitHub wordt geplaatst. Beide staan standaard uit, ook bij start en review. Activeer review_enabled alleen voor één expliciet geautoriseerde betaalde API-review; publish_comment is een aparte keuze. Het model staat standaard op claude-sonnet-4-6 en kan worden aangepast aan een beschikbaar Anthropic API-model.

Start handmatig in n8n. De workflow controleert maximaal 30 keer met ongeveer 20 seconden tussenruimte. Een actieve run kan daarna doorlopen. Gebruik status met de oorspronkelijke run-ID om te kijken zonder een nieuwe run te starten. Neem die ID onmiddellijk over uit het eerste succesvolle startantwoord en bewaar hem in het taakissue; kies niet de laatste run uit de API. Een ontbrekende PR, foutstatus of gewijzigde agent stopt de automatische overdracht. Gebruik na controle zo nodig review voor de bestaande run of de losse reviewworkflow voor een bekende PR.

Historisch: de agent-ID wordt uit repository en issuenummer afgeleid. Een herhaalde start gebruikt dezelfde ID. Een conflict of onduidelijke netwerkfout vraagt eerst controle van de bestaande agent. De workflow herhaalt de startaanroep niet automatisch. Dit is geen duurzaam bewijs van maximaal één start; de startpoort blijft geblokkeerd.

## Runreconciliatie (offline geteste workflowversie)

De eerste start moet een expliciet bij de doelagent behorend run-ID teruggeven. Een onduidelijk antwoord is een incident; niet opnieuw starten. Bij status en review is de oorspronkelijk geautoriseerde `expected_run_id` verplicht. Na identificatie en na het stoppen van de poll-lus wordt GET /v1/agents/{id}/runs uitgevoerd met de bestaande Cursor-credential. Alleen één volledige lijst met exact de verwachte run en agent, een bekende status en geen vervolgcursor passeert. Een lege lijst, extra run, fout of onvolledige pagina blokkeert de handmatige én betaalde reviewoverdracht; bij afwijkende status in de eindcontrole eveneens. Paginering wordt in deze versie bewust niet afgehandeld: een vervolgcursor is STOP, nooit bewijs van volledigheid. De twee extra QD-003-runs zijn offline als regressiefixture opgenomen.

Deze controle detecteert onverwachte runs op de controlemomenten; zij verhindert geen autonome provider-follow-ups tussen of na de controles, creëert geen duurzaam dispatchregister en stopt geen externe run. Er is nog geen live import of pilot uitgevoerd. Bewaar de run-ID buiten de workflow; controleer accountinventaris, autorisatie, budget en projectspecifieke gates vóór elke start. QD-003 N6 blijft afzonderlijk BLOCKED.

## Browser-first review (standaard)

Owner-besluit 21 december 2026: gebruik GPT en Claude in chat/browser binnen het bestaande abonnement of inbegrepen gebruik; geen betaalde API-review als standaard. Eventueel extra verbruik moet uit blijven. Geen garantie dat abonnement of gebruik onbeperkt is.

1. GPT stelt één taak op met doel, scope, acceptatiecriteria, beknopte context en exacte basis-SHA. Gebruik bestaande projectdocumenten; stuur geen volledige chatgeschiedenis of masterbundel standaard mee.
2. Bij high-impact: onafhankelijke Claude-design-review vóór Cursor. GPT geeft de exacte PR-head, base, volledige relevante diff, instructies en taak via Claude-webchat. Voeg alleen aanvullende context toe als de reviewer die nodig heeft.
3. Na owner-autorisatie en budget-/actieve-runcontrole: Cursor via n8n met review_enabled=false en publish_comment=false. Dezelfde bestaande agentworkflow blijft bruikbaar; geen herbouw.
4. GPT verifieert de unieke PR en actuele head/base en legt de volledige relevante diff en testbewijs aan Claude-webchat voor. Claude geeft APPROVE / REQUEST_CHANGES / BLOCK met concrete bevindingen en de exacte SHA. Bewaar dit advies inclusief bron (Claude-webchat, model indien zichtbaar, datum en exacte SHA). GPT controleert opnieuw de head en basis vóór registratie; geen verzonnen of stilzwijgend aangepast reviewoordeel. Plak geen geheimen of klant-/privédata. Als Claude niet bereikbaar is, stop of vraag toestemming voor fallback.
5. Owner bepaalt merge. Elke nieuwe head vereist herreview; een oude review is geen gate. Volg strengere projectregels, onder andere QuantMetrics pinned-base- en high-impact-gates. Geen auto-merge, repair of retry.

API-fallback: uitsluitend met toestemming voor één specifieke review, geverifieerd budget en PR-head. Opt-in review_enabled=true, gpt_triage=false tenzij apart toegestaan; publicatie alleen indien bedoeld. Na afloop terug naar false/mode off. Geen automatische retry bij parserfout; hergebruik alleen werkelijk beschikbare, eenduidige output van dezelfde uitvoering, met SHA-verificatie. Houd gebruik bij; werk met kleine taken en stop bij kostenonzekerheid. Browserreview vervangt niet de onafhankelijke kwaliteitsgate.

## Review en afronding (API-fallback)

- De workflow controleert of de laatste Cursor-run overeenkomt, of precies één passende PR is gevonden en of de PR naar main wijst vanuit de verwachte branch in dezelfde repository.
- Claude krijgt de projectinstructies op de PR-basis, de oorspronkelijke taakcontext en alle opgehaalde patches. De workflow stopt bij ontbrekende of onvolledige patches, meer dan 100 gewijzigde bestanden of overschrijding van de ingestelde bundellimiet.
- De PR-head en basis worden vlak voor en na de review opnieuw vergeleken. Bij wijziging wordt het verslag niet gepubliceerd.
- Claude geeft APPROVE, REQUEST_CHANGES of BLOCK met bevindingen. Dit is een adviserend verslag, geen formele GitHub-goedkeuring. De eigenaar beslist over merge.
- Bij bevindingen past Cursor de bestaande PR aan. Dit gebeurt in deze versie handmatig. Controleer daarna de nieuwe head via browserreview, of uitsluitend met toestemming via de API-fallback. Er is geen automatische herstel- of mergelus.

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
