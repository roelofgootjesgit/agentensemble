const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const {prepareClaim,taskHash,claimOffline,productionGates,assertProductionDispatchAllowed} = require('../scripts/dispatch-register');
const now = Date.parse('2026-12-22T09:00:00Z');
const checkedAt = new Date(now).toISOString();
function fixture() {
  const task = {repositoryId:123,issueId:456,issueNumber:7,repository:'example/repo',
    baseSha:'a'.repeat(40),prompt:'Fixture.',issueOpen:true,source:'github_get',checkedAt};
  return {task,approval:{taskHash:taskHash(task),allowed:true,evidenceId:'fixture-approval',
    approvalId:'approval-1',reservedCents:4000,source:'owner_only_trigger',checkedAt},
    budget:{month:'2026-12',onDemandDisabled:true,spentCents:10000,committedCents:1000,estimatedMaxCents:4000,
      source:'owner_attestation',checkedAt},
    inventory:{complete:true,paginationComplete:true,existingTaskAgent:false,existingLegacyAgent:false,
      unknownIdentity:false,activeOrUnknownIds:[],source:'provider_get',checkedAt},
    gates:{incidentClear:true,runtimeVerified:true,projectApproved:true,followupsDisabled:true,
      source:'mixed',checkedAt},
    runtime:{builderVerified:true,reviewerVerified:true,source:'runtime_probe',checkedAt}};
}
test('exact approval, known runtime/incident, complete inventory and EUR 150 boundary', () => {
  assert.equal(prepareClaim(fixture(),now).key,'123:456');
  for (const edit of [
    f=>f.task.baseSha='b'.repeat(40), f=>f.task.prompt='changed', f=>f.task.issueOpen=false,
    f=>f.approval.allowed='true', f=>f.approval.checkedAt='2026-12-22T08:54:59Z',
    f=>f.gates.incidentClear=false, f=>f.gates.followupsDisabled=false,
    f=>f.gates.runtimeVerified=false, f=>f.inventory.complete=false,
    f=>f.inventory.paginationComplete=false, f=>f.inventory.existingTaskAgent=true,
    f=>f.inventory.existingLegacyAgent=true, f=>f.inventory.unknownIdentity=true,
    f=>f.inventory.activeOrUnknownIds=['unknown'],
    f=>f.budget.estimatedMaxCents=4001, f=>f.budget.onDemandDisabled=false,
    f=>f.budget.month='2026-11', f=>f.budget.spentCents=-1,
    f=>f.task.checkedAt='2026-12-22T08:54:59Z', f=>f.runtime.checkedAt='2026-12-22T08:54:59Z',
    f=>f.runtime.builderVerified=false, f=>f.approval.source='github_comment',
    f=>f.approval.githubAuthor='owner', f=>delete f.task.source, f=>delete f.inventory.source,
  ]) {const f=fixture();edit(f);assert.throws(()=>prepareClaim(f,now),/BLOCKED/);}
});
test('owner-only authorization remains blocked and never authorizes production dispatch', () => {
  assert.equal(productionGates().ownerOnlyAuthorization,'BLOCKED');
  assert.equal(productionGates().legacyAgentIdVerification,'BLOCKED');
  assert.equal(productionGates().issueNumberBoundToIssueId,'BLOCKED');
  assert.equal(productionGates().ledgerAgentIdRead,'BLOCKED');
  assert.equal(productionGates().productionDispatchAuthorized,false);
  assert.throws(()=>assertProductionDispatchAllowed(),/owner-only/);
});
test('concurrent claims and later replay: one exclusive winner, same issue survives base change', async t=>{
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'ae-claim-'));
  t.after(()=>fs.rm(root,{recursive:true,force:true}));
  const settled=await Promise.allSettled(Array.from({length:16},()=>claimOffline(root,fixture(),now)));
  assert.equal(settled.filter(x=>x.status==='fulfilled').length,1);
  assert.equal(settled.filter(x=>x.status==='rejected').length,15);
  const saved=JSON.parse(await fs.readFile(path.join(root,'123_456','record.json'),'utf8'));
  assert.equal(saved.state,'CLAIMED_UNKNOWN');
  assert.equal(saved.taskHash,taskHash(fixture().task));
  const next=fixture();next.task.baseSha='b'.repeat(40);next.approval.taskHash=taskHash(next.task);
  await assert.rejects(claimOffline(root,next,now),/already exists/);
});
test('crash between exclusive claim and record, missing storage: fail closed, no retry', async t=>{
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'ae-claim-'));
  t.after(()=>fs.rm(root,{recursive:true,force:true}));
  await fs.mkdir(path.join(root,'123_456'));
  await assert.rejects(claimOffline(root,fixture(),now),/already exists/);
  await assert.rejects(claimOffline(path.join(root,'missing'),fixture(),now),/storage unavailable/);
});
