// Private n8n singleton-row production adapter V2 contract.
// Plans CAS mutations only. Never performs a network/storage or provider call.
const {randomUUID,createHash} = require('node:crypto');
const {prepareClaim,requireOwnerDecision,requireInventoryEvidence,requireBudgetEvidence,
  productionGates,assertProductionDispatchAllowed,
  PROVIDER_CREATE_CONTRACT_PROVEN} = require('./dispatch-register');
const scope = 'AE_DISPATCH_LEDGER_V1';
const MAX_KEYS = 64;
const MAX_STATE_BYTES = 65536;
const AGENT_NS = Buffer.from('6ba7b8119dad11d180b400c04fd430c8','hex');
const ACTIVE_STATES = ['CLAIMED_UNKNOWN','POST_STARTED','RUN_RECORDED','RUN_RECORDED_RECONCILED'];
const RELEASED_STATES = ['RELEASED_NO_RUN','SETTLED'];
const ALL_STATES = ACTIVE_STATES.concat(RELEASED_STATES);
const TERMINAL_RUN = ['FINISHED','ERROR','CANCELLED','EXPIRED'];
const sha = v=>typeof v==='string' && /^[a-f0-9]{40}$/.test(v);
const runIdOk = v=>/^run-[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(v||'');
const agentOk = v=>/^bc-[a-f0-9-]{36}$/.test(v||'');
const execOk = v=>typeof v==='string' && /^[a-zA-Z0-9_-]{1,128}$/.test(v);
const nonceOk = v=>typeof v==='string' && /^[a-zA-Z0-9_-]{1,80}$/.test(v);
const fail = message=>{throw new Error('BLOCKED: '+message);};
function uuidv5(name) {
  const h=createHash('sha1').update(AGENT_NS).update(name).digest();
  h[6]=(h[6]&15)|80;h[8]=(h[8]&63)|128;
  const x=h.subarray(0,16).toString('hex');
  return 'bc-'+[x.slice(0,8),x.slice(8,12),x.slice(12,16),x.slice(16,20),x.slice(20)].join('-');
}
function agentIdFor(task) {
  if(!task || !Number.isSafeInteger(task.repositoryId) || task.repositoryId<1 ||
     !Number.isSafeInteger(task.issueId) || task.issueId<1)
    fail('immutable repository and issue IDs required for agent identity');
  // Canonical UUIDv5 input: fixed namespace, version 5, unambiguous JSON serialization.
  return uuidv5(JSON.stringify(['AE_AGENT_ID_V2', task.repositoryId, task.issueId]));
}
function legacyAgentIdFor(task) {
  if(!task || typeof task.repository!=='string' || !Number.isSafeInteger(task.issueNumber) || task.issueNumber<1)
    fail('legacy agent identity requires repository name and issue number');
  return uuidv5('https://github.com/'+task.repository.toLowerCase()+'#issue-'+task.issueNumber);
}
function utf8Bytes(value) {
  return Buffer.byteLength(String(value),'utf8');
}
function emptyState() {
  return {schema:2,activeKey:null,reservation:null,claims:[]};
}
function consumed(state, key, repositoryId, issueId) {
  return state.claims.some(c => c.key===key ||
    (c.repositoryId===repositoryId && c.issueId===issueId) ||
    c.legacyKey===key);
}
function approvalConsumed(state, approvalId) {
  return typeof approvalId==='string' && !!approvalId &&
    state.claims.some(c => c.approvalId===approvalId);
}
function storedAgentIdForStatus(claim, input={}) {
  if(!claim || !agentOk(claim.agentId)) fail('stored V2 agent identity missing');
  if(input.legacyHistoricalRecord===true) {
    if(input.legacyVerified!==true || !agentOk(input.historicalAgentId) ||
       input.historicalAgentId!==claim.agentId)
      fail('legacy identity allowed only for an explicitly verified historical record');
    return claim.agentId;
  }
  if(input.storedAgentId && input.storedAgentId!==claim.agentId)
    fail('status/review agent identity does not match the stored V2 agentId');
  return claim.agentId; // never derive or fall back to a legacy name/number identity
}
function requireRunCreatedAt(run, claim, now) {
  if(!run || typeof run.createdAt!=='string') fail('run.createdAt missing');
  const created=Date.parse(run.createdAt);
  const started=Date.parse(claim.postStartedAt);
  if(!Number.isFinite(created) || !Number.isFinite(started)) fail('run or POST_STARTED timestamp invalid');
  if(created>now) fail('run.createdAt is in the future');
  if(created<started) fail('historical run predates POST_STARTED');
  if(created<Date.parse(claim.claimedAt)) fail('run.createdAt precedes claim time');
}
function reservationOf(claim) {
  return {key:claim.key,reservedCents:claim.reservedCents,taskHash:claim.taskHash,claimedAt:claim.claimedAt};
}
function validateClaim(c) {
  if(!c || typeof c.key!=='string' || !c.key ||
    !ALL_STATES.includes(c.state) || !sha(c.baseSha) ||
    !/^[a-f0-9]{64}$/.test(c.taskHash||'') || !agentOk(c.agentId) ||
    !Number.isSafeInteger(c.repositoryId) || c.repositoryId<1 ||
    !Number.isSafeInteger(c.issueId) || c.issueId<1 ||
    !Number.isSafeInteger(c.reservedCents) || c.reservedCents<0)
    fail('invalid claim entry');
  if(c.state==='POST_STARTED' || c.state==='RUN_RECORDED' || c.state==='RUN_RECORDED_RECONCILED' ||
     (c.state==='SETTLED' && c.postStartedAt) || (c.state==='RELEASED_NO_RUN' && c.postStartedAt)) {
    if(c.state!=='RELEASED_NO_RUN' || c.executionId) {
      if(c.state==='POST_STARTED' || c.executionId) {
        if(!execOk(c.executionId) || !nonceOk(c.postNonce) || c.postTaskHash!==c.taskHash ||
           typeof c.postStartedAt!=='string' || !Number.isFinite(Date.parse(c.postStartedAt)))
          fail('invalid POST_STARTED claim fields');
      }
    }
  }
  if((c.state==='RUN_RECORDED' || c.state==='RUN_RECORDED_RECONCILED' ||
      (c.state==='SETTLED' && c.runId)) && !runIdOk(c.runId))
    fail('invalid recorded run identity');
  if(c.state==='RUN_RECORDED' && c.receiptKind!=='original') fail('original receipt required');
  if(c.state==='RUN_RECORDED_RECONCILED' && c.receiptKind!=='reconciled')
    fail('reconciled receipt must not claim to be the original response');
  if(c.state==='SETTLED' && (!Number.isSafeInteger(c.actualCents) || c.actualCents<0))
    fail('settlement requires known actual costs');
}
function validateState(s) {
  if(!s || s.schema!==2 || !Array.isArray(s.claims) || s.claims.length>MAX_KEYS)
    fail('invalid or unsupported ledger state');
  const keys=new Set();
  for(const c of s.claims) {
    validateClaim(c);
    if(keys.has(c.key)) fail('duplicate consumed key');
    keys.add(c.key);
  }
  const active=s.claims.filter(c=>ACTIVE_STATES.includes(c.state));
  if(active.length>1) fail('account WIP occupied by more than one claim');
  if(s.activeKey===null) {
    if(active.length || s.reservation!==null) fail('invalid or unsupported ledger state');
  } else {
    if(typeof s.activeKey!=='string' || active.length!==1 || active[0].key!==s.activeKey)
      fail('invalid or unsupported ledger state');
    const r=s.reservation;
    if(!r || r.key!==s.activeKey || r.taskHash!==active[0].taskHash ||
       r.reservedCents!==active[0].reservedCents)
      fail('invalid reservation');
  }
  return s;
}
function read(row) {
  if(!row || row.scope!==scope || !Number.isSafeInteger(row.id) || row.id<1 ||
    !Number.isSafeInteger(row.revision) || row.revision<0 || row.revision>=Number.MAX_SAFE_INTEGER ||
    typeof row.nonce!=='string' || !nonceOk(row.nonce) ||
    typeof row.stateJson!=='string') fail('unverified ledger row');
  if(utf8Bytes(row.stateJson)>MAX_STATE_BYTES) fail('ledger state exceeds capacity limit');
  let s;try{s=JSON.parse(row.stateJson);}catch{fail('invalid ledger state');}
  if(s && s.schema===1) fail('schema V1 requires offline migration');
  return validateState(s);
}
function mutation(row,state) {
  validateState(state);
  if(state.claims.length>MAX_KEYS) fail('historical key capacity exceeded');
  const stateJson=JSON.stringify(state);
  if(utf8Bytes(stateJson)>MAX_STATE_BYTES) fail('planned ledger mutation exceeds capacity limit');
  return {expected:{id:row.id,scope,revision:row.revision,nonce:row.nonce,stateJson:row.stateJson},
    replacement:{revision:row.revision+1,nonce:randomUUID(),stateJson},
    productionDispatchAuthorized:false, gates:productionGates()};
}
function replaceActive(s, claim) {
  const claims=s.claims.map(c=>c.key===claim.key?claim:c);
  const active=ACTIVE_STATES.includes(claim.state);
  return {schema:2,activeKey:active?claim.key:null,reservation:active?reservationOf(claim):null,claims};
}
function activeClaim(s) {
  const c=s.claims.find(x=>x.key===s.activeKey);
  if(!c) fail('missing active claim');
  return c;
}
function planClaim(row,evidence,now) {
  const s=read(row);
  if(s.activeKey!==null) fail('account WIP occupied; reconcile only');
  if(s.claims.length>=MAX_KEYS) fail('historical key capacity exceeded');
  const c=prepareClaim(evidence,now);
  if(consumed(s,c.key,c.repositoryId,c.issueId)) fail('consumed key; reconcile only');
  if(approvalConsumed(s,c.approvalId)) fail('approval ID already consumed');
  if(evidence.inventory?.existingLegacyAgent===true || evidence.inventory?.unknownIdentity===true)
    fail('legacy or unknown agent identity blocks dispatch');
  const claim={...c,agentId:agentIdFor(evidence.task)};
  return mutation(row,{schema:2,activeKey:claim.key,reservation:reservationOf(claim),claims:s.claims.concat([claim])});
}
function planPostStarted(row, {executionId, taskHash, now=Date.now()}={}) {
  const s=read(row),c=activeClaim(s);
  if(c.state!=='CLAIMED_UNKNOWN' || c.taskHash!==taskHash || !execOk(executionId))
    fail('POST_STARTED requires a confirmed CLAIMED_UNKNOWN claim and execution identity');
  if(!Number.isSafeInteger(now) || now<0) fail('invalid POST_STARTED time');
  const next={...c,state:'POST_STARTED',executionId,postNonce:randomUUID(),postTaskHash:taskHash,
    postStartedAt:new Date(now).toISOString()};
  return mutation(row,replaceActive(s,next));
}
function assertFreshPostExecution(row, executionId) {
  const s=read(row),c=activeClaim(s);
  if(c.state!=='POST_STARTED' || c.executionId!==executionId)
    fail('only the same fresh execution may reach POST');
  // Stored POST_STARTED is irreversible evidence, not permission to replay POST.
  assertProductionDispatchAllowed();
}
function planReceipt(row,expectedTaskHash,response,executionId) {
  const s=read(row),c=activeClaim(s);
  const a=response?.agent,r=response?.run;
  if(!execOk(executionId) || c.executionId!==executionId)
    fail('original receipt requires the exact stored executionId');
  if(!c || c.state!=='POST_STARTED' || c.taskHash!==expectedTaskHash ||
     a?.id!==c.agentId || r?.agentId!==c.agentId || !runIdOk(r?.id) ||
     (a.latestRunId && a.latestRunId!==r.id))
    fail('uncertain or mismatched first response; reconcile only');
  return mutation(row,replaceActive(s,{...c,state:'RUN_RECORDED',runId:r.id,receiptKind:'original'}));
}
function planReconciledReceipt(row, evidence, now=Date.now()) {
  const s=read(row),c=activeClaim(s);
  if(c.state!=='POST_STARTED') fail('reconciled receipt requires POST_STARTED');
  requireOwnerDecision(evidence?.ownerDecision, now, 'reconcile_receipt');
  const inv=evidence?.inventory, run=evidence?.run, agent=evidence?.agent;
  requireInventoryEvidence(inv, now, {agentId:c.agentId, runId:run?.id});
  if(!agent || agent.id!==c.agentId || !run || run.agentId!==c.agentId || !runIdOk(run.id) ||
     evidence.taskHash!==c.taskHash || evidence.claimedAt!==c.claimedAt)
    fail('reconciled identity, claim time or task context mismatch');
  requireRunCreatedAt(run, c, now);
  if(evidence.originalResponse===true)
    fail('reconciled receipt is not the original provider response');
  return mutation(row,replaceActive(s,{...c,state:'RUN_RECORDED_RECONCILED',runId:run.id,receiptKind:'reconciled'}));
}
function requireEmptyReleaseRunIds(inventory) {
  if(!inventory || !Array.isArray(inventory.runIds) || inventory.runIds.length)
    fail('release inventory requires an explicitly empty runIds array');
}
function planReleaseNoRun(row, evidence, now=Date.now()) {
  const s=read(row),c=activeClaim(s);
  requireOwnerDecision(evidence?.ownerDecision, now, 'release_no_run');
  requireInventoryEvidence(evidence?.inventory, now, {agentId:c.agentId});
  requireEmptyReleaseRunIds(evidence?.inventory);
  if(c.state==='CLAIMED_UNKNOWN') {
    if(evidence.dispatchAbsent!==true || evidence.postStarted===true)
      fail('CLAIMED_UNKNOWN recovery requires confirmed absence of dispatch');
    return mutation(row,replaceActive(s,{...c,state:'RELEASED_NO_RUN',
      ownerDecisionId:evidence.ownerDecision.decisionId}));
  }
  if(c.state!=='POST_STARTED') fail('RELEASED_NO_RUN is not allowed from this state');
  // 404 or a time window alone is insufficient.
  if(evidence.httpStatus===404 && evidence.createNotProcessed!==true)
    fail('404 or time window alone cannot release POST_STARTED');
  if(evidence.createNotProcessed!==true || evidence.pendingImpossible!==true ||
     evidence.httpStatus!==404 || evidence.timeWindowOnly===true)
    fail('POST_STARTED release requires positive proof that create was not processed');
  return mutation(row,replaceActive(s,{...c,state:'RELEASED_NO_RUN',
    ownerDecisionId:evidence.ownerDecision.decisionId}));
}
function planSettlement(row, evidence, now=Date.now()) {
  const s=read(row),c=activeClaim(s);
  if(c.state!=='RUN_RECORDED' && c.state!=='RUN_RECORDED_RECONCILED')
    fail('settlement requires a recorded run');
  requireOwnerDecision(evidence?.ownerDecision, now, 'settle');
  requireInventoryEvidence(evidence?.inventory, now, {agentId:c.agentId, runId:c.runId});
  if(!TERMINAL_RUN.includes(evidence?.runStatus) ||
     evidence?.runId!==c.runId || evidence?.agentId!==c.agentId)
    fail('settlement requires terminal known run and complete inventory');
  requireBudgetEvidence(evidence?.budget, now, c.reservedCents);
  if(!Number.isSafeInteger(evidence?.actualCents) || evidence.actualCents<0 ||
     evidence.costsReconciled!==true || evidence.costAttributionUnclear===true)
    fail('unknown or unreconciled costs block WIP release');
  return mutation(row,replaceActive(s,{...c,state:'SETTLED',actualCents:evidence.actualCents,
    settledAt:new Date(now).toISOString(),ownerDecisionId:evidence.ownerDecision.decisionId}));
}
function planProviderCreateResult(status) {
  if(status===409 || status===401 || status===404 || status===422 || status==='timeout' ||
     status==='unknown')
    fail('provider create stopped; GET reconciliation only, no follow-up POST');
  if(!PROVIDER_CREATE_CONTRACT_PROVEN)
    fail('provider create contract unknown; production dispatch blocked');
  fail('production dispatch blocked');
}
function migrateState(stateJson) {
  if(typeof stateJson!=='string') fail('invalid ledger state');
  let s;try{s=JSON.parse(stateJson);}catch{fail('invalid ledger state');}
  if(!s || typeof s!=='object') fail('invalid ledger state');
  if(s.schema===2) return JSON.stringify(validateState(s));
  if(s.schema!==1) fail('unknown schema blocks migration');
  if(!Array.isArray(s.claims) || s.claims.length>1) fail('invalid V1 ledger state');
  if(s.claims.length===0) {
    if(s.activeKey!==null) fail('invalid V1 ledger state');
    return JSON.stringify(emptyState());
  }
  const old=s.claims[0];
  if(!old || s.activeKey!==old.key || typeof old.key!=='string' ||
     !['CLAIMED_UNKNOWN','RUN_RECORDED'].includes(old.state) || !agentOk(old.agentId) ||
     !sha(old.baseSha) || !/^[a-f0-9]{64}$/.test(old.taskHash||''))
    fail('invalid V1 claim cannot be migrated');
  const repositoryId=Number.isSafeInteger(old.repositoryId)&&old.repositoryId>0?old.repositoryId:null;
  const issueId=Number.isSafeInteger(old.issueId)&&old.issueId>0?old.issueId:
    (/^[1-9][0-9]*$/.test(old.key)?Number(old.key):null);
  if(!repositoryId || !issueId) fail('V1 claim missing immutable identity for lossless migration');
  const key=String(repositoryId)+':'+String(issueId);
  const claim={schema:2,key,legacyKey:old.key,taskHash:old.taskHash,repositoryId,issueId,
    issueNumber:old.issueNumber,baseSha:old.baseSha,approvalEvidenceId:old.approvalEvidenceId,
    approvalId:old.approvalId||old.approvalEvidenceId,
    claimedAt:old.claimedAt,reservedCents:old.reservedCents,state:old.state,
    agentId:old.agentId}; // never re-derive or replace a stored agentId
  if(old.state==='RUN_RECORDED') {
    if(!runIdOk(old.runId)) fail('invalid V1 receipt');
    claim.runId=old.runId; claim.receiptKind='original';
  }
  const next={schema:2,activeKey:key,reservation:reservationOf(claim),claims:[claim]};
  validateState(next);
  const out=JSON.stringify(next);
  if(utf8Bytes(out)>MAX_STATE_BYTES) fail('migrated ledger state exceeds capacity limit');
  return out;
}
function planMigration(row) {
  if(!row || row.scope!==scope || typeof row.stateJson!=='string') fail('unverified ledger row');
  const migrated=migrateState(row.stateJson);
  return mutation(row,JSON.parse(migrated));
}
function exactOne(rows) {
  return Array.isArray(rows)&&rows.length===1?rows[0]:null;
}
function matchesReplacement(row,plan) {
  return !!row && row.id===plan.expected.id && row.scope===scope &&
    row.revision===plan.replacement.revision && row.nonce===plan.replacement.nonce &&
    row.stateJson===plan.replacement.stateJson;
}
function confirmMutation(plan,updateRows,readbackRows) {
  const updated=exactOne(updateRows);
  const readback=exactOne(readbackRows);
  if(!matchesReplacement(updated,plan)) fail('CAS update not exactly confirmed; no retry');
  if(!readback) fail('independent readback missing or ambiguous; no retry');
  if(!matchesReplacement(readback,plan)) fail('independent readback mismatch; no retry');
  if(updated.revision!==readback.revision || updated.nonce!==readback.nonce ||
    updated.stateJson!==readback.stateJson)
    fail('update result and independent readback disagree; no retry');
  read(readback);
  return {status:'LEDGER_CAS_CONFIRMED',productionDispatchAuthorized:false,gates:productionGates()};
}
module.exports={scope,MAX_KEYS,MAX_STATE_BYTES,emptyState,agentIdFor,legacyAgentIdFor,read,
  storedAgentIdForStatus,planClaim,planPostStarted,assertFreshPostExecution,planReceipt,planReconciledReceipt,
  planReleaseNoRun,planSettlement,planProviderCreateResult,migrateState,planMigration,
  confirmMutation,productionGates};
