const test = require('node:test');
const assert = require('node:assert/strict');
const workflow = require('../n8n/agentensemble-cursor-claude.json');
const {agentIdFor, legacyAgentIdFor} = require('../scripts/dispatch-ledger-state');
const nodes = new Map(workflow.nodes.map(n => [n.name, n]));
const config = {
  mode: 'start', repository: 'roelofgootjesgit/goldbump', issue_number: 1,
  repository_id: 99, issue_id: 11,
  stored_agent_id: agentIdFor({repositoryId:99, issueId:11}),
  review_enabled: true, publish_comment: true, claude_model: 'claude-sonnet-4-6',
  max_diff_chars: 80000, max_output_tokens: 2000,
};
function run(name, input, context = {}, index = 0, execution = { id: 'exec-fixture-1' }) {
  const get = name => {
    if (!(name in context)) throw new Error('Missing fixture ' + name);
    const item = { json: context[name] };
    return { first: () => item, all: () => [item] };
  };
  const inputItems = Array.isArray(input) ? input.map(json => ({ json })) : [{ json: input }];
  const fn = new Function('$input', '$', '$runIndex', 'require', 'Buffer', 'URL', '$execution', nodes.get(name).parameters.jsCode);
  return fn({ first: () => inputItems[0], all: () => inputItems }, get, index, require, Buffer, undefined, execution)[0].json;
}
const futureFireAt = () => new Date(Date.now() + 60_000).toISOString();
const probeState = JSON.stringify({schema:1,activeKey:null,claims:[]});
test('workflow is inactive, has unique nodes and has no embedded credentials', () => {
  assert.equal(workflow.active, false);
  assert.equal(nodes.size, workflow.nodes.length);
  for (const n of workflow.nodes) {
    assert.equal(n.credentials, undefined);
    if (n.type.endsWith('.code')) assert.doesNotThrow(() => new Function(n.parameters.jsCode), n.name);
  }
  for (const c of Object.values(workflow.connections))
    for (const output of c.main) for (const edge of output) assert.ok(nodes.has(edge.node));
});
test('off makes no API path and invalid settings fail', () => {
  assert.deepEqual(run('Controleer opdracht', { mode: 'off' }), { mode: 'off' });
  assert.equal(workflow.connections['Actie aan'].main[1][0].node, 'Uitgeschakeld');
  assert.throws(() => run('Controleer opdracht', { ...config, mode:'status', repository: 'https://evil.example' }));
  assert.throws(() => run('Controleer opdracht', { ...config, mode:'status', issue_number: 0 }));
});
test('same issue has the same agent ID, different issue has another', () => {
  const statusConfig = {...config, mode:'status', expected_run_id:'run-d3bf2ff3-868d-4493-926e-6dea06bb8617'};
  const a = run('Controleer opdracht', statusConfig);
  assert.equal(a.agentId, config.stored_agent_id);
  assert.equal(a.agentId, run('Controleer opdracht', { ...statusConfig, repository: config.repository.toUpperCase() }).agentId);
  const otherId = agentIdFor({repositoryId:99, issueId:12});
  assert.notEqual(a.agentId, otherId);
  assert.equal(run('Controleer opdracht', { ...statusConfig, issue_id: 12, stored_agent_id: otherId }).agentId, otherId);
});
test('N1 status and review use stored V2 agentId; legacy only for verified historical records', () => {
  const statusConfig = {...config, mode:'status', expected_run_id:'run-d3bf2ff3-868d-4493-926e-6dea06bb8617'};
  assert.throws(() => run('Controleer opdracht', { ...statusConfig, stored_agent_id: '' }), /BLOCKED/);
  assert.throws(() => run('Controleer opdracht', { ...statusConfig, stored_agent_id: undefined }), /BLOCKED/);
  const legacy = legacyAgentIdFor({repository: config.repository, issueNumber: config.issue_number});
  assert.notEqual(legacy, config.stored_agent_id);
  assert.throws(() => run('Controleer opdracht', { ...statusConfig, stored_agent_id: legacy }), /BLOCKED/);
  assert.throws(() => run('Controleer opdracht', { ...statusConfig, stored_agent_id: legacy,
    legacy_historical_record: true }), /historisch/);
  const historical = run('Controleer opdracht', { ...statusConfig, stored_agent_id: legacy,
    historical_agent_id: legacy, legacy_historical_record: true, legacy_verified: true });
  assert.equal(historical.agentId, legacy);
});
test('task includes pinned base, project instructions and full issue', () => {
  const context = {
    'Controleer opdracht': { ...config, agentId: 'bc-test' },
    'Lees basis': { sha: 'a'.repeat(40) },
    'Lees AGENTS basis': { encoding: 'base64', content: Buffer.from('Lees de tests.').toString('base64') },
  };
  const issue = { number: 1, state: 'open', title: 'Demo', body: 'Bouw een pagina.' };
  const task = run('Bereid opdracht', issue, context);
  assert.equal(task.baseSha, 'a'.repeat(40));
  assert.match(task.prompt, /Lees de tests/);
  assert.match(task.prompt, /Bouw een pagina/);
  const handoff = run('Koppel PR-review', { pr_number: 12, pr_branch: 'cursor/demo' }, {
    'Controleer opdracht': config, 'Bereid opdracht': task,
  });
  assert.ok(handoff.extra_context.includes(task.prompt));
  assert.throws(() => run('Bereid opdracht', { ...issue, state: 'closed' }, context));
  assert.throws(() => run('Bereid opdracht', { ...issue, pull_request: {} }, context));
});
test('run identity and terminal states are checked', () => {
  const ids = { agentId: 'bc-test', runId: 'run-test' };
  const context = { 'Cursor run kiezen': ids };
  assert.equal(run('Cursor status', { ...ids, id: ids.runId, status: 'RUNNING' }, context).keepPolling, true);
  assert.equal(run('Cursor status', { ...ids, id: ids.runId, status: 'RUNNING' }, context, 29).keepPolling, false);
  assert.equal(run('Cursor status', { ...ids, id: ids.runId, status: 'CANCELLED' }, context).active, false);
  assert.throws(() => run('Cursor status', { id: 'other', agentId: ids.agentId, status: 'FINISHED' }, context));
  assert.throws(() => run('Cursor status', { id: ids.runId, agentId: ids.agentId, status: 'UNKNOWN' }, context));
});
test('review requires one matching PR, a finished run and explicit review mode or start', () => {
  const context = { 'Controleer opdracht': config };
  const branch = { branch: 'cursor/demo', prUrl: 'https://github.com/roelofgootjesgit/goldbump/pull/12' };
  const result = run('Cursor resultaat', { status: 'FINISHED', branches: [branch] }, context);
  assert.equal(result.readyForReview, true);
  assert.equal(result.pr_number, 12);
  assert.equal(run('Cursor resultaat', { status: 'CANCELLED', branches: [branch] }, context).readyForReview, false);
  assert.equal(run('Cursor resultaat', { status: 'FINISHED', branches: [{ ...branch, prUrl: 'https://github.com/other/repo/pull/12' }] }, context).readyForReview, false);
  assert.equal(run('Cursor resultaat', { status: 'FINISHED', branches: [branch] }, { 'Controleer opdracht': { ...config, mode: 'status' } }).readyForReview, false);
});
test('review stops on changed agent, wrong base or incomplete patch', () => {
  assert.throws(() => run('Controleer Cursor-koppeling', { id: 'bc-test', latestRunId: 'other' },
    { 'Cursor run kiezen': { agentId: 'bc-test', runId: 'run-test' } }));
  const pr = { state: 'open', head: { sha: 'a'.repeat(40), ref: 'cursor/demo', repo: { full_name: config.repository } },
    base: { sha: 'b'.repeat(40), ref: 'main', repo: { full_name: config.repository } }, changed_files: 1 };
  const context = { 'Koppel PR-review': { repository: config.repository, pr_branch: 'cursor/demo' } };
  assert.equal(run('Controleer PR', pr, context).state, 'open');
  assert.throws(() => run('Controleer PR', { ...pr, head: { ...pr.head, ref: 'main' } }, context));
  assert.throws(() => run('Maak bundel', [{ filename: 'app.js', additions: 2, deletions: 0, patch: '@@\\n+one' }], {
    'Controleer PR': pr, 'Controleer instellingen': { ...config, pr_number: 12 },
    'Lees AGENTS': { encoding: 'base64', content: Buffer.from('Rules').toString('base64') },
  }));
});
test('Claude parser accepts a complete JSON fence and rejects truncated output', () => {
  const fence = String.fromCharCode(96).repeat(3);
  const response = { stop_reason: 'end_turn', content: [{ type: 'text',
    text: fence + 'json' + String.fromCharCode(10) + JSON.stringify({ verdict: 'APPROVE', findings: [] }) +
      String.fromCharCode(10) + fence }] };
  assert.equal(run('Claude oordeel', response).verdict, 'APPROVE');
  assert.throws(() => run('Claude oordeel', { ...response, stop_reason: 'max_tokens' }));
});

