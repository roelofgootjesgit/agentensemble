const test=require('node:test');
const assert=require('node:assert/strict');
const {taskHash}=require('../scripts/dispatch-register');
const {planClaim,planPostStarted,assertFreshPostExecution,planReceipt,planReconciledReceipt,
  planReleaseNoRun,planSettlement,planProviderCreateResult,migrateState,planMigration,
  confirmMutation,agentIdFor,legacyAgentIdFor,emptyState,read,MAX_KEYS,MAX_STATE_BYTES}=
  require('../scripts/dispatch-ledger-state');
const now=Date.parse('2026-12-22T09:00:00Z'), checkedAt=new Date(now).toISOString();
function evidence(issueId=1, edits={}) {
  const task={repositoryId:123,issueId,issueNumber:issueId,repository:'example/repo',baseSha:'a'.repeat(40),
    prompt:'Fixture only.',issueOpen:true,source:'github_get',checkedAt,...edits.task};
  return { task,approval:{taskHash:taskHash(task),allowed:true,evidenceId:'fixture',approvalId:'appr-'+issueId,
      reservedCents:4000,source:'owner_only_trigger',checkedAt,...edits.approval},
    budget:{month:'2026-12',onDemandDisabled:true,spentCents:1000,committedCents:0,estimatedMaxCents:4000,
      source:'owner_attestation',checkedAt,...edits.budget},
    inventory:{complete:true,paginationComplete:true,existingTaskAgent:false,existingLegacyAgent:false,
      unknownIdentity:false,activeOrUnknownIds:[],source:'provider_get',checkedAt,...edits.inventory},
    gates:{incidentClear:true,runtimeVerified:true,projectApproved:true,followupsDisabled:true,
      source:'mixed',checkedAt,...edits.gates},
    runtime:{builderVerified:true,reviewerVerified:true,source:'runtime_probe',checkedAt,...edits.runtime}};
}
const owner=(action)=>({allowed:true,action,decisionId:'dec-'+action,source:'owner_only_trigger',checkedAt});
const empty=()=>({id:1,scope:'AE_DISPATCH_LEDGER_V1',revision:0,nonce:'seed',
  stateJson:JSON.stringify(emptyState())});
const applyFixture=(row,plan)=>Object.keys(plan.expected).every(k=>row[k]===plan.expected[k])?{...row,...plan.replacement}:row;
const confirm=(row,plan)=>{
  row=applyFixture(row,plan);
  assert.equal(confirmMutation(plan,[row],[row]).productionDispatchAuthorized,false);
  return row;
};
const claim=(issueId=1,row=empty())=>confirm(row,planClaim(row,evidence(issueId),now));
const post=(row,executionId='exec-1')=>{
  const c=JSON.parse(row.stateJson).claims.find(x=>x.key===JSON.parse(row.stateJson).activeKey);
  return confirm(row,planPostStarted(row,{executionId,taskHash:c.taskHash,now}));
};
const runId='run-d3bf2ff3-868d-4493-926e-6dea06bb8617';
const receiptOf=row=>{
  const c=JSON.parse(row.stateJson).claims.find(x=>x.state==='POST_STARTED');
  return {agent:{id:c.agentId,latestRunId:runId},run:{id:runId,agentId:c.agentId}};
};

