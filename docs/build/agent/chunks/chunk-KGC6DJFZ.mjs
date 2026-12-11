import {
  catalogSchemas,
  instantiatePreparedCatalog,
  isNativeObservation,
  loadCatalog,
  makeNativeObservation,
  makeSemanticToolObservation,
  matchesDatatype,
  normalizeFact,
  parseNativeObservation,
  parseObservation,
  prepareCatalog,
  schemasText,
  throwIfAborted,
  typesCompatible,
  validateFact
} from "./chunk-G4HTLTWY.mjs";
import {
  PriorityQueue,
  checkSemanticGoal,
  createValueWriter,
  data,
  decodeValueReference,
  emitSemantic,
  isData,
  isGround,
  isRef,
  isVar,
  matchRecord,
  stableKey,
  subst,
  unboxData,
  walk
} from "./chunk-S6W3QRNN.mjs";
import {
  parseSop,
  serializeCircuit,
  validateWires
} from "./chunk-3RFJ5VP2.mjs";

// lib/outcomes.mjs
function matchObserved(pattern, fact, tool, bindings) {
  const env = new Map(bindings);
  for (const output of tool.outputs)
    if (output.scope === "row")
      env.delete(output.variable);
  if (!matchRecord(subst(pattern, env), fact, env))
    return null;
  for (const local of tool.locals ?? []) {
    const value = walk({ $var: local.variable }, env);
    if (!isVar(value) && !matchesDatatype(value, local.datatype, tool.types))
      return null;
  }
  for (const output of tool.outputs) {
    const value = walk({ $var: output.variable }, env);
    if (!isVar(value) && !matchesDatatype(value, output.datatype, tool.types))
      return null;
  }
  const joined = new Map(bindings);
  for (const output of tool.outputs)
    if (output.scope !== "row") {
      const value = walk({ $var: output.variable }, env);
      if (!isVar(value))
        joined.set(output.variable, value);
    }
  return joined;
}
function validateOutcomeFacts(facts, tool, outcome, catalog, bindings, { maxMatches = 5e4, captureWitness = false } = {}) {
  facts.forEach((fact) => validateFact(fact, catalog));
  const required = Array.from(outcome.observe.keys()).filter((ordinal) => outcome.observe[ordinal].required);
  const witness = captureWitness ? { required: [], coverage: [] } : null;
  let matches3 = 0;
  const match = (pattern, fact, env) => {
    if (++matches3 > maxMatches)
      throw Error("Observation matching budget exhausted");
    return matchObserved(pattern, fact, tool, env);
  };
  function cover(index, env) {
    if (index === facts.length)
      return env;
    for (const [observeOrdinal, spec] of outcome.observe.entries()) {
      const next = match(spec.pattern, facts[index], env);
      if (next) {
        const result3 = cover(index + 1, next);
        if (result3) {
          if (witness) witness.coverage[index] = { observeOrdinal, factOrdinal: index };
          return result3;
        }
      }
    }
    return null;
  }
  function requireAt(index, env) {
    if (index === required.length)
      return cover(0, env);
    const observeOrdinal = required[index];
    for (const [factOrdinal, fact] of facts.entries()) {
      const next = match(outcome.observe[observeOrdinal].pattern, fact, env);
      if (next) {
        const result3 = requireAt(index + 1, next);
        if (result3) {
          if (witness) witness.required[index] = { observeOrdinal, factOrdinal };
          return result3;
        }
      }
    }
    return null;
  }
  const result2 = requireAt(0, new Map(bindings));
  if (!result2)
    throw Error("Observation facts do not consistently satisfy the declared footprint and required outputs");
  return { bindings: result2, invalidate: outcome.invalidate.map((pattern) => subst(pattern, bindings)), matches: matches3, ...witness && { witness } };
}

// lib/execution-protocol.mjs
var ref = (id2) => ({ $ref: id2 });
function parseToolObservation(source, scope) {
  return (isNativeObservation(source) ? parseNativeObservation : parseObservation)(source, scope);
}
function inputBindings(tool, args) {
  const env = /* @__PURE__ */ new Map();
  for (const p of tool.params) {
    const value = args[p.name];
    if (value === void 0) {
      if (p.required)
        throw Error("Missing required argument " + p.name);
      continue;
    }
    if (!matchesDatatype(value, p.datatype, tool.types))
      throw Error("Invalid argument " + p.name);
    env.set(p.variable, value);
  }
  for (const name2 of Object.keys(args))
    if (!tool.params.some((p) => p.name === name2))
      throw Error("Undeclared argument " + name2);
  return env;
}
function actualNeeds(tool, args, state) {
  function search(index, env, support) {
    if (index === tool.needs.length) {
      for (const local of tool.locals ?? []) {
        const value = walk({ $var: local.variable }, env);
        if (!isGround(value) || !matchesDatatype(value, local.datatype, tool.types)) return null;
      }
      return { bindings: env, support };
    }
    const wanted = subst(tool.needs[index], env);
    for (const r of state.candidates(wanted)) {
      const next = new Map(env);
      if (matchRecord(wanted, r.fact, next)) {
        const result2 = search(index + 1, next, [...support, r.id]);
        if (result2)
          return result2;
      }
    }
    return null;
  }
  return search(0, inputBindings(tool, args), []);
}
function observationChecked(source, call, catalog, options) {
  const observation = parseToolObservation(source, { operation: call.operation, tool: call.tool.name, catalog }), outcome = call.tool.outcomes.get(observation.outcome);
  if (!outcome)
    throw Error("Undeclared outcome " + observation.outcome);
  const base = call.bindings ?? inputBindings(call.tool, call.args), checked = validateOutcomeFacts(observation.facts, call.tool, outcome, catalog, base, options);
  return { observation, outcome, ...checked };
}
function confirmedOriginalOutcome(facts, original, reconciler, catalog) {
  const base = original.bindings ?? inputBindings(original.tool, original.args), receipt = original.tool.reconcile.receipt;
  const isReceipt = receipt ? (fact) => Boolean(matchObserved(receipt, fact, reconciler.tool, reconciler.bindings)) : () => false;
  if (receipt && !facts.some(isReceipt))
    return null;
  const data2 = facts.filter((fact) => !isReceipt(fact));
  for (const outcome of original.tool.outcomes.values()) {
    const required = outcome.observe.filter((spec) => spec.required);
    if (outcome.action !== "continue" || outcome.applied !== "yes" || !required.length)
      continue;
    try {
      return { ...validateOutcomeFacts(data2, original.tool, outcome, catalog, base), support: original.support };
    } catch {
    }
  }
  return null;
}
function compiledText(plan, execution, revision, beliefRevision, reason, operation) {
  const root = "plan_" + revision, rows = [{ id: ref(root), type: "agent.plan", execution, revision, beliefRevision, complete: plan.complete, cost: plan.cost, reason }], renamed = new Map(plan.nodes.map((n) => [n.id, "p" + revision + "_" + n.id]));
  const outputs = new Map(plan.nodes.flatMap((n) => n.outputs.map((o) => [o.id, "p" + revision + "_" + o.id])));
  const values = createValueWriter("p" + revision + "_value"), term = (value) => isRef(value) ? ref(outputs.get(value.$ref) ?? value.$ref) : isData(value) || value === null ? values.write(value) : value;
  for (const node of plan.nodes) {
    const id2 = renamed.get(node.id), selected = node === plan.first;
    rows.push({ id: ref(id2), type: "agent.call", plan: ref(root), tool: node.tool.name, contract: node.tool.id, ready: !node.depends.length && Object.values(node.args).every((value) => !isRef(value) && isGround(value)), selected, ...selected ? { operation } : {}, ...node.tool.executable ? { executable: node.tool.executable } : {} });
    for (const [name2, value] of Object.entries(node.args))
      rows.push({ id: ref(id2 + "_arg_" + name2), type: "agent.argument", call: ref(id2), name: name2, value: term(value) });
    for (const o of node.outputs)
      rows.push({ id: ref(outputs.get(o.id)), type: "agent.output", call: ref(id2), name: o.name, datatype: o.datatype });
    node.depends.forEach((before, index) => rows.push({ id: ref(id2 + "_depends_" + index), type: "agent.dependency", before: ref(renamed.get(before)), after: ref(id2) }));
    const env = new Map(node.tool.params.filter((p) => node.args[p.name] !== void 0).map((p) => [p.variable, node.args[p.name]]));
    node.tool.argv.forEach((v, index) => {
      const value = subst(v, env);
      rows.push({ id: ref(id2 + "_argv_" + index), type: "agent.argv", call: ref(id2), order: index + 1, value: term(value) });
    });
  }
  return serializeCircuit(rows) + emitSemantic(values.wires);
}

// lib/progress.mjs
var shape = (fields2) => ({ open: false, fields: Object.fromEntries(Object.entries(fields2).map(([name2, type]) => [name2, { type: type.replace(/\?$/, ""), required: !type.endsWith("?") }])) });
var progressSchemas = {
  "agent.assessment": shape({ iteration: "number", beliefRevision: "number", root: "string", concept: "string", status: "string", reason: "string?", goal: "ref?" }),
  "agent.obligation": shape({ assessment: "ref", source: "string", kind: "string", concept: "string", state: "string", parent: "ref?", relation: "string?", pattern: "ref?", value: "term?", candidates: "number?" }),
  "agent.proof": shape({ assessment: "ref", kind: "string", pattern: "ref", parent: "ref?", provider: "string?", call: "string?", selected: "boolean?", cost: "number?" }),
  "agent.guard": shape({ proof: "ref", operator: "string", left: "term", right: "term" }),
  "agent.policy-use": shape({ proof: "ref", policy: "string" }),
  "agent.support": shape({ node: "ref", fact: "ref" }),
  "agent.fact": shape({ name: "string", active: "boolean", mode: "string", revision: "number", pattern: "ref", observedAt: "number?", source: "string?" }),
  "agent.evidence": shape({ fact: "ref", revision: "number", iteration: "number", source: "string", observedAt: "number?" }),
  "agent.change": shape({ iteration: "number", kind: "string", fact: "ref" }),
  "agent.inference": shape({ iteration: "number", rule: "string", conclusion: "ref" }),
  "agent.completion": shape({ execution: "string", status: "string", detail: "string" }),
  "agent.pattern": catalogSchemas["kb.pattern"]
};
var ref2 = (id2) => ({ $ref: id2 });
function makeProgressText({ executionId, request, assessments, changes, derivations, history: history2, status, detail }) {
  const rows = [], values = createValueWriter("progress_value"), variables = /* @__PURE__ */ new Map();
  let serial = 0;
  const fresh = (prefix) => prefix + "_" + ++serial;
  const term = (value) => {
    if (isVar(value)) {
      if (!variables.has(value.$var))
        variables.set(value.$var, "v_" + (variables.size + 1));
      return { $var: variables.get(value.$var) };
    }
    if (isData(value) || value === null)
      return values.write(value);
    if (Array.isArray(value))
      return value.map(term);
    return value;
  };
  const pattern = (value) => {
    const id2 = fresh("pattern");
    rows.push({ id: ref2(id2), type: "agent.pattern", ...Object.fromEntries(Object.entries(value).map(([key, value2]) => [key, term(value2)])) });
    return ref2(id2);
  };
  function supports(node, ids) {
    for (const fact of [...new Set(ids ?? [])])
      rows.push({ id: ref2(fresh("support")), type: "agent.support", node: ref2(node), fact: ref2("known_" + fact) });
  }
  for (const record3 of history2) {
    const id2 = "known_" + record3.id;
    rows.push({ id: ref2(id2), type: "agent.fact", name: record3.id, active: record3.active, mode: record3.mode, revision: record3.revision, pattern: pattern(record3.fact), ...record3.observedAt !== null && record3.observedAt !== void 0 ? { observedAt: record3.observedAt } : {}, ...record3.source ? { source: record3.source } : {} });
    supports(id2, record3.support);
  }
  for (const assessment of assessments) {
    let proof = function(node, parent) {
      const identity = fresh("proof");
      rows.push({ id: ref2(identity), type: "agent.proof", assessment: ref2(id2), kind: node.kind, pattern: pattern(node.wanted), ...parent ? { parent: ref2(parent) } : {}, ...node.provider ? { provider: node.provider } : {}, ...node.call ? { call: "p" + assessment.iteration + "_" + node.call, selected: node.call === assessment.selectedCall } : {}, ...node.cost !== void 0 ? { cost: node.cost } : {} });
      if (node.fact)
        supports(identity, [node.fact]);
      for (const guard of node.guards ?? [])
        rows.push({ id: ref2(fresh("guard")), type: "agent.guard", proof: ref2(identity), operator: guard.operator, left: term(guard.left), right: term(guard.right) });
      for (const policy of node.policies ?? [])
        rows.push({ id: ref2(fresh("policy")), type: "agent.policy-use", proof: ref2(identity), policy });
      for (const child of node.children ?? [])
        proof(child, identity);
    };
    const id2 = fresh("assessment"), objective = assessment.objective, root = request?.root;
    rows.push({ id: ref2(id2), type: "agent.assessment", iteration: assessment.iteration, beliefRevision: assessment.beliefRevision, root: root?.id.$ref ?? "unknown", concept: root?.concept ?? "unknown", status: assessment.status ?? (objective.ready ? "solved" : "pending"), ...objective.reason ? { reason: objective.reason } : {}, ...objective.goal ? { goal: pattern(objective.goal) } : {} });
    const traces = objective.trace ?? [], identities = new Map(traces.map((trace) => [trace.source, fresh("obligation")]));
    for (const trace of traces) {
      const node = identities.get(trace.source), parent = identities.get(trace.parent);
      rows.push({ id: ref2(node), type: "agent.obligation", assessment: ref2(id2), source: trace.source, kind: trace.kind, concept: trace.concept, state: trace.state, ...parent ? { parent: ref2(parent) } : {}, ...trace.relation ? { relation: trace.relation } : {}, ...trace.pattern ? { pattern: pattern(trace.pattern) } : {}, ...Object.hasOwn(trace, "value") ? { value: term(trace.value) } : {}, ...trace.candidates !== void 0 ? { candidates: trace.candidates } : {} });
      supports(node, trace.support);
    }
    if (assessment.proof)
      proof(assessment.proof);
  }
  for (const change of changes) {
    for (const kind of ["added", "removed", "updated"])
      for (const fact of change[kind] ?? [])
        rows.push({ id: ref2(fresh("change")), type: "agent.change", iteration: change.iteration, kind: kind === "added" ? "confirmed" : kind === "removed" ? "invalidated" : "reobserved", fact: ref2("known_" + fact) });
    for (const evidence of change.evidence ?? [])
      rows.push({ id: ref2(fresh("evidence")), type: "agent.evidence", fact: ref2("known_" + evidence.fact), revision: change.revision, iteration: change.iteration, source: evidence.source, ...evidence.observedAt !== null ? { observedAt: evidence.observedAt } : {} });
  }
  const seen = /* @__PURE__ */ new Set();
  for (const derivation of derivations) {
    if (typeof derivation.conclusion !== "string")
      continue;
    const key = [derivation.iteration, derivation.rule, derivation.conclusion, ...derivation.support].join("|");
    if (seen.has(key))
      continue;
    seen.add(key);
    const id2 = fresh("inference");
    rows.push({ id: ref2(id2), type: "agent.inference", iteration: derivation.iteration, rule: derivation.rule, conclusion: ref2("known_" + derivation.conclusion) });
    supports(id2, derivation.support);
  }
  rows.push({ id: ref2("completion"), type: "agent.completion", execution: executionId, status, detail });
  return serializeCircuit(rows) + emitSemantic(values.wires);
}
function validateProgress(text2) {
  const wires = parseSop(text2).wires, meta = wires.filter((w) => !w.type.startsWith("semantic-goal.")), carriers = wires.filter((w) => w.type.startsWith("semantic-goal."));
  const errors = validateWires(meta, progressSchemas, { allowVariables: true }), ids = new Set(wires.map((w) => w.id.$ref));
  for (const wire of wires)
    for (const [key, value] of Object.entries(wire))
      if (key !== "id") {
        for (const item of Array.isArray(value) ? value : [value])
          if (isRef(item) && !ids.has(item.$ref))
            errors.push("Unresolved progress reference " + item.$ref);
      }
  if (carriers.length) {
    const checked = checkSemanticGoal(emitSemantic(carriers), { mode: "context" });
    if (!checked.ok)
      errors.push("Invalid semantic value carriers in progress");
    const map = new Map(carriers.map((w) => [w.id.$ref, w])), used = /* @__PURE__ */ new Set();
    for (const wire of meta)
      for (const value of Object.values(wire))
        if (isRef(value) && map.has(value.$ref))
          try {
            decodeValueReference(value, map, { used });
          } catch (error2) {
            errors.push(error2.message);
          }
    for (const carrier of carriers)
      if (!used.has(carrier.id.$ref))
        errors.push("Unreferenced progress value carrier " + carrier.id.$ref);
  }
  return errors;
}

// tools/default/conversation-workspace.mjs
var clone = (value) => structuredClone(value);
var plain = (value) => value !== null && typeof value === "object" && !Array.isArray(value) && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
var name = /^[A-Za-z_][A-Za-z0-9_.-]*$/u;
var strings = (value) => Array.isArray(value) && value.every((item) => typeof item === "string");
var ConversationError = class extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
};
var fail = (code, message) => {
  throw new ConversationError(code, message);
};
function finiteRecord(value, { maxNodes = 1e5, maxDepth = 48 } = {}) {
  let nodes = 0;
  const ancestors = /* @__PURE__ */ new Set();
  function visit(item, depth) {
    if (++nodes > maxNodes || depth > maxDepth) fail("budget", "Conversation value exceeds the structural budget");
    if (item === null || typeof item === "string" || typeof item === "boolean" || typeof item === "number" && Number.isFinite(item)) return;
    if (!Array.isArray(item) && !plain(item)) fail("invalid", "Conversation values must be finite records, lists and scalars");
    if (ancestors.has(item)) fail("invalid", "Cyclic conversation data is not supported");
    ancestors.add(item);
    for (const [key, child] of Object.entries(item)) {
      if (["__proto__", "constructor", "prototype"].includes(key)) fail("invalid", "Reserved record key");
      visit(child, depth + 1);
    }
    ancestors.delete(item);
  }
  if (!plain(value)) fail("invalid", "Expected a record");
  visit(value, 0);
  return value;
}
function requireText(value, label) {
  if (typeof value !== "string" || value.length === 0 || value.length > 65536) fail("invalid", "Expected bounded nonempty " + label);
  return value;
}
function requireId(value, label) {
  if (typeof value !== "string" || !name.test(value) || value.length > 128) fail("invalid", "Expected a canonical " + label);
  return value;
}
function validateFact2(source) {
  finiteRecord(source);
  const fact = clone(source);
  requireId(fact.id, "fact ID");
  requireText(fact.concept, "fact concept");
  if (!plain(fact.value)) fail("invalid", "A fact value must be a record");
  fact.identity ??= fact.id;
  requireText(fact.identity, "fact identity");
  fact.source ??= "user";
  requireText(fact.source, "fact source");
  fact.branch ??= "main";
  requireId(fact.branch, "branch");
  fact.status ??= "accepted";
  if (!["accepted", "derived", "assumption", "invalidated", "retracted"].includes(fact.status)) fail("invalid", "Unknown fact status");
  fact.supports ??= [];
  if (!strings(fact.supports)) fail("invalid", "Fact supports must name fact IDs");
  fact.revision ??= 0;
  if (!Number.isSafeInteger(fact.revision) || fact.revision < 0) fail("invalid", "Invalid fact revision");
  if (fact.status === "assumption" && fact.branch === "main") fail("invalid", "An assumption must use a separate branch");
  return fact;
}
function validateTaskCircuit(circuit) {
  requireText(circuit, "semantic-goal circuit");
  const result2 = checkSemanticGoal(circuit);
  if (!result2.ok) fail("invalid", "Invalid semantic-goal circuit: " + result2.findings.map((row) => row.code).join(", "));
  const wires = parseSop(circuit).wires;
  if (wires[0]?.type !== "semantic-goal.task") fail("invalid", "The active request must have a task root");
  return wires;
}
function validateTaskRevision(original, proposed) {
  const before = validateTaskCircuit(original), after = validateTaskCircuit(proposed), afterById = new Map(after.map((w) => [w.id.$ref, w]));
  const lexical = (text2) => new Map(checkSemanticGoal(text2).wires.map((w) => [w.id, { type: w.type, slots: w.slots.map((s) => ({ key: s.key, kind: s.kind, raw: s.raw })) }])), beforeLexical = lexical(original), afterLexical = lexical(proposed);
  if (before[0].id.$ref !== after[0].id.$ref) fail("invalid", "A revision must retain the root wire identity");
  const beforeById = new Map(before.map((w) => [w.id.$ref, w])), protectedIds = /* @__PURE__ */ new Set();
  function protect(id2) {
    if (protectedIds.has(id2)) return;
    const wire = beforeById.get(id2);
    if (!wire) return;
    protectedIds.add(id2);
    for (const [key, value] of Object.entries(wire)) if (key !== "id") {
      for (const item of Array.isArray(value) ? value : [value]) if (item?.$ref) protect(item.$ref);
    }
  }
  for (const wire of before) if (["semantic-goal.constraint", "semantic-goal.preference"].includes(wire.type)) protect(wire.id.$ref);
  for (const id2 of protectedIds) if (stableKey(beforeById.get(id2)) !== stableKey(afterById.get(id2)) || stableKey(beforeLexical.get(id2)) !== stableKey(afterLexical.get(id2))) fail("invalid", "The proposed revision changes a protected constraint or preference: @" + id2);
  const refs = (value) => (Array.isArray(value) ? value : value === void 0 ? [] : [value]).filter((x) => x?.$ref).map((x) => x.$ref);
  for (const wire of before) {
    const required = refs(wire.given).filter((id2) => protectedIds.has(id2));
    if (required.some((id2) => !refs(afterById.get(wire.id.$ref)?.given).includes(id2))) fail("invalid", "The proposed revision disconnects a protected preference");
  }
  return true;
}
function validateTask(source) {
  finiteRecord(source);
  const task = clone(source);
  requireId(task.id, "task ID");
  validateTaskCircuit(task.circuit);
  task.status ??= "active";
  if (!["active", "suspended", "completed", "cancelled"].includes(task.status)) fail("invalid", "Unknown task status");
  task.version ??= 1;
  if (!Number.isSafeInteger(task.version) || task.version < 1) fail("invalid", "Invalid task version");
  task.expected ??= [];
  task.supported ??= [];
  if (!strings(task.expected) || !strings(task.supported) || task.supported.some((id2) => !task.expected.includes(id2))) fail("invalid", "Task obligations and support must be compatible string lists");
  task.parent ??= "";
  if (typeof task.parent !== "string") fail("invalid", "Invalid task parent");
  task.note ??= "";
  return task;
}
function validateQuestion(source) {
  finiteRecord(source);
  const question = clone(source);
  requireId(question.id, "question ID");
  requireText(question.text, "question text");
  question.status ??= "open";
  if (!["open", "resolved"].includes(question.status)) fail("invalid", "Unknown question status");
  question.datatype ??= "string";
  if (!["string", "number", "integer", "boolean"].includes(question.datatype)) fail("invalid", "Question datatype must be scalar");
  question.options ??= [];
  if (!Array.isArray(question.options)) fail("invalid", "Question options must be a list");
  question.task ??= "";
  question.answer ??= null;
  return question;
}
var shape2 = (fields2) => ({ open: false, fields: Object.fromEntries(Object.entries(fields2).map(([key, type]) => [key, { type, required: true }])) });
var conversationWorkspaceSchemas = { "conversation.workspace": shape2({ format: "number", revision: "number", data: "ref" }) };
function createConversationWorkspace({ history: history2 = () => [], facts = [], tasks = [], questions = [], maxRecords = 1e4, maxHistoryTurns = 1e3, maxSnapshotBytes = 16 * 1024 * 1024 } = {}) {
  if (typeof history2 !== "function") fail("invalid", "History must be a read-only getter");
  for (const value of [maxRecords, maxHistoryTurns, maxSnapshotBytes]) if (!Number.isSafeInteger(value) || value < 1) fail("invalid", "Workspace bounds must be positive integers");
  let revision = 0, serial = 0, factRows = facts.map(validateFact2), taskRows = tasks.map(validateTask), questionRows = questions.map(validateQuestion), proposals = [], events = [], operations = [];
  const ids = (rows, label) => {
    if (new Set(rows.map((r) => r.id)).size !== rows.length) fail("invalid", "Duplicate " + label + " identity");
  };
  ids(factRows, "fact");
  ids(taskRows, "task");
  ids(questionRows, "question");
  function assertBounds(next) {
    if (next.facts.length + next.tasks.length + next.questions.length + next.proposals.length + next.events.length + next.operations.length > maxRecords) fail("budget", "Workspace record budget exhausted");
    finiteRecord(next);
  }
  function view() {
    return clone({ revision, facts: factRows, tasks: taskRows, questions: questionRows, proposals, events });
  }
  function snapshot() {
    return clone({ format: 1, revision, serial, facts: factRows, tasks: taskRows, questions: questionRows, proposals, events, operations });
  }
  function readHistory() {
    const rows = history2();
    if (!Array.isArray(rows)) fail("invalid", "History getter must return a list");
    if (rows.length > maxHistoryTurns) fail("budget", "History exceeds the configured scan budget; use an indexed source");
    finiteRecord({ rows });
    return clone(rows);
  }
  assertBounds(snapshot());
  function mutate(action, input, { operationId } = {}) {
    finiteRecord(input);
    requireText(operationId, "operation identity");
    const fingerprint = stableKey({ action, input }), previous = operations.find((row) => row.operationId === operationId);
    if (previous) {
      if (previous.fingerprint !== fingerprint) fail("conflict", "Operation identity was already used for different arguments");
      return clone(previous.result);
    }
    if (!Number.isSafeInteger(input.expectedRevision) || input.expectedRevision !== revision) fail("conflict", "Workspace revision changed; inspect current state and propose again");
    const next = snapshot(), beforeRevision = revision, newRevision = revision + 1;
    let value = {};
    const fact = (id2) => {
      const found = next.facts.find((row) => row.id === id2);
      if (!found) fail("not-found", "Fact " + id2 + " does not exist");
      return found;
    };
    const task = (id2) => {
      const found = next.tasks.find((row) => row.id === id2);
      if (!found) fail("not-found", "Task " + id2 + " does not exist");
      return found;
    };
    function invalidateSupport(id2) {
      const pending = [id2], removed = /* @__PURE__ */ new Set();
      while (pending.length) {
        const dependency3 = pending.pop();
        for (const row of next.facts) if (row.status === "derived" && row.supports.includes(dependency3) && !removed.has(row.id)) {
          row.status = "invalidated";
          row.revision = newRevision;
          removed.add(row.id);
          pending.push(row.id);
        }
      }
      return [...removed];
    }
    function assertSupport(record3) {
      for (const id2 of record3.supports) {
        const support = fact(id2);
        if (!["accepted", "derived"].includes(support.status) || support.branch !== "main") fail("invalid", "Confirmed facts cannot depend on missing or hypothetical evidence");
      }
    }
    if (action === "memory.propose-change") {
      if (!["assert", "replace"].includes(input.action)) fail("invalid", "A proposed change is assert or replace");
      const proposed = validateFact2(input.fact);
      if (proposed.status !== "accepted" || proposed.branch !== "main") fail("invalid", "A confirmed change must be an accepted main-branch assertion");
      assertSupport(proposed);
      if (input.action === "replace") fact(proposed.id);
      else if (next.facts.some((row) => row.id === proposed.id)) fail("conflict", "Assertion identity already exists; propose replace");
      const proposal = { id: "proposal_" + ++next.serial, kind: "fact", action: input.action, baseRevision: newRevision, fact: proposed, previous: input.action === "replace" ? clone(fact(proposed.id)) : null, reason: requireText(input.reason, "change reason"), status: "pending" };
      next.proposals.push(proposal);
      value = { proposalId: proposal.id, baseRevision: newRevision, change: clone(proposal) };
    } else if (action === "memory.apply-change") {
      const proposed = next.proposals.find((row) => row.id === input.proposalId && row.kind === "fact");
      if (!proposed) fail("not-found", "Fact proposal does not exist");
      if (proposed.status !== "pending" || proposed.baseRevision !== revision) fail("conflict", "Fact proposal is stale or already applied");
      assertSupport(proposed.fact);
      const changed = clone(proposed.fact);
      changed.revision = newRevision;
      let invalidated = [];
      if (proposed.action === "replace") {
        const old = fact(changed.id);
        invalidated = invalidateSupport(old.id);
        Object.assign(old, changed);
      } else {
        if (next.facts.some((row) => row.id === changed.id)) fail("conflict", "Assertion identity already exists");
        next.facts.push(changed);
      }
      proposed.status = "applied";
      value = { fact: changed, invalidated, proposalId: proposed.id };
    } else if (action === "memory.retract-fact") {
      const record3 = fact(input.factId);
      if (!["accepted", "derived"].includes(record3.status)) fail("invalid", "Only an active confirmed fact can be retracted");
      const invalidated = invalidateSupport(record3.id);
      record3.status = "retracted";
      record3.revision = newRevision;
      value = { factId: record3.id, invalidated, reason: requireText(input.reason, "retraction reason") };
    } else if (action === "memory.assume") {
      const record3 = validateFact2({ ...input.fact, status: "assumption", branch: input.branch });
      if (next.facts.some((row) => row.id === record3.id)) fail("conflict", "Assumption identity already exists");
      if (record3.branch === "main") fail("invalid", "Use a non-main hypothesis branch");
      record3.revision = newRevision;
      next.facts.push(record3);
      value = { assumption: record3 };
    } else if (action === "task.add") {
      const record3 = validateTask({ id: input.taskId, circuit: input.circuit, expected: input.expected ?? [], supported: [], status: "active", parent: input.parent ?? "" });
      if (next.tasks.some((row) => row.id === record3.id)) fail("conflict", "Task identity already exists");
      if (record3.parent) task(record3.parent);
      next.tasks.push(record3);
      value = { task: record3 };
    } else if (action === "task.propose-revision") {
      const record3 = task(input.taskId);
      validateTaskRevision(record3.circuit, input.circuit);
      const proposal = { id: "proposal_" + ++next.serial, kind: "task", taskId: record3.id, taskVersion: record3.version, baseRevision: newRevision, original: record3.circuit, circuit: input.circuit, reason: requireText(input.reason, "revision reason"), status: "pending" };
      next.proposals.push(proposal);
      value = { proposalId: proposal.id, baseRevision: newRevision, change: clone(proposal) };
    } else if (action === "task.apply-revision") {
      const proposed = next.proposals.find((row) => row.id === input.proposalId && row.kind === "task");
      if (!proposed) fail("not-found", "Task proposal does not exist");
      const record3 = task(proposed.taskId);
      if (proposed.status !== "pending" || proposed.baseRevision !== revision || proposed.taskVersion !== record3.version) fail("conflict", "Task proposal is stale or already applied");
      validateTaskRevision(record3.circuit, proposed.circuit);
      record3.circuit = proposed.circuit;
      record3.version++;
      record3.supported = [];
      record3.status = "active";
      proposed.status = "applied";
      value = { task: clone(record3), proposalId: proposed.id };
    } else if (action === "task.suspend" || action === "task.resume") {
      const record3 = task(input.taskId), wanted = action === "task.suspend" ? "active" : "suspended";
      if (record3.status !== wanted) fail("invalid", "Task must be " + wanted + " for this transition");
      record3.status = action === "task.suspend" ? "suspended" : "active";
      record3.note = requireText(input.reason, "transition reason");
      record3.version++;
      value = { task: clone(record3) };
    } else if (action === "question.resolve") {
      const question = next.questions.find((row) => row.id === input.questionId);
      if (!question) fail("not-found", "Question does not exist");
      if (question.status !== "open") fail("conflict", "Question is already resolved");
      if (!plain(input.answer) || !Object.hasOwn(input.answer, "value") || Object.keys(input.answer).length !== 1) fail("invalid", "An answer is a record containing exactly value");
      const answer2 = input.answer.value, valid = question.datatype === "integer" ? Number.isSafeInteger(answer2) : question.datatype === "number" ? typeof answer2 === "number" && Number.isFinite(answer2) : typeof answer2 === question.datatype;
      if (!valid) fail("invalid", "Question answer has the wrong datatype");
      if (question.options.length && !question.options.some((option) => stableKey(option) === stableKey(answer2))) fail("invalid", "Answer is outside the displayed choices");
      question.status = "resolved";
      question.answer = clone(answer2);
      question.revision = newRevision;
      value = { question: clone(question) };
    } else if (action === "host.observe-execution") {
      const record3 = task(input.taskId), errors = validateProgress(input.progressText);
      if (errors.length) fail("invalid", "Invalid executive progress: " + errors.join("; "));
      const wires = parseSop(input.progressText).wires, completion = wires.filter((w) => w.type === "agent.completion");
      if (completion.length !== 1 || completion[0].execution !== input.executionId || completion[0].status !== input.status) fail("invalid", "Executive result and completion receipt disagree");
      const assessment = wires.filter((w) => w.type === "agent.assessment").at(-1);
      if (assessment && assessment.concept !== validateTaskCircuit(record3.circuit)[0].concept) fail("invalid", "Executive progress belongs to another task meaning");
      const obligations = assessment ? wires.filter((w) => w.type === "agent.obligation" && w.assessment.$ref === assessment.id.$ref && w.kind === "want") : [];
      record3.expected = [...new Set(obligations.map((w) => w.source))];
      record3.supported = [...new Set(obligations.filter((w) => ["supported", "completed"].includes(w.state)).map((w) => w.source))];
      record3.execution = { id: input.executionId, status: input.status, progress: input.progressText };
      if (input.status === "solved") record3.status = "completed";
      record3.version++;
      value = { task: clone(record3) };
    } else fail("invalid", "Unknown workspace mutation");
    const previousRecords = {};
    for (const [key, id2, rows] of [["fact", value.fact?.id ?? value.factId, factRows], ["task", value.task?.id, taskRows], ["question", value.question?.id, questionRows], ["proposal", input.proposalId, proposals]]) if (id2) previousRecords[key] = clone(rows.find((row) => row.id === id2) ?? null);
    if (value.invalidated?.length) previousRecords.invalidated = clone(factRows.filter((row) => value.invalidated.includes(row.id)));
    value.revision = newRevision;
    next.revision = newRevision;
    const event = { order: next.events.length + 1, revision: newRevision, operationId, action, input: clone(input), previous: previousRecords, result: clone(value) };
    next.events.push(event);
    next.operations.push({ operationId, fingerprint, result: clone(value) });
    assertBounds(next);
    revision = next.revision;
    serial = next.serial;
    factRows = next.facts;
    taskRows = next.tasks;
    questionRows = next.questions;
    proposals = next.proposals;
    events = next.events;
    operations = next.operations;
    if (revision !== beforeRevision + 1) throw Error("Workspace revision invariant failed");
    return clone(value);
  }
  function exportText() {
    const writer = createValueWriter("workspace_value"), data2 = writer.lower("theme", snapshot()), text2 = serializeCircuit([{ id: { $ref: "workspace" }, type: "conversation.workspace", format: 1, revision, data: data2 }]) + emitSemantic(writer.wires);
    if (new TextEncoder().encode(text2).length > maxSnapshotBytes) fail("budget", "Workspace snapshot byte budget exhausted");
    return text2;
  }
  function restoreText(text2) {
    if (typeof text2 !== "string" || new TextEncoder().encode(text2).length > maxSnapshotBytes) fail("invalid", "Invalid or oversized workspace snapshot");
    const wires = parseSop(text2).wires, headers = wires.filter((row) => row.type === "conversation.workspace");
    if (headers.length !== 1 || validateWires(headers, conversationWorkspaceSchemas).length || headers[0].format !== 1) fail("invalid", "Invalid workspace header");
    const carriers = wires.filter((row) => row.type !== "conversation.workspace");
    if (carriers.some((row) => !row.type.startsWith("semantic-goal.")) || !checkSemanticGoal(emitSemantic(carriers), { mode: "context" }).ok) fail("invalid", "Invalid workspace value circuit");
    const used = /* @__PURE__ */ new Set(), decoded = decodeValueReference(headers[0].data, new Map(wires.map((w) => [w.id.$ref, w])), { used });
    if (!decoded.handled || carriers.some((row) => !used.has(row.id.$ref))) fail("invalid", "Unconsumed workspace values");
    const next = unboxData(decoded.value);
    finiteRecord(next);
    if (next.format !== 1 || next.revision !== headers[0].revision || !Number.isSafeInteger(next.revision) || next.revision < 0 || !Number.isSafeInteger(next.serial) || next.serial < 0) fail("invalid", "Invalid workspace revision");
    for (const key of ["facts", "tasks", "questions", "proposals", "events", "operations"]) if (!Array.isArray(next[key])) fail("invalid", "Invalid workspace collection");
    next.facts = next.facts.map(validateFact2);
    next.tasks = next.tasks.map(validateTask);
    next.questions = next.questions.map(validateQuestion);
    ids(next.facts, "fact");
    ids(next.tasks, "task");
    ids(next.questions, "question");
    ids(next.proposals, "proposal");
    if (next.events.length !== next.revision || next.operations.length !== next.events.length || new Set(next.operations.map((row) => row.operationId)).size !== next.operations.length) fail("invalid", "Inconsistent workspace operation history");
    for (const [index, event] of next.events.entries()) {
      const operation = next.operations[index];
      if (event.order !== index + 1 || event.revision !== index + 1 || operation.operationId !== event.operationId || operation.fingerprint !== stableKey({ action: event.action, input: event.input }) || stableKey(operation.result) !== stableKey(event.result)) fail("invalid", "Inconsistent workspace operation record");
    }
    for (const proposal of next.proposals) {
      requireId(proposal.id, "proposal ID");
      if (!["fact", "task"].includes(proposal.kind) || !["pending", "applied"].includes(proposal.status) || !Number.isSafeInteger(proposal.baseRevision) || proposal.baseRevision < 1 || proposal.baseRevision > next.revision) fail("invalid", "Invalid proposal");
      if (proposal.kind === "task") validateTaskRevision(proposal.original, proposal.circuit);
      else validateFact2(proposal.fact);
    }
    assertBounds(next);
    revision = next.revision;
    serial = next.serial;
    factRows = next.facts;
    taskRows = next.tasks;
    questionRows = next.questions;
    proposals = next.proposals;
    events = next.events;
    operations = next.operations;
    return { revision };
  }
  function observeExecution(taskId, result2, { expectedRevision = revision, operationId } = {}) {
    if (!result2 || typeof result2.progressText !== "string") fail("invalid", "An executive progress report is required");
    return mutate("host.observe-execution", { taskId, executionId: result2.executionId, status: result2.status, progressText: result2.progressText, expectedRevision }, { operationId });
  }
  return Object.freeze({ view, history: readHistory, mutate, observeExecution, exportText, restoreText, get revision() {
    return revision;
  } });
}

