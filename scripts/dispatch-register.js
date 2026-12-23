// Offline reference contract; not a production n8n storage adapter.
// No network or provider calls. All evidence is supplied by the caller.
const { createHash } = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');
const MAX_MONTH_CENTS = 15000;
const MAX_AGE_MS = 5 * 60 * 1000;
// O3: owner-only identity is not proven. Production authorization stays blocked.
const OWNER_ONLY_AUTHORIZATION_PROVEN = false;
const RUNTIME_REPLAY_BOUNDARY_PROVEN = false;
const PROVIDER_CREATE_CONTRACT_PROVEN = false;
// Pre-activation N1 gates. Recorded only; not implemented in this revision.
const LEGACY_AGENT_ID_VERIFIED = false;
const ISSUE_NUMBER_BOUND_TO_ISSUE_ID = false;
const LEDGER_AGENT_ID_READ = false;
const sha = value => typeof value === 'string' && /^[a-f0-9]{40}$/.test(value);
const digest = value => createHash('sha256').update(value).digest('hex');
const positive = value => Number.isSafeInteger(value) && value > 0;
const cents = value => Number.isSafeInteger(value) && value >= 0;
const fail = message => { throw new Error('BLOCKED: ' + message); };
function fresh(timestamp, now) {
  const ms = typeof timestamp === 'string' ? Date.parse(timestamp) : NaN;
  return Number.isFinite(ms) && ms <= now && now - ms <= MAX_AGE_MS;
}
function month(now) {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Amsterdam',
    year: 'numeric', month: '2-digit' }).format(now);
}
function claimKey(task) {
  return String(task.repositoryId) + ':' + String(task.issueId);
}
function productionGates() {
  return Object.freeze({
    ownerOnlyAuthorization: OWNER_ONLY_AUTHORIZATION_PROVEN ? 'PROVEN' : 'BLOCKED',
    runtimeReplayBoundary: RUNTIME_REPLAY_BOUNDARY_PROVEN ? 'PROVEN' : 'BLOCKED',
    providerCreateContract: PROVIDER_CREATE_CONTRACT_PROVEN ? 'PROVEN' : 'BLOCKED',
    legacyAgentIdVerification: LEGACY_AGENT_ID_VERIFIED ? 'PROVEN' : 'BLOCKED',
    issueNumberBoundToIssueId: ISSUE_NUMBER_BOUND_TO_ISSUE_ID ? 'PROVEN' : 'BLOCKED',
    ledgerAgentIdRead: LEDGER_AGENT_ID_READ ? 'PROVEN' : 'BLOCKED',
    productionDispatchAuthorized: false,
  });
}
function assertProductionDispatchAllowed() {
  fail('production dispatch blocked: owner-only authorization not proven');
}
function requireSource(value, allowed, label) {
  if (!value || !allowed.includes(value.source)) fail(label + ' source missing or unverified');
  // A source label is a shape check only. It is not proven authenticity.
}
function requireFreshTimestamp(timestamp, now, label) {
  const ms = typeof timestamp === 'string' ? Date.parse(timestamp) : NaN;
  if (!Number.isFinite(ms)) fail(label + ' timestamp missing or invalid');
  if (ms > now) fail(label + ' timestamp is in the future');
  if (now - ms > MAX_AGE_MS) fail(label + ' timestamp expired');
}
function requireInventoryEvidence(inventory, now, expected = {}) {
  if (!inventory || inventory.complete !== true || inventory.paginationComplete !== true ||
      !Array.isArray(inventory.activeOrUnknownIds) || inventory.activeOrUnknownIds.length)
    fail('incomplete inventory');
  requireSource(inventory, ['provider_get'], 'provider inventory');
  requireFreshTimestamp(inventory.checkedAt, now, 'provider inventory');
  if (expected.agentId && inventory.agentId !== expected.agentId)
    fail('inventory identity mismatch');
  if (expected.runId && (!Array.isArray(inventory.runIds) || inventory.runIds.length !== 1 ||
      inventory.runIds[0] !== expected.runId))
    fail('inventory run identity mismatch');
  return inventory;
}
function requireBudgetEvidence(budget, now, reservedCents) {
  if (!budget || budget.month !== month(now) || budget.onDemandDisabled !== true ||
      !cents(budget.spentCents) || !cents(budget.committedCents) || !positive(budget.estimatedMaxCents))
    fail('budget evidence missing, incomplete or insufficient');
  requireSource(budget, ['owner_attestation', 'provider_direct'], 'budget');
  requireFreshTimestamp(budget.checkedAt, now, 'budget');
  if (Number.isSafeInteger(reservedCents) && budget.estimatedMaxCents !== reservedCents)
    fail('budget drift blocks settlement');
  return budget;
}
function prepareClaim({ task, approval, budget, inventory, gates, runtime }, now = Date.now()) {
  if (!Number.isSafeInteger(now) || now < 0 || !task || !positive(task.repositoryId) ||
      !positive(task.issueId) || !positive(task.issueNumber) || !sha(task.baseSha) ||
      !/^[a-z0-9-]+\/[a-z0-9_.-]+$/i.test(task.repository || '') ||
      typeof task.prompt !== 'string' || !task.prompt.trim() || task.issueOpen !== true)
    fail('invalid or incomplete task');
  requireSource(task, ['github_get'], 'task identity');
  if (!fresh(task.checkedAt, now)) fail('stale or missing task identity evidence');
  const key = claimKey(task); // immutable repository-ID and issue-ID; not name or number
  const hash = taskHash(task);
  if (!approval || approval.taskHash !== hash || approval.allowed !== true ||
      typeof approval.evidenceId !== 'string' || !approval.evidenceId.trim() ||
      typeof approval.approvalId !== 'string' || !approval.approvalId.trim() ||
      !fresh(approval.checkedAt, now) ||
      (approval.expiresAt && (!Number.isFinite(Date.parse(approval.expiresAt)) ||
        Date.parse(approval.expiresAt) < now)))
    fail('missing, stale or mismatched owner approval');
  if (approval.source === 'github_comment' || approval.githubAuthor)
    fail('spoofed GitHub approval is not valid owner authorization');
  requireSource(approval, ['owner_only_trigger'], 'owner approval');
  if (!cents(approval.reservedCents) || approval.reservedCents !== budget?.estimatedMaxCents)
    fail('approval budget reservation mismatch');
  if (!gates || gates.incidentClear !== true || gates.runtimeVerified !== true ||
      gates.projectApproved !== true || gates.followupsDisabled !== true ||
      !fresh(gates.checkedAt, now)) fail('incident/runtime/project/provider gate not verified');
  requireSource(gates, ['incident_register', 'owner_decision', 'mixed'], 'incident/project gates');
  if (!runtime || runtime.builderVerified !== true || runtime.reviewerVerified !== true ||
      !fresh(runtime.checkedAt, now)) fail('runtime probe missing or stale');
  requireSource(runtime, ['runtime_probe'], 'runtime');
  if (!inventory || inventory.complete !== true || inventory.paginationComplete !== true ||
      inventory.existingTaskAgent !== false || inventory.existingLegacyAgent !== false ||
      inventory.unknownIdentity !== false ||
      !Array.isArray(inventory.activeOrUnknownIds) || inventory.activeOrUnknownIds.length ||
      !fresh(inventory.checkedAt, now)) fail('incomplete or nonempty run inventory');
  requireSource(inventory, ['provider_get'], 'provider inventory');
  if (!budget || budget.month !== month(now) || budget.onDemandDisabled !== true ||
      !fresh(budget.checkedAt, now) || !cents(budget.spentCents) ||
      !cents(budget.committedCents) || !positive(budget.estimatedMaxCents) ||
      budget.spentCents + budget.committedCents + budget.estimatedMaxCents > MAX_MONTH_CENTS)
    fail('budget evidence missing, stale or insufficient');
  requireSource(budget, ['owner_attestation', 'provider_direct'], 'budget');
  if (budget.onDemandDisabled !== true) fail('on-demand usage must be disabled');
  return Object.freeze({ schema: 2, key, taskHash: hash, repositoryId: task.repositoryId,
    issueId: task.issueId, issueNumber: task.issueNumber, baseSha: task.baseSha,
    approvalEvidenceId: approval.evidenceId, approvalId: approval.approvalId,
    claimedAt: new Date(now).toISOString(),
    reservedCents: budget.estimatedMaxCents, state: 'CLAIMED_UNKNOWN' });
}
function taskHash(task) {
  return digest(JSON.stringify([task.repositoryId, task.issueId, task.issueNumber,
    task.repository.toLowerCase(), task.baseSha, digest(task.prompt)]));
}
function requireOwnerDecision(decision, now, action) {
  if (!decision || decision.allowed !== true || decision.action !== action ||
      typeof decision.decisionId !== 'string' || !decision.decisionId.trim() ||
      !fresh(decision.checkedAt, now))
    fail('missing, stale or mismatched owner decision');
  if (decision.source === 'github_comment' || decision.githubAuthor)
    fail('spoofed GitHub approval is not valid owner authorization');
  requireSource(decision, ['owner_only_trigger'], 'owner decision');
  return decision.decisionId;
}
// Exclusive directory creation is the claim. A crash even before record.json is written
// consumes the key permanently. Never delete or retry automatically. Local disk only.
async function claimOffline(root, evidence, now = Date.now()) {
  const record = prepareClaim(evidence, now);
  const dir = path.join(root, record.key.replace(':', '_'));
  try { await fs.mkdir(dir); }
  catch (error) { fail(error.code === 'EEXIST' ? 'claim already exists; reconcile only' : 'claim storage unavailable'); }
  try {
    const file = await fs.open(path.join(dir, 'record.json'), 'wx', 0o600);
    try { await file.writeFile(JSON.stringify(record) + '\n'); await file.sync(); }
    finally { await file.close(); }
    const localDir = await fs.open(dir, 'r');
    try { await localDir.sync(); } finally { await localDir.close(); }
    const parent = await fs.open(root, 'r');
    try { await parent.sync(); } finally { await parent.close(); }
  } catch { fail('claim outcome uncertain; reconcile only'); }
  return record; // fixture result, never permission to send a real POST
}
module.exports = { prepareClaim, taskHash, claimOffline, claimKey, requireOwnerDecision,
  requireInventoryEvidence, requireBudgetEvidence, requireFreshTimestamp, fresh,
  productionGates, assertProductionDispatchAllowed, OWNER_ONLY_AUTHORIZATION_PROVEN,
  RUNTIME_REPLAY_BOUNDARY_PROVEN, PROVIDER_CREATE_CONTRACT_PROVEN,
  LEGACY_AGENT_ID_VERIFIED, ISSUE_NUMBER_BOUND_TO_ISSUE_ID, LEDGER_AGENT_ID_READ,
  MAX_MONTH_CENTS, MAX_AGE_MS };