test('V2 agent ID uses immutable repository and issue IDs and ignores rename',()=>{
  const a=agentIdFor({repositoryId:123,issueId:456,repository:'example/repo',issueNumber:7});
  const b=agentIdFor({repositoryId:123,issueId:456,repository:'renamed/other',issueNumber:99});
  assert.equal(a,b);
  assert.match(a,/^bc-[a-f0-9-]{36}$/);
  assert.notEqual(a,legacyAgentIdFor({repository:'example/repo',issueNumber:7}));
  assert.notEqual(a,agentIdFor({repositoryId:124,issueId:456}));
});
test('claim race, stale snapshot, consumed keys and WIP occupancy fail closed',()=>{
  let row=empty();
  const a=planClaim(row,evidence(1),now),b=planClaim(row,evidence(2),now);
  row=confirm(row,a);
  row=applyFixture(row,b);
  assert.throws(()=>confirmMutation(b,[row],[row]),/BLOCKED/);
  assert.throws(()=>planClaim(row,evidence(2),now),/WIP/);
  assert.throws(()=>planClaim(row,evidence(1),now),/WIP/);
  const claimed=JSON.parse(row.stateJson);
  assert.equal(claimed.schema,2);
  assert.equal(claimed.claims[0].agentId,agentIdFor(evidence(1).task));
  assert.equal(claimed.reservation.reservedCents,4000);
});
test('POST_STARTED CAS is irreversible and only the same execution may be considered',()=>{
  let row=post(claim());
  const s=JSON.parse(row.stateJson);
  assert.equal(s.claims[0].state,'POST_STARTED');
  assert.equal(s.activeKey,s.claims[0].key);
  assert.throws(()=>planPostStarted(row,{executionId:'exec-2',taskHash:s.claims[0].taskHash,now}),/BLOCKED/);
  assert.throws(()=>assertFreshPostExecution(row,'exec-other'),/BLOCKED/);
  assert.throws(()=>assertFreshPostExecution(row,'exec-1'),/owner-only/);
  const raced=planPostStarted(claim(),{executionId:'exec-a',taskHash:JSON.parse(claim().stateJson).claims[0].taskHash,now});
  const start=claim();
  const first=planPostStarted(start,{executionId:'exec-a',taskHash:JSON.parse(start.stateJson).claims[0].taskHash,now});
  const second=planPostStarted(start,{executionId:'exec-b',taskHash:JSON.parse(start.stateJson).claims[0].taskHash,now});
  const winner=confirm(start,first);
  const loser=applyFixture(winner,second);
  assert.throws(()=>confirmMutation(second,[loser],[loser]),/BLOCKED/);
  assert.equal(JSON.parse(winner.stateJson).claims[0].executionId,'exec-a');
  void raced;
});
test('receipt requires POST_STARTED and never releases WIP; O2',()=>{
  let row=claim();
  const c=JSON.parse(row.stateJson).claims[0];
  const response={agent:{id:c.agentId,latestRunId:runId},run:{id:runId,agentId:c.agentId}};
  assert.throws(()=>planReceipt(row,c.taskHash,response,'exec-1'),/BLOCKED/);
  row=post(row);
  assert.throws(()=>planReceipt(row,c.taskHash,{agent:response.agent},'exec-1'),/BLOCKED/);
  assert.throws(()=>planReceipt(row,c.taskHash,{...response,run:{...response.run,agentId:'bad'}},'exec-1'),/BLOCKED/);
  row=confirm(row,planReceipt(row,c.taskHash,receiptOf(row),'exec-1'));
  const after=JSON.parse(row.stateJson);
  assert.equal(after.claims[0].state,'RUN_RECORDED');
  assert.equal(after.claims[0].receiptKind,'original');
  assert.equal(after.activeKey,after.claims[0].key);
  assert.throws(()=>planClaim(row,evidence(2),now),/WIP/);
});
test('reconciled receipt is not the original response and keeps WIP occupied',()=>{
  let row=post(claim());
  const c=JSON.parse(row.stateJson).claims[0];
  const ok={ownerDecision:owner('reconcile_receipt'),taskHash:c.taskHash,claimedAt:c.claimedAt,
    originalResponse:false,agent:{id:c.agentId},run:{id:runId,agentId:c.agentId},
    inventory:{complete:true,paginationComplete:true,activeOrUnknownIds:[],runIds:[runId]}};
  assert.throws(()=>planReconciledReceipt(row,{...ok,originalResponse:true},now),/not the original/);
  assert.throws(()=>planReconciledReceipt(row,{...ok,inventory:{...ok.inventory,runIds:[runId,'run-117489fb-7b23-4f77-8160-67cd9ce07a09']}},now),/extra/);
  row=confirm(row,planReconciledReceipt(row,ok,now));
  const after=JSON.parse(row.stateJson);
  assert.equal(after.claims[0].state,'RUN_RECORDED_RECONCILED');
  assert.equal(after.claims[0].receiptKind,'reconciled');
  assert.equal(after.activeKey,after.claims[0].key);
});
test('both recovery paths succeed only with owner decision; 404-only POST_STARTED stays occupied',()=>{
  let claimed=claim();
  const inv={complete:true,paginationComplete:true,activeOrUnknownIds:[]};
  claimed=confirm(claimed,planReleaseNoRun(claimed,{ownerDecision:owner('release_no_run'),
    inventory:inv,dispatchAbsent:true},now));
  assert.equal(JSON.parse(claimed.stateJson).activeKey,null);
  assert.equal(JSON.parse(claimed.stateJson).claims[0].state,'RELEASED_NO_RUN');
  assert.throws(()=>planClaim(claimed,evidence(1),now),/consumed key/);
  let posted=post(claim(2));
  assert.throws(()=>planReleaseNoRun(posted,{ownerDecision:owner('release_no_run'),inventory:inv,httpStatus:404},now),/404/);
  posted=confirm(posted,planReleaseNoRun(posted,{ownerDecision:owner('release_no_run'),inventory:inv,
    httpStatus:404,createNotProcessed:true,pendingImpossible:true},now));
  assert.equal(JSON.parse(posted.stateJson).claims[0].state,'RELEASED_NO_RUN');
});
test('settlement books actual costs and releases only WIP; unknown costs block',()=>{
  let row=post(claim());
  const c=JSON.parse(row.stateJson).claims[0];
  row=confirm(row,planReceipt(row,c.taskHash,receiptOf(row),'exec-1'));
  const inv={complete:true,paginationComplete:true,activeOrUnknownIds:[]};
  assert.throws(()=>planSettlement(row,{ownerDecision:owner('settle'),inventory:inv,runStatus:'FINISHED',
    runId,agentId:c.agentId,costsReconciled:false,actualCents:100},now),/costs/);
  assert.throws(()=>planSettlement(row,{ownerDecision:owner('settle'),inventory:inv,runStatus:'FINISHED',
    runId,agentId:c.agentId,costsReconciled:true,actualCents:100,budget:{estimatedMaxCents:1}},now),/budget drift/);
  row=confirm(row,planSettlement(row,{ownerDecision:owner('settle'),inventory:inv,runStatus:'FINISHED',
    runId,agentId:c.agentId,costsReconciled:true,actualCents:1200},now));
  const after=JSON.parse(row.stateJson);
  assert.equal(after.activeKey,null);
  assert.equal(after.reservation,null);
  assert.equal(after.claims[0].state,'SETTLED');
  assert.equal(after.claims[0].agentId,c.agentId);
  assert.equal(after.claims[0].actualCents,1200);
  let next=confirm(row,planClaim(row,evidence(2),now));
  assert.equal(JSON.parse(next.stateJson).claims.length,2);
});
test('O1 uncertain POST_STARTED without recovery evidence keeps WIP permanently occupied',()=>{
  const row=post(claim());
  assert.throws(()=>planClaim(row,evidence(2),now),/WIP/);
  assert.throws(()=>planReleaseNoRun(row,{inventory:{complete:true,paginationComplete:true,activeOrUnknownIds:[]},
    httpStatus:404,createNotProcessed:true,pendingImpossible:true},now),/owner decision/);
  assert.equal(JSON.parse(row.stateJson).claims[0].state,'POST_STARTED');
});
test('provider 409 and unknown contract stop without follow-up POST',()=>{
  assert.throws(()=>planProviderCreateResult(409),/GET reconciliation only/);
  assert.throws(()=>planProviderCreateResult('timeout'),/BLOCKED/);
  assert.throws(()=>planProviderCreateResult(201),/contract unknown/);
});
test('lossless V1 migration preserves stored agentId and consumed identity',()=>{
  const v1={schema:1,activeKey:'456',claims:[{schema:1,key:'456',taskHash:'a'.repeat(64),repositoryId:123,
    issueId:456,issueNumber:7,baseSha:'b'.repeat(40),approvalEvidenceId:'old',claimedAt:checkedAt,
    reservedCents:4000,state:'CLAIMED_UNKNOWN',agentId:'bc-9fea3911-0342-55b7-86f1-cfe577c5ab1b'}]};
  const migrated=JSON.parse(migrateState(JSON.stringify(v1)));
  assert.equal(migrated.schema,2);
  assert.equal(migrated.claims[0].agentId,'bc-9fea3911-0342-55b7-86f1-cfe577c5ab1b');
  assert.equal(migrated.claims[0].key,'123:456');
  assert.equal(migrated.claims[0].legacyKey,'456');
  assert.throws(()=>migrateState(JSON.stringify({schema:9,claims:[]})),/unknown schema/);
  const row={id:1,scope:'AE_DISPATCH_LEDGER_V1',revision:0,nonce:'seed',stateJson:JSON.stringify(v1)};
  const plan=planMigration(row);
  const confirmed=applyFixture(row,plan);
  assert.equal(confirmMutation(plan,[confirmed],[confirmed]).productionDispatchAuthorized,false);
});
test('capacity limits are fail-closed at 64 keys and 65536 UTF-8 bytes',()=>{
  let row=empty();
  for(let i=1;i<=MAX_KEYS;i++) {
    row=claim(i,row);
    const c=JSON.parse(row.stateJson).claims.find(x=>x.state==='CLAIMED_UNKNOWN');
    row=confirm(row,planReleaseNoRun(row,{ownerDecision:owner('release_no_run'),
      inventory:{complete:true,paginationComplete:true,activeOrUnknownIds:[]},dispatchAbsent:true},now));
    void c;
  }
  assert.equal(JSON.parse(row.stateJson).claims.length,MAX_KEYS);
  assert.throws(()=>planClaim(row,evidence(MAX_KEYS+1),now),/capacity/);
  const huge='{"schema":2,"activeKey":null,"reservation":null,"claims":[],"pad":"'+'x'.repeat(MAX_STATE_BYTES)+'"}';
  assert.ok(Buffer.byteLength(huge,'utf8')>MAX_STATE_BYTES);
  assert.throws(()=>read({...empty(),stateJson:huge}),/capacity/);
  const euro=JSON.stringify({schema:2,activeKey:null,reservation:null,claims:[],pad:'€'.repeat(10)});
  assert.ok(Buffer.byteLength(euro,'utf8')>euro.length);
});
test('malformed singleton, wrong namespace, stale or partial CAS response all block',()=>{
  const row=empty(),p=planClaim(row,evidence(),now);
  for(const bad of [{...row,scope:'AE_CAS_PROBE_ONLY_V1'},{...row,stateJson:'{'},{...row,stateJson:'{}'},
    {...row,stateJson:JSON.stringify({schema:1,activeKey:null,claims:[]})}])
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
test('legacy or unknown inventory identity blocks a new claim',()=>{
  assert.throws(()=>planClaim(empty(),evidence(1,{inventory:{existingLegacyAgent:true}}),now),/BLOCKED/);
  assert.throws(()=>planClaim(empty(),evidence(1,{inventory:{unknownIdentity:true}}),now),/BLOCKED/);
});
test('spoofed GitHub approval and stale gates block claim planning',()=>{
  assert.throws(()=>planClaim(empty(),evidence(1,{approval:{source:'github_comment'}}),now),/GitHub/);
  assert.throws(()=>planClaim(empty(),evidence(1,{budget:{checkedAt:'2026-12-22T08:54:59Z'}}),now),/BLOCKED/);
});