// tools/default/conversation.mjs
var clone2 = (value) => structuredClone(value);
var field = (name2, datatype, required = true, description = "") => ({ name: name2, datatype, required, description });
var record = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
var error = (code, message) => {
  throw new ConversationError(code, message);
};
function text(value, label) {
  if (typeof value !== "string" || !value.length || value.length > 65536) error("invalid", "Expected a bounded " + label);
  return value;
}
function integer(value, label, min = 0, max = 1e5) {
  if (!Number.isSafeInteger(value) || value < min || value > max) error("invalid", "Invalid " + label);
  return value;
}
function envelope(value, summary, { status = "ok", complete = true, epistemic: epistemic2 = "observed", evidence = [], facts } = {}) {
  return { status, complete, epistemic: epistemic2, value: clone2(value), evidence: clone2(evidence), summary, ...facts && { facts } };
}
function workspace(context) {
  if (!context.workspace?.view || !context.workspace?.mutate) error("invalid", "A conversation workspace must be registered by the host");
  return context.workspace;
}
function history(context) {
  const rows = context.history ? context.history() : workspace(context).history();
  if (!Array.isArray(rows) || rows.length > 1e3) error("invalid", "History must be a bounded list of at most 1000 turns");
  finiteRecord({ rows });
  return clone2(rows);
}
function turn(input, context) {
  integer(input.turn, "turn number", 1);
  const result2 = history(context).find((row) => row.order === input.turn);
  if (!result2) error("not-found", "Turn " + input.turn + " is not in the conversation");
  return result2;
}
function page(rows, input, label) {
  const limit = input.limit === void 0 ? 50 : integer(input.limit, "page limit", 1, 1e3), offset = input.offset === void 0 ? 0 : integer(input.offset, "page offset"), selected = rows.slice(offset, offset + limit), complete = offset + selected.length >= rows.length;
  return envelope({ rows: selected, total: rows.length, offset, nextOffset: complete ? -1 : offset + selected.length }, "Returned " + selected.length + " " + label + " from " + rows.length + " matching records.", { complete, status: complete ? "ok" : "partial" });
}
function rootConcept(circuit) {
  try {
    return parseSop(circuit ?? "").wires[0]?.concept ?? "";
  } catch {
    return "";
  }
}
function inspectedFact(input, context) {
  text(input.factId, "fact identity");
  const row = workspace(context).view().facts.find((f) => f.id === input.factId);
  if (!row) error("not-found", "Fact " + input.factId + " does not exist");
  return row;
}
function inspectedTask(input, context) {
  text(input.taskId, "task identity");
  const row = workspace(context).view().tasks.find((t) => t.id === input.taskId);
  if (!row) error("not-found", "Task " + input.taskId + " does not exist");
  return row;
}
function dependency(context, name2) {
  const value = context.evidence?.[name2];
  if (!record(value)) error("invalid", "Required verified work product " + name2 + " is absent");
  return value;
}
var limitFields = [field("limit", "integer", false), field("offset", "integer", false)];
var expected = field("expectedRevision", "integer", true, "Exact revision returned by the last workspace inspection.");
var define = (name2, family, description, inputFields, run, extra = {}) => ({ name: name2, family, description, inputFields, kind: "read", semantics: "Reports explicit conversation records; it does not certify their content as an external-world truth.", limits: "Finite data; at most 1000 history turns and 1000 rows per page; writes additionally respect host workspace limits.", ...extra, run: async (input, context = {}) => {
  try {
    finiteRecord(input);
    return await run(input, context);
  } catch (err) {
    if (!(err instanceof ConversationError)) throw err;
    return envelope({ reason: err.code }, err.message, { status: err.code === "not-found" ? "not-found" : "invalid", complete: false, epistemic: "summary" });
  }
} });
var write = (name2, family, description, fields2, sample4) => define(name2, family, description, [expected, ...fields2], (input, context) => {
  const result2 = workspace(context).mutate(name2, input, { operationId: context.operationId });
  return envelope(result2, "Applied " + name2 + " at workspace revision " + result2.revision + ".", { facts: [{ concept: "conversation-revision", scope: "main", revision: result2.revision }] });
}, { kind: "write", sample: { input: sample4 }, semantics: "An explicitly requested, atomic conversation-state change. Requires operation identity and exact revision. It creates no external-world effect or evidence." });
var conversationTools = [
  define("history.list-turns", "conversation-history", "List archived turn identity, task concept and execution status.", limitFields, (input, context) => page(history(context).map((row) => ({ turn: row.order, requested: rootConcept(row.original), effective: rootConcept(row.effective), status: row.status ?? "unknown" })), input, "turns"), { sample: { input: {} } }),
  define("history.find-turns", "conversation-history", "Find turns containing a literal text fragment or an exact task concept.", [field("text", "string", false), field("concept", "string", false), ...limitFields], (input, context) => {
    if (input.text === void 0 && input.concept === void 0) error("invalid", "Supply literal text or a task concept");
    if (input.text !== void 0) text(input.text, "search text");
    if (input.concept !== void 0) text(input.concept, "concept");
    return page(history(context).filter((row) => (input.text === void 0 || (row.text ?? "").includes(input.text) || (row.original ?? "").includes(input.text) || (row.effective ?? "").includes(input.text)) && (input.concept === void 0 || rootConcept(row.original) === input.concept || rootConcept(row.effective) === input.concept)).map((row) => ({ turn: row.order, original: row.original ?? "", effective: row.effective ?? "", status: row.status ?? "unknown" })), input, "matching turns");
  }, { sample: { input: { text: "count" } } }),
  define("history.get-request", "conversation-history", "Retrieve the immutable original and effective circuit of one archived turn.", [field("turn", "integer")], (input, context) => {
    const row = turn(input, context);
    return envelope({ turn: row.order, original: row.original ?? "", effective: row.effective ?? "", status: row.status ?? "unknown", ...row.text ? { text: row.text } : {} }, "Turn " + row.order + " requested " + rootConcept(row.original) + " and used " + rootConcept(row.effective) + ".", { evidence: [{ turn: row.order, kind: "archived-request" }] });
  }, { sample: { input: { turn: 1 } }, failurePresentation: [{ outcome: "not-found", message: "The requested turn is not in this conversation." }] }),
  define("history.get-observations", "conversation-history", "Retrieve tool observations, excluding rejected responses unless explicitly requested.", [field("turn", "integer"), field("includeRejected", "boolean", false), ...limitFields], (input, context) => {
    const row = turn(input, context);
    if (input.includeRejected !== void 0 && typeof input.includeRejected !== "boolean") error("invalid", "includeRejected must be Boolean");
    return page((row.observations ?? []).filter((o) => input.includeRejected === true || o.accepted === true).map((o) => ({ operation: o.operation ?? "", tool: o.tool ?? "", accepted: o.accepted === true, circuit: o.text ?? o.circuit ?? "" })), input, "observations");
  }, { sample: { input: { turn: 1 } } }),
  define("history.get-questions", "conversation-history", "Retrieve the clarification questions actually asked in one turn.", [field("turn", "integer"), ...limitFields], (input, context) => page((turn(input, context).exchanges ?? []).filter((row) => row.kind === "question").map((row) => ({ question: row.question ?? "", text: row.text ?? "", circuit: row.circuit ?? "", revision: row.revision ?? 0 })), input, "questions"), { sample: { input: { turn: 1 } } }),
  define("history.get-answers", "conversation-history", "Retrieve the answers actually supplied in one archived turn.", [field("turn", "integer"), ...limitFields], (input, context) => page((turn(input, context).exchanges ?? []).filter((row) => row.kind === "answer").map((row) => ({ question: row.question ?? "", text: row.text ?? "", circuit: row.circuit ?? "", revision: row.revision ?? 0 })), input, "answers"), { sample: { input: { turn: 1 } } }),
  define("history.get-task-status", "conversation-history", "Report archived execution status from a retrieved request work product.", [field("turn", "integer")], (input, context) => {
    const source = dependency(context, "request");
    if (source.turn !== input.turn) error("invalid", "Request evidence belongs to another turn");
    return envelope({ turn: source.turn, status: source.status, completed: source.status === "solved" }, "Turn " + source.turn + " ended with status " + source.status + ".", { evidence: [{ turn: source.turn, kind: "archived-status" }] });
  }, { dependencies: [{ tool: "history.get-request", as: "request" }], sample: { input: { turn: 1 } } }),
  define("history.compare-requests", "conversation-history", "Compare wire records and exact text of two archived effective requests.", [field("firstTurn", "integer"), field("secondTurn", "integer")], (input, context) => {
    const first = turn({ turn: input.firstTurn }, context), second = turn({ turn: input.secondTurn }, context);
    let a, b;
    try {
      a = parseSop(first.effective ?? "").wires;
      b = parseSop(second.effective ?? "").wires;
    } catch {
      error("invalid", "Archived request is not parseable SOP");
    }
    const aa = new Map(a.map((row) => [row.id.$ref, row])), bb = new Map(b.map((row) => [row.id.$ref, row])), changes = [];
    for (const id2 of /* @__PURE__ */ new Set([...aa.keys(), ...bb.keys()])) if (stableKey(aa.get(id2) ?? null) !== stableKey(bb.get(id2) ?? null)) changes.push({ wire: id2, before: aa.get(id2) ?? null, after: bb.get(id2) ?? null });
    return envelope({ firstTurn: input.firstTurn, secondTurn: input.secondTurn, sameCircuit: first.effective === second.effective, changes }, "Compared two archived requests; " + changes.length + " wire records differ.");
  }, { sample: { input: { firstTurn: 1, secondTurn: 2 } } }),
  define("history.provenance", "conversation-history", "Locate an operation in the archive and report acceptance and source turn.", [field("operation", "string")], (input, context) => {
    text(input.operation, "operation identity");
    const rows = history(context).flatMap((t) => (t.observations ?? []).filter((o) => o.operation === input.operation).map((o) => ({ turn: t.order, operation: o.operation, tool: o.tool ?? "", accepted: o.accepted === true, circuit: o.text ?? o.circuit ?? "" })));
    if (!rows.length) error("not-found", "Operation was not found in the archive");
    return envelope({ records: rows }, "Found " + rows.length + " archived observation records for this operation.", { evidence: rows.filter((row) => row.accepted).map(({ turn: turn2, operation, tool }) => ({ turn: turn2, operation, tool })) });
  }, { sample: { input: { operation: "accepted_count_1" } } }),
  define("history.summarize", "conversation-history", "Produce a deterministic status summary from the retrieved turn list.", limitFields, (input, context) => {
    const source = dependency(context, "turns"), counts = {};
    if (!Array.isArray(source.rows)) error("invalid", "Turn-list evidence is malformed");
    for (const row of source.rows) counts[row.status] = (counts[row.status] ?? 0) + 1;
    return envelope({ turns: source.total, statusCounts: counts }, "The conversation contains " + source.total + " turns: " + Object.entries(counts).map(([key, value]) => value + " " + key).join(", ") + ".", { epistemic: "summary" });
  }, { dependencies: [{ tool: "history.list-turns", as: "turns" }], sample: { input: {} } }),
  define("memory.list-facts", "conversation-memory", "List active confirmed main-branch facts; hypotheses require explicit branch selection.", [field("branch", "string", false), field("includeInactive", "boolean", false), ...limitFields], (input, context) => {
    const branch = input.branch ?? "main";
    text(branch, "branch");
    return page(workspace(context).view().facts.filter((row) => row.branch === branch && (input.includeInactive === true || ["accepted", "derived", "assumption"].includes(row.status))), input, "workspace facts");
  }, { sample: { input: {} } }),
  define("memory.find-facts", "conversation-memory", "Find facts by exact concept, canonical identity or literal value fragment.", [field("concept", "string", false), field("identity", "string", false), field("text", "string", false), field("branch", "string", false), ...limitFields], (input, context) => {
    if (!["concept", "identity", "text"].some((key) => input[key] !== void 0)) error("invalid", "Supply a fact concept, identity or literal text");
    for (const key of ["concept", "identity", "text"]) if (input[key] !== void 0) text(input[key], key);
    return page(workspace(context).view().facts.filter((row) => row.branch === (input.branch ?? "main") && ["accepted", "derived", "assumption"].includes(row.status) && (input.concept === void 0 || row.concept === input.concept) && (input.identity === void 0 || row.identity === input.identity) && (input.text === void 0 || stableKey(row.value).includes(input.text))), input, "matching facts");
  }, { sample: { input: { concept: "temperature" } } }),
  define("memory.inspect-fact", "conversation-memory", "Inspect a fact, including source, epistemic status, revision and explicit support IDs.", [field("factId", "string")], (input, context) => {
    const fact = inspectedFact(input, context), changes = workspace(context).view().events.filter((row) => row.input.factId === fact.id || row.input.fact?.id === fact.id || row.result.fact?.id === fact.id || row.result.assumption?.id === fact.id || row.result.invalidated?.includes(fact.id));
    return envelope({ fact, revision: workspace(context).revision, changes }, "Fact " + fact.id + " has status " + fact.status + " in branch " + fact.branch + ".", { evidence: [{ factId: fact.id, source: fact.source, status: fact.status }] });
  }, { sample: { input: { factId: "f1" } } }),
  define("memory.find-conflicts", "conversation-memory", "Find unequal active assertions about the same concept and identity in a branch.", [field("branch", "string", false)], (input, context) => {
    const groups = /* @__PURE__ */ new Map();
    for (const fact of workspace(context).view().facts.filter((row) => row.branch === (input.branch ?? "main") && ["accepted", "derived", "assumption"].includes(row.status))) {
      const key = stableKey([fact.concept, fact.identity]);
      const group = groups.get(key) ?? [];
      group.push(fact);
      groups.set(key, group);
    }
    const conflicts = [...groups.values()].filter((group) => new Set(group.map((row) => stableKey(row.value))).size > 1).map((group) => ({ concept: group[0].concept, identity: group[0].identity, facts: group.map((row) => ({ id: row.id, value: row.value, source: row.source, status: row.status })) }));
    return envelope({ conflicts }, "Found " + conflicts.length + " conflicting assertion groups.", { epistemic: "entailed" });
  }, { sample: { input: {} } }),
  define("memory.trace-support", "conversation-memory", "Traverse explicit support links and report missing or inactive premises.", [field("factId", "string"), field("maxVisited", "integer", false)], (input, context) => {
    const start2 = dependency(context, "inspection").fact;
    if (start2?.id !== input.factId) error("invalid", "Fact inspection evidence does not match");
    const limit = input.maxVisited === void 0 ? 200 : integer(input.maxVisited, "support budget", 1, 1e4), rows = workspace(context).view().facts, byId = new Map(rows.map((row) => [row.id, row])), visited = /* @__PURE__ */ new Set(), queue = [start2.id], supports = [], missing = [];
    while (queue.length && visited.size < limit) {
      const id2 = queue.shift();
      if (visited.has(id2)) continue;
      visited.add(id2);
      const fact = byId.get(id2);
      if (!fact) {
        missing.push(id2);
        continue;
      }
      supports.push({ id: fact.id, status: fact.status, branch: fact.branch, source: fact.source, supports: fact.supports });
      for (const dependency3 of fact.supports) if (!visited.has(dependency3)) queue.push(dependency3);
    }
    const complete = queue.length === 0;
    return envelope({ supports, missing, pending: queue, allActive: complete && !missing.length && supports.every((row) => row.branch === "main" && ["accepted", "derived"].includes(row.status)) }, "Inspected " + supports.length + " support records; " + missing.length + " referenced premises are missing.", { complete, status: complete ? "ok" : "partial", epistemic: "entailed" });
  }, { dependencies: [{ tool: "memory.inspect-fact", as: "inspection" }], sample: { input: { factId: "f3" } } }),
  write("memory.propose-change", "conversation-memory", "Record a proposed new assertion or correction without applying it.", [field("action", "string"), field("fact", "Record"), field("reason", "string")], { expectedRevision: 0, action: "replace", fact: { id: "f1", concept: "temperature", identity: "kitchen", value: { celsius: 21 }, source: "user" }, reason: "The user corrected the measurement." }),
  write("memory.apply-change", "conversation-memory", "Apply a current proposal and invalidate dependent derived facts.", [field("proposalId", "string")], { expectedRevision: 1, proposalId: "proposal_1" }),
  write("memory.retract-fact", "conversation-memory", "Retract an accepted fact and transitively invalidate dependent conclusions.", [field("factId", "string"), field("reason", "string")], { expectedRevision: 0, factId: "f1", reason: "The source withdrew this reading." }),
  write("memory.assume", "conversation-memory", "Record a hypothetical fact in a named branch without promoting it to confirmed context.", [field("fact", "Record"), field("branch", "string")], { expectedRevision: 0, fact: { id: "hyp2", concept: "temperature", identity: "kitchen", value: { celsius: 25 }, source: "hypothesis" }, branch: "beta" }),
  define("memory.compare-branches", "conversation-memory", "Compare the canonical identities and values of two hypothesis branches.", [field("firstBranch", "string"), field("secondBranch", "string")], (input, context) => {
    text(input.firstBranch, "first branch");
    text(input.secondBranch, "second branch");
    const facts = workspace(context).view().facts.filter((row) => ["accepted", "derived", "assumption"].includes(row.status));
    const values = (branch) => new Map(facts.filter((row) => row.branch === branch).map((row) => [stableKey([row.concept, row.identity]), row])), a = values(input.firstBranch), b = values(input.secondBranch), same = [], different = [];
    for (const key of /* @__PURE__ */ new Set([...a.keys(), ...b.keys()])) {
      const before = a.get(key), after = b.get(key);
      if (before && after && stableKey(before.value) === stableKey(after.value)) same.push({ concept: before.concept, identity: before.identity });
      else different.push({ concept: (before ?? after).concept, identity: (before ?? after).identity, first: before ?? null, second: after ?? null });
    }
    return envelope({ same, different, firstBranch: input.firstBranch, secondBranch: input.secondBranch }, "The branches share " + same.length + " equal values and differ on " + different.length + " identities.", { epistemic: "candidate" });
  }, { sample: { input: { firstBranch: "main", secondBranch: "alpha" } } }),
  define("task.list", "conversation-task", "List workspace tasks with revision, parent and lifecycle state.", [field("status", "string", false), ...limitFields], (input, context) => page(workspace(context).view().tasks.filter((row) => input.status === void 0 || row.status === input.status).map((row) => ({ id: row.id, version: row.version, status: row.status, parent: row.parent, concept: rootConcept(row.circuit) })), input, "tasks"), { sample: { input: {} }, presentation: { rows: "rows", fields: [{ name: "id", label: "Task" }, { name: "status", label: "Status" }] } }),
  define("task.inspect", "conversation-task", "Inspect the current task circuit and its explicit obligation ledger.", [field("taskId", "string")], (input, context) => {
    const task = inspectedTask(input, context), changes = workspace(context).view().events.filter((row) => row.input.taskId === task.id || row.result.task?.id === task.id || row.result.change?.taskId === task.id);
    return envelope({ task, revision: workspace(context).revision, changes }, "Task " + task.id + " is " + task.status + " at version " + task.version + ".");
  }, { sample: { input: { taskId: "t1" } }, failurePresentation: [{ outcome: "not-found", message: "The requested task does not exist in this workspace." }] }),
  write("task.add", "conversation-task", "Create a task in the workspace without executing its circuit.", [field("taskId", "string"), field("circuit", "string"), field("expected", "Strings", false), field("parent", "string", false)], { expectedRevision: 0, taskId: "t2", circuit: '@g semantic-goal.task concept="inspect" agent=assistant theme="case-b"\n', expected: ["case-reviewed"], parent: "t1" }),
  write("task.propose-revision", "conversation-task", "Propose a new semantic-goal circuit while preserving protected restrictions.", [field("taskId", "string"), field("circuit", "string"), field("reason", "string")], { expectedRevision: 0, taskId: "t1", circuit: '@g semantic-goal.task concept="solve" agent=assistant theme="case-b" given=$limit\n@limit semantic-goal.preference concept="execution" property="max-steps" quantity=10\n', reason: "The user selected another target." }),
  write("task.apply-revision", "conversation-task", "Apply an unstale task revision, retaining history and resetting its support ledger.", [field("proposalId", "string")], { expectedRevision: 1, proposalId: "proposal_1" }),
  write("task.suspend", "conversation-task", "Suspend a current workspace task without cancelling external operations.", [field("taskId", "string"), field("reason", "string")], { expectedRevision: 0, taskId: "t1", reason: "Wait for the missing premise." }),
  write("task.resume", "conversation-task", "Reactivate a suspended workspace task without replaying an archived invocation.", [field("taskId", "string"), field("reason", "string")], { expectedRevision: 0, taskId: "t1", reason: "The requested clarification is available." }),
  define("task.progress", "conversation-task", "Compare expected obligations with the explicitly recorded support ledger.", [field("taskId", "string")], (input, context) => {
    const task = dependency(context, "inspection").task;
    if (task?.id !== input.taskId) error("invalid", "Task inspection belongs to another identity");
    const supported = task.expected.filter((item) => task.supported.includes(item)), missing = task.expected.filter((item) => !task.supported.includes(item));
    return envelope({ taskId: task.id, status: task.status, supported, missing, supportedCount: supported.length, total: task.expected.length, goalComplete: missing.length === 0 && task.expected.length > 0 }, "Task " + task.id + " has support for " + supported.length + " of " + task.expected.length + " declared obligations; " + missing.length + " remain.", { epistemic: "summary" });
  }, { dependencies: [{ tool: "task.inspect", as: "inspection" }], sample: { input: { taskId: "t1" } } }),
  define("question.list", "conversation-question", "List open or resolved questions and their typed choices.", [field("status", "string", false), ...limitFields], (input, context) => page(workspace(context).view().questions.filter((row) => input.status === void 0 || row.status === input.status), input, "questions"), { sample: { input: { status: "open" } }, presentation: { rows: "rows", fields: [{ name: "id", label: "Question" }, { name: "text" }, { name: "status", label: "Status" }] } }),
  write("question.resolve", "conversation-question", "Record a typed answer to one current question without inferring new facts from it.", [field("questionId", "string"), field("answer", "Record")], { expectedRevision: 0, questionId: "q1", answer: { value: "north" } })
];
var sampleCircuit = '@g semantic-goal.task concept="solve" agent=assistant theme="case-a" given=$limit\n@limit semantic-goal.preference concept="execution" property="max-steps" quantity=10\n';
function createConversationToolFixture(toolName) {
  const historyRows = [
    { order: 1, original: '@g semantic-goal.task concept="count-wrods" agent=assistant theme="notes.txt"\n', effective: '@g semantic-goal.task concept="count-words" agent=assistant theme="notes.txt"\n', status: "solved", observations: [{ operation: "accepted_count_1", tool: "words.count", accepted: true, text: '@count semantic-goal.info concept="word-count" quantity=3 theme="notes.txt"\n' }, { operation: "rejected_count_1", tool: "words.count", accepted: false, text: '@count semantic-goal.info concept="word-count" quantity=99 theme="wrong.txt"\n' }], exchanges: [{ kind: "question", question: "clarify_1", text: "Did you mean count words?", circuit: '@g semantic-goal.task concept="count-words" agent=assistant theme="notes.txt"\n', revision: 1 }, { kind: "answer", question: "clarify_1", text: "Choose 1.", circuit: "", revision: 1 }] },
    { order: 2, original: '@g semantic-goal.task concept="count-words" agent=assistant theme="draft.txt"\n', effective: '@g semantic-goal.task concept="count-words" agent=assistant theme="draft.txt"\n', status: "blocked", observations: [], exchanges: [] }
  ];
  const workspace2 = createConversationWorkspace({ history: () => clone2(historyRows), facts: [
    { id: "f1", concept: "temperature", identity: "kitchen", value: { celsius: 20 }, source: "user" },
    { id: "f2", concept: "temperature", identity: "kitchen", value: { celsius: 22 }, source: "sensor" },
    { id: "f3", concept: "comfortable", identity: "kitchen", value: { comfortable: true }, source: "rule-local", status: "derived", supports: ["f1"] },
    { id: "hyp1", concept: "temperature", identity: "kitchen", value: { celsius: 19 }, source: "hypothesis", status: "assumption", branch: "alpha" }
  ], tasks: [{ id: "t1", circuit: sampleCircuit, status: toolName === "task.resume" ? "suspended" : "active", expected: ["door-open", "service-ready"], supported: ["door-open"] }], questions: [{ id: "q1", text: "Which destination should I use?", datatype: "string", options: ["north", "south"], task: "t1" }] });
  if (toolName === "memory.apply-change") {
    const tool = conversationTools.find((row) => row.name === "memory.propose-change");
    workspace2.mutate(tool.name, clone2(tool.sample.input), { operationId: "fixture_fact_proposal" });
  }
  if (toolName === "task.apply-revision") {
    const tool = conversationTools.find((row) => row.name === "task.propose-revision");
    workspace2.mutate(tool.name, clone2(tool.sample.input), { operationId: "fixture_task_proposal" });
  }
  return { workspace: workspace2, history: () => clone2(historyRows), context: { workspace: workspace2, history: () => clone2(historyRows), operationId: "fixture_" + toolName.replaceAll(".", "_"), evidence: {} } };
}

