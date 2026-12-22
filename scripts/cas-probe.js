// Offline CAS-probe contract and pair classifier. No network or storage calls.
// A conclusive empirical probe is not a general atomicity guarantee.
const PROBE_SCOPE = 'AE_CAS_PROBE_ONLY_V1';
const PRODUCTION_SCOPE = 'AE_DISPATCH_LEDGER_V1';
const EMPTY_STATE_JSON = JSON.stringify({schema:1,activeKey:null,claims:[]});
const fail = message => { throw new Error('BLOCKED: ' + message); };
const utcFireAt = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/;
const nonceOk = v => typeof v === 'string' && /^[a-zA-Z0-9_-]{1,80}$/.test(v);
const execOk = v => typeof v === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(v);

function probeReplacementState(nonce) {
  if (!nonceOk(nonce)) fail('invalid probe nonce');
  return JSON.stringify({schema:1,activeKey:null,claims:[],probe:nonce});
}
function parseUtcFireAt(value, now = Date.now(), {requireFuture = true} = {}) {
  if (typeof value !== 'string' || !value.trim()) fail('missing shared UTC fire time');
  if (!utcFireAt.test(value)) fail('invalid shared UTC fire time');
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) fail('invalid shared UTC fire time');
  const iso = new Date(parsed).toISOString();
  const normalized = value.includes('.') ? value : value.replace(/Z$/, '.000Z');
  if (iso !== normalized) fail('invalid shared UTC fire time');
  if (requireFuture && (!Number.isSafeInteger(now) || parsed <= now)) fail('expired shared UTC fire time');
  return {fireAt: value, fireAtMs: parsed};
}
function readProbeRow(row) {
  if (!row || row.scope !== PROBE_SCOPE || row.scope === PRODUCTION_SCOPE ||
      !Number.isSafeInteger(row.id) || row.id < 1 ||
      !Number.isSafeInteger(row.revision) || row.revision < 0 ||
      row.revision >= Number.MAX_SAFE_INTEGER || !nonceOk(row.nonce) ||
      typeof row.stateJson !== 'string' || !row.stateJson)
    fail('unverified CAS fixture row');
  try { JSON.parse(row.stateJson); } catch { fail('invalid CAS fixture stateJson'); }
  return row;
}
function sameExpected(a, b) {
  return !!a && !!b && a.id === b.id && a.scope === b.scope &&
    a.revision === b.revision && a.nonce === b.nonce && a.stateJson === b.stateJson;
}
function exactOne(rows) {
  return Array.isArray(rows) && rows.length === 1 ? rows[0] : null;
}
function planFromRun(run) {
  if (!run?.expected || !run?.replacement) fail('missing expected state or replacement');
  return {...run.expected, newRevision:run.replacement.revision, newNonce:run.replacement.nonce,
    newStateJson:run.replacement.stateJson};
}
function matchesReplacement(row, expected) {
  return !!row && !!expected && row.id === expected.id && row.scope === PROBE_SCOPE &&
    row.revision === expected.newRevision && row.nonce === expected.newNonce &&
    row.stateJson === expected.newStateJson;
}
function confirmProbeMutation(expected, updateRows, readbackRows) {
  const updated = exactOne(updateRows);
  const readback = exactOne(readbackRows);
  if (!matchesReplacement(updated, expected)) fail('CAS update not exactly confirmed; no retry');
  if (!readback) fail('independent readback missing or ambiguous; no retry');
  if (!matchesReplacement(readback, expected)) fail('independent readback mismatch; no retry');
  if (updated.revision !== readback.revision || updated.nonce !== readback.nonce ||
      updated.stateJson !== readback.stateJson)
    fail('update result and independent readback disagree; no retry');
  readProbeRow(readback);
  return {status:'CAS_PROBE_CONFIRMED', productionDispatchAuthorized:false, atomicityGuarantee:false};
}
function classifyUpdateAttempt(expected, updateRows) {
  if (!Array.isArray(updateRows)) return 'AMBIGUOUS';
  if (updateRows.length === 0) return 'EMPTY';
  if (updateRows.length !== 1) return 'AMBIGUOUS';
  const row = updateRows[0];
  if (!row || typeof row !== 'object' || row.id === undefined && row.revision === undefined &&
      row.nonce === undefined && row.stateJson === undefined)
    return 'EMPTY';
  if (matchesReplacement(row, expected)) return 'MATCH';
  return 'MISMATCH';
}
function ms(value) {
  const t = typeof value === 'number' ? value : Date.parse(value);
  return Number.isFinite(t) ? t : NaN;
}
function reachedUpdate(run) {
  return !!run && run.reachedConditionalUpdate === true &&
    Number.isFinite(ms(run.updateStartedAt)) && Number.isFinite(ms(run.updateEndedAt)) &&
    ms(run.updateStartedAt) <= ms(run.updateEndedAt);
}
function intervalsOverlap(a, b) {
  return ms(a.updateStartedAt) < ms(b.updateEndedAt) && ms(b.updateStartedAt) < ms(a.updateEndedAt);
}
function verifiedMismatch(run, winner) {
  if (!run || run.outcome !== 'CAS_PROBE_CONDITIONAL_MISMATCH') return false;
  if (!reachedUpdate(run) || !sameExpected(run.expected, winner.expected)) return false;
  const updateKind = classifyUpdateAttempt(planFromRun(run), run.updateRows);
  if (updateKind === 'MATCH' || updateKind === 'AMBIGUOUS') return false;
  const readback = exactOne(run.readbackRows);
  if (!readback) return false;
  try { readProbeRow(readback); } catch { return false; }
  return matchesReplacement(readback, planFromRun(winner)) && !matchesReplacement(readback, planFromRun(run));
}
function classifyCasProbePair(runA, runB, now = Date.now()) {
  const inconclusive = reason => ({
    verdict:'INCONCLUSIVE', reason, conclusive:false, empiricalConcurrencyProbe:false,
    atomicityGuarantee:false, productionDispatchAuthorized:false,
  });
  const failed = reason => ({
    verdict:'FAIL', reason, conclusive:true, empiricalConcurrencyProbe:false,
    atomicityGuarantee:false, productionDispatchAuthorized:false,
  });
  if (!runA || !runB) return inconclusive('missing execution evidence');
  if (!execOk(runA.executionId) || !execOk(runB.executionId) || runA.executionId === runB.executionId)
    return failed('missing or identical execution identities');
  if (!reachedUpdate(runA) || !reachedUpdate(runB))
    return inconclusive('execution stopped before the conditional update');
  let fireA, fireB;
  try {
    fireA = parseUtcFireAt(runA.fireAt, now, {requireFuture:false});
    fireB = parseUtcFireAt(runB.fireAt, now, {requireFuture:false});
  } catch (e) {
    return failed(String(e.message || e).replace(/^BLOCKED: /, ''));
  }
  if (fireA.fireAt !== fireB.fireAt) return failed('executions used different fire times');
  if (ms(runA.updateStartedAt) < fireA.fireAtMs || ms(runB.updateStartedAt) < fireB.fireAtMs)
    return failed('conditional update started before the shared fire time');
  if (!sameExpected(runA.expected, runB.expected) ||
      runA.expected.revision !== runA.initial?.revision ||
      runB.expected.revision !== runB.initial?.revision ||
      runA.expected.nonce !== runA.initial?.nonce ||
      runB.expected.nonce !== runB.initial?.nonce ||
      runA.expected.stateJson !== runA.initial?.stateJson ||
      runB.expected.stateJson !== runB.initial?.stateJson)
    return failed('executions did not share the same initial expected state');
  if (!intervalsOverlap(runA, runB))
    return inconclusive('sequential or unproven overlap of update attempts');
  const confirmed = [runA, runB].filter(run => {
    try { confirmProbeMutation(planFromRun(run), run.updateRows, run.readbackRows); return true; }
    catch { return false; }
  });
  if (confirmed.length === 2) return failed('two successful mutations');
  if (confirmed.length === 0) return failed('no successful mutations');
  const winner = confirmed[0];
  const loser = winner === runA ? runB : runA;
  if (winner.outcome !== 'CAS_PROBE_CONFIRMED') return failed('winner outcome is not a confirmed mutation');
  if (!verifiedMismatch(loser, winner)) return failed('loser did not return a verified conditional mismatch');
  return {
    verdict:'PASS', reason:'exactly one confirmed mutation with verified loser mismatch and overlapping updates',
    conclusive:true, empiricalConcurrencyProbe:true, atomicityGuarantee:false,
    productionDispatchAuthorized:false, winnerExecutionId:winner.executionId,
    loserExecutionId:loser.executionId,
  };
}
module.exports = {
  PROBE_SCOPE, PRODUCTION_SCOPE, EMPTY_STATE_JSON, probeReplacementState, parseUtcFireAt,
  readProbeRow, sameExpected, confirmProbeMutation, classifyUpdateAttempt, classifyCasProbePair, planFromRun,
};
