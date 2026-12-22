// Offline reference contract; not a production n8n storage adapter.
// No network or provider calls. All evidence is supplied by the caller.
const { createHash } = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');
const MAX_MONTH_CENTS = 15000;
const MAX_AGE_MS = 5 * 60 * 1000;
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
function prepareClaim({ task, approval, budget, inventory, gates }, now = Date.now()) {
  if (!Number.isSafeInteger(now) || now < 0 || !task || !positive(task.repositoryId) ||
      !positive(task.issueId) || !positive(task.issueNumber) || !sha(task.baseSha) ||
      !/^[a-z0-9-]+\/[a-z0-9_.-]+$/i.test(task.repository || '') ||
      typeof task.prompt !== 'string' || !task.prompt.trim() || task.issueOpen !== true)
    fail('invalid or incomplete task');
  const key = String(task.issueId); // immutable issue identity; not branch, base or display name
  const hash = taskHash(task);
  if (!approval || approval.taskHash !== hash || approval.allowed !== true ||
      typeof approval.evidenceId !== 'string' || !approval.evidenceId.trim() ||
      !fresh(approval.checkedAt, now)) fail('missing, stale or mismatched owner approval');
  if (!gates || gates.incidentClear !== true || gates.runtimeVerified !== true ||
      gates.projectApproved !== true || gates.followupsDisabled !== true ||
      !fresh(gates.checkedAt, now)) fail('incident/runtime/project/provider gate not verified');
  if (!inventory || inventory.complete !== true || inventory.existingTaskAgent !== false ||
      !Array.isArray(inventory.activeOrUnknownIds) || inventory.activeOrUnknownIds.length ||
      !fresh(inventory.checkedAt, now)) fail('incomplete or nonempty run inventory');
  if (!budget || budget.month !== month(now) || budget.onDemandDisabled !== true ||
      !fresh(budget.checkedAt, now) || !cents(budget.spentCents) ||
      !cents(budget.committedCents) || !positive(budget.estimatedMaxCents) ||
      budget.spentCents + budget.committedCents + budget.estimatedMaxCents > MAX_MONTH_CENTS)
    fail('budget evidence missing, stale or insufficient');
  return Object.freeze({ schema: 1, key, taskHash: hash, repositoryId: task.repositoryId,
    issueId: task.issueId, issueNumber: task.issueNumber, baseSha: task.baseSha,
    approvalEvidenceId: approval.evidenceId, claimedAt: new Date(now).toISOString(),
    reservedCents: budget.estimatedMaxCents, state: 'CLAIMED_UNKNOWN' });
}
function taskHash(task) {
  return digest(JSON.stringify([task.repositoryId, task.issueId, task.issueNumber,
    task.repository.toLowerCase(), task.baseSha, digest(task.prompt)]));
}
// Exclusive directory creation is the claim. A crash even before record.json is written
// consumes the key permanently. Never delete or retry automatically. Local disk only.
async function claimOffline(root, evidence, now = Date.now()) {
  const record = prepareClaim(evidence, now);
  const dir = path.join(root, record.key);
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
module.exports = { prepareClaim, taskHash, claimOffline };