test('PR-link works without a URL global and rejects noncanonical links', () => {
  const context = { 'Controleer opdracht': config };
  const branch = { branch: 'cursor/demo', prUrl: 'https://github.com/roelofgootjesgit/goldbump/pull/12' };
  const result = run('Cursor resultaat', { status: 'FINISHED', branches: [branch] }, context);
  assert.equal(result.pr_number, 12);
  for (const prUrl of [
    'https://github.com.evil.example/roelofgootjesgit/goldbump/pull/12',
    'https://user@github.com/roelofgootjesgit/goldbump/pull/12',
    branch.prUrl + '?x=1', branch.prUrl + '#comment', branch.prUrl + '/files',
    'https://github.com/other/repo/pull/12',
  ]) assert.equal(run('Cursor resultaat', { status: 'FINISHED', branches: [{ ...branch, prUrl }] }, context).readyForReview, false);
  assert.equal(run('Cursor resultaat', { status: 'FINISHED', branches: [branch, { ...branch, prUrl: branch.prUrl.replace('/12', '/13') }] }, context).readyForReview, false);
});
test('Claude parser accepts a trailing JSON fence after prose and rejects invalid output', () => {
  const fence = String.fromCharCode(96).repeat(3);
  const json = JSON.stringify({ verdict: 'APPROVE', findings: ['Controlepunt'] });
  const response = { stop_reason: 'end_turn', content: [{ type: 'text', text: 'Toelichting.\n' + fence + 'json\n' + json + '\n' + fence }] };
  assert.equal(run('Claude oordeel', response).verdict, 'APPROVE');
  assert.throws(() => run('Claude oordeel', { ...response, content: [{ type: 'text', text: 'Toelichting.\n' + fence + 'json\n{' }] }));
  assert.throws(() => run('Claude oordeel', { ...response, content: [{ type: 'text', text: JSON.stringify({ verdict: 'APPROVE', findings: [1] }) }] }));
});

