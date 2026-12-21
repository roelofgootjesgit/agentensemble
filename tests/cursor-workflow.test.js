const test = require('node:test');
const assert = require('node:assert/strict');
const workflow = require('../n8n/agentensemble-cursor-claude.json');
const nodes = new Map(workflow.nodes.map(n => [n.name, n]));
const config = {
  mode: 'start', repository: 'roelofgootjesgit/goldbump', issue_number: 1,
  review_enabled: true, publish_comment: true, claude_model: 'claude-sonnet-4-6',
  max_diff_chars: 80000, max_output_tokens: 2000,
};
function run(name, input, context = {}, index = 0) {
  const get = name => {
    if (!(name in context)) throw new Error('Missing fixture ' + name);
    const item = { json: context[name] };
    return { first: () => item, all: () => [item] };
  };
  const inputItems = Array.isArray(input) ? input.map(json => ({ json })) : [{ json: input }];
  const fn = new Function('$input', '$', '$runIndex', 'require', 'Buffer', 'URL', nodes.get(name).parameters.jsCode);
  return fn({ first: () => inputItems[0], all: () => inputItems }, get, index, require, Buffer, undefined)[0].json;
}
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
  assert.throws(() => run('Controleer opdracht', { ...config, repository: 'https://evil.example' }));
  assert.throws(() => run('Controleer opdracht', { ...config, issue_number: 0 }));
});
test('same issue has the same agent ID, different issue has another', () => {
  const a = run('Controleer opdracht', config);
  assert.match(a.agentId, /^bc-[a-f0-9-]{36}$/);
  assert.equal(a.agentId, run('Controleer opdracht', { ...config, repository: config.repository.toUpperCase() }).agentId);
  assert.notEqual(a.agentId, run('Controleer opdracht', { ...config, issue_number: 2 }).agentId);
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