// lib/controls.mjs
var definition = (concept, property, kind, defaultValue, extra = {}) => ({ concept, property, kind, default: defaultValue, ...extra });
var controlDefinitions = [
  definition("execution", "max-steps", "integer", 40, { minimum: 0 }),
  definition("execution", "max-cost", "number", null, { minimum: 0 }),
  definition("execution", "max-retries", "integer", null, { minimum: 0 }),
  definition("execution", "max-replays", "integer", 3, { minimum: 0 }),
  definition("execution", "yield-after", "integer", null, { minimum: 1 }),
  definition("execution", "persistence", "enum", "memory", { values: ["memory", "durable"] }),
  definition("execution", "resume", "enum", "auto", { values: ["auto", "require", "never"] }),
  definition("execution", "on-uncertain", "enum", "reconcile", { values: ["reconcile", "stop"] }),
  definition("execution", "allow-write", "boolean", true),
  definition("execution", "report", "enum", "full", { values: ["full", "summary"] }),
  definition("execution", "call-timeout", "duration", 3e4, { minimum: 1 }),
  definition("execution", "time-budget", "duration", null, { minimum: 1 }),
  definition("execution", "task-binding", "enum", "stable", { values: ["stable", "live"] }),
  definition("planning", "grounded-fact-sharing", "boolean", false),
  definition("planning", "partial-frontier", "enum", "off", { values: ["off", "required"] }),
  definition("planning", "mode", "enum", "auto", { values: ["auto", "global", "reactive"] }),
  definition("planning", "max-depth", "integer", 18, { minimum: 1 }),
  definition("planning", "max-expansions", "integer", 15e3, { minimum: 1 }),
  definition("planning", "max-solutions", "integer", 256, { minimum: 1 }),
  definition("planning", "max-states", "integer", 2e3, { minimum: 1 }),
  definition("planning", "global-depth", "integer", 30, { minimum: 1 }),
  definition("planning", "max-groundings", "integer", 5e4, { minimum: 1 }),
  definition("inference", "strategy", "enum", "incremental", { values: ["incremental", "full"] }),
  definition("inference", "max-rounds", "integer", 64, { minimum: 1 }),
  definition("inference", "max-matches", "integer", 5e4, { minimum: 1 }),
  definition("inference", "max-derived", "integer", 1e4, { minimum: 1 }),
  definition("knowledge", "max-age", "duration", null, { minimum: 1, scoped: true }),
  definition("knowledge", "observed-after", "time", null, { scoped: true }),
  definition("knowledge", "freshness", "enum", "known", { values: ["known", "current-run"], scoped: true }),
  definition("knowledge", "coverage", "enum", "known", { values: ["known", "complete"], scoped: true }),
  definition("knowledge", "source", "string", null, { scoped: true }),
  definition("knowledge", "store", "enum", "memory", { values: ["memory", "external"] }),
  definition("knowledge", "index", "enum", "role", { values: ["role", "scan"] }),
  definition("query", "selection", "enum", "unique", { values: ["unique", "first", "all"], scoped: true }),
  definition("interpretation", "mode", "enum", "ask", { values: ["strict", "ask", "auto-equivalent"] }),
  definition("interpretation", "max-candidates", "integer", 8, { minimum: 1 }),
  definition("interpretation", "max-edits", "integer", 2, { minimum: 1 }),
  definition("interpretation", "max-probes", "integer", 16, { minimum: 1 }),
  definition("retrieval", "page-size", "integer", 100, { minimum: 1 }),
  definition("retrieval", "max-pages", "integer", 100, { minimum: 1 }),
  definition("retrieval", "max-facts", "integer", 1e4, { minimum: 1 }),
  definition("retrieval", "max-examined", "integer", 1e4, { minimum: 1 }),
  definition("retrieval", "max-depth", "integer", 18, { minimum: 1 }),
  definition("retrieval", "max-patterns", "integer", 128, { minimum: 1 }),
  definition("retrieval", "max-expansions", "integer", 5e3, { minimum: 1 }),
  definition("tool", "enabled", "boolean", true, { topicRequired: true }),
  definition("tool", "penalty", "number", 0, { minimum: 0, topicRequired: true }),
  definition("tool", "max-retries", "integer", null, { minimum: 0, topicRequired: true })
];
var definitions = new Map(controlDefinitions.map((d) => [d.concept + "." + d.property, d]));
var durationUnits = Object.freeze({ millisecond: 1, milliseconds: 1, ms: 1, second: 1e3, seconds: 1e3, s: 1e3, sec: 1e3, minute: 6e4, minutes: 6e4, min: 6e4, hour: 36e5, hours: 36e5, h: 36e5, hr: 36e5, day: 864e5, days: 864e5, d: 864e5 });
var shape3 = (fields2) => ({ open: false, fields: Object.fromEntries(Object.entries(fields2).map(([key, type]) => [key, { type: type.replace(/\?$/, ""), required: !type.endsWith("?") }])) });
var controlSchemas = {
  "control.option": shape3({ concept: "string", property: "string", kind: "string", scope: "string", default: "term?", minimum: "number?" }),
  "control.choice": shape3({ option: "ref", value: "string" }),
  "control.unit": shape3({ option: "ref", name: "string", factor: "number" })
};
var fail2 = (message) => {
  const error2 = new Error(message);
  error2.status = "invalid_input";
  throw error2;
};
var many = (value) => value === void 0 ? [] : Array.isArray(value) ? value : [value];
function parsed(text2, mode) {
  const checked = checkSemanticGoal(text2, { mode });
  if (!checked.ok) {
    const error2 = new Error("Invalid preference circuit: " + checked.findings.map((f) => f.code).join("; "));
    error2.status = "invalid_input";
    error2.goalIssue = { kind: "invalid_schema", findings: checked.findings };
    throw error2;
  }
  return parseSop(text2).wires;
}
function valueOf(wire, byId, spec) {
  const hasNumber = Object.hasOwn(wire, "quantity"), hasTheme = Object.hasOwn(wire, "theme");
  if (hasNumber === hasTheme)
    fail2("Preference @" + wire.id.$ref + " requires exactly one quantity or theme");
  let value = hasNumber ? wire.quantity : wire.theme;
  if (isRef(value)) {
    const decoded = decodeValueReference(value, byId);
    if (!decoded.handled)
      fail2("A preference value must be a literal");
    value = unboxData(decoded.value);
  }
  if (spec.kind === "boolean" && ["true", "false"].includes(value))
    value = value === "true";
  if (spec.kind === "duration") {
    const scale = Object.hasOwn(durationUnits, wire.unit ?? "millisecond") ? durationUnits[wire.unit ?? "millisecond"] : void 0;
    if (!scale || !Number.isSafeInteger(value) || value < 1 || !Number.isSafeInteger(value * scale))
      fail2("Invalid duration for " + spec.concept + "." + spec.property + ". Use a positive integer and a declared duration unit.");
    value *= scale;
  } else if (wire.unit !== void 0)
    fail2("Only a duration preference has a unit");
  if (spec.kind === "time") {
    if (typeof value !== "string" || !/^\d{4}-\d\d-\d\dT.*(?:Z|[+-]\d\d:\d\d)$/.test(value) || !Number.isFinite(Date.parse(value)))
      fail2("observed-after requires an ISO timestamp with timezone");
    value = Date.parse(value);
  }
  if (["integer", "duration"].includes(spec.kind) && !Number.isSafeInteger(value))
    fail2(spec.property + " requires a safe integer");
  if (spec.kind === "number" && (typeof value !== "number" || !Number.isFinite(value)))
    fail2(spec.property + " requires a finite number");
  if (spec.kind === "boolean" && typeof value !== "boolean")
    fail2(spec.property + " requires true or false");
  if (spec.kind === "enum" && !spec.values.includes(value))
    fail2("Unsupported " + spec.property + ": " + String(value));
  if (spec.kind === "string" && (typeof value !== "string" || !value.trim()))
    fail2(spec.property + " requires text");
  if (spec.minimum !== void 0 && value < spec.minimum)
    fail2(spec.property + " is below its minimum");
  if (wire.polarity !== void 0) {
    if (wire.polarity !== "negative" || spec.kind !== "boolean")
      fail2("Only Boolean preferences accept negative polarity");
    value = !value;
  }
  return value;
}
function compileControls(requestText, contextText = "") {
  const values = /* @__PURE__ */ new Map(), origins = /* @__PURE__ */ new Map(), requestWires = parsed(requestText, "circuit"), contextWires = parsed(contextText, "context"), root = requestWires[0];
  const linked = new Set(many(root?.given).filter(isRef).map((v) => v.$ref));
  for (const [source, wires] of [["context", contextWires], ["request", requestWires]]) {
    const byId = new Map(wires.map((w) => [w.id.$ref, w])), local = /* @__PURE__ */ new Map();
    for (const wire of wires.filter((w) => w.type === "semantic-goal.preference")) {
      if (source === "request" && !linked.has(wire.id.$ref))
        fail2("Preference @" + wire.id.$ref + " must be linked from the root task with given");
      if (typeof wire.concept !== "string" || typeof wire.property !== "string")
        fail2("A preference requires one concept and one property");
      const key = wire.concept + "." + wire.property, spec = definitions.get(key);
      if (!spec)
        fail2("Uninterpreted operational preference " + key);
      for (const field4 of Object.keys(wire))
        if (!["id", "type", "concept", "property", "quantity", "theme", "unit", "topic", "agent", "modality", "polarity"].includes(field4))
          fail2("Uninterpreted preference role " + field4);
      if (wire.agent !== void 0 && !["user", "assistant"].includes(wire.agent))
        fail2("Preference agent must be user or assistant");
      if (wire.modality !== void 0 && wire.modality !== "necessity")
        fail2("Operational settings have exact requested values; use tool.penalty for a soft preference");
      let scope = "*";
      if (wire.topic !== void 0) {
        if (!spec.scoped && !spec.topicRequired)
          fail2("This preference cannot have a topic");
        scope = isRef(wire.topic) ? "@" + wire.topic.$ref : wire.topic;
        if (typeof scope !== "string" || !scope.length)
          fail2("Preference topic must name a concept, query, or tool");
        if (isRef(wire.topic) && byId.get(wire.topic.$ref)?.type !== "semantic-goal.query")
          fail2("A preference reference topic must name a query");
      }
      if (spec.topicRequired && scope === "*")
        fail2('Tool preference requires topic="tool.name"');
      const mapKey = key + "|" + scope, value = valueOf(wire, byId, spec);
      if (local.has(mapKey) && stableKey(local.get(mapKey)) !== stableKey(value))
        fail2("Conflicting preferences for " + mapKey);
      local.set(mapKey, value);
      values.set(mapKey, value);
      origins.set(mapKey, { source, wire: wire.id.$ref });
    }
  }
  const get = (key, concept, query) => {
    const keys = [...query ? [key + "|@" + query] : [], ...concept ? [key + "|" + concept] : [], key + "|*"];
    for (const source of ["request", "context"])
      for (const name2 of keys)
        if (origins.get(name2)?.source === source)
          return values.get(name2);
    return definitions.get(key)?.default;
  };
  const rows = [], writer = createValueWriter("effective_value");
  let i = 0;
  for (const [key, storedValue] of values) {
    const at = key.lastIndexOf("|"), name2 = key.slice(0, at), scope = key.slice(at + 1), spec = definitions.get(name2), query = scope.startsWith("@") ? scope.slice(1) : void 0, concept = query ? [...requestWires, ...contextWires].find((w) => w.id.$ref === query)?.concept : scope === "*" ? void 0 : scope, value = get(name2, concept, query) ?? storedValue;
    rows.push({ id: { $ref: "effective_preference_" + ++i }, type: "semantic-goal.preference", concept: spec.concept, property: spec.property, ...typeof value === "number" && Number.isSafeInteger(value) && spec.kind !== "time" ? { quantity: value } : { theme: spec.kind === "time" ? new Date(value).toISOString() : typeof value === "number" ? writer.write(value) : String(value) }, ...spec.kind === "duration" ? { unit: "millisecond" } : {}, ...scope !== "*" ? { topic: scope } : {} });
  }
  return { get, values, origins, text: emitSemantic([...rows, ...writer.wires]), requestWires, contextWires };
}
function applyControlPolicies(catalog, controls) {
  const policies = { scopes: new Map(catalog.policies.scopes), forbids: [...catalog.policies.forbids], penalties: [...catalog.policies.penalties] };
  if (!controls.get("execution.allow-write")) {
    for (const tool of catalog.tools)
      if (tool.kind === "write")
        policies.forbids.push({ id: "request_no_write_" + tool.id, tool: tool.id, purpose: "any", condition: null });
  }
  for (const tool of catalog.tools) {
    if (!controls.get("tool.enabled", tool.name))
      policies.forbids.push({ id: "request_disable_" + tool.id, tool: tool.id, purpose: "any", condition: null });
    const penalty = controls.get("tool.penalty", tool.name);
    if (penalty)
      policies.penalties.push({ id: "request_penalty_" + tool.id, tool: tool.id, purpose: "any", condition: null, amount: penalty });
    const caps = [controls.get("execution.max-retries"), controls.get("tool.max-retries", tool.name)].filter((v) => v !== null);
    if (caps.length)
      tool.retries = Math.min(tool.retries, ...caps);
  }
  for (const key of controls.values.keys())
    if (key.startsWith("tool.") && !catalog.tools.some((t) => key.endsWith("|" + t.name)))
      fail2("Preference names an unknown tool: " + key);
  catalog.policies = policies;
}

// lib/request-projection.mjs
var types = /* @__PURE__ */ new Set(["kb.pattern", "rule.spec", "rule.when", "rule.then", "goal.intent", "goal.want"]);
var many2 = (value) => value === void 0 ? [] : Array.isArray(value) ? value : [value];
var id = (value) => value?.$ref;
var fail3 = (message) => {
  throw Error(message);
};
function separateControls(original) {
  const checked = checkSemanticGoal(original);
  if (!checked.ok) return null;
  const wires = parseSop(original).wires;
  const byId = new Map(wires.map((wire) => [id(wire.id), wire]));
  const root = byId.get(checked.root);
  const selected = /* @__PURE__ */ new Set();
  function include(wire) {
    if (selected.has(id(wire.id))) return;
    selected.add(id(wire.id));
    for (const [key, value] of Object.entries(wire)) {
      if (key === "id") continue;
      for (const term of many2(value)) if (isRef(term)) {
        const child = byId.get(id(term));
        if (!child || key === "topic" || child.type !== "semantic-goal.info" || !["value-list", "value-record", "value-item", "value-field", "value-null", "number", "text", "boolean"].includes(child.concept))
          fail3("Projection cannot relocate a query-scoped control");
        include(child);
      }
    }
  }
  const controls = many2(root.given).filter((value) => byId.get(id(value))?.type === "semantic-goal.preference");
  for (const control of controls) {
    const wire = byId.get(id(control));
    if (wire.topic !== void 0 && wire.concept !== "tool")
      fail3("Projection cannot relocate a query-scoped control");
    include(wire);
  }
  const rest = many2(root.given).filter((value) => !selected.has(id(value)));
  if (rest.length) root.given = rest;
  else delete root.given;
  return {
    meaning: emitSemantic(wires.filter((wire) => !selected.has(id(wire.id))), { sourceText: original }),
    controls: wires.filter((wire) => selected.has(id(wire.id))),
    links: controls
  };
}
function validateProjectionOverlay(catalog, catalogExtension) {
  if (typeof catalogExtension !== "string" || catalogExtension.length > 128e3)
    fail3("Oversized request-scoped catalog extension");
  const catalogText = catalog.source;
  const baseIds = new Set(parseSop(catalogText).wires.map((wire) => id(wire.id)));
  const readTools = catalog.tools.filter((tool) => ["read", "pure"].includes(tool.kind) && !tool.executable);
  const inputHeads = new Set(readTools.flatMap((tool) => tool.needs.map((need) => need.concept)));
  const policyInputs = new Set([...catalog.policies.forbids, ...catalog.policies.penalties].flatMap((policy) => policy.condition ? [policy.condition.concept] : []));
  for (let changed = true; changed; ) {
    changed = false;
    for (const rule of catalog.rules) if (policyInputs.has(rule.head.concept)) {
      for (const need of rule.needs) if (!policyInputs.has(need.concept)) {
        policyInputs.add(need.concept);
        changed = true;
      }
    }
  }
  const receiptEffects = new Set(readTools.flatMap((tool) => tool.provides.map((effect) => effect.concept)));
  const extension = parseSop(catalogExtension).wires;
  const ids = new Set(extension.map((wire) => id(wire.id)));
  if (!extension.length || extension.length > 512 || ids.size !== extension.length || extension.some((wire) => !types.has(wire.type) || baseIds.has(id(wire.id)) || Object.entries(wire).some(([key, value]) => key !== "id" && isRef(value) && !ids.has(id(value)))))
    fail3("Invalid request-scoped catalog extension");
  const intents = extension.filter((wire) => wire.type === "goal.intent");
  if (intents.length !== 1 || catalog.intents.has(intents[0].concept)) fail3("Expected one fresh projected intent");
  const projectedText = catalogText + "\n" + catalogExtension;
  const prepared2 = prepareCatalog(projectedText), active = instantiatePreparedCatalog(prepared2, projectedText);
  for (const rule of active.rules.slice(catalog.rules.length))
    if (!inputHeads.has(rule.head.concept) || policyInputs.has(rule.head.concept))
      fail3("Projection rule head is outside the permitted dataflow interfaces");
  if (active.intents.get(intents[0].concept).wants.some((want) => !["receipt", "state"].includes(active.facts.get(want.concept)?.mode) || !receiptEffects.has(want.concept)))
    fail3("Projected goal must request a declared read or pure effect");
  return { catalogText: projectedText, catalog: active, preparedCatalog: prepared2 };
}
var hostPreferences = {
  maxSteps: "max-steps",
  maxCost: "max-cost",
  timeBudgetMs: "time-budget"
};
function projectCaps(original, context, hostLimits, executionConstraints) {
  const requested = compileControls(original, context);
  const caps = {};
  for (const [field4, property] of Object.entries(hostPreferences)) {
    const host = [hostLimits?.[field4], executionConstraints?.[field4]].filter((value) => value != null);
    if (!host.length) continue;
    const current = requested.get("execution." + property);
    caps[field4] = Math.min(...host, ...current === null ? [] : [current]);
  }
  return caps;
}
function effectiveTask(goal, separated, caps, original) {
  const controls = separated.controls, links = [...separated.links];
  const ids = /* @__PURE__ */ new Set([id(goal.id), ...controls.map((wire) => id(wire.id))]);
  let prefix = "projected_execution";
  while ([...ids].some((value) => value.startsWith(prefix + "_"))) prefix += "x";
  if (controls.some((row) => id(row.id) === id(goal.id))) goal.id = { $ref: prefix + "_task" };
  const rows = [goal, ...controls];
  if (Object.keys(caps).length) {
    for (const [field4, value] of Object.entries(caps))
      if (!Object.hasOwn(hostPreferences, field4) || !Number.isFinite(value) || value < 0 || field4 === "maxSteps" && !Number.isSafeInteger(value) || field4 === "timeBudgetMs" && value < 1)
        fail3("Invalid projected execution cap");
    const attachment = { $ref: prefix + "_caps" };
    links.push(attachment);
    rows.push({
      id: attachment,
      type: "semantic-goal.attachment",
      concept: "execution-constraints",
      text: JSON.stringify(caps)
    });
  }
  if (links.length) goal.given = links;
  const effective = emitSemantic(rows, { sourceText: original });
  compileControls(effective);
  return effective;
}
function validateConsumed(meaning, consumed) {
  const checked = checkSemanticGoal(meaning);
  if (!checked.ok || !Array.isArray(consumed)) fail3("Projection must account for every semantic slot");
  const slots = new Map(checked.wires.flatMap((wire) => wire.slots.map((slot, index) => [stableKey([wire.id, index]), { wire: wire.id, index, ...slot }])));
  for (const record3 of consumed) {
    const key = stableKey([record3?.wire, record3?.index]);
    if (!slots.has(key) || !sameRecord(record3, slots.get(key)))
      fail3("Projection contains an unknown, altered or repeated semantic slot");
    slots.delete(key);
  }
  if (slots.size) fail3("Projection must account for every semantic slot");
}
function configureRequestProjection(config, { catalog, sessionId, hostLimits }) {
  if (config === void 0) return void 0;
  if (!config || typeof config.id !== "string" || !config.id || config.id.length > 240 || typeof config.project !== "function" || typeof config.recognizes !== "function")
    fail3("A trusted request projector needs a pinned configuration ID and recognition and projection callbacks");
  const { id: projectionId, recognizes, project: propose } = config;
  return function project(original, turn2, saved, execution) {
    const checked = checkSemanticGoal(original);
    const root = checked.wires.find((wire) => wire.id === checked.root);
    if (!checked.ok || !root || !["semantic-goal.query", "semantic-goal.task"].includes(root.type) || catalog.intents.has(root.attrs.concept) || catalog.queryBindings.has(root.attrs.concept) || root.type === "semantic-goal.query" && catalog.facts.has(root.attrs.concept) || !recognizes(original))
      return null;
    if (saved && (saved.id !== projectionId || typeof saved.source !== "string" || typeof saved.revision !== "string"))
      fail3("Projected turn configuration no longer matches");
    let separated;
    try {
      separated = separateControls(original);
    } catch (error2) {
      if (saved) throw error2;
      return { pending: [{ reason: error2.message }] };
    }
    if (!separated) return null;
    const proposal = propose(separated.meaning, {
      namespace: sessionId + "_turn_" + turn2,
      ...saved && { scope: { source: saved.source, revision: saved.revision } }
    });
    if (proposal === void 0 || proposal === null) return null;
    if (proposal.status === "pending") return { pending: proposal.pending ?? [], consumed: proposal.consumed ?? [] };
    const { scope, requestText, catalogExtension, consumed, pending } = proposal;
    if (proposal.status !== "projected" || ![scope?.source, scope?.revision].every((value) => typeof value === "string" && value.length > 0 && value.length <= 2048) || typeof catalogExtension !== "string" || catalogExtension.length > 128e3 || typeof requestText !== "string")
      fail3("Invalid trusted request projection");
    if (pending !== void 0 && (!Array.isArray(pending) || pending.length))
      fail3("A projected goal cannot have pending semantic roles");
    validateConsumed(separated.meaning, consumed);
    const caps = execution ? projectCaps(original, execution.context ?? "", hostLimits, execution.executionConstraints) : saved?.caps ?? {};
    const record3 = { id: projectionId, source: scope.source, revision: scope.revision, caps };
    if (saved && !sameRecord(saved, record3)) fail3("Projected turn scope could not be reauthorized");
    const generated = parseSop(requestText).wires, [goal] = generated;
    const intents = goal?.concept;
    if (generated.length !== 1 || goal.type !== "semantic-goal.task" || !checkSemanticGoal(requestText).ok || !intents || catalog.intents.has(goal.concept) || Object.keys(goal).some((key) => !["id", "type", "concept", "agent"].includes(key)))
      fail3("Projection must generate one new bare declared task");
    const { catalogText: projectedText, catalog: active, preparedCatalog: prepared2 } = validateProjectionOverlay(catalog, catalogExtension);
    if (!active.intents.has(goal.concept)) fail3("Effective task must name the projected intent");
    const effective = effectiveTask(goal, separated, caps, original);
    return {
      record: record3,
      effective,
      catalogExtension,
      catalogText: projectedText,
      catalog: active,
      preparedCatalog: prepared2,
      consumed,
      pending: []
    };
  };
}
var sameRecord = (left, right) => stableKey(left) === stableKey(right);

