const test=require('node:test');
const assert=require('node:assert/strict');
const {taskHash}=require('../scripts/dispatch-register');
const {planClaim,planReceipt,confirmMutation}=require('../scripts/dispatch-ledger-state');
const now=Date.parse('2026-12-22T09:00:00Z'), checkedAt=new Date(now).toISOString();
function evidence(issueId=1) {
  const task={repositoryId:123,issueId,issueNumber:issueId,repository:'example/repo',baseSha:'a'.repeat(40),
    prompt:'Fixture only.',issueOpen:true};
  return { task,approval:{taskHash:taskHash(task),allowed:true,evidenceId:'fixture',checkedAt},
    budget:{month:'2026-12',onDemandDisabled:true,spentCents:10000,committedCents:1000,estimatedMaxCents:4000,checkedAt},
    inventory:{complete:true,existingTaskAgent:false,activeOrUnknownIds:[],checkedAt},
    gates:{incidentClear:true,runtimeVerified:true,projectApproved:true,followupsDisabled:true,checkedAt}};
}
const empty=()=>({id:1,scope:'AE_DISPATCH_LEDGER_V1',revision:0,nonce:'seed',
 stateJson:JSON.stringify({schema:1,activeKey:null,claims:[]})});
const applyFixture=(row,plan)=>Object.keys(plan.expected).every(k=>row[k]===plan.expected[k])?{...row,...plan.replacement}:row;
test('singleton CAS accounts for different issues and leaves WIP permanently occupied until settlement exists',()=>{
  let row=empty();
  const a=planClaim(row,evidence(1),now),b=planClaim(row,evidence(2),now);
  row=applyFixture(row,a);
  assert.equal(confirmMutation(a,[row],[row]).productionDispatchAuthorized,false);
  row=applyFixture(row,b);
  assert.throws(()=>confirmMutation(b,[row],[row]),/BLOCKED/);
  assert.throws(()=>planClaim(row,evidence(2),now),/WIP/);
  assert.throws(()=>planClaim(row,evidence(1),now),/WIP/);
  assert.equal(JSON.parse(row.stateJson).claims[0].reservedCents,4000);
});
test('receipt records only exact first run, never releases claim or automatically retries',()=>{
  let row=empty();row=applyFixture(row,planClaim(row,evidence(),now));
  const c=JSON.parse(row.stateJson).claims[0],runId='run-d3bf2ff3-868d-4493-926e-6dea06bb8617';
  const response={agent:{id:c.agentId,latestRunId:runId},run:{id:runId,agentId:c.agentId}};
  assert.throws(()=>planReceipt(row,c.taskHash,{agent:response.agent}),/BLOCKED/);
  assert.throws(()=>planReceipt(row,c.taskHash,{...response,run:{...response.run,agentId:'bad'}}),/BLOCKED/);
  const receiptPlan=planReceipt(row,c.taskHash,response);
  row=applyFixture(row,receiptPlan);
  assert.equal(confirmMutation(receiptPlan,[row],[row]).productionDispatchAuthorized,false);
  assert.equal(JSON.parse(row.stateJson).claims[0].runId,runId);
  assert.throws(()=>planReceipt(row,c.taskHash,response),/BLOCKED/);
  assert.throws(()=>planClaim(row,evidence(2),now),/WIP/);
});
test('malformed singleton, wrong namespace, stale or partial CAS response all block',()=>{
  const row=empty(),p=planClaim(row,evidence(),now);
  for(const bad of [{...row,scope:'AE_CAS_PROBE_ONLY_V1'},{...row,stateJson:'{'},{...row,stateJson:'{}'}])
    assert.throws(()=>planClaim(bad,evidence(),now),/BLOCKED/);
  const confirmed={...row,...p.replacement};
  for(const bad of [[],[row],[row,row],[{...row,...p.replacement,stateJson:'{}'}]]) {
    assert.throws(()=>confirmMutation(p,bad,[confirmed]),/BLOCKED/);
    assert.throws(()=>confirmMutation(p,[confirmed],bad),/BLOCKED/);
  }
  assert.throws(()=>confirmMutation(p,[confirmed]),/BLOCKED/);
  assert.throws(()=>confirmMutation(p,[confirmed],[]),/BLOCKED/);
  assert.throws(()=>confirmMutation(p,[confirmed],[{...confirmed,nonce:'other'}]),/BLOCKED/);
});
