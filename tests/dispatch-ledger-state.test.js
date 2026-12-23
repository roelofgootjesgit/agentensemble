const test=require('node:test');
const assert=require('node:assert/strict');
const {taskHash}=require('../scripts/dispatch-register');
const {planClaim,planPostStarted,assertFreshPostExecution,planReceipt,planReconciledReceipt,
  planReleaseNoRun,planSettlement,planProviderCreateResult,migrateState,planMigration,
  confirmMutation,agentIdFor,legacyAgentIdFor,storedAgentIdForStatus,emptyState,read,MAX_KEYS,MAX_STATE_BYTES}=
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
const inv=(agentId, extra={})=>({complete:true,paginationComplete:true,activeOrUnknownIds:[],
  runIds:[],source:'provider_get',checkedAt,agentId,...extra});
const budgetOk=(extra={})=>({month:'2026-12',onDemandDisabled:true,spentCents:1000,committedCents:0,
  estimatedMaxCents:4000,source:'owner_attestation',checkedAt,...extra});
const activeOf=row=>JSON.parse(row.stateJson).claims.find(x=>x.key===JSON.parse(row.stateJson).activeKey);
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
    originalResponse:false,agent:{id:c.agentId},run:{id:runId,agentId:c.agentId,createdAt:checkedAt},
    inventory:inv(c.agentId,{runIds:[runId]})};
  assert.throws(()=>planReconciledReceipt(row,{...ok,originalResponse:true},now),/not the original/);
  assert.throws(()=>planReconciledReceipt(row,{...ok,inventory:{...ok.inventory,runIds:[runId,'run-117489fb-7b23-4f77-8160-67cd9ce07a09']}},now),/BLOCKED/);
  row=confirm(row,planReconciledReceipt(row,ok,now));
  const after=JSON.parse(row.stateJson);
  assert.equal(after.claims[0].state,'RUN_RECORDED_RECONCILED');
  assert.equal(after.claims[0].receiptKind,'reconciled');
  assert.equal(after.activeKey,after.claims[0].key);
});
test('both recovery paths succeed only with owner decision; 404-only POST_STARTED stays occupied',()=>{
  let claimed=claim();
  const recoveryInv=inv(activeOf(claimed).agentId);
  claimed=confirm(claimed,planReleaseNoRun(claimed,{ownerDecision:owner('release_no_run'),
    inventory:recoveryInv,dispatchAbsent:true},now));
  assert.equal(JSON.parse(claimed.stateJson).activeKey,null);
  assert.equal(JSON.parse(claimed.stateJson).claims[0].state,'RELEASED_NO_RUN');
  assert.throws(()=>planClaim(claimed,evidence(1),now),/consumed key/);
  let posted=post(claim(2));
  const postedInv=inv(activeOf(posted).agentId);
  assert.throws(()=>planReleaseNoRun(posted,{ownerDecision:owner('release_no_run'),inventory:postedInv,httpStatus:404},now),/404/);
  posted=confirm(posted,planReleaseNoRun(posted,{ownerDecision:owner('release_no_run'),inventory:postedInv,
    httpStatus:404,createNotProcessed:true,pendingImpossible:true},now));
  assert.equal(JSON.parse(posted.stateJson).claims[0].state,'RELEASED_NO_RUN');
  assert.throws(()=>planClaim(posted,evidence(2),now),/consumed key/);
});
test('B1 release requires an explicitly empty runIds array on both recovery paths',()=>{
  const claimed=claim();
  const good=inv(activeOf(claimed).agentId);
  const releaseClaimed=inventory=>({ownerDecision:owner('release_no_run'),inventory,dispatchAbsent:true});
  const {runIds, ...missing}=good;
  void runIds;
  assert.throws(()=>planReleaseNoRun(claimed,releaseClaimed(missing),now),/empty runIds/);
  assert.throws(()=>planReleaseNoRun(claimed,releaseClaimed({...good,runIds:null}),now),/empty runIds/);
  assert.throws(()=>planReleaseNoRun(claimed,releaseClaimed({...good,runIds:'none'}),now),/empty runIds/);
  assert.throws(()=>planReleaseNoRun(claimed,releaseClaimed({...good,runIds:[runId]}),now),/empty runIds/);
  const released=confirm(claimed,planReleaseNoRun(claimed,releaseClaimed(good),now));
  assert.equal(JSON.parse(released.stateJson).claims[0].state,'RELEASED_NO_RUN');
  assert.throws(()=>planClaim(released,evidence(1),now),/consumed key/);
  const posted=post(claim(2));
  const postedInv=inv(activeOf(posted).agentId);
  const releasePosted=inventory=>({ownerDecision:owner('release_no_run'),inventory,httpStatus:404,
    createNotProcessed:true,pendingImpossible:true});
  const postedMissing={...postedInv};
  delete postedMissing.runIds;
  assert.throws(()=>planReleaseNoRun(posted,releasePosted(postedMissing),now),/empty runIds/);
  assert.throws(()=>planReleaseNoRun(posted,releasePosted({...postedInv,runIds:{}}),now),/empty runIds/);
  assert.throws(()=>planReleaseNoRun(posted,releasePosted({...postedInv,runIds:[runId]}),now),/empty runIds/);
  const postedReleased=confirm(posted,planReleaseNoRun(posted,releasePosted(postedInv),now));
  assert.equal(JSON.parse(postedReleased.stateJson).claims[0].state,'RELEASED_NO_RUN');
  assert.throws(()=>planClaim(postedReleased,evidence(2),now),/consumed key/);
});
test('settlement books actual costs and releases only WIP; unknown costs block',()=>{
  let row=post(claim());
  const c=JSON.parse(row.stateJson).claims[0];
  row=confirm(row,planReceipt(row,c.taskHash,receiptOf(row),'exec-1'));
  const settleInv=inv(c.agentId,{runIds:[runId]});
  assert.throws(()=>planSettlement(row,{ownerDecision:owner('settle'),inventory:settleInv,runStatus:'FINISHED',
    runId,agentId:c.agentId,costsReconciled:false,actualCents:100,budget:budgetOk()},now),/costs/);
  assert.throws(()=>planSettlement(row,{ownerDecision:owner('settle'),inventory:settleInv,runStatus:'FINISHED',
    runId,agentId:c.agentId,costsReconciled:true,actualCents:100,budget:budgetOk({estimatedMaxCents:1})},now),/budget/);
  row=confirm(row,planSettlement(row,{ownerDecision:owner('settle'),inventory:settleInv,runStatus:'FINISHED',
    runId,agentId:c.agentId,costsReconciled:true,actualCents:1200,budget:budgetOk()},now));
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
  assert.throws(()=>planReleaseNoRun(row,{inventory:inv(activeOf(row).agentId),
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
      inventory:inv(activeOf(row).agentId),dispatchAbsent:true},now));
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
test('B1 recovery reconciled receipt and settlement reject unknown source stale or future inventory',()=>{
  const claimed=claim();
  const agentId=activeOf(claimed).agentId;
  const good=inv(agentId);
  const release=inventory=>({ownerDecision:owner('release_no_run'),inventory,dispatchAbsent:true});
  assert.throws(()=>planReleaseNoRun(claimed,release({...good,source:'self_declared'}),now),/source/);
  assert.throws(()=>planReleaseNoRun(claimed,release({...good,checkedAt:'2026-12-22T08:54:59Z'}),now),/expired/);
  assert.throws(()=>planReleaseNoRun(claimed,release({...good,checkedAt:'2026-12-22T09:00:01Z'}),now),/future/);
  assert.throws(()=>planReleaseNoRun(claimed,release({...good,agentId:'bc-00000000-0000-5000-8000-000000000000'}),now),/identity/);
  const posted=post(claim(2));
  const c=activeOf(posted);
  const recon={ownerDecision:owner('reconcile_receipt'),taskHash:c.taskHash,claimedAt:c.claimedAt,
    originalResponse:false,agent:{id:c.agentId},run:{id:runId,agentId:c.agentId,createdAt:checkedAt},
    inventory:inv(c.agentId,{runIds:[runId]})};
  assert.throws(()=>planReconciledReceipt(posted,{...recon,inventory:{...recon.inventory,source:'prompt'}},now),/source/);
  assert.throws(()=>planReconciledReceipt(posted,{...recon,inventory:{...recon.inventory,checkedAt:'2026-12-22T08:54:59Z'}},now),/expired/);
  let recorded=post(claim(3));
  const rc=activeOf(recorded);
  recorded=confirm(recorded,planReceipt(recorded,rc.taskHash,{agent:{id:rc.agentId,latestRunId:runId},run:{id:runId,agentId:rc.agentId}},'exec-1'));
  const settle=inventory=>({ownerDecision:owner('settle'),inventory,runStatus:'FINISHED',runId,agentId:rc.agentId,
    costsReconciled:true,actualCents:10,budget:budgetOk()});
  assert.throws(()=>planSettlement(recorded,settle({...inv(rc.agentId,{runIds:[runId]}),source:'manual'}),now),/source/);
  assert.throws(()=>planSettlement(recorded,settle({...inv(rc.agentId,{runIds:[runId]}),checkedAt:'2026-12-22T09:00:01Z'}),now),/future/);
});
test('B2 reconciled receipt blocks missing historical or out-of-order run.createdAt',()=>{
  const posted=post(claim());
  const c=activeOf(posted);
  const base={ownerDecision:owner('reconcile_receipt'),taskHash:c.taskHash,claimedAt:c.claimedAt,
    originalResponse:false,agent:{id:c.agentId},inventory:inv(c.agentId,{runIds:[runId]})};
  assert.throws(()=>planReconciledReceipt(posted,{...base,run:{id:runId,agentId:c.agentId}},now),/createdAt missing/);
  assert.throws(()=>planReconciledReceipt(posted,{...base,run:{id:runId,agentId:c.agentId,createdAt:'2026-12-22T08:59:59Z'}},now),/historical|predates/);
  assert.throws(()=>planReconciledReceipt(posted,{...base,run:{id:runId,agentId:c.agentId,createdAt:'2026-12-22T09:00:01Z'}},now),/future/);
});
test('B3 original receipt requires the exact stored executionId',()=>{
  const posted=post(claim());
  const c=activeOf(posted);
  const response={agent:{id:c.agentId,latestRunId:runId},run:{id:runId,agentId:c.agentId}};
  assert.throws(()=>planReceipt(posted,c.taskHash,response),/executionId/);
  assert.throws(()=>planReceipt(posted,c.taskHash,response,''),/executionId/);
  assert.throws(()=>planReceipt(posted,c.taskHash,response,'exec-other'),/executionId/);
  assert.equal(JSON.parse(confirm(posted,planReceipt(posted,c.taskHash,response,'exec-1')).stateJson).claims[0].state,'RUN_RECORDED');
});
test('B4 approval ID stays single-use after settlement and RELEASED_NO_RUN',()=>{
  let released=claim(1);
  released=confirm(released,planReleaseNoRun(released,{ownerDecision:owner('release_no_run'),
    inventory:inv(activeOf(released).agentId),dispatchAbsent:true},now));
  assert.throws(()=>planClaim(released,evidence(2,{approval:{approvalId:'appr-1'}}),now),/approval ID/);
  let settled=post(claim(3));
  const c=activeOf(settled);
  settled=confirm(settled,planReceipt(settled,c.taskHash,{agent:{id:c.agentId,latestRunId:runId},run:{id:runId,agentId:c.agentId}},'exec-1'));
  settled=confirm(settled,planSettlement(settled,{ownerDecision:owner('settle'),inventory:inv(c.agentId,{runIds:[runId]}),
    runStatus:'FINISHED',runId,agentId:c.agentId,costsReconciled:true,actualCents:10,budget:budgetOk()},now));
  assert.throws(()=>planClaim(settled,evidence(4,{approval:{approvalId:'appr-3'}}),now),/approval ID/);
  assert.equal(JSON.parse(settled.stateJson).claims.find(x=>x.approvalId==='appr-3').state,'SETTLED');
});
test('N1 storedAgentIdForStatus uses claim agentId and never falls back automatically',()=>{
  const row=claim();
  const c=activeOf(row);
  assert.equal(storedAgentIdForStatus(c),c.agentId);
  assert.throws(()=>storedAgentIdForStatus(c,{storedAgentId:legacyAgentIdFor({repository:'example/repo',issueNumber:1})}),/stored V2/);
  assert.throws(()=>storedAgentIdForStatus(c,{legacyHistoricalRecord:true,historicalAgentId:c.agentId}),/verified historical/);
  assert.equal(storedAgentIdForStatus({...c,agentId:legacyAgentIdFor({repository:'example/repo',issueNumber:1})},
    {legacyHistoricalRecord:true,legacyVerified:true,
      historicalAgentId:legacyAgentIdFor({repository:'example/repo',issueNumber:1})}),
    legacyAgentIdFor({repository:'example/repo',issueNumber:1}));
});
test('N2 settlement requires complete fresh matching budget evidence',()=>{
  let row=post(claim());
  const c=activeOf(row);
  row=confirm(row,planReceipt(row,c.taskHash,{agent:{id:c.agentId,latestRunId:runId},run:{id:runId,agentId:c.agentId}},'exec-1'));
  const base={ownerDecision:owner('settle'),inventory:inv(c.agentId,{runIds:[runId]}),runStatus:'FINISHED',
    runId,agentId:c.agentId,costsReconciled:true,actualCents:10};
  assert.throws(()=>planSettlement(row,base,now),/budget/);
  assert.throws(()=>planSettlement(row,{...base,budget:budgetOk({checkedAt:'2026-12-22T08:54:59Z'})},now),/expired/);
  assert.throws(()=>planSettlement(row,{...base,budget:budgetOk({checkedAt:'2026-12-22T09:00:01Z'})},now),/future/);
  assert.throws(()=>planSettlement(row,{...base,budget:budgetOk({spentCents:undefined})},now),/budget/);
  assert.throws(()=>planSettlement(row,{...base,budget:budgetOk({estimatedMaxCents:3999})},now),/budget/);
});