// tools/tool-bindings.mjs
var shape4 = (fields2) => ({ open: false, fields: Object.fromEntries(Object.entries(fields2).map(([key, type]) => [key, { type: type.replace(/\?$/, ""), required: !type.endsWith("?") }])) });
var bindingSchemas = {
  "binding.spec": shape4({ tool: "string", target: "string", transport: "string", result: "string", description: "string?" }),
  "binding.arg": shape4({ binding: "ref", order: "number", source: "string", name: "string?", value: "term?" }),
  "binding.outcome": shape4({ binding: "ref", name: "string", source: "string", path: "string?", equals: "term?", always: "boolean?" }),
  "binding.fact": shape4({ outcome: "ref", concept: "string", each: "string?", polarity: "string?" }),
  "binding.field": shape4({ fact: "ref", role: "string", source: "string", name: "string?", path: "string?", value: "term?", codec: "string?", optional: "boolean?" }),
  "binding.report": shape4({ status: "string", declared: "number", ready: "number", missing: "number" }),
  "binding.issue": shape4({ report: "ref", tool: "string", code: "string", detail: "string" })
};
var DATA_SCHEMAS = Object.fromEntries(Object.entries(bindingSchemas).filter(([key]) => !["binding.report", "binding.issue"].includes(key)));
var NAME = /^[A-Za-z_][A-Za-z0-9_.-]*$/;
var LIMITS = Object.freeze({ maxFacts: 1e4, maxNodes: 1e5, maxDepth: 64, maxTextBytes: 8388608 });
var compiledBindings = /* @__PURE__ */ new WeakMap();
var scalar = (value) => typeof value === "string" || typeof value === "boolean" || typeof value === "number" && Number.isFinite(value);
var own = (value, key) => value !== null && value !== void 0 && Object.hasOwn(value, key);
var plain2 = (value) => value !== null && typeof value === "object" && !Array.isArray(value) && [Object.prototype, null].includes(Object.getPrototypeOf(value));
var ref3 = (id2) => ({ $ref: id2 });
function fail4(code, detail) {
  const error2 = new TypeError(detail);
  error2.code = code;
  throw error2;
}
function limitsOf(limits = {}) {
  const result2 = { ...LIMITS };
  for (const [name2, value] of Object.entries(limits)) {
    if (!own(LIMITS, name2) || !Number.isSafeInteger(value) || value < 1 || value > LIMITS[name2])
      fail4("binding_limits", "Binding limit must be a positive integer no greater than the host ceiling: " + name2);
    result2[name2] = value;
  }
  return result2;
}
function pathOf(path, label) {
  if (typeof path !== "string" || path !== "" && !path.startsWith("/") || path.length > 2048)
    fail4("binding_path", label + " requires an empty path or a slash-separated property path");
  if (path === "") return [];
  const parts = path.slice(1).split("/").map((part) => {
    if (/~(?![01])/u.test(part)) fail4("binding_path", "Invalid path escape in " + label);
    return part.replaceAll("~1", "/").replaceAll("~0", "~");
  });
  if (parts.length > 64) fail4("binding_path", "Property path is too deep");
  return parts;
}
function select(value, path) {
  let current = value;
  for (const key of path) {
    if (current === null || typeof current !== "object" || !own(current, key)) return { found: false };
    if (Array.isArray(current) && !/^(0|[1-9]\d*)$/u.test(key)) return { found: false };
    const descriptor = Object.getOwnPropertyDescriptor(current, key);
    if (!descriptor || !own(descriptor, "value")) fail4("binding_data", "Accessors are not return data");
    current = descriptor.value;
  }
  return { found: true, value: current };
}
function copyData(value, limits, { allowUndefined = false } = {}) {
  let nodes = 0, textBytes = 0;
  const active = /* @__PURE__ */ new Set(), encoder = new TextEncoder();
  function visit(item, depth) {
    if (++nodes > limits.maxNodes || depth > limits.maxDepth) fail4("binding_data_budget", "Return data exceeds the configured structural budget");
    if (item === void 0 && allowUndefined) return void 0;
    if (item === null || typeof item === "boolean") return item;
    if (typeof item === "string") {
      textBytes += encoder.encode(item).length;
      if (textBytes > limits.maxTextBytes) fail4("binding_data_budget", "Return text exceeds the configured byte budget");
      return item;
    }
    if (typeof item === "number" && Number.isFinite(item)) return item;
    if (!Array.isArray(item) && !plain2(item)) fail4("binding_data", "A projected return value must be finite scalar data, a plain record, a list, or null");
    if (active.has(item)) fail4("binding_data", "A projected return value cannot be cyclic");
    active.add(item);
    const result2 = Array.isArray(item) ? [] : Object.create(Object.getPrototypeOf(item));
    for (const key of Object.keys(item)) {
      if (Array.isArray(item) && !/^(0|[1-9]\d*)$/u.test(key)) fail4("binding_data", "List return data cannot have named properties");
      const descriptor = Object.getOwnPropertyDescriptor(item, key);
      if (!descriptor || !own(descriptor, "value")) fail4("binding_data", "Accessors are not return data");
      textBytes += encoder.encode(key).length;
      if (textBytes > limits.maxTextBytes) fail4("binding_data_budget", "Return text exceeds the configured byte budget");
      const child = visit(descriptor.value, depth + 1);
      Object.defineProperty(result2, key, { value: child, enumerable: true, configurable: true, writable: true });
    }
    if (Array.isArray(item) && result2.length !== item.length || Array.isArray(item) && Object.keys(item).length !== item.length)
      fail4("binding_data", "Sparse return lists are not supported");
    active.delete(item);
    return result2;
  }
  return visit(value, 0);
}
function errorData(error2, limits) {
  if (!(error2 instanceof Error)) return copyData(error2, limits);
  const result2 = /* @__PURE__ */ Object.create(null);
  for (const key of Object.getOwnPropertyNames(error2)) {
    if (key === "stack") continue;
    const descriptor = Object.getOwnPropertyDescriptor(error2, key);
    if (!descriptor || !own(descriptor, "value")) fail4("binding_data", "Error accessors are not outcome data");
    result2[key] = descriptor.value;
  }
  return copyData(result2, limits);
}
function codec(value, name2) {
  if (name2 === "identity") return value;
  if (name2 === "trim") {
    if (typeof value !== "string") fail4("binding_codec", "trim requires text");
    return value.trim();
  }
  if (name2 === "boolean") {
    if (typeof value === "boolean") return value;
    if (typeof value === "string" && ["true", "false"].includes(value.trim())) return value.trim() === "true";
    fail4("binding_codec", "boolean requires true or false");
  }
  if (typeof value === "number") {
    if (name2 === "integer" && Number.isSafeInteger(value) || name2 === "number" && Number.isFinite(value)) return value;
    fail4("binding_codec", "Numeric value violates the declared conversion");
  }
  const pattern = name2 === "integer" ? /^[+-]?\d+$/u : /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/u;
  if (typeof value !== "string" || !pattern.test(value.trim())) fail4("binding_codec", name2 + " requires decimal numeric text");
  const parsed2 = Number(value.trim());
  if (!Number.isFinite(parsed2) || name2 === "integer" && !Number.isSafeInteger(parsed2)) fail4("binding_codec", "Numeric text is outside the supported range");
  return parsed2;
}
function registryMap(registry, name2) {
  if (registry === void 0) return /* @__PURE__ */ new Map();
  if (!(registry instanceof Map) && !plain2(registry)) fail4("binding_registry", name2 + " must be a Map or a plain record");
  const entries = registry instanceof Map ? [...registry] : Object.entries(registry);
  for (const [key, value] of entries)
    if (typeof key !== "string" || !NAME.test(key) || typeof value !== "function") fail4("binding_registry", "Registered targets require an identifier and a callable implementation");
  return new Map(entries);
}
function loadToolBindings(source, { catalog } = {}) {
  if (!catalog?.toolById || !catalog?.facts) fail4("binding_catalog", "A loaded tool catalog is required");
  if (typeof source !== "string" || new TextEncoder().encode(source).length > 1048576) fail4("binding_source", "Bindings require SOP text of at most one MiB");
  const wires = parseSop(source).wires;
  const errors = validateWires(wires, DATA_SCHEMAS);
  for (const wire of wires)
    for (const [key, value] of Object.entries(wire))
      if (Array.isArray(value) || isVar(value) || key !== "id" && isRef(value) && !["binding", "outcome", "fact"].includes(key))
        errors.push("@" + wire.id.$ref + ": a binding field must have one ground value");
  if (errors.length) fail4("binding_schema", errors.join("; "));
  const byId = new Map(wires.map((wire) => [wire.id.$ref, wire])), used = /* @__PURE__ */ new Set(), byTool = /* @__PURE__ */ new Map();
  function children(parent, type, relation) {
    return wires.filter((wire) => wire.type === type && wire[relation].$ref === parent.id.$ref);
  }
  function use(wire) {
    used.add(wire.id.$ref);
    return wire;
  }
  function metadata(row, allowed) {
    for (const key of ["name", "path", "value"])
      if (own(row, key) && !allowed.includes(key)) fail4("binding_schema", "@" + row.id.$ref + ": " + row.source + " cannot use " + key);
  }
  for (const row of wires.filter((wire) => wire.type === "binding.spec")) {
    use(row);
    const tool = catalog.tools.find((tool2) => tool2.name === row.tool);
    if (!tool || byTool.has(row.tool)) fail4("binding_tool", "Missing or duplicate tool binding: " + row.tool);
    if (!NAME.test(row.target) || !["function", "command", "adapter"].includes(row.transport) || !["project", "sop"].includes(row.result))
      fail4("binding_spec", "Unknown binding transport, result mode, or target identifier");
    if (row.transport === "command" && tool.executable !== row.target)
      fail4("binding_command", "A command target must equal tool.executable");
    const args = children(row, "binding.arg", "binding").map(use).sort((a, b) => a.order - b.order);
    if (row.transport !== "function" && args.length) fail4("binding_arg", "Only a function binding declares positional binding.arg entries");
    for (const [index, arg] of args.entries()) {
      if (arg.order !== index + 1) fail4("binding_arg", "Function argument positions must be consecutive, unique, and start at one");
      if (!["argument", "arguments", "operation", "signal", "context", "literal"].includes(arg.source)) fail4("binding_arg", "Unknown argument source");
      metadata(arg, arg.source === "argument" ? ["name"] : arg.source === "literal" ? ["value"] : []);
      if (arg.source === "argument" && !tool.params.some((param) => param.name === arg.name)) fail4("binding_arg", "An argument source must name a declared tool parameter");
      if (arg.source === "literal" && (!own(arg, "value") || !scalar(arg.value))) fail4("binding_arg", "A literal argument must be a scalar SOP value");
    }
    const outcomes = [], selectors = /* @__PURE__ */ new Set();
    for (const outcomeRow of children(row, "binding.outcome", "binding")) {
      use(outcomeRow);
      const declared = tool.outcomes.get(outcomeRow.name);
      if (!declared || !["return", "throw"].includes(outcomeRow.source)) fail4("binding_outcome", "A binding outcome must name a declared outcome and return/throw source");
      const unconditional = outcomeRow.always === true;
      if (unconditional && (own(outcomeRow, "equals") || own(outcomeRow, "path")) || !unconditional && (!own(outcomeRow, "equals") || !scalar(outcomeRow.equals)))
        fail4("binding_outcome", "An outcome requires either always=true or an explicit scalar equality selector");
      if (own(outcomeRow, "always") && outcomeRow.always !== true) fail4("binding_outcome", "Omit always or set it to true");
      if (unconditional && outcomeRow.source === "throw") fail4("binding_outcome", "Thrown errors require an explicit equality selector; unmapped errors remain transport failures");
      const outcomePath = pathOf(outcomeRow.path ?? "", "outcome");
      const selector = stableKey([outcomeRow.source, unconditional, outcomePath, outcomeRow.equals]);
      if (selectors.has(selector)) fail4("binding_outcome", "Duplicate outcome equality selector");
      selectors.add(selector);
      const facts = [];
      for (const factRow of children(outcomeRow, "binding.fact", "outcome")) {
        use(factRow);
        const spec = catalog.facts.get(factRow.concept);
        if (!spec || !["positive", "negative"].includes(factRow.polarity ?? "positive")) fail4("binding_fact", "A fact projection requires a declared concept and polarity");
        if (!declared.observe.some((entry) => typeof entry.pattern.concept !== "string" || entry.pattern.concept === factRow.concept))
          fail4("binding_fact", "Projected fact is outside the declared outcome footprint");
        const roles = /* @__PURE__ */ new Set(), fields2 = [];
        for (const fieldRow of children(factRow, "binding.field", "fact")) {
          use(fieldRow);
          if (roles.has(fieldRow.role) || !own(spec.slots, fieldRow.role)) fail4("binding_field", "A projected role must be declared once in its fact schema");
          roles.add(fieldRow.role);
          if (!["argument", "result", "row", "literal", "operation", "null"].includes(fieldRow.source)) fail4("binding_field", "Unknown fact field source");
          metadata(fieldRow, fieldRow.source === "argument" ? ["name", "path"] : ["result", "row"].includes(fieldRow.source) ? ["path"] : fieldRow.source === "literal" ? ["value"] : []);
          if (fieldRow.source === "argument" && !tool.params.some((param) => param.name === fieldRow.name)) fail4("binding_field", "A field argument source must name a tool parameter");
          if (fieldRow.source === "row" && factRow.each === void 0) fail4("binding_field", "A row field needs binding.fact each");
          if (fieldRow.source === "literal" && (!own(fieldRow, "value") || !scalar(fieldRow.value))) fail4("binding_field", "A literal fact field must be a scalar SOP value");
          if (fieldRow.optional && (spec.slots[fieldRow.role].required || spec.keys.includes(fieldRow.role))) fail4("binding_field", "A required fact role cannot be projected optionally");
          if (!["identity", "trim", "integer", "number", "boolean"].includes(fieldRow.codec ?? "identity")) fail4("binding_codec", "Unknown field codec");
          const conversion = fieldRow.codec ?? "identity", fieldPath = pathOf(fieldRow.path ?? "", "field");
          if (["literal", "null"].includes(fieldRow.source)) {
            const literal = codec(fieldRow.source === "null" ? null : fieldRow.value, conversion);
            if (!matchesDatatype(data(literal), spec.slots[fieldRow.role].datatype, catalog.types)) fail4("binding_field", "A literal projection violates its fact role datatype");
          }
          if (fieldRow.source === "argument") {
            const parameter = tool.params.find((param) => param.name === fieldRow.name);
            if (!parameter.required && !own(parameter, "default") && !fieldRow.optional) fail4("binding_field", "An optional parameter needs a default or optional fact projection");
            if (!fieldPath.length && conversion === "identity" && !typesCompatible([parameter.datatype, spec.slots[fieldRow.role].datatype], catalog.types))
              fail4("binding_field", "Argument projection and fact role datatypes are incompatible");
          }
          fields2.push({ ...fieldRow, pathParts: fieldPath, codec: conversion });
        }
        for (const [role, slot] of Object.entries(spec.slots))
          if ((slot.required || spec.keys.includes(role)) && !roles.has(role)) fail4("binding_field", "A fact projection omits required role " + factRow.concept + "." + role);
        facts.push({ ...factRow, fields: fields2, eachParts: factRow.each === void 0 ? null : pathOf(factRow.each, "each") });
      }
      for (const required of declared.observe.filter((entry) => entry.required))
        if (!facts.some((fact) => (typeof required.pattern.concept !== "string" || required.pattern.concept === fact.concept) && (typeof required.pattern.polarity !== "string" || required.pattern.polarity === (fact.polarity ?? "positive"))))
          fail4("binding_fact", "A projected outcome omits a required observation concept");
      outcomes.push({ ...outcomeRow, unconditional, pathParts: outcomePath, facts });
    }
    if (row.result === "sop" && outcomes.length || row.result === "project" && !outcomes.some((outcome) => outcome.source === "return"))
      fail4("binding_outcome", "SOP passthrough uses no projections; projected output needs at least one return outcome");
    for (const kind of ["return", "throw"]) {
      const group = outcomes.filter((outcome) => outcome.source === kind);
      if (group.length > 1 && group.some((outcome) => outcome.unconditional)) fail4("binding_outcome", "An unconditional return selector cannot overlap other selectors");
    }
    byTool.set(tool.name, { ...row, tool, args, outcomes });
  }
  for (const wire of wires) if (!used.has(wire.id.$ref)) {
    const relation = wire.binding ?? wire.outcome ?? wire.fact;
    fail4("binding_reference", "@" + wire.id.$ref + ": unowned or unreachable binding row" + (relation && !byId.has(relation.$ref) ? " (missing owner)" : ""));
  }
  const result2 = Object.freeze({ source, count: byTool.size, tools: Object.freeze([...byTool.keys()]), entries: Object.freeze([...byTool.values()].map((entry) => Object.freeze({ tool: entry.tool.name, target: entry.target, transport: entry.transport, result: entry.result }))) });
  compiledBindings.set(result2, { catalog, byTool });
  return result2;
}
function prepared(options) {
  const catalog = options.catalog;
  const bindings = options.bindings ?? loadToolBindings(options.bindingText, { catalog });
  const compiled = compiledBindings.get(bindings);
  if (!compiled || compiled.catalog !== catalog) fail4("binding_compiled", "Use bindings loaded against this exact catalog");
  const targets = { function: registryMap(options.functions, "functions"), command: registryMap(options.commands, "commands"), adapter: registryMap(options.adapters, "adapters") };
  return { bindings, compiled, targets };
}
function inspectToolBindings(options) {
  const { compiled, targets } = prepared(options), issues = [];
  let ready = 0;
  for (const tool of options.catalog.tools) {
    const binding = compiled.byTool.get(tool.name);
    if (!binding) issues.push({ tool: tool.name, code: "missing_binding", detail: "The tool has a semantic contract but no invocation binding." });
    else if (!targets[binding.transport].has(binding.target)) issues.push({ tool: tool.name, code: "missing_target", detail: "The host has not registered target " + binding.target + "." });
    else ready++;
  }
  const status = issues.length ? "incomplete" : "ready";
  const text2 = serializeCircuit([{ id: ref3("bindings"), type: "binding.report", status, declared: options.catalog.tools.length, ready, missing: issues.length }, ...issues.map((issue, index) => ({ id: ref3("binding_issue_" + (index + 1)), type: "binding.issue", report: ref3("bindings"), ...issue }))]);
  return { status, ready, issues, text: text2 };
}
function createBoundInvoker(options) {
  const { bindings, compiled, targets } = prepared(options), catalog = options.catalog, limits = limitsOf(options.limits);
  const unavailableReasons = new Map(options.unavailableReasons ?? []);
  const availability = Object.freeze(catalog.tools.map((tool) => {
    const binding = compiled.byTool.get(tool.name), available = Boolean(binding && targets[binding.transport].has(binding.target));
    return Object.freeze({ tool: tool.name, available, reason: !binding ? "missing_binding" : !available ? unavailableReasons.get(tool.name) ?? "missing_target" : "registered" });
  }));
  const invoke = async (invocation) => {
    throwIfAborted(invocation.signal);
    const tool = catalog.toolById.get(invocation.tool?.id);
    if (!tool || tool.name !== invocation.tool.name) fail4("binding_tool", "The invocation must identify a tool in this catalog");
    const binding = compiled.byTool.get(tool.name);
    if (!binding) fail4("binding_missing", "No invocation binding exists for tool " + tool.name);
    if (!targets[binding.transport].has(binding.target)) fail4("binding_missing_target", "The host has not registered target " + binding.target + " for " + tool.name);
    if (typeof invocation.operation !== "string" || !invocation.operation || /\s/u.test(invocation.operation)) fail4("binding_operation", "An invocation requires a single-token operation identity");
    if (!plain2(invocation.args)) fail4("binding_arguments", "Invocation args must be a plain record");
    const args = copyData(invocation.args, limits), symbolic = /* @__PURE__ */ new Map();
    for (const key of Object.keys(args)) if (!tool.params.some((param) => param.name === key)) fail4("binding_arguments", "Unknown invocation parameter " + key);
    for (const param of tool.params) {
      if (!own(args, param.name) && own(param, "default")) args[param.name] = copyData(unboxData(param.default), limits);
      if (!own(args, param.name)) {
        if (param.required) fail4("binding_arguments", "Missing invocation parameter " + param.name);
        continue;
      }
      const value = data(args[param.name]);
      if (!matchesDatatype(value, param.datatype, catalog.types)) fail4("binding_arguments", "Invocation parameter violates its datatype: " + param.name);
      symbolic.set(param.variable, value);
    }
    const context = Object.freeze({ operation: invocation.operation, signal: invocation.signal, tool: tool.name });
    const targetArgs = copyData(args, limits);
    const implementation = targets[binding.transport].get(binding.target);
    const argv = tool.argv.map((term) => {
      const value = subst(term, symbolic);
      if (!scalar(value)) fail4("binding_arguments", "Command argument is not a scalar value");
      return String(value);
    });
    if (binding.transport === "command" && (!Array.isArray(invocation.argv) || stableKey(argv) !== stableKey(invocation.argv))) fail4("binding_arguments", "Command argv differs from the declared grounded argument vector");
    let raw, kind = "return", originalError;
    try {
      if (binding.transport === "function") {
        const positional = binding.args.map((arg) => arg.source === "argument" ? targetArgs[arg.name] : arg.source === "arguments" ? targetArgs : arg.source === "operation" ? context.operation : arg.source === "signal" ? context.signal : arg.source === "context" ? context : arg.value);
        raw = await implementation(...positional);
      } else if (binding.transport === "command") raw = await implementation([...argv], context);
      else raw = await implementation({ ...invocation, tool, args: targetArgs, argv: [...argv] });
    } catch (error2) {
      throwIfAborted(invocation.signal);
      if (binding.result === "sop" || !binding.outcomes.some((outcome) => outcome.source === "throw")) throw error2;
      originalError = error2;
      raw = errorData(error2, limits);
      kind = "throw";
    }
    throwIfAborted(invocation.signal);
    if (binding.result === "sop") {
      const source = binding.transport === "command" ? raw?.stdout : raw;
      if (typeof source !== "string" || new TextEncoder().encode(source).length > limits.maxTextBytes) fail4("binding_sop", "A SOP binding must return bounded SOP text");
      const observation = isNativeObservation(source) ? parseNativeObservation(source, { catalog, operation: context.operation, tool: tool.name }) : parseObservation(source, { catalog, operation: context.operation, tool: tool.name });
      if (observation.operation !== context.operation || observation.tool !== tool.name) fail4("binding_sop", "Returned SOP observation identifies another operation or tool");
      const outcome = tool.outcomes.get(observation.outcome);
      if (!outcome) fail4("binding_outcome", "Returned SOP names an undeclared outcome");
      if (observation.facts.length > limits.maxFacts) fail4("binding_data_budget", "Returned SOP has too many facts");
      validateOutcomeFacts(observation.facts, tool, outcome, catalog, symbolic);
      return source;
    }
    const result2 = kind === "throw" ? raw : copyData(raw, limits, { allowUndefined: true });
    const matching = binding.outcomes.filter((outcome) => {
      if (outcome.source !== kind) return false;
      if (outcome.unconditional) return true;
      const selected2 = select(result2, outcome.pathParts);
      return selected2.found && selected2.value === outcome.equals;
    });
    if (!matching.length && originalError) throw originalError;
    if (matching.length !== 1) fail4("binding_outcome", matching.length ? "Return value matches multiple outcome selectors" : "Return value matches no declared outcome selector");
    const selected = matching[0], facts = [];
    for (const projection of selected.facts) {
      let rows = [void 0];
      if (projection.eachParts !== null) {
        const list = select(result2, projection.eachParts);
        if (!list.found || !Array.isArray(list.value)) fail4("binding_projection", "A repeated fact projection requires a returned list");
        rows = list.value;
      }
      for (const row of rows) {
        if (facts.length >= limits.maxFacts) fail4("binding_data_budget", "Projected observation exceeds its fact budget");
        const fact = { concept: projection.concept, polarity: projection.polarity ?? "positive" };
        for (const field4 of projection.fields) {
          const root = field4.source === "argument" ? args[field4.name] : field4.source === "result" ? result2 : field4.source === "row" ? row : field4.source === "operation" ? context.operation : field4.source === "null" ? null : field4.value;
          const value = select(root, field4.pathParts);
          if (!value.found || value.value === void 0) {
            if (field4.optional) continue;
            fail4("binding_projection", "Returned data is missing required fact role " + projection.concept + "." + field4.role);
          }
          fact[field4.role] = data(codec(value.value, field4.codec));
        }
        const normalized2 = normalizeFact(fact);
        validateFact(normalized2, catalog);
        facts.push(normalized2);
      }
    }
    validateOutcomeFacts(facts, tool, tool.outcomes.get(selected.name), catalog, symbolic);
    return makeNativeObservation({ operation: context.operation, tool: tool.name, outcome: selected.name, facts, catalog });
  };
  Object.defineProperties(invoke, {
    availability: { value: availability, enumerable: true },
    catalogSource: { value: catalog.source, enumerable: true },
    withCatalogExtension: { value(extensionText) {
      const overlay = validateProjectionOverlay(catalog, extensionText);
      return createBoundInvoker({
        catalog: overlay.catalog,
        bindingText: bindings.source,
        functions: targets.function,
        commands: targets.command,
        adapters: targets.adapter,
        limits,
        unavailableReasons
      });
    } }
  });
  return invoke;
}

// tools/default/catalog.mjs
var ref4 = (id2) => ({ $ref: id2 });
var variable = (name2) => ({ $var: name2 });
var safe = (name2) => name2.replaceAll(/[^A-Za-z0-9_]/g, "_");
var shape5 = (fields2) => ({ open: false, fields: Object.fromEntries(Object.entries(fields2).map(([key, type]) => [key, { type: type.replace(/\?$/, ""), required: !type.endsWith("?") }])) });
var defaultToolSchemas = {
  "default.capability": shape5({ name: "string", family: "string", kind: "string", description: "string", semantics: "string", limits: "string", prerequisites: "number", inputType: "string" }),
  "default.dependency": shape5({ tool: "string", provider: "string", as: "string", allowPartial: "boolean" }),
  "default.verification": shape5({ name: "string", status: "string", calls: "number", expected: "string", detail: "string" }),
  "default.summary": shape5({ tools: "number", passed: "number", failed: "number", calls: "number" }),
  "thinking.session": shape5({ format: "number", name: "string", sequence: "number", dialogue: "string", workspace: "string", jobs: "ref", lastJob: "string?" }),
  "thinking.slice": shape5({ task: "string", order: "number", status: "string", goalEstablished: "boolean", elapsedMs: "number", calls: "number", detail: "string" })
};
function buildToolCatalog(definitions2) {
  if (!Array.isArray(definitions2) || !definitions2.length) throw Error("Tool definitions must be a nonempty list");
  const names = /* @__PURE__ */ new Map(), ids = /* @__PURE__ */ new Set();
  for (const def of definitions2) {
    if (!/^[A-Za-z_][A-Za-z0-9_.-]*$/.test(def.name) || names.has(def.name) || ids.has(safe(def.name)) || typeof def.run !== "function") throw Error("Invalid or duplicate tool " + def.name);
    names.set(def.name, def);
    ids.add(safe(def.name));
  }
  const rows = [], bindings = [], interpretation = [], knowledge = [], manifest = [];
  const row = (id2, type, fields2 = {}) => rows.push({ id: ref4(id2), type, ...fields2 });
  const bind = (id2, type, fields2 = {}) => bindings.push({ id: ref4(id2), type, ...fields2 });
  row("record", "type.spec", { name: "Record", kind: "record", closed: false });
  for (const [name2, item] of [["Records", "Record"], ["Strings", "string"], ["Numbers", "number"], ["Integers", "integer"]]) row(safe(name2), "type.spec", { name: name2, kind: "list", item, minimum: 0, maximum: 1e5 });
  for (const [name2, values] of [["CognitionStatus", ["ok", "partial", "invalid", "not-found"]], ["EpistemicStatus", ["entailed", "hypothesis", "candidate", "observed", "summary"]]]) {
    row(safe(name2), "type.spec", { name: name2, kind: "scalar", base: "string" });
    values.forEach((value, index) => row(safe(name2) + "_" + index, "type.enum", { of: ref4(safe(name2)), value }));
  }
  row("result", "fact.spec", { concept: "cognition-result", mode: "receipt" });
  const outputFields = { status: "CognitionStatus", complete: "boolean", usable: "boolean", epistemic: "EpistemicStatus", value: "Record", evidence: "Records", summary: "string" };
  for (const [role, datatype] of Object.entries({ tool: "string", input: "Record", ...outputFields })) row("result_" + role, "fact.slot", { fact: ref4("result"), role, datatype, required: true });
  for (const [semantic, field4] of [["name", "tool"], ["topic", "input"], ["theme", "value"], ["property", "status"], ["manner", "summary"]]) row("result_query_" + semantic, "query.role", { concept: "cognition-result", semantic, field: field4 });
  row("result_binding", "query.binding", { concept: "cognition-result", role: "value" });
  row("capability", "fact.spec", { concept: "cognitive-capability", mode: "state" });
  for (const [role, datatype] of Object.entries({ name: "string", family: "string", kind: "string", description: "string", semantics: "string", limits: "string", prerequisites: "integer" })) row("capability_" + role, "fact.slot", { fact: ref4("capability"), role, datatype, required: true });
  row("capability_key", "fact.key", { fact: ref4("capability"), role: "name", order: 1 });
  for (const [semantic, field4] of [["name", "name"], ["topic", "family"], ["property", "kind"], ["theme", "description"]]) row("capability_query_" + semantic, "query.role", { concept: "cognitive-capability", semantic, field: field4 });
  row("capability_binding", "query.binding", { concept: "cognitive-capability", role: "name" });
  row("workspace_version", "fact.spec", { concept: "conversation-revision", mode: "state" });
  row("workspace_version_scope", "fact.slot", { fact: ref4("workspace_version"), role: "scope", datatype: "string", required: true });
  row("workspace_version_number", "fact.slot", { fact: ref4("workspace_version"), role: "revision", datatype: "integer", required: true });
  row("workspace_version_key", "fact.key", { fact: ref4("workspace_version"), role: "scope", order: 1 });
  interpretation.push({ id: ref4("workspace_version_memory"), type: "dialogue.memory", concept: "conversation-revision", scope: "session" });
  const declaredEffects = /* @__PURE__ */ new Map();
  for (const def of definitions2) for (const effect of def.observedFacts ?? []) {
    const previous = declaredEffects.get(effect.concept);
    const signature = JSON.stringify({ fields: effect.fields, mode: effect.mode, keys: effect.keys, memory: effect.memory });
    if (previous && previous !== signature) throw Error("Conflicting tool effect schema " + effect.concept);
    if (previous) continue;
    declaredEffects.set(effect.concept, signature);
    const id2 = "effect_" + safe(effect.concept);
    row(id2, "fact.spec", { concept: effect.concept, mode: effect.mode ?? "receipt" });
    if (effect.memory) interpretation.push({ id: ref4(id2 + "_memory"), type: "dialogue.memory", concept: effect.concept, scope: effect.memory });
    for (const [role, datatype] of Object.entries(effect.fields)) row(id2 + "_" + safe(role), "fact.slot", {
      fact: ref4(id2),
      role,
      datatype: datatype.replace(/\?$/u, ""),
      required: !datatype.endsWith("?")
    });
    for (const [order, role] of (effect.keys ?? []).entries()) row(id2 + "_key_" + order, "fact.key", { fact: ref4(id2), role, order: order + 1 });
  }
  for (const [at, def] of definitions2.entries()) {
    const id2 = "tool_" + safe(def.name), inputType = "Input_" + safe(def.name), kind = def.kind ?? "pure", deps2 = def.dependencies ?? [];
    const parameterOnly = def.parameterOnly === true;
    if (!["pure", "read", "write"].includes(kind) || !Array.isArray(def.inputFields)) throw Error("Invalid contract " + def.name);
    if (parameterOnly && (def.resultMode !== "sop" || !def.nativeParameters || def.inputFields.length || !def.parameters?.length || def.parameters.some((port) => port.required === false) || deps2.length || def.prerequisites?.length || def.observedFacts?.some((effect) => effect.inputRole)))
      throw Error("Parameter-only tools require separate typed ports and SOP effects " + def.name);
    row(id2 + "_input_type", "type.spec", { name: inputType, kind: "record", closed: false });
    for (const field4 of parameterOnly ? def.parameters : def.inputFields) row(id2 + "_field_" + safe(field4.name), "type.field", { of: ref4(id2 + "_input_type"), name: field4.name, datatype: field4.datatype, required: field4.required !== false, ...field4.description ? { description: field4.description } : {} });
    row(id2, "tool.spec", { name: def.name, handler: def.name, kind, cost: def.cost ?? 1, retries: 0, idempotent: kind !== "write" || def.idempotent !== false, description: def.description });
    if (!parameterOnly) row(id2 + "_input", "tool.param", { tool: ref4(id2), name: "input", variable: variable("input"), datatype: inputType, required: true });
    const inputParameters = /* @__PURE__ */ new Set(["input", ...parameterOnly ? Object.keys(outputFields) : []]);
    for (const parameter of def.parameters ?? []) {
      if (!/^[A-Za-z][A-Za-z0-9_]*$/u.test(parameter.name) || inputParameters.has(parameter.name)) throw Error("Invalid contract parameter " + def.name);
      inputParameters.add(parameter.name);
      row(id2 + "_parameter_" + parameter.name, "tool.param", {
        tool: ref4(id2),
        name: parameter.name,
        variable: variable(parameter.name),
        datatype: parameter.datatype,
        required: true
      });
    }
    for (const [index, dep] of deps2.entries()) {
      if (!names.has(dep.tool) || typeof dep.as !== "string" || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(dep.as)) throw Error("Undeclared dependency " + def.name + " -> " + dep.tool);
      const port = "evidence_" + dep.as, pattern = id2 + "_need_pattern_" + index;
      row(id2 + "_" + port, "tool.param", { tool: ref4(id2), name: port, variable: variable(port), datatype: "Record", required: true });
      row(pattern, "kb.pattern", { concept: "cognition-result", tool: dep.tool, input: variable("input"), usable: true, ...!dep.allowPartial ? { complete: true, status: "ok" } : {}, value: variable(port) });
      row(id2 + "_need_" + index, "tool.need", { tool: ref4(id2), order: index + 1, pattern: ref4(pattern) });
      manifest.push({ id: ref4("dependency_" + at + "_" + index), type: "default.dependency", tool: def.name, provider: dep.tool, as: dep.as, allowPartial: dep.allowPartial === true });
    }
    const typedNeeds = def.prerequisites ?? [];
    for (const [index, need] of typedNeeds.entries()) {
      const roles = Object.entries(need.parameters ?? {});
      if (!/^[A-Za-z_][A-Za-z0-9_]*$/u.test(need.as) || typeof need.concept !== "string" || typeof need.inputRole !== "string" || typeof need.valueRole !== "string" || need.inputRole === need.valueRole || roles.some(([role, parameter]) => role === need.inputRole || role === need.valueRole || !inputParameters.has(parameter)))
        throw Error("Invalid typed prerequisite " + def.name);
      const port = "evidence_" + need.as, pattern = id2 + "_typed_need_" + index;
      row(id2 + "_" + port, "tool.param", { tool: ref4(id2), name: port, variable: variable(port), datatype: "Record", required: true });
      row(pattern, "kb.pattern", {
        concept: need.concept,
        ...Object.fromEntries(roles.map(([role, name2]) => [role, variable(name2)])),
        [need.inputRole]: variable("input"),
        [need.valueRole]: variable(port)
      });
      row(pattern + "_uses", "tool.need", { tool: ref4(id2), order: deps2.length + index + 1, pattern: ref4(pattern) });
    }
    const parameterNeeds = def.parameterNeeds ?? [];
    if (parameterNeeds.length && !def.nativeParameters) throw Error("Native parameter requirements need typed ports " + def.name);
    for (const [index, need] of parameterNeeds.entries()) {
      const roles = Object.entries(need.parameters ?? {});
      const constants = Object.entries(need.constants ?? {});
      if (typeof need.concept !== "string" || !need.concept || !roles.length || roles.some(([role, name2]) => !inputParameters.has(name2) || role === "concept" || role === "polarity" || Object.hasOwn(need.constants ?? {}, role)) || constants.some(([role, value]) => ["id", "type", "concept", "polarity"].includes(role) || !["string", "number", "boolean"].includes(typeof value)))
        throw Error("Invalid native parameter requirement " + def.name);
      const pattern = id2 + "_parameter_need_" + index;
      row(pattern, "kb.pattern", { concept: need.concept, ...need.constants, ...Object.fromEntries(roles.map(([role, name2]) => [role, variable(name2)])) });
      row(pattern + "_uses", "tool.need", { tool: ref4(id2), order: deps2.length + typedNeeds.length + index + 1, pattern: ref4(pattern) });
    }
    const direct = def.resultMode === "sop";
    const workspaceTool = def.family.startsWith("conversation-");
    if (workspaceTool && kind === "read") {
      row(id2 + "_revision_local", "tool.local", { tool: ref4(id2), variable: variable("workspace_revision"), datatype: "integer" });
      row(id2 + "_revision_need_pattern", "kb.pattern", { concept: "conversation-revision", scope: "main", revision: variable("workspace_revision") });
      row(id2 + "_revision_need", "tool.need", { tool: ref4(id2), order: deps2.length + typedNeeds.length + parameterNeeds.length + 1, pattern: ref4(id2 + "_revision_need_pattern") });
    }
    if (workspaceTool && kind === "write") row(id2 + "_revision_output", "tool.output", { tool: ref4(id2), name: "workspaceRevision", variable: variable("workspace_revision"), datatype: "integer" });
    for (const [field4, datatype] of Object.entries(outputFields)) if (!["status", "complete", "usable"].includes(field4)) row(id2 + "_output_" + field4, "tool.output", { tool: ref4(id2), name: field4, variable: variable(field4), datatype });
    const nativeOutputs = /* @__PURE__ */ new Set();
    for (const output of def.outputs ?? []) {
      if (Object.hasOwn(outputFields, output.name) || !/^[A-Za-z][A-Za-z0-9_]*$/u.test(output.name) || inputParameters.has(output.name) || nativeOutputs.has(output.name))
        throw Error("Invalid native output port " + def.name);
      nativeOutputs.add(output.name);
      row(id2 + "_native_output_" + output.name, "tool.output", {
        tool: ref4(id2),
        name: output.name,
        variable: variable(output.name),
        datatype: output.datatype
      });
    }
    if (parameterOnly) row(id2 + "_output_input", "tool.output", { tool: ref4(id2), name: "input", variable: variable("input"), datatype: inputType });
    const observationBase = { concept: "cognition-result", tool: def.name, input: variable("input"), epistemic: variable("epistemic"), value: variable("value"), evidence: variable("evidence"), summary: variable("summary") };
    for (const status of ["ok", "partial", "invalid", "not-found"]) {
      const tag = safe(status), usable = ["ok", "partial"].includes(status), complete = status === "ok", pattern = id2 + "_result_" + tag, outcome = id2 + "_outcome_" + tag;
      row(pattern, "kb.pattern", { ...observationBase, status, complete, usable });
      if (status === "ok" && !parameterOnly) row(id2 + "_provide", "tool.provide", { tool: ref4(id2), pattern: ref4(pattern) });
      row(outcome, "tool.outcome", { tool: ref4(id2), name: status, action: usable || status === "not-found" && def.continueOnMiss === true && kind === "read" ? "continue" : "stop", applied: kind === "write" && status === "ok" ? "yes" : "none" });
      row(id2 + "_observe_" + tag, "tool.observe", { outcome: ref4(outcome), pattern: ref4(pattern), required: true });
      for (const [index, effect] of (def.observedFacts ?? []).entries()) {
        if (!direct || !(effect.outcomes ?? ["ok"]).includes(status)) continue;
        const observed = id2 + "_effect_" + tag + "_" + index;
        if (parameterOnly && Object.values(effect.parameters ?? {}).some((name2) => !def.parameters.some((port) => port.name === name2)))
          throw Error("An effect refers to an undeclared native input " + def.name);
        if (Object.values(effect.outputs ?? {}).some((name2) => !nativeOutputs.has(name2)))
          throw Error("An effect refers to an undeclared native output " + def.name);
        row(observed, "kb.pattern", {
          concept: effect.concept,
          ...effect.constants,
          ...Object.fromEntries(
            Object.entries({ ...effect.parameters, ...effect.outputs }).map(([role, name2]) => [role, variable(name2)])
          ),
          ...effect.inputRole && { [effect.inputRole]: variable("input") }
        });
        row(observed + "_observe", "tool.observe", { outcome: ref4(outcome), pattern: ref4(observed), required: effect.required === true });
        if (status === "ok" && effect.provide !== false) row(observed + "_provide", "tool.provide", { tool: ref4(id2), pattern: ref4(observed) });
      }
      if (workspaceTool && kind === "write" && status === "ok") {
        row(id2 + "_revision_result", "kb.pattern", { concept: "conversation-revision", scope: "main", revision: variable("workspace_revision") });
        row(id2 + "_observe_revision", "tool.observe", { outcome: ref4(outcome), pattern: ref4(id2 + "_revision_result"), required: true });
        for (const observed of definitions2.filter((d) => (d.kind ?? "pure") === "read" && d.family.startsWith("conversation-"))) {
          const suffix = safe(observed.name);
          row(id2 + "_stale_" + suffix, "kb.pattern", { concept: "cognition-result", tool: observed.name });
          row(id2 + "_invalidate_" + suffix, "tool.invalidate", { outcome: ref4(outcome), pattern: ref4(id2 + "_stale_" + suffix) });
        }
      }
    }
    if (!parameterOnly) {
      row(id2 + "_intent", "goal.intent", { concept: def.name, description: def.description });
      row(id2 + "_wanted", "kb.pattern", { concept: "cognition-result", tool: def.name, input: variable("theme"), status: "ok", complete: true });
      row(id2 + "_want", "goal.want", { intent: ref4(id2 + "_intent"), order: 1, pattern: ref4(id2 + "_wanted") });
    }
    const binding = "binding_" + safe(def.name);
    bind(binding, "binding.spec", { tool: def.name, target: def.name, transport: "function", result: direct ? "sop" : "project", description: "Native input and confirmed prerequisite values are passed to the registered implementation." });
    bind(binding + "_args", "binding.arg", { binding: ref4(binding), order: 1, source: "arguments" });
    bind(binding + "_operation", "binding.arg", { binding: ref4(binding), order: 2, source: "operation" });
    bind(binding + "_signal", "binding.arg", { binding: ref4(binding), order: 3, source: "signal" });
    if (!direct) for (const status of ["ok", "partial", "invalid", "not-found"]) {
      const outcome = binding + "_" + safe(status), fact2 = outcome + "_fact";
      bind(outcome, "binding.outcome", { binding: ref4(binding), name: status, source: "return", path: "/status", equals: status });
      bind(fact2, "binding.fact", { outcome: ref4(outcome), concept: "cognition-result" });
      bind(fact2 + "_tool", "binding.field", { fact: ref4(fact2), role: "tool", source: "literal", value: def.name });
      bind(fact2 + "_input", "binding.field", { fact: ref4(fact2), role: "input", source: "argument", name: "input" });
      for (const field4 of Object.keys(outputFields)) bind(fact2 + "_" + field4, "binding.field", { fact: ref4(fact2), role: field4, source: "result", path: "/" + field4 });
      if (workspaceTool && kind === "write" && status === "ok") {
        bind(fact2 + "_revision", "binding.fact", { outcome: ref4(outcome), concept: "conversation-revision" });
        bind(fact2 + "_revision_scope", "binding.field", { fact: ref4(fact2 + "_revision"), role: "scope", source: "literal", value: "main" });
        bind(fact2 + "_revision_value", "binding.field", { fact: ref4(fact2 + "_revision"), role: "revision", source: "result", path: "/value/revision" });
      }
    }
    if (!parameterOnly) interpretation.push({ id: ref4(id2 + "_cnl"), type: "cnl.intent", concept: def.name, verb: def.cnl ?? def.name.replaceAll(/[.-]/g, " ") }, { id: ref4(id2 + "_cnl_input"), type: "cnl.role", concept: def.name, role: "theme", label: "problem" }, { id: ref4(id2 + "_slot"), type: "interpretation.slot", concept: def.name, role: "theme", datatype: inputType, label: "structured problem data" });
    const fact = { name: def.name, family: def.family, kind, description: def.description, semantics: String(def.semantics ?? def.description), limits: String(def.limits ?? "Finite input; bounded computation."), prerequisites: deps2.length + typedNeeds.length + parameterNeeds.length };
    knowledge.push({ id: ref4("capability_" + at), type: "kb.fact", concept: "cognitive-capability", ...fact });
    for (const [index, premise] of (def.catalogFacts ?? []).entries()) {
      if (typeof premise.concept !== "string" || !def.observedFacts?.some((effect) => effect.concept === premise.concept && effect.outcomes?.length === 0 && effect.provide === false) || Object.entries(premise).some(([role, value]) => ["id", "type"].includes(role) || !["string", "number", "boolean"].includes(typeof value)))
        throw Error("Invalid static tool capability fact " + def.name);
      knowledge.push({ id: ref4(id2 + "_static_fact_" + index), type: "kb.fact", ...premise });
    }
    manifest.push({ id: ref4("definition_" + at), type: "default.capability", ...fact, inputType });
  }
  const catalogText = serializeCircuit(rows), bindingText = serializeCircuit(bindings);
  return { catalogText, bindingText, interpretationText: serializeCircuit(interpretation), knowledgeText: serializeCircuit(knowledge), manifestText: serializeCircuit(manifest), schemaText: schemasText(defaultToolSchemas, "default_schema_") };
}
function registerToolDefinitions(definitions2, { compiled = buildToolCatalog(definitions2), context = {}, onCall } = {}) {
  const catalog = loadCatalog(compiled.catalogText), functions = /* @__PURE__ */ Object.create(null), calls = [];
  const unavailable = new Map(definitions2.filter((def) => typeof def.unavailableReason === "string").map((def) => [def.name, def.unavailableReason]));
  for (const def of definitions2.filter((def2) => !unavailable.has(def2.name))) functions[def.name] = async (params, operationId, signal) => {
    const evidence = Object.fromEntries([...def.dependencies ?? [], ...def.prerequisites ?? []].map((dep) => [dep.as, structuredClone(params["evidence_" + dep.as])]));
    const input = def.parameterOnly === true ? Object.fromEntries(def.parameters.map(({ name: name2 }) => [name2, params[name2]])) : params.input;
    const call = { tool: def.name, input: structuredClone(input), operationId };
    calls.push(call);
    if (onCall) await onCall(structuredClone(call));
    const result2 = await def.run(structuredClone(input), { ...context, evidence, operationId, signal, catalog, toolName: def.name, ...def.nativeParameters === true && { parameters: structuredClone(params) } });
    if (def.resultMode === "sop") {
      if (def.parameterOnly === true) {
        const observation = parseObservation(result2, { tool: def.name, operation: operationId, catalog });
        const receipts = observation.facts.filter((fact) => fact.concept === "cognition-result");
        if (receipts.length !== 1 || receipts[0].tool !== def.name || stableKey(unboxData(receipts[0].input)) !== stableKey(input))
          throw Error("The tool receipt does not match its declared argument values");
      }
      return result2;
    }
    if (!result2 || !["ok", "partial", "invalid", "not-found"].includes(result2.status) || result2.complete !== (result2.status === "ok") || !["entailed", "hypothesis", "candidate", "observed", "summary"].includes(result2.epistemic) || !result2.value || typeof result2.value !== "object" || Array.isArray(result2.value) || !Array.isArray(result2.evidence) || typeof result2.summary !== "string") throw Error("Tool " + def.name + " returned an invalid reasoning envelope");
    return { ...result2, usable: ["ok", "partial"].includes(result2.status) };
  };
  const invoke = createBoundInvoker({ catalog, bindingText: compiled.bindingText, functions, unavailableReasons: unavailable });
  return { catalog, invoke, calls, inspection: inspectToolBindings({ catalog, bindingText: compiled.bindingText, functions }), ...compiled, domainContextText: compiled.knowledgeText + workspaceRevisionText(context.workspace) };
}
function workspaceRevisionText(workspace2) {
  return workspace2 ? serializeCircuit([{ id: ref4("conversation_version"), type: "kb.fact", concept: "conversation-revision", scope: "main", revision: workspace2.revision }]) : "";
}
function cognitiveRequest(tool, input, { preferences = [] } = {}) {
  const writer = createValueWriter("problem"), root = { id: ref4("task"), type: "semantic-goal.task", concept: tool, agent: "assistant", theme: writer.lower("theme", input) }, extra = [];
  for (const [index, p] of preferences.entries()) {
    const id2 = "preference_" + index, wire = { id: ref4(id2), type: "semantic-goal.preference", concept: p.concept, property: p.property, ...typeof p.value === "number" && Number.isSafeInteger(p.value) ? { quantity: p.value } : { theme: writer.lower("theme", p.value) }, ...p.unit ? { unit: p.unit } : {} };
    extra.push(wire);
  }
  if (extra.length) root.given = extra.map((w) => w.id);
  return emitSemantic([root, ...writer.wires, ...extra]);
}
function cognitiveResult(run, tool) {
  const fact = (run.facts ?? []).findLast((f) => f.concept === "cognition-result" && f.tool === tool);
  return fact ? Object.fromEntries(Object.entries(fact).map(([key, value]) => [key, unboxData(value)])) : null;
}

