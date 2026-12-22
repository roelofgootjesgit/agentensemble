const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const workflow = JSON.parse(fs.readFileSync(path.join(__dirname, "../n8n/agentensemble-review.json"), "utf8"));
const node = name => workflow.nodes.find(n => n.name === name);
function run(name, input, refs = {}) {
  const values = Array.isArray(input) ? input : [input];
  const $input = {first: () => ({json: values[0]}), all: () => values.map(json => ({json}))};
  const $ = name => ({first: () => {
    if (!(name in refs)) throw new Error("Missing test reference " + name);
    return {json: refs[name]};
  }});
  return new Function("$input", "$", "Buffer", node(name).parameters.jsCode)($input, $, Buffer)[0].json;
}
const head = "a".repeat(40), base = "b".repeat(40);
const settings = {review_enabled:true,repository:"example/project",pr_number:1,claude_model:"test-claude",gpt_model:"test-gpt",gpt_triage:true,max_diff_chars:80000,max_output_tokens:2000};
const pr = {state:"open",head:{sha:head},base:{sha:base},changed_files:1,title:"Example",body:"Task"};
const file = {filename:"src/example.js",status:"modified",patch:"@@ -1 +1 @@\n-old\n+new",additions:1,deletions:1};
const agents = {encoding:"base64",content:Buffer.from("Review the project.").toString("base64")};
const refs = {"Controleer instellingen":settings,"Controleer PR":pr,"Lees AGENTS":agents};

test("disabled by default and all connections resolve", () => {
  const s = JSON.parse(node("Instellingen").parameters.jsonOutput);
  assert.equal(s.review_enabled, false);
  assert.equal(s.publish_comment, false);
  assert.equal(s.gpt_triage, false);
  for (const [from, branches] of Object.entries(workflow.connections)) {
    assert.ok(node(from));
    for (const branch of branches.main) for (const link of branch) assert.ok(node(link.node));
  }
  assert.equal(run("Controleer instellingen",s).review_enabled,false);
});
test("settings reject missing models or invalid repositories", () => {
  assert.throws(() => run("Controleer instellingen",{...settings,claude_model:""}));
  assert.throws(() => run("Controleer instellingen",{...settings,repository:"../bad/path"}));
  assert.throws(() => run("Controleer instellingen",{...settings,gpt_model:""}));
  assert.equal(run("Controleer instellingen",settings).pr_number,1);
});
test("GPT triage requires separate explicit opt-in", () => {
  const defaults = JSON.parse(node("Instellingen").parameters.jsonOutput);
  const enabled = {...defaults, review_enabled:true, repository:"example/project", pr_number:1, claude_model:"test-claude"};
  const response = {stop_reason:"end_turn",content:[{type:"text",text:JSON.stringify({verdict:"REQUEST_CHANGES",findings:["One issue"]})}]};
  for (const gpt_triage of [false, undefined, "true"]) {
    const config = run("Controleer instellingen", {...enabled,gpt_triage});
    assert.equal(run("Claude oordeel",response,{"Controleer instellingen":config}).needs_triage,false);
  }
  const config = run("Controleer instellingen", {...enabled,gpt_triage:true,gpt_model:"test-gpt"});
  assert.equal(run("Claude oordeel",response,{"Controleer instellingen":config}).needs_triage,true);
});
test("PR and complete patch are pinned", () => {
  assert.equal(run("Controleer PR",pr).head.sha,head);
  const b = run("Maak bundel",[file],refs);
  assert.equal(b.head_sha,head);
  assert.equal(b.project_instructions,"Review the project.");
  assert.equal(run("Controleer head voor review",pr,{"Maak bundel":b}).head_sha,head);
  assert.throws(() => run("Controleer head voor review",{...pr,head:{sha:"c".repeat(40)}},{"Maak bundel":b}));
  assert.throws(() => run("Maak bundel",[{...file,patch:"+new"}],refs));
  assert.throws(() => run("Maak bundel",[{...file,patch:null}],refs));
  assert.throws(() => run("Maak bundel",[file,file],refs));
  assert.throws(() => run("Maak bundel",[file],{...refs,"Controleer instellingen":{...settings,max_diff_chars:10}}));
});
test("review parsing and optional triage", () => {
  const response = {stop_reason:"end_turn",content:[{type:"text",text:JSON.stringify({verdict:"REQUEST_CHANGES",findings:["One issue"]})}]};
  const c = run("Claude oordeel",response,refs);
  assert.equal(c.needs_triage,true);
  assert.throws(() => run("Claude oordeel",{...response,stop_reason:"max_tokens"},refs));
  assert.throws(() => run("Claude oordeel",{...response,content:[{type:"text",text:"invalid"}]},refs));
  const b = {repository:"example/project",pr_number:1,head_sha:head,base_sha:base};
  const report = run("Maak rapport",{status:"completed",output:[{type:"message",content:[{type:"output_text",text:"Fix the issue."}]}]},{"Maak bundel":b,"Claude oordeel":c});
  assert.match(report.markdown,/REQUEST_CHANGES/);
  assert.match(report.markdown,/Fix the issue/);
  assert.throws(() => run("Controleer eindhead",{...pr,head:{sha:"c".repeat(40)}},{"Maak rapport":report}));
});

test("Claude review accepts a complete JSON code fence", () => {
  const json = JSON.stringify({verdict:"APPROVE",findings:["Scope checked"]});
  const response = {stop_reason:"end_turn",content:[{type:"text",text:"```json\n"+json+"\n```"}]};
  assert.equal(run("Claude oordeel",response,refs).verdict,"APPROVE");
  assert.throws(() => run("Claude oordeel",{...response,content:[{type:"text",text:"Extra text\n"+json}]},refs));
});

test("every code node compiles and final base is pinned", () => {
  for (const n of workflow.nodes.filter(n => n.type === "n8n-nodes-base.code"))
    assert.doesNotThrow(() => new Function("$input","$", "Buffer", n.parameters.jsCode), n.name);
  const report={head_sha:head,base_sha:base};
  assert.throws(() => run("Controleer eindhead",{...pr,base:{sha:"c".repeat(40)}},{"Maak rapport":report}));
});
