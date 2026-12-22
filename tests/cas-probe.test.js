const test = require('node:test');
const assert = require('node:assert/strict');
const {
  EMPTY_STATE_JSON, probeReplacementState, parseUtcFireAt, confirmProbeMutation, classifyCasProbePair,
} = require('../scripts/cas-probe');

const fireAt = '2026-12-22T12:00:00.000Z';
const expected = {id:1,scope:'AE_CAS_PROBE_ONLY_V1',revision:0,nonce:'seed',stateJson:EMPTY_STATE_JSON};
function winnerRow(nonce) {
  return {id:1,scope:'AE_CAS_PROBE_ONLY_V1',revision:1,nonce,stateJson:probeReplacementState(nonce)};
}
function runRecord({
  executionId, nonce, outcome, updateRows, readbackRows, reached = true,
  started = '2026-12-22T12:00:00.010Z', ended = '2026-12-22T12:00:00.040Z',
  fire = fireAt, initial = expected, exp = expected,
} = {}) {
  return {
    executionId, fireAt: fire, reachedConditionalUpdate: reached,
    initial, expected: exp,
    replacement: {revision:1, nonce, stateJson: probeReplacementState(nonce)},
    updateStartedAt: reached ? started : undefined,
    updateEndedAt: reached ? ended : undefined,
    updateRows, readbackRows, outcome,
  };
}

test('shared UTC fire time must be present, valid and unexpired', () => {
  const now = Date.parse('2026-12-22T11:59:00.000Z');
  assert.equal(parseUtcFireAt(fireAt, now).fireAtMs, Date.parse(fireAt));
  assert.throws(() => parseUtcFireAt('', now), /missing/);
  assert.throws(() => parseUtcFireAt('2026-12-22 12:00:00', now), /invalid/);
  assert.throws(() => parseUtcFireAt('2026-12-22T12:00:00+00:00', now), /invalid/);
  assert.throws(() => parseUtcFireAt(fireAt, Date.parse(fireAt)), /expired/);
  assert.throws(() => parseUtcFireAt(fireAt, Date.parse(fireAt) + 1), /expired/);
});

test('conclusive CAS probe requires both executions to reach the conditional update with the same expected state', () => {
  const win = winnerRow('nonce-a');
  const a = runRecord({executionId:'exec-a', nonce:'nonce-a', outcome:'CAS_PROBE_CONFIRMED',
    updateRows:[win], readbackRows:[win]});
  const b = runRecord({executionId:'exec-b', nonce:'nonce-b', outcome:'CAS_PROBE_CONDITIONAL_MISMATCH',
    updateRows:[{}], readbackRows:[win], started:'2026-12-22T12:00:00.012Z', ended:'2026-12-22T12:00:00.050Z'});
  const pass = classifyCasProbePair(a, b, Date.parse('2026-12-22T12:00:01.000Z'));
  assert.equal(pass.verdict, 'PASS');
  assert.equal(pass.empiricalConcurrencyProbe, true);
  assert.equal(pass.atomicityGuarantee, false);
  assert.equal(pass.productionDispatchAuthorized, false);
});

test('early loser that never reached the conditional update is INCONCLUSIVE, never PASS', () => {
  const win = winnerRow('nonce-a');
  const a = runRecord({executionId:'exec-a', nonce:'nonce-a', outcome:'CAS_PROBE_CONFIRMED',
    updateRows:[win], readbackRows:[win]});
  const early = runRecord({executionId:'exec-b', nonce:'nonce-b', reached:false,
    outcome:'CAS_PROBE_CONFIRMED', updateRows:[win], readbackRows:[win]});
  const result = classifyCasProbePair(a, early, Date.parse('2026-12-22T12:00:01.000Z'));
  assert.equal(result.verdict, 'INCONCLUSIVE');
  assert.notEqual(result.verdict, 'PASS');
});

test('missing or expired shared fire time cannot pass classification', () => {
  const win = winnerRow('nonce-a');
  const a = runRecord({executionId:'exec-a', nonce:'nonce-a', outcome:'CAS_PROBE_CONFIRMED',
    updateRows:[win], readbackRows:[win], fire:''});
  const b = runRecord({executionId:'exec-b', nonce:'nonce-b', outcome:'CAS_PROBE_CONDITIONAL_MISMATCH',
    updateRows:[{}], readbackRows:[win], started:'2026-12-22T12:00:00.012Z', ended:'2026-12-22T12:00:00.050Z'});
  assert.equal(classifyCasProbePair(a, b).verdict, 'FAIL');
  const expiredA = runRecord({executionId:'exec-a', nonce:'nonce-a', outcome:'CAS_PROBE_CONFIRMED',
    updateRows:[win], readbackRows:[win], started:'2026-12-22T11:59:59.000Z', ended:'2026-12-22T12:00:00.040Z'});
  const expiredB = runRecord({executionId:'exec-b', nonce:'nonce-b', outcome:'CAS_PROBE_CONDITIONAL_MISMATCH',
    updateRows:[{}], readbackRows:[win], started:'2026-12-22T11:59:59.010Z', ended:'2026-12-22T12:00:00.050Z'});
  assert.equal(classifyCasProbePair(expiredA, expiredB).verdict, 'FAIL');
});