// tools/default/reasoning-common.mjs
var isRecord = (x) => x !== null && typeof x === "object" && !Array.isArray(x) && (Object.getPrototypeOf(x) === Object.prototype || Object.getPrototypeOf(x) === null);
var requireValue = (condition, message) => {
  if (!condition) throw new TypeError(message);
};
function strings2(value, name2, maximum = 2e3) {
  requireValue(Array.isArray(value) && value.length <= maximum && value.every((x) => typeof x === "string" && x.length > 0 && x.length <= 256), name2 + " must be a bounded list of nonempty strings");
  return [...value];
}
function numbers(value, name2, maximum = 2e3) {
  requireValue(Array.isArray(value) && value.length <= maximum && value.every(Number.isFinite), name2 + " must be a bounded list of finite numbers");
  return [...value];
}
var unique = (values) => [...new Set(values)];
var complement = (literal) => literal.startsWith("~") ? literal.slice(1) : "~" + literal;
function atom(value) {
  requireValue(typeof value === "string" && /^~?[A-Za-z_][A-Za-z0-9_.:-]{0,127}$/.test(value), "Use a ground literal such as p or ~p");
  return value;
}
function budget(input, defaultLimit = 1e4) {
  const limit = input.maxWork ?? defaultLimit;
  requireValue(Number.isSafeInteger(limit) && limit >= 1 && limit <= 1e6, "maxWork must be an integer in 1..1000000");
  let work = 0;
  return { take(amount = 1) {
    if (work + amount > limit) return false;
    work += amount;
    return true;
  }, get work() {
    return work;
  }, limit };
}
function result(value, summary, { status = "ok", complete = status === "ok", epistemic: epistemic2 = "entailed", evidence = [], facts, coverage } = {}) {
  return { status, complete, epistemic: epistemic2, value, evidence, summary, ...facts && { facts }, ...coverage && { coverage } };
}
var partial = (value, summary, evidence = [], epistemic2 = "entailed") => result(value, summary, { status: "partial", complete: false, evidence, epistemic: epistemic2 });
var field2 = (name2, datatype, required = true, description = "") => ({ name: name2, datatype, required, ...description ? { description } : {} });
function define2(name2, family, description, fields2, run, sample4, options = {}) {
  return {
    name: name2,
    family,
    description,
    kind: "pure",
    inputFields: [...fields2, field2("maxWork", "integer", false, "A finite algorithmic-work budget; exact counting is documented per algorithm.")],
    dependencies: options.dependencies ?? [],
    sample: { input: sample4, expectedStatus: "ok" },
    semantics: options.semantics ?? "A finite computation over explicitly supplied data. Entailed means relative to that input and this declared fragment.",
    limits: options.limits ?? "Finite data only; maxWork 1..1000000, default 10000. No natural-language interpretation or external world assertion.",
    run(input, context = {}) {
      try {
        requireValue(isRecord(input), "The input must be a plain record");
        finiteTree(input, 40, 1e5);
        budget(input);
        for (const dependency3 of options.dependencies ?? []) requireValue(isRecord(context.evidence?.[dependency3.as]), "Missing confirmed prerequisite " + dependency3.tool + " as " + dependency3.as);
        return run(input, context);
      } catch (error2) {
        if (!(error2 instanceof TypeError || error2 instanceof RangeError)) throw error2;
        return result({ reason: error2.message }, "The input is invalid: " + error2.message + ".", { status: "invalid", complete: false, epistemic: "summary" });
      }
    }
  };
}
function dependency2(context, name2) {
  const value = context.evidence?.[name2];
  requireValue(isRecord(value), "Missing prerequisite " + name2);
  return value;
}
function finiteTree(value, maxDepth = 32, maxNodes = 2e4) {
  const seen = /* @__PURE__ */ new Set();
  let count = 0;
  function visit(x, depth) {
    requireValue(++count <= maxNodes && depth <= maxDepth, "Data exceeds the finite structure budget");
    if (x === null || typeof x === "string" || typeof x === "boolean") return;
    if (typeof x === "number") {
      requireValue(Number.isFinite(x), "Numbers must be finite");
      return;
    }
    requireValue((Array.isArray(x) || isRecord(x)) && !seen.has(x), "Data must be an acyclic tree of plain values");
    seen.add(x);
    for (const child of Object.values(x)) visit(child, depth + 1);
    seen.delete(x);
  }
  visit(value, 0);
  return value;
}

// tools/default/reasoning-logic.mjs
function normalizeHorn(input) {
  const facts = unique(strings2(input.facts ?? [], "facts").map(atom));
  requireValue(Array.isArray(input.rules) && input.rules.length <= 2e3, "rules must contain at most 2000 ground Horn rules");
  const ids = /* @__PURE__ */ new Set(), rules = input.rules.map((r, index) => {
    requireValue(isRecord(r), "Each rule must be a record");
    const id2 = r.id ?? "r" + index;
    requireValue(typeof id2 === "string" && id2.length > 0 && !ids.has(id2), "Rule IDs must be unique nonempty strings");
    ids.add(id2);
    return { id: id2, when: unique(strings2(r.when, "rule.when", 128).map(atom)), then: atom(r.then) };
  });
  return { facts: facts.sort(), rules, query: input.query === void 0 ? "" : atom(input.query) };
}
function hornClosure(data2, limit = 1e4) {
  const known = new Set(data2.facts), proof = data2.facts.map((literal) => ({ literal, source: "fact", rule: "", parents: [] }));
  const work = budget({ maxWork: limit });
  let changed = true;
  while (changed) {
    changed = false;
    for (const rule of data2.rules) {
      if (!work.take(1 + rule.when.length)) return { closure: [...known].sort(), proof, work: work.work, exhausted: true };
      if (!known.has(rule.then) && rule.when.every((x) => known.has(x))) {
        known.add(rule.then);
        proof.push({ literal: rule.then, source: "rule", rule: rule.id, parents: [...rule.when] });
        changed = true;
      }
    }
  }
  return { closure: [...known].sort(), proof, work: work.work, exhausted: false };
}
var hornInput = { facts: ["sensor"], rules: [{ id: "r1", when: ["sensor"], then: "warm" }, { id: "r2", when: ["warm"], then: "alert" }], query: "alert" };
var hornFields = [field2("facts", "Strings", false), field2("rules", "Records"), field2("query", "string", false)];
var normalized = [{ tool: "logic.horn.normalize", as: "normalized" }];
var forwarded = [{ tool: "logic.horn.forward", as: "deduction" }];
function validateFormula(formula) {
  finiteTree(formula, 32, 4096);
  const names = /* @__PURE__ */ new Set();
  function visit(f) {
    requireValue(isRecord(f) && typeof f.op === "string", "A formula must be a record with op");
    if (f.op === "atom") {
      atom(f.name);
      requireValue(!f.name.startsWith("~"), "Negation uses op=not");
      names.add(f.name);
      return;
    }
    if (f.op === "true" || f.op === "false") return;
    requireValue(["not", "and", "or", "implies", "iff", "xor"].includes(f.op), "Unknown propositional operator");
    requireValue(Array.isArray(f.args), "Operator arguments must be a list");
    if (f.op === "not") requireValue(f.args.length === 1, "not requires one argument");
    else if (["implies", "iff", "xor"].includes(f.op)) requireValue(f.args.length === 2, f.op + " requires two arguments");
    else requireValue(f.args.length <= 128, "An n-ary formula has too many arguments");
    f.args.forEach(visit);
  }
  visit(formula);
  return names;
}
function evaluateFormula(f, assignment) {
  switch (f.op) {
    case "atom":
      requireValue(Object.hasOwn(assignment, f.name) && typeof assignment[f.name] === "boolean", "An assignment must give every atom a Boolean value");
      return assignment[f.name];
    case "true":
      return true;
    case "false":
      return false;
    case "not":
      return !evaluateFormula(f.args[0], assignment);
    case "and":
      return f.args.every((x) => evaluateFormula(x, assignment));
    case "or":
      return f.args.some((x) => evaluateFormula(x, assignment));
    case "implies":
      return !evaluateFormula(f.args[0], assignment) || evaluateFormula(f.args[1], assignment);
    case "iff":
      return evaluateFormula(f.args[0], assignment) === evaluateFormula(f.args[1], assignment);
    case "xor":
      return evaluateFormula(f.args[0], assignment) !== evaluateFormula(f.args[1], assignment);
    default:
      throw new TypeError("Unknown formula operator");
  }
}
function truthSearch(formulas, input, predicate) {
  const names = unique(formulas.flatMap((f) => [...validateFormula(f)])).sort();
  requireValue(names.length <= 20, "Truth-table tools allow at most 20 atoms");
  const work = budget(input), total = 2 ** names.length;
  for (let mask = 0; mask < total; mask++) {
    if (!work.take(formulas.length || 1)) return { complete: false, assignment: null, examined: mask, total };
    const assignment = Object.fromEntries(names.map((name2, i) => [name2, Boolean(Math.floor(mask / 2 ** i) % 2)]));
    if (predicate(formulas.map((f) => evaluateFormula(f, assignment)))) return { complete: true, assignment, examined: mask + 1, total };
  }
  return { complete: true, assignment: null, examined: total, total };
}
var A = { op: "atom", name: "a" };
var B = { op: "atom", name: "b" };
function modelResult(found, property, successMessage, falseMessage) {
  const value = { [property]: found.assignment !== null, witness: found.assignment ?? {}, examined: found.examined, totalAssignments: found.total };
  if (!found.complete) {
    value[property] = "unknown";
    return partial(value, "The truth-table budget was exhausted; the answer is unknown.");
  }
  return result(value, found.assignment ? successMessage : falseMessage);
}
function abductionInput(input) {
  const normalized2 = normalizeHorn(input), observations = unique(strings2(input.observations, "observations", 32).map(atom)), candidates = unique(strings2(input.candidates, "candidates", 18).map(atom));
  requireValue(candidates.length <= 18, "At most 18 abducible literals are permitted");
  return { ...normalized2, observations, candidates };
}
function conflictPairs(closure) {
  const set = new Set(closure);
  return closure.filter((x) => !x.startsWith("~") && set.has(complement(x))).map((literal) => ({ positive: literal, negative: complement(literal) }));
}
var abductiveInput = { facts: [], rules: [{ id: "rain-wet", when: ["rain"], then: "wet" }, { id: "sprinkler-wet", when: ["sprinkler"], then: "wet" }], observations: ["wet"], candidates: ["rain", "sprinkler"], costs: { rain: 2, sprinkler: 1 } };
var abductionFields = [...hornFields.filter((f) => f.name !== "query"), field2("observations", "Strings"), field2("candidates", "Strings"), field2("maxExplanations", "integer", false)];
var abductionEnums = [{ tool: "logic.abduction.enumerate", as: "explanations" }];
var minimalDep = [{ tool: "logic.abduction.minimal", as: "minimal" }];
var logicTools = [
  define2("logic.horn.normalize", "deduction", "Normalize finite ground Horn facts and rules, retaining explicit negative literals.", hornFields, (input) => {
    const data2 = normalizeHorn(input);
    return result(data2, "The ground Horn problem contains " + data2.facts.length + " facts and " + data2.rules.length + " rules.");
  }, hornInput),
  define2("logic.horn.forward", "deduction", "Compute the least Horn closure with explicit derivation support.", hornFields, (input, context) => {
    const data2 = dependency2(context, "normalized"), closure = hornClosure(data2, budget(input).limit), value = { ...closure, query: data2.query, entailed: data2.query ? closure.closure.includes(data2.query) ? true : closure.exhausted ? "unknown" : false : false };
    return closure.exhausted ? partial(value, "The Horn closure is partial; " + closure.closure.length + " literals are already supported.", closure.proof) : result(value, data2.query ? value.entailed ? "The query follows from the supplied facts and rules." : "The query is not derivable in this complete ground Horn closure." : "The finite Horn closure is complete.", { evidence: closure.proof });
  }, hornInput, { dependencies: normalized, limits: "Ground finite Horn rules; explicit ~p is separate from p. maxWork counts rule scans and premise inspections. No negation as failure." }),
  define2("logic.horn.explain", "deduction", "Extract only the derivation ancestors supporting the requested Horn conclusion.", hornFields, (_input, context) => {
    const data2 = dependency2(context, "deduction");
    requireValue(typeof data2.query === "string" && data2.query.length, "An explanation needs query");
    if (!data2.closure.includes(data2.query)) return result({ query: data2.query, supported: false, proof: [] }, "The query has no derivation in the supplied closure.", { status: "not-found" });
    const byLiteral = new Map(data2.proof.map((p) => [p.literal, p])), used = /* @__PURE__ */ new Set(), proof = [];
    function visit(literal) {
      if (used.has(literal)) return;
      used.add(literal);
      const row = byLiteral.get(literal);
      requireValue(row, "A supported literal lacks its proof");
      row.parents.forEach(visit);
      proof.push(row);
    }
    visit(data2.query);
    return result({ query: data2.query, supported: true, proof }, "The query " + data2.query + " is supported by " + proof.length + " proof steps.", { evidence: proof });
  }, hornInput, { dependencies: forwarded }),
  define2("logic.horn.consistency", "deduction", "Find explicit positive/negative contradictions in a completed Horn closure.", hornFields, (_input, context) => {
    const data2 = dependency2(context, "deduction"), conflicts = conflictPairs(data2.closure);
    return result({ consistent: conflicts.length === 0, conflicts }, conflicts.length ? "The closure contains " + conflicts.length + " explicit contradictions." : "No literal and its explicit negation coexist in this closure.", { evidence: conflicts });
  }, hornInput, { dependencies: forwarded }),
  define2("logic.horn.backchain", "deduction", "Regress a query through ground Horn rules and report a proof or missing leaves.", hornFields, (input, context) => {
    const data2 = dependency2(context, "normalized");
    requireValue(data2.query, "Backchaining needs query");
    const facts = new Set(data2.facts), work = budget(input), missing = /* @__PURE__ */ new Set();
    let cut = false;
    function visit(goal, active) {
      if (!work.take()) {
        cut = true;
        return null;
      }
      if (facts.has(goal)) return [{ literal: goal, rule: "", parents: [] }];
      if (active.has(goal)) return null;
      const next = new Set(active).add(goal), providers = data2.rules.filter((r) => r.then === goal);
      if (!providers.length) missing.add(goal);
      for (const rule of providers) {
        const children = [];
        let success = true;
        for (const premise of rule.when) {
          const proof2 = visit(premise, next);
          if (!proof2) {
            success = false;
            break;
          }
          children.push(...proof2);
        }
        if (success) return [...children, { literal: goal, rule: rule.id, parents: rule.when }];
      }
      return null;
    }
    const proof = visit(data2.query, /* @__PURE__ */ new Set()), value = { supported: proof ? true : cut ? "unknown" : false, query: data2.query, proof: proof ?? [], missing: [...missing], work: work.work };
    return cut && !proof ? partial(value, "Backward proof search reached its work budget.") : result(value, proof ? "A backward proof supports the query." : "No proof was found in this finite ground rule system.", { evidence: proof ?? [] });
  }, hornInput, { dependencies: normalized }),
  define2("logic.horn.verify-proof", "verification", "Verify an ordered proof against exact input facts and rule IDs.", [...hornFields, field2("proof", "Records")], (input) => {
    const data2 = normalizeHorn(input), known = new Set(data2.facts), rules = new Map(data2.rules.map((r) => [r.id, r])), work = budget(input);
    requireValue(Array.isArray(input.proof) && input.proof.length <= 1e4, "proof must be a bounded list");
    for (let index = 0; index < input.proof.length; index++) {
      if (!work.take()) return partial({ verified: false, checked: index }, "The proof check is incomplete.");
      const step = input.proof[index];
      requireValue(isRecord(step), "Each proof step must be a record");
      atom(step.literal);
      if (!step.rule) {
        if (!data2.facts.includes(step.literal)) return result({ verified: false, failedStep: index, reason: "not-an-input-fact" }, "The proof cites a literal that is not an input fact.");
      } else {
        const rule = rules.get(step.rule);
        if (!rule || rule.then !== step.literal || !rule.when.every((x) => known.has(x)) || !Array.isArray(step.parents) || [...step.parents].sort().join("\0") !== [...rule.when].sort().join("\0")) return result({ verified: false, failedStep: index, reason: "invalid-rule-application" }, "A proof step does not match an applicable input rule.");
      }
      known.add(step.literal);
    }
    const verified = !data2.query || known.has(data2.query);
    return result({ verified, checked: input.proof.length, query: data2.query }, verified ? "Every proof step is valid and the query is established." : "The steps are valid but do not establish the query.");
  }, { ...hornInput, proof: [{ literal: "warm", rule: "r1", parents: ["sensor"] }, { literal: "alert", rule: "r2", parents: ["warm"] }] }),
  define2("logic.proposition.evaluate", "propositional", "Evaluate a finite Boolean formula under a total assignment.", [field2("formula", "Record"), field2("assignment", "Record")], (input) => {
    const names = validateFormula(input.formula);
    requireValue(isRecord(input.assignment), "assignment must be a record");
    for (const name2 of names) requireValue(typeof input.assignment[name2] === "boolean", "Every atom needs a Boolean assignment");
    return result({ truth: evaluateFormula(input.formula, input.assignment), atoms: [...names].sort() }, "The formula has been evaluated under the supplied assignment.");
  }, { formula: { op: "implies", args: [A, B] }, assignment: { a: true, b: false } }),
  define2("logic.proposition.satisfy", "propositional", "Find a model of a finite Boolean formula or exhaust its assignments.", [field2("formula", "Record")], (input) => modelResult(truthSearch([input.formula], input, ([truth]) => truth), "satisfiable", "A satisfying assignment was found.", "No satisfying assignment exists for the enumerated finite formula."), { formula: { op: "and", args: [A, { op: "not", args: [B] }] } }),
  define2("logic.proposition.entails", "propositional", "Test finite propositional entailment by searching for a countermodel.", [field2("premises", "Records"), field2("conclusion", "Record")], (input) => {
    requireValue(Array.isArray(input.premises) && input.premises.length <= 64, "At most 64 premises are allowed");
    const found = truthSearch([...input.premises, input.conclusion], input, (values) => values.slice(0, -1).every(Boolean) && !values.at(-1));
    const value = { entailed: found.complete ? !found.assignment : "unknown", countermodel: found.assignment ?? {}, examined: found.examined };
    return found.complete ? result(value, found.assignment ? "The premises do not entail the conclusion; a countermodel is supplied." : "Every model of the premises satisfies the conclusion.") : partial(value, "Entailment is unresolved because the assignment budget was reached.");
  }, { premises: [A, { op: "implies", args: [A, B] }], conclusion: B }),
  define2("logic.proposition.equivalent", "propositional", "Compare two formulas over all their shared finite assignments.", [field2("left", "Record"), field2("right", "Record")], (input) => {
    const found = truthSearch([input.left, input.right], input, ([a, b]) => a !== b), value = { equivalent: found.complete ? !found.assignment : "unknown", countermodel: found.assignment ?? {}, examined: found.examined };
    return found.complete ? result(value, found.assignment ? "The formulas differ on the supplied countermodel." : "The formulas are propositionally equivalent.") : partial(value, "Equivalence is unresolved within the work budget.");
  }, { left: { op: "implies", args: [A, B] }, right: { op: "or", args: [{ op: "not", args: [A] }, B] } }),
  define2("logic.proposition.counterexample", "propositional", "Find an assignment falsifying a proposed universal Boolean claim.", [field2("formula", "Record")], (input) => modelResult(truthSearch([input.formula], input, ([truth]) => !truth), "hasCounterexample", "A counterexample falsifies the proposed claim.", "The finite formula is true under every assignment."), { formula: { op: "implies", args: [A, B] } }),
  define2("logic.cnf.unit-propagate", "propositional", "Propagate unit clauses and detect conflicts without claiming general SAT completeness.", [field2("cnf", "Record")], (input) => {
    requireValue(isRecord(input.cnf) && Array.isArray(input.cnf.clauses) && input.cnf.clauses.length <= 2e3, "cnf.clauses must be a bounded list");
    let clauses = input.cnf.clauses.map((c) => unique(strings2(c, "clause", 128).map(atom))).filter((c) => !c.some((l) => c.includes(complement(l))));
    const assigned = /* @__PURE__ */ new Set(), proof = [], work = budget(input);
    while (true) {
      if (clauses.some((c) => !c.length)) return result({ consistent: false, assigned: [...assigned], residual: clauses, proof }, "Unit propagation derived the empty clause.", { evidence: proof });
      const unit = clauses.find((c) => c.length === 1);
      if (!unit) break;
      if (!work.take(1 + clauses.length)) return partial({ consistent: "unknown", assigned: [...assigned], residual: clauses, proof }, "Unit propagation stopped at its work budget.", proof);
      const literal = unit[0];
      assigned.add(literal);
      proof.push({ literal, justification: "unit-clause" });
      clauses = clauses.filter((c) => !c.includes(literal)).map((c) => c.filter((l) => l !== complement(literal)));
    }
    return result({ consistent: true, satisfied: !clauses.length, assigned: [...assigned], residual: clauses, proof }, clauses.length ? "No unit clause remains; general satisfiability is still undecided." : "The propagated assignment satisfies every clause.", { evidence: proof });
  }, { cnf: { clauses: [["a"], ["~a", "b"], ["~b", "c"]] } }),
  define2("logic.abduction.enumerate", "abduction", "Enumerate consistent abducible subsets whose Horn closure explains all observations.", abductionFields, (input) => {
    const data2 = abductionInput(input), work = budget(input), explanations = [], total = 2 ** data2.candidates.length, maxExplanations = input.maxExplanations ?? 256;
    requireValue(Number.isSafeInteger(maxExplanations) && maxExplanations >= 1 && maxExplanations <= 4096, "maxExplanations must lie in1..4096");
    for (let mask = 0; mask < total; mask++) {
      if (!work.take()) return partial({ explanations, examined: mask, total, candidates: data2.candidates, observations: data2.observations }, "The explanation enumeration is incomplete; returned explanations are candidates.", [], "hypothesis");
      const assumptions = data2.candidates.filter((_, i) => Math.floor(mask / 2 ** i) % 2), closure = hornClosure({ facts: [...data2.facts, ...assumptions], rules: data2.rules }, Math.max(1, work.limit - work.work));
      if (!work.take(closure.work) || closure.exhausted) return partial({ explanations, examined: mask, total, candidates: data2.candidates, observations: data2.observations }, "The abductive proof budget was exhausted.", [], "hypothesis");
      if (!conflictPairs(closure.closure).length && data2.observations.every((x) => closure.closure.includes(x))) {
        if (explanations.length === maxExplanations) return partial({ explanations, examined: mask, total, candidates: data2.candidates, observations: data2.observations }, "The explanation-output budget was reached.", [], "hypothesis");
        explanations.push({ assumptions, consequences: closure.closure, proof: closure.proof });
      }
    }
    return result({ explanations, examined: total, total, candidates: data2.candidates, observations: data2.observations }, "Found " + explanations.length + " consistent explanations in the declared hypothesis universe.", { epistemic: "hypothesis" });
  }, abductiveInput, { semantics: "An explanation is a consistent set of assumed ground literals sufficient under the rules. Sufficiency does not establish the truth or probability of assumptions." }),
  define2("logic.abduction.minimal", "abduction", "Keep subset-minimal explanations after complete finite enumeration.", abductionFields, (input, context) => {
    const data2 = dependency2(context, "explanations"), minimal = [], work = budget(input);
    for (const a of data2.explanations) {
      let dominated = false;
      for (const b of data2.explanations) {
        if (!work.take(1 + b.assumptions.length)) return partial({ verifiedMinimal: minimal, observations: data2.observations }, "Subset-minimality checking is incomplete.", [], "hypothesis");
        if (b.assumptions.length < a.assumptions.length && b.assumptions.every((x) => a.assumptions.includes(x))) {
          dominated = true;
          break;
        }
      }
      if (!dominated) minimal.push(a);
    }
    return result({ explanations: minimal, observations: data2.observations, minimality: "subset-minimal-within-declared-universe" }, "There are " + minimal.length + " subset-minimal candidate explanations.", { epistemic: "hypothesis" });
  }, abductiveInput, { dependencies: abductionEnums }),
  define2("logic.abduction.discriminate", "abduction", "Find unobserved consequences that distinguish minimal hypotheses.", abductionFields, (_input, context) => {
    const data2 = dependency2(context, "minimal"), values = unique(data2.explanations.flatMap((e) => e.consequences)).filter((x) => !data2.observations.includes(x)), n = data2.explanations.length;
    const questions = values.map((literal) => {
      const yes = data2.explanations.map((e, i) => e.consequences.includes(literal) ? i : -1).filter((i) => i >= 0);
      return { literal, supports: yes, partitionBalance: Math.min(yes.length, n - yes.length) };
    }).filter((q) => q.supports.length > 0 && q.supports.length < n).sort((a, b) => b.partitionBalance - a.partitionBalance || a.literal.localeCompare(b.literal));
    return result({ questions, hypothesisCount: n }, questions.length ? "Testing " + questions[0].literal + " would distinguish candidate explanations." : "No represented consequence distinguishes these hypotheses.", { epistemic: "candidate" });
  }, abductiveInput, { dependencies: minimalDep, semantics: "Balanced logical discrimination; no empirical probabilities, observation costs, or diagnostic accuracy are inferred." }),
  define2("logic.abduction.check", "abduction", "Verify one proposed explanation for consistency and sufficiency.", [...abductionFields, field2("assumptions", "Strings")], (input) => {
    const data2 = abductionInput(input), assumptions = unique(strings2(input.assumptions, "assumptions", 18).map(atom));
    requireValue(assumptions.every((x) => data2.candidates.includes(x)), "Every assumption must be an allowed abducible");
    const closure = hornClosure({ facts: [...data2.facts, ...assumptions], rules: data2.rules }, budget(input).limit), conflicts = conflictPairs(closure.closure), explained = data2.observations.filter((x) => closure.closure.includes(x));
    const value = { assumptions, consistent: conflicts.length ? false : closure.exhausted ? "unknown" : true, sufficient: conflicts.length ? false : closure.exhausted ? "unknown" : explained.length === data2.observations.length, explained, conflicts, proof: closure.proof };
    return closure.exhausted ? partial(value, "Explanation verification is incomplete.", closure.proof, "hypothesis") : result(value, value.sufficient ? "The proposed assumptions consistently explain every observation." : "The proposed explanation is inconsistent or insufficient.", { epistemic: "hypothesis", evidence: closure.proof });
  }, { ...abductiveInput, assumptions: ["rain"] }),
  define2("logic.abduction.rank", "abduction", "Rank minimal hypotheses by explicitly supplied additive assumption costs.", [...abductionFields, field2("costs", "Record")], (input, context) => {
    requireValue(isRecord(input.costs), "costs must be a record");
    const data2 = dependency2(context, "minimal"), ranked = data2.explanations.map((e) => {
      let cost = 0;
      for (const x of e.assumptions) {
        requireValue(Object.hasOwn(input.costs, x) && Number.isFinite(input.costs[x]) && input.costs[x] >= 0, "Every used assumption needs a finite nonnegative cost");
        cost += input.costs[x];
      }
      requireValue(Number.isFinite(cost), "Cost overflow");
      return { assumptions: e.assumptions, cost };
    }).sort((a, b) => a.cost - b.cost || a.assumptions.join().localeCompare(b.assumptions.join()));
    return result({ ranked }, "Candidate explanations are ordered by the declared costs, not by a learned probability.", { epistemic: "hypothesis" });
  }, abductiveInput, { dependencies: minimalDep })
];

