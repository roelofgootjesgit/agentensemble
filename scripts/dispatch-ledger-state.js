// Private n8n singleton-row production adapter contract.
// Plans CAS mutations only. Never performs a network/storage or provider call.
const {randomUUID,createHash} = require('node:crypto');
const {prepareClaim} = require('./dispatch-register');
const scope = 'AE_DISPATCH_LEDGER_V1';
const sha = v=>typeof v==='string' && /^[a-f0-9]{40}$/.test(v);
const fail = message=>{throw new Error('BLOCKED: '+message);};
function agentIdFor(task) {
  const ns=Buffer.from('6ba7b8119dad11d180b400c04fd430c8','hex');
  const h=createHash('sha1').update(ns).update('https://github.com/'+task.repository.toLowerCase()+'#issue-'+task.issueNumber).digest();
  h[6]=(h[6]&15)|80;h[8]=(h[8]&63)|128;
  const x=h.subarray(0,16).toString('hex');
  return 'bc-'+[x.slice(0,8),x.slice(8,12),x.slice(12,16),x.slice(16,20),x.slice(20)].join('-');
}
function read(row) {
  if(!row || row.scope!==scope || !Number.isSafeInteger(row.id) || row.id<1 ||
    !Number.isSafeInteger(row.revision) || row.revision<0 || row.revision>=Number.MAX_SAFE_INTEGER ||
    typeof row.nonce!=='string' || !/^[a-zA-Z0-9_-]{1,80}$/.test(row.nonce) ||
    typeof row.stateJson!=='string') fail('unverified ledger row');
  let s;try{s=JSON.parse(row.stateJson);}catch{fail('invalid ledger state');}
  // Deliberately no settlement/release path in this version. Any prior claim consumes WIP.
  if(!s || s.schema!==1 || !Array.isArray(s.claims) || s.claims.length>1 ||
    (s.claims.length===0 ? s.activeKey!==null : s.activeKey!==s.claims[0]?.key))
      fail('invalid or unsupported ledger state');
  if(s.claims.length) {
    const c=s.claims[0];
    if(!c || typeof c.key!=='string' || !/^[1-9][0-9]*$/.test(c.key) ||
      !['CLAIMED_UNKNOWN','RUN_RECORDED'].includes(c.state) || !sha(c.baseSha) ||
      !/^[a-f0-9]{64}$/.test(c.taskHash||'') ||
      !/^bc-[a-f0-9-]{36}$/.test(c.agentId||'') ||
      (c.state==='RUN_RECORDED' && !/^run-[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(c.runId||'')))
      fail('invalid claim entry');
  }
  return s;
}
function mutation(row,state) {
  return {expected:{id:row.id,scope,revision:row.revision,nonce:row.nonce,stateJson:row.stateJson},
    replacement:{revision:row.revision+1,nonce:randomUUID(),stateJson:JSON.stringify(state)}};
}
function planClaim(row,evidence,now) {
  const s=read(row);
  if(s.activeKey!==null || s.claims.length)fail('account WIP occupied; reconcile only');
  const c=prepareClaim(evidence,now);
  const state={schema:1,activeKey:c.key,claims:[{...c,agentId:agentIdFor(evidence.task)}]};
  return mutation(row,state);
}
// Only the exact first response may be recorded. Never use a later latestRunId as an authorization.
function planReceipt(row,expectedTaskHash,response) {
  const s=read(row),c=s.claims[0];
  const a=response?.agent,r=response?.run;
  if(!c || c.state!=='CLAIMED_UNKNOWN' || c.taskHash!==expectedTaskHash ||
     a?.id!==c.agentId || r?.agentId!==c.agentId ||
     !/^run-[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(r?.id||'') ||
     (a.latestRunId && a.latestRunId!==r.id))
    fail('uncertain or mismatched first response; reconcile only');
  return mutation(row,{...s,claims:[{...c,state:'RUN_RECORDED',runId:r.id}]});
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
  return {status:'LEDGER_CAS_CONFIRMED',productionDispatchAuthorized:false};
}
module.exports={planClaim,planReceipt,confirmMutation};