test('default is off, paid review and comment publication are opt-in', () => {
  const settings = JSON.parse(nodes.get('Instellingen').parameters.jsonOutput);
  assert.equal(settings.mode, 'off');
  assert.equal(settings.review_enabled, false);
  assert.equal(settings.publish_comment, false);
  const branch = { branch: 'cursor/demo', prUrl: 'https://github.com/roelofgootjesgit/goldbump/pull/12' };
  const result = run('Cursor resultaat', { status: 'FINISHED', branches: [branch] },
    { 'Controleer opdracht': { ...config, review_enabled: false } });
  assert.equal(result.readyForReview, false);
  assert.equal(result.pr_number, 12);
  assert.equal(result.pr_branch, 'cursor/demo');
  assert.match(result.message, /browserreview/);
  assert.equal(workflow.connections['Review klaar'].main[1][0].node, 'Einde zonder review');
  const missing = run('Cursor resultaat', { status: 'FINISHED', branches: [branch] },
    { 'Controleer opdracht': { ...config, review_enabled: undefined } });
  assert.equal(missing.readyForReview, false);
});

test('review mode without explicit paid opt-in only hands off PR metadata', () => {
  const branch = { branch: 'cursor/demo', prUrl: 'https://github.com/roelofgootjesgit/goldbump/pull/12' };
  for (const review_enabled of [false, undefined, 'true']) {
    const result = run('Cursor resultaat', { status: 'FINISHED', branches: [branch] },
      { 'Controleer opdracht': { ...config, mode: 'review', review_enabled } });
    assert.equal(result.readyForReview, false);
    assert.equal(result.pr_number, 12);
    assert.match(result.message, /browserreview/);
  }
  assert.equal(workflow.connections['Review klaar'].main[1][0].node, 'Einde zonder review');
});