// tools/default/reasoning-induction.mjs
function examples(input) {
  requireValue(Array.isArray(input.examples) && input.examples.length > 0 && input.examples.length <= 2e3, "examples must contain 1..2000 labeled records");
  return input.examples.map((row, index) => {
    requireValue(isRecord(row) && isRecord(row.features) && typeof row.label === "boolean", "An example needs features and Boolean label");
    requireValue(Object.keys(row.features).length <= 64 && Object.values(row.features).every((v) => typeof v === "string" || typeof v === "boolean" || Number.isFinite(v)), "Features must be finite scalar values");
    return { id: row.id ?? "e" + index, features: row.features, label: row.label };
  });
}
function matches(features, constraints) {
  return Object.entries(constraints).every(([key, value]) => Object.hasOwn(features, key) && features[key] === value);
}
var sample = { examples: [{ id: "e1", features: { color: "red", shape: "round" }, label: true }, { id: "e2", features: { color: "red", shape: "square" }, label: true }, { id: "e3", features: { color: "blue", shape: "round" }, label: false }], features: { color: "red", shape: "triangle" } };
var inductionTools = [
  define2("induction.conjunction.learn", "induction", "Learn the most specific equality conjunction shared by all positive examples.", [field2("examples", "Records")], (input) => {
    const rows = examples(input), positives = rows.filter((e) => e.label), work = budget(input);
    requireValue(positives.length, "At least one positive example is required");
    let entries = Object.entries(positives[0].features);
    for (const row of positives.slice(1)) {
      if (!work.take(entries.length + 1)) return partial({ constraints: Object.fromEntries(entries), processedPositives: positives.indexOf(row), hypothesisOnly: true }, "The inductive fit is incomplete.", [], "hypothesis");
      entries = entries.filter(([key, value]) => Object.hasOwn(row.features, key) && row.features[key] === value);
    }
    const constraints = Object.fromEntries(entries), counterexamples = rows.filter((e) => matches(e.features, constraints) !== e.label).map((e) => e.id);
    return result({ constraints, consistent: !counterexamples.length, counterexamples, positives: positives.length, examples: rows.length, hypothesisOnly: true }, counterexamples.length ? "No equality conjunction in this fragment can accept all positives while rejecting these negatives." : "The learned conjunction fits the supplied examples; unseen predictions remain hypotheses.", { epistemic: "hypothesis", evidence: rows.map((e) => ({ example: e.id, label: e.label })) });
  }, sample, { semantics: "Find-S over finite scalar equality features. No probabilistic calibration or claim of universal generalization. Missing positive fields remove that constraint." }),
  define2("induction.conjunction.predict", "induction", "Apply a verified training-fit conjunction to a new feature record.", [field2("examples", "Records"), field2("features", "Record")], (input, context) => {
    const learned = context.evidence.learned;
    requireValue(isRecord(input.features), "features must be a record");
    const missing = Object.keys(learned.constraints).filter((k) => !Object.hasOwn(input.features, k));
    const prediction = !learned.consistent || missing.length ? "unknown" : matches(input.features, learned.constraints);
    return result({ prediction, missing, constraints: learned.constraints, hypothesisOnly: true }, prediction === "unknown" ? "The available training fit or features do not justify a prediction." : "The learned conjunction predicts " + prediction + "; this is an inductive hypothesis.", { epistemic: "hypothesis" });
  }, sample, { dependencies: [{ tool: "induction.conjunction.learn", as: "learned" }] }),
  define2("induction.sequence.fit", "induction", "Fit bounded arithmetic, geometric and quadratic sequence hypotheses.", [field2("values", "Numbers"), field2("tolerance", "number", false)], (input) => {
    const values = numbers(input.values, "values", 1e3);
    requireValue(values.length >= 4, "At least four sequence values are required");
    const tolerance = input.tolerance ?? 1e-10;
    requireValue(Number.isFinite(tolerance) && tolerance >= 0 && tolerance <= 0.01, "tolerance must be in 0..0.01");
    const near = (x, y) => Math.abs(x - y) <= tolerance * Math.max(1, Math.abs(x), Math.abs(y)), candidates = [], differences = values.slice(1).map((v, i) => v - values[i]), work = budget(input);
    if (!work.take(values.length)) return partial({ candidates: [] }, "The sequence-fit budget was exhausted.", [], "hypothesis");
    if (differences.every((x) => near(x, differences[0]))) candidates.push({ family: "arithmetic", first: values[0], difference: differences[0], next: values.at(-1) + differences[0] });
    if (values.slice(0, -1).every((v) => v !== 0)) {
      const ratios = values.slice(1).map((v, i) => v / values[i]);
      if (ratios.every((x) => near(x, ratios[0]))) candidates.push({ family: "geometric", first: values[0], ratio: ratios[0], next: values.at(-1) * ratios[0] });
    }
    const second = differences.slice(1).map((v, i) => v - differences[i]);
    if (!near(second[0], 0) && second.every((x) => near(x, second[0]))) candidates.push({ family: "quadratic-finite-difference", first: values[0], firstDifference: differences[0], secondDifference: second[0], next: values.at(-1) + differences.at(-1) + second[0] });
    requireValue(candidates.every((c) => Number.isFinite(c.next)), "Predicted sequence value overflow");
    return result({ candidates, tolerance, observations: values.length }, candidates.length ? "These finite sequence hypotheses fit the observations; the next value is not logically determined." : "No supported family fits the observations within the declared tolerance.", { epistemic: "hypothesis" });
  }, { values: [1, 4, 9, 16, 25] }),
  define2("induction.table.counterexamples", "induction", "Find labeled examples that contradict an explicit equality-conjunction hypothesis.", [field2("examples", "Records"), field2("constraints", "Record")], (input) => {
    const rows = examples(input);
    requireValue(isRecord(input.constraints), "constraints must be a record");
    const work = budget(input), counterexamples = [];
    for (const row of rows) {
      if (!work.take()) return partial({ counterexamples, examined: work.work }, "Counterexample scanning is incomplete.");
      const predicted = matches(row.features, input.constraints);
      if (predicted !== row.label) counterexamples.push({ id: row.id, predicted, actual: row.label, features: row.features });
    }
    return result({ counterexamples, examined: rows.length, fits: !counterexamples.length }, counterexamples.length ? "Found " + counterexamples.length + " observed counterexamples." : "The hypothesis matches every supplied example.", { evidence: counterexamples });
  }, { ...sample, constraints: { color: "red", shape: "round" } }),
  define2("induction.rule.score", "induction", "Measure precision, recall and confusion counts for an explicit learned conjunction.", [field2("examples", "Records"), field2("constraints", "Record")], (input) => {
    const rows = examples(input);
    requireValue(isRecord(input.constraints), "constraints must be a record");
    const work = budget(input), counts = { truePositive: 0, falsePositive: 0, trueNegative: 0, falseNegative: 0 };
    for (const row of rows) {
      if (!work.take()) return partial({ counts, examined: work.work }, "Rule scoring is incomplete.", [], "summary");
      const prediction = matches(row.features, input.constraints);
      counts[prediction ? row.label ? "truePositive" : "falsePositive" : row.label ? "falseNegative" : "trueNegative"]++;
    }
    const precisionDen = counts.truePositive + counts.falsePositive, recallDen = counts.truePositive + counts.falseNegative;
    return result({ counts, precision: precisionDen ? counts.truePositive / precisionDen : null, recall: recallDen ? counts.truePositive / recallDen : null, accuracy: (counts.truePositive + counts.trueNegative) / rows.length, examples: rows.length }, "The score describes only the supplied labeled examples.", { epistemic: "summary" });
  }, { ...sample, constraints: { color: "red" } })
];

// tools/default/reasoning-graph.mjs
function normalizeGraph(graph) {
  requireValue(isRecord(graph), "graph must be a record");
  const nodes = strings2(graph.nodes, "graph.nodes", 512);
  requireValue(unique(nodes).length === nodes.length, "Graph nodes must have unique identities");
  requireValue(Array.isArray(graph.edges) && graph.edges.length <= 1e4, "graph.edges must contain at most 10000 edges");
  const set = new Set(nodes), directed = graph.directed ?? true;
  requireValue(typeof directed === "boolean", "graph.directed must be Boolean");
  const edges = graph.edges.map((edge, index) => {
    requireValue(isRecord(edge) && set.has(edge.from) && set.has(edge.to), "Every edge endpoint must name a declared node");
    const weight = edge.weight ?? 1;
    requireValue(Number.isFinite(weight), "Edge weights must be finite");
    return { id: edge.id ?? "e" + index, from: edge.from, to: edge.to, weight };
  });
  return { nodes, edges, directed };
}
function adjacency(graph, reversed = false) {
  const map = new Map(graph.nodes.map((node) => [node, []]));
  for (const edge of graph.edges) {
    const from = reversed ? edge.to : edge.from, to = reversed ? edge.from : edge.to;
    map.get(from).push({ node: to, weight: edge.weight, id: edge.id });
    if (!graph.directed) map.get(to).push({ node: from, weight: edge.weight, id: edge.id });
  }
  return map;
}
function graphOf(context) {
  return context.evidence.graph;
}
function start(graph, input) {
  requireValue(graph.nodes.includes(input.source), "source must name a graph node");
  return input.source;
}
function topo(graph, work) {
  requireValue(graph.directed, "Topological ordering requires a directed graph");
  const degree = new Map(graph.nodes.map((x) => [x, 0])), adj = adjacency(graph);
  for (const edge of graph.edges) degree.set(edge.to, degree.get(edge.to) + 1);
  const queue = graph.nodes.filter((x) => degree.get(x) === 0), order = [];
  for (let at = 0; at < queue.length; at++) {
    if (!work.take(1 + adj.get(queue[at]).length)) return { order, residual: graph.nodes.filter((x) => !order.includes(x)), exhausted: true };
    const node = queue[at];
    order.push(node);
    for (const edge of adj.get(node)) {
      degree.set(edge.node, degree.get(edge.node) - 1);
      if (!degree.get(edge.node)) queue.push(edge.node);
    }
  }
  return { order, residual: graph.nodes.filter((x) => !order.includes(x)), exhausted: false };
}
var deps = [{ tool: "graph.normalize", as: "graph" }];
var graphFields = [field2("graph", "Record")];
var sample2 = { graph: { nodes: ["a", "b", "c", "d"], edges: [{ from: "a", to: "b", weight: 2 }, { from: "b", to: "c", weight: 1 }, { from: "a", to: "c", weight: 5 }, { from: "c", to: "d", weight: 2 }], directed: true }, source: "a", target: "d", path: ["a", "b", "c", "d"], durations: { a: 2, b: 3, c: 1, d: 4 } };
var undirected = { ...sample2, graph: { ...sample2.graph, directed: false } };
var graphTools = [
  define2("graph.normalize", "graph", "Validate explicit graph identities, endpoints, direction and finite edge weights.", graphFields, (input) => {
    const graph = normalizeGraph(input.graph);
    return result(graph, "The graph contains " + graph.nodes.length + " nodes and " + graph.edges.length + " edges.");
  }, sample2, { limits: "At most 512 vertices and 10000 edges; parallel edges are retained; explicit graph data only." }),
  define2("graph.reachable", "graph", "Compute reachable vertices with bounded breadth-first exploration.", [...graphFields, field2("source", "string")], (input, context) => {
    const graph = graphOf(context), source = start(graph, input), adj = adjacency(graph), seen = /* @__PURE__ */ new Set([source]), queue = [source], tree = [], work = budget(input);
    for (let at = 0; at < queue.length; at++) {
      const node = queue[at];
      if (!work.take(1 + adj.get(node).length)) return partial({ source, reachable: [...seen], frontier: queue.slice(at), tree }, "Reachability is partial; the frontier remains available.", tree);
      for (const edge of adj.get(node)) if (!seen.has(edge.node)) {
        seen.add(edge.node);
        queue.push(edge.node);
        tree.push({ from: node, to: edge.node, edge: edge.id });
      }
    }
    return result({ source, reachable: [...seen], tree }, "Exactly " + seen.size + " vertices are reachable in the supplied graph.", { evidence: tree });
  }, sample2, { dependencies: deps }),
  define2("graph.shortest-path", "graph", "Find a minimum-weight path using bounded Dijkstra exploration.", [...graphFields, field2("source", "string"), field2("target", "string")], (input, context) => {
    const graph = graphOf(context), source = start(graph, input);
    requireValue(graph.nodes.includes(input.target), "target must name a graph node");
    requireValue(graph.edges.every((e) => e.weight >= 0), "Dijkstra requires nonnegative weights");
    const adj = adjacency(graph), distance = /* @__PURE__ */ new Map([[source, 0]]), previous = /* @__PURE__ */ new Map(), closed = /* @__PURE__ */ new Set(), work = budget(input);
    while (true) {
      let node = null, best = Infinity;
      for (const [candidate, cost] of distance) if (!closed.has(candidate) && cost < best) {
        node = candidate;
        best = cost;
      }
      if (node === null) return result({ found: false, path: [], reachable: [...closed] }, "The target is unreachable in the supplied graph.", { status: "not-found" });
      if (!work.take(distance.size + adj.get(node).length)) return partial({ found: "unknown", settled: [...closed], frontier: [...distance].filter(([x]) => !closed.has(x)).map(([node2, pathCostUpperBound]) => ({ node: node2, pathCostUpperBound })) }, "The shortest-path search is incomplete.");
      closed.add(node);
      if (node === input.target) {
        const path = [node], edges = [];
        while (previous.has(path[0])) {
          const step = previous.get(path[0]);
          edges.unshift(step);
          path.unshift(step.from);
        }
        return result({ found: true, path, cost: best, edges }, "A shortest path has total weight " + best + ".", { evidence: edges });
      }
      for (const edge of adj.get(node)) {
        const next = best + edge.weight;
        requireValue(Number.isFinite(next), "Path cost overflow");
        if (next < (distance.get(edge.node) ?? Infinity)) {
          distance.set(edge.node, next);
          previous.set(edge.node, { from: node, to: edge.node, edge: edge.id, weight: edge.weight });
        }
      }
    }
  }, sample2, { dependencies: deps, limits: "Nonnegative finite weights; work counts candidate scans and outgoing edges. Partial results do not assert optimality." }),
  define2("graph.topological", "graph", "Produce a topological order or a residual blocked by directed cycles.", graphFields, (input, context) => {
    const data2 = topo(graphOf(context), budget(input)), value = { acyclic: data2.exhausted ? "unknown" : !data2.residual.length, order: data2.order, residual: data2.residual };
    return data2.exhausted ? partial(value, "Topological sorting is incomplete.") : result(value, value.acyclic ? "Every precedence edge respects the returned order." : "A directed cycle prevents ordering all vertices; residual vertices may include descendants of cycles.");
  }, sample2, { dependencies: deps }),
  define2("graph.strong-components", "graph", "Partition a directed graph into strongly connected components.", graphFields, (input, context) => {
    const graph = graphOf(context), adj = adjacency(graph), reverse = adjacency(graph, true), visited = /* @__PURE__ */ new Set(), order = [], work = budget(input);
    for (const root of graph.nodes) {
      if (visited.has(root)) continue;
      visited.add(root);
      const stack = [{ node: root, at: 0 }];
      while (stack.length) {
        if (!work.take()) return partial({ components: [], visited: [...visited] }, "The first component-search pass is incomplete.");
        const frame = stack.at(-1), edges = adj.get(frame.node);
        if (frame.at >= edges.length) {
          order.push(frame.node);
          stack.pop();
        } else {
          const next = edges[frame.at++].node;
          if (!visited.has(next)) {
            visited.add(next);
            stack.push({ node: next, at: 0 });
          }
        }
      }
    }
    visited.clear();
    const components = [];
    for (const root of order.reverse()) {
      if (visited.has(root)) continue;
      const component = [], stack = [root];
      visited.add(root);
      while (stack.length) {
        const node = stack.pop();
        if (!work.take(1 + reverse.get(node).length)) return partial({ components, pending: stack, unclassified: graph.nodes.filter((x) => !components.flat().includes(x)) }, "Strong-component classification is incomplete.");
        component.push(node);
        for (const edge of reverse.get(node)) if (!visited.has(edge.node)) {
          visited.add(edge.node);
          stack.push(edge.node);
        }
      }
      components.push(component.sort());
    }
    return result({ components }, "The graph has " + components.length + " strongly connected components.");
  }, { graph: { nodes: ["a", "b", "c"], edges: [{ from: "a", to: "b" }, { from: "b", to: "a" }, { from: "b", to: "c" }], directed: true } }, { dependencies: deps }),
  define2("graph.articulation", "graph", "Find articulation vertices of a finite undirected graph.", graphFields, (input, context) => {
    const graph = graphOf(context);
    requireValue(!graph.directed, "Articulation requires an undirected graph");
    const adj = adjacency(graph), discovered = /* @__PURE__ */ new Map(), low = /* @__PURE__ */ new Map(), cut = /* @__PURE__ */ new Set(), work = budget(input);
    let time = 0, exhausted = false;
    function visit(node, parent) {
      if (!work.take(1 + adj.get(node).length)) {
        exhausted = true;
        return;
      }
      discovered.set(node, ++time);
      low.set(node, time);
      let children = 0;
      for (const edge of adj.get(node)) {
        const next = edge.node;
        if (!discovered.has(next)) {
          children++;
          visit(next, node);
          if (exhausted) return;
          low.set(node, Math.min(low.get(node), low.get(next)));
          if (parent !== null && low.get(next) >= discovered.get(node)) cut.add(node);
        } else if (next !== parent) low.set(node, Math.min(low.get(node), discovered.get(next)));
      }
      if (parent === null && children > 1) cut.add(node);
    }
    for (const node of graph.nodes) if (!discovered.has(node) && !exhausted) visit(node, null);
    return exhausted ? partial({ examined: discovered.size }, "Articulation analysis is incomplete; no final cut set is asserted.") : result({ articulation: [...cut].sort() }, "Removing any listed articulation vertex increases the number of connected components.");
  }, undirected, { dependencies: deps }),
  define2("graph.minimum-spanning", "graph", "Construct a minimum spanning forest by Kruskal edge selection.", graphFields, (input, context) => {
    const graph = graphOf(context);
    requireValue(!graph.directed, "Minimum spanning forest requires an undirected graph");
    const parent = new Map(graph.nodes.map((x) => [x, x])), find = (x) => {
      let node = x;
      while (parent.get(node) !== node) node = parent.get(node);
      return node;
    }, work = budget(input), selected = [];
    let cost = 0;
    for (const edge of [...graph.edges].sort((a, b) => a.weight - b.weight)) {
      if (!work.take()) return partial({ selected, cost }, "The minimum-spanning computation is incomplete; selected edges form an acyclic partial forest.", selected);
      const a = find(edge.from), b = find(edge.to);
      if (a !== b) {
        parent.set(a, b);
        selected.push(edge);
        cost += edge.weight;
        requireValue(Number.isFinite(cost), "Forest cost overflow");
      }
    }
    const components = unique(graph.nodes.map(find)).length;
    return result({ edges: selected, cost, components, connected: graph.nodes.length === 0 || components === 1 }, "The minimum spanning forest has weight " + cost + " across " + components + " components.", { evidence: selected });
  }, undirected, { dependencies: deps }),
  define2("graph.bipartite", "graph", "Check two-colorability and return a conflict edge when it fails.", graphFields, (input, context) => {
    const graph = graphOf(context);
    requireValue(!graph.directed, "Bipartite checking requires an undirected graph");
    const adj = adjacency(graph), colors = /* @__PURE__ */ new Map(), work = budget(input);
    for (const root of graph.nodes) {
      if (colors.has(root)) continue;
      colors.set(root, 0);
      const queue = [root];
      for (let at = 0; at < queue.length; at++) {
        const node = queue[at];
        if (!work.take(1 + adj.get(node).length)) return partial({ colors: Object.fromEntries(colors) }, "Two-coloring is incomplete.");
        for (const edge of adj.get(node)) {
          if (!colors.has(edge.node)) {
            colors.set(edge.node, 1 - colors.get(node));
            queue.push(edge.node);
          } else if (colors.get(edge.node) === colors.get(node)) return result({ bipartite: false, conflict: { from: node, to: edge.node } }, "A conflict prevents a bipartite coloring.");
        }
      }
    }
    return result({ bipartite: true, colors: Object.fromEntries(colors) }, "Every edge joins opposite color classes.");
  }, { graph: { nodes: ["a", "b", "c"], edges: [{ from: "a", to: "b" }, { from: "b", to: "c" }], directed: false } }, { dependencies: deps }),
  define2("graph.critical-path", "graph", "Compute earliest starts and makespan for precedence-constrained node durations.", [...graphFields, field2("durations", "Record")], (input, context) => {
    const graph = graphOf(context), work = budget(input), sorted = topo(graph, work);
    requireValue(isRecord(input.durations) && graph.nodes.every((n) => Object.hasOwn(input.durations, n) && Number.isFinite(input.durations[n]) && input.durations[n] >= 0), "Each node needs a nonnegative finite duration");
    if (sorted.exhausted) return partial({ ordered: sorted.order }, "The precedence analysis is incomplete.");
    if (sorted.residual.length) return result({ feasible: false, residual: sorted.residual }, "Cyclic precedence prevents this finite schedule.", { status: "not-found" });
    const adj = adjacency(graph), starts = new Map(graph.nodes.map((x) => [x, 0])), predecessor = /* @__PURE__ */ new Map();
    let finish = 0, last = null;
    for (const node of sorted.order) {
      if (!work.take(1 + adj.get(node).length)) return partial({ starts: Object.fromEntries(starts), lowerBound: finish }, "The critical-path calculation is incomplete.");
      const end = starts.get(node) + input.durations[node];
      requireValue(Number.isFinite(end), "Schedule time overflow");
      if (last === null || end > finish) {
        finish = end;
        last = node;
      }
      for (const edge of adj.get(node)) if (end > starts.get(edge.node)) {
        starts.set(edge.node, end);
        predecessor.set(edge.node, node);
      }
    }
    const path = [];
    while (last !== null) {
      path.unshift(last);
      last = predecessor.get(last) ?? null;
    }
    return result({ feasible: true, starts: Object.fromEntries(starts), makespan: finish, criticalPath: path }, "The precedence-only makespan is " + finish + "; resource capacity is not modeled.");
  }, sample2, { dependencies: deps }),
  define2("graph.path.verify", "verification", "Verify each edge of a supplied path and compute its least parallel-edge cost.", [...graphFields, field2("path", "Strings")], (input, context) => {
    const graph = graphOf(context), path = strings2(input.path, "path", 2e3), adj = adjacency(graph), work = budget(input), edges = [];
    requireValue(path.length && path.every((x) => graph.nodes.includes(x)), "A path must name at least one declared vertex");
    let cost = 0;
    for (let i = 1; i < path.length; i++) {
      const choices = adj.get(path[i - 1]).filter((e) => e.node === path[i]);
      if (!work.take(1 + adj.get(path[i - 1]).length)) return partial({ verified: false, checkedEdges: i - 1 }, "Path verification is incomplete.");
      if (!choices.length) return result({ verified: false, brokenAt: i - 1, from: path[i - 1], to: path[i] }, "The path contains a nonexistent edge.");
      const edge = choices.reduce((a, b) => a.weight <= b.weight ? a : b);
      cost += edge.weight;
      requireValue(Number.isFinite(cost), "Path cost overflow");
      edges.push({ from: path[i - 1], to: path[i], edge: edge.id, weight: edge.weight });
    }
    return result({ verified: true, path, cost, edges }, "The path is valid; this check alone does not establish shortestness.", { evidence: edges });
  }, sample2, { dependencies: deps })
];

// tools/default/reasoning-csp.mjs
var scalar2 = (x) => typeof x === "string" || typeof x === "boolean" || Number.isFinite(x);
function normalizeCsp(problem) {
  requireValue(isRecord(problem) && isRecord(problem.domains), "problem.domains must be a record");
  const entries = Object.entries(problem.domains);
  requireValue(entries.length > 0 && entries.length <= 24, "A CSP needs 1..24 variables");
  const domains = Object.fromEntries(entries.map(([name2, values]) => {
    requireValue(name2.length > 0 && Array.isArray(values) && values.length <= 64 && values.every(scalar2), "Each finite domain must contain at most 64 scalar values");
    return [name2, unique(values)];
  }));
  requireValue(Array.isArray(problem.constraints) && problem.constraints.length <= 1e3, "constraints must be a bounded list");
  const ids = /* @__PURE__ */ new Set(), constraints = problem.constraints.map((c, index) => {
    requireValue(isRecord(c) && Object.hasOwn(domains, c.left) && Object.hasOwn(domains, c.right) && c.left !== c.right, "A binary constraint must name two distinct variables");
    requireValue(["eq", "ne", "lt", "le", "allowed"].includes(c.operator), "Unsupported finite-CSP constraint operator");
    if (["lt", "le"].includes(c.operator)) requireValue([...domains[c.left], ...domains[c.right]].every(Number.isFinite), "Ordered domains must be numerical");
    const id2 = c.id ?? "c" + index;
    requireValue(typeof id2 === "string" && id2.length > 0 && !ids.has(id2), "Constraint IDs must be unique nonempty strings");
    ids.add(id2);
    const row = { id: id2, left: c.left, right: c.right, operator: c.operator };
    if (c.operator === "allowed") {
      requireValue(Array.isArray(c.pairs) && c.pairs.length <= 4096 && c.pairs.every((p) => Array.isArray(p) && p.length === 2 && p.every(scalar2)), "allowed requires a finite list of scalar pairs");
      row.pairs = c.pairs.map((p) => [...p]);
    }
    return row;
  });
  return { domains, constraints };
}
function constraintHolds(constraint, a, b) {
  switch (constraint.operator) {
    case "eq":
      return a === b;
    case "ne":
      return a !== b;
    case "lt":
      return a < b;
    case "le":
      return a <= b;
    case "allowed":
      return constraint.pairs.some(([x, y]) => a === x && b === y);
    default:
      throw new TypeError("Unknown constraint");
  }
}
function propagateArcConsistency(data2, work) {
  const domains = Object.fromEntries(Object.entries(data2.domains).map(([n, v]) => [n, [...v]])), arcs = data2.constraints.flatMap((c, index) => [{ constraint: index, from: c.left, to: c.right, reverse: false }, { constraint: index, from: c.right, to: c.left, reverse: true }]), queue = [...arcs], removals = [];
  for (let at = 0; at < queue.length; at++) {
    const arc = queue[at], constraint = data2.constraints[arc.constraint], keep = [];
    for (const a of domains[arc.from]) {
      let supported = false;
      for (const b of domains[arc.to]) {
        if (!work.take()) return { domains, constraints: data2.constraints, removals, consistent: Object.values(domains).some((v) => !v.length) ? false : "unknown", exhausted: true };
        if (arc.reverse ? constraintHolds(constraint, b, a) : constraintHolds(constraint, a, b)) {
          supported = true;
          break;
        }
      }
      if (supported) keep.push(a);
    }
    if (keep.length < domains[arc.from].length) {
      const removed = domains[arc.from].filter((v) => !keep.includes(v));
      domains[arc.from] = keep;
      removals.push({ variable: arc.from, values: removed, constraint: constraint.id });
      if (!keep.length) return { domains, constraints: data2.constraints, removals, consistent: false, exhausted: false };
      queue.push(...arcs.filter((other) => other.to === arc.from && !(other.from === arc.to && other.constraint === arc.constraint)));
    }
  }
  return { domains, constraints: data2.constraints, removals, consistent: !Object.values(domains).some((v) => !v.length), exhausted: false };
}
var sample3 = { problem: { domains: { a: [1, 2, 3], b: [1, 2, 3], c: [1, 2, 3] }, constraints: [{ left: "a", right: "b", operator: "lt" }, { left: "b", right: "c", operator: "lt" }] }, assignment: { a: 1, b: 2, c: 3 } };
var fields = [field2("problem", "Record")];
function violations(data2, assignment, partialAllowed = false) {
  const issues = [];
  for (const [variable2, domain] of Object.entries(data2.domains)) {
    if (!Object.hasOwn(assignment, variable2)) {
      if (!partialAllowed) issues.push({ variable: variable2, reason: "unassigned" });
    } else if (!domain.includes(assignment[variable2])) issues.push({ variable: variable2, reason: "outside-domain" });
  }
  for (const variable2 of Object.keys(assignment)) if (!Object.hasOwn(data2.domains, variable2)) issues.push({ variable: variable2, reason: "undeclared-variable" });
  for (const c of data2.constraints) if (Object.hasOwn(assignment, c.left) && Object.hasOwn(assignment, c.right) && !constraintHolds(c, assignment[c.left], assignment[c.right])) issues.push({ constraint: c.id, reason: "constraint-false" });
  return issues;
}
var cspTools = [
  define2("csp.normalize", "constraint", "Validate finite domains and explicit binary constraints.", fields, (input) => {
    const data2 = normalizeCsp(input.problem);
    return result(data2, "The finite CSP has " + Object.keys(data2.domains).length + " variables and " + data2.constraints.length + " constraints.");
  }, sample3),
  define2("csp.ac3", "constraint", "Enforce arc consistency and retain reasons for removed domain values.", fields, (input, context) => {
    const data2 = propagateArcConsistency(context.evidence.normalized, budget(input));
    return data2.exhausted ? partial(data2, "Arc consistency is partial; the removed values already lack support.", data2.removals) : result(data2, data2.consistent ? "Arc consistency reached a fixed point; a complete solution may still require search." : "An empty domain proves that this finite CSP is unsatisfiable.", { evidence: data2.removals });
  }, sample3, { dependencies: [{ tool: "csp.normalize", as: "normalized" }], limits: "AC-3 for declared binary constraints. maxWork counts candidate value-pair checks. Arc consistency is not a complete decision method." }),
  define2("csp.solve", "constraint", "Find a finite-CSP solution with MRV ordering and bounded backtracking.", fields, (input, context) => {
    const data2 = context.evidence.pruned, work = budget(input);
    if (!data2.consistent) return result({ satisfiable: false, assignment: {}, searched: 0 }, "The propagated empty domain establishes unsatisfiability.");
    let cut = false, best = {};
    const variables = Object.keys(data2.domains);
    function visit(assignment2) {
      if (!work.take()) {
        cut = true;
        return null;
      }
      if (Object.keys(assignment2).length > Object.keys(best).length) best = { ...assignment2 };
      if (Object.keys(assignment2).length === variables.length) return assignment2;
      const choices = [];
      for (const variable2 of variables.filter((x) => !Object.hasOwn(assignment2, x))) {
        const values = [];
        for (const value2 of data2.domains[variable2]) {
          if (!work.take(1 + data2.constraints.length)) {
            cut = true;
            return null;
          }
          if (!violations(data2, { ...assignment2, [variable2]: value2 }, true).length) values.push(value2);
        }
        choices.push({ variable: variable2, values });
      }
      choices.sort((a, b) => a.values.length - b.values.length || a.variable.localeCompare(b.variable));
      for (const value2 of choices[0].values) {
        const found = visit({ ...assignment2, [choices[0].variable]: value2 });
        if (found) return found;
        if (cut) return null;
      }
      return null;
    }
    const assignment = visit({}), value = { satisfiable: assignment ? true : cut ? "unknown" : false, assignment: assignment ?? {}, partialAssignment: best, searched: work.work };
    return cut ? partial(value, "The search budget ended; the partial assignment satisfies currently bound constraints but may have no extension.", [], "candidate") : result(value, assignment ? "A complete assignment satisfies all declared constraints." : "The finite search exhausted every compatible assignment.");
  }, sample3, { dependencies: [{ tool: "csp.ac3", as: "pruned" }], semantics: "The returned partial assignment is a locally consistent search state, not a guaranteed prefix of a solution." }),
  define2("csp.verify", "verification", "Check a supplied complete assignment against original domains and constraints.", [...fields, field2("assignment", "Record")], (input) => {
    const data2 = normalizeCsp(input.problem);
    requireValue(isRecord(input.assignment), "assignment must be a record");
    const issues = violations(data2, input.assignment);
    return result({ verified: !issues.length, violations: issues }, issues.length ? "The assignment violates " + issues.length + " declared requirements." : "The assignment satisfies every declared domain and constraint.", { evidence: issues });
  }, sample3),
  define2("csp.all-different", "constraint", "Prune all-different domains by testing perfect-matching support for each value.", [field2("domains", "Record")], (input) => {
    const normalized2 = normalizeCsp({ domains: input.domains, constraints: [] }), domains = normalized2.domains, variables = Object.keys(domains), work = budget(input), removed = [];
    let cut = false;
    function matching(forcedVariable, forcedValue) {
      const owners = /* @__PURE__ */ new Map();
      if (forcedVariable !== void 0) owners.set(forcedValue, forcedVariable);
      function augment(variable2, seen) {
        for (const value of domains[variable2]) {
          if (!work.take()) {
            cut = true;
            return false;
          }
          if (seen.has(value) || value === forcedValue && forcedVariable !== void 0) continue;
          seen.add(value);
          const prior = owners.get(value);
          if (prior === void 0 || augment(prior, seen)) {
            owners.set(value, variable2);
            return true;
          }
        }
        return false;
      }
      for (const variable2 of variables) if (variable2 !== forcedVariable && !augment(variable2, /* @__PURE__ */ new Set())) return false;
      return true;
    }
    const feasible = matching();
    if (cut) return partial({ domains, removed }, "All-different feasibility is unresolved within the work budget.");
    if (!feasible) return result({ feasible: false, domains, removed }, "No injective assignment exists for the supplied domains.");
    for (const variable2 of variables) for (const value of [...domains[variable2]]) {
      const supported = matching(variable2, value);
      if (cut) return partial({ domains, removed, feasible: true }, "All-different filtering is incomplete; removed values are unsupported.", removed);
      if (!supported) {
        domains[variable2] = domains[variable2].filter((x) => x !== value);
        removed.push({ variable: variable2, value });
      }
    }
    return result({ feasible: true, domains, removed }, "Every retained value occurs in at least one injective assignment.", { evidence: removed });
  }, { domains: { a: [1, 2], b: [1, 2], c: [2, 3] } }, { limits: "At most 24 variables, 64 values per variable. Perfect matching supports all-different only, not other CSP constraints." }),
  define2("csp.mrv", "heuristic", "Choose an unresolved variable by minimum remaining values, breaking ties by degree.", [...fields, field2("assignment", "Record", false)], (input) => {
    const data2 = normalizeCsp(input.problem), assignment = input.assignment ?? {};
    requireValue(isRecord(assignment), "assignment must be a record");
    const bad = violations(data2, assignment, true);
    requireValue(!bad.length, "The supplied partial assignment violates the CSP");
    const candidates = Object.keys(data2.domains).filter((variable2) => !Object.hasOwn(assignment, variable2)).map((variable2) => ({ variable: variable2, values: data2.domains[variable2].filter((value) => !violations(data2, { ...assignment, [variable2]: value }, true).length), degree: data2.constraints.filter((c) => c.left === variable2 || c.right === variable2).length }));
    candidates.sort((a, b) => a.values.length - b.values.length || b.degree - a.degree || a.variable.localeCompare(b.variable));
    return result({ chosen: candidates[0]?.variable ?? "", candidates }, candidates.length ? "Try variable " + candidates[0].variable + " next; this is an ordering heuristic." : "Every variable is already assigned.", { epistemic: "candidate" });
  }, { problem: sample3.problem, assignment: {} })
];