test('shared scheduled time without overlapping update attempts is not PASS', () => {
  const win = winnerRow('nonce-a');
  const a = runRecord({executionId:'exec-a', nonce:'nonce-a', outcome:'CAS_PROBE_CONFIRMED',
    updateRows:[win], readbackRows:[win], started:'2026-12-22T12:00:00.010Z', ended:'2026-12-22T12:00:00.020Z'});
  const b = runRecord({executionId:'exec-b', nonce:'nonce-b', outcome:'CAS_PROBE_CONDITIONAL_MISMATCH',
    updateRows:[{}], readbackRows:[win], started:'2026-12-22T12:00:00.030Z', ended:'2026-12-22T12:00:00.050Z'});
  const result = classifyCasProbePair(a, b, Date.parse('2026-12-22T12:00:01.000Z'));
  assert.equal(result.verdict, 'INCONCLUSIVE');
  assert.match(result.reason, /overlap/);
});

test('two successful mutations fail closed', () => {
  const aRow = winnerRow('nonce-a');
  const bRow = winnerRow('nonce-b');
  const a = runRecord({executionId:'exec-a', nonce:'nonce-a', outcome:'CAS_PROBE_CONFIRMED',
    updateRows:[aRow], readbackRows:[aRow]});
  const b = runRecord({executionId:'exec-b', nonce:'nonce-b', outcome:'CAS_PROBE_CONFIRMED',
    updateRows:[bRow], readbackRows:[bRow], started:'2026-12-22T12:00:00.012Z', ended:'2026-12-22T12:00:00.050Z'});
  assert.equal(classifyCasProbePair(a, b).verdict, 'FAIL');
  assert.match(classifyCasProbePair(a, b).reason, /two successful/);
});

test('no successful mutations fail closed', () => {
  const a = runRecord({executionId:'exec-a', nonce:'nonce-a', outcome:'CAS_PROBE_CONDITIONAL_MISMATCH',
    updateRows:[{}], readbackRows:[expected]});
  const b = runRecord({executionId:'exec-b', nonce:'nonce-b', outcome:'CAS_PROBE_CONDITIONAL_MISMATCH',
    updateRows:[], readbackRows:[expected], started:'2026-12-22T12:00:00.012Z', ended:'2026-12-22T12:00:00.050Z'});
  assert.equal(classifyCasProbePair(a, b).verdict, 'FAIL');
  assert.match(classifyCasProbePair(a, b).reason, /no successful/);
});

test('stateJson mismatch is not a confirmed mutation', () => {
  const win = winnerRow('nonce-a');
  const mismatched = {...win, stateJson: EMPTY_STATE_JSON};
  assert.throws(() => confirmProbeMutation(
    {...expected, newRevision:1, newNonce:'nonce-a', newStateJson:probeReplacementState('nonce-a')},
    [mismatched], [mismatched]), /BLOCKED/);
  const a = runRecord({executionId:'exec-a', nonce:'nonce-a', outcome:'CAS_PROBE_CONFIRMED',
    updateRows:[mismatched], readbackRows:[mismatched]});
  const b = runRecord({executionId:'exec-b', nonce:'nonce-b', outcome:'CAS_PROBE_CONDITIONAL_MISMATCH',
    updateRows:[{}], readbackRows:[win], started:'2026-12-22T12:00:00.012Z', ended:'2026-12-22T12:00:00.050Z'});
  assert.equal(classifyCasProbePair(a, b).verdict, 'FAIL');
});

test('missing or incorrect independent readback fails closed', () => {
  const win = winnerRow('nonce-a');
  const plan = {...expected, newRevision:1, newNonce:'nonce-a', newStateJson:probeReplacementState('nonce-a')};
  assert.throws(() => confirmProbeMutation(plan, [win], []), /readback/);
  assert.throws(() => confirmProbeMutation(plan, [win], [{...win, nonce:'other'}]), /readback/);
  assert.throws(() => confirmProbeMutation(plan, [win]), /readback/);
  const a = runRecord({executionId:'exec-a', nonce:'nonce-a', outcome:'CAS_PROBE_CONFIRMED',
    updateRows:[win], readbackRows:[]});
  const b = runRecord({executionId:'exec-b', nonce:'nonce-b', outcome:'CAS_PROBE_CONDITIONAL_MISMATCH',
    updateRows:[{}], readbackRows:[win], started:'2026-12-22T12:00:00.012Z', ended:'2026-12-22T12:00:00.050Z'});
  assert.equal(classifyCasProbePair(a, b).verdict, 'FAIL');
});