const incidentAgent = 'bc-9fea3911-0342-55b7-86f1-cfe577c5ab1b';
const approvedRun = 'run-d3bf2ff3-868d-4493-926e-6dea06bb8617';
const incidentRunIds = [
  'run-117489fb-7b23-4f77-8160-67cd9ce07a09',
  'run-5f68c49d-c884-4b99-8be9-9d73bab53244',
];
const pinned = {agentId: incidentAgent, runId: approvedRun};
const inventoryContext = {'Cursor run kiezen': pinned};
const runItem = (id = approvedRun, status = 'FINISHED', agentId = incidentAgent) => ({id, status, agentId});

test('status and review require the originally authorized run, not the latest', () => {
  for (const mode of ['status', 'review']) {
    assert.throws(() => run('Controleer opdracht', {...config, mode}), /expected_run_id/);
    const c = run('Controleer opdracht', {...config, mode, expected_run_id:approvedRun,
      stored_agent_id: config.stored_agent_id});
    assert.equal(run('Cursor run kiezen', {id:c.agentId, latestRunId:incidentRunIds[0]},
      {'Controleer opdracht':c}).runId, approvedRun);
  }
  assert.throws(() => run('Controleer opdracht', {...config, expected_run_id:approvedRun}), /BLOCKED/);
});
test('start response requires explicit run and agent identity; no latest fallback', () => {
  const c = {...config, agentId:incidentAgent};
  const ctx = {'Controleer opdracht':c};
  const agent = {id:incidentAgent, latestRunId:approvedRun};
  assert.deepEqual(run('Cursor run kiezen', {agent, run:runItem()}, ctx), pinned);
  assert.throws(() => run('Cursor run kiezen', {agent}, ctx), /INCIDENT/);
  assert.throws(() => run('Cursor run kiezen', {agent, run:runItem(approvedRun,'RUNNING','wrong')},ctx), /INCIDENT/);
  assert.throws(() => run('Cursor run kiezen', {agent:{...agent,latestRunId:incidentRunIds[0]},run:runItem()},ctx), /INCIDENT/);
});
test('initial and final reconciliation reject QD-003 historical 3-run incident', () => {
  for (const name of ['Reconcile initieel','Reconcile eind']) {
    const ok = run(name, {items:[runItem()]}, inventoryContext);
    assert.deepEqual(ok.observedRunIds,[approvedRun]);
    assert.equal(ok.reconciled,true);
    const extras = {items:[runItem(), ...incidentRunIds.map(id=>runItem(id))]};
    assert.throws(() => run(name,extras,inventoryContext), err => /INCIDENT/.test(err.message) &&
      incidentRunIds.every(id=>err.message.includes(id)));
  }
});
test('run inventory fails closed for empty, duplicate, wrong identity, partial page or error', () => {
  for (const data of [
    {items:[]}, {items:[runItem(),runItem()]}, {items:[runItem(incidentRunIds[0])]},
    {items:[runItem(approvedRun,'FINISHED','wrong')]}, {items:[runItem(approvedRun,'UNKNOWN')]},
    {items:[runItem()],nextCursor:'more'}, {error:'agent_not_found'}, {error:'timeout'},
    {items:null}, [{items:[runItem()]},{items:[runItem()]}],
  ]) assert.throws(() => run('Reconcile eind',data,inventoryContext), /INCIDENT/);
});
test('terminal handoff requires current reconciled result and matching terminal status', () => {
  const result = {...pinned,status:'FINISHED',readyForReview:true,pr_number:186};
  const c = {'Cursor resultaat':result};
  const inv = run('Reconcile eind',{items:[runItem()]},inventoryContext);
  assert.equal(run('Gecontroleerd resultaat',inv,c).reconciled,true);
  for (const bad of [{...inv,reconciled:false},{...inv,status:'RUNNING'},{...inv,runId:incidentRunIds[0]},{...inv,agentId:'wrong'}])
    assert.throws(() => run('Gecontroleerd resultaat',bad,c), /INCIDENT/);
});
test('both inventory GETs are mandatory before paid or browser handoff; no retries', () => {
  const next = name => workflow.connections[name].main[0].map(x=>x.node);
  assert.deepEqual(next('Cursor run kiezen'),['Lees runlijst initieel']);
  assert.deepEqual(next('Lees runlijst initieel'),['Reconcile initieel']);
  assert.deepEqual(next('Reconcile initieel'),['Lees Cursor run']);
  assert.deepEqual(next('Cursor resultaat'),['Lees runlijst eind']);
  assert.deepEqual(next('Lees runlijst eind'),['Reconcile eind']);
  assert.deepEqual(next('Reconcile eind'),['Gecontroleerd resultaat']);
  assert.deepEqual(next('Gecontroleerd resultaat'),['Review klaar']);
  assert.match(nodes.get('Review klaar').parameters.conditions.conditions[0].leftValue,/reconciled === true/);
  for (const name of ['Lees runlijst initieel','Lees runlijst eind']) {
    const n = nodes.get(name);
    assert.equal(n.parameters.method,'GET');
    assert.match(n.parameters.url,/\/runs'/);
    assert.equal(n.retryOnFail,undefined);
    assert.equal(n.onError,undefined);
  }
});

test('unverified production ledger blocks start before external calls; no Cursor POST node remains', () => {
  const defaultSettings = JSON.parse(nodes.get('Instellingen').parameters.jsonOutput);
  assert.throws(() => run('Controleer opdracht', {...defaultSettings,...config}), /BLOCKED/);
  assert.throws(() => run('Controleer opdracht', {...defaultSettings,...config}), /Owner-only/);
  assert.throws(() => run('Dispatch geblokkeerd', {}), /BLOCKED/);
  assert.equal(workflow.connections['Nieuwe taak'].main[0][0].node,'Dispatch geblokkeerd');
  assert.equal(workflow.nodes.some(n => n.parameters.method === 'POST' && /api.cursor.com/.test(n.parameters.url || '')),false);
  assert.equal(workflow.nodes.some(n => /\/runs['"]?\s*$/.test(String(n.parameters.url || '')) && n.parameters.method === 'POST'), false);
  assert.deepEqual(workflow.pinData, {});
  assert.equal(workflow.active, false);
  for (const n of workflow.nodes) assert.notEqual(n.retryOnFail, true);
});
test('dispatch export has no follow-up run POST, pinned replay data or resume permission', () => {
  const urls = workflow.nodes.map(n => String(n.parameters?.url || ''));
  assert.equal(urls.some(u => /api\.cursor\.com/.test(u) && /\/runs$/.test(u)), false);
  assert.equal(workflow.nodes.some(n => n.parameters?.method === 'POST' && /cursor/i.test(String(n.parameters?.url || '') + n.name)), false);
  assert.equal(Object.keys(workflow.pinData || {}).length, 0);
  assert.equal(workflow.nodes.some(n => n.parameters?.resume === 'webhook' && /dispatch|start cursor/i.test(n.name)), false);
});

test('native private Data Table CAS probe is isolated from GitHub/model/dispatch paths', () => {
  const fireAt = futureFireAt();
  const settings = {mode:'ledger_probe',ledger_probe_table_id:'fixtureTable123',
    ledger_probe_expected_revision:0,ledger_probe_expected_nonce:'seed',
    ledger_probe_expected_state_json:probeState,ledger_probe_fire_at:fireAt};
  const c = run('Controleer opdracht', settings);
  assert.deepEqual(c,{mode:'ledger_probe',tableId:'fixtureTable123',expectedRevision:0,expectedNonce:'seed',
    expectedStateJson:probeState,fireAt});
  assert.throws(()=>run('Controleer opdracht',{...settings,ledger_probe_expected_revision:-1}),/BLOCKED/);
  assert.throws(()=>run('Controleer opdracht',{...settings,ledger_probe_fire_at:''}),/BLOCKED|vuurtijd/);
  assert.throws(()=>run('Controleer opdracht',{...settings,ledger_probe_fire_at:'not-a-time'}),/vuurtijd/);
  assert.throws(()=>run('Controleer opdracht',{...settings,ledger_probe_fire_at:'2020-01-01T00:00:00.000Z'}),/verlopen/);
  const scope = 'AE_CAS_PROBE_ONLY_V1';
  const row = {scope,id:1,revision:0,nonce:'seed',stateJson:probeState};
  const ctx = {'Controleer opdracht':c};
  const proposed = run('Bereid CAS proef',row,ctx);
  assert.equal(proposed.newRevision,1);
  assert.notEqual(proposed.newNonce,'seed');
  assert.equal(proposed.oldStateJson,probeState);
  assert.equal(proposed.executionId,'exec-fixture-1');
  assert.equal(proposed.newStateJson,JSON.stringify({schema:1,activeKey:null,claims:[],probe:proposed.newNonce}));
  for(const bad of [{},{...row,scope:'PRODUCTION'},{...row,scope:'AE_DISPATCH_LEDGER_V1'},{...row,revision:1},
    {...row,nonce:'other'},{...row,stateJson:'{"schema":1}'},[row,row]])
    assert.throws(()=>run('Bereid CAS proef',bad,ctx),/BLOCKED/);
  const wait = nodes.get('Wacht tot gedeelde CAS vuurtijd');
  assert.equal(wait.parameters.resume,'specificTime');
  assert.match(wait.parameters.dateTime,/fireAt/);
  assert.equal(wait.parameters.amount,undefined);
  const n=nodes.get('CAS voorwaardelijke update');
  assert.equal(n.parameters.operation,'update');
  assert.equal(n.parameters.matchType,'allConditions');
  assert.deepEqual(n.parameters.filters.conditions.map(x=>x.keyName),['scope','id','revision','nonce','stateJson']);
  assert.equal(n.retryOnFail,undefined);
  assert.equal(n.alwaysOutputData,true);
  const started = {...proposed,reachedConditionalUpdate:true,updateStartedAt:fireAt};
  const receipt={...row,revision:1,nonce:proposed.newNonce,stateJson:proposed.newStateJson};
  const recorded = {...started,updateEndedAt:new Date(Date.parse(fireAt)+5).toISOString(),updateRows:[receipt]};
  const pctx={'Leg CAS update vast':recorded};
  for(const bad of [{},{...receipt,nonce:'lost'},{...receipt,id:2},{...receipt,stateJson:probeState},[receipt,receipt]])
    assert.throws(()=>run('CAS bewijs',bad,pctx),/BLOCKED/);
  assert.equal(run('CAS bewijs',receipt,pctx).productionDispatchAuthorized,false);
  assert.equal(run('CAS bewijs',receipt,pctx).atomicityGuarantee,false);
  const mismatch = run('CAS bewijs',{...receipt,nonce:'winner',stateJson:JSON.stringify({schema:1,activeKey:null,claims:[],probe:'winner'})},
    {'Leg CAS update vast':{...recorded,updateRows:[{}]}});
  assert.equal(mismatch.outcome,'CAS_PROBE_CONDITIONAL_MISMATCH');
  const walk=(name,seen=new Set())=>{ if(seen.has(name))return seen;seen.add(name);
    for(const out of workflow.connections[name]?.main||[]) for(const e of out) walk(e.node,seen);return seen; };
  const branch=workflow.connections['CAS proef'].main[0][0].node;
  assert.deepEqual([...walk(branch)],['Lees CAS fixture','Bereid CAS proef','Wacht tot gedeelde CAS vuurtijd',
    'Markeer CAS update start','CAS voorwaardelijke update','Leg CAS update vast','Herlees CAS fixture','CAS bewijs']);
  assert.equal(workflow.connections['CAS proef'].main[1][0].node,'Actie aan');
  assert.equal(workflow.connections['CAS bewijs'],undefined);
  const reachable = [...walk(branch)];
  for (const forbidden of ['Lees basis','Lees AGENTS basis','Lees issue','Lees Cursor agent','Claude review',
    'GPT triage','Dispatch geblokkeerd','Controleer instellingen'])
    assert.equal(reachable.includes(forbidden),false);
});