// tools/default/reasoning-math.mjs
var abs = (n) => n < 0n ? -n : n;
function gcdBig(a, b) {
  a = abs(a);
  b = abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}
function rational(n, d = 1n) {
  requireValue(d !== 0n, "A rational denominator cannot be zero");
  if (d < 0n) {
    n = -n;
    d = -d;
  }
  const g = gcdBig(n, d), value = [n / g, d / g];
  requireValue(value.every((v) => abs(v).toString(2).length <= 4096), "Exact arithmetic exceeded 4096 bits");
  return value;
}
function parseRational(value) {
  if (Number.isSafeInteger(value)) return [BigInt(value), 1n];
  requireValue(typeof value === "string" && /^-?\d{1,128}(?:\/-?\d{1,128})?$/.test(value), "An exact rational must be a safe integer or bounded integer/fraction string");
  const [n, d = "1"] = value.split("/");
  return rational(BigInt(n), BigInt(d));
}
var add = (a, b) => rational(a[0] * b[1] + b[0] * a[1], a[1] * b[1]);
var neg = (a) => [-a[0], a[1]];
var sub = (a, b) => add(a, neg(b));
var mul = (a, b) => rational(a[0] * b[0], a[1] * b[1]);
var div = (a, b) => rational(a[0] * b[1], a[1] * b[0]);
var format = (a) => a[1] === 1n ? String(a[0]) : a[0] + "/" + a[1];
var packed = (a) => ({ numerator: String(a[0]), denominator: String(a[1]), exact: format(a) });
function integer2(value, name2) {
  requireValue(Number.isSafeInteger(value), name2 + " must be a safe integer");
  return BigInt(value);
}
function extended(a, b) {
  let oldR = a, r = b, oldS = 1n, s = 0n, oldT = 0n, t = 1n;
  while (r) {
    const q = oldR / r;
    [oldR, r] = [r, oldR - q * r];
    [oldS, s] = [s, oldS - q * s];
    [oldT, t] = [t, oldT - q * t];
  }
  if (oldR < 0n) return [-oldR, -oldS, -oldT];
  return [oldR, oldS, oldT];
}
var mod = (a, m) => (a % m + m) % m;
var exactRationalEffect = {
  concept: "rational-evaluation",
  inputRole: "input",
  required: true,
  fields: { input: "Record", numerator: "string", denominator: "string", exact: "string" }
};
var nativeExactRational = (definition2) => ({ ...definition2, observedFacts: [exactRationalEffect] });
var mathTools = [
  nativeExactRational(define2("math.rational.evaluate", "exact-math", "Evaluate an explicit arithmetic expression using bounded exact rational arithmetic.", [field2("expression", "Record")], (input) => {
    finiteTree(input.expression, 32, 4096);
    const work = budget(input);
    let exhausted = false;
    function evaluate(node) {
      requireValue(isRecord(node), "An expression node must be a record");
      if (!work.take()) {
        exhausted = true;
        return [0n, 1n];
      }
      if (Object.hasOwn(node, "value")) return parseRational(node.value);
      requireValue(["add", "subtract", "multiply", "divide", "negate", "power"].includes(node.op) && Array.isArray(node.args), "Unsupported arithmetic expression operator");
      requireValue(node.args.length === (node.op === "negate" ? 1 : 2), "Wrong arithmetic operator arity");
      const a = evaluate(node.args[0]);
      if (exhausted) return a;
      if (node.op === "negate") return neg(a);
      const b = evaluate(node.args[1]);
      if (exhausted) return b;
      if (node.op === "add") return add(a, b);
      if (node.op === "subtract") return sub(a, b);
      if (node.op === "multiply") return mul(a, b);
      if (node.op === "divide") return div(a, b);
      requireValue(b[1] === 1n && abs(b[0]) <= 64n, "A rational exponent must be an integer in -64..64");
      requireValue(!(a[0] === 0n && b[0] === 0n), "Zero to the zero power is not defined by this arithmetic profile");
      const exponent = abs(b[0]);
      return b[0] < 0n ? rational(a[1] ** exponent, a[0] ** exponent) : rational(a[0] ** exponent, a[1] ** exponent);
    }
    const value = evaluate(input.expression);
    return exhausted ? partial({ evaluatedNodes: work.work }, "The exact expression was not fully evaluated.") : result(packed(value), "The exact result is " + format(value) + ".", {
      facts: [{ concept: "rational-evaluation", input, ...packed(value) }]
    });
  }, { expression: { op: "add", args: [{ value: "1/3" }, { op: "multiply", args: [{ value: "1/2" }, { value: "3/5" }] }] } }, { limits: "At most 4096 expression nodes, depth32, 128-digit input integers, 4096-bit intermediate rationals; no eval or floating conversion." })),
  define2("math.integer.gcd", "exact-math", "Compute a greatest common divisor and a Bezout certificate.", [field2("a", "integer"), field2("b", "integer")], (input) => {
    const a = integer2(input.a, "a"), b = integer2(input.b, "b"), [g, x, y] = extended(a, b);
    return result({ gcd: String(g), x: String(x), y: String(y), a: String(a), b: String(b) }, "The greatest common divisor is " + g + ", with an exact Bezout certificate.", { evidence: [{ identity: "a*x+b*y=gcd", left: String(a * x + b * y), right: String(g) }] });
  }, { a: 84, b: 30 }),
  define2("math.integer.mod-inverse", "exact-math", "Find a modular multiplicative inverse with an exact gcd witness.", [field2("a", "integer"), field2("modulus", "integer")], (input) => {
    const a = integer2(input.a, "a"), m = integer2(input.modulus, "modulus");
    requireValue(m > 1n, "modulus must exceed one");
    const [g, x] = extended(a, m);
    return result({ exists: g === 1n, inverse: g === 1n ? String(mod(x, m)) : "", gcd: String(g), modulus: String(m) }, g === 1n ? "The modular inverse is " + mod(x, m) + "." : "No modular inverse exists because the gcd is not one.");
  }, { a: 17, modulus: 43 }),
  define2("math.integer.chinese-remainder", "exact-math", "Solve compatible modular congruences, including non-coprime moduli.", [field2("residues", "Integers"), field2("moduli", "Integers")], (input) => {
    requireValue(Array.isArray(input.residues) && Array.isArray(input.moduli) && input.residues.length > 0 && input.residues.length <= 64 && input.residues.length === input.moduli.length, "Use equally sized nonempty congruence lists with at most64 entries");
    let x = 0n, modulus = 1n;
    const work = budget(input), evidence = [];
    for (let i = 0; i < input.residues.length; i++) {
      if (!work.take()) return partial({ residue: String(x), modulus: String(modulus), combined: i }, "Only the reported prefix of congruences has been combined.", evidence);
      const m = integer2(input.moduli[i], "modulus");
      requireValue(m > 0n, "Every modulus must be positive");
      const residue = mod(integer2(input.residues[i], "residue"), m), [g, inverse] = extended(modulus, m), delta = residue - x;
      if (delta % g) return result({ consistent: false, conflictAt: i, gcd: String(g) }, "The congruences conflict at index " + i + ".");
      const next = modulus * (m / g);
      x = mod(x + modulus * mod(delta / g * inverse, m / g), next);
      modulus = next;
      requireValue(modulus.toString(2).length <= 4096, "CRT modulus exceeds4096 bits");
      evidence.push({ through: i, residue: String(x), modulus: String(modulus) });
    }
    return result({ consistent: true, residue: String(x), modulus: String(modulus) }, "All solutions are congruent to " + x + " modulo " + modulus + ".", { evidence });
  }, { residues: [2, 3, 2], moduli: [3, 5, 7] }),
  define2("math.linear.solve", "exact-math", "Solve a finite rational linear system by exact Gauss-Jordan elimination.", [field2("system", "Record")], (input) => {
    const system = input.system;
    requireValue(isRecord(system) && Array.isArray(system.rows) && system.rows.length > 0 && system.rows.length <= 12 && Array.isArray(system.right) && system.right.length === system.rows.length, "Use1..12 equations and a matching right-hand side");
    const columns = system.rows[0]?.length;
    requireValue(Number.isSafeInteger(columns) && columns > 0 && columns <= 12 && system.rows.every((row2) => Array.isArray(row2) && row2.length === columns), "Matrix rows must have equal width1..12");
    const matrix = system.rows.map((row2, i) => [...row2.map(parseRational), parseRational(system.right[i])]), work = budget(input), pivots = [];
    let row = 0;
    for (let col = 0; col < columns && row < matrix.length; col++) {
      const pivot = matrix.findIndex((r, i) => i >= row && r[col][0] !== 0n);
      if (pivot < 0) continue;
      if (!work.take((matrix.length + 1) * (columns + 1))) return partial({ reduced: matrix.map((r) => r.map(format)), pivotColumns: pivots }, "Elimination is incomplete; no solution claim is made.");
      [matrix[row], matrix[pivot]] = [matrix[pivot], matrix[row]];
      const scale = matrix[row][col];
      matrix[row] = matrix[row].map((v) => div(v, scale));
      for (let r = 0; r < matrix.length; r++) if (r !== row && matrix[r][col][0]) {
        const factor = matrix[r][col];
        matrix[r] = matrix[r].map((v, c) => sub(v, mul(factor, matrix[row][c])));
      }
      pivots.push(col);
      row++;
    }
    const reduced = matrix.map((r) => r.map(format));
    if (matrix.some((r) => r.slice(0, columns).every((v) => v[0] === 0n) && r[columns][0] !== 0n)) return result({ consistent: false, reduced }, "The linear system is inconsistent.");
    const free = Array.from({ length: columns }, (_, c) => c).filter((c) => !pivots.includes(c)), particular = Array.from({ length: columns }, () => [0n, 1n]);
    pivots.forEach((col, r) => particular[col] = matrix[r][columns]);
    const basis = free.map((col) => {
      const vector = Array.from({ length: columns }, () => [0n, 1n]);
      vector[col] = [1n, 1n];
      pivots.forEach((p, r) => vector[p] = neg(matrix[r][col]));
      return vector.map(format);
    });
    return result({ consistent: true, unique: !free.length, particular: particular.map(format), nullspaceBasis: basis, freeColumns: free, reduced }, free.length ? "Every solution is the particular vector plus a linear combination of the returned nullspace basis." : "The rational linear system has one exact solution.");
  }, { system: { rows: [[2, 1], [1, -1]], right: [5, 1] } }),
  define2("math.polynomial.evaluate", "calculation", "Evaluate a polynomial and its derivative by Horner recurrences.", [field2("coefficients", "Numbers"), field2("x", "number")], (input) => {
    const coefficients = numbers(input.coefficients, "coefficients", 1e3);
    requireValue(coefficients.length > 0 && Number.isFinite(input.x), "Use at least one coefficient and a finite x");
    const work = budget(input);
    let value = coefficients[0], derivative = 0;
    for (const coefficient of coefficients.slice(1)) {
      if (!work.take()) return partial({ processed: work.work + 1 }, "Polynomial evaluation is incomplete.");
      derivative = derivative * input.x + value;
      value = value * input.x + coefficient;
      requireValue(Number.isFinite(value) && Number.isFinite(derivative), "Polynomial numeric overflow");
    }
    return result({ value, derivative, degree: coefficients.length - 1 }, "The polynomial evaluates to " + value + " and its derivative to " + derivative + ".");
  }, { coefficients: [2, -3, 1], x: 4 }, { semantics: "Coefficients are in descending degree order. IEEE754 arithmetic; exact rational evaluation is a separate tool." }),
  define2("math.statistics.describe", "calculation", "Compute descriptive statistics with online variance accumulation.", [field2("values", "Numbers")], (input) => {
    const values = numbers(input.values, "values", 2e3);
    requireValue(values.length, "At least one value is required");
    const work = budget(input);
    let count = 0, mean = 0, m2 = 0;
    for (const x of values) {
      if (!work.take()) return partial({ count, mean, variancePopulation: count ? m2 / count : 0 }, "These descriptive statistics cover only the processed prefix.", [], "summary");
      count++;
      const delta = x - mean;
      mean += delta / count;
      m2 += delta * (x - mean);
      requireValue(Number.isFinite(mean) && Number.isFinite(m2), "Statistic numeric overflow");
    }
    const sorted = [...values].sort((a, b) => a - b), median = sorted.length % 2 ? sorted[Math.floor(sorted.length / 2)] : sorted[sorted.length / 2 - 1] / 2 + sorted[sorted.length / 2] / 2;
    return result({ count, mean, median, minimum: sorted[0], maximum: sorted.at(-1), variancePopulation: Math.max(0, m2 / count), varianceSample: count > 1 ? Math.max(0, m2 / (count - 1)) : null }, "Descriptive statistics were computed for " + count + " observations. Mean " + mean + ", median " + median + ".", { epistemic: "summary" });
  }, { values: [1, 2, 3, 4, 5] }),
  define2("math.unit.convert", "calculation", "Convert affine units only when their explicitly declared dimensions agree.", [field2("value", "number"), field2("from", "string"), field2("to", "string"), field2("units", "Records")], (input) => {
    requireValue(Number.isFinite(input.value) && Array.isArray(input.units) && input.units.length <= 1e3, "Use a finite value and a bounded unit registry");
    const byName = /* @__PURE__ */ new Map();
    for (const unit of input.units) {
      requireValue(isRecord(unit) && typeof unit.name === "string" && typeof unit.dimension === "string" && Number.isFinite(unit.scale) && unit.scale > 0 && Number.isFinite(unit.offset ?? 0) && !byName.has(unit.name), "Each unit needs a unique name, dimension, positive scale and finite offset");
      byName.set(unit.name, unit);
    }
    const from = byName.get(input.from), to = byName.get(input.to);
    requireValue(from && to && from.dimension === to.dimension, "Both units must exist and have the same declared dimension");
    const base = input.value * from.scale + (from.offset ?? 0), converted = (base - (to.offset ?? 0)) / to.scale;
    requireValue(Number.isFinite(converted), "Converted value overflow");
    return result({ value: converted, unit: to.name, dimension: to.dimension }, input.value + " " + from.name + " equals " + converted + " " + to.name + " under the supplied unit definitions.");
  }, { value: 1500, from: "m", to: "km", units: [{ name: "m", dimension: "length", scale: 1 }, { name: "km", dimension: "length", scale: 1e3 }] })
];

// tools/default/reasoning-collections.mjs
function normalizeIntervals(windows) {
  requireValue(Array.isArray(windows) && windows.length <= 2e3, "windows must contain at most2000 intervals");
  const sorted = windows.map((w) => {
    requireValue(isRecord(w) && Number.isFinite(w.start) && Number.isFinite(w.end) && w.start <= w.end, "An interval needs finite start<=end");
    return { start: w.start, end: w.end };
  }).filter((w) => w.start < w.end).sort((a, b) => a.start - b.start || a.end - b.end), merged = [];
  for (const window of sorted) {
    const prior = merged.at(-1);
    if (prior && window.start <= prior.end) prior.end = Math.max(prior.end, window.end);
    else merged.push(window);
  }
  const length = merged.reduce((sum, w) => sum + w.end - w.start, 0);
  requireValue(Number.isFinite(length), "Interval length overflow");
  return { windows: merged, length };
}
var collectionTools = [
  define2("set.operations", "collections", "Compute finite set algebra and exact inclusion relations over string identities.", [field2("left", "Strings"), field2("right", "Strings")], (input) => {
    const left = unique(strings2(input.left, "left")), right = unique(strings2(input.right, "right")), a = new Set(left), b = new Set(right);
    return result({ union: unique([...left, ...right]), intersection: left.filter((x) => b.has(x)), difference: left.filter((x) => !b.has(x)), symmetricDifference: [...left.filter((x) => !b.has(x)), ...right.filter((x) => !a.has(x))], leftSubset: left.every((x) => b.has(x)), equal: left.length === right.length && left.every((x) => b.has(x)) }, "The returned sets use exact string identity; duplicate inputs are ignored.");
  }, { left: ["a", "b", "b"], right: ["b", "c"] }),
  define2("relation.transitive-closure", "relations", "Compute positive-length reachability closure of a finite declared relation.", [field2("nodes", "Strings"), field2("pairs", "Records"), field2("reflexive", "boolean", false)], (input) => {
    const nodes = unique(strings2(input.nodes, "nodes", 128)), index = new Map(nodes.map((n, i) => [n, i]));
    requireValue(Array.isArray(input.pairs) && input.pairs.length <= 1e4, "pairs must be a bounded list");
    const matrix = nodes.map(() => nodes.map(() => false)), proof = [], work = budget(input);
    for (const pair of input.pairs) {
      requireValue(isRecord(pair) && index.has(pair.from) && index.has(pair.to), "Every pair must use declared nodes");
      matrix[index.get(pair.from)][index.get(pair.to)] = true;
    }
    requireValue(input.reflexive === void 0 || typeof input.reflexive === "boolean", "reflexive must be Boolean");
    if (input.reflexive) nodes.forEach((_, i) => matrix[i][i] = true);
    const pairs = () => nodes.flatMap((from, i) => nodes.flatMap((to, j) => matrix[i][j] ? [{ from, to }] : []));
    for (let k = 0; k < nodes.length; k++) for (let i = 0; i < nodes.length; i++) if (matrix[i][k]) for (let j = 0; j < nodes.length; j++) {
      if (!work.take()) return partial({ pairs: pairs(), through: k }, "The transitive closure is incomplete; every returned pair is already justified.", proof);
      if (matrix[k][j] && !matrix[i][j]) {
        matrix[i][j] = true;
        proof.push({ from: nodes[i], to: nodes[j], via: nodes[k] });
      }
    }
    return result({ pairs: pairs(), reflexive: Boolean(input.reflexive) }, "The finite transitive closure is complete.", { evidence: proof });
  }, { nodes: ["a", "b", "c"], pairs: [{ from: "a", to: "b" }, { from: "b", to: "c" }] }),
  define2("relation.equivalence-classes", "relations", "Build the least equivalence classes generated by explicit equality pairs.", [field2("nodes", "Strings"), field2("pairs", "Records")], (input) => {
    const nodes = unique(strings2(input.nodes, "nodes", 2e3)), parent = new Map(nodes.map((n) => [n, n])), work = budget(input);
    requireValue(Array.isArray(input.pairs) && input.pairs.length <= 1e4, "pairs must be a bounded list");
    function find(x) {
      let node = x;
      while (parent.get(node) !== node) node = parent.get(node);
      return node;
    }
    const classes = () => {
      const groups = /* @__PURE__ */ new Map();
      for (const node of nodes) {
        const key = find(node);
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(node);
      }
      return [...groups.values()];
    };
    for (let i = 0; i < input.pairs.length; i++) {
      const pair = input.pairs[i];
      requireValue(isRecord(pair) && parent.has(pair.left) && parent.has(pair.right), "Each equality must name declared nodes");
      if (!work.take()) return partial({ classes: classes(), processedPairs: i }, "Equivalence closure is incomplete; classes may still merge.");
      parent.set(find(pair.left), find(pair.right));
    }
    return result({ classes: classes() }, "These classes are the reflexive, symmetric and transitive closure of the declared equalities.");
  }, { nodes: ["a", "b", "c", "d"], pairs: [{ left: "a", right: "b" }, { left: "b", right: "c" }] }),
  define2("interval.normalize", "intervals", "Normalize half-open intervals into a sorted disjoint union.", [field2("windows", "Records")], (input) => {
    const data2 = normalizeIntervals(input.windows);
    return result(data2, "The interval union has total length " + data2.length + ".");
  }, { windows: [{ start: 10, end: 30 }, { start: 0, end: 15 }, { start: 50, end: 60 }], duration: 20 }, { semantics: "Intervals are half-open in one declared numeric unit. Adjacent intervals merge; empty intervals contribute no length." }),
  define2("interval.intersection", "intervals", "Intersect two finite unions of half-open intervals.", [field2("left", "Records"), field2("right", "Records")], (input) => {
    const left = normalizeIntervals(input.left).windows, right = normalizeIntervals(input.right).windows, windows = [], work = budget(input);
    let a = 0, b = 0;
    while (a < left.length && b < right.length) {
      if (!work.take()) return partial({ windows, leftCursor: a, rightCursor: b }, "Interval intersection is incomplete.");
      const start2 = Math.max(left[a].start, right[b].start), end = Math.min(left[a].end, right[b].end);
      if (start2 < end) windows.push({ start: start2, end });
      if (left[a].end < right[b].end) a++;
      else b++;
    }
    const value = normalizeIntervals(windows);
    return result(value, "The intersection has total length " + value.length + ".");
  }, { left: [{ start: 0, end: 20 }, { start: 40, end: 60 }], right: [{ start: 10, end: 50 }] }),
  define2("interval.earliest-fit", "intervals", "Find the earliest continuous interval of a requested length after an optional lower bound.", [field2("windows", "Records"), field2("duration", "number"), field2("after", "number", false)], (input, context) => {
    requireValue(Number.isFinite(input.duration) && input.duration > 0, "duration must be positive and finite");
    requireValue(input.after === void 0 || Number.isFinite(input.after), "after must be finite");
    const data2 = context.evidence.normalized, work = budget(input);
    for (const window of data2.windows) {
      if (!work.take()) return partial({ examined: work.work, found: "unknown" }, "The earliest-fit scan is incomplete.");
      const start2 = Math.max(window.start, input.after ?? window.start), end = start2 + input.duration;
      requireValue(Number.isFinite(end), "Interval endpoint overflow");
      if (end <= window.end) return result({ found: true, start: start2, end, duration: input.duration }, "The earliest fitting interval is [" + start2 + ", " + end + ").");
    }
    return result({ found: false, duration: input.duration }, "No continuous supplied interval fits the requested duration.", { status: "not-found" });
  }, { windows: [{ start: 10, end: 30 }, { start: 0, end: 15 }, { start: 50, end: 60 }], duration: 20 }, { dependencies: [{ tool: "interval.normalize", as: "normalized" }] }),
  define2("combinatorics.matching", "combinatorics", "Find a maximum bipartite matching using augmenting paths.", [field2("left", "Strings"), field2("right", "Strings"), field2("edges", "Records")], (input) => {
    const left = unique(strings2(input.left, "left", 200)), right = new Set(strings2(input.right, "right", 200)), adj = new Map(left.map((x) => [x, []]));
    requireValue(Array.isArray(input.edges) && input.edges.length <= 1e4, "edges must be a bounded list");
    for (const edge of input.edges) {
      requireValue(isRecord(edge) && adj.has(edge.left) && right.has(edge.right), "A matching edge must name declared endpoints");
      adj.get(edge.left).push(edge.right);
    }
    const owner = /* @__PURE__ */ new Map(), work = budget(input);
    let cut = false;
    function augment(node, seen) {
      for (const target of adj.get(node)) {
        if (!work.take()) {
          cut = true;
          return false;
        }
        if (seen.has(target)) continue;
        seen.add(target);
        const prior = owner.get(target);
        if (prior === void 0 || augment(prior, seen)) {
          owner.set(target, node);
          return true;
        }
        if (cut) return false;
      }
      return false;
    }
    for (const node of left) {
      augment(node, /* @__PURE__ */ new Set());
      if (cut) break;
    }
    const matching = [...owner].map(([right2, left2]) => ({ left: left2, right: right2 })), value = { matching, cardinality: matching.length, coversLeft: matching.length === left.length };
    return cut ? partial(value, "The returned matching is valid but maximum cardinality is not established.", matching) : result(value, "The maximum matching contains " + matching.length + " pairs.", { evidence: matching });
  }, { left: ["a", "b", "c"], right: ["x", "y", "z"], edges: [{ left: "a", right: "x" }, { left: "a", right: "y" }, { left: "b", right: "x" }, { left: "c", right: "z" }] })
];

// tools/default/reasoning-decision.mjs
function distribution(values, name2) {
  requireValue(isRecord(values) && Object.keys(values).length > 0 && Object.keys(values).length <= 1e3, name2 + " must be a nonempty probability record");
  const entries = Object.entries(values);
  requireValue(entries.every(([, p]) => Number.isFinite(p) && p >= 0 && p <= 1), "Probabilities must lie in0..1");
  requireValue(Math.abs(entries.reduce((sum, [, p]) => sum + p, 0) - 1) <= 1e-9, "Probabilities must sum to one");
  return entries;
}
var entropy = (probabilities) => Math.max(0, -probabilities.reduce((sum, p) => sum + (p ? p * Math.log2(p) : 0), 0));
var bayesSample = { prior: { rain: 0.3, sprinkler: 0.7 }, likelihood: { rain: 0.9, sprinkler: 0.2 }, actions: [{ name: "umbrella", utilities: { rain: 8, sprinkler: 1 } }, { name: "none", utilities: { rain: -10, sprinkler: 5 } }] };
var decisionTools = [
  define2("probability.bayes", "probability", "Condition an explicit finite prior on an explicitly supplied observation likelihood.", [field2("prior", "Record"), field2("likelihood", "Record")], (input) => {
    const prior = distribution(input.prior, "prior");
    requireValue(isRecord(input.likelihood) && prior.every(([h]) => Object.hasOwn(input.likelihood, h) && Number.isFinite(input.likelihood[h]) && input.likelihood[h] >= 0 && input.likelihood[h] <= 1), "Each hypothesis needs a likelihood in0..1");
    const evidenceProbability = prior.reduce((sum, [h, p]) => sum + p * input.likelihood[h], 0);
    requireValue(evidenceProbability > 0, "Cannot condition on a zero-probability observation");
    const posterior = Object.fromEntries(prior.map(([h, p]) => [h, p * input.likelihood[h] / evidenceProbability]));
    return result({ posterior, evidenceProbability }, "The posterior follows from the supplied prior and likelihoods; their empirical calibration is assumed.");
  }, bayesSample),
  define2("probability.entropy", "probability", "Compute Shannon entropy of an explicit normalized finite distribution.", [field2("probabilities", "Numbers")], (input) => {
    const probabilities = numbers(input.probabilities, "probabilities", 1e3);
    requireValue(probabilities.length && probabilities.every((p) => p >= 0 && p <= 1) && Math.abs(probabilities.reduce((a, b) => a + b, 0) - 1) <= 1e-9, "Probabilities must be normalized and nonnegative");
    const bits = entropy(probabilities);
    return result({ bits, outcomes: probabilities.length }, "The distribution entropy is " + bits + " bits.");
  }, { probabilities: [0.25, 0.25, 0.5] }),
  define2("decision.expected-utility", "decision", "Rank actions by expected utility after an explicit Bayesian update.", [field2("prior", "Record"), field2("likelihood", "Record"), field2("actions", "Records")], (input, context) => {
    const posterior = distribution(context.evidence.bayes.posterior, "posterior");
    requireValue(Array.isArray(input.actions) && input.actions.length > 0 && input.actions.length <= 1e3, "actions must be nonempty and bounded");
    const names = /* @__PURE__ */ new Set(), work = budget(input), ranked = [];
    for (const action of input.actions) {
      requireValue(isRecord(action) && typeof action.name === "string" && !names.has(action.name) && isRecord(action.utilities), "Each action needs a unique name and utility record");
      names.add(action.name);
      if (!work.take(posterior.length)) return partial({ ranked, examined: ranked.length }, "The action ranking is incomplete.", [], "candidate");
      let expectedUtility = 0;
      for (const [h, p] of posterior) {
        requireValue(Object.hasOwn(action.utilities, h) && Number.isFinite(action.utilities[h]), "Each action needs a finite utility in every state");
        expectedUtility += p * action.utilities[h];
      }
      requireValue(Number.isFinite(expectedUtility), "Expected utility overflow");
      ranked.push({ action: action.name, expectedUtility });
    }
    ranked.sort((a, b) => b.expectedUtility - a.expectedUtility || a.action.localeCompare(b.action));
    return result({ ranked, best: ranked[0].action }, "The highest expected utility is achieved by " + ranked[0].action + " under the supplied model.", { epistemic: "candidate" });
  }, bayesSample, { dependencies: [{ tool: "probability.bayes", as: "bayes" }], semantics: "A recommendation relative to declared numerical utilities and posterior, not a universal or moral preference." }),
  define2("decision.pareto", "decision", "Find nondominated alternatives under explicitly directed numerical criteria.", [field2("actions", "Records"), field2("criteria", "Records")], (input) => {
    requireValue(Array.isArray(input.criteria) && input.criteria.length > 0 && input.criteria.length <= 32 && input.criteria.every((c) => isRecord(c) && typeof c.name === "string" && ["min", "max"].includes(c.direction)), "Use1..32 named min/max criteria");
    requireValue(unique(input.criteria.map((c) => c.name)).length === input.criteria.length, "Criteria must have unique names");
    requireValue(Array.isArray(input.actions) && input.actions.length > 0 && input.actions.length <= 500, "Use1..500 actions");
    const actions = input.actions;
    requireValue(actions.every((a) => isRecord(a) && typeof a.name === "string" && isRecord(a.scores) && input.criteria.every((c) => Number.isFinite(a.scores[c.name]))), "Every action needs finite criterion scores");
    requireValue(unique(actions.map((a) => a.name)).length === actions.length, "Actions need unique names");
    const work = budget(input), eliminated = [], dominates = (a, b) => input.criteria.every((c) => c.direction === "max" ? a.scores[c.name] >= b.scores[c.name] : a.scores[c.name] <= b.scores[c.name]) && input.criteria.some((c) => a.scores[c.name] !== b.scores[c.name]);
    for (const a of actions) for (const b of actions) if (a !== b) {
      if (!work.take(input.criteria.length)) return partial({ eliminated, remainingCandidates: actions.filter((x) => !eliminated.some((e) => e.action === x.name)).map((x) => x.name) }, "Pareto comparison is incomplete; only reported eliminations are proved.", eliminated);
      if (dominates(b, a)) {
        eliminated.push({ action: a.name, dominatedBy: b.name });
        break;
      }
    }
    const frontier = actions.filter((x) => !eliminated.some((e) => e.action === x.name)).map((x) => x.name);
    return result({ frontier, eliminated }, "There are " + frontier.length + " nondominated alternatives.", { evidence: eliminated });
  }, { actions: [{ name: "cheap", scores: { cost: 3, quality: 5 } }, { name: "best", scores: { cost: 5, quality: 9 } }, { name: "poor", scores: { cost: 6, quality: 4 } }], criteria: [{ name: "cost", direction: "min" }, { name: "quality", direction: "max" }] }),
  define2("decision.minimax", "decision", "Choose a maximin action against a finite set of adversarial outcomes.", [field2("actions", "Records")], (input) => {
    requireValue(Array.isArray(input.actions) && input.actions.length > 0 && input.actions.length <= 1e3, "Use a finite nonempty action list");
    const work = budget(input), ranked = [];
    let width = null;
    for (const action of input.actions) {
      requireValue(isRecord(action) && typeof action.name === "string", "Every action needs a name");
      const payoffs = numbers(action.payoffs, "payoffs", 1e3);
      requireValue(payoffs.length > 0 && (width === null || payoffs.length === width), "Every action needs the same nonempty payoff dimensions");
      width = payoffs.length;
      if (!work.take(width)) return partial({ ranked }, "The maximin comparison is incomplete.", [], "candidate");
      ranked.push({ action: action.name, worstCase: Math.min(...payoffs), bestCase: Math.max(...payoffs) });
    }
    requireValue(unique(ranked.map((r) => r.action)).length === ranked.length, "Action names must be unique");
    ranked.sort((a, b) => b.worstCase - a.worstCase || a.action.localeCompare(b.action));
    return result({ ranked, selected: ranked[0].action }, "The maximin rule selects " + ranked[0].action + ".", { epistemic: "candidate" });
  }, { actions: [{ name: "safe", payoffs: [2, 3] }, { name: "risky", payoffs: [-5, 20] }] }),
  define2("decision.set-cover", "heuristic", "Construct a greedy weighted cover of explicitly listed requirements.", [field2("universe", "Strings"), field2("sets", "Records")], (input) => {
    const universe = new Set(strings2(input.universe, "universe", 2e3));
    requireValue(Array.isArray(input.sets) && input.sets.length <= 1e3, "sets must be bounded");
    const sets = input.sets.map((s) => {
      requireValue(isRecord(s) && typeof s.id === "string" && Number.isFinite(s.cost) && s.cost >= 0, "Each set needs an ID and nonnegative cost");
      return { id: s.id, cost: s.cost, elements: unique(strings2(s.elements, "elements", 2e3)).filter((x) => universe.has(x)) };
    });
    requireValue(unique(sets.map((s) => s.id)).length === sets.length, "Set IDs must be unique");
    const uncovered = new Set(universe), chosen = [], used = /* @__PURE__ */ new Set(), work = budget(input);
    let totalCost = 0;
    while (uncovered.size) {
      let best = null, bestRatio = -1, cover = [];
      for (const set of sets) if (!used.has(set.id)) {
        if (!work.take(1 + set.elements.length)) return partial({ chosen, uncovered: [...uncovered], totalCost }, "The cover construction is incomplete.", chosen, "candidate");
        const adds = set.elements.filter((x) => uncovered.has(x)), ratio = adds.length ? set.cost === 0 ? Infinity : adds.length / set.cost : -1;
        if (ratio > bestRatio) {
          best = set;
          bestRatio = ratio;
          cover = adds;
        }
      }
      if (!best || !cover.length) return result({ chosen, uncovered: [...uncovered], totalCost, covered: false }, "The declared sets cannot cover all requirements.", { status: "not-found", epistemic: "candidate", evidence: chosen });
      used.add(best.id);
      cover.forEach((x) => uncovered.delete(x));
      totalCost += best.cost;
      requireValue(Number.isFinite(totalCost), "Cover cost overflow");
      chosen.push({ id: best.id, cost: best.cost, covers: cover });
    }
    return result({ chosen, uncovered: [], totalCost, covered: true, optimality: "not-established" }, "The greedy cover satisfies every requirement; minimum cost is not established.", { epistemic: "candidate", evidence: chosen });
  }, { universe: ["a", "b", "c"], sets: [{ id: "ab", cost: 2, elements: ["a", "b"] }, { id: "bc", cost: 3, elements: ["b", "c"] }, { id: "c", cost: 1, elements: ["c"] }] }),
  define2("decision.information-gain", "decision", "Rank finite diagnostic questions by expected entropy reduction under declared likelihoods.", [field2("prior", "Record"), field2("tests", "Records")], (input) => {
    const prior = distribution(input.prior, "prior"), priorEntropy = entropy(prior.map(([, p]) => p));
    requireValue(Array.isArray(input.tests) && input.tests.length > 0 && input.tests.length <= 100, "tests must contain1..100 records");
    const work = budget(input), ranked = [];
    for (const test of input.tests) {
      requireValue(isRecord(test) && typeof test.name === "string" && isRecord(test.likelihoods), "Each test needs a name and outcome-likelihood table");
      const outcomes = Object.entries(test.likelihoods);
      requireValue(outcomes.length > 0 && outcomes.length <= 100, "Each test needs1..100 outcomes");
      for (const [hypothesis] of prior) {
        let sum = 0;
        for (const [, likelihood] of outcomes) {
          requireValue(isRecord(likelihood) && Object.hasOwn(likelihood, hypothesis) && Number.isFinite(likelihood[hypothesis]) && likelihood[hypothesis] >= 0 && likelihood[hypothesis] <= 1, "Every outcome needs a likelihood for each hypothesis");
          sum += likelihood[hypothesis];
        }
        requireValue(Math.abs(sum - 1) <= 1e-9, "Outcome likelihoods must sum to one for each hypothesis");
      }
      let expectedEntropy = 0;
      const partitions = [];
      for (const [outcome, likelihood] of outcomes) {
        if (!work.take(prior.length)) return partial({ ranked, priorEntropy }, "Information-gain ranking is incomplete.", [], "candidate");
        const probability = prior.reduce((sum, [h, p]) => sum + p * likelihood[h], 0);
        if (!probability) {
          partitions.push({ outcome, probability, entropy: 0 });
          continue;
        }
        const after = entropy(prior.map(([h, p]) => p * likelihood[h] / probability));
        expectedEntropy += probability * after;
        partitions.push({ outcome, probability, entropy: after });
      }
      ranked.push({ test: test.name, gainBits: Math.max(0, priorEntropy - expectedEntropy), expectedEntropy, outcomes: partitions });
    }
    requireValue(unique(ranked.map((r) => r.test)).length === ranked.length, "Test names must be unique");
    ranked.sort((a, b) => b.gainBits - a.gainBits || a.test.localeCompare(b.test));
    return result({ priorEntropy, ranked, selected: ranked[0].test }, "The declared observation model gives greatest expected information gain to " + ranked[0].test + ".", { epistemic: "candidate" });
  }, { prior: { rain: 0.5, sprinkler: 0.5 }, tests: [{ name: "check-rain", likelihoods: { yes: { rain: 1, sprinkler: 0 }, no: { rain: 0, sprinkler: 1 } } }, { name: "coin", likelihoods: { yes: { rain: 0.5, sprinkler: 0.5 }, no: { rain: 0.5, sprinkler: 0.5 } } }] })
];

// tools/default/reasoning.mjs
var reasoningTools = [...logicTools, ...inductionTools, ...graphTools, ...cspTools, ...mathTools, ...collectionTools, ...decisionTools];
if (reasoningTools.length !== 60 || new Set(reasoningTools.map((t) => t.name)).size !== 60) throw Error("The default reasoning library must contain exactly60 distinct operators");
var reasoningToolByName = new Map(reasoningTools.map((tool) => [tool.name, tool]));

// tools/default/semantic-tool.mjs
var statuses = /* @__PURE__ */ new Set(["ok", "partial", "invalid", "not-found"]);
var epistemic = /* @__PURE__ */ new Set(["entailed", "hypothesis", "candidate", "observed", "summary"]);
function semanticTool(definition2) {
  if (definition2.resultMode === "sop") return definition2;
  const evaluate = definition2.run;
  return {
    ...definition2,
    resultMode: "sop",
    async run(input, context = {}) {
      const { catalog, toolName = this.name, operationId } = context;
      const output = await evaluate(input, context);
      if (!output || !statuses.has(output.status) || output.complete !== (output.status === "ok") || !epistemic.has(output.epistemic) || !isRecord(output.value) || !Array.isArray(output.evidence) || typeof output.summary !== "string") throw Error("Tool " + toolName + " returned invalid internal result data");
      const receipt = {
        concept: "cognition-result",
        tool: toolName,
        input,
        status: output.status,
        complete: output.complete,
        usable: output.status === "ok" || output.status === "partial",
        epistemic: output.epistemic,
        value: output.value,
        evidence: output.evidence,
        summary: output.summary
      };
      const domain = output.facts ?? [];
      return makeSemanticToolObservation({
        operation: operationId,
        tool: toolName,
        outcome: output.status,
        catalog,
        facts: [receipt, ...domain],
        coverage: output.coverage
      });
    }
  };
}

// tools/default/guidance.mjs
var copy = (value) => structuredClone(value);
var field3 = (name2, datatype, required = true) => ({ name: name2, datatype, required });
var answer = (value, summary, { status = "ok", complete = true, epistemic: epistemic2 = "candidate", evidence = [] } = {}) => ({ status, complete, epistemic: epistemic2, value, evidence, summary });
var invalid = (message) => answer({ reason: message }, "The input is invalid: " + message, { status: "invalid", complete: false });
var finite = (n) => typeof n === "number" && Number.isFinite(n);
var record2 = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
var cap = (n, fallback, max = 1e5) => Number.isSafeInteger(n ?? fallback) && (n ?? fallback) > 0 && (n ?? fallback) <= max ? n ?? fallback : null;
var equal = (a, b) => stableKey(a) === stableKey(b);
var matches2 = (pattern, fact) => record2(pattern) && record2(fact) && Object.entries(pattern).every(([key, value]) => Object.hasOwn(fact, key) && equal(value, fact[key]));
var entropy2 = (weights) => {
  const total = weights.reduce((s, x) => s + x, 0);
  return total ? weights.reduce((s, x) => x ? s - x / total * Math.log2(x / total) : s, 0) : 0;
};
var define3 = (name2, family, description, inputFields, run, sample4, extra = {}) => ({ name: name2, family, description, inputFields, run, sample: { input: sample4 }, kind: "pure", semantics: description, limits: "Finite input, explicit work caps; heuristic scores are not truth or completeness certificates.", ...extra });
function goalGap(input) {
  if (!Array.isArray(input.goals) || !Array.isArray(input.facts) || input.goals.length > 1e4 || input.facts.length > 1e4) return invalid("goals and facts must be bounded record lists");
  const supported = [], missing = [];
  for (const [index, goal] of input.goals.entries()) {
    if (!record2(goal)) return invalid("each goal must be a record");
    const support = input.facts.findIndex((f) => matches2(goal, f));
    (support < 0 ? missing : supported).push({ index, goal, ...support >= 0 ? { support } : {} });
  }
  return answer({ supported, missing, missingCount: missing.length }, missing.length + " of " + input.goals.length + " requested patterns lack a match in the supplied evidence.", { epistemic: "observed", evidence: supported.map((x) => ({ goal: x.index, fact: x.support })) });
}
function backwardRelevance(input) {
  const limit = cap(input.maxNodes, 1e3, 1e5);
  if (typeof input.goal !== "string" || !Array.isArray(input.rules) || !Array.isArray(input.facts) || !limit || input.rules.length > 1e5 || input.facts.length > 1e5) return invalid("a goal, bounded Horn rules, facts and positive maxNodes are required");
  const byHead = /* @__PURE__ */ new Map();
  for (const [index, rule] of input.rules.entries()) {
    if (!record2(rule) || typeof rule.head !== "string" || !Array.isArray(rule.body) || rule.body.some((x) => typeof x !== "string")) return invalid("each Horn rule needs head and string body");
    const rows = byHead.get(rule.head) ?? [];
    rows.push({ ...rule, id: rule.id ?? "rule_" + index });
    byHead.set(rule.head, rows);
  }
  const pending = [input.goal], seen = /* @__PURE__ */ new Set(), ruleIds = /* @__PURE__ */ new Set();
  let examined = 0;
  while (pending.length && examined < limit) {
    const atom2 = pending.pop();
    if (seen.has(atom2)) continue;
    seen.add(atom2);
    examined++;
    for (const rule of byHead.get(atom2) ?? []) {
      ruleIds.add(rule.id);
      for (const parent of rule.body) if (!seen.has(parent)) pending.push(parent);
    }
  }
  const facts = input.facts.filter((x) => seen.has(x)), complete = !pending.length;
  return answer({ atoms: [...seen].sort(), facts, rules: [...ruleIds].sort(), frontier: pending, examined }, "The backward slice contains " + facts.length + " supplied facts and " + ruleIds.size + " rules." + (complete ? "" : " The slice budget was reached."), { status: complete ? "ok" : "partial", complete, epistemic: "candidate" });
}
function rankObligations(input) {
  if (!Array.isArray(input.obligations) || input.obligations.length > 1e4) return invalid("obligations must be a bounded list");
  const ranked = [];
  for (const [at, item] of input.obligations.entries()) {
    if (!record2(item) || typeof item.id !== "string" || !finite(item.cost) || item.cost <= 0 || !finite(item.expectedGain) || item.expectedGain < 0) return invalid("each obligation needs id, positive cost and nonnegative expectedGain");
    const blockers = item.blockers ?? 0, risk = item.risk ?? 0;
    if (!finite(blockers) || blockers < 0 || !finite(risk) || risk < 0) return invalid("blockers and risk must be nonnegative");
    ranked.push({ ...copy(item), score: item.expectedGain / (item.cost * (1 + blockers + risk)), order: at });
  }
  ranked.sort((a, b) => b.score - a.score || a.order - b.order);
  return answer({ ranked, criterion: "expectedGain / (cost * (1 + blockers + risk))" }, "The obligations are ordered by the declared gain, cost, blockers and risk.");
}
function informationGain(input) {
  if (!Array.isArray(input.hypotheses) || !Array.isArray(input.questions) || input.hypotheses.length > 1e4 || input.questions.length > 1e3) return invalid("bounded hypotheses and questions are required");
  const weights = /* @__PURE__ */ new Map();
  for (const h of input.hypotheses) {
    if (!record2(h) || typeof h.id !== "string" || weights.has(h.id) || !finite(h.weight) || h.weight < 0) return invalid("hypotheses need distinct IDs and nonnegative weights");
    weights.set(h.id, h.weight);
  }
  const total = [...weights.values()].reduce((a, b) => a + b, 0);
  if (!finite(total) || total <= 0) return invalid("the hypotheses need finite positive total weight");
  const before = entropy2([...weights.values()]), ranked = [], questionIds = /* @__PURE__ */ new Set();
  for (const q of input.questions) {
    if (!record2(q) || typeof q.id !== "string" || questionIds.has(q.id) || !Array.isArray(q.answers)) return invalid("each question needs a distinct id and answer partitions");
    questionIds.add(q.id);
    const seen = /* @__PURE__ */ new Set();
    let after = 0;
    for (const partition of q.answers) {
      if (!record2(partition) || !Array.isArray(partition.ids) || new Set(partition.ids).size !== partition.ids.length || partition.ids.some((id2) => !weights.has(id2) || seen.has(id2))) return invalid("answer partitions must be disjoint known IDs");
      partition.ids.forEach((id2) => seen.add(id2));
      const w = partition.ids.map((id2) => weights.get(id2));
      after += w.reduce((a, b) => a + b, 0) / total * entropy2(w);
    }
    if (seen.size !== weights.size) return invalid("answer partitions must cover all hypotheses");
    const cost = q.cost ?? 1;
    if (!finite(cost) || cost <= 0) return invalid("question cost must be positive");
    const gainBits = before - after, score = gainBits / cost;
    if (!finite(gainBits) || !finite(score)) return invalid("information gain and gain per cost must remain finite");
    ranked.push({ id: q.id, gainBits, cost, score });
  }
  ranked.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
  return answer({ beforeBits: before, ranked }, ranked.length ? "The highest expected information gain per cost is question " + ranked[0].id + "." : "No question was supplied.", { epistemic: "entailed" });
}
function graphModel(input) {
  if (!Array.isArray(input.nodes) || input.nodes.length > 1e4 || new Set(input.nodes).size !== input.nodes.length || input.nodes.some((x) => typeof x !== "string") || !Array.isArray(input.edges) || input.edges.length > 1e5) throw Error("bounded distinct string nodes and edges are required");
  const nodes = new Set(input.nodes), adj = new Map(input.nodes.map((n) => [n, []])), edgeMap = /* @__PURE__ */ new Map(), edgeRows = /* @__PURE__ */ new Map();
  if (!nodes.has(input.start) || !nodes.has(input.goal)) throw Error("start and goal must be declared nodes");
  for (const edge of input.edges) {
    const cost = edge.cost ?? 1;
    if (!nodes.has(edge.from) || !nodes.has(edge.to) || !finite(cost) || cost < 0) throw Error("each edge needs declared endpoints and a nonnegative finite cost");
    const key = stableKey([edge.from, edge.to]), prior = edgeRows.get(key);
    if (prior) prior.cost = Math.min(cost, prior.cost);
    else {
      const row = { to: edge.to, cost };
      edgeRows.set(key, row);
      adj.get(edge.from).push(row);
    }
    edgeMap.set(key, edgeRows.get(key).cost);
  }
  const signature = stableKey([input.nodes, input.edges, input.start, input.goal]);
  return { nodes, adj, edgeMap, signature };
}
function validPath(path, model, start2, end) {
  if (!Array.isArray(path) || !path.length || path[0] !== start2 || path.at(-1) !== end || path.length > 10001) return null;
  let cost = 0;
  for (let i = 1; i < path.length; i++) {
    const edge = model.edgeMap.get(stableKey([path[i - 1], path[i]]));
    if (edge === void 0) return null;
    cost += edge;
  }
  return Number.isFinite(cost) ? cost : null;
}
function frontierStep(input, context = {}) {
  try {
    const model = graphModel(input), limit = cap(input.expansions, 32, 1e5), maxFrontier = cap(input.maxFrontier, 1e4, 1e5);
    if (!limit || !maxFrontier) return invalid("expansions and maxFrontier must be positive bounded integers");
    const timeMs = input.timeMs ?? 1e3, weight = input.weight ?? 1, heuristic = input.heuristic ?? {};
    if (!finite(timeMs) || timeMs < 0 || !finite(weight) || weight < 0 || !record2(heuristic) || Object.values(heuristic).some((x) => !finite(x) || x < 0)) return invalid("time, weight and heuristic estimates must be finite and nonnegative");
    const now = context.monotonicClock ?? (() => globalThis.performance?.now() ?? Date.now()), started = now();
    const prior = input.frontier;
    let sequence = 0, totalExpanded = 0, discarded = 0;
    const best = /* @__PURE__ */ new Map(), queue = new PriorityQueue((a, b) => a.cost + weight * (heuristic[a.node] ?? 0) - (b.cost + weight * (heuristic[b.node] ?? 0)) || a.order - b.order);
    if (prior !== void 0) {
      if (!record2(prior) || prior.format !== 1 || prior.signature !== model.signature || !Array.isArray(prior.open) || !Array.isArray(prior.best) || prior.open.length > maxFrontier || prior.best.length > model.nodes.size || !Number.isSafeInteger(prior.expanded) || prior.expanded < 0) return invalid("the frontier does not match this problem or its budget");
      totalExpanded = prior.expanded;
      discarded = prior.discarded ?? 0;
      if (!Number.isSafeInteger(discarded) || discarded < 0) return invalid("invalid discarded frontier count");
      for (const row of prior.best) {
        if (!model.nodes.has(row.node) || !finite(row.cost) || row.cost < 0) return invalid("invalid retained best cost");
        best.set(row.node, row.cost);
      }
      for (const row of prior.open) {
        const cost = validPath(row.path, model, input.start, row.node);
        if (cost === null || cost !== row.cost) return invalid("a retained frontier path is not a valid witness");
        queue.push({ node: row.node, cost, path: [...row.path], order: sequence++ });
      }
    } else {
      best.set(input.start, 0);
      queue.push({ node: input.start, cost: 0, path: [input.start], order: sequence++ });
    }
    let expanded = 0, found = null, stopped = "work-budget";
    while (queue.size && expanded < limit) {
      if (now() - started >= timeMs) {
        stopped = "time-budget";
        break;
      }
      const current = queue.pop();
      if (current.cost > (best.get(current.node) ?? Infinity)) continue;
      if (current.node === input.goal) {
        found = current;
        break;
      }
      expanded++;
      totalExpanded++;
      for (const edge of model.adj.get(current.node)) {
        const cost = current.cost + edge.cost;
        if (!Number.isFinite(cost)) return invalid("path cost overflows finite arithmetic");
        if (cost >= (best.get(edge.to) ?? Infinity)) continue;
        if (queue.size >= maxFrontier) {
          discarded++;
          continue;
        }
        best.set(edge.to, cost);
        queue.push({ node: edge.to, cost, path: [...current.path, edge.to], order: sequence++ });
      }
    }
    const open = [];
    while (queue.size) open.push(queue.pop());
    const frontier = { format: 1, signature: model.signature, open: open.map(({ node, cost, path }) => ({ node, cost, path })), best: [...best].map(([node, cost]) => ({ node, cost })), expanded: totalExpanded, discarded };
    if (found) {
      const checked = validPath(found.path, model, input.start, input.goal);
      if (checked !== found.cost) throw Error("Path certificate failed");
      return answer({ solved: true, path: found.path, cost: found.cost, expanded, totalExpanded, frontier, optimal: false, exhaustive: false }, "A checked path reaches " + input.goal + " with cost " + found.cost + ".", { epistemic: "entailed", evidence: found.path.slice(1).map((node, i) => ({ from: found.path[i], to: node })) });
    }
    const canContinue = open.length > 0;
    return answer({ solved: false, path: [], expanded, totalExpanded, frontier, canContinue, reason: canContinue ? stopped : "frontier-exhausted", optimal: false, exhaustive: false }, "Expanded " + expanded + " " + (expanded === 1 ? "state" : "states") + " in this slice; " + open.length + " frontier " + (open.length === 1 ? "state remains" : "states remain") + ". The goal has not been established.", { status: canContinue ? "partial" : "not-found", complete: false, epistemic: "observed" });
  } catch (error2) {
    return invalid(error2.message);
  }
}
function assessProgress(input) {
  if (!record2(input.before) || !record2(input.after)) return invalid("before and after counters are required");
  const keys = ["proved", "eliminated", "expanded", "retrieved", "unresolved"], delta = {};
  for (const key of keys) {
    const a = input.before[key] ?? 0, b = input.after[key] ?? 0;
    if (!Number.isSafeInteger(a) || a < 0 || !Number.isSafeInteger(b) || b < 0) return invalid("progress counters must be nonnegative integers");
    delta[key] = b - a;
  }
  const useful = delta.proved > 0 || delta.eliminated > 0 || delta.expanded > 0 || delta.retrieved > 0 || delta.unresolved < 0;
  return answer({ delta, useful, goalEstablished: input.goalEstablished === true }, useful ? "The recorded work changed at least one progress measure." : "No measured progress occurred in this slice.", { epistemic: "observed" });
}
function chooseStrategy(input, context = {}) {
  const strategies = input.strategies ?? context.strategyKnowledge;
  if (!Array.isArray(strategies) || strategies.length > 1e3) return invalid("strategies must come from a bounded declared strategy table");
  const available = input.budget ?? Infinity;
  if (available !== Infinity && (!finite(available) || available < 0)) return invalid("budget must be nonnegative");
  const ranked = [];
  for (const item of strategies) {
    if (typeof item.name !== "string" || !finite(item.cost) || item.cost <= 0 || !finite(item.expectedGain) || item.expectedGain < 0) return invalid("each strategy needs name, cost and expectedGain");
    if (item.cost > available || item.enabled === false) continue;
    const applicability = item.for === void 0 || item.for === input.problemType;
    if (!applicability) continue;
    ranked.push({ name: item.name, score: item.expectedGain / item.cost, cost: item.cost, reason: item.reason ?? "declared gain per cost" });
  }
  ranked.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  return answer({ ranked, selected: ranked[0]?.name ?? null }, ranked.length ? "Try " + ranked[0].name + " under the declared cost model." : "No declared strategy fits the current budget.", { status: ranked.length ? "ok" : "not-found", complete: ranked.length > 0 });
}
function normalizeRankedPool(output, candidates, limit) {
  if (!record2(output) || !Array.isArray(output.candidates) || output.candidates.length > limit || !Number.isSafeInteger(output.examined) || output.examined < output.candidates.length || output.examined > candidates.length || typeof output.modelId !== "string" || !output.modelId.trim() || output.modelId.length > 256) throw TypeError("Invalid premise ranker result");
  const available = /* @__PURE__ */ new Map();
  for (const candidate of candidates) {
    const key = stableKey(candidate), entries = available.get(key) ?? [];
    if (!available.has(key)) available.set(key, entries);
    entries.push(candidate);
  }
  const ranked = output.candidates.map((entry, index) => {
    if (!record2(entry) || !record2(entry.candidate) || !finite(entry.score)) throw TypeError("Each proposed premise requires a finite score");
    const originals = available.get(stableKey(entry.candidate));
    if (!originals?.length) throw TypeError("The ranker proposed a premise outside the supplied pool");
    return { candidate: originals.pop(), score: entry.score, rank: index + 1 };
  });
  return { candidates: ranked, examined: output.examined, modelId: output.modelId };
}
async function intuition(input, context) {
  const ranker = context.intuitionRanker;
  if (!ranker && !context.intuitionModel) return invalid("a validated intuition model must be supplied by the host");
  if (!record2(input.goal) || !Array.isArray(input.candidates) || input.candidates.length > 1e4) return invalid("a goal and at most 10000 candidates are required");
  const limit = cap(input.limit, 16, 1e4);
  if (!limit) return invalid("limit must be positive");
  let ranked;
  if (ranker) {
    if (typeof ranker !== "function") return invalid("the host must supply a callable premise ranker");
    const { goal, candidates } = input;
    if (!candidates.every(record2)) return invalid("each premise candidate must be a record");
    try {
      context.signal?.throwIfAborted();
      const output = await ranker({ ...copy({ goal, candidates }), limit, signal: context.signal });
      context.signal?.throwIfAborted();
      ranked = normalizeRankedPool(output, candidates, limit);
    } catch (error2) {
      if (context.signal?.aborted) throw error2;
      return invalid(error2 instanceof Error ? error2.message : "Premise ranking failed");
    }
  } else {
    const { rankCandidates } = await import("./intuition-YFRLHZ27.mjs");
    ranked = rankCandidates({ goal: input.goal, candidates: input.candidates, model: context.intuitionModel, limit });
  }
  return answer({ ranked: ranked.candidates, examined: ranked.examined, modelId: ranked.modelId, retrievalComplete: false }, "Ranked " + ranked.examined + " retrieved candidates; " + ranked.candidates.length + " are proposed for symbolic checking.", { epistemic: "candidate" });
}
async function feedback(input, context) {
  if (!context.feedbackRecorder) return invalid("the host must supply a verified feedback recorder");
  if (typeof context.operationId !== "string") return invalid("an operation identity is required");
  const saved = await context.feedbackRecorder(input, { operationId: context.operationId });
  return answer(record2(saved) ? saved : { recorded: true }, "The feedback event was recorded for offline preparation.", { epistemic: "observed" });
}
function renderProgress(input, context) {
  const work = context.evidence?.search;
  if (!record2(work) || typeof work.solved !== "boolean") return invalid("a search observation is required");
  const summary = work.solved ? "A checked path is " + work.path.join(" \u2192 ") + ", with cost " + work.cost + "." : "The goal is not established. I expanded " + work.totalExpanded + " " + (work.totalExpanded === 1 ? "state" : "states") + " and retained " + work.frontier.open.length + " frontier " + (work.frontier.open.length === 1 ? "state" : "states") + ". " + (work.canContinue ? "Reply: Continue." : "Please change the problem or supply another route.");
  return answer({ text: summary, goalEstablished: work.solved, continuationAvailable: !work.solved && work.canContinue === true, work: copy(work) }, summary, { epistemic: "summary" });
}
var graphSample = { nodes: ["a", "b", "c", "d"], edges: [{ from: "a", to: "b", cost: 1 }, { from: "b", to: "c", cost: 1 }, { from: "c", to: "d", cost: 1 }], start: "a", goal: "d", expansions: 1 };
var guidanceTools = [
  define3("guidance.goal-gap", "metareasoning", "Compare requested patterns with supplied evidence and retain exact witness indices.", [field3("goals", "Records"), field3("facts", "Records")], goalGap, { goals: [{ concept: "ready", name: "a" }, { concept: "ready", name: "b" }], facts: [{ concept: "ready", name: "a" }] }),
  define3("guidance.backward-relevance", "retrieval", "Compute a bounded backward Horn dependency slice; select candidate premises, not proved consequences.", [field3("goal", "string"), field3("facts", "Strings"), field3("rules", "Records"), field3("maxNodes", "integer", false)], backwardRelevance, { goal: "z", facts: ["a", "noise"], rules: [{ id: "r", head: "z", body: ["a"] }] }),
  define3("guidance.rank-obligations", "metareasoning", "Order subgoals by an explicit expected gain/cost heuristic with blockers and risk.", [field3("obligations", "Records")], rankObligations, { obligations: [{ id: "inspect", cost: 1, expectedGain: 2 }, { id: "expand", cost: 5, expectedGain: 1 }] }),
  define3("guidance.information-gain", "metareasoning", "Calculate entropy reduction of complete disjoint answer partitions of weighted hypotheses.", [field3("hypotheses", "Records"), field3("questions", "Records")], informationGain, { hypotheses: [{ id: "h1", weight: 1 }, { id: "h2", weight: 1 }], questions: [{ id: "check-a", answers: [{ value: "yes", ids: ["h1"] }, { value: "no", ids: ["h2"] }] }] }),
  define3("guidance.frontier-step", "search", "Perform a bounded best-first search slice and retain its frontier. Independently validate any returned path.", [field3("nodes", "Strings"), field3("edges", "Records"), field3("start", "string"), field3("goal", "string"), field3("frontier", "Record", false), field3("expansions", "integer", false), field3("maxFrontier", "integer", false), field3("heuristic", "Record", false), field3("weight", "number", false), field3("timeMs", "number", false)], frontierStep, { ...graphSample, expansions: 10 }),
  define3("guidance.progress-assess", "metareasoning", "Compare explicit progress counters without equating a heuristic improvement with task completion.", [field3("before", "Record"), field3("after", "Record"), field3("goalEstablished", "boolean", false)], assessProgress, { before: { expanded: 0, unresolved: 2 }, after: { expanded: 3, unresolved: 1 } }),
  define3("guidance.choose-strategy", "metareasoning", "Select an applicable declared strategy under a cost budget; report the heuristic used.", [field3("problemType", "string"), field3("strategies", "Records", false), field3("budget", "number", false)], chooseStrategy, { problemType: "proof", budget: 5, strategies: [{ name: "deduce", for: "proof", cost: 2, expectedGain: 4 }, { name: "ask", for: "proof", cost: 8, expectedGain: 4 }] }),
  define3("intuition-relevance", "retrieval", "Rerank a bounded candidate pool with the trained CPU neural model; return suggestions for formal checking.", [field3("goal", "Record"), field3("candidates", "Records"), field3("limit", "integer", false)], intuition, { goal: { concept: "route", start: "a", target: "c", entities: ["a", "c"] }, candidates: [{ id: "e1", concept: "edge", roles: { from: "a", to: "b", cost: 1 } }, { id: "e2", concept: "edge", roles: { from: "b", to: "c", cost: 1 } }, { id: "n1", concept: "color", roles: { entity: "a", value: "red" } }], limit: 2 }),
  define3("intuition.feedback-record", "learning", "Record an explicitly verified or unknown feedback event for offline training preparation.", [field3("event", "Record")], feedback, { event: { kind: "begin", episode: { id: "sample_episode", group: "sample", goal: { concept: "prove", target: "warm", known: [] }, candidates: [{ id: "f1", concept: "assertion", roles: { atom: "sensor" } }, { id: "r1", concept: "rule", roles: { body: ["sensor"], head: "warm" } }] } } }, { kind: "write" }),
  define3("answer.progress-cnl", "communication", "Render a search observation as an English answer or an explicit intermediate contribution.", [field3("nodes", "Strings"), field3("edges", "Records"), field3("start", "string"), field3("goal", "string"), field3("expansions", "integer", false), field3("frontier", "Record", false)], renderProgress, graphSample, { dependencies: [{ tool: "guidance.frontier-step", as: "search", allowPartial: true }] })
];

// tools/default/index.mjs
var defaultTools = Object.freeze([...reasoningTools, ...conversationTools, ...guidanceTools].map(semanticTool));
if (defaultTools.length !== 100 || new Set(defaultTools.map((tool) => tool.name)).size !== 100) throw Error("The default catalog must contain exactly 100 distinct tool definitions");
var defaultToolByName = new Map(defaultTools.map((tool) => [tool.name, tool]));

export {
  makeProgressText,
  parseToolObservation,
  inputBindings,
  actualNeeds,
  observationChecked,
  confirmedOriginalOutcome,
  compiledText,
  compileControls,
  applyControlPolicies,
  configureRequestProjection,
  isRecord,
  result,
  field2 as field,
  createConversationWorkspace,
  createConversationToolFixture,
  semanticTool,
  frontierStep,
  bindingSchemas,
  loadToolBindings,
  inspectToolBindings,
  createBoundInvoker,
  defaultToolSchemas,
  buildToolCatalog,
  registerToolDefinitions,
  workspaceRevisionText,
  cognitiveRequest,
  cognitiveResult,
  defaultTools,
  defaultToolByName
};
