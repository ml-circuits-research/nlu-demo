import {
  actualNeeds,
  applyControlPolicies,
  buildToolCatalog,
  cognitiveResult,
  compileControls,
  compiledText,
  configureRequestProjection,
  confirmedOriginalOutcome,
  createConversationWorkspace,
  defaultToolSchemas,
  defaultTools,
  frontierStep,
  inputBindings,
  makeProgressText,
  observationChecked,
  parseToolObservation,
  registerToolDefinitions,
  workspaceRevisionText
} from "./chunks/chunk-KGC6DJFZ.mjs";
import {
  lookupGoalPattern
} from "./chunks/chunk-Z3RPHW6P.mjs";
import {
  actionFingerprint,
  actionKey,
  applyToolAvailability,
  assessTool,
  catalogSchemas,
  compilePlanIntuition,
  createCoverageLedger,
  createQueryGuard,
  decodeInterchangeSop,
  encodeInterchangeSop,
  enumerateRetrievalFrontiers,
  guardsHold,
  instantiatePreparedCatalog,
  interchangeSchemaText,
  isNativeObservation,
  loadCatalog,
  makeNativeObservation,
  makeObservation,
  makeSemanticToolObservation,
  matchesDatatype,
  normalizeFact,
  parseContextDetailed,
  parseNativeFacts,
  parseNativeObservation,
  parseObservation,
  planInvestigation,
  planNext,
  prepareCatalog,
  projectSemanticContext,
  projectSemanticInfo,
  readZipFiles,
  relevantRetrievalPatterns,
  requiresNative,
  serializeNativeFacts,
  throwIfAborted,
  typesCompatible,
  validateCoverage,
  validateFact,
  withDeadline
} from "./chunks/chunk-G4HTLTWY.mjs";
import "./chunks/chunk-HX24CL76.mjs";
import {
  createEpisodeCollector
} from "./chunks/chunk-X5T5ZC5U.mjs";
import "./chunks/chunk-UXJTNZF7.mjs";
import {
  loadModel
} from "./chunks/chunk-JFA7USIQ.mjs";
import {
  PriorityQueue,
  checkSemanticGoal,
  createValueWriter,
  decodeValueReference,
  emitSemantic,
  freshen,
  isData,
  isGround,
  isRef,
  isVar,
  matchRecord,
  queriedTarget,
  semanticGoalSchema,
  stableKey,
  subst,
  unboxData,
  variantKey
} from "./chunks/chunk-S6W3QRNN.mjs";
import {
  parseSop,
  serializeCircuit,
  serializeWire,
  validateWires
} from "./chunks/chunk-3RFJ5VP2.mjs";

// lib/calls.mjs
var shape = (fields2) => ({ open: false, fields: Object.fromEntries(Object.entries(fields2).map(([key, type]) => [key, { type: type.replace(/\?$/, ""), required: !type.endsWith("?") }])) });
var runtimeSchemas = {
  "agent.plan": shape({ execution: "string", revision: "number", beliefRevision: "number", complete: "boolean", cost: "number", reason: "string" }),
  "agent.call": shape({ plan: "ref", tool: "string", contract: "string", ready: "boolean", selected: "boolean", operation: "string?", executable: "string?" }),
  "agent.argument": shape({ call: "ref", name: "string", value: "term" }),
  "agent.output": shape({ call: "ref", name: "string", datatype: "string" }),
  "agent.dependency": shape({ before: "ref", after: "ref" }),
  "agent.argv": shape({ call: "ref", order: "number", value: "term" }),
  "agent.event": shape({ order: "number", kind: "string", iteration: "number", operation: "string?", tool: "string?", outcome: "string?", detail: "string?", added: "number?", removed: "number?", beliefRevision: "number?" }),
  "agent.report": shape({ execution: "string", status: "string", steps: "number", plans: "number", observations: "number", beliefRevision: "number", detail: "string" })
};
var fail = (message) => {
  throw new TypeError(message);
};
var scalar = (value) => typeof value === "string" || typeof value === "boolean" || typeof value === "number" && Number.isFinite(value);
function decodeSelectedCall(text, catalog) {
  const parsed = parseSop(text), allWires = parsed.wires, wires = allWires.filter((wire) => !wire.type.startsWith("semantic-goal.")), literalWires = allWires.filter((wire) => wire.type.startsWith("semantic-goal.")), errors = validateWires(wires, runtimeSchemas);
  for (const wire of wires)
    for (const [key, value] of Object.entries(wire))
      if (Array.isArray(value))
        errors.push("@" + wire.id.$ref + ": repeated scalar field " + key);
  if (literalWires.length) {
    const lines = text.split(/\r?\n/), literalText = literalWires.map((wire) => lines[parsed.sourceLocations[wire.id.$ref] - 1]).join("\n"), checked = checkSemanticGoal(literalText, { mode: "context" });
    if (!checked.ok)
      errors.push("Invalid semantic-goal literal subgraph: " + checked.findings.map((f) => f.code).join(", "));
  }
  if (errors.length)
    fail(errors.join("; "));
  const byId = new Map(allWires.map((wire) => [wire.id.$ref, wire])), consumedLiterals = /* @__PURE__ */ new Set(), decodedValues = /* @__PURE__ */ new Map();
  function target(reference, type, label) {
    const wire = isRef(reference) ? byId.get(reference.$ref) : void 0;
    if (wire?.type !== type)
      fail(label + " must reference a local " + type);
    return wire;
  }
  const plans = wires.filter((wire) => wire.type === "agent.plan");
  if (plans.length !== 1)
    fail("An executable circuit requires exactly one agent.plan");
  const callRows = wires.filter((wire) => wire.type === "agent.call"), tools = /* @__PURE__ */ new Map();
  for (const call2 of callRows) {
    target(call2.plan, "agent.plan", "Call plan");
    const tool2 = catalog.toolById.get(call2.contract);
    if (!tool2 || tool2.name !== call2.tool)
      fail("Call tool and contract must match the catalog");
    if (call2.executable !== tool2.executable)
      fail("Call executable must match its contract");
    tools.set(call2.id.$ref, tool2);
  }
  const argumentRows = /* @__PURE__ */ new Map(), outputRows = /* @__PURE__ */ new Map(), argvRows = /* @__PURE__ */ new Map(), dependencies = [], futureUses = [];
  for (const wire of wires) {
    if (["agent.argument", "agent.output", "agent.argv"].includes(wire.type)) {
      const owner = target(wire.call, "agent.call", "Port owner"), tool2 = tools.get(owner.id.$ref);
      const collection = wire.type === "agent.argument" ? argumentRows : wire.type === "agent.output" ? outputRows : argvRows;
      const rows = collection.get(owner.id.$ref) ?? [];
      if (wire.type === "agent.argv") {
        if (!Number.isSafeInteger(wire.order) || wire.order < 1 || rows.some((row) => row.order === wire.order))
          fail("Argument token order must be positive and unique");
      } else {
        const ports = wire.type === "agent.argument" ? tool2.params : tool2.outputs, port = ports.find((port2) => port2.name === wire.name);
        if (!port || rows.some((row) => row.name === wire.name))
          fail("Undeclared or duplicate call port " + wire.name);
        if (wire.type === "agent.output" && wire.datatype !== port.datatype)
          fail("Output datatype must match its contract");
      }
      if (Object.hasOwn(wire, "value")) {
        let value = wire.value;
        if (isRef(value)) {
          const referenced = byId.get(value.$ref);
          if (!referenced)
            fail("Call value must reference a local agent.output or literal carrier");
          if (referenced.type === "agent.output") {
            const producer = target(referenced.call, "agent.call", "Output producer"), producerTool = tools.get(producer.id.$ref), output = producerTool.outputs.find((output2) => output2.name === referenced.name);
            if (!output || output.datatype !== referenced.datatype)
              fail("Future output does not match its producer contract");
            if (wire.type === "agent.argument") {
              const param = tool2.params.find((param2) => param2.name === wire.name);
              if (!typesCompatible([param.datatype, output.datatype], catalog.types))
                fail("Future output datatype is incompatible with its argument");
            }
            futureUses.push({ producer: producer.id.$ref, consumer: owner.id.$ref });
          } else {
            const decoded = decodeValueReference(value, byId, { used: consumedLiterals });
            if (!decoded.handled)
              fail("Call values can reference only literal carriers or future outputs");
            value = decoded.value;
          }
        } else if (!scalar(value) && value !== null && !isData(value))
          fail("Call values must be scalar literals, typed data or output references");
        if (wire.type === "agent.argument" && !isRef(value)) {
          const param = tool2.params.find((param2) => param2.name === wire.name);
          if (!matchesDatatype(value, param.datatype, tool2.types))
            fail("Invalid argument datatype for " + wire.name);
        }
        decodedValues.set(wire.id.$ref, value);
      }
      rows.push(wire);
      collection.set(owner.id.$ref, rows);
    } else if (wire.type === "agent.dependency") {
      const before = target(wire.before, "agent.call", "Dependency source"), after = target(wire.after, "agent.call", "Dependency target");
      if (before === after)
        fail("A call cannot depend on itself");
      dependencies.push(wire);
    }
  }
  const adjacency = new Map(callRows.map((row) => [row.id.$ref, /* @__PURE__ */ new Set()]));
  for (const dependency of dependencies) {
    const edges = adjacency.get(dependency.before.$ref);
    if (edges.has(dependency.after.$ref))
      fail("Duplicate call dependency");
    edges.add(dependency.after.$ref);
  }
  const active = /* @__PURE__ */ new Set(), finished = /* @__PURE__ */ new Set();
  function acyclic(id) {
    if (active.has(id))
      fail("Cyclic call dependencies");
    if (finished.has(id))
      return;
    active.add(id);
    for (const next of adjacency.get(id))
      acyclic(next);
    active.delete(id);
    finished.add(id);
  }
  callRows.forEach((row) => acyclic(row.id.$ref));
  function precedes(before, after, seen = /* @__PURE__ */ new Set()) {
    if (seen.has(before))
      return false;
    seen.add(before);
    for (const next of adjacency.get(before)) {
      if (next === after || precedes(next, after, seen))
        return true;
    }
    return false;
  }
  for (const use of futureUses)
    if (use.producer === use.consumer || !precedes(use.producer, use.consumer))
      fail("Future output requires a producer dependency");
  for (const wire of literalWires)
    if (!consumedLiterals.has(wire.id.$ref))
      fail("Unbound literal carrier in call circuit");
  const selected = callRows.filter((call2) => call2.selected);
  if (selected.length !== 1)
    fail("An executable circuit requires exactly one selected call");
  const call = selected[0], tool = tools.get(call.id.$ref);
  if (!call.ready)
    fail("The selected call must be ready");
  if (typeof call.operation !== "string" || !call.operation || /\s/u.test(call.operation))
    fail("The selected call requires a single-token operation identity");
  const supplied = /* @__PURE__ */ new Map();
  for (const row of argumentRows.get(call.id.$ref) ?? []) {
    const value = decodedValues.get(row.id.$ref);
    if (isRef(value) || isVar(value))
      fail("The selected call must have grounded arguments, not future outputs");
    const param = tool.params.find((param2) => param2.name === row.name);
    if (!matchesDatatype(value, param.datatype, tool.types))
      fail("Invalid argument datatype for " + row.name);
    supplied.set(row.name, value);
  }
  for (const param of tool.params) {
    if (!supplied.has(param.name) && Object.hasOwn(param, "default"))
      supplied.set(param.name, param.default);
    if (param.required && !supplied.has(param.name))
      fail("Missing required argument " + param.name);
  }
  if (dependencies.some((wire) => wire.after.$ref === call.id.$ref))
    fail("The selected call has an unresolved dependency");
  const args = Object.fromEntries(supplied), bindings = new Map(tool.params.filter((param) => supplied.has(param.name)).map((param) => [param.variable, supplied.get(param.name)]));
  const argv = tool.argv.map((template) => {
    const value = subst(template, bindings);
    if (!scalar(value))
      fail("Command argument template is not grounded");
    return String(value);
  });
  const declared = [...argvRows.get(call.id.$ref) ?? []].sort((a, b) => a.order - b.order);
  if (declared.length !== argv.length || declared.some((row, index) => {
    const value = decodedValues.get(row.id.$ref);
    return row.order !== index + 1 || !scalar(value) || String(value) !== argv[index];
  }))
    fail("Declared argv does not match the grounded tool template");
  return { tool, args, operation: call.operation, argv };
}

// lib/goals.mjs
var GoalError = class extends Error {
  constructor(status, message, issue) {
    super(message);
    this.status = status;
    if (issue) this.goalIssue = issue;
  }
};
var fail2 = (status, message, issue) => {
  throw new GoalError(status, message, issue);
};
function variables(x, out = /* @__PURE__ */ new Set()) {
  if (isData(x))
    return out;
  if (isVar(x))
    out.add(x.$var);
  else if (x && typeof x === "object")
    Object.values(x).forEach((v) => variables(v, out));
  return out;
}
function compileRequest(text, catalog) {
  const checked = checkSemanticGoal(text);
  if (!checked.ok)
    fail2("invalid_input", checked.findings.map((f) => f.code).join("; "), { kind: "invalid_schema", findings: checked.findings });
  const wires = parseSop(text).wires, byId = new Map(wires.map((w) => [w.id.$ref, w])), root = wires[0];
  const lexicalById = new Map(checked.wires.map((w) => [w.id, w]));
  if (root.type !== "semantic-goal.task")
    fail2("invalid_input", "The circuit root must be an executable task", { kind: "root_kind", wire: root.id.$ref, actual: root.type });
  for (const w of wires) {
    if (!["semantic-goal.task", "semantic-goal.query", "semantic-goal.info", "semantic-goal.attachment", "semantic-goal.preference"].includes(w.type))
      fail2("invalid_input", "Unsupported semantic-goal kind " + w.type);
    if (w.type === "semantic-goal.task") {
      const intent = catalog.intents.get(w.concept);
      if (!intent)
        fail2("no_capability", "No declared meaning for task " + w.concept, { kind: "unknown_intent", wire: w.id.$ref, concept: w.concept });
      if (w.agent !== "assistant")
        fail2("invalid_input", "Only tasks addressed to assistant are executable", { kind: "task_agent", wire: w.id.$ref, actual: w.agent });
      const used = variables(intent.wants), allowed = /* @__PURE__ */ new Set(["id", "type", "concept", "agent", "given", "depends", "inferred", ...used]);
      for (const key of Object.keys(w))
        if (!allowed.has(key))
          fail2("invalid_input", "Uninterpreted task role " + key, { kind: "uninterpreted_role", wire: w.id.$ref, concept: w.concept, role: key });
      for (const key of used)
        if (!Object.hasOwn(w, key))
          fail2("needs_input", "Missing task role " + key, { kind: "missing_role", wire: w.id.$ref, concept: w.concept, role: key });
    }
  }
  return { text, wires, byId, root, lexicalById };
}
function nextObjective(request, catalog, state, completedTasks = /* @__PURE__ */ new Set(), options = {}) {
  const resolving = /* @__PURE__ */ new Set(), resolved = /* @__PURE__ */ new Map(), taskStack = /* @__PURE__ */ new Set(), completed = [];
  const taskBindings = options.taskBindings ?? /* @__PURE__ */ new Map();
  if (!(taskBindings instanceof Map))
    fail2("invalid_input", "taskBindings must be a Map");
  const trace = new Map(request.wires.filter((w) => ["semantic-goal.task", "semantic-goal.query"].includes(w.type)).map((w) => [w.id.$ref, { source: w.id.$ref, kind: w.type.endsWith(".task") ? "task" : "query", concept: w.concept, state: "unexamined", support: [] }]));
  for (const wire of request.wires)
    if (wire.type === "semantic-goal.task")
      catalog.intents.get(wire.concept).wants.forEach((wanted, index) => trace.set(wire.id.$ref + ".want_" + (index + 1), { source: wire.id.$ref + ".want_" + (index + 1), kind: "want", concept: wanted.concept, parent: wire.id.$ref, relation: "want", state: "unbound", support: [] }));
  for (const wire of request.wires)
    if (trace.has(wire.id.$ref)) {
      for (const [role, value] of Object.entries(wire))
        if (role !== "id") {
          for (const item of Array.isArray(value) ? value : [value])
            if (isRef(item) && trace.has(item.$ref) && item.$ref !== request.root.id.$ref && !trace.get(item.$ref).parent)
              Object.assign(trace.get(item.$ref), { parent: wire.id.$ref, relation: role });
        }
    }
  const mark = (source, fields2) => Object.assign(trace.get(source), fields2);
  function queryReferences(value, out = /* @__PURE__ */ new Set(), seen = /* @__PURE__ */ new Set()) {
    if (Array.isArray(value)) {
      for (const item of value)
        queryReferences(item, out, seen);
      return out;
    }
    if (!isRef(value) || seen.has(value.$ref))
      return out;
    seen.add(value.$ref);
    const wire = request.byId.get(value.$ref);
    if (!wire || !["semantic-goal.query", "semantic-goal.info"].includes(wire.type))
      return out;
    if (wire.type === "semantic-goal.query")
      out.add(value.$ref);
    for (const [key, item] of Object.entries(wire))
      if (key !== "id")
        queryReferences(item, out, seen);
    return out;
  }
  function restoreQueries(binding) {
    for (const saved of binding.queries) {
      if (request.byId.get(saved.id)?.type !== "semantic-goal.query" || saved.answer?.ready !== true || !Array.isArray(saved.answer.support))
        fail2("invalid_input", "Invalid task query binding");
      const previous = resolved.get(saved.id);
      if (previous && stableKey(previous.value) !== stableKey(saved.answer.value))
        fail2("invalid_input", "Conflicting bound values for query @" + saved.id);
      const answer = structuredClone(saved.answer);
      answer.bindingSupport = [.../* @__PURE__ */ new Set([...answer.support, ...answer.bindingSupport ?? []])];
      answer.support = [];
      resolved.set(saved.id, answer);
      mark(saved.id, { ...structuredClone(saved.trace), state: "bound" });
    }
  }
  function resolveValue(value) {
    if (Array.isArray(value)) {
      const values = [], support = [], bindingSupport = [];
      for (const item of value) {
        const r = resolveValue(item);
        if (!r.ready)
          return r;
        values.push(r.value);
        support.push(...r.support);
        bindingSupport.push(...r.bindingSupport ?? []);
      }
      return { ready: true, value: values, support, bindingSupport };
    }
    if (!isRef(value))
      return { ready: true, value, support: [] };
    const wire = request.byId.get(value.$ref);
    if (!wire)
      fail2("invalid_input", "Missing referenced wire " + value.$ref);
    const decoded = decodeValueReference(value, request.byId);
    if (decoded.handled)
      return { ready: true, value: decoded.value, support: [] };
    if (wire.type === "semantic-goal.query")
      return resolveQuery(wire);
    if (wire.type === "semantic-goal.info") {
      const role = catalog.queryBindings.get(wire.concept);
      const values = projectSemanticInfo(Object.fromEntries(Object.entries(wire).filter(([key]) => !["id", "type"].includes(key))), catalog);
      if (!role || values[role] === void 0)
        fail2("needs_input", "No declared value role for info " + wire.concept);
      return resolveValue(values[role]);
    }
    fail2("invalid_input", "A task reference is not a scalar value");
  }
  function resolveQuery(wire) {
    if (!resolved.has(wire.id.$ref))
      mark(wire.id.$ref, { state: "unbound" });
    if (wire.polarity === "asked")
      fail2("needs_input", "Yes/no query with polarity=asked requires a declared Boolean interpretation policy");
    const id = wire.id.$ref;
    if (resolved.has(id))
      return resolved.get(id);
    if (resolving.has(id))
      fail2("invalid_input", "Cyclic query references");
    resolving.add(id);
    const asked = request.lexicalById.get(id).slots.filter((slot) => slot.key !== "polarity" && slot.kind === "atom" && slot.raw === "asked").map((slot) => slot.key), field = (key) => catalog.queryRoles?.get(wire.concept + "|" + key) ?? key, role = asked.length === 1 ? field(asked[0]) : asked.length === 0 ? catalog.queryBindings.get(wire.concept) : null;
    if (!role)
      fail2("needs_input", "A query needs one asked role or a declared query binding", { kind: "query_role", wire: id, concept: wire.concept, asked });
    const pattern = { concept: wire.concept, polarity: wire.polarity === "negative" ? "negative" : "positive" }, support = [], bindingSupport = [];
    for (const [key, value] of Object.entries(wire)) {
      if (["id", "type", "concept", "polarity"].includes(key) || asked.includes(key))
        continue;
      if (["given", "depends", "agent"].includes(key) && key !== "agent")
        fail2("invalid_input", "Unsupported query link " + key);
      const r = resolveValue(value);
      if (!r.ready) {
        resolving.delete(id);
        return r;
      }
      const target = field(key);
      if (Object.hasOwn(pattern, target) && stableKey(pattern[target]) !== stableKey(r.value))
        fail2("invalid_input", "Conflicting projected query fields");
      pattern[target] = r.value;
      support.push(...r.support);
      bindingSupport.push(...r.bindingSupport ?? []);
    }
    validateFact(pattern, catalog, { partial: true });
    const candidates = /* @__PURE__ */ new Map();
    for (const record3 of options.queryCandidates?.(pattern, wire) ?? state.candidates(pattern))
      if (record3.fact[role] !== void 0 && matchRecord(pattern, record3.fact, /* @__PURE__ */ new Map())) {
        const value = record3.fact[role], key = stableKey(value), existing = candidates.get(key);
        if (existing)
          existing.support.push(record3.id);
        else
          candidates.set(key, { value, support: [record3.id] });
      }
    resolving.delete(id);
    const guard = options.queryGuard?.({ wire, pattern, role, candidates, support });
    if (guard) {
      const answer = { ...guard, bindingSupport: [.../* @__PURE__ */ new Set([...bindingSupport, ...guard.bindingSupport ?? []])] };
      mark(id, { pattern, state: guard.ready ? "supported" : "missing", candidates: candidates.size, support: guard.support ?? [...support], ...guard.ready ? { value: guard.value } : {} });
      if (guard.ready)
        resolved.set(id, answer);
      return answer;
    }
    mark(id, { pattern, state: candidates.size > 1 ? "ambiguous" : candidates.size === 1 ? "supported" : "missing", candidates: candidates.size, support: [...support, ...[...candidates.values()].flatMap((c) => c.support)] });
    if (candidates.size > 1)
      fail2("needs_input", "Query @" + id + " has " + candidates.size + " different values", { kind: "ambiguous_query", wire: id, concept: wire.concept, role, semanticRole: asked[0] ?? role, pattern, candidates: [...candidates.values()].map((c) => ({ value: c.value, support: [...c.support] })) });
    if (candidates.size === 1) {
      const found = [...candidates.values()][0], answer = { ready: true, value: found.value, support: [...support, ...found.support], bindingSupport: [...new Set(bindingSupport)] };
      mark(id, { value: answer.value });
      resolved.set(id, answer);
      return answer;
    }
    const goal = { ...pattern, [role]: Object.hasOwn(pattern, role) ? pattern[role] : { $var: "query_" + id } };
    mark(id, { pattern: goal });
    return { ready: false, goal, support, bindingSupport: [...new Set(bindingSupport)], reason: "resolve_query", query: id };
  }
  function task(wire) {
    const id = wire.id.$ref, mode = options.taskBindingMode?.(wire) ?? "stable";
    if (!["stable", "live"].includes(mode))
      fail2("invalid_input", "Unknown task binding mode " + mode);
    const binding = mode === "stable" ? taskBindings.get(id) : null;
    if (binding && (!Array.isArray(binding.values) || !Array.isArray(binding.support) || !Array.isArray(binding.queries)))
      fail2("invalid_input", "Invalid task binding for @" + id);
    if (id !== request.root.id.$ref && completedTasks.has(id)) {
      if (binding)
        restoreQueries(binding);
      mark(id, { state: "completed" });
      for (const row of trace.values())
        if (row.kind === "want" && row.parent === id)
          row.state = "completed";
      return null;
    }
    if (taskStack.has(id))
      fail2("invalid_input", "Cyclic task dependencies");
    taskStack.add(id);
    mark(id, { state: "unbound" });
    if (binding)
      restoreQueries(binding);
    const dependencies = wire.depends === void 0 ? [] : Array.isArray(wire.depends) ? wire.depends : [wire.depends];
    for (const ref9 of dependencies) {
      const target = request.byId.get(ref9.$ref);
      if (target?.type === "semantic-goal.task") {
        const remaining = task(target);
        if (remaining)
          return remaining;
      } else if (target?.type === "semantic-goal.query") {
        if (!binding) {
          const r = resolveQuery(target);
          if (!r.ready)
            return r;
        }
      } else
        fail2("invalid_input", "Unsupported task dependency");
    }
    const intent = catalog.intents.get(wire.concept), names = variables(intent.wants), env = binding ? new Map(structuredClone(binding.values)) : /* @__PURE__ */ new Map(), support = [], bindingSupport = [], liveInputSupport = [];
    if (binding) {
      if (env.size !== names.size || [...names].some((name) => !env.has(name)))
        fail2("invalid_input", "Task binding roles differ from intent @" + id);
      bindingSupport.push(...binding.support);
    } else {
      for (const name of names) {
        const r = resolveValue(wire[name]);
        if (!r.ready)
          return r;
        env.set(name, r.value);
        liveInputSupport.push(...r.support);
        bindingSupport.push(...r.support, ...r.bindingSupport ?? []);
      }
      if (mode === "stable") {
        const queryIds = /* @__PURE__ */ new Set();
        for (const name of names)
          queryReferences(wire[name], queryIds);
        for (const ref9 of dependencies)
          if (request.byId.get(ref9.$ref)?.type === "semantic-goal.query")
            queryReferences(ref9, queryIds);
        const queries = [...queryIds].filter((query) => resolved.has(query)).map((query) => ({ id: query, answer: structuredClone(resolved.get(query)), trace: structuredClone(trace.get(query)) }));
        for (const query of queries)
          bindingSupport.push(...query.answer.support, ...query.answer.bindingSupport ?? []);
        const saved = { values: structuredClone([...env]), support: [...new Set(bindingSupport)], queries };
        taskBindings.set(id, saved);
        restoreQueries(saved);
      }
    }
    if (mode === "live")
      support.push(...liveInputSupport);
    const goals = intent.wants.map((wanted) => {
      const goal = normalizeFact(subst(wanted, env));
      validateFact(goal, catalog, { partial: true });
      return goal;
    }), missing = [];
    for (const [index, goal] of goals.entries()) {
      const match = state.candidates(goal).find((r) => matchRecord(goal, r.fact, /* @__PURE__ */ new Map()));
      trace.set(id + ".want_" + (index + 1), { source: id + ".want_" + (index + 1), kind: "want", concept: goal.concept, parent: id, relation: "want", state: match ? "supported" : "missing", pattern: goal, support: match ? [match.id] : [] });
      if (!match)
        missing.push(goal);
      else {
        support.push(match.id);
        completed.push(match.id);
      }
    }
    if (missing.length) {
      mark(id, { state: "missing", support: [...new Set(support)] });
      return { ready: false, goal: missing[0], goals, missing, support: [...new Set(support)], bindingSupport: [...new Set(bindingSupport)], reason: "achieve_task", task: id };
    }
    taskStack.delete(id);
    mark(id, { state: "supported", support: [...new Set(support)] });
    if (id !== request.root.id.$ref)
      completedTasks.add(id);
    return null;
  }
  try {
    const remaining = task(request.root);
    return { ...remaining ?? { ready: true, completed: [...new Set(completed)] }, trace: [...trace.values()] };
  } catch (error) {
    error.goalTrace = [...trace.values()];
    throw error;
  }
}

// lib/persistent-index.mjs
var OverlayMap = class {
  constructor(parent) {
    this.parent = parent;
    this.local = /* @__PURE__ */ new Map();
    this.removed = /* @__PURE__ */ new Set();
    this.size = parent.size;
  }
  has(key) {
    return this.local.has(key) || !this.removed.has(key) && this.parent.has(key);
  }
  get(key) {
    return this.local.has(key) ? this.local.get(key) : this.removed.has(key) ? void 0 : this.parent.get(key);
  }
  set(key, value) {
    if (!this.has(key))
      this.size++;
    this.removed.delete(key);
    this.local.set(key, value);
    return this;
  }
  delete(key) {
    if (!this.has(key))
      return false;
    this.size--;
    this.local.delete(key);
    if (this.parent.has(key))
      this.removed.add(key);
    return true;
  }
  *entries() {
    for (const [key, value] of this.parent)
      if (!this.removed.has(key) && !this.local.has(key))
        yield [key, value];
    yield* this.local;
  }
  *keys() {
    for (const [key] of this)
      yield key;
  }
  *values() {
    for (const [, value] of this)
      yield value;
  }
  [Symbol.iterator]() {
    return this.entries();
  }
};
var OverlaySet = class {
  constructor(parent) {
    this.parent = parent;
    this.added = /* @__PURE__ */ new Set();
    this.removed = /* @__PURE__ */ new Set();
    this.size = parent.size;
  }
  has(key) {
    return this.added.has(key) || !this.removed.has(key) && this.parent.has(key);
  }
  add(key) {
    if (!this.has(key)) {
      this.size++;
      if (this.removed.has(key))
        this.removed.delete(key);
      else
        this.added.add(key);
    }
    return this;
  }
  delete(key) {
    if (!this.has(key))
      return false;
    this.size--;
    if (!this.added.delete(key))
      this.removed.add(key);
    return true;
  }
  *values() {
    for (const key of this.parent)
      if (!this.removed.has(key))
        yield key;
    yield* this.added;
  }
  [Symbol.iterator]() {
    return this.values();
  }
};

// lib/state.mjs
var copy = (value) => structuredClone(value);
function freezeTree(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    for (const child of Object.values(value))
      freezeTree(child);
    Object.freeze(value);
  }
  return value;
}
var validTime = (value) => value === null || typeof value === "number" && Number.isFinite(value) && value >= 0;
function createBeliefState(catalog, initial = [], options = {}) {
  const clock = options.clock ?? (() => Date.now());
  if (typeof clock !== "function")
    throw new TypeError("Belief clock must be a function");
  const base = options.base;
  let sealed = false;
  let serial = base?.serial ?? 0, revision = base?.revision ?? 0;
  const map = (parent) => parent ? new OverlayMap(parent) : /* @__PURE__ */ new Map();
  const records = [], byId = map(base?.byId), activeIds = base ? new OverlaySet(base.activeIds) : /* @__PURE__ */ new Set(), byConcept = map(base?.byConcept), byRole = map(base?.byRole), byIdentity = map(base?.byIdentity), byFact = map(base?.byFact), dependents = map(base?.dependents), journal = [];
  const owned = /* @__PURE__ */ new WeakSet();
  const historyIds = () => base ? [...base.historyIds(), ...records] : records;
  const historyLength = () => (base?.historyLength() ?? 0) + records.length;
  const counters = { candidateCalls: 0, indexLookups: 0, candidateScans: 0, fullScans: 0, activeReads: 0, activeRows: 0, snapshotRows: 0 };
  const keyOf = (f) => {
    const s = catalog.facts.get(f.concept);
    return s.keys.length ? stableKey([f.concept, ...s.keys.map((k) => f[k])]) : stableKey(f);
  };
  function writableBucket(map2, key) {
    let set = map2.get(key);
    if (!set) {
      set = /* @__PURE__ */ new Set();
      owned.add(set);
      map2.set(key, set);
    } else if (base && !owned.has(set)) {
      set = new OverlaySet(set);
      owned.add(set);
      map2.set(key, set);
    }
    return set;
  }
  const addTo = (map2, key, id) => writableBucket(map2, key).add(id);
  const removeFrom = (map2, key, id) => {
    if (!map2.has(key))
      return;
    const set = writableBucket(map2, key);
    set.delete(id);
    if (!set.size)
      map2.delete(key);
  };
  function index(record3, add) {
    const action = add ? addTo : removeFrom, method = add ? "add" : "delete", fact = record3.fact;
    activeIds[method](record3.id);
    action(byConcept, fact.concept, record3.id);
    for (const [role, value] of Object.entries(fact)) {
      let map2 = byRole.get(role);
      if (!map2 && add) {
        map2 = /* @__PURE__ */ new Map();
        owned.add(map2);
        byRole.set(role, map2);
      } else if (map2 && base && !owned.has(map2)) {
        map2 = new OverlayMap(map2);
        owned.add(map2);
        byRole.set(role, map2);
      }
      if (map2)
        action(map2, stableKey(value), record3.id);
    }
    const identity = keyOf(fact), exact = stableKey(fact);
    if (add) {
      byFact.set(exact, record3.id);
      if (record3.mode !== "receipt")
        byIdentity.set(identity, record3.id);
    } else {
      if (byFact.get(exact) === record3.id)
        byFact.delete(exact);
      if (byIdentity.get(identity) === record3.id)
        byIdentity.delete(identity);
    }
    for (const parent of record3.support)
      action(dependents, parent, record3.id);
  }
  function candidateIds(pattern, { count = true } = {}) {
    if (count)
      counters.candidateCalls++;
    if (options.indexed === false) {
      if (count)
        counters.fullScans++;
      return [...activeIds];
    }
    const buckets = [];
    if (typeof pattern?.concept === "string") {
      if (count)
        counters.indexLookups++;
      buckets.push(byConcept.get(pattern.concept) ?? /* @__PURE__ */ new Set());
      const definition = catalog.facts.get(pattern.concept);
      if (definition?.mode !== "receipt" && definition?.keys.length && definition.keys.every((key) => Object.hasOwn(pattern, key) && isGround(pattern[key]))) {
        if (count)
          counters.indexLookups++;
        const found = byIdentity.get(keyOf(pattern));
        buckets.push(new Set(found ? [found] : []));
      }
    }
    if (options.indexed !== false) {
      for (const [role, value] of Object.entries(pattern ?? {}))
        if (role !== "concept" && isGround(value)) {
          if (count)
            counters.indexLookups++;
          buckets.push(byRole.get(role)?.get(stableKey(value)) ?? /* @__PURE__ */ new Set());
        }
    }
    if (!buckets.length) {
      if (count)
        counters.fullScans++;
      return [...activeIds];
    }
    buckets.sort((a, b) => a.size - b.size);
    const [smallest, ...rest] = buckets;
    return [...smallest].filter((id) => rest.every((set) => set.has(id)));
  }
  const active = () => {
    counters.activeReads++;
    counters.activeRows += activeIds.size;
    return [...activeIds].map((id) => byId.get(id));
  };
  const candidates = (pattern) => {
    const ids = candidateIds(pattern);
    counters.candidateScans += ids.length;
    return ids.map((id) => byId.get(id));
  };
  const getRecord = (id) => byId.get(id) ?? null;
  const findExact = (fact) => {
    const id = byFact.get(stableKey(normalizeFact(fact)));
    return id ? getRecord(id) : null;
  };
  const getByIdentity = (fact) => {
    const id = byIdentity.get(keyOf(fact));
    return id ? getRecord(id) : null;
  };
  function metadata(fact, settings, support) {
    const explicit = settings.metadataByFact?.get(stableKey(fact)) ?? {}, source = explicit.source ?? settings.source ?? "observation";
    let observedAt = Object.hasOwn(explicit, "observedAt") ? explicit.observedAt : Object.hasOwn(settings, "observedAt") ? settings.observedAt : clock();
    if (source === "inference" && !Object.hasOwn(explicit, "observedAt") && !Object.hasOwn(settings, "observedAt")) {
      const times = support.map((id) => byId.get(id)?.observedAt ?? null);
      observedAt = times.length && times.every((time) => time !== null) ? Math.min(...times) : null;
    }
    if (!validTime(observedAt) || typeof source !== "string" || !source.trim())
      throw new TypeError("Invalid observation metadata");
    return { observedAt, source };
  }
  function integrate(facts, settings = {}) {
    if (sealed)
      throw new Error("Cannot mutate a belief state after forking it");
    const { support = [], supportByFact, invalidate = [], metadataByFact } = settings;
    if (!Array.isArray(facts) || !Array.isArray(support) || support.some((id) => typeof id !== "string"))
      throw new TypeError("Facts and support must be arrays");
    if (supportByFact !== void 0 && !(supportByFact instanceof Map))
      throw new TypeError("supportByFact must be a map from normalized fact keys to support IDs");
    if (metadataByFact !== void 0 && !(metadataByFact instanceof Map))
      throw new TypeError("metadataByFact must be a map");
    for (const [key, ids] of supportByFact ?? [])
      if (typeof key !== "string" || !Array.isArray(ids) || ids.some((id) => typeof id !== "string"))
        throw new TypeError("Each supportByFact value must contain fact identity strings");
    const incoming = [...new Map(facts.map(normalizeFact).map((fact) => [stableKey(fact), fact])).values()];
    incoming.forEach((fact) => validateFact(fact, catalog));
    const batchKeys = /* @__PURE__ */ new Map();
    for (const fact of incoming) {
      if (catalog.facts.get(fact.concept).mode === "receipt")
        continue;
      const key = keyOf(fact), value = stableKey(fact);
      if (batchKeys.has(key) && batchKeys.get(key) !== value)
        throw new TypeError("Conflicting facts for one state identity in the same observation: " + key);
      batchKeys.set(key, value);
    }
    const removed = /* @__PURE__ */ new Set(), pending = [], refreshes = /* @__PURE__ */ new Map();
    for (const pattern of invalidate)
      for (const id of candidateIds(pattern, { count: false })) {
        const record3 = byId.get(id);
        if (matchRecord(pattern, record3.fact, /* @__PURE__ */ new Map()))
          removed.add(id);
      }
    for (const fact of incoming) {
      const prior = byIdentity.get(keyOf(fact));
      if (prior && stableKey(byId.get(prior).fact) !== stableKey(fact))
        removed.add(prior);
    }
    const queue = [...removed];
    for (let i = 0; i < queue.length; i++)
      for (const child of dependents.get(queue[i]) ?? [])
        if (!removed.has(child)) {
          removed.add(child);
          queue.push(child);
        }
    for (const fact of incoming) {
      const definition = catalog.facts.get(fact.concept), factSupport = definition.mode === "derived" ? [...new Set(supportByFact?.get(stableKey(fact)) ?? support)] : [];
      const meta = metadata(fact, settings, factSupport), same = byFact.get(stableKey(fact));
      if (same && !removed.has(same)) {
        const current = byId.get(same);
        if (meta.source === "inference" && definition.mode === "derived") {
          if (factSupport.some((id) => !byId.get(id)?.active || removed.has(id)))
            throw new TypeError("An inferred replacement proof needs active supports");
          const descendants = /* @__PURE__ */ new Set([same]), visit = [same];
          for (let at = 0; at < visit.length; at++)
            for (const child of dependents.get(visit[at]) ?? [])
              if (!descendants.has(child)) {
                descendants.add(child);
                visit.push(child);
              }
          if (factSupport.some((id) => descendants.has(id)))
            throw new TypeError("An inferred replacement proof would create a support cycle");
          if (stableKey(factSupport) !== stableKey(current.support) || meta.observedAt !== current.observedAt || meta.source !== current.source)
            refreshes.set(same, { ...meta, support: factSupport });
        } else if (meta.observedAt !== current.observedAt || meta.source !== current.source)
          refreshes.set(same, meta);
        continue;
      }
      pending.push({ fact, mode: definition.mode, support: factSupport, ...meta });
    }
    if (!removed.size && !pending.length && !refreshes.size)
      return { revision, added: [], removed: [], updated: [] };
    revision++;
    for (const id of removed) {
      const record3 = byId.get(id);
      index(record3, false);
      byId.set(id, freezeTree({ ...record3, active: false, removedRevision: revision }));
    }
    const added = [];
    for (const item of pending) {
      const alive = !item.support.some((id) => removed.has(id)), record3 = { id: "fact_" + ++serial, active: alive, revision, ...item, ...!alive ? { removedRevision: revision } : {} };
      freezeTree(record3);
      records.push(record3.id);
      byId.set(record3.id, record3);
      if (alive)
        index(record3, true);
      else
        removed.add(record3.id);
      added.push(record3.id);
    }
    const updated = /* @__PURE__ */ new Set();
    for (const [id, meta] of refreshes) {
      const record3 = byId.get(id);
      if (meta.support) {
        for (const parent of record3.support)
          removeFrom(dependents, parent, id);
        for (const parent of meta.support)
          addTo(dependents, parent, id);
      }
      byId.set(id, freezeTree({ ...record3, ...meta, observedRevision: revision }));
      updated.add(id);
    }
    const refreshQueue = [...updated];
    for (let i = 0; i < refreshQueue.length; i++)
      for (const child of dependents.get(refreshQueue[i]) ?? []) {
        const record3 = byId.get(child);
        if (!record3?.active || record3.mode !== "derived" || record3.source !== "inference")
          continue;
        const times = record3.support.map((id) => byId.get(id)?.observedAt ?? null), observedAt = times.length && times.every((time) => time !== null) ? Math.min(...times) : null;
        if (observedAt !== record3.observedAt) {
          byId.set(child, freezeTree({ ...record3, observedAt, observedRevision: revision }));
          updated.add(child);
          refreshQueue.push(child);
        }
      }
    const delta = { revision, added, removed: [...removed], updated: [...updated] };
    journal.push(delta);
    return copy(delta);
  }
  function exportSnapshot() {
    counters.snapshotRows += historyLength();
    return { format: 3, serial, revision, records: copy(historyIds().map((id) => byId.get(id))) };
  }
  function changesSince(since) {
    if (!Number.isSafeInteger(since) || since < 0 || since > revision)
      throw new TypeError("Invalid change cursor");
    const changed = { added: /* @__PURE__ */ new Set(), removed: /* @__PURE__ */ new Set(), updated: /* @__PURE__ */ new Set() };
    let lower = 0, upper = journal.length;
    while (lower < upper) {
      const middle = lower + upper >>> 1;
      if (journal[middle].revision <= since)
        lower = middle + 1;
      else
        upper = middle;
    }
    for (let index2 = lower; index2 < journal.length; index2++) {
      const event = journal[index2];
      for (const name of Object.keys(changed))
        for (const id of event[name] ?? [])
          changed[name].add(id);
    }
    return { revision, reset: journal.length ? since < journal[0].revision - 1 : since < revision, added: [...changed.added].filter((id) => byId.get(id)?.active).map((id) => byId.get(id)), removed: [...changed.removed].map((id) => byId.get(id)), updated: [...changed.updated].filter((id) => byId.get(id)?.active).map((id) => byId.get(id)) };
  }
  if (options.snapshot !== void 0) {
    if (initial.length)
      throw new TypeError("Snapshot restore cannot also supply initial facts");
    const snapshot = copy(options.snapshot);
    if (snapshot?.format !== 3 || !Number.isSafeInteger(snapshot.serial) || snapshot.serial < 0 || !Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0 || !Array.isArray(snapshot.records))
      throw new TypeError("Invalid belief snapshot header");
    serial = snapshot.serial;
    revision = snapshot.revision;
    for (const row of snapshot.records) {
      const fact = normalizeFact(row.fact);
      validateFact(fact, catalog);
      if (!/^fact_[1-9]\d*$/.test(row.id ?? "") || Number(row.id.slice(5)) > serial || byId.has(row.id) || typeof row.active !== "boolean" || row.mode !== catalog.facts.get(fact.concept).mode || !Array.isArray(row.support) || row.support.some((id) => typeof id !== "string") || !Number.isSafeInteger(row.revision) || row.revision < 1 || row.revision > revision || !validTime(row.observedAt) || typeof row.source !== "string")
        throw new TypeError("Invalid belief snapshot record");
      const record3 = freezeTree({ ...row, fact });
      records.push(record3.id);
      byId.set(record3.id, record3);
    }
    for (const recordId of records) {
      const row = byId.get(recordId);
      if (row.support.some((id) => !byId.has(id)))
        throw new TypeError("Snapshot support refers to missing record");
      if (row.active) {
        if (row.mode === "derived" && row.support.some((id) => !byId.get(id).active))
          throw new TypeError("Active derived snapshot fact has inactive support");
        if (byFact.has(stableKey(row.fact)) || row.mode !== "receipt" && byIdentity.has(keyOf(row.fact)))
          throw new TypeError("Conflicting active snapshot identities");
        index(row, true);
      }
    }
  } else if (!base)
    integrate(initial, { observedAt: options.initialObservedAt ?? null, source: options.initialSource ?? "context" });
  else if (initial.length)
    throw new TypeError("Fork must start without initial facts");
  function fork() {
    sealed = true;
    return createBeliefState(catalog, [], { clock, indexed: options.indexed, base: { serial, revision, byId, activeIds, byConcept, byRole, byIdentity, byFact, dependents, historyIds, historyLength } });
  }
  return { active, candidates, integrate, fork, getRecord, findExact, getByIdentity, identityOf: keyOf, exportSnapshot, snapshot: exportSnapshot, changesSince, get revision() {
    return revision;
  }, history: () => historyIds().map((id) => byId.get(id)), dependentIds: (id) => [...dependents.get(id) ?? []], activeCount: () => activeIds.size, fingerprint: () => stableKey([...new Set([...activeIds].map((id) => stableKey(byId.get(id).fact)))].sort()), metrics: () => ({ ...counters, active: activeIds.size, history: historyLength(), roleIndexes: byRole.size, identities: byIdentity.size }), resetMetrics: () => {
    for (const key of Object.keys(counters))
      counters[key] = 0;
  } };
}

// lib/partial-frontier.mjs
var concrete = (value) => isGround(value) && !isRef(value) && (isData(value) || value === null || typeof value !== "object" || Object.values(value).every(concrete));
function planPartialFrontier({
  catalog,
  state,
  goal,
  blocked,
  purpose,
  disabled,
  excluded,
  limits,
  frontierLimits,
  remainingCost,
  planIntuition,
  shouldStop
}) {
  const anchored = (pattern) => Object.entries(pattern).some(([key, value]) => !["concept", "polarity"].includes(key) && concrete(value));
  if (blocked.status !== "blocked" || !blocked.complete || blocked.failure?.truncated || shouldStop() || remainingCost < 0 || goal.polarity === "negative" || !anchored(goal)) return null;
  const open = Object.entries(goal).filter(([, value]) => !concrete(value));
  if (open.some(([, value]) => !isVar(value))) return null;
  const toolById = new Map(catalog.tools.map((tool) => [tool.id, tool]));
  function admissible(tool, args) {
    if (tool.kind === "write" || disabled.has(tool.id) || catalog.unavailableTools?.has(tool.id)) return false;
    if (concrete(args) && excluded.has(actionKey(tool, args))) return false;
    if (!assessTool(tool, args, state, catalog, purpose).allowed || !assessTool(tool, args, state, catalog, "query").allowed) return false;
    const env = new Map(tool.params.map((port) => [port.variable, args[port.name]]).filter(([, value]) => value !== void 0));
    return !(catalog.policies?.forbids ?? []).some((rule) => rule.tool === tool.id && ["any", purpose, "query"].includes(rule.purpose) && rule.condition && !concrete(subst(rule.condition, env)));
  }
  const tools = catalog.tools.filter((tool) => tool.kind !== "write" && !disabled.has(tool.id) && !catalog.unavailableTools?.has(tool.id));
  const readCatalog = { ...catalog, tools };
  const known = (pattern) => state.candidates(pattern).some((record3) => matchRecord(pattern, record3.fact, /* @__PURE__ */ new Map()));
  const frontier = enumerateRetrievalFrontiers({
    catalog: readCatalog,
    state,
    goal,
    ...frontierLimits,
    shouldStop,
    admitProvider(id, args, needs, depth, promise) {
      const tool = toolById.get(id);
      if (tool && !admissible(tool, args)) return false;
      if (depth === 0 && open.some(([role]) => !tool?.outputs.some((output) => isVar(promise[role]) && promise[role].$var === output.variable))) return false;
      return !needs.some((need) => concrete(need) && known({ ...need, polarity: need.polarity === "negative" ? "positive" : "negative" }));
    }
  });
  if (!frontier.complete || shouldStop()) return null;
  const readPlans = [];
  let expansions = limits.maxExpansions;
  for (const branch of frontier.patterns) {
    const { wanted, depth, via } = branch;
    if (shouldStop() || expansions <= 0) break;
    if (depth === 0 || wanted.polarity === "negative" || !anchored(branch.pattern) || known(wanted)) continue;
    const plan = planNext({
      catalog: readCatalog,
      state,
      goal: wanted,
      disabled,
      excluded,
      purpose: "query",
      limits: { ...limits, maxExpansions: expansions },
      planIntuition,
      shouldStop
    });
    expansions -= plan.expansions;
    if (!plan.complete || plan.status !== "planned" || plan.cost > remainingCost || plan.nodes.some((node) => !admissible(node.tool, node.args))) continue;
    const anchors = Object.entries(branch.pattern).filter(([role]) => !["concept", "polarity"].includes(role)).map(([, value]) => stableKey(value));
    if (!Object.values(plan.first.args).some((value) => anchors.includes(stableKey(value)))) continue;
    readPlans.push({ plan, discovery: { obligation: goal, demand: wanted, via, cost: plan.cost, proof: plan.proof } });
  }
  if (shouldStop()) return null;
  return readPlans.sort((a, b) => a.plan.cost - b.plan.cost || stableKey(a.discovery.demand).localeCompare(stableKey(b.discovery.demand)))[0] ?? null;
}

// lib/inference.mjs
var InferenceBudget = class extends Error {
};
var caches = /* @__PURE__ */ new WeakMap();
function inheritInference(parent, child) {
  const prior = caches.get(parent);
  if (prior && prior.revision === parent.revision)
    caches.set(child, { catalog: prior.catalog, revision: child.revision });
}
function saturate(catalog, state, limits = {}) {
  const bounds = { maxRounds: 64, maxMatches: 5e4, maxDerived: 1e4, strategy: "incremental", ...limits };
  const derivations = [], added = [], knownProofs = /* @__PURE__ */ new Set();
  let rounds = 0, matches2 = 0, ruleEvaluations = 0, mode = "full";
  const result = (status, detail = "") => ({ status, detail, derivations, added, rounds, matches: matches2, ruleEvaluations, mode });
  try {
    for (const [key, value] of Object.entries(bounds))
      if (key === "strategy") {
        if (!["incremental", "full"].includes(value))
          throw new TypeError("Invalid inference strategy");
      } else if (!["maxRounds", "maxMatches", "maxDerived"].includes(key) || !Number.isSafeInteger(value) || value < 1)
        throw new TypeError("Invalid inference budget " + key);
    const rules = catalog.rules ?? [];
    if (!rules.length)
      return result("ok");
    const cached = caches.get(state);
    let full = bounds.strategy === "full" || !cached || cached.catalog !== catalog || !state.changesSince, delta = [], rederive = [];
    if (!full) {
      const changes = state.inferenceChangesSince ? state.inferenceChangesSince(cached.revision) : state.changesSince(cached.revision);
      if (changes.reset)
        full = true;
      else {
        delta = [...new Map([...changes.added, ...changes.updated].map((record3) => [record3.id, record3])).values()];
        rederive = changes.removed.filter((record3) => record3.mode === "derived");
      }
    }
    mode = full ? "full" : "incremental";
    if (!full && !delta.length && !rederive.length) {
      caches.set(state, { catalog, revision: state.inferenceRevision ?? state.revision });
      return result("ok");
    }
    const identity = (fact) => {
      const definition = catalog.facts.get(fact.concept);
      return definition.keys.length ? stableKey([fact.concept, ...definition.keys.map((key) => fact[key])]) : stableKey(fact);
    };
    const candidates = (pattern) => state.candidates ? state.candidates(pattern) : state.active().filter((record3) => record3.fact.concept === pattern.concept);
    const exact = (fact) => state.findExact ? state.findExact(fact) : candidates(fact).find((record3) => stableKey(record3.fact) === stableKey(fact));
    const sameIdentity2 = (fact) => state.getByIdentity ? state.getByIdentity(fact) : candidates({ concept: fact.concept, ...Object.fromEntries(catalog.facts.get(fact.concept).keys.map((key) => [key, fact[key]])) }).find((record3) => record3.mode !== "receipt" && identity(record3.fact) === identity(fact));
    while (rounds < bounds.maxRounds) {
      let spend = function() {
        if (matches2 >= bounds.maxMatches)
          throw new InferenceBudget("Inference match budget exhausted");
        matches2++;
      };
      const pending = /* @__PURE__ */ new Map(), identities = /* @__PURE__ */ new Map(), roundProofs = /* @__PURE__ */ new Map(), deltaConcepts = /* @__PURE__ */ new Map();
      for (const record3 of delta) {
        if (!candidates(record3.fact).some((visible) => visible.id === record3.id))
          continue;
        const bucket = deltaConcepts.get(record3.fact.concept) ?? [];
        bucket.push(record3);
        deltaConcepts.set(record3.fact.concept, bucket);
      }
      function* join(rule, index, env, support, anchor = -1) {
        if (index === rule.needs.length) {
          if (guardsHold(rule.guards, env))
            yield { env, support: support.filter(Boolean) };
          return;
        }
        if (index === anchor) {
          yield* join(rule, index + 1, env, support, anchor);
          return;
        }
        const wanted = subst(rule.needs[index], env);
        for (const record3 of candidates(wanted)) {
          spend();
          const next = new Map(env);
          if (matchRecord(wanted, record3.fact, next)) {
            const nextSupport = [...support];
            nextSupport[index] = record3.id;
            yield* join(rule, index + 1, next, nextSupport, anchor);
          }
        }
      }
      function* proofs(rule) {
        if (full) {
          ruleEvaluations++;
          yield* join(rule, 0, /* @__PURE__ */ new Map(), []);
          return;
        }
        for (let index = 0; index < rule.needs.length; index++) {
          const possible = deltaConcepts.get(rule.needs[index].concept);
          if (!possible?.length)
            continue;
          ruleEvaluations++;
          for (const record3 of possible) {
            spend();
            const env = /* @__PURE__ */ new Map();
            if (matchRecord(rule.needs[index], record3.fact, env)) {
              const support = [];
              support[index] = record3.id;
              yield* join(rule, 0, env, support, index);
            }
          }
        }
        for (const removed of rederive)
          if (removed.fact.concept === rule.head.concept) {
            const env = /* @__PURE__ */ new Map();
            if (matchRecord(rule.head, removed.fact, env)) {
              ruleEvaluations++;
              yield* join(rule, 0, env, []);
            }
          }
      }
      for (const rule of rules) {
        if (!rule.needs?.length)
          throw new TypeError("A rule needs confirmed premises: " + rule.id);
        for (const proof of proofs(rule)) {
          const conclusion = normalizeFact(subst(rule.head, proof.env));
          if (!isGround(conclusion))
            throw new TypeError("Rule conclusion is not ground: " + rule.id);
          validateFact(conclusion, catalog);
          if (catalog.facts.get(conclusion.concept).mode !== "derived")
            throw new TypeError("Rule conclusion must be derived: " + rule.id);
          const key = stableKey(conclusion), keyIdentity = identity(conclusion), prior = identities.get(keyIdentity) ?? (sameIdentity2(conclusion) ? stableKey(sameIdentity2(conclusion).fact) : void 0);
          if (prior !== void 0 && prior !== key)
            throw new TypeError("Conflicting derived identity from rule " + rule.id + ": " + keyIdentity);
          identities.set(keyIdentity, key);
          const derivation = { rule: rule.id, conclusion, support: [...new Set(proof.support)] }, proofKey = stableKey([rule.id, key, [...derivation.support].sort()]);
          if (!knownProofs.has(proofKey))
            roundProofs.set(proofKey, derivation);
          if (!exact(conclusion) && !pending.has(key)) {
            if (added.length + pending.size >= bounds.maxDerived)
              throw new InferenceBudget("Inference derived-fact budget exhausted");
            pending.set(key, derivation);
          }
        }
      }
      let update = { added: [] };
      if (pending.size) {
        const supportByFact = new Map([...pending].map(([key, proof]) => [key, proof.support]));
        update = state.integrate([...pending.values()].map((proof) => proof.conclusion), { supportByFact, source: "inference" });
      }
      rounds++;
      added.push(...update.added);
      for (const [key, proof] of roundProofs) {
        knownProofs.add(key);
        derivations.push(proof);
      }
      if (!pending.size) {
        caches.set(state, { catalog, revision: state.inferenceRevision ?? state.revision });
        return result("ok");
      }
      delta = [.../* @__PURE__ */ new Set([...update.added, ...update.updated ?? []])].map((id) => state.getRecord ? state.getRecord(id) : state.active().find((record3) => record3.id === id)).filter((record3) => record3?.active);
      rederive = [];
      full = false;
    }
    caches.delete(state);
    return result("budget", "Inference round budget exhausted before a fixed point was confirmed");
  } catch (error) {
    caches.delete(state);
    return result(error instanceof InferenceBudget ? "budget" : "invalid_knowledge", error.message);
  }
}

// lib/freshness.mjs
function createFreshnessView(state, controls, { clock = () => Date.now(), startedAt = clock() } = {}) {
  let rawRevision = -1, cursor = 0, lastTime = -Infinity, expirationRevision = 0;
  let deadlines = new PriorityQueue(compareDeadline);
  const visible = /* @__PURE__ */ new Map(), journal = [], scheduled = /* @__PURE__ */ new Map();
  const metrics = { initializations: 0, examined: 0, expirations: 0, synchronizations: 0 };
  function compareDeadline(a, b) {
    return a.at - b.at || Number(a.expire) - Number(b.expire);
  }
  function fromSource(record3, source, seen = /* @__PURE__ */ new Set()) {
    if (!record3 || seen.has(record3.id))
      return false;
    seen.add(record3.id);
    if (record3.mode === "derived" && record3.support.length)
      return record3.support.every((id) => fromSource(state.getRecord(id), source, new Set(seen)));
    return record3.source === source;
  }
  function eligibleAt(record3, concept2, query, now2, seen = /* @__PURE__ */ new Set()) {
    if (!record3?.active || seen.has(record3.id))
      return false;
    seen.add(record3.id);
    const age = controls.get("knowledge.max-age", concept2, query), after = controls.get("knowledge.observed-after", concept2, query);
    const current = controls.get("knowledge.freshness", concept2, query) === "current-run", source = controls.get("knowledge.source", concept2, query), time = record3.observedAt;
    if (time !== null && time > now2)
      return false;
    if ((age !== null || after !== null || current) && (time === null || age !== null && now2 - time > age || after !== null && time < after || current && time < startedAt))
      return false;
    if (record3.mode === "derived" && record3.support.length) {
      for (const id of record3.support) {
        const support = state.getRecord(id);
        if (!support?.active || record3.source === "inference" && !eligibleAt(support, support.fact.concept, void 0, now2, new Set(seen)))
          return false;
      }
      if (source !== null && !fromSource(record3, source))
        return false;
    } else if (source !== null && record3.source !== source)
      return false;
    return true;
  }
  const eligible = (record3, concept2 = record3?.fact?.concept, query) => eligibleAt(record3, concept2, query, clock());
  function schedule(record3, now2) {
    if (!record3?.active || record3.observedAt === null) {
      if (record3)
        scheduled.delete(record3.id);
      return;
    }
    if (scheduled.get(record3.id) === record3)
      return;
    scheduled.set(record3.id, record3);
    const age = controls.get("knowledge.max-age", record3.fact.concept);
    if (record3.observedAt > now2)
      deadlines.push({ id: record3.id, record: record3, at: record3.observedAt, expire: false });
    if (age !== null && record3.observedAt + age >= now2)
      deadlines.push({ id: record3.id, record: record3, at: record3.observedAt + age, expire: true });
  }
  function sync() {
    const now2 = clock();
    metrics.synchronizations++;
    const affected = /* @__PURE__ */ new Set();
    let reset = rawRevision < 0 || now2 < lastTime;
    if (!reset && rawRevision !== state.revision) {
      const delta2 = state.changesSince(rawRevision);
      reset = delta2.reset;
      if (!reset)
        for (const record3 of [...delta2.added, ...delta2.updated, ...delta2.removed])
          affected.add(record3.id);
    }
    if (reset) {
      metrics.initializations++;
      deadlines = new PriorityQueue(compareDeadline);
      scheduled.clear();
      for (const id of visible.keys())
        affected.add(id);
      for (const record3 of state.active())
        affected.add(record3.id);
    }
    let expired = false;
    while (deadlines.size) {
      const item = deadlines.peek();
      if (item.at > now2 || item.expire && item.at === now2)
        break;
      deadlines.pop();
      if (scheduled.get(item.id) !== item.record || state.getRecord(item.id) !== item.record)
        continue;
      affected.add(item.id);
      expired = true;
      metrics.expirations++;
    }
    if (expired || now2 < lastTime)
      expirationRevision++;
    for (const id of affected)
      for (const child of state.dependentIds(id))
        affected.add(child);
    const delta = { added: [], removed: [], updated: [] };
    for (const id of affected) {
      metrics.examined++;
      const record3 = state.getRecord(id), old = visible.get(id);
      schedule(record3, now2);
      const ok = eligibleAt(record3, record3?.fact?.concept, void 0, now2);
      if (ok) {
        visible.set(id, record3);
        if (!old)
          delta.added.push(record3);
        else if (old !== record3)
          delta.updated.push(record3);
      } else if (old) {
        visible.delete(id);
        delta.removed.push(old);
      }
    }
    rawRevision = state.revision;
    lastTime = now2;
    if (reset || delta.added.length || delta.removed.length || delta.updated.length)
      journal.push({ revision: ++cursor, ...delta });
    return { cursor, expirationRevision };
  }
  function inferenceChangesSince(since) {
    sync();
    const added = /* @__PURE__ */ new Map(), removed = /* @__PURE__ */ new Map(), updated = /* @__PURE__ */ new Map();
    let lo = 0, hi = journal.length;
    while (lo < hi) {
      const mid = lo + hi >>> 1;
      if (journal[mid].revision <= since)
        lo = mid + 1;
      else
        hi = mid;
    }
    for (let i = lo; i < journal.length; i++) {
      const event = journal[i];
      for (const r of event.removed) {
        removed.set(r.id, r);
        added.delete(r.id);
        updated.delete(r.id);
      }
      for (const r of event.added) {
        added.set(r.id, r);
        removed.delete(r.id);
      }
      for (const r of event.updated)
        updated.set(r.id, r);
    }
    return { revision: cursor, reset: false, added: [...added.values()], removed: [...removed.values()], updated: [...updated.values()] };
  }
  const active = () => state.active().filter((record3) => eligible(record3));
  const candidates = (pattern) => state.candidates(pattern).filter((record3) => eligible(record3, pattern?.concept ?? record3.fact.concept));
  const snapshot = () => {
    const value = state.exportSnapshot();
    for (const record3 of value.records)
      if (record3.active && !eligible(record3))
        record3.active = false;
    return value;
  };
  return {
    ...state,
    get revision() {
      return state.revision;
    },
    active,
    candidates,
    rawCandidates: state.candidates,
    eligible,
    sync,
    inferenceChangesSince,
    get inferenceRevision() {
      return sync().cursor;
    },
    freshnessMetrics: () => ({ ...metrics, pendingDeadlines: deadlines.size, visible: visible.size }),
    findExact: (fact) => {
      const record3 = state.findExact(fact);
      return eligible(record3) ? record3 : null;
    },
    getByIdentity: (fact) => {
      const record3 = state.getByIdentity(fact);
      return eligible(record3) ? record3 : null;
    },
    exportSnapshot: snapshot,
    snapshot,
    changesSince: (revision) => {
      const delta = state.changesSince(revision);
      return { ...delta, added: delta.added.filter((record3) => eligible(record3)), updated: delta.updated.filter((record3) => eligible(record3)) };
    },
    fingerprint: () => stableKey(active().map((record3) => stableKey(record3.fact)).sort()),
    evidenceFingerprint: () => String(sync().cursor)
  };
}

// lib/global-planner.mjs
var matches = (pattern, fact) => matchRecord(pattern, fact, /* @__PURE__ */ new Map());
function sameIdentity(left, right, definition) {
  return definition.keys.every((role) => Object.hasOwn(left, role) && Object.hasOwn(right, role) && stableKey(left[role]) === stableKey(right[role]));
}
function globalModelCoverage(catalog, goals) {
  const concepts = new Set((goals ?? []).map((goal) => goal.concept)), relevant = /* @__PURE__ */ new Set();
  let changed = true;
  const add = (concept2) => {
    if (!concepts.has(concept2)) {
      concepts.add(concept2);
      changed = true;
    }
  };
  while (changed) {
    changed = false;
    for (const rule of catalog.rules ?? [])
      if (concepts.has(rule.head.concept))
        for (const need of rule.needs)
          add(need.concept);
    for (const tool of catalog.tools) {
      const model = catalog.transitions?.get(tool.id);
      if (!tool.provides.some((effect) => concepts.has(effect.concept)) && !model?.add.some((effect) => concepts.has(effect.concept)))
        continue;
      relevant.add(tool.id);
      for (const need of tool.needs)
        add(need.concept);
    }
  }
  const missing = [...relevant].filter((id) => catalog.toolById.get(id).kind === "write" && !catalog.transitions?.has(id));
  const modeled = [...relevant].filter((id) => catalog.transitions?.has(id));
  return { supported: modeled.length > 0 && !missing.length, missing, modeled, concepts: [...concepts] };
}
var supportsGlobalGoals = (catalog, goals) => globalModelCoverage(catalog, goals).supported;
function conflictingGoals(goals, catalog) {
  for (let i = 0; i < goals.length; i++)
    for (let j = i + 1; j < goals.length; j++) {
      const a = goals[i], b = goals[j], definition = catalog.facts.get(a.concept);
      if (a.concept !== b.concept || definition?.mode !== "state" || !sameIdentity(a, b, definition))
        continue;
      for (const role of Object.keys(a))
        if (Object.hasOwn(b, role) && stableKey(a[role]) !== stableKey(b[role]))
          return { first: i, second: j, concept: a.concept, role };
    }
  return null;
}
function constants(value, values) {
  if (value === void 0 || isVar(value) || isRef(value))
    return;
  if (isData(value) || value === null || typeof value !== "object") {
    values.set(stableKey(value), value);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value)
      constants(item, values);
    return;
  }
  for (const [key, item] of Object.entries(value))
    if (!["concept", "polarity", "id", "type"].includes(key))
      constants(item, values);
}
var SearchBudget = class extends Error {
};
var HypotheticalFailure = class extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
};
function planGlobal({ catalog, state, goals, disabled = /* @__PURE__ */ new Set(), excluded = /* @__PURE__ */ new Set(), purpose = "task", limits = {}, shouldStop = () => false }) {
  const bounds = { maxStates: 2e3, maxDepth: 30, maxGroundings: 5e4, ...limits };
  for (const [key, value] of Object.entries(bounds))
    if (!["maxStates", "maxDepth", "maxGroundings"].includes(key) || !Number.isSafeInteger(value) || value < 1)
      throw Error("Invalid global planning budget " + key);
  if (!Array.isArray(goals) || !goals.length || goals.some((goal) => !isGround(goal)))
    return { status: "not_applicable", detail: "Global planning requires ground conjunctive goals", nodes: [], complete: false };
  goals = goals.map(normalizeFact);
  for (const goal of goals)
    validateFact(goal, catalog, { partial: true });
  const conflict = conflictingGoals(goals, catalog);
  if (conflict)
    return { status: "inconsistent_goal", detail: "Conflicting values for " + conflict.concept + "." + conflict.role, conflict, nodes: [], complete: true };
  const met = (world) => goals.every((goal) => world.candidates(goal).some((record3) => matches(goal, record3.fact)));
  if (met(state))
    return { status: "satisfied", nodes: [], complete: true, cost: 0, expansions: 0, groundings: 0 };
  const models = catalog.transitions ?? /* @__PURE__ */ new Map(), tools = catalog.tools.filter((tool) => models.has(tool.id) && !disabled.has(tool.id));
  if (!tools.length)
    return { status: "not_applicable", detail: "No complete transition models", nodes: [], complete: false, expansions: 0, groundings: 0 };
  const concepts = new Set(goals.map((goal) => goal.concept));
  for (const tool of tools) {
    const model = models.get(tool.id);
    for (const pattern of [...tool.needs, ...model.add, ...model.remove])
      concepts.add(pattern.concept);
  }
  for (const rule of catalog.rules ?? [])
    for (const pattern of [rule.head, ...rule.needs])
      concepts.add(pattern.concept);
  for (const policy of [...catalog.policies?.forbids ?? [], ...catalog.policies?.penalties ?? []])
    if (policy.condition)
      concepts.add(policy.condition.concept);
  const projected = /* @__PURE__ */ new Map();
  for (const concept2 of concepts)
    for (const record3 of state.candidates({ concept: concept2 }))
      if (record3.fact.concept === concept2)
        projected.set(record3.id, record3);
  for (const record3 of projected.values())
    for (const id of record3.support) {
      const support = state.getRecord(id);
      if (!support?.active || state.eligible && !state.eligible(support))
        return { status: "not_applicable", detail: "Hypothetical state has a hidden support; observe its premises first", nodes: [], complete: false };
      projected.set(id, support);
    }
  const seed = createBeliefState(catalog, [], { snapshot: { format: 3, serial: [...projected.keys()].reduce((max, id) => Math.max(max, Number(id.slice(5))), 0), revision: state.revision, records: [...projected.values()] }, clock: () => 0 });
  const init = saturate(catalog, seed);
  if (init.status !== "ok")
    return { status: init.status, detail: init.detail, nodes: [], complete: false };
  if (met(seed))
    return { status: "satisfied", nodes: [], complete: true, cost: 0, expansions: 0, groundings: 0 };
  const domain = /* @__PURE__ */ new Map();
  constants(goals, domain);
  for (const tool of tools) {
    const model = models.get(tool.id);
    constants([...tool.needs, ...model.add, ...model.remove], domain);
    for (const parameter of tool.params)
      if (Object.hasOwn(parameter, "default"))
        constants(parameter.default, domain);
  }
  let values, domainFullScan = false;
  function groundingValues() {
    if (!values) {
      domainFullScan = true;
      for (const record3 of state.active())
        constants(record3.fact, domain);
      values = [...domain.values()];
    }
    return values;
  }
  let expansions = 0, groundings = 0, depthCut = false, sequence = 0, forks = 0;
  const producers = goals.map((goal) => tools.filter((tool) => models.get(tool.id).add.some((effect) => matchRecord(goal, effect, /* @__PURE__ */ new Map()))));
  const maxAdds = Math.max(1, ...tools.map((tool) => models.get(tool.id).add.length)), minCost = Math.min(...tools.map((tool) => tool.cost));
  function heuristic(world) {
    let missing = 0, lower = 0;
    const identities = /* @__PURE__ */ new Set();
    for (let i = 0; i < goals.length; i++) {
      const goal = goals[i];
      if (world.candidates(goal).some((record3) => matches(goal, record3.fact)))
        continue;
      missing++;
      const definition = catalog.facts.get(goal.concept);
      if (definition.mode !== "state" || !producers[i].length)
        continue;
      lower = Math.max(lower, Math.min(...producers[i].map((tool) => tool.cost)));
      if (definition.keys.length && definition.keys.every((key) => Object.hasOwn(goal, key)))
        identities.add(stableKey([goal.concept, ...definition.keys.map((key) => goal[key])]));
    }
    return { missing, lower: Math.max(lower, Math.ceil(identities.size / maxAdds) * minCost) };
  }
  function rowKey(world, record3) {
    return stableKey([record3.fact, record3.mode, record3.support.map((id) => stableKey(world.getRecord(id)?.fact)).sort()]);
  }
  function successorDelta(current, next) {
    const delta = new Set(current.delta), changes = next.changesSince(current.world.revision), ids = new Set([...changes.added, ...changes.removed, ...changes.updated].map((record3) => record3.id));
    const toggle = (key) => {
      if (!delta.delete(key))
        delta.add(key);
    };
    for (const id of ids) {
      const old = current.world.getRecord(id), now2 = next.getRecord(id);
      if (old?.active)
        toggle(rowKey(current.world, old));
      if (now2?.active)
        toggle(rowKey(next, now2));
    }
    return delta;
  }
  const queue = new PriorityQueue((a, b) => a.cost + a.heuristic.lower - b.cost - b.heuristic.lower || a.heuristic.missing - b.heuristic.missing || a.path.length - b.path.length || a.sequence - b.sequence), best = /* @__PURE__ */ new Map();
  function admit(key, cost, depth) {
    const previous = best.get(key) ?? [];
    if (previous.some((node) => node.cost <= cost && node.depth <= depth))
      return false;
    best.set(key, [...previous.filter((node) => !(cost <= node.cost && depth <= node.depth)), { cost, depth }]);
    return true;
  }
  const initialKey = excluded.size ? "initial" : "[]", initial = { world: seed, delta: /* @__PURE__ */ new Set(), key: initialKey, cost: 0, path: [], sequence: sequence++, heuristic: heuristic(seed) };
  admit(initialKey, 0, 0);
  queue.push(initial);
  const metrics = () => ({ expansions, groundings, visited: best.size, forks, projectedFacts: projected.size, domainFullScan, heuristic: "identity-cover-lower-bound" });
  const result = (status, detail = "") => ({ status, detail, nodes: [], complete: status === "blocked", ...metrics() });
  const spend = () => {
    if (shouldStop()) throw new SearchBudget("Global planning time slice exhausted");
    if (++groundings > bounds.maxGroundings)
      throw new SearchBudget("Global grounding budget exhausted");
  };
  function* actions(tool, world) {
    function* parameters(index, env, support) {
      if (index === tool.params.length) {
        const args = {};
        for (const parameter2 of tool.params) {
          const value2 = subst({ $var: parameter2.variable }, env);
          if (isVar(value2)) {
            if (parameter2.required)
              return;
            continue;
          }
          if (isRef(value2) || !isGround(value2) || !matchesDatatype(value2, parameter2.datatype, catalog.types))
            return;
          args[parameter2.name] = value2;
        }
        for (const local of tool.locals ?? []) {
          const value2 = subst({ $var: local.variable }, env);
          if (isRef(value2) || !isGround(value2) || !matchesDatatype(value2, local.datatype, catalog.types))
            return;
        }
        spend();
        yield { tool, args, bindings: env, support };
        return;
      }
      const parameter = tool.params[index], value = subst({ $var: parameter.variable }, env);
      if (!isVar(value)) {
        yield* parameters(index + 1, env, support);
        return;
      }
      if (!parameter.required && Object.hasOwn(parameter, "default")) {
        const next = new Map(env);
        next.set(parameter.variable, parameter.default);
        yield* parameters(index + 1, next, support);
        return;
      }
      if (!parameter.required) {
        yield* parameters(index + 1, env, support);
        return;
      }
      for (const candidate of groundingValues())
        if (matchesDatatype(candidate, parameter.datatype, catalog.types)) {
          spend();
          const next = new Map(env);
          next.set(parameter.variable, candidate);
          yield* parameters(index + 1, next, support);
        }
    }
    function* needs(index, env, support) {
      if (index === tool.needs.length) {
        yield* parameters(0, env, support);
        return;
      }
      const wanted = subst(tool.needs[index], env);
      for (const record3 of world.candidates(wanted)) {
        spend();
        const next = new Map(env);
        if (matchRecord(wanted, record3.fact, next))
          yield* needs(index + 1, next, [...support, record3.id]);
      }
    }
    yield* needs(0, /* @__PURE__ */ new Map(), []);
  }
  function build(node) {
    const nodes = node.path.map((step, index) => ({ id: "call_" + (index + 1), tool: step.tool, args: step.args, depends: index ? ["call_" + index] : [], support: index === 0 ? step.support : [], outputs: step.tool.outputs.map((port) => ({ id: "call_" + (index + 1) + "_output_" + port.name, name: port.name, datatype: port.datatype })), cost: step.cost, policies: step.policies }));
    const proof = { kind: "conjunction", wanted: goals[0], children: [...goals.map((wanted) => ({ kind: "requirement", wanted, children: [] })), ...node.path.map((step, index) => ({ kind: "tool", provider: step.tool.id, call: nodes[index].id, wanted: step.add[0] ?? goals[0], cost: step.cost, policies: step.policies, children: index === 0 ? step.support.map((id) => ({ kind: "fact", wanted: (state.getRecord ? state.getRecord(id) : state.history().find((record3) => record3.id === id)).fact, fact: id, children: [] })) : [] }))] };
    return { status: "planned", nodes, first: nodes[0], proof, cost: node.cost, complete: !depthCut, optimalWithinBounds: true, ...metrics(), mode: "global" };
  }
  try {
    while (queue.size) {
      if (shouldStop()) throw new SearchBudget("Global planning time slice exhausted");
      const current = queue.pop(), world = current.world;
      if (!best.get(current.key)?.some((item) => item.cost === current.cost && item.depth === current.path.length))
        continue;
      if (met(world))
        return build(current);
      if (current.path.length >= bounds.maxDepth) {
        depthCut = true;
        continue;
      }
      if (++expansions > bounds.maxStates)
        throw new SearchBudget("Global state expansion budget exhausted");
      for (const tool of tools)
        for (const action of actions(tool, world)) {
          if (current.path.length === 0 && excluded.has(actionKey(tool, action.args)))
            continue;
          const policy = assessTool(tool, action.args, world, catalog, purpose);
          if (!policy.allowed)
            continue;
          const model = models.get(tool.id), add = model.add.map((effect) => subst(effect, action.bindings)), remove = model.remove.map((effect) => subst(effect, action.bindings));
          if ([...add, ...remove].some((effect) => !isGround(effect)))
            continue;
          const next = world.fork();
          forks++;
          inheritInference(world, next);
          next.integrate(add, { invalidate: remove, source: "planning", observedAt: 0 });
          const inferred = saturate(catalog, next, { maxRounds: 64, maxMatches: 5e4, maxDerived: 1e4 });
          if (inferred.status === "budget")
            throw new SearchBudget("Hypothetical inference did not finish: " + inferred.detail);
          if (inferred.status !== "ok")
            throw new HypotheticalFailure(inferred.status, inferred.detail);
          const delta = successorDelta(current, next), nextKey = stableKey([...delta].sort()), cost = current.cost + policy.cost;
          if (!admit(nextKey, cost, current.path.length + 1))
            continue;
          queue.push({ world: next, delta, key: nextKey, cost, heuristic: heuristic(next), path: [...current.path, { ...action, add, remove, cost: policy.cost, policies: policy.reasons }], sequence: sequence++ });
        }
    }
    return result(depthCut ? "budget" : "blocked", depthCut ? "Global depth budget exhausted" : "No modeled path satisfies the conjunction in the finite grounded state space");
  } catch (error) {
    if (error instanceof SearchBudget)
      return result("budget", error.message);
    if (error instanceof HypotheticalFailure)
      return result(error.status, error.message);
    throw error;
  }
}

// lib/checkpoint.mjs
var NAME = /^[A-Za-z_][A-Za-z0-9_.-]*$/;
var shape2 = (fields2) => ({ open: false, fields: Object.fromEntries(Object.entries(fields2).map(([name, type]) => [name, { type: type.replace(/\?$/, ""), required: !type.endsWith("?") }])) });
var checkpointSchemas = {
  "checkpoint.snapshot": shape2({ format: "number", execution: "string", generation: "number", identity: "string", checksum: "string", root: "ref" }),
  "checkpoint.value": shape2({ kind: "string", value: "term?", size: "number?" }),
  "checkpoint.field": shape2({ owner: "ref", name: "string", value: "ref" }),
  "checkpoint.item": shape2({ owner: "ref", order: "number", value: "ref" })
};
var fail3 = (message, status = "invalid_checkpoint") => {
  const error = new TypeError(message);
  error.status = status;
  throw error;
};
function assertExecutionId(id) {
  if (typeof id !== "string" || !NAME.test(id))
    fail3("Invalid execution identity");
  return id;
}
var ref = (id) => ({ $ref: id });
async function sha256(text) {
  if (typeof text !== "string")
    throw new TypeError("Hash input must be text");
  if (!globalThis.crypto?.subtle)
    throw new Error("Checkpoint hashing requires Web Crypto");
  return [...new Uint8Array(await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)))].map((n) => n.toString(16).padStart(2, "0")).join("");
}
async function fingerprintExecution({ catalogText, requestText, contextText = "", domainContextText = "", readOnly = false }) {
  for (const value of [catalogText, requestText, contextText, domainContextText])
    if (typeof value !== "string")
      throw new TypeError("Execution identity requires exact catalog, request and context text");
  return sha256("sop-symbolic-react/checkpoint/v3\n" + (readOnly ? "host-read-only\n" : "") + [catalogText, requestText, contextText, ...domainContextText ? [domainContextText] : []].map((value) => value.length + ":" + value).join(""));
}
function signingText(header, body) {
  const signing = { ...header };
  delete signing.checksum;
  return serializeCircuit([signing, ...body]);
}
async function encodeCheckpoint({ executionId, generation, identity, snapshot }, { maxDepth = 128, maxNodes = 1e6 } = {}) {
  assertExecutionId(executionId);
  if (!Number.isSafeInteger(generation) || generation < 1)
    fail3("Checkpoint generation must be a positive integer");
  if (typeof identity !== "string" || !/^([a-f0-9]{64})$/.test(identity))
    fail3("Checkpoint identity must be a SHA-256 fingerprint");
  const body = [], active = /* @__PURE__ */ new Set();
  let serial = 0;
  const next = () => {
    if (++serial > maxNodes)
      fail3("Checkpoint node limit exceeded");
    return "checkpoint_value_" + serial;
  };
  function visit(value, depth) {
    if (depth > maxDepth)
      fail3("Checkpoint nesting limit exceeded");
    const id = next(), wire = { id: ref(id), type: "checkpoint.value" };
    body.push(wire);
    if (value === null)
      wire.kind = "null";
    else if (value === void 0)
      wire.kind = "undefined";
    else if (["string", "boolean"].includes(typeof value)) {
      wire.kind = typeof value;
      wire.value = value;
    } else if (typeof value === "number") {
      if (!Number.isFinite(value))
        fail3("Checkpoint numbers must be finite");
      wire.kind = "number";
      wire.value = value;
    } else if (value && typeof value === "object") {
      if (active.has(value))
        fail3("Cyclic checkpoint data");
      const array = Array.isArray(value), proto = Object.getPrototypeOf(value);
      if (!array && proto !== Object.prototype && proto !== null)
        fail3("Checkpoint data must use plain records and lists; convert Map and Set explicitly");
      active.add(value);
      const entries = array ? Array.from(value, (_item, index) => [index, value[index]]) : Object.entries(value);
      wire.kind = array ? "list" : "record";
      wire.size = entries.length;
      for (const [key, item] of entries) {
        const child = visit(item, depth + 1);
        body.push({ id: ref(next()), type: array ? "checkpoint.item" : "checkpoint.field", owner: ref(id), ...array ? { order: key + 1 } : { name: key }, value: child });
      }
      active.delete(value);
    } else
      fail3("Unsupported checkpoint data value");
    return ref(id);
  }
  const root = visit(snapshot, 0), header = { id: ref("checkpoint"), type: "checkpoint.snapshot", format: 3, execution: executionId, generation, identity, root };
  header.checksum = await sha256(signingText(header, body));
  return serializeCircuit([header, ...body]);
}
async function decodeCheckpoint(source, { executionId, identity, maxDepth = 128, maxNodes = 1e6, maxBytes = 128 * 1024 * 1024 } = {}) {
  if (typeof source !== "string" || source.length > maxBytes)
    fail3("Invalid or oversized checkpoint source");
  const wires = parseSop(source).wires;
  if (wires.length > maxNodes + 1)
    fail3("Checkpoint node limit exceeded");
  const errors = validateWires(wires, checkpointSchemas);
  if (errors.length)
    fail3(errors.join("; "));
  const headers = wires.filter((w) => w.type === "checkpoint.snapshot");
  if (headers.length !== 1)
    fail3("Checkpoint must contain exactly one snapshot");
  const header = headers[0];
  assertExecutionId(header.execution);
  if (header.format !== 3 || !Number.isSafeInteger(header.generation) || header.generation < 1 || !/^([a-f0-9]{64})$/.test(header.identity) || !/^([a-f0-9]{64})$/.test(header.checksum))
    fail3("Invalid checkpoint header");
  if (executionId !== void 0 && header.execution !== executionId)
    fail3("Checkpoint belongs to another execution");
  if (identity !== void 0 && header.identity !== identity)
    fail3("Checkpoint catalog, request or initial context differs from the resumed execution");
  const body = wires.filter((w) => w !== header);
  if (await sha256(signingText(header, body)) !== header.checksum)
    fail3("Checkpoint checksum mismatch");
  const byId = new Map(body.map((w) => [w.id.$ref, w])), members = /* @__PURE__ */ new Map();
  for (const row of body)
    if (row.type !== "checkpoint.value") {
      const owner = byId.get(row.owner.$ref);
      if (!owner || owner.type !== "checkpoint.value")
        fail3("Checkpoint entry has no value owner");
      const group = members.get(row.owner.$ref) ?? [];
      group.push(row);
      members.set(row.owner.$ref, group);
    }
  const visited = /* @__PURE__ */ new Set(), active = /* @__PURE__ */ new Set();
  function visit(reference, depth) {
    if (depth > maxDepth)
      fail3("Checkpoint nesting limit exceeded");
    const id = reference?.$ref, wire = byId.get(id);
    if (!wire || wire.type !== "checkpoint.value")
      fail3("Checkpoint value reference is unresolved");
    if (active.has(id))
      fail3("Cyclic checkpoint reference");
    if (visited.has(id))
      fail3("Checkpoint values must form a tree, not aliases");
    active.add(id);
    visited.add(id);
    let value;
    const entries = members.get(id) ?? [];
    if (wire.kind === "record" || wire.kind === "list") {
      if (Object.hasOwn(wire, "value") || !Number.isSafeInteger(wire.size) || wire.size < 0 || entries.length !== wire.size)
        fail3("Malformed checkpoint collection");
      const array = wire.kind === "list", parts = /* @__PURE__ */ new Map();
      for (const row of entries) {
        if (row.type !== (array ? "checkpoint.item" : "checkpoint.field"))
          fail3("Checkpoint collection has wrong entry kind");
        const key = array ? row.order : row.name;
        if (array && (!Number.isSafeInteger(key) || key < 1 || key > wire.size))
          fail3("Invalid checkpoint list position");
        if (parts.has(key))
          fail3("Duplicate checkpoint entry");
        visited.add(row.id.$ref);
        parts.set(key, visit(row.value, depth + 1));
      }
      value = array ? Array.from({ length: wire.size }, (_, index) => parts.get(index + 1)) : Object.fromEntries(parts);
    } else {
      if (entries.length || Object.hasOwn(wire, "size"))
        fail3("Scalar checkpoint value has collection members");
      if (wire.kind === "null" || wire.kind === "undefined") {
        if (Object.hasOwn(wire, "value"))
          fail3("Malformed empty checkpoint scalar");
        value = wire.kind === "null" ? null : void 0;
      } else if (["string", "number", "boolean"].includes(wire.kind) && typeof wire.value === wire.kind && (wire.kind !== "number" || Number.isFinite(wire.value)))
        value = wire.value;
      else
        fail3("Malformed checkpoint scalar");
    }
    active.delete(id);
    return value;
  }
  const snapshot = visit(header.root, 0);
  if (visited.size !== body.length)
    fail3("Checkpoint contains unreachable values");
  return { executionId: header.execution, generation: header.generation, identity: header.identity, snapshot };
}

// lib/diagnostics.mjs
var shape3 = (fields2) => ({ open: false, fields: Object.fromEntries(Object.entries(fields2).map(([name, type]) => [name, { type: type.replace(/\?$/, ""), required: !type.endsWith("?") }])) });
var diagnosticSchemas = {
  "diagnostic.summary": shape3({ status: "string", complete: "boolean", attempted: "number", achieved: "number", scope: "string", detail: "string" }),
  "diagnostic.issue": shape3({ kind: "string", stage: "string", message: "string", wire: "string?", concept: "string?", role: "string?", provider: "string?", parameter: "string?", pattern: "ref?", coverage: "ref?", category: "string?", operation: "string?", scope: "term?" }),
  "diagnostic.coverage": shape3({ goal: "ref", declarations: "number", unavailable: "number", status: "string" }),
  "diagnostic.investigation-probe": shape3({ status: "string" }),
  "diagnostic.investigation": shape3({ declaration: "string", role: "string", obligation: "ref", demand: "ref", cost: "number", status: "string", mode: "string?" }),
  "diagnostic.achievement": shape3({ source: "string", state: "string", kind: "string", concept: "string", pattern: "ref?" }),
  "diagnostic.pattern": catalogSchemas["kb.pattern"],
  "diagnostic.option": shape3({ issue: "ref", order: "number", value: "term" }),
  "diagnostic.policy": shape3({ issue: "ref", name: "string" }),
  "diagnostic.cnl": shape3({ language: "string", text: "string" })
};
var ref2 = (name) => ({ $ref: name });
var statusSentence = {
  solved: "The request is satisfied by confirmed evidence.",
  blocked: "No eligible continuation was found under the current facts and policies.",
  budget: "The search or execution budget was reached. This does not prove that no plan exists.",
  no_capability: "The request uses a task meaning that is not declared in the catalog.",
  needs_input: "The request needs a value or a choice before execution can continue.",
  invalid_input: "The input does not satisfy the declared request contract.",
  invalid_catalog: "The tool catalog does not satisfy its declared schema or semantic checks.",
  needs_observation: "An external effect or source state remains unconfirmed.",
  inconsistent_goal: "The requested final conditions contradict one another for the same state identity.",
  needs_model: "A joint plan requires transition models that are missing from the catalog.",
  invalid_observation: "A tool result failed the observation contract and was not accepted as evidence.",
  tool_error: "A tool invocation failed before a valid result was accepted.",
  tool_stopped: "A declared tool outcome stopped this execution.",
  timeout: "The invocation deadline was reached.",
  cancelled: "The execution was cancelled.",
  paused: "The requested execution slice has completed. The task is not yet complete."
};
var primitive = (value) => typeof value === "string" ? JSON.stringify(value) : isVar(value) ? "?" + value.$var.replace(/[^A-Za-z0-9_.-]/g, "_") : isRef(value) ? "@" + value.$ref : isData(value) ? "[structured value]" : String(value);
function patternCnl(pattern) {
  if (!pattern) return "an unspecified fact";
  const roles = Object.entries(pattern).filter(([key]) => !["concept", "polarity"].includes(key)).map(([key, value]) => key + "=" + primitive(value));
  return (pattern.polarity === "negative" ? "NOT " : "") + pattern.concept + "(" + roles.join(", ") + ")";
}
function issueMessage(issue) {
  switch (issue.kind) {
    case "missing_role":
      return "Supply role " + issue.role + " for task @" + issue.wire + " (" + issue.concept + ").";
    case "unknown_intent":
      return "Declare an intent and observable completion condition for " + primitive(issue.concept) + ", or choose a declared task meaning.";
    case "ambiguous_query":
      return "Choose one of the distinct supported values for query @" + issue.wire + ", role " + issue.role + ".";
    case "query_role":
      return "Query @" + issue.wire + " needs one asked role or a declared query.binding.";
    case "uninterpreted_role":
      return "Role " + issue.role + " on @" + issue.wire + " has no declared interpretation; it has not been discarded.";
    case "invalid_schema":
      return "Schema findings: " + (issue.findings ?? []).map((f) => [f.code, f.wire ? "@" + f.wire : "", f.key ?? ""].filter(Boolean).join(" ")).join("; ") + ".";
    case "missing_premise":
      return "A rejected branch requires " + patternCnl(issue.pattern) + ". No active matching fact or declared provider matched that obligation.";
    case "forbidden_tool":
      return "Provider " + issue.provider + " is excluded by the current policy for this branch.";
    case "disabled_tool":
      return "Provider " + issue.provider + " was disabled by a previous outcome.";
    case "adapter_unavailable":
      return "Provider " + issue.provider + " has no executable host binding: " + issue.detail + ".";
    case "unbound_parameter":
      return "Provider " + issue.provider + " needs input " + issue.parameter + ", which is not bound by the request, its premises, or an earlier output.";
    case "parameter_type":
    case "local_type":
      return "Provider " + issue.provider + " has an incompatible binding for " + issue.parameter + ". " + (issue.detail ?? "");
    case "scoped_source_miss":
      return "The read by " + issue.provider + " did not establish the requested information within that invocation\u2019s scope.";
    case "exhausted_action":
      return "The matching invocation of " + issue.provider + " has already been attempted without new relevant evidence, or exhausted its retries.";
    case "guard_failed":
      return "A declared rule comparison is false in a rejected branch.";
    case "cycle":
      return "A rejected branch repeats the unresolved obligation " + patternCnl(issue.pattern) + ".";
    case "depth_budget":
      return "The depth budget was reached while examining " + patternCnl(issue.pattern) + ".";
    default:
      return issue.detail ?? issue.message ?? issue.kind;
  }
}
function declaredCoverage(catalog, goal) {
  if (!goal || !catalog) return void 0;
  let remaining = 4096, declarations = 0, unavailable = 0;
  for (const provider of [...catalog.tools, ...catalog.rules]) {
    if (--remaining < 0) return { goal, declarations, unavailable, status: "bounded" };
    for (const effect of provider.provides ?? [provider.head]) {
      if (--remaining < 0) return { goal, declarations, unavailable, status: "bounded" };
      if (effect?.concept !== goal.concept || !matchRecord(goal, freshen(effect, "diagnostic-provider"))) continue;
      declarations++;
      if (catalog.unavailableTools?.has(provider.id)) unavailable++;
      break;
    }
  }
  return { goal, declarations, unavailable, status: "installed-catalog" };
}
function buildDiagnostics({ status, detail = "", assessments = [], calls = [], events = [], failure = null, catalog } = {}) {
  const latest = assessments.at(-1), trace = latest?.objective?.trace ?? [];
  const achievements = trace.filter((row) => ["supported", "bound", "completed"].includes(row.state)).map((row) => ({ source: row.source, state: row.state, kind: row.kind, concept: row.concept, ...row.pattern ? { pattern: row.pattern } : {} }));
  const issues = [], seen = /* @__PURE__ */ new Set();
  const wanted = latest?.objective?.goal;
  const checkedCoverage = /* @__PURE__ */ new Map();
  function coverageFor(pattern2) {
    if (!pattern2 || !catalog) return void 0;
    const key = variantKey(pattern2);
    if (checkedCoverage.has(key)) return checkedCoverage.get(key);
    if (checkedCoverage.size >= 32) return { goal: pattern2, declarations: 0, unavailable: 0, status: "bounded" };
    const result = declaredCoverage(catalog, pattern2);
    checkedCoverage.set(key, result);
    return result;
  }
  const coverage = coverageFor(wanted);
  let boundedCoverage = coverage?.status === "bounded";
  const probeStatus = latest?.investigationProbe;
  const investigations = assessments.flatMap((row) => row.investigation ? [{
    ...row.investigation,
    status: row.investigationProbe ? "feasible-with-supplied-context" : "selected"
  }] : []).slice(-12);
  const category = (issue) => {
    if (["missing_role", "unbound_parameter", "query_role"].includes(issue.kind)) return "missing-grounded-input";
    if (issue.kind === "adapter_unavailable") return "unavailable-provider-binding";
    if (["unknown_intent", "root_kind", "uninterpreted_role"].includes(issue.kind)) return "unsupported-semantic-projection";
    if (issue.kind === "missing_premise") {
      const checked = coverageFor(issue.pattern);
      boundedCoverage ||= checked?.status === "bounded";
      if (checked?.status === "installed-catalog" && checked.declarations === 0 && latest.search?.status === "blocked" && latest.search.complete && !latest.search.failure?.truncated)
        return "missing-compatible-capability";
      if (checked?.declarations > 0 && checked.unavailable === checked.declarations)
        return "unavailable-provider-binding";
      if ((!wanted || variantKey(wanted) !== variantKey(issue.pattern)) && checked?.declarations > 0)
        return "missing-connecting-prerequisite";
    }
    if (issue.kind === "scoped_source_miss") return "scoped-source-miss";
    return void 0;
  };
  const add = (issue) => {
    if (!issue) return;
    const key = stableKey([issue.kind, issue.wire, issue.role, issue.provider, issue.parameter, issue.pattern, issue.operation]);
    if (seen.has(key)) return;
    const group = category(issue);
    const effectCoverage = issue.kind === "missing_premise" ? coverageFor(issue.pattern) : void 0;
    const message = group === "missing-compatible-capability" ? "No installed tool or rule declares a compatible effect for " + patternCnl(issue.pattern) + "." : issueMessage(issue);
    seen.add(key);
    issues.push({ ...issue, ...group && { category: group }, ...effectCoverage && { effectCoverage }, message });
  };
  const lastFailure = failure ?? latest?.failure;
  if (lastFailure?.kind) add({ stage: "interpretation", ...lastFailure });
  for (const issue of latest?.search?.failure?.events ?? []) add({ stage: "planning", ...issue });
  if (["blocked", "tool_stopped"].includes(status)) {
    if (wanted && catalog?.unavailableTools?.size) {
      for (const tool of catalog.tools.filter((tool2) => catalog.unavailableTools.has(tool2.id) && tool2.provides.some((effect) => matchRecord(wanted, effect))).slice(0, 12)) {
        add({
          stage: "registration",
          kind: "adapter_unavailable",
          provider: tool.id,
          pattern: wanted,
          detail: catalog.unavailableTools.get(tool.id)
        });
      }
    }
  }
  if (["blocked", "tool_stopped", "budget"].includes(status)) {
    const byOperation = new Map(calls.map((call) => [call.operation, call]));
    for (const event of events.filter((row) => row.kind === "observed" && row.outcome === "not-found").slice(-12)) {
      const call = byOperation.get(event.operation);
      if (call?.tool === event.tool && catalog?.tools.some((tool) => tool.name === call.tool && tool.kind === "read"))
        add({ stage: "observation", kind: "scoped_source_miss", provider: call.tool, operation: event.operation, scope: call.args });
    }
  }
  if (status !== "solved" && !issues.length && detail) add({ kind: status ?? "unknown", stage: "execution", detail });
  const complete = status !== "budget" && latest?.search?.complete !== false && !latest?.search?.failure?.truncated && !boundedCoverage && probeStatus !== "bounded-unknown";
  const lines = [statusSentence[status] ?? "Execution status: " + status + "."];
  lines.push("I attempted " + calls.length + " tool call" + (calls.length === 1 ? "." : "s."));
  for (const achievement of achievements.filter((row) => row.kind === "want").slice(0, 12))
    lines.push((achievement.state === "completed" ? "Completed earlier in this task: " : "Supported now: ") + patternCnl(achievement.pattern) + ".");
  for (const issue of issues.slice(0, 12)) lines.push(issue.message);
  for (const investigation of investigations)
    lines.push((investigation.status === "selected" ? "Selected investigation for " : "Feasible read-only investigation for ") + patternCnl(investigation.obligation) + " seeks " + patternCnl(investigation.demand) + ".");
  if (!complete) lines.push("The diagnostic search or report is bounded; additional alternatives may exist.");
  if (issues.some((issue) => issue.kind === "missing_premise"))
    lines.push("Provide evidence for a missing premise or register a matching capability. Each listed gap belongs to an attempted branch; filling one gap does not by itself prove the whole task can be completed.");
  const cnlText = lines.join("\n");
  const rows = [{ id: ref2("diagnosis"), type: "diagnostic.summary", status: status ?? "unknown", complete, attempted: calls.length, achieved: achievements.filter((a) => a.kind === "want").length, scope: "active-evidence-and-attempted-branches", detail }];
  const writer = createValueWriter("diagnostic_value"), variables3 = /* @__PURE__ */ new Map();
  let serial = 0;
  const lower = (value) => {
    if (isVar(value)) {
      if (!variables3.has(value.$var)) variables3.set(value.$var, "v_" + (variables3.size + 1));
      return { $var: variables3.get(value.$var) };
    }
    if (isData(value) || value === null || Array.isArray(value)) return writer.write(value);
    return value;
  };
  const pattern = (value) => {
    const id = "diagnostic_pattern_" + ++serial;
    rows.push({ id: ref2(id), type: "diagnostic.pattern", ...Object.fromEntries(Object.entries(value).map(([key, term]) => [key, lower(term)])) });
    return ref2(id);
  };
  if (probeStatus) rows.push({ id: ref2("investigation_probe"), type: "diagnostic.investigation-probe", status: probeStatus });
  if (coverage) rows.push({ id: ref2("diagnostic_coverage"), type: "diagnostic.coverage", ...coverage, goal: pattern(coverage.goal) });
  investigations.forEach((row, index) => rows.push({
    id: ref2("investigation_" + (index + 1)),
    type: "diagnostic.investigation",
    declaration: row.declaration,
    role: row.role,
    cost: row.cost,
    status: row.status,
    ...row.mode && { mode: row.mode },
    obligation: pattern(row.obligation),
    demand: pattern(row.demand)
  }));
  achievements.forEach((row, index) => rows.push({ id: ref2("achievement_" + (index + 1)), type: "diagnostic.achievement", ...row, ...row.pattern ? { pattern: pattern(row.pattern) } : {} }));
  issues.forEach((issue, index) => {
    const id = "issue_" + (index + 1), fields2 = Object.fromEntries(["wire", "concept", "role", "provider", "parameter", "category", "operation"].filter((key) => typeof issue[key] === "string").map((key) => [key, issue[key]]));
    const obligation = issue.pattern && pattern(issue.pattern);
    const coverageId = issue.effectCoverage && ref2(id + "_coverage");
    if (coverageId) rows.push({ id: coverageId, type: "diagnostic.coverage", ...issue.effectCoverage, goal: obligation });
    rows.push({
      id: ref2(id),
      type: "diagnostic.issue",
      kind: issue.kind,
      stage: issue.stage,
      message: issue.message,
      ...fields2,
      ...issue.scope && { scope: writer.write(issue.scope) },
      ...obligation && { pattern: obligation },
      ...coverageId && { coverage: coverageId }
    });
    (issue.candidates ?? []).slice(0, 64).forEach((candidate, at) => rows.push({ id: ref2(id + "_option_" + (at + 1)), type: "diagnostic.option", issue: ref2(id), order: at + 1, value: lower(candidate.value) }));
    (issue.policies ?? []).forEach((name, at) => rows.push({ id: ref2(id + "_policy_" + (at + 1)), type: "diagnostic.policy", issue: ref2(id), name }));
  });
  rows.push({ id: ref2("diagnostic_cnl"), type: "diagnostic.cnl", language: "en", text: cnlText });
  return { status, complete, issues, achievements, coverage, investigations, probeStatus, cnlText, diagnosticText: serializeCircuit(rows) + emitSemantic(writer.wires) };
}

// lib/engine.mjs
var ref3 = (id) => ({ $ref: id });
function newExecutionId() {
  if (typeof globalThis.crypto?.randomUUID !== "function")
    throw Error("Supply an executionId when cryptographic UUID generation is unavailable");
  return "exec_" + globalThis.crypto.randomUUID().replaceAll("-", "_");
}
async function runAgent({ catalogText, preparedCatalog, requestText, contextText = "", domainContextText = "", invoke, executionId, limits = {}, readOnly = false, onEvent, onDebug, onState, journal, resume, knowledgeStore, knowledgeStrategy = relevantRetrievalPatterns, planIntuition, branchHint, captureContractProof = false, signal, clock = () => Date.now(), monotonicClock = () => globalThis.performance?.now() ?? Date.now() }) {
  if (typeof knowledgeStrategy !== "function") throw new TypeError("knowledgeStrategy must be a function");
  if (typeof monotonicClock !== "function") throw Error("monotonicClock must be a function");
  const sliceStartedAt = monotonicClock();
  if (!Number.isFinite(sliceStartedAt)) throw Error("Invalid monotonic clock");
  const suppliedExecutionId = executionId !== void 0;
  executionId ??= newExecutionId();
  let catalog, catalogProblem;
  try {
    catalog = preparedCatalog ? instantiatePreparedCatalog(preparedCatalog, catalogText) : loadCatalog(catalogText);
  } catch (error) {
    catalog = loadCatalog("");
    catalogProblem = error;
    catalogProblem.status = "invalid_catalog";
  }
  if (typeof invoke !== "function" || !/^[A-Za-z_][A-Za-z0-9_.-]*$/.test(executionId) || typeof clock !== "function")
    throw Error("Invoker, clock and stable execution identifier are required");
  let startedAt = clock();
  if (!Number.isFinite(startedAt) || startedAt < 0)
    throw Error("Invalid execution clock");
  let state = createBeliefState(catalog, [], { clock }), view = state, controls, request, bounds = { maxSteps: 40, planner: {}, global: {}, inference: {} };
  const events = [], plans = [], observations = [], calls = [], derivations = [], assessments = [], changes = [], retrievals = [];
  const attempts = /* @__PURE__ */ new Map(), retryCounts = /* @__PURE__ */ new Map(), replayCounts = /* @__PURE__ */ new Map(), taskBindings = /* @__PURE__ */ new Map(), exhaustedRetries = /* @__PURE__ */ new Set(), completedTasks = /* @__PURE__ */ new Set(), rememberedPure = /* @__PURE__ */ new Map(), disabled = /* @__PURE__ */ new Set(), disabledModels = /* @__PURE__ */ new Set(), retrievalSeen = /* @__PURE__ */ new Set();
  let coverage = createCoverageLedger(), step = 0, iteration = 0, status = "running", detail = "", recovery = null, pending = null, replay = null, inferredRevision = -1, inferredEvidence = "", inferredExpiration = -1, spentCost = 0, hydratedFacts = 0, stepsAtEntry = 0;
  let generation = 0, identity = null, journalActive = false, journalBroken = false, failure = null, initialized = false;
  const remainingTime = () => bounds.timeBudgetMs == null ? Infinity : Math.max(0, bounds.timeBudgetMs - Math.max(0, monotonicClock() - sliceStartedAt));
  const timeExpired = () => remainingTime() <= 0;
  function recordUpdate(update) {
    const evidence = [.../* @__PURE__ */ new Set([...update.added ?? [], ...update.updated ?? []])].map((id) => state.getRecord(id)).filter(Boolean).map((record3) => ({ fact: record3.id, observedAt: record3.observedAt, source: record3.source }));
    changes.push({ iteration, ...update, revision: update.revision ?? state.revision, evidence });
  }
  const emitDebug = typeof onDebug === "function";
  async function debugEvent(row, detail2) {
    try {
      await onDebug(structuredClone(row), detail2 && structuredClone(detail2));
    } catch {
    }
  }
  let planningElapsedMs;
  async function event(kind, data = {}, debug) {
    const row = { id: ref3("event_" + (events.length + 1)), type: "agent.event", order: events.length + 1, kind, iteration, ...data };
    events.push(row);
    if (onEvent) await onEvent(structuredClone(row));
    if (emitDebug) await debugEvent(row, debug);
  }
  const packed = (call) => call ? { tool: call.tool.id, args: call.args, operation: call.operation, bindings: [...call.bindings], support: call.support, argv: call.argv ?? [], purpose: call.purpose ?? "task", recoveryOf: call.recoveryOf ?? null } : null;
  const unpacked = (call) => {
    if (!call)
      return null;
    const tool = catalog.toolById.get(call.tool);
    if (!tool)
      throw Error("Checkpoint names an undeclared tool");
    return { ...call, tool, bindings: new Map(call.bindings) };
  };
  function snapshot() {
    return { format: 3, initialized, status, detail, startedAt, step, iteration, spentCost, hydratedFacts, state: state.exportSnapshot(), events, plans, observations, calls, derivations, assessments, changes, retrievals, attempts: [...attempts].map(([key, value]) => [key, { tool: value.tool.id, args: value.args, signatures: [...value.signatures] }]), retryCounts: [...retryCounts], taskBindings: [...taskBindings], replayCounts: [...replayCounts], exhaustedRetries: [...exhaustedRetries], completedTasks: [...completedTasks], rememberedPure: [...rememberedPure], disabled: [...disabled], disabledModels: [...disabledModels], retrievalSeen: [...retrievalSeen], coverage: coverage.exportSnapshot(), recovery: packed(recovery), pending: packed(pending) };
  }
  async function checkpoint() {
    if (!journalActive || journalBroken || !initialized)
      return;
    try {
      const text = await encodeCheckpoint({ executionId, generation: generation + 1, identity, snapshot: snapshot() });
      const saved = await journal.save(executionId, text, { expectedGeneration: generation });
      if (saved.generation !== generation + 1)
        throw Error("Journal returned an inconsistent checkpoint generation");
      generation = saved.generation;
    } catch (error) {
      journalBroken = true;
      error.status ??= "persistence_error";
      throw error;
    }
  }
  async function finish({ persist = true } = {}) {
    if (persist)
      try {
        await checkpoint();
      } catch (error) {
        status = error.status;
        detail = error.message;
      }
    if (typeof onState === "function") {
      try {
        await onState(state.exportSnapshot(), { initialized });
      } catch (error) {
        status = "state_export_error";
        detail = "The state observer rejected the confirmed snapshot: " + error.message;
      }
    }
    const reportMode = controls?.get("execution.report") ?? "full", full = reportMode === "full";
    const facts = full ? view.active().map((r) => r.fact) : [], history = full ? state.history() : [], serializeState = requiresNative(facts) ? makeNativeObservation : makeObservation;
    const reportDerivations = full ? derivations : [], reportChanges = full ? changes : [];
    const diagnosis = buildDiagnostics({ status, detail, assessments, calls, events, failure, catalog });
    if (emitDebug)
      await debugEvent(
        { type: "agent.debug", kind: "execution_result", iteration, beliefRevision: state.revision, outcome: status },
        { objective: assessments.at(-1)?.objective, issues: diagnosis.issues, elapsedMs: status === "solved" ? void 0 : planningElapsedMs }
      );
    return { status, detail, executionId, ...captureContractProof && { contractProofCapture: true }, steps: step, spentCost, checkpointGeneration: generation, reportMode, reportOmissions: full ? [] : ["facts", "history", "changes", "derivations", "progress proofs", "stateText"], metrics: { state: state.metrics(), freshness: view.freshnessMetrics?.() ?? null }, plans, observations, calls, derivations: reportDerivations, assessments, changes: reportChanges, retrievals, controlsText: controls?.text ?? "", facts, history, beliefRevision: state.revision, failure, diagnosis, diagnosticText: diagnosis.diagnosticText, cnlText: diagnosis.cnlText, traceText: serializeCircuit(events), progressText: makeProgressText({ executionId, request, assessments: full ? assessments : [], changes: reportChanges, derivations: reportDerivations, history, status, detail }), reportText: serializeCircuit([{ id: ref3("report"), type: "agent.report", execution: executionId, status, steps: step, plans: plans.length, observations: observations.length, beliefRevision: state.revision, detail }]), stateText: full ? serializeState({ operation: executionId + "_final", tool: "agent.memory", outcome: status.replaceAll("-", "_"), facts }) : "" };
  }
  function restore(saved) {
    if (saved?.format !== 3 || saved.initialized === false || !Number.isSafeInteger(saved.step) || saved.step < 0 || !Number.isSafeInteger(saved.iteration) || saved.iteration < 0 || !Number.isFinite(saved.startedAt) || !Number.isFinite(saved.spentCost))
      throw Error("Invalid executive checkpoint");
    state = createBeliefState(catalog, [], { clock, snapshot: saved.state, indexed: controls.get("knowledge.index") === "role" });
    startedAt = saved.startedAt;
    step = saved.step;
    iteration = saved.iteration;
    spentCost = saved.spentCost;
    hydratedFacts = saved.hydratedFacts ?? 0;
    status = saved.status;
    detail = saved.detail;
    for (const [name, target] of Object.entries({ events, plans, observations, calls, derivations, assessments, changes, retrievals }))
      target.push(...saved[name]);
    for (const [key, value] of saved.attempts)
      attempts.set(key, { ...value, tool: catalog.toolById.get(value.tool), signatures: new Set(value.signatures) });
    for (const [key, value] of saved.taskBindings ?? [])
      taskBindings.set(key, value);
    for (const [key, value] of saved.retryCounts)
      retryCounts.set(key, value);
    for (const [key, value] of saved.replayCounts ?? [])
      replayCounts.set(key, value);
    for (const [key, value] of saved.rememberedPure)
      rememberedPure.set(key, value);
    for (const [name, target] of Object.entries({ exhaustedRetries, completedTasks, disabled, disabledModels, retrievalSeen }))
      for (const value of saved[name])
        target.add(value);
    for (const id of disabledModels)
      catalog.transitions.delete(id);
    coverage = createCoverageLedger({ snapshot: saved.coverage });
    recovery = unpacked(saved.recovery);
    pending = unpacked(saved.pending);
  }
  const cap = (requested, host) => host === void 0 ? requested : Math.min(requested, host);
  try {
    if (catalogProblem) throw catalogProblem;
    if (onState !== void 0 && typeof onState !== "function") throw Error("onState must be a function");
    if (invoke.catalogSource !== void 0 && invoke.catalogSource !== catalogText)
      throw Error("Invoker bindings were compiled against a different catalog; rebuild bindings for this catalog");
    if (journal && !suppliedExecutionId) {
      const error = new Error("A journal requires an explicit stable executionId; a new task must have a new identifier");
      error.status = "invalid_input";
      throw error;
    }
    throwIfAborted(signal);
    if (signal != null && (typeof signal.addEventListener !== "function" || typeof signal.removeEventListener !== "function" || typeof signal.aborted !== "boolean"))
      throw Error("Expected an AbortSignal");
    controls = compileControls(requestText, contextText);
    applyControlPolicies(catalog, controls);
    if (readOnly) {
      catalog.policies.scopes.set("task:write", false);
      catalog.policies.scopes.set("query:write", false);
    }
    applyToolAvailability(catalog, invoke.availability);
    request = compileRequest(requestText, catalog);
    bounds = { maxSteps: cap(controls.get("execution.max-steps"), limits.maxSteps), planner: { maxDepth: controls.get("planning.max-depth"), maxExpansions: controls.get("planning.max-expansions"), maxSolutions: controls.get("planning.max-solutions") }, global: { maxStates: controls.get("planning.max-states"), maxDepth: controls.get("planning.global-depth"), maxGroundings: controls.get("planning.max-groundings") }, inference: { maxRounds: controls.get("inference.max-rounds"), maxMatches: controls.get("inference.max-matches"), maxDerived: controls.get("inference.max-derived"), strategy: controls.get("inference.strategy") } };
    for (const family of ["planner", "global", "inference"])
      for (const [key, value] of Object.entries(limits[family] ?? {})) {
        if (!Object.hasOwn(bounds[family], key))
          throw Error("Unknown host budget " + family + "." + key);
        bounds[family][key] = key === "strategy" ? value : cap(bounds[family][key], value);
      }
    if (!Number.isSafeInteger(bounds.maxSteps) || bounds.maxSteps < 0)
      throw Error("Invalid invocation budget");
    const costCaps = [controls.get("execution.max-cost"), limits.maxCost].filter((value) => value !== null && value !== void 0);
    if (costCaps.some((value) => typeof value !== "number" || !Number.isFinite(value) || value < 0)) throw Error("Invalid invocation cost budget");
    bounds.maxCost = costCaps.length ? Math.min(...costCaps) : null;
    bounds.callTimeoutMs = cap(controls.get("execution.call-timeout"), limits.callTimeoutMs);
    const timeCaps = [controls.get("execution.time-budget"), limits.timeBudgetMs].filter((value) => value !== null && value !== void 0);
    if (timeCaps.some((value) => typeof value !== "number" || !Number.isFinite(value) || value < 1)) throw Error("Invalid execution time budget");
    bounds.timeBudgetMs = timeCaps.length ? Math.min(...timeCaps) : null;
    bounds.maxExamined = cap(controls.get("retrieval.max-examined"), limits.maxExamined);
    if (!Number.isSafeInteger(bounds.callTimeoutMs) || bounds.callTimeoutMs < 1 || bounds.callTimeoutMs > 2147483647 || !Number.isSafeInteger(bounds.maxExamined) || bounds.maxExamined < 1 || bounds.maxExamined > 1e6)
      throw Error("Invalid adapter timeout or retrieval examination budget");
    if (controls.get("execution.persistence") === "durable" && !journal?.durable) {
      const error = new Error("Durable persistence requires a durable journal supplied by the host");
      error.status = "needs_persistence";
      throw error;
    }
    if (controls.get("knowledge.store") === "external" && typeof knowledgeStore?.query !== "function") {
      const error = new Error("External knowledge requires a store supplied by the host");
      error.status = "needs_store";
      throw error;
    }
    if (journal) {
      if (typeof journal.load !== "function" || typeof journal.save !== "function")
        throw Error("Invalid journal interface");
      identity = await fingerprintExecution({ catalogText, requestText, contextText, domainContextText, readOnly });
      const existing = await journal.load(executionId), mode = resume === void 0 ? controls.get("execution.resume") : resume === true ? "require" : resume === false ? "never" : resume;
      if (!["auto", "require", "never"].includes(mode))
        throw Error("Invalid resume policy");
      if (existing && mode === "never") {
        const error = new Error("Execution already has a checkpoint and resume is forbidden");
        error.status = "persistence_conflict";
        throw error;
      }
      if (!existing && mode === "require") {
        const error = new Error("Required checkpoint does not exist");
        error.status = "needs_checkpoint";
        throw error;
      }
      if (existing) {
        const decoded = await decodeCheckpoint(existing.text, { executionId, identity });
        generation = decoded.generation;
        restore(decoded.snapshot);
      }
      journalActive = true;
    }
    if (!generation) {
      let include = function(reference) {
        if (!reference?.$ref || selected.has(reference.$ref))
          return;
        const wire = request.byId.get(reference.$ref);
        if (!wire || !["semantic-goal.info", "semantic-goal.attachment"].includes(wire.type))
          throw Error("A given fact must have ground info/attachment references");
        selected.add(reference.$ref);
        for (const value of Object.values(wire))
          for (const item of Array.isArray(value) ? value : [value])
            if (item?.$ref && item.$ref !== wire.id.$ref)
              include(item);
      };
      const legacy = projectSemanticContext(parseContextDetailed(contextText), catalog), native = parseNativeFacts(domainContextText, { catalog }), context = { entries: [...legacy.entries, ...native.entries], facts: [...legacy.facts, ...native.facts] }, metadataByFact = new Map(context.entries.map((entry) => [stableKey(entry.fact), { observedAt: entry.observedAt, source: entry.source }]));
      state = createBeliefState(catalog, [], { clock, indexed: controls.get("knowledge.index") === "role" });
      recordUpdate(state.integrate(context.facts, { metadataByFact, observedAt: null, source: "context" }));
      const selected = /* @__PURE__ */ new Set();
      const given = request.root.given === void 0 ? [] : Array.isArray(request.root.given) ? request.root.given : [request.root.given];
      for (const reference of given)
        if (request.byId.get(reference.$ref)?.type === "semantic-goal.info")
          include(reference);
      if (selected.size) {
        const context2 = projectSemanticContext(parseContextDetailed(emitSemantic(request.wires.filter((w) => selected.has(w.id.$ref)), { sourceText: requestText })), catalog);
        recordUpdate(state.integrate(context2.facts, { metadataByFact: new Map(context2.entries.map((entry) => [stableKey(entry.fact), { observedAt: entry.observedAt, source: entry.source }])), observedAt: null, source: "request" }));
      }
    }
    view = createFreshnessView(state, controls, { clock, startedAt });
    initialized = true;
    if (status === "solved")
      taskBindings.clear();
    status = "running";
    detail = "";
    stepsAtEntry = step;
    if (generation) {
      if (pending) {
        if (pending.tool.kind === "write" && controls.get("execution.on-uncertain") === "stop") {
          status = "needs_observation";
          detail = "The request stops before replaying or reconciling an interrupted write";
          return finish();
        }
        if (pending.recoveryOf || pending.tool.kind !== "write")
          replay = pending;
        else if (pending.tool.reconcile) {
          recovery = pending;
          pending = null;
          iteration++;
        } else if (pending.tool.idempotent)
          replay = pending;
        else {
          status = "needs_observation";
          detail = "The interrupted write has no declared reconciliation or idempotent replay contract";
          return finish();
        }
      }
      await event("resumed", { detail: "checkpoint generation " + generation });
    }
  } catch (error) {
    status = error.status ?? "invalid_input";
    detail = error.message;
    failure = error.goalIssue ?? null;
    return finish({ persist: journalActive });
  }
  async function infer() {
    const freshness = view.sync();
    const evidence = String(freshness.cursor);
    if (state.revision === inferredRevision && evidence === inferredEvidence)
      return true;
    if (freshness.expirationRevision !== inferredExpiration)
      retrievalSeen.clear();
    const before = state.revision, result = saturate(catalog, view, bounds.inference);
    for (const derivation of result.derivations) {
      const record3 = view.findExact(derivation.conclusion);
      if (record3)
        derivations.push({ ...derivation, conclusion: record3.id, iteration });
    }
    if (state.revision !== before) {
      const delta = state.changesSince(before), update = { revision: state.revision, added: delta.added.map((record3) => record3.id), removed: delta.removed.map((record3) => record3.id), updated: delta.updated.map((record3) => record3.id) };
      recordUpdate(update);
      coverage.invalidateAffected(update, state);
    }
    if (result.status !== "ok") {
      status = result.status;
      detail = result.detail;
      return false;
    }
    inferredRevision = state.revision;
    const freshAfter = view.sync();
    inferredEvidence = String(freshAfter.cursor);
    inferredExpiration = freshAfter.expirationRevision;
    if (result.added.length)
      await event("inferred", { added: result.added.length, beliefRevision: state.revision });
    return true;
  }
  function single(tool, args, purpose, goal) {
    const needs = actualNeeds(tool, args, view);
    if (!needs)
      return null;
    const policy = assessTool(tool, args, view, catalog, purpose), node = { id: "call_1", tool, args, depends: [], support: needs.support, outputs: tool.outputs.map((port) => ({ id: "call_1_output_" + port.name, name: port.name, datatype: port.datatype })), cost: policy.cost, policies: policy.reasons };
    return { status: "planned", complete: true, cost: policy.cost, nodes: [node], first: node, proof: goal ? { kind: "tool", wanted: goal, provider: tool.id, call: node.id, cost: policy.cost, policies: policy.reasons, children: needs.support.map((id) => ({ kind: "fact", wanted: state.getRecord(id).fact, fact: id, children: [] })) } : null };
  }
  function missingNeed(tool, args) {
    const env = inputBindings(tool, args);
    for (const wanted of tool.needs) {
      const goal = subst(wanted, env);
      let found = false;
      for (const record3 of view.candidates(goal)) {
        const next = new Map(env);
        if (matchRecord(goal, record3.fact, next)) {
          for (const [key, value] of next)
            env.set(key, value);
          found = true;
          break;
        }
      }
      if (!found)
        return goal;
    }
    return null;
  }
  async function retrieve(pattern) {
    const signature = stableKey(pattern);
    let cursor = null, snapshotId;
    do {
      if (timeExpired()) {
        status = "budget";
        detail = "Cooperative execution time slice exhausted during retrieval";
        return false;
      }
      if (coverage.pages >= controls.get("retrieval.max-pages") || hydratedFacts >= controls.get("retrieval.max-facts")) {
        status = "budget";
        detail = "External retrieval budget exhausted";
        return false;
      }
      const limit = Math.min(controls.get("retrieval.page-size"), controls.get("retrieval.max-facts") - hydratedFacts);
      const page = await withDeadline((adapterSignal) => knowledgeStore.query(pattern, { limit, cursor, maxExamined: bounds.maxExamined, signal: adapterSignal, ...snapshotId ? { snapshot: snapshotId } : {} }), { timeoutMs: Math.max(1, Math.min(bounds.callTimeoutMs, Math.ceil(remainingTime()))), signal, label: "Knowledge query" });
      if (!Array.isArray(page.records) || page.records.length > limit || typeof page.complete !== "boolean" || typeof page.snapshot !== "string" || !page.snapshot.length || typeof page.source !== "string" || !page.source.length || !Number.isFinite(page.observedAt) || page.observedAt < 0 || page.observedAt > clock())
        throw Error("Malformed external fact-store page");
      for (const record3 of page.records)
        if (record3.observedAt !== null && record3.observedAt !== void 0 && (!Number.isFinite(record3.observedAt) || record3.observedAt < 0 || record3.observedAt > clock()) || record3.source !== void 0 && (typeof record3.source !== "string" || !record3.source.length))
          throw Error("Malformed external evidence metadata");
      if (snapshotId && snapshotId !== page.snapshot) {
        status = "needs_observation";
        detail = "External knowledge changed during exhaustive traversal";
        return false;
      }
      snapshotId = page.snapshot;
      if (page.complete && page.nextCursor !== null || !page.complete && (typeof page.nextCursor !== "string" || page.nextCursor === cursor))
        throw Error("External store returned a non-progressing cursor");
      const facts = page.records.map((record3) => record3.fact);
      if (facts.some((fact) => !matchRecord(pattern, fact, /* @__PURE__ */ new Map())))
        throw Error("External store returned facts outside its requested scope");
      const trial = createCoverageLedger({ snapshot: coverage.exportSnapshot() }), accepted = trial.accept({ scope: pattern, source: page.source, snapshot: page.snapshot, cursor: cursor ?? "start", nextCursor: page.nextCursor, complete: page.complete, observedAt: page.observedAt, explicitTime: true, authority: "store", start: "start" }, facts, state);
      if (accepted.restart) {
        status = "needs_observation";
        detail = "External source lost its snapshot";
        return false;
      }
      const metadataByFact = new Map(page.records.map((record3) => [stableKey(record3.fact), { source: record3.source ?? page.source, observedAt: record3.observedAt ?? null }]));
      const update = state.integrate(facts, { metadataByFact, invalidate: accepted.invalidate });
      trial.invalidateAffected(update, state, { except: { source: page.source, scope: pattern } });
      coverage = trial;
      hydratedFacts += facts.length;
      recordUpdate(update);
      retrievals.push({ iteration, scope: pattern, source: page.source, snapshot: page.snapshot, cursor: cursor ?? "start", nextCursor: page.nextCursor, complete: page.complete, records: facts.length });
      await event("retrieved", { added: update.added.length, removed: update.removed.length, beliefRevision: state.revision, detail: page.source + "; " + facts.length + " records; " + (page.complete ? "complete" : "partial") });
      cursor = page.nextCursor;
      await checkpoint();
    } while (cursor !== null);
    retrievalSeen.add(signature);
    return true;
  }
  while (true) {
    let objective, plan, call, assessment, planningStarted, purpose = "task", replaying = false;
    planningElapsedMs = void 0;
    try {
      throwIfAborted(signal);
      if (timeExpired()) {
        status = "budget";
        detail = "Cooperative execution time slice exhausted; confirmed evidence is retained";
        return finish();
      }
      if (!await infer())
        return finish();
      if (!recovery && !replay) {
        const assessmentStarted = emitDebug ? monotonicClock() : void 0;
        objective = nextObjective(request, catalog, view, completedTasks, { taskBindings, taskBindingMode: () => controls.get("execution.task-binding"), queryCandidates: (pattern, wire) => state.candidates(pattern).filter((record3) => view.eligible(record3, pattern.concept, wire.id.$ref)), queryGuard: createQueryGuard({ catalog, state: view, controls, coverage, clock, startedAt, retrievalSeen }) });
        const { search, ...publicObjective } = objective;
        assessment = { iteration, beliefRevision: state.revision, objective: structuredClone(publicObjective) };
        assessments.push(assessment);
        if (emitDebug)
          await debugEvent(
            { type: "agent.debug", kind: "assessed", iteration, beliefRevision: state.revision },
            { objective: publicObjective, elapsedMs: Math.max(0, monotonicClock() - assessmentStarted) }
          );
        if (objective.ready) {
          status = "solved";
          await event("finished", { beliefRevision: state.revision });
          return finish();
        }
        purpose = objective.query ? "query" : "task";
        if (emitDebug) planningStarted = monotonicClock();
        if (controls.get("knowledge.store") === "external") {
          const maxPatterns = controls.get("retrieval.max-patterns");
          const frontiers = objective.query ? lookupGoalPattern({ goal: objective.pattern ?? objective.goal }) : knowledgeStrategy({ catalog, state: view, goal: objective.goal, maxDepth: controls.get("retrieval.max-depth"), maxPatterns, maxExpansions: controls.get("retrieval.max-expansions") });
          if (!Array.isArray(frontiers) || frontiers.length > maxPatterns)
            throw new TypeError("Knowledge strategy returned invalid or excessive retrieval patterns");
          const candidate = frontiers.find((item) => !retrievalSeen.has(stableKey(item.pattern)));
          if (candidate && coverage.pages < controls.get("retrieval.max-pages") && hydratedFacts < controls.get("retrieval.max-facts")) {
            if (!await retrieve(candidate.pattern))
              return finish();
            iteration++;
            continue;
          }
          if (candidate && objective.reason === "retrieve_query") {
            status = "budget";
            detail = "Mandatory source coverage exceeds the remaining retrieval budget";
            return finish();
          }
        }
      }
      if (step >= bounds.maxSteps && !replay) {
        status = "budget";
        detail = "Invocation budget exhausted";
        return finish();
      }
      let operation = executionId + "_operation_" + (step + 1);
      let contractPlan;
      if (replay) {
        call = replay;
        operation = call.operation;
        purpose = call.purpose ?? "task";
        replay = null;
        replaying = true;
        assessment = { iteration, beliefRevision: state.revision, status: "replaying", objective: { ready: false, reason: "resume_call", trace: [] } };
        assessments.push(assessment);
        plan = single(call.tool, call.args, purpose, null);
        if (!plan) {
          status = "needs_observation";
          detail = "Interrupted call no longer has confirmed preconditions";
          return finish();
        }
      } else if (recovery) {
        if (controls.get("execution.on-uncertain") === "stop") {
          status = "needs_observation";
          detail = "The request stops on uncertain effects";
          return finish();
        }
        assessment = { iteration, beliefRevision: state.revision, status: "reconciling", objective: { ready: false, reason: "reconcile", trace: [] } };
        assessments.push(assessment);
        const tool = catalog.toolById.get(recovery.tool.reconcile.tool), args = {};
        for (const parameter of tool.params)
          if (parameter.default !== void 0)
            args[parameter.name] = parameter.default;
        args[recovery.tool.reconcile.port] = recovery.operation;
        const needs = actualNeeds(tool, args, view);
        if (!needs) {
          status = "needs_observation";
          detail = "Reconciliation has unconfirmed preconditions";
          return finish();
        }
        call = { tool, args, operation, ...needs, recoveryOf: recovery.operation };
        plan = single(tool, args, "task", null);
      } else {
        const excluded = new Set(exhaustedRetries);
        for (const [key2, attempt] of attempts)
          if (attempt.signatures.has(actionFingerprint(attempt.tool, attempt.args, view, catalog)))
            excluded.add(key2);
        for (const [key2, ids] of rememberedPure)
          if (ids.every((id) => view.eligible(state.getRecord(id))))
            excluded.add(key2);
        if (!objective.query && conflictingGoals(objective.goals ?? [objective.goal], catalog)) {
          status = "inconsistent_goal";
          detail = "The goal requests incompatible values for one state identity";
          return finish();
        }
        const planningMode = controls.get("planning.mode"), useGlobal = !objective.query && (planningMode === "global" || planningMode === "auto" && objective.goals?.length > 1 && supportsGlobalGoals(catalog, objective.goals));
        if (objective.search) {
          plan = single(objective.search.tool, objective.search.args, "query", objective.goal);
          if (!plan) {
            const need = missingNeed(objective.search.tool, objective.search.args);
            plan = need ? planNext({ catalog, state: view, goal: need, disabled, excluded, purpose: "query", limits: bounds.planner, planIntuition, shouldStop: timeExpired }) : null;
          }
        } else if (useGlobal) {
          plan = planGlobal({ catalog, state: view, goals: objective.goals, disabled, excluded, purpose, limits: bounds.global, shouldStop: timeExpired });
          if (["blocked", "not_applicable"].includes(plan.status)) {
            const frontier = (objective.missing ?? [objective.goal]).map((goal) => planNext({ catalog, state: view, goal, disabled, excluded, purpose, limits: bounds.planner, planIntuition, shouldStop: timeExpired })).filter((candidate) => candidate.status === "planned" && candidate.first.tool.kind !== "write").sort((a, b) => a.cost - b.cost);
            if (frontier.length)
              plan = frontier[0];
            else if (plan.status === "not_applicable" || globalModelCoverage(catalog, objective.goals).missing.length) {
              plan = { ...plan, status: "needs_model", detail: "The conjunction needs complete transition models for its mutating tools" };
            }
          }
        } else {
          plan = planNext({
            catalog,
            state: view,
            goal: objective.goal,
            disabled,
            excluded,
            purpose,
            limits: bounds.planner,
            planIntuition,
            branchHint,
            captureContractProof,
            shareGroundedFacts: controls.get("planning.grounded-fact-sharing"),
            shouldStop: timeExpired
          });
          if (captureContractProof) contractPlan = plan;
        }
        assessment.search = plan ? Object.fromEntries(["status", "complete", "expansions", "solutions", "candidates", "sharedGroundedFacts", "branchHint", "failure"].filter((key2) => plan[key2] !== void 0).map((key2) => [key2, plan[key2]])) : null;
        if (plan?.status === "blocked" && !useGlobal && !objective.search && catalog.investigations.length) {
          const investigation = planInvestigation({
            catalog,
            state: view,
            goal: objective.goal,
            blocked: plan,
            disabled,
            excluded,
            limits: bounds.planner,
            planIntuition,
            shouldStop: timeExpired,
            allowUnimplementedEvidence: controls.get("interpretation.mode") !== "strict",
            remainingCost: bounds.maxCost === null ? Infinity : bounds.maxCost - spentCost,
            frontierLimits: {
              maxDepth: controls.get("retrieval.max-depth"),
              maxPatterns: controls.get("retrieval.max-patterns"),
              maxExpansions: controls.get("retrieval.max-expansions")
            }
          });
          if (investigation) {
            assessment.investigation = investigation.discovery;
            plan = investigation.plan;
            purpose = "query";
          }
        }
        if (plan?.status === "blocked" && !useGlobal && !objective.search && controls.get("planning.partial-frontier") === "required") {
          const partial = planPartialFrontier({
            catalog,
            state: view,
            goal: objective.goal,
            blocked: plan,
            purpose,
            disabled,
            excluded,
            limits: bounds.planner,
            planIntuition,
            shouldStop: () => timeExpired() || signal?.aborted,
            remainingCost: bounds.maxCost === null ? Infinity : bounds.maxCost - spentCost,
            frontierLimits: {
              maxDepth: controls.get("retrieval.max-depth"),
              maxPatterns: controls.get("retrieval.max-patterns"),
              maxExpansions: controls.get("retrieval.max-expansions")
            }
          });
          if (partial) {
            assessment.partialFrontier = partial.discovery;
            plan = partial.plan;
            purpose = "query";
          }
        }
        if (planningStarted !== void 0) planningElapsedMs = Math.max(0, monotonicClock() - planningStarted);
        if (!plan || plan.status !== "planned") {
          status = plan?.status ?? "blocked";
          detail = plan?.detail ?? (status === "budget" ? "Planning search exhausted its budget" : "No eligible continuation under current observations");
          return finish();
        }
        const selected = plan.first;
        if (selected.tool.search) {
          if (coverage.pages >= controls.get("retrieval.max-pages") || hydratedFacts >= controls.get("retrieval.max-facts")) {
            status = "budget";
            detail = "Source retrieval budget exhausted";
            return finish();
          }
          if (selected.tool.search.pageSize)
            selected.args[selected.tool.search.pageSize] = Math.min(controls.get("retrieval.page-size"), controls.get("retrieval.max-facts") - hydratedFacts);
        }
        const needs = actualNeeds(selected.tool, selected.args, view);
        if (!needs) {
          status = "needs_observation";
          detail = "A selected precondition expired or changed before invocation";
          return finish();
        }
        call = { tool: selected.tool, args: selected.args, operation, bindings: needs.bindings, ...plan === contractPlan && { contractNeeds: needs.support }, support: [.../* @__PURE__ */ new Set([...needs.support, ...objective.support])] };
      }
      assessment.proof = plan.proof ?? null;
      if (plan.intuition) assessment.intuition = plan.intuition;
      assessment.selectedCall = plan.first.id;
      const policy = assessTool(call.tool, call.args, view, catalog, recovery ? "task" : purpose);
      if (!policy.allowed) {
        status = "blocked";
        detail = "The selected tool is forbidden by an execution policy";
        failure = { kind: "forbidden_tool", stage: "execution", provider: call.tool.id, policies: policy.reasons, detail };
        return finish();
      }
      const maxCost = bounds.maxCost;
      if (timeExpired()) {
        status = "budget";
        detail = "Cooperative execution time slice exhausted before the next invocation";
        return finish();
      }
      if (maxCost !== null && spentCost + policy.cost > maxCost) {
        status = "budget";
        detail = "Invocation cost budget exhausted";
        return finish();
      }
      if (replaying && (replayCounts.get(operation) ?? 0) >= controls.get("execution.max-replays")) {
        status = "budget";
        detail = "Interrupted operation replay budget exhausted";
        return finish();
      }
      for (const outcome2 of call.tool.outcomes.values())
        for (const pattern of outcome2.invalidate)
          if (!isGround(subst(pattern, call.bindings))) {
            status = "invalid_plan";
            detail = "Invalidation is not grounded before invoking " + call.tool.name;
            return finish();
          }
      const text = compiledText(plan, executionId, iteration, state.revision, recovery ? "reconcile" : replaying ? "resume_call" : objective.reason, operation);
      const executableCall = decodeSelectedCall(text, catalog);
      call = { ...call, ...executableCall, purpose: call.purpose ?? purpose };
      plans.push({
        iteration,
        text,
        selected: call.tool.name,
        goal: objective?.goal ?? null,
        proof: plan.proof ?? null,
        ...plan.intuition && { intuition: plan.intuition }
      });
      await event(
        "planned",
        { operation, tool: call.tool.name, beliefRevision: state.revision, detail: recovery ? "reconciliation" : plan.mode === "global" ? "global_conjunction" : "observation_frontier" },
        emitDebug && { planSop: text, search: assessment.search, elapsedMs: planningElapsedMs }
      );
      const invocation = { ...executableCall, args: Object.fromEntries(Object.entries(executableCall.args).map(([name, value]) => [name, unboxData(value)])) };
      const reservation = { pending, step, spentCost, calls: calls.length, replayCount: replayCounts.get(operation) };
      if (!replaying) {
        calls.push({ operation, tool: call.tool.name, handler: call.tool.handler, args: structuredClone(invocation.args), argv: [...call.argv], iteration, recoveryOf: call.recoveryOf ?? null });
        step++;
      } else
        replayCounts.set(operation, (replayCounts.get(operation) ?? 0) + 1);
      spentCost += policy.cost;
      pending = call;
      await checkpoint();
      await event(replaying ? "replayed" : "invoked", { operation, tool: call.tool.name });
      if (timeExpired()) {
        pending = reservation.pending;
        step = reservation.step;
        spentCost = reservation.spentCost;
        calls.length = reservation.calls;
        if (reservation.replayCount === void 0) replayCounts.delete(operation);
        else replayCounts.set(operation, reservation.replayCount);
        status = "budget";
        detail = "Cooperative execution time slice exhausted before adapter dispatch; the unsent reservation was released";
        await event("invocation_deferred", { operation, tool: call.tool.name, detail });
        return finish();
      }
      let source;
      try {
        source = await withDeadline((adapterSignal) => invoke({ ...invocation, signal: adapterSignal }), { timeoutMs: Math.max(1, Math.min(bounds.callTimeoutMs, Math.ceil(remainingTime()))), signal, label: call.tool.name });
      } catch (error) {
        if (error.code === "operation_timeout" || error.code === "execution_cancelled") {
          if (call.tool.kind !== "write")
            pending = null;
          status = call.tool.kind === "write" || recovery ? "needs_observation" : error.status;
          detail = error.message + (status === "needs_observation" ? "; external effect remains unconfirmed; resume only with exclusive ownership and reconciliation" : "");
          await event("invocation_stopped", { operation, tool: call.tool.name, detail });
          return finish();
        }
        await event("transport_error", { operation, tool: call.tool.name, detail: error.message });
        if (!recovery && call.tool.kind === "write" && call.tool.reconcile) {
          recovery = call;
          pending = null;
          iteration++;
          await checkpoint();
          continue;
        }
        if (call.tool.kind !== "write")
          pending = null;
        status = call.tool.kind === "write" || recovery ? "needs_observation" : "tool_error";
        detail = error.message;
        return finish();
      }
      const reportedObservation = { operation, tool: call.tool.name, text: source };
      observations.push(reportedObservation);
      if (call.tool.kind !== "write")
        pending = null;
      let checked, page;
      try {
        checked = observationChecked(source, call, catalog, { captureWitness: captureContractProof && Boolean(call.contractNeeds) });
        page = validateCoverage(checked.observation, call, { now: clock() });
      } catch (error) {
        status = "invalid_observation";
        detail = error.message;
        await event("rejected", { operation, tool: call.tool.name, detail });
        return finish();
      }
      const { observation, outcome } = checked;
      let invalidate = checked.invalidate, support = call.support, originalRecovery = recovery;
      if (recovery) {
        const original = outcome.action === "continue" ? confirmedOriginalOutcome(observation.facts, recovery, call, catalog) : null;
        if (!original) {
          status = "needs_observation";
          detail = "Reconciliation did not confirm the original operation and result";
          await event("unresolved", { operation, tool: call.tool.name, outcome: observation.outcome });
          return finish();
        }
        invalidate = [...invalidate, ...original.invalidate];
        support = [.../* @__PURE__ */ new Set([...support, ...original.support])];
      }
      let nextCoverage = coverage, accepted = null;
      if (page) {
        if (hydratedFacts + page.count > controls.get("retrieval.max-facts")) {
          status = "budget";
          detail = "Source result exceeds the remaining fact budget";
          return finish();
        }
        nextCoverage = createCoverageLedger({ snapshot: coverage.exportSnapshot() });
        accepted = nextCoverage.accept(page, observation.facts, state);
        invalidate = [...invalidate, ...accepted.invalidate];
      }
      const observedFacts = accepted?.restart ? [] : observation.facts;
      const metadataByFact = new Map(observedFacts.map((fact) => [stableKey(fact), { source: page && matchRecord(page.scope, fact, /* @__PURE__ */ new Map()) ? page.source : call.tool.name, observedAt: page && matchRecord(page.scope, fact, /* @__PURE__ */ new Map()) ? accepted.observedAt : clock() }]));
      let update;
      try {
        update = state.integrate(observedFacts, { support, invalidate, metadataByFact });
      } catch (error) {
        status = "invalid_observation";
        detail = error.message;
        await event("rejected", { operation, tool: call.tool.name, detail });
        return finish();
      }
      nextCoverage.invalidateAffected(update, state, page && !accepted.restart ? { except: { source: page.source, scope: page.scope } } : {});
      coverage = nextCoverage;
      if (page)
        hydratedFacts += page.count;
      pending = null;
      if (originalRecovery) {
        recovery = null;
        await event("reconciled", { operation, tool: call.tool.name, detail: originalRecovery.operation });
      } else if (outcome.applied === "unknown" || outcome.action === "reconcile") {
        if (call.tool.reconcile)
          recovery = call;
        else
          pending = call;
      }
      recordUpdate(update);
      if (checked.witness && !originalRecovery && !accepted?.restart)
        reportedObservation.contractObservation = { outcome: observation.outcome, needs: call.contractNeeds, witness: checked.witness };
      await event(
        "observed",
        { operation, tool: call.tool.name, outcome: observation.outcome, added: update.added.length, removed: update.removed.length, beliefRevision: state.revision },
        emitDebug && { observationSop: source }
      );
      if (accepted?.restart)
        await event("coverage_restart", { operation, tool: call.tool.name, detail: "Source changed snapshot; enumeration restarts from its initial cursor" });
      const model = catalog.transitions.get(call.tool.id);
      if (model && model.outcome === observation.outcome) {
        const predicted = model.add.map((pattern) => subst(pattern, call.bindings));
        if (predicted.some((pattern) => !observation.facts.some((fact) => matchRecord(pattern, fact, /* @__PURE__ */ new Map())))) {
          disabledModels.add(call.tool.id);
          catalog.transitions.delete(call.tool.id);
          await event("model_deviation", { operation, tool: call.tool.name, detail: "Actual observation differs from the declared transition; model disabled for this execution" });
        }
      }
      if (!await infer())
        return finish();
      const signature = actionFingerprint(call.tool, call.args, view, catalog), key = actionKey(call.tool, call.args), retryCount = retryCounts.get(key) ?? 0;
      if (call.tool.kind === "pure" && outcome.action === "continue")
        rememberedPure.set(key, observation.facts.map((fact) => view.findExact(fact)?.id).filter(Boolean));
      const retry = outcome.action === "retry" && retryCount < call.tool.retries;
      if (retry) {
        retryCounts.set(key, retryCount + 1);
        await event("retry_allowed", { operation, tool: call.tool.name });
      } else {
        if (outcome.action === "retry")
          exhaustedRetries.add(key);
        const attempt = attempts.get(key) ?? { tool: call.tool, args: call.args, signatures: /* @__PURE__ */ new Set() };
        attempt.signatures.add(signature);
        attempts.set(key, attempt);
      }
      if (outcome.action === "disable") {
        disabled.add(call.tool.id);
        await event("disabled", { operation, tool: call.tool.name });
      }
      if (outcome.action === "stop") {
        status = "tool_stopped";
        detail = call.tool.name + ": " + observation.outcome;
        return finish();
      }
      if (outcome.action === "reconcile") {
        if (!call.tool.reconcile) {
          status = "needs_observation";
          detail = "No declared reconciliation tool";
          return finish();
        }
        recovery = call;
      }
      iteration++;
      await checkpoint();
      if (controls.get("execution.yield-after") !== null && step - stepsAtEntry >= controls.get("execution.yield-after")) {
        status = "paused";
        detail = "Requested invocation slice completed";
        return finish();
      }
    } catch (error) {
      status = error.status ?? (error.code === "stale_cursor" ? "needs_observation" : "invalid_input");
      detail = error.message;
      failure = error.goalIssue ?? null;
      if (error.goalTrace)
        assessments.push({ iteration, beliefRevision: state.revision, status, failure, objective: { ready: false, trace: error.goalTrace } });
      return finish();
    }
  }
}

// lib/evidence-presentation.mjs
var maxRows = 8;
var maxCell = 240;
var maxReply = 4096;
var scalar2 = (value) => typeof value === "string" || typeof value === "boolean" || Number.isFinite(value);
var own = (value, key) => value && Object.hasOwn(value, key) ? value[key] : void 0;
function boundedText(value, limit) {
  const text = String(value).replace(/[\u0000-\u0008\u000B-\u001F\u007F]/gu, " ");
  if (text.length <= limit) return text;
  const end = /[\uD800-\uDBFF]/u.test(text[limit - 1]) ? limit - 1 : limit;
  return text.slice(0, end) + "\u2026";
}
function presentGoalEvidence({ catalog, requestText, result }) {
  if (result?.status !== "solved" || !result.history?.length) return "";
  const root = parseSop(requestText).wires[0];
  const objective = result.assessments?.at(-1)?.objective;
  if (!root || !objective?.ready || !Array.isArray(objective.trace)) return "";
  const records = new Map(result.history.map((record3) => [record3.id, record3]));
  const lines = /* @__PURE__ */ new Set();
  for (const want of objective.trace) {
    if (want.kind !== "want" || want.parent !== root.id.$ref || want.state !== "supported" || want.support?.length !== 1) continue;
    const field = catalog.queryBindings.get(want.concept);
    const item = records.get(want.support[0]);
    if (!field || !want.pattern || Object.hasOwn(want.pattern, field) || !item?.active || !matchRecord(want.pattern, item.fact, /* @__PURE__ */ new Map())) continue;
    const value = own(item.fact, field);
    if (!scalar2(value)) continue;
    lines.add(boundedText(value, maxReply));
  }
  return boundedText([...lines].join("\n"), maxReply);
}
function presentReceiptRows(observation, definition) {
  const spec = definition?.presentation;
  if (!spec || !["read", "pure"].includes(definition.kind) || observation.status !== "ok" || observation.complete !== true || observation.usable !== true || !["observed", "entailed", "summary"].includes(observation.epistemic)) return "";
  const rows = own(observation.value, spec.rows);
  if (!Array.isArray(rows) || !rows.length || !Array.isArray(spec.fields) || spec.fields.length < 1 || spec.fields.length > 6) return "";
  const shown = [];
  for (const row of rows.slice(0, maxRows)) {
    const cells = [];
    for (const { name, label } of spec.fields) {
      const value = own(row, name);
      if (scalar2(value)) cells.push((label ? label + ": " : "") + boundedText(value, maxCell));
    }
    if (cells.length) shown.push("- " + cells.join(" \xB7 "));
  }
  if (!shown.length) return "";
  if (shown.length < rows.length) shown.push("Shown: " + shown.length + " of " + rows.length + " returned records.");
  return boundedText(observation.summary + "\n" + shown.join("\n"), maxReply);
}

// lib/failure-presentation.mjs
var fields = Object.fromEntries(["tool", "outcome", "message", "absence", "question"].map((name) => [name, { type: "string", required: ["tool", "outcome", "message"].includes(name) }]));
var schema = { "presentation.failure": { open: false, fields } };
var publicLine = (text) => typeof text === "string" && Boolean(text.trim()) && text.length <= 360 && !/[\u0000-\u001F\u007F]/u.test(text);
function compileFailurePresentation(catalog, source = "", extra = []) {
  if (typeof source !== "string" || source.length > 32768 || !Array.isArray(extra) || extra.length > 128) {
    throw TypeError("Invalid failure presentation profile");
  }
  const { wires } = parseSop(source);
  if (wires.length + extra.length > 128 || validateWires(wires, schema).length) throw TypeError("Invalid failure presentation declaration");
  const byTool = new Map(catalog.tools.map((tool) => [tool.name, tool]));
  const notices = /* @__PURE__ */ new Map();
  const keyFor = (tool, outcome) => tool + "\0" + outcome;
  for (const { tool, outcome, message, absence, question } of [...wires, ...extra]) {
    const contract = byTool.get(tool), accepted = contract?.outcomes.get(outcome);
    const key = keyFor(tool, outcome);
    if (!accepted || !["read", "pure"].includes(contract.kind) || accepted.applied !== "none" || !["continue", "stop"].includes(accepted.action) || !publicLine(message) || question !== void 0 && (!publicLine(question) || !question.endsWith("?")) || notices.has(key)) {
      throw TypeError("Unsafe or duplicate failure presentation: " + tool + "/" + outcome);
    }
    const negative = absence === void 0 ? [] : accepted.observe.filter((entry) => entry.required && entry.pattern.concept === absence && entry.pattern.polarity === "negative");
    if (accepted.action === "continue" && negative.length !== 1 || absence !== void 0 && negative.length !== 1) {
      throw TypeError("A continuing outcome needs a unique required negative observation: " + tool + "/" + outcome);
    }
    notices.set(key, { message, question, negative: negative[0]?.pattern });
  }
  return (result) => present(result, catalog, byTool, notices, keyFor);
}
function present(result, catalog, byTool, notices, keyFor) {
  if (!notices.size || !["blocked", "tool_stopped"].includes(result?.status) || !result.calls?.length) return null;
  let events;
  try {
    events = parseSop(result.traceText ?? "").wires.filter((row) => row.type === "agent.event" && row.kind === "observed");
  } catch {
    return null;
  }
  const accepted = /* @__PURE__ */ new Map();
  for (const event2 of events) {
    if (accepted.has(event2.operation)) return null;
    accepted.set(event2.operation, event2);
  }
  for (const call2 of result.calls) {
    const event2 = accepted.get(call2.operation);
    const contract = byTool.get(call2.tool);
    if (call2.recoveryOf || event2?.tool !== call2.tool || contract?.outcomes.get(event2?.outcome)?.applied !== "none") {
      return null;
    }
  }
  const call = result.calls.at(-1), event = accepted.get(call.operation), tool = byTool.get(call.tool);
  const notice = notices.get(keyFor(call.tool, event.outcome));
  if (!notice) return null;
  const evidence = result.observations?.filter((row) => row.operation === call.operation && row.tool === call.tool);
  if (evidence?.length !== 1) return null;
  let observed;
  try {
    const text = evidence[0].text;
    observed = (isNativeObservation(text) ? parseNativeObservation : parseObservation)(text, {
      operation: call.operation,
      tool: call.tool,
      catalog
    });
  } catch {
    return null;
  }
  if (observed.outcome !== event.outcome) return null;
  const outcome = tool.outcomes.get(event.outcome);
  if (result.status === "tool_stopped") return outcome.action === "stop" ? { message: notice.message, question: notice.question } : null;
  if (outcome.action !== "continue" || !notice.negative) return null;
  let negative;
  try {
    negative = subst(notice.negative, inputBindings(tool, call.args));
  } catch {
    return null;
  }
  if (!isGround(negative) || !observed.facts.some((fact) => matchRecord(negative, fact, /* @__PURE__ */ new Map()))) return null;
  const records = result.history?.filter((record3) => record3.active) ?? [];
  if (!records.some((record3) => record3.source === call.tool && matchRecord(negative, record3.fact, /* @__PURE__ */ new Map()))) return null;
  const positive = { ...negative, polarity: "positive" };
  if (records.some((record3) => matchRecord(positive, record3.fact, /* @__PURE__ */ new Map()))) return null;
  const terminal = result.assessments?.at(-1), failures = terminal?.search?.failure;
  if (terminal?.objective?.ready !== false || terminal.search?.complete !== true || failures?.truncated || !failures?.events?.some((failure) => failure.kind === "exhausted_action" && failure.provider === tool.id && stableKey(failure.pattern) === stableKey(positive))) return null;
  return { message: notice.message, question: notice.question };
}

// lib/input-clarification.mjs
var own2 = (value, key) => value !== null && typeof value === "object" && Object.hasOwn(value, key);
var record = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
var ref4 = (id) => ({ $ref: id });
var escaped = (value) => String(value).replaceAll("~", "~0").replaceAll("/", "~1");
var pointer = (path) => path.map((value) => "/" + escaped(value)).join("");
var pathOf = (text) => text === "" ? [] : text.startsWith("/") ? text.slice(1).split("/").map((value) => value.replaceAll("~1", "/").replaceAll("~0", "~")) : null;
var safeSet = (target, key, value) => Object.defineProperty(target, key, { value, writable: true, enumerable: true, configurable: true });
function literal(wire, role, wires) {
  if (!Object.hasOwn(wire, role)) return { handled: true, value: void 0, used: /* @__PURE__ */ new Set() };
  const source = wire[role];
  if (Array.isArray(source)) return { handled: false };
  if (!isRef(source)) return { handled: true, value: source, used: /* @__PURE__ */ new Set() };
  const used = /* @__PURE__ */ new Set(), decoded = decodeValueReference(source, wires, { used });
  return { ...decoded, value: decoded.handled ? unboxData(decoded.value) : void 0, used };
}
function firstIssue(value, datatype, types, path = [], budget = { nodes: 0 }, depth = 0) {
  if (++budget.nodes > 4096 || depth > 32) {
    budget.exhausted = true;
    return null;
  }
  const type = types.get(datatype);
  if (!type) return null;
  if (value === void 0) {
    if (type.kind === "record") {
      const first = [...type.fields].find(([, field]) => field.required);
      if (first) return firstIssue(void 0, first[1].datatype, types, [...path, first[0]], budget, depth + 1);
    }
    return { path, datatype, reason: "missing" };
  }
  if (type.kind === "record" && record(value)) {
    if (type.closed && Object.keys(value).some((key) => !type.fields.has(key))) return { path, datatype, reason: "type" };
    for (const [key, field] of type.fields) {
      if (!own2(value, key) && !field.required) continue;
      const issue = firstIssue(own2(value, key) ? value[key] : void 0, field.datatype, types, [...path, key], budget, depth + 1);
      if (issue) return issue;
      if (budget.exhausted) return null;
    }
    return null;
  }
  if (type.kind === "list" && Array.isArray(value) && value.length >= type.minimum && value.length <= type.maximum) {
    for (let index = 0; index < value.length; index++) {
      const issue = firstIssue(value[index], type.item, types, [...path, index], budget, depth + 1);
      if (issue) return issue;
      if (budget.exhausted) return null;
    }
    return null;
  }
  return matchesDatatype(value, datatype, types) ? null : { path, datatype, reason: "type" };
}
function typeDescription(datatype, types) {
  const type = types.get(datatype);
  if (type?.kind === "scalar" && type.values.length) return datatype + " (" + type.values.map(String).join(", ") + ")";
  return datatype;
}
function findInputClarification(requestText, { catalog, metadata } = {}) {
  const checked = checkSemanticGoal(requestText);
  if (!checked.ok) return null;
  const wires = parseSop(requestText).wires;
  for (const wire of wires) {
    if (wire.type !== "semantic-goal.task" || wire.agent !== "assistant" || !catalog.intents.has(wire.concept)) continue;
    for (const slot of metadata.slots.filter((item) => item.concept === wire.concept)) {
      const lexical = checked.wires.find((item) => item.id === wire.id.$ref)?.slots.find((item) => item.key === slot.role);
      if (lexical?.kind === "atom" && lexical.value === "asked") continue;
      let decoded;
      try {
        decoded = literal(wire, slot.role, wires);
      } catch {
        continue;
      }
      if (!decoded.handled) continue;
      const issue = firstIssue(decoded.value, slot.datatype, catalog.types);
      if (!issue) continue;
      const inputPath = pointer(issue.path), label = issue.path.length ? String(issue.path.at(-1)) : slot.label ?? slot.role;
      const location = slot.role + inputPath, type = typeDescription(issue.datatype, catalog.types);
      const circuit = emitSemantic([{ id: ref4("argument_question"), type: "semantic-goal.query", concept: "argument-value", name: location, theme: "asked", property: issue.datatype, topic: wire.concept }]);
      const cnl = "Which " + type + " value should I use for " + location + " in " + (metadata.intents.get(wire.concept) ?? wire.concept) + "? " + (issue.reason === "type" ? "The supplied value does not match its declared type. " : "") + "Reply with that value or a semantic-goal.answer circuit.";
      return { kind: "value", wire: wire.id.$ref, role: slot.role, datatype: issue.datatype, label, inputPath, reason: issue.reason, circuit, cnl };
    }
  }
  return null;
}
function applyInputAnswer(requestText, question, value, { catalog, metadata } = {}) {
  const current = findInputClarification(requestText, { catalog, metadata });
  if (!current || ["wire", "role", "datatype", "inputPath"].some((key) => current[key] !== question[key])) throw Error("The typed input question is stale or does not match the request");
  if (!matchesDatatype(value, current.datatype, catalog.types)) throw Error("The answer must have datatype " + current.datatype + ".");
  const wires = parseSop(requestText).wires, wire = wires.find((item) => item.id.$ref === question.wire), decoded = literal(wire, question.role, wires);
  const path = pathOf(question.inputPath);
  if (!path) throw Error("Invalid argument path");
  let replacement = path.length ? structuredClone(decoded.value ?? {}) : structuredClone(value);
  if (path.length) {
    let target = replacement;
    for (const key of path.slice(0, -1)) {
      if (!own2(target, key)) safeSet(target, key, {});
      target = target[key];
      if (!record(target) && !Array.isArray(target)) throw Error("The argument path is no longer a container");
    }
    safeSet(target, path.at(-1), structuredClone(value));
  }
  const slot = metadata.slots.find((item) => item.concept === wire.concept && item.role === question.role);
  if (!validateInputRepair(decoded.value, replacement, slot.datatype, catalog.types)) throw Error("Keep the other valid argument fields unchanged, or submit a new request.");
  const usedIds = new Set(wires.map((item) => item.id.$ref));
  let prefix = "clarified_input";
  while ([...usedIds].some((id) => id.startsWith(prefix + "_"))) prefix += "x";
  const writer = createValueWriter(prefix);
  wire[question.role] = writer.lower(question.role, replacement);
  const all = [...wires, ...writer.wires], byId = new Map(all.map((item) => [item.id.$ref, item])), reachable = /* @__PURE__ */ new Set(), agenda = [wires[0].id.$ref];
  while (agenda.length) {
    const id = agenda.pop();
    if (reachable.has(id)) continue;
    reachable.add(id);
    const row = byId.get(id);
    if (!row) continue;
    for (const [key, item] of Object.entries(row)) if (key !== "id") {
      for (const entry of Array.isArray(item) ? item : [item]) if (isRef(entry)) agenda.push(entry.$ref);
    }
  }
  const emitted = emitSemantic(all.filter((item) => !decoded.used.has(item.id.$ref) || reachable.has(item.id.$ref)), { sourceText: requestText });
  if (!checkSemanticGoal(emitted).ok) throw Error("The answer did not produce a valid semantic-goal circuit");
  return emitted;
}
function validateInputRepair(before, after, datatype, types) {
  let visited = 0;
  function check(left, right, name, depth) {
    if (++visited > 4096 || depth > 32) return false;
    if (stableKey(left) === stableKey(right)) return true;
    const type = types.get(name);
    if (!type) return false;
    if (left === void 0 && matchesDatatype(right, name, types)) return true;
    if (left !== void 0 && matchesDatatype(left, name, types)) return false;
    if (type.kind === "record" && (left === void 0 || record(left)) && record(right)) {
      const previous = left ?? {};
      for (const key of Object.keys(previous)) {
        const field = type.fields.get(key);
        if (!own2(right, key)) {
          if (!field && type.closed && matchesDatatype(right, name, types)) continue;
          return false;
        }
        if (field ? !check(previous[key], right[key], field.datatype, depth + 1) : stableKey(previous[key]) !== stableKey(right[key])) return false;
      }
      for (const key of Object.keys(right).filter((key2) => !own2(previous, key2))) {
        const field = type.fields.get(key);
        if (!field?.required || !check(void 0, right[key], field.datatype, depth + 1)) return false;
      }
      return true;
    }
    if (type.kind === "list" && Array.isArray(left) && Array.isArray(right) && left.length === right.length) {
      return left.every((item, index) => check(item, right[index], type.item, depth + 1));
    }
    return matchesDatatype(right, name, types);
  }
  try {
    return check(unboxData(before), unboxData(after), datatype, 0);
  } catch {
    return false;
  }
}

// lib/interpretation.mjs
var shape4 = (fields2) => ({ open: false, fields: Object.fromEntries(Object.entries(fields2).map(([name, type]) => [name, { type: type.replace(/\?$/, ""), required: !type.endsWith("?") }])) });
var interpretationSchemas = {
  "interpretation.alias": shape4({ kind: "string", from: "string", to: "string", equivalent: "boolean", reason: "string?" }),
  "interpretation.slot": shape4({ concept: "string", role: "string", fromConcept: "string?", fromRole: "string?", datatype: "string?", label: "string?" }),
  "dialogue.memory": shape4({ concept: "string", scope: "string" }),
  "cnl.intent": shape4({ concept: "string", verb: "string" }),
  "cnl.role": shape4({ concept: "string", role: "string", label: "string" }),
  "cnl.concept": shape4({ concept: "string", label: "string" })
};
var interpretationReportSchemas = {
  "interpretation.report": shape4({ complete: "boolean", examined: "number", probes: "number", candidates: "number", reason: "string" }),
  "interpretation.candidate": shape4({ order: "number", equivalent: "boolean", cost: "number", probe: "string", cnl: "string", circuit: "string" }),
  "interpretation.edit": shape4({ candidate: "ref", order: "number", kind: "string", wire: "string", role: "string", before: "string", after: "string", equivalent: "boolean", reason: "string" })
};
var ref5 = (id) => ({ $ref: id });
var own3 = (v, k) => Object.hasOwn(v, k);
var many = (v) => v === void 0 ? [] : Array.isArray(v) ? v : [v];
var token = (value) => typeof value === "string" && value.length > 0 && !/\s/u.test(value);
function display(value, depth = 0) {
  value = unboxData(value);
  if (isRef(value)) return "$" + value.$ref;
  if (isVar(value)) return "?" + value.$var;
  if (typeof value === "string") return JSON.stringify(value);
  if (value === null || typeof value !== "object") return String(value);
  if (depth >= 5) return "a structured value (see the SOP circuit)";
  if (Array.isArray(value)) return "list(" + value.slice(0, 12).map((x) => display(x, depth + 1)).join(", ") + (value.length > 12 ? ", ..." : "") + ")";
  const entries = Object.entries(value);
  return "record(" + entries.slice(0, 12).map(([k, v]) => JSON.stringify(k) + " = " + display(v, depth + 1)).join(", ") + (entries.length > 12 ? ", ..." : "") + ")";
}
var roleLabel = (metadata, concept2, role) => metadata.roles.get(concept2 + "|" + role) ?? role.replaceAll("-", " ");
function loadInterpretation(text = "", catalog) {
  const wires = parseSop(text).wires, errors = validateWires(wires, interpretationSchemas);
  if (errors.length) throw Error(errors.join("; "));
  const aliases = [], slots = [], memory = /* @__PURE__ */ new Map(), intents = /* @__PURE__ */ new Map(), roles = /* @__PURE__ */ new Map(), concepts = /* @__PURE__ */ new Map(), seen = /* @__PURE__ */ new Set();
  for (const w of wires) {
    if (Object.values(w).some(Array.isArray)) throw Error("Repeated interpretation metadata fields");
    if (w.type === "interpretation.alias") {
      if (!["task", "query"].includes(w.kind) || !token(w.from) || !token(w.to) || w.from === w.to) throw Error("Invalid interpretation alias");
      const target = w.kind === "task" ? catalog.intents : catalog.facts;
      if (!target.has(w.to)) throw Error("Alias target has no declared semantics: " + w.to);
      const key = w.kind + "|" + w.from + "|" + w.to;
      if (seen.has(key)) throw Error("Duplicate interpretation alias");
      seen.add(key);
      aliases.push({ id: w.id.$ref, kind: w.kind, from: w.from, to: w.to, equivalent: w.equivalent, reason: w.reason ?? "Declared " + (w.equivalent ? "equivalent name" : "alternative interpretation") });
    } else if (w.type === "interpretation.slot") {
      const intent = catalog.intents.get(w.concept), spec = catalog.facts.get(w.fromConcept)?.slots[w.fromRole], hasJoin = w.fromConcept !== void 0 || w.fromRole !== void 0;
      if (!intent || !semanticGoalSchema.order.includes(w.role) || !variables2(intent.wants).has(w.role) || hasJoin && !spec || !hasJoin && !catalog.types.has(w.datatype)) throw Error("Slot suggestion must declare a task argument and either a fact-role join or a known datatype");
      if (w.datatype !== void 0 && spec && w.datatype !== spec.datatype) throw Error("Slot datatype must equal the joined fact role datatype");
      const key = w.concept + "|" + w.role;
      if (seen.has(key)) throw Error("Duplicate interpretation slot");
      seen.add(key);
      slots.push({ concept: w.concept, role: w.role, fromConcept: w.fromConcept, fromRole: w.fromRole, label: w.label ?? w.role, datatype: spec?.datatype ?? w.datatype });
    } else if (w.type === "dialogue.memory") {
      const fact = catalog.facts.get(w.concept);
      if (!fact || !["session", "turn"].includes(w.scope) || memory.has(w.concept)) throw Error("Invalid or duplicate dialogue memory declaration");
      if (w.scope === "session" && fact.mode !== "state") throw Error("Only observed state facts can be reused across turns; receipts and inferred facts remain turn-local");
      memory.set(w.concept, w.scope);
    } else {
      const map = w.type === "cnl.intent" ? intents : w.type === "cnl.role" ? roles : concepts, key = w.type === "cnl.role" ? w.concept + "|" + w.role : w.concept;
      if (map.has(key) || !catalog.intents.has(w.concept) && !catalog.facts.has(w.concept)) throw Error("Invalid or duplicate CNL declaration");
      const value = w.verb ?? w.label;
      if (typeof value !== "string" || !value.trim() || /[\r\n]/u.test(value)) throw Error("CNL labels must be one nonempty line");
      if (w.type === "cnl.intent" && !catalog.intents.has(w.concept)) throw Error("A CNL intent must name a declared intent");
      if (w.type === "cnl.role" && !semanticGoalSchema.order.includes(w.role)) throw Error("A CNL role must be a semantic-goal role");
      map.set(key, value);
    }
  }
  return { aliases, slots, memory, intents, roles, concepts };
}
function variables2(value, out = /* @__PURE__ */ new Set()) {
  if (isData(value)) return out;
  if (isVar(value)) out.add(value.$var);
  else if (value && typeof value === "object") Object.values(value).forEach((x) => variables2(x, out));
  return out;
}
function renderGoalCnl(requestText, { catalog, metadata = loadInterpretation("", catalog) } = {}) {
  const checked = checkSemanticGoal(requestText);
  if (!checked.ok) throw Error("CNL requires a valid semantic-goal circuit");
  const wires = parseSop(requestText).wires, byId = new Map(wires.map((w) => [w.id.$ref, w])), lexical = new Map(checked.wires.map((w) => [w.id, w])), seen = /* @__PURE__ */ new Set();
  function renderValue(value, owner, key) {
    if (Array.isArray(value)) return value.map((v) => renderValue(v, owner, key)).join(" and ");
    if (!isRef(value)) {
      const raw = lexical.get(owner.id.$ref)?.slots.find((s) => s.key === key && stableKey(s.value) === stableKey(value));
      if (value === "asked" && raw?.kind === "atom") return "the requested value";
      return display(value);
    }
    const decoded = decodeValueReference(value, byId);
    if (decoded.handled) return display(unboxData(decoded.value));
    const w = byId.get(value.$ref);
    if (!w) return "$" + value.$ref;
    if (seen.has(value.$ref)) return "the same " + (metadata.concepts.get(w.concept) ?? w.concept);
    seen.add(value.$ref);
    if (w.type === "semantic-goal.query") {
      const fields2 = Object.entries(w).filter(([k]) => !["id", "type", "concept", "given", "depends"].includes(k));
      const clauses = fields2.map(([key2, v]) => roleLabel(metadata, w.concept, key2) + " " + renderValue(v, w, key2));
      return "the " + (metadata.concepts.get(w.concept) ?? w.concept) + (clauses.length ? " with " + clauses.join(", ") : "");
    }
    if (w.type === "semantic-goal.info") return (metadata.concepts.get(w.concept) ?? w.concept) + " " + Object.entries(w).filter(([k]) => !["id", "type", "concept"].includes(k)).map(([k, v]) => roleLabel(metadata, w.concept, k) + " " + renderValue(v, w, k)).join(", ");
    return renderTask(w);
  }
  function renderTask(w) {
    const action = metadata.intents.get(w.concept) ?? w.concept.replaceAll("-", " ");
    const roles = Object.entries(w).filter(([k]) => !["id", "type", "concept", "agent", "given", "depends"].includes(k));
    let text = action + (roles.length ? " with " + roles.map(([k, v]) => roleLabel(metadata, w.concept, k) + " " + renderValue(v, w, k)).join(", ") : "");
    const deps = many(w.depends).map((d) => byId.get(d.$ref)).filter(Boolean);
    if (deps.length) text += " after " + deps.map((d) => d.type === "semantic-goal.task" ? renderTask(d) : renderValue(d.id, w, "depends")).join(" and ");
    return text;
  }
  let output = "Please " + renderTask(wires[0]) + ".";
  const prefs = wires.filter((w) => w.type === "semantic-goal.preference");
  if (prefs.length) output += " Keep " + prefs.map((w) => w.concept + "." + w.property + " = " + display(w.quantity ?? w.theme) + (w.unit ? " " + w.unit : "") + (w.topic ? " for " + display(w.topic) : "")).join("; ") + ".";
  return output;
}
function prepareInterpretationState({ catalog, contextText = "", domainContextText = "", clock = () => Date.now() }) {
  const semantic = parseContextDetailed(contextText), native = parseNativeFacts(domainContextText, { catalog }), entries = [...semantic.entries.map((e) => ({ ...e, fact: projectSemanticInfo(e.fact, catalog) })), ...native.entries];
  const state = createBeliefState(catalog, [], { clock });
  state.integrate(entries.map((e) => e.fact), { metadataByFact: new Map(entries.map((e) => [stableKey(e.fact), { observedAt: e.observedAt, source: e.source }])) });
  return state;
}
function addGivenFacts(request, state, catalog) {
  const ids = /* @__PURE__ */ new Set();
  function include(value) {
    for (const item of many(value)) if (isRef(item) && !ids.has(item.$ref)) {
      const wire = request.byId.get(item.$ref);
      if (!wire || !["semantic-goal.info", "semantic-goal.attachment"].includes(wire.type)) return;
      ids.add(item.$ref);
      Object.entries(wire).filter(([k]) => k !== "id").forEach(([, v]) => include(v));
    }
  }
  for (const value of many(request.root.given)) if (request.byId.get(value?.$ref)?.type === "semantic-goal.info") include(value);
  if (ids.size) {
    const parsed = parseContextDetailed(emitSemantic(request.wires.filter((w) => ids.has(w.id.$ref)), { sourceText: request.text }));
    const entries = parsed.entries.map((e) => ({ ...e, fact: projectSemanticInfo(e.fact, catalog) }));
    state.integrate(entries.map((e) => e.fact), { metadataByFact: new Map(entries.map((e) => [stableKey(e.fact), { source: e.source, observedAt: e.observedAt }])) });
  }
}
function probeInterpretation({ catalogText, preparedCatalog, requestText, contextText = "", domainContextText = "", limits = {}, clock = () => Date.now(), availability = [] }) {
  try {
    const catalog = preparedCatalog ? instantiatePreparedCatalog(preparedCatalog, catalogText) : loadCatalog(catalogText), controls = compileControls(requestText, contextText);
    applyControlPolicies(catalog, controls);
    applyToolAvailability(catalog, availability);
    const request = compileRequest(requestText, catalog), state = prepareInterpretationState({ catalog, contextText, domainContextText, clock });
    addGivenFacts(request, state, catalog);
    const view = createFreshnessView(state, controls, { clock, startedAt: clock() });
    const inferred = saturate(catalog, view, { maxRounds: Math.min(controls.get("inference.max-rounds"), limits.maxRounds ?? 16), maxMatches: Math.min(controls.get("inference.max-matches"), limits.maxMatches ?? 1e4), maxDerived: Math.min(controls.get("inference.max-derived"), limits.maxDerived ?? 1e3) });
    if (inferred.status !== "ok") return { status: "budget", detail: inferred.detail ?? "Inference probe limit" };
    const objective = nextObjective(request, catalog, view, /* @__PURE__ */ new Set(), { queryCandidates: (pattern, wire) => state.candidates(pattern).filter((record3) => view.eligible(record3, pattern.concept, wire.id.$ref)), queryGuard: createQueryGuard({ catalog, state: view, controls, coverage: createCoverageLedger(), clock, startedAt: clock(), retrievalSeen: /* @__PURE__ */ new Set() }) });
    if (objective.ready) return { status: "supported", objective };
    const plan = planNext({ catalog, state: view, goal: objective.goal, purpose: objective.reason === "resolve_query" ? "query" : "task", limits: { maxDepth: Math.min(controls.get("planning.max-depth"), limits.maxDepth ?? 12), maxExpansions: Math.min(controls.get("planning.max-expansions"), limits.maxExpansions ?? 1500), maxSolutions: Math.min(controls.get("planning.max-solutions"), limits.maxSolutions ?? 16) } });
    return { status: plan.status, objective, firstTool: plan.first?.tool.name ?? null, firstKind: plan.first?.tool.kind ?? null, complete: plan.complete, expansions: plan.expansions };
  } catch (error) {
    return { status: error.status ?? "invalid_input", detail: error.message, issue: error.goalIssue ?? null };
  }
}
function distance(a, b, maximum) {
  if (Math.abs(a.length - b.length) > maximum || a.length > 256 || b.length > 256) return maximum + 1;
  a = a.toLowerCase();
  b = b.toLowerCase();
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    let minimum = i;
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      minimum = Math.min(minimum, next[j]);
    }
    row = next;
    if (minimum > maximum) return maximum + 1;
  }
  return row[b.length];
}
function literalFor(wires, wire, role, value) {
  const used = new Set(wires.map((w) => w.id.$ref));
  let prefix = "repair_value";
  while ([...used].some((id) => id.startsWith(prefix + "_"))) prefix += "x";
  const writer = createValueWriter(prefix), lowered = writer.lower(role, value);
  wire[role] = lowered;
  wires.push(...writer.wires);
}
function askedRole(text, id) {
  const wire = checkSemanticGoal(text).wires.find((w) => w.id === id);
  return wire?.slots.filter((s) => s.key !== "polarity" && s.kind === "atom" && s.value === "asked").map((s) => s.key) ?? [];
}
function queryChoices(wire, text, catalog, state, view) {
  const asked = askedRole(text, wire.id.$ref), field = (k) => catalog.queryRoles.get(wire.concept + "|" + k) ?? k;
  const role = asked.length === 1 ? field(asked[0]) : asked.length === 0 ? catalog.queryBindings.get(wire.concept) : null;
  if (!role || catalog.queryBindings.get(wire.concept) !== role) return [];
  const pattern = { concept: wire.concept, polarity: wire.polarity === "negative" ? "negative" : "positive" };
  for (const [key, value] of Object.entries(wire)) {
    if (["id", "type", "concept", "polarity"].includes(key) || asked.includes(key)) continue;
    if (isRef(value) || Array.isArray(value) || ["given", "depends"].includes(key)) return [];
    pattern[field(key)] = value;
  }
  const found = /* @__PURE__ */ new Map();
  for (const record3 of state.candidates(pattern)) if (view.eligible(record3, pattern.concept, wire.id.$ref) && matchRecord(pattern, record3.fact, /* @__PURE__ */ new Map()) && record3.fact[role] !== void 0) {
    const value = record3.fact[role], key = stableKey(value);
    if (!found.has(key)) found.set(key, { value, support: record3.id });
  }
  if (found.size <= 1) return [];
  const semantic = asked[0] ?? [...catalog.queryRoles].find(([key, target]) => key.startsWith(wire.concept + "|") && target === role)?.[0].split("|")[1] ?? role;
  if (!semanticGoalSchema.order.includes(semantic)) return [];
  return [...found.values()].map((v) => ({ ...v, role: semantic }));
}
function emitRepairBranch(wires, sourceText, rename) {
  const checked = checkSemanticGoal(sourceText, { mode: "context" });
  const renamedSource = rename ? checked.wires.map((w) => "@" + w.id + " " + w.type + w.slots.map((s) => " " + (w.id === rename.wire && s.key === rename.from ? rename.to : s.key) + "=" + s.raw).join("")).join("\n") + "\n" : sourceText;
  const lexical = new Map(checkSemanticGoal(renamedSource, { mode: "context" }).wires.map((w) => [w.id, w.slots]));
  return wires.map((w) => {
    const known = Object.fromEntries(Object.entries(w).filter(([key]) => ["id", "type"].includes(key) || semanticGoalSchema.order.includes(key)));
    let line = emitSemantic([known], { sourceText: renamedSource }).trimEnd();
    for (const key of Object.keys(w).filter((key2) => !["id", "type"].includes(key2) && !semanticGoalSchema.order.includes(key2))) {
      const slots = lexical.get(w.id.$ref)?.filter((s) => s.key === key);
      if (!slots?.length) throw Error("Unknown role has no original lexical value");
      line += slots.map((s) => " " + key + "=" + s.raw).join("");
    }
    return line;
  }).join("\n") + "\n";
}
var structuralRepairCodes = /* @__PURE__ */ new Set(["key-order", "unknown-key", "linking-word-key"]);
var roleCanBeProposed = (before, to, intent) => !semanticGoalSchema.order.includes(before) && semanticGoalSchema.order.includes(to) && !["concept", "agent", "polarity", "given", "depends"].includes(to) && variables2(intent?.wants).has(to) && distance(before, to, 2) <= 2;
function proposeInterpretations({ catalogText, preparedCatalog: providedCatalog, interpretationText = "", requestText, contextText = "", domainContextText = "", limits = {}, clock = () => Date.now(), availability = [] }) {
  const preparedCatalog = providedCatalog ?? prepareCatalog(catalogText), catalog = instantiatePreparedCatalog(preparedCatalog, catalogText), metadata = loadInterpretation(interpretationText, catalog), bounds = { maxCandidates: 8, maxEdits: 2, maxProbes: 16, maxBranches: 128, maxVocabulary: 2e3, ...limits };
  for (const [key, value] of Object.entries(bounds)) if (!["maxCandidates", "maxEdits", "maxProbes", "maxBranches", "maxVocabulary"].includes(key) || !Number.isSafeInteger(value) || value < 1 || value > 1e4) throw Error("Invalid interpretation budget " + key);
  const originalCheck = checkSemanticGoal(requestText), orderOnly = !originalCheck.ok && originalCheck.findings.length > 0 && originalCheck.findings.every((f) => f.code === "key-order");
  let initial, state, initialText = requestText;
  try {
    if (!originalCheck.ok && originalCheck.findings.some((f) => !structuralRepairCodes.has(f.code))) throw Error("No declared structural repair: " + originalCheck.findings.map((f) => f.code).join("; "));
    initial = parseSop(requestText).wires;
    if (orderOnly) initialText = emitSemantic(initial, { sourceText: requestText });
    state = prepareInterpretationState({ catalog, contextText, domainContextText, clock });
    if (checkSemanticGoal(initialText).ok) compileControls(initialText, contextText);
    const byId = new Map(initial.map((w) => [w.id.$ref, w]));
    if (initial[0]) addGivenFacts({ wires: initial, root: initial[0], byId, text: initialText }, state, catalog);
  } catch (error) {
    return { candidates: [], complete: true, examined: 0, probes: 0, reason: error.message, text: report([], true, 0, 0, error.message) };
  }
  if (!initial.length || initial[0].type !== "semantic-goal.task") return { candidates: [], complete: true, examined: 0, probes: 0, reason: "Expected one task circuit", text: report([], true, 0, 0, "Expected one task circuit") };
  const orderEdit = { kind: "role-order", wire: initial[0].id.$ref, role: "order", before: "Original role order", after: "Canonical schema order", equivalent: true, reason: "All role values, references and lexical kinds are preserved; only their order changes" };
  const agenda = [{ wires: initial, text: initialText, edits: orderOnly ? [orderEdit] : [], cost: orderOnly ? 1 : 0 }], seen = /* @__PURE__ */ new Set([stableKey(initial)]), candidates = [];
  let examined = 0, probes = 0, vocabulary = 0, complete = true;
  function enqueue(branch, wires, edit, cost, rename) {
    if (agenda.length + examined >= bounds.maxBranches) {
      complete = false;
      return;
    }
    const key = stableKey(wires);
    if (seen.has(key)) return;
    let text;
    try {
      text = emitRepairBranch(wires, branch.text, rename);
    } catch {
      return;
    }
    seen.add(key);
    agenda.push({ wires, text, edits: [...branch.edits, edit], cost: branch.cost + cost });
  }
  function add(branch, wireId, role, value, kind, equivalent, reason2, cost = 1) {
    const wires = structuredClone(branch.wires), wire = wires.find((w) => w.id.$ref === wireId), before = wire[role];
    if (stableKey(before) === stableKey(value)) return;
    if (role === "concept" || role === "agent") wire[role] = value;
    else literalFor(wires, wire, role, value);
    enqueue(branch, wires, { kind, wire: wireId, role, before: display(before), after: display(value), equivalent, reason: reason2 }, cost);
  }
  function renameRole(branch, wireId, from, to) {
    const wires = structuredClone(branch.wires), wire = wires.find((w) => w.id.$ref === wireId);
    if (own3(wire, to)) return;
    wire[to] = wire[from];
    delete wire[from];
    enqueue(branch, wires, { kind: "role-spelling-candidate", wire: wireId, role: to, before: from, after: to, equivalent: false, reason: "An unknown role resembles a declared task argument; confirm the role while preserving its exact value" }, 4 + distance(from, to, 2), { wire: wireId, from, to });
  }
  while (agenda.length) {
    agenda.sort((a, b) => a.cost - b.cost || a.edits.length - b.edits.length || a.text.localeCompare(b.text));
    const branch = agenda.shift();
    examined++;
    let view = null;
    if (checkSemanticGoal(branch.text).ok) {
      try {
        const controls = compileControls(branch.text, contextText);
        view = createFreshnessView(state, controls, { clock, startedAt: clock() });
        if (branch.edits.length) {
          if (probes >= bounds.maxProbes) {
            complete = false;
            break;
          }
          const probe = probeInterpretation({ catalogText, preparedCatalog, requestText: branch.text, contextText, domainContextText, clock, availability });
          probes++;
          const missingSlot = probe.status === "needs_input" && probe.issue?.kind === "missing_role";
          if (missingSlot || !["invalid_input", "no_capability", "needs_input"].includes(probe.status)) {
            candidates.push({ ...branch, equivalent: branch.edits.every((e) => e.equivalent), probe, cnl: renderGoalCnl(branch.text, { catalog, metadata }) });
            if (candidates.length >= bounds.maxCandidates) {
              complete = false;
              break;
            }
          }
        }
      } catch {
      }
    }
    if (branch.edits.length >= bounds.maxEdits) continue;
    for (const wire of branch.wires) {
      const kind = wire.type === "semantic-goal.task" ? "task" : wire.type === "semantic-goal.query" ? "query" : null;
      if (!kind) continue;
      const table = kind === "task" ? catalog.intents : catalog.facts;
      for (const alias of metadata.aliases) if (alias.kind === kind && alias.from === wire.concept) add(branch, wire.id.$ref, "concept", alias.to, "declared-alias", alias.equivalent, alias.reason, alias.equivalent ? 1 : 3);
      if (typeof wire.concept === "string" && !table.has(wire.concept)) {
        for (const name of table.keys()) {
          if (vocabulary++ >= bounds.maxVocabulary) {
            complete = false;
            break;
          }
          const edits = distance(wire.concept, name, 2);
          if (wire.concept !== name && edits <= 2) add(branch, wire.id.$ref, "concept", name, "spelling-candidate", false, "Name resembles a declared " + kind + " concept; similarity is not equivalence", 4 + edits);
        }
      }
      if (kind === "task" && table.has(wire.concept)) {
        const intent = table.get(wire.concept);
        for (const from of Object.keys(wire).filter((key) => !["id", "type"].includes(key) && !semanticGoalSchema.order.includes(key))) for (const to of variables2(intent.wants)) if (!own3(wire, to) && roleCanBeProposed(from, to, intent)) renameRole(branch, wire.id.$ref, from, to);
        if (wire.agent === void 0) add(branch, wire.id.$ref, "agent", "assistant", "missing-agent", false, "Confirm that this task is addressed to the assistant", 2);
        if (view) for (const slot of metadata.slots.filter((s) => s.fromConcept && s.concept === wire.concept && !own3(wire, s.role))) {
          const pattern = { concept: slot.fromConcept, polarity: "positive" }, values = /* @__PURE__ */ new Map();
          for (const record3 of view.candidates(pattern)) if (matchRecord(pattern, record3.fact, /* @__PURE__ */ new Map())) {
            const value = record3.fact[slot.fromRole];
            if (value !== void 0 && matchesDatatype(value, slot.datatype, catalog.types)) values.set(stableKey(value), { value, id: record3.id });
          }
          for (const item of values.values()) add(branch, wire.id.$ref, slot.role, item.value, "context-slot", false, "Use " + slot.label + " from confirmed " + slot.fromConcept + " evidence " + item.id, 3);
        }
      }
      if (kind === "query" && table.has(wire.concept) && view) for (const item of queryChoices(wire, branch.text, catalog, state, view)) add(branch, wire.id.$ref, item.role, item.value, "query-choice", false, "Constrain the original query to a value supported by " + item.support, 2);
    }
  }
  candidates.sort((a, b) => Number(!["planned", "supported"].includes(a.probe.status)) - Number(!["planned", "supported"].includes(b.probe.status)) || a.cost - b.cost || a.text.localeCompare(b.text));
  const reason = candidates.length ? "Declared or bounded nearby interpretations" : "No validated nearby interpretation under the current declarations";
  return { candidates, complete, examined, probes, reason, text: report(candidates, complete, examined, probes, reason) };
}
function validateInterpretationRelation(originalText, candidateText, { catalog, metadata }) {
  const originalCheck = checkSemanticGoal(originalText), candidateCheck = checkSemanticGoal(candidateText);
  const acceptable = (check) => check.ok || check.findings.length > 0 && check.findings.every((f) => structuralRepairCodes.has(f.code));
  if (!acceptable(originalCheck) || !acceptable(candidateCheck)) throw Error("Stored interpretation requires valid semantic-goal circuits or accounted role-name/order repairs");
  const originals = parseSop(originalText).wires, candidates = parseSop(candidateText).wires, byId = new Map(candidates.map((w) => [w.id.$ref, w]));
  const lex = (check, id, key) => check.wires.find((w) => w.id === id)?.slots.filter((s) => s.key === key).map((s) => ({ kind: s.kind, value: s.value }));
  if (stableKey(originalCheck.wires.map((w) => ({ id: w.id, type: w.type, slots: w.slots }))) === stableKey(candidateCheck.wires.map((w) => ({ id: w.id, type: w.type, slots: w.slots })))) return { equivalent: true };
  if (!candidateCheck.ok && candidateCheck.findings.some((f) => f.code !== "key-order")) throw Error("A stored proposed repair must account for every structural error");
  let equivalent = true;
  function conceptChange(before, after, kind) {
    const visited = /* @__PURE__ */ new Set([before + "|true"]), agenda = [{ value: before, equivalent: true }];
    while (agenda.length && visited.size <= 1e3) {
      const node = agenda.shift();
      for (const alias of metadata.aliases.filter((a) => a.kind === kind && a.from === node.value)) {
        const eq = alias.equivalent && node.equivalent;
        if (alias.to === after) return { allowed: true, equivalent: eq };
        const key = alias.to + "|" + eq;
        if (!visited.has(key)) {
          visited.add(key);
          agenda.push({ value: alias.to, equivalent: eq });
        }
      }
    }
    const table = kind === "task" ? catalog.intents : catalog.facts;
    return { allowed: !table.has(before) && table.has(after) && distance(before, after, 2) <= 2, equivalent: false };
  }
  const valueChanges = /* @__PURE__ */ new Set(), oldCarriers = /* @__PURE__ */ new Set(), newCarriers = /* @__PURE__ */ new Set(), roleRenames = /* @__PURE__ */ new Map();
  function literal2(value, wires) {
    const used = /* @__PURE__ */ new Set();
    if (!isRef(value)) return { handled: true, value: unboxData(value), used };
    try {
      const result = decodeValueReference(value, wires, { used });
      return { ...result, value: unboxData(result.value), used };
    } catch {
      return { handled: false, used };
    }
  }
  function allowValue(before, after, key) {
    const old = literal2(before?.[key], originals), next = literal2(after[key], candidates);
    if (!next.handled) return false;
    valueChanges.add(after.id.$ref + "|" + key);
    for (const id of old.used) oldCarriers.add(id);
    for (const id of next.used) newCarriers.add(id);
    return true;
  }
  for (const before of originals) {
    const after = byId.get(before.id.$ref);
    if (!after || before.type !== after.type) continue;
    if (before.type === "semantic-goal.task") {
      const intent = catalog.intents.get(after.concept), used = variables2(intent?.wants), renamed = /* @__PURE__ */ new Map();
      for (const from of Object.keys(before).filter((k) => !["id", "type"].includes(k) && !semanticGoalSchema.order.includes(k))) {
        const options = [...used].filter((to) => !own3(before, to) && own3(after, to) && !renamed.has(to) && roleCanBeProposed(from, to, intent) && stableKey(lex(originalCheck, before.id.$ref, from)) === stableKey(lex(candidateCheck, after.id.$ref, to)));
        if (!own3(after, from) && options.length === 1) {
          renamed.set(options[0], from);
          roleRenames.set(before.id.$ref + "|" + from, options[0]);
        }
      }
      for (const key of used) {
        if (!own3(before, key) || !own3(after, key) || stableKey(lex(originalCheck, before.id.$ref, key)) === stableKey(lex(candidateCheck, after.id.$ref, key))) continue;
        const prior = lex(originalCheck, before.id.$ref, key), isHole = prior?.length === 1 && prior[0].kind === "atom" && prior[0].value === "asked";
        const slot = metadata.slots.find((s) => s.concept === after.concept && s.role === key), old = literal2(before[key], originals), next = literal2(after[key], candidates);
        if (slot && next.handled && (isHole && validateInputRepair(void 0, next.value, slot.datatype, catalog.types) || old.handled && validateInputRepair(old.value, next.value, slot.datatype, catalog.types))) allowValue(before, after, key);
      }
    }
    for (const key of Object.keys(after).filter((k) => !own3(before, k))) {
      if (before.type === "semantic-goal.task" && variables2(catalog.intents.get(after.concept)?.wants).has(key) || before.type === "semantic-goal.query" && catalog.queryBindings.get(after.concept) === (catalog.queryRoles.get(after.concept + "|" + key) ?? key)) allowValue(void 0, after, key);
    }
    for (const key of Object.keys(before)) {
      const prior = lex(originalCheck, before.id.$ref, key);
      if (before.type === "semantic-goal.query" && prior?.length === 1 && prior[0].kind === "atom" && prior[0].value === "asked" && catalog.queryBindings.get(after.concept) === (catalog.queryRoles.get(after.concept + "|" + key) ?? key) && stableKey(prior) !== stableKey(lex(candidateCheck, after.id.$ref, key))) allowValue(before, after, key);
    }
  }
  const protectedCarriers = /* @__PURE__ */ new Set(), oldById = new Map(originals.map((w) => [w.id.$ref, w]));
  function protect(value) {
    for (const item of many(value)) if (isRef(item) && oldCarriers.has(item.$ref) && !protectedCarriers.has(item.$ref)) {
      protectedCarriers.add(item.$ref);
      const row = oldById.get(item.$ref);
      if (row) {
        for (const [key, v] of Object.entries(row)) if (key !== "id") protect(v);
      }
    }
  }
  for (const row of originals) if (!oldCarriers.has(row.id.$ref)) {
    for (const [key, value] of Object.entries(row)) if (key !== "id" && !valueChanges.has(row.id.$ref + "|" + key)) protect(value);
  }
  for (const before of originals) {
    if (oldCarriers.has(before.id.$ref) && !protectedCarriers.has(before.id.$ref)) continue;
    const after = byId.get(before.id.$ref);
    if (!after || before.type !== after.type) throw Error("A stored repair removed or changed an original wire kind");
    for (const key of Object.keys(before).filter((k) => !["id", "type"].includes(k))) {
      if (stableKey(lex(originalCheck, before.id.$ref, key)) === stableKey(lex(candidateCheck, after.id.$ref, key))) continue;
      if (roleRenames.has(before.id.$ref + "|" + key)) {
        equivalent = false;
        continue;
      }
      if (valueChanges.has(before.id.$ref + "|" + key)) {
        equivalent = false;
        continue;
      }
      if (key === "concept" && ["semantic-goal.task", "semantic-goal.query"].includes(before.type)) {
        const allowed = conceptChange(before.concept, after.concept, before.type.endsWith(".task") ? "task" : "query");
        if (allowed.allowed) {
          equivalent &&= allowed.equivalent;
          continue;
        }
      }
      throw Error("A stored repair changed an existing constraint or value: @" + before.id.$ref + "." + key);
    }
    for (const key of Object.keys(after).filter((k) => !own3(before, k))) {
      if (before.type === "semantic-goal.task" && key === "agent" && after[key] === "assistant" || valueChanges.has(before.id.$ref + "|" + key) || [...roleRenames].some(([from, to]) => from.startsWith(before.id.$ref + "|") && to === key)) {
        equivalent = false;
        continue;
      }
      throw Error("A stored repair added an undeclared interpretation role: @" + before.id.$ref + "." + key);
    }
  }
  for (const after of candidates) if (!oldById.has(after.id.$ref) && !newCarriers.has(after.id.$ref)) throw Error("A stored repair added a wire outside a confirmed literal value");
  return { equivalent };
}
function report(candidates, complete, examined, probes, reason) {
  const rows = [{ id: ref5("interpretation"), type: "interpretation.report", complete, examined, probes, candidates: candidates.length, reason }];
  candidates.forEach((c, index) => {
    const id = "candidate_" + (index + 1);
    rows.push({ id: ref5(id), type: "interpretation.candidate", order: index + 1, equivalent: c.equivalent, cost: c.cost, probe: c.probe.status, cnl: c.cnl, circuit: c.text });
    c.edits.forEach((edit, at) => rows.push({ id: ref5(id + "_edit_" + (at + 1)), type: "interpretation.edit", candidate: ref5(id), order: at + 1, ...edit }));
  });
  return serializeCircuit(rows);
}

// lib/observed-clarification.mjs
var concept = "observed-input-ambiguity";
var safeKey = /^[A-Za-z][A-Za-z0-9_]{0,63}$/u;
var short = (value, max) => typeof value === "string" && value.trim() && value.length <= max && !/[\p{Cc}]/u.test(value);
var record2 = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
var ref6 = (id) => ({ $ref: id });
function taskInput(request) {
  if (!checkSemanticGoal(request).ok) return null;
  const wires = parseSop(request).wires;
  const [root] = wires;
  if (root?.type !== "semantic-goal.task" || root.agent !== "assistant" || !isRef(root.theme)) return null;
  const used = /* @__PURE__ */ new Set();
  const literal2 = decodeValueReference(root.theme, wires, { used });
  if (!literal2.handled) return null;
  const input = unboxData(literal2.value);
  return record2(input) ? { root, wires, used, input } : null;
}
function inputField(tool, catalog, binding) {
  const inputType = catalog.types.get(tool.params.find((port) => port.name === "input")?.datatype);
  const field = inputType?.kind === "record" && inputType.fields.get(binding);
  return field && !field.required ? field : null;
}
function declaredBindings(tool, catalog) {
  const outcome = tool.kind === "read" && tool.outcomes.get("not-found");
  return outcome?.action === "continue" ? outcome.observe.flatMap(({ pattern }) => pattern.concept === concept && typeof pattern.binding === "string" && inputField(tool, catalog, pattern.binding) ? [pattern.binding] : []) : [];
}
function refinementInvoker(invoke, catalog, bindings) {
  if (!bindings.length) return invoke;
  const availability = new Map(invoke.availability?.map((item) => [item.tool, item]));
  for (const tool of catalog.tools) {
    const declared = declaredBindings(tool, catalog);
    if (!bindings.every((binding) => declared.includes(binding)))
      availability.set(tool.name, { tool: tool.name, available: false, reason: "The selected input is outside this contract." });
  }
  return Object.assign((...args) => invoke(...args), { availability: [...availability.values()] });
}
function observedClarification(request, observations, catalog, maxOptions) {
  let task;
  for (const operation of [...observations].reverse()) {
    if (!operation.accepted) continue;
    const tool = catalog.tools.find((item) => item.name === operation.tool && item.kind === "read");
    const declared = tool && declaredBindings(tool, catalog);
    if (!declared?.length) continue;
    task ??= taskInput(request);
    if (!task) return null;
    const observation = parseObservation(operation.text, { tool: tool.name, operation: operation.operation, catalog });
    if (observation.outcome !== "not-found") continue;
    for (const fact of observation.facts.filter((row) => row.concept === concept && row.polarity === "positive")) {
      const { binding, label, options } = fact;
      if (stableKey(unboxData(fact.input)) !== stableKey(task.input) || !declared.includes(binding) || !safeKey.test(binding) || !short(label, 120)) continue;
      const field = inputField(tool, catalog, binding);
      if (Object.hasOwn(task.input, binding)) continue;
      const alternatives = unboxData(options);
      if (!Array.isArray(alternatives) || alternatives.length < 2 || alternatives.length > maxOptions || alternatives.some((option) => !record2(option) || Object.keys(option).length !== 3 || !short(option.id, 80) || option.id !== option.id.trim() || !short(option.label, 150) || !Object.hasOwn(option, "value") || !matchesDatatype(option.value, field.datatype, catalog.types)) || new Set(alternatives.map((option) => option.id.toLowerCase())).size !== alternatives.length) continue;
      return { binding, label, options: alternatives };
    }
  }
  return null;
}
function bindObservedChoice(request, binding, value) {
  const task = taskInput(request);
  if (!task || !safeKey.test(binding) || Object.hasOwn(task.input, binding)) throw Error("The requested binding is already present");
  const { root, wires, used, input } = task;
  const ids = wires.map((row) => row.id.$ref);
  let prefix = "observed_selection";
  while (ids.some((id) => id.startsWith(prefix + "_"))) prefix += "x";
  const writer = createValueWriter(prefix);
  root.theme = writer.lower("theme", { ...input, [binding]: value });
  const all = [...wires, ...writer.wires], byId = new Map(all.map((row) => [row.id.$ref, row]));
  const reachable = /* @__PURE__ */ new Set(), queue = [root.id];
  for (const reference of queue) {
    if (reachable.has(reference.$ref)) continue;
    reachable.add(reference.$ref);
    for (const [key, item] of Object.entries(byId.get(reference.$ref) ?? {}))
      if (key !== "id") queue.push(...[item].flat().filter(isRef));
  }
  const bound = emitSemantic(all.filter((row) => !used.has(row.id.$ref) || reachable.has(row.id.$ref)), { sourceText: request });
  if (!checkSemanticGoal(bound).ok) throw Error("Selected input does not form a valid semantic goal");
  return bound;
}
function observedChoiceQuestion(clarification) {
  const { label, options } = clarification;
  return {
    kind: "observed-choice",
    circuit: emitSemantic([{
      id: ref6("clarification"),
      type: "semantic-goal.query",
      concept: "choose",
      quantity: "asked",
      minimum: 1,
      maximum: options.length
    }]),
    cnl: "Which " + label + " should I use? " + options.map((option, index) => index + 1 + ". " + option.label).join(" \xB7 ") + " Reply with a listed ID or number, or Cancel."
  };
}

// lib/dialogue.mjs
var constraintFields = { hostReadOnly: "boolean?", hostMaxSteps: "number?", hostMaxCost: "number?", hostTimeBudgetMs: "number?" };
var shape5 = (fields2) => ({ open: false, fields: Object.fromEntries(Object.entries(fields2).map(([key, type]) => [key, { type: type.replace(/\?$/, ""), required: !type.endsWith("?") }])) });
var dialogueSchemas = {
  "dialogue.session": shape5({ format: "number", name: "string", revision: "number", sequence: "number", catalog: "string", interpretation: "string" }),
  "dialogue.context": shape5({ facts: "string", preferences: "string" }),
  "dialogue.turn": shape5({ order: "number", original: "string", effective: "string", status: "string", detail: "string", execution: "string", report: "string", progress: "string", projection: "string?", steps: "number", spentCost: "number" }),
  "dialogue.execution": shape5({ turn: "ref", execution: "string", steps: "number", spentCost: "number" }),
  "dialogue.observation": shape5({ turn: "ref", order: "number", operation: "string", tool: "string", accepted: "boolean", circuit: "string" }),
  "dialogue.exchange": shape5({ turn: "ref", order: "number", kind: "string", question: "string", revision: "number", text: "string", circuit: "string" }),
  "dialogue.remember": shape5({ order: "number", revision: "number", semantic: "string", domain: "string" }),
  "dialogue.pending": shape5({ question: "string", revision: "number", turn: "number", attempt: "number", original: "string", effective: "string", context: "string", domain: "string", kind: "string", cnl: "string", circuit: "string", wire: "string?", role: "string?", datatype: "string?", inputPath: "string?", ...constraintFields }),
  "dialogue.refinement": shape5({ order: "number", binding: "string", selection: "string" }),
  "dialogue.choice": shape5({ order: "number", circuit: "string", cnl: "string", equivalent: "boolean", probe: "string" }),
  "dialogue.suspended": shape5({ turn: "number", attempt: "number", original: "string", effective: "string", context: "string", domain: "string", execution: "string", status: "string", ...constraintFields }),
  "dialogue.response": shape5({ status: "string", revision: "number", turn: "number", original: "string", effective: "string", cnl: "string", question: "string?" })
};
function validateExecutionConstraints(constraints) {
  if (constraints === void 0) return;
  if (!constraints || typeof constraints !== "object" || Array.isArray(constraints) || Object.entries(constraints).some(([key, value]) => key === "readOnly" ? value !== true : !["maxSteps", "maxCost", "timeBudgetMs"].includes(key) || !Number.isFinite(value) || value < (key === "timeBudgetMs" ? 1 : 0) || key === "maxSteps" && !Number.isSafeInteger(value)))
    throw TypeError("Invalid per-execution constraint");
}
var constraintKeys = { hostReadOnly: "readOnly", hostMaxSteps: "maxSteps", hostMaxCost: "maxCost", hostTimeBudgetMs: "timeBudgetMs" };
function constraintSnapshot(constraints) {
  return Object.fromEntries(Object.entries(constraintKeys).filter(([, key]) => constraints?.[key] !== void 0).map(([wire, key]) => [wire, constraints[key]]));
}
function restoreConstraints(wire) {
  const constraints = Object.fromEntries(Object.entries(constraintKeys).filter(([key]) => wire[key] !== void 0).map(([key, field]) => [field, wire[key]]));
  if (!Object.keys(constraints).length) return void 0;
  validateExecutionConstraints(constraints);
  return constraints;
}
var ref7 = (id) => ({ $ref: id });
var many2 = (x) => x === void 0 ? [] : Array.isArray(x) ? x : [x];
var allowedRepair = /* @__PURE__ */ new Set(["invalid_input", "no_capability", "needs_input", "blocked"]);
var uncertain = /* @__PURE__ */ new Set(["needs_observation", "paused", "persistence_error", "persistence_conflict", "state_export_error", "needs_checkpoint"]);
var clone = (x) => structuredClone(x);
var textBytes = (text) => new TextEncoder().encode(text).length;
var factText = (records, catalog) => serializeNativeFacts(records.map((r) => r.fact), { catalog, metadata: records.map((r) => ({ observedAt: r.observedAt, source: r.source })) });
function renameSemantic(text, prefix) {
  const checked = checkSemanticGoal(text, { mode: "context" });
  if (!checked.ok) throw Error("Cannot rename invalid semantic context");
  const map = new Map(checked.wires.map((w) => [w.id, prefix + w.id]));
  return checked.wires.map((w) => "@" + map.get(w.id) + " " + w.type + w.slots.map((s) => " " + s.key + "=" + (s.kind === "ref" ? "$" + (map.get(s.value.$ref) ?? s.value.$ref) : s.raw)).join("")).join("\n") + (checked.wires.length ? "\n" : "");
}
function parseRemember(text, catalog, state) {
  const checked = checkSemanticGoal(text, { mode: "context" });
  if (!checked.ok) throw Error("Invalid dialogue context: " + checked.findings.map((f) => f.code).join("; "));
  const wires = parseSop(text).wires, byId = new Map(wires.map((w) => [w.id.$ref, w])), corrections = wires.filter((w) => w.type === "semantic-goal.correction");
  for (const w of corrections) {
    if (w.concept !== "replace" || !isRef(w.theme) || Object.keys(w).some((k) => !["id", "type", "concept", "theme"].includes(k)) || byId.get(w.theme.$ref)?.type !== "semantic-goal.info") throw Error('A correction is concept="replace" theme=$replacementInfo');
  }
  const lowered = emitSemantic(wires.filter((w) => w.type !== "semantic-goal.correction"), { sourceText: text });
  const parsed = parseContextDetailed(lowered);
  parsed.entries = parsed.entries.map((e) => ({ ...e, fact: projectSemanticInfo(e.fact, catalog) }));
  parsed.facts = parsed.entries.map((e) => e.fact);
  for (const row of parsed.entries) {
    validateFact(row.fact, catalog);
    if (catalog.facts.get(row.fact.concept).mode !== "state") throw Error("Conversation assertions must be state facts, not completion receipts or inferred facts");
  }
  for (const correction of corrections) {
    const entry = parsed.entries.find((e) => e.id === correction.theme.$ref);
    if (!entry || !state.getByIdentity(entry.fact)) throw Error("A replacement correction must name an existing canonical state identity");
  }
  const prefs = [];
  for (const wire of wires.filter((w) => w.type === "semantic-goal.preference")) {
    let include = function(value) {
      for (const v of many2(value)) if (isRef(v) && !selected.has(v.$ref)) {
        const row = byId.get(v.$ref);
        if (!row) throw Error("Missing preference literal");
        selected.add(v.$ref);
        Object.entries(row).filter(([k]) => k !== "id").forEach(([, x]) => include(x));
      }
    };
    if (isRef(wire.topic)) throw Error("A persistent preference must use a literal scope; query references are local to one request");
    const selected = /* @__PURE__ */ new Set([wire.id.$ref]);
    include(wire.theme);
    prefs.push({ key: wire.concept + "." + wire.property + "|" + String(wire.topic ?? "*"), text: emitSemantic(wires.filter((w) => selected.has(w.id.$ref)), { sourceText: text }) });
  }
  return { entries: parsed.entries, prefs };
}
function givenContext(requestText) {
  const checked = checkSemanticGoal(requestText);
  if (!checked.ok && checked.findings.some((f) => f.code !== "key-order")) return "";
  const wires = parseSop(requestText).wires, byId = new Map(wires.map((w) => [w.id.$ref, w])), selected = /* @__PURE__ */ new Set();
  function include(value) {
    for (const v of many2(value)) if (isRef(v) && !selected.has(v.$ref)) {
      const w = byId.get(v.$ref);
      if (!w || !["semantic-goal.info", "semantic-goal.attachment"].includes(w.type)) return;
      selected.add(v.$ref);
      Object.entries(w).filter(([k]) => k !== "id").forEach(([, x]) => include(x));
    }
  }
  for (const value of many2(wires[0]?.given)) if (byId.get(value?.$ref)?.type === "semantic-goal.info") include(value);
  return emitSemantic(wires.filter((w) => selected.has(w.id.$ref)), { sourceText: requestText });
}
function literalAnswer(answerText, { datatype, types } = {}) {
  if (typeof answerText !== "string") throw Error("The answer must be CNL or a semantic-goal.answer circuit");
  if (answerText.trim().startsWith("@")) {
    const checked = checkSemanticGoal(answerText);
    if (!checked.ok) throw Error("Invalid semantic-goal answer: include one answer and its connected literal carriers only");
    const wires = parseSop(answerText).wires, root = wires[0], byId = new Map(wires.map((w) => [w.id.$ref, w]));
    if (root?.type !== "semantic-goal.answer" || root.concept !== "answer" || !Object.hasOwn(root, "theme") || Object.keys(root).some((k) => !["id", "type", "concept", "theme"].includes(k))) throw Error('An answer uses concept="answer" theme=value');
    const used = /* @__PURE__ */ new Set(), decoded = isRef(root.theme) ? decodeValueReference(root.theme, byId, { used }) : null;
    if (isRef(root.theme) && !decoded?.handled) throw Error("Answer references must be literal carriers");
    if (wires.slice(1).some((w) => !used.has(w.id.$ref))) throw Error("The answer contains unconsumed semantic wires");
    return { value: decoded?.handled ? unboxData(decoded.value) : root.theme, label: null };
  }
  const text = answerText.trim(), match = /^Set ([A-Za-z][A-Za-z ._-]*) to (.+?)[.]?$/iu.exec(text);
  const raw = match ? match[2] : text, label = match?.[1] ?? null;
  let value;
  if (/^"(?:[^"\\]|\\.)*"$/u.test(raw)) value = JSON.parse(raw);
  else if (/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/iu.test(raw)) value = Number(raw);
  else if (/^(?:true|false)$/iu.test(raw)) value = raw.toLowerCase() === "true";
  else if (datatype && matchesDatatype(false, datatype, types) && /^(?:yes|no)$/iu.test(raw)) value = raw.toLowerCase() === "yes";
  else if (datatype && (matchesDatatype("", datatype, types) || matchesDatatype(raw, datatype, types)) && raw && !/[\n\r]/u.test(raw)) value = raw;
  else throw Error("Reply with a typed value, or use: Set <role> to <quoted text or number>.");
  if (typeof value === "number" && !Number.isFinite(value)) throw Error("Answer number must be finite");
  return { label, value };
}
function createDialogue({ catalogText, interpretationText = "", invoke, sessionId, contextText = "", domainContextText = "", clock = () => Date.now(), limits = {}, runOptions = {}, diagnose, presentEvidence = false, failurePresentationText = "", failurePresentation = [], requestProjection } = {}) {
  sessionId ??= "conversation_" + globalThis.crypto.randomUUID().replaceAll("-", "_");
  const preparedCatalog = prepareCatalog(catalogText), catalog = instantiatePreparedCatalog(preparedCatalog, catalogText), metadata = loadInterpretation(interpretationText, catalog);
  const project = configureRequestProjection(requestProjection, { catalog, sessionId, hostLimits: runOptions.limits });
  if (typeof invoke !== "function" || !/^[A-Za-z_][A-Za-z0-9_.-]*$/u.test(sessionId)) throw Error("A dialogue needs an invoker and stable session identifier");
  const bounds = { maxTurns: 1e3, maxMemoryFacts: 1e4, maxSnapshotBytes: 16 * 1024 * 1024, maxCandidates: 8, maxEdits: 2, maxProbes: 16, ...limits };
  for (const [key, value] of Object.entries(bounds)) if (!["maxTurns", "maxMemoryFacts", "maxSnapshotBytes", "maxCandidates", "maxEdits", "maxProbes"].includes(key) || !Number.isSafeInteger(value) || value < 1) throw Error("Invalid dialogue budget " + key);
  let state = createBeliefState(catalog, [], { clock }), preferences = /* @__PURE__ */ new Map(), revision = 0, sequence = 0, busy = false, pending = null, suspended = null;
  const turns = [], remembers = [], usage = /* @__PURE__ */ new Map();
  const preferenceText = () => [...preferences.values()].map((text, index) => renameSemantic(text, "pref_" + index + "_")).join("");
  const memoryText = () => factText(state.active().filter((r) => r.mode === "state"), catalog);
  function rememberMany(items) {
    if (busy) throw Error("A running dialogue turn owns its context");
    const next = createBeliefState(catalog, [], { clock, snapshot: state.exportSnapshot() }), prefs = new Map(preferences), accepted = [];
    for (const { contextText: contextText2 = "", domainContextText: domainContextText2 = "" } of items) {
      const parsed = parseRemember(contextText2, catalog, next), native = parseNativeFacts(domainContextText2, { catalog });
      for (const entry of native.entries) if (catalog.facts.get(entry.fact.concept).mode !== "state") throw Error("Conversation assertions must be state facts");
      const entries = [...parsed.entries, ...native.entries];
      next.integrate(entries.map((e) => e.fact), { metadataByFact: new Map(entries.map((e) => [stableKey(e.fact), { observedAt: e.observedAt, source: e.source }])) });
      if (next.activeCount() > bounds.maxMemoryFacts) throw Error("Dialogue memory fact budget exhausted; supply an external knowledge store");
      parsed.prefs.forEach((p) => prefs.set(p.key, p.text));
      if (contextText2 || domainContextText2) accepted.push({ semantic: contextText2, domain: domainContextText2 });
    }
    const candidatePrefs = [...prefs.values()].map((text, index) => renameSemantic(text, "pref_" + index + "_")).join("");
    compileControls('@check semantic-goal.task concept="check" agent=assistant\n', candidatePrefs);
    if (accepted.length) {
      state = next;
      preferences = prefs;
      for (const item of accepted) remembers.push({ revision: ++revision, ...item });
    }
    return { revision, facts: state.activeCount(), preferences: preferences.size };
  }
  function remember(item = {}) {
    return rememberMany([item]);
  }
  function readControls(text) {
    const checked = checkSemanticGoal(text);
    try {
      if (!checked.ok && checked.findings.length && checked.findings.every((f) => f.code === "key-order")) text = emitSemantic(parseSop(text).wires, { sourceText: text });
      return compileControls(text, preferenceText());
    } catch {
      const base = compileControls('@check semantic-goal.task concept="check" agent=assistant\n', preferenceText());
      const strict = checked.wires.some((w) => w.type === "semantic-goal.preference" && w.attrs.concept === "interpretation" && w.attrs.property === "mode" && w.attrs.theme === "strict");
      return strict ? { ...base, get: (key, ...args) => key === "interpretation.mode" ? "strict" : base.get(key, ...args) } : base;
    }
  }
  function combinedFacts(extra = "") {
    if (!extra) return memoryText();
    const extraEntries = parseNativeFacts(extra, { catalog }).entries.filter((e) => {
      const tool = catalog.tools.find((t) => t.name === e.source);
      return !tool || catalog.facts.get(e.fact.concept).mode === "receipt" && tool.kind === "write" || metadata.memory.get(e.fact.concept) === "session";
    }), combined = createBeliefState(catalog, [], { clock });
    const entries = [...extraEntries, ...state.active().filter((r) => r.mode === "state")];
    for (const e of entries) combined.integrate([e.fact], { source: e.source, observedAt: e.observedAt });
    return factText(combined.active(), catalog);
  }
  function temporaryFacts(result) {
    const records = result.history?.filter((r) => r.active && r.mode !== "derived") ?? [];
    return records.length ? factText(records, catalog) : "";
  }
  function retainObserved(result) {
    const history = result.history ?? [], activeKeys = new Set(history.filter((r) => r.active).map((r) => stableKey(r.fact)));
    const removed = history.filter((r) => !r.active && r.mode === "state" && !activeKeys.has(stableKey(r.fact)) && state.findExact(r.fact));
    const records = history.filter((r) => r.active && r.mode === "state" && metadata.memory.get(r.fact.concept) === "session" && catalog.tools.some((t) => t.name === r.source));
    if (!records.length && !removed.length) return null;
    const next = createBeliefState(catalog, [], { clock, snapshot: state.exportSnapshot() });
    if (removed.length) next.integrate([], { invalidate: removed.map((r) => r.fact) });
    const invalidated = createBeliefState(catalog, [], { clock, snapshot: next.exportSnapshot() });
    for (const record3 of records) next.integrate([record3.fact], { source: record3.source, observedAt: record3.observedAt });
    if (next.activeCount() > bounds.maxMemoryFacts) {
      state = invalidated;
      revision++;
      return "Observed results are archived, but session memory is full. Known-obsolete facts were removed; new state must be retrieved before reuse.";
    }
    state = next;
    revision++;
    return null;
  }
  function observationsFor(result) {
    const accepted = new Set(parseSop(result.traceText ?? "").wires.filter((w) => w.type === "agent.event" && w.kind === "observed").map((w) => w.operation));
    return (result.observations ?? []).map((o) => ({ ...o, accepted: accepted.has(o.operation) }));
  }
  function response(fields2) {
    const cnlText = fields2.cnlText ?? "", row = { id: ref7("response"), type: "dialogue.response", status: fields2.status, revision, turn: fields2.turn ?? turns.length, original: fields2.originalRequestText ?? "", effective: fields2.effectiveRequestText ?? "", cnl: cnlText, ...fields2.question ? { question: fields2.question.id } : {} };
    return { ...fields2, revision, responseText: serializeCircuit([row]) };
  }
  const projectFailure = presentEvidence && (failurePresentationText || failurePresentation.length) ? compileFailurePresentation(catalog, failurePresentationText, failurePresentation) : null;
  function presentedFailure(result, diagnosis, mode) {
    const notice = projectFailure?.(result);
    if (!notice) return { ...diagnosis, cnlText: diagnosis.cnlText };
    return {
      ...diagnosis,
      presentedFailure: true,
      cnlText: notice.message + (mode !== "strict" && notice.question ? " " + notice.question : "")
    };
  }
  function fallbackExplanation(result) {
    const complete = result.assessments?.at(-1)?.trace?.filter((r) => ["completed", "supported"].includes(r.state) && r.kind === "task").map((r) => r.concept) ?? [];
    return "Execution status: " + result.status + ". " + (result.steps ? "Tool calls: " + result.steps + ". " : "") + (complete.length ? "Supported tasks: " + [...new Set(complete)].join(", ") + ". " : "") + (result.detail ?? "");
  }
  async function diagnoseResult(options, result) {
    if (typeof diagnose === "function") return await diagnose({ ...options, result });
    if (result.diagnosis) return { diagnosis: result.diagnosis, cnlText: result.cnlText ?? result.diagnosis.cnlText, diagnosticText: result.diagnosticText ?? result.diagnosis.diagnosticText };
    return { cnlText: fallbackExplanation(result), diagnosticText: result.progressText ?? "" };
  }
  function questionCnl(candidates) {
    return candidates.length === 1 ? "Did you mean the following request? " + candidates[0].cnl + " Reply: Yes, No, or Choose 1." : "Which request do you mean? " + candidates.map((c, index) => index + 1 + ". " + c.cnl).join(" ") + " Reply: Choose <number>, or Cancel.";
  }
  function choiceCircuit(candidates) {
    return emitSemantic([{ id: ref7("clarification"), type: "semantic-goal.query", concept: "choose", quantity: "asked", minimum: 1, maximum: candidates.length }]);
  }
  function unresolvedTaskArgument(requestText) {
    const checked = checkSemanticGoal(requestText);
    if (!checked.ok) return null;
    for (const w of checked.wires.filter((w2) => w2.type === "semantic-goal.task")) for (const slot of metadata.slots.filter((s) => s.concept === w.attrs.concept)) {
      const values = w.slots.filter((v) => v.key === slot.role);
      if (values.length === 1 && values[0].kind === "atom" && values[0].value === "asked") return { wire: w.id, role: slot.role, concept: w.attrs.concept, kind: "missing_role" };
    }
    return null;
  }
  function canClarifyArguments(requestText, activeCatalog = catalog) {
    try {
      compileRequest(requestText, activeCatalog);
      return true;
    } catch (error) {
      return error.status === "needs_input" && error.goalIssue?.kind === "missing_role";
    }
  }
  function missingQuestion(requestText, result, activeCatalog = catalog) {
    if (!checkSemanticGoal(requestText).ok || !canClarifyArguments(requestText, activeCatalog)) return null;
    const nested = findInputClarification(requestText, { catalog: activeCatalog, metadata });
    if (nested) return nested;
    let wires;
    try {
      wires = parseSop(requestText).wires;
    } catch {
      return null;
    }
    const issue = unresolvedTaskArgument(requestText) ?? result.failure ?? result.goalIssue;
    let selected;
    if (issue?.wire && issue?.role) selected = { wire: wires.find((w) => w.id.$ref === issue.wire), role: issue.role };
    if (!selected?.wire) {
      for (const wire of wires.filter((w) => w.type === "semantic-goal.task")) {
        const slot2 = metadata.slots.find((s) => s.concept === wire.concept && !Object.hasOwn(wire, s.role));
        if (slot2) {
          selected = { wire, role: slot2.role };
          break;
        }
      }
    }
    if (!selected?.wire || Object.hasOwn(selected.wire, selected.role) && !(issue?.kind === "missing_role" && selected.wire[selected.role] === "asked")) return null;
    const slot = metadata.slots.find((s) => s.concept === selected.wire.concept && s.role === selected.role);
    if (!slot) return null;
    const questionWire = clone(selected.wire);
    questionWire.type = "semantic-goal.query";
    questionWire[selected.role] = "asked";
    const byId = new Map(wires.map((w) => [w.id.$ref, w])), selectedIds = /* @__PURE__ */ new Set([questionWire.id.$ref]), queue = [questionWire];
    for (let at = 0; at < queue.length; at++) for (const [key, value] of Object.entries(queue[at])) if (key !== "id") {
      for (const item of many2(value)) if (isRef(item) && !selectedIds.has(item.$ref)) {
        selectedIds.add(item.$ref);
        queue.push(clone(byId.get(item.$ref)));
      }
    }
    let circuit = "";
    try {
      circuit = emitSemantic(queue, { sourceText: requestText });
      if (!checkSemanticGoal(circuit).ok) circuit = "";
    } catch {
    }
    if (!circuit) return null;
    return { kind: "value", wire: selected.wire.id.$ref, role: selected.role, datatype: slot.datatype, label: slot.label, circuit, cnl: "Which " + slot.label + " should I use for " + (metadata.intents.get(selected.wire.concept) ?? selected.wire.concept) + "? Reply with a " + slot.datatype + " value, or use: Set " + selected.role + ' to "<value>".' };
  }
  async function offer({ original, effective, turn, attempt, context, domain, result, stale = false, refinements = [], executionConstraints, signal, projection }) {
    const activeCatalog = projection?.catalog ?? catalog;
    const diagnosis = await diagnoseResult({ catalogText: projection?.catalogText ?? catalogText, requestText: effective, contextText: context, domainContextText: domain }, result), controls = readControls(effective), mode = controls?.get("interpretation.mode") ?? "ask";
    const clarification = !stale && (projection || original === effective || refinements.length) && ["blocked", "tool_stopped"].includes(result.status) ? observedClarification(effective, observationsFor(result), activeCatalog, bounds.maxCandidates) : null;
    if (clarification) {
      const id2 = sessionId + "_question_" + ++sequence, question2 = {
        ...observedChoiceQuestion(clarification),
        id: id2,
        revision,
        choices: clarification.options.map(({ id: id3, label }, index) => ({ number: index + 1, id: id3, label }))
      };
      pending = { question: question2, revision, original, effective, turn, attempt, context, domain, candidates: [], clarification, refinements, executionConstraints };
      Object.assign(turns[turn - 1], { status: "needs_input", detail: question2.cnl });
      turns[turn - 1].exchanges.push({ kind: "question", question: id2, revision, text: question2.cnl, circuit: question2.circuit });
      return response({ status: "needs_input", turn, originalRequestText: original, effectiveRequestText: effective, result, question: question2, cnlText: question2.cnl });
    }
    if (projection && mode !== "strict" && !stale) {
      const question2 = missingQuestion(effective, result, activeCatalog);
      if (question2) {
        const id2 = sessionId + "_question_" + ++sequence;
        const questionRecord = { ...question2, id: id2, revision, choices: [] };
        pending = { question: questionRecord, revision, original, effective, turn, attempt, context, domain, candidates: [], refinements, executionConstraints };
        Object.assign(turns[turn - 1], { status: "needs_input", detail: question2.cnl });
        turns[turn - 1].exchanges.push({ kind: "question", question: id2, revision, text: question2.cnl, circuit: question2.circuit });
        return response({ status: "needs_input", turn, originalRequestText: original, effectiveRequestText: effective, result, question: questionRecord, cnlText: question2.cnl });
      }
    }
    if (projection || refinements.length) return response({
      status: result.status,
      turn,
      originalRequestText: original,
      effectiveRequestText: effective,
      result,
      ...presentedFailure(result, diagnosis, mode)
    });
    if (!allowedRepair.has(result.status) || mode === "strict") return response({ status: result.status, turn, originalRequestText: original, effectiveRequestText: effective, result, ...presentedFailure(result, diagnosis, mode) });
    const proposals = proposeInterpretations({ catalogText, preparedCatalog, interpretationText, requestText: effective, contextText: context, domainContextText: domain, clock, availability: invoke.availability, limits: { maxCandidates: Math.min(controls?.get("interpretation.max-candidates") ?? 8, bounds.maxCandidates), maxEdits: Math.min(controls?.get("interpretation.max-edits") ?? 2, bounds.maxEdits), maxProbes: Math.min(controls?.get("interpretation.max-probes") ?? 16, bounds.maxProbes) } });
    const candidates = proposals.candidates.filter((c) => c.probe.status !== "needs_input" || c.edits.some((e) => e.kind !== "context-slot")).map((c) => ({ circuit: c.text, cnl: c.cnl, equivalent: c.equivalent, probe: c.probe.status, edits: c.edits }));
    if (stale && !candidates.length) {
      const probe = probeInterpretation({ catalogText, preparedCatalog, requestText: effective, contextText: context, domainContextText: domain, clock, availability: invoke.availability });
      if (["planned", "supported"].includes(probe.status)) candidates.push({ circuit: effective, cnl: renderGoalCnl(effective, { catalog, metadata }), equivalent: true, probe: probe.status, edits: [] });
    }
    const auto = candidates.filter((c) => c.equivalent && ["planned", "supported", "needs_input"].includes(c.probe));
    if (!stale && proposals.complete && mode === "auto-equivalent" && auto.length === 1 && candidates.filter((c) => c.equivalent).length === 1 && attempt < bounds.maxEdits + 1) {
      turns[turn - 1].exchanges.push({ kind: "reinterpretation", question: "", revision, text: auto[0].cnl, circuit: auto[0].circuit });
      return await execute({ original, effective: auto[0].circuit, turn, attempt: attempt + 1, context, domain, repair: proposals.text, executionConstraints, signal });
    }
    const missing = !candidates.length ? missingQuestion(effective, result) : null;
    if (!candidates.length && !missing) return response({
      status: result.status,
      turn,
      originalRequestText: original,
      effectiveRequestText: effective,
      result,
      ...presentedFailure(result, diagnosis, mode),
      interpretationText: proposals.text
    });
    const id = sessionId + "_question_" + ++sequence, question = { id, revision, kind: missing?.kind ?? "choice", cnl: missing?.cnl ?? questionCnl(candidates), circuit: missing?.circuit ?? choiceCircuit(candidates), choices: candidates.map((c, index) => ({ number: index + 1, ...c })), ...missing ? { wire: missing.wire, role: missing.role, datatype: missing.datatype, label: missing.label, ...missing.inputPath !== void 0 ? { inputPath: missing.inputPath } : {} } : {} };
    pending = { question, revision, original, effective, turn, attempt, context, domain, candidates, executionConstraints };
    Object.assign(turns[turn - 1], { status: "needs_input", detail: question.cnl });
    turns[turn - 1].exchanges.push({ kind: "question", question: id, revision, text: question.cnl, circuit: question.circuit });
    return response({ status: "needs_input", turn, originalRequestText: original, effectiveRequestText: effective, result, ...diagnosis, question, interpretationText: proposals.text, cnlText: (stale ? "The context changed; please review the current question. " : "") + (result.status === "needs_input" && !result.steps && question.kind === "value" ? "" : diagnosis.cnlText + " ") + question.cnl });
  }
  function regenerate(row, active) {
    if (!row.projection) return null;
    if (!project) throw Error("The projected turn has no configured strategy");
    const projection = project(row.original, row.order, JSON.parse(row.projection), active);
    if (!projection?.record) throw Error("The projected turn cannot be regenerated");
    return projection;
  }
  async function execute({ original, effective, turn, attempt, context, domain, repair = "", resuming = false, executionId, signal, refinements = [], executionConstraints }) {
    const saved = turns[turn - 1].projection;
    let projection, activeInvoke = invoke;
    try {
      if (saved) projection = regenerate(turns[turn - 1], { context, executionConstraints });
      else if (project && attempt === 1 && !resuming) projection = project(original, turn, void 0, { context, executionConstraints });
      if (projection?.record && invoke.catalogSource !== void 0) {
        if (typeof invoke.withCatalogExtension !== "function" || invoke.catalogSource !== catalogText)
          throw Error("Registered invoker cannot bind the validated request scope");
        activeInvoke = invoke.withCatalogExtension(projection.catalogExtension);
        if (activeInvoke.catalogSource !== projection.catalogText) throw Error("Scoped binding has a different catalog");
      }
    } catch (error) {
      const detail = "The request-scoped projection could not be validated. " + error.message;
      Object.assign(turns[turn - 1], { status: "invalid_input", detail });
      return response({ status: "invalid_input", turn, originalRequestText: original, effectiveRequestText: effective, cnlText: detail });
    }
    if (projection && !projection.record) {
      const detail = "The original request still has unresolved semantic roles.";
      Object.assign(turns[turn - 1], { status: "needs_input", detail });
      return response({
        status: "needs_input",
        turn,
        originalRequestText: original,
        effectiveRequestText: original,
        cnlText: detail,
        projection: { pending: projection.pending, consumed: projection.consumed ?? [] }
      });
    }
    if (projection && !saved) {
      turns[turn - 1].projection = JSON.stringify(projection.record);
      effective = projection.effective;
    }
    const activeCatalog = projection?.catalog ?? catalog;
    const visibleProjection = projection && { ...projection.record, consumed: projection.consumed, pending: projection.pending };
    Object.assign(turns[turn - 1], { status: "running", effective });
    const execution = executionId ?? sessionId + "_turn_" + turn + "_attempt_" + attempt;
    const controls = readControls(effective), otherUsage = [...usage].filter(([key, item]) => key !== execution && item.turn === turn).map(([, item]) => item);
    const priorSteps = otherUsage.reduce((sum, item) => sum + item.steps, 0), priorCost = otherUsage.reduce((sum, item) => sum + item.spentCost, 0), stepLimit = Math.min(controls?.get("execution.max-steps") ?? 40, runOptions.limits?.maxSteps ?? Infinity, executionConstraints?.maxSteps ?? Infinity);
    const costLimits = [controls?.get("execution.max-cost"), runOptions.limits?.maxCost, executionConstraints?.maxCost].filter((x) => x !== null && x !== void 0), costLimit = costLimits.length ? Math.min(...costLimits) : null;
    const executionLimits = { ...runOptions.limits, maxSteps: Math.max(0, stepLimit - priorSteps), ...costLimit !== null ? { maxCost: Math.max(0, costLimit - priorCost) } : {} };
    if (executionConstraints?.timeBudgetMs !== void 0)
      executionLimits.timeBudgetMs = Math.min(executionConstraints.timeBudgetMs, executionLimits.timeBudgetMs ?? Infinity);
    let executiveSnapshot = null, executiveInitialized = false;
    const clarify = canClarifyArguments(effective, activeCatalog), inputQuestion = clarify ? findInputClarification(effective, { catalog: activeCatalog, metadata }) : null, unknown = clarify ? unresolvedTaskArgument(effective) : null;
    const preliminary = inputQuestion || unknown;
    const executionSignal = signal && runOptions.signal ? AbortSignal.any([signal, runOptions.signal]) : signal ?? runOptions.signal;
    const result = preliminary ? { status: "needs_input", detail: inputQuestion ? "Task @" + inputQuestion.wire + " requires a " + inputQuestion.datatype + " value for " + inputQuestion.role + (inputQuestion.inputPath ?? "") + "." : "Task @" + unknown.wire + " requires a value for " + unknown.role + ".", failure: unknown ?? { kind: "missing_role", wire: inputQuestion.wire, role: inputQuestion.role }, steps: 0, spentCost: 0, observations: [], assessments: [], history: [], facts: [] } : await runAgent({ ...runOptions, readOnly: Boolean(projection) || runOptions.readOnly === true || executionConstraints?.readOnly === true, signal: executionSignal, catalogText: projection?.catalogText ?? catalogText, preparedCatalog: projection?.preparedCatalog ?? preparedCatalog, requestText: effective, contextText: context, domainContextText: domain, invoke: refinementInvoker(activeInvoke, activeCatalog, refinements.map((row2) => row2.binding)), clock, executionId: execution, resume: resuming ? "require" : runOptions.resume, limits: executionLimits, onState: async (snapshot, metadata2) => {
      executiveSnapshot = clone(snapshot);
      executiveInitialized = metadata2.initialized;
      if (runOptions.onState) await runOptions.onState(snapshot, metadata2);
    } });
    const executiveState = { ...result, history: executiveSnapshot?.records ?? result.history };
    const prior = usage.get(execution), accountedSteps = Math.max(result.steps, prior?.steps ?? 0), accountedCost = Math.max(result.spentCost, prior?.spentCost ?? 0);
    usage.set(execution, { turn, steps: accountedSteps, spentCost: accountedCost });
    const warning = retainObserved(executiveState), row = turns[turn - 1];
    Object.assign(row, { effective, status: result.status, detail: result.detail, execution, report: result.reportText ?? "", progress: result.progressText ?? "", steps: priorSteps + accountedSteps, spentCost: priorCost + accountedCost });
    row.observations.push(...observationsFor(result).filter((o) => !row.observations.some((old) => old.operation === o.operation && old.text === o.text)));
    const currentDomain = executiveInitialized ? temporaryFacts(executiveState) : domain;
    const lastTool = result.calls?.at(-1)?.tool, possibleWrite = result.status === "invalid_observation" && catalog.tools.find((t) => t.name === lastTool)?.kind === "write";
    if (uncertain.has(result.status) || possibleWrite) {
      suspended = { turn, attempt, original, effective, context, domain, execution, status: result.status, refinements, executionConstraints };
      pending = null;
    } else suspended = null;
    if (result.status === "solved") {
      const evidence = presentEvidence ? presentGoalEvidence({ catalog: activeCatalog, requestText: effective, result }) : "";
      pending = null;
      return response({ status: "solved", turn, originalRequestText: original, effectiveRequestText: effective, result, ...visibleProjection && { projection: visibleProjection }, interpretationText: repair, warning, ...evidence && { presentedEvidence: true }, cnlText: evidence || "Completed: " + renderGoalCnl(effective, { catalog, metadata }) });
    }
    const offered = await offer({ original, effective, turn, attempt, context, domain: currentDomain, result, refinements, executionConstraints, signal, projection });
    if (visibleProjection) offered.projection = visibleProjection;
    if (repair) offered.automaticInterpretationText = repair;
    if (warning) offered.warning = warning;
    return offered;
  }
  function recordTurn(requestText, status = "running", detail = "") {
    const turn = turns.length + 1;
    turns.push({ order: turn, original: requestText, effective: requestText, status, detail, execution: "", report: "", progress: "", steps: 0, spentCost: 0, observations: [], exchanges: [] });
    revision++;
    return turn;
  }
  async function submit({ requestText, contextText: contextText2 = "", domainContextText: domainContextText2 = "", signal, executionConstraints } = {}) {
    if (busy) throw Error("Only one dialogue turn may execute at a time");
    if (typeof requestText !== "string") throw Error("The request must be a semantic-goal text string");
    validateExecutionConstraints(executionConstraints);
    if (executionConstraints) executionConstraints = { ...executionConstraints };
    if (suspended) return response({ status: "needs_reconciliation", originalRequestText: suspended.original, effectiveRequestText: suspended.effective, cnlText: "Execution " + suspended.execution + " is suspended. Resume its original operation before accepting another task." });
    if (turns.length >= bounds.maxTurns) throw Error("Conversation turn budget exhausted; export the session and provide a larger explicit budget");
    const checked = checkSemanticGoal(requestText), root = checked.wires[0], contextKind = checked.ok && ["semantic-goal.info", "semantic-goal.preference", "semantic-goal.correction"].includes(root?.type), expressive = checked.ok && root?.type === "semantic-goal.expressive";
    const givens = !contextKind && !expressive ? givenContext(requestText) : "";
    try {
      rememberMany([{ contextText: contextText2, domainContextText: domainContextText2 }, ...contextKind ? [{ contextText: requestText }] : givens ? [{ contextText: givens }] : []]);
    } catch (error) {
      const detail = "The supplied context is not usable: " + error.message + ". No new context was retained. Please correct its declared concept or value.";
      const turn2 = recordTurn(requestText, "needs_input", detail);
      return response({ status: "needs_input", turn: turn2, originalRequestText: requestText, effectiveRequestText: requestText, cnlText: detail });
    }
    if (contextKind || expressive) {
      const status = contextKind ? "remembered" : "acknowledged", cnlText = contextKind ? "Recorded the supplied information or preference. No tool was called." : "Acknowledged.";
      const turn2 = recordTurn(requestText, status, cnlText);
      if (pending && (contextKind || contextText2 || domainContextText2)) {
        const saved = pending;
        pending = null;
        busy = true;
        try {
          const refreshed = await offer({ ...saved, projection: regenerate(turns[saved.turn - 1]), context: preferenceText(), domain: combinedFacts(saved.domain), result: { status: "needs_input", detail: "The conversation context changed.", steps: 0, observations: [], assessments: [] }, stale: true });
          return response({ status, turn: turn2, originalRequestText: requestText, effectiveRequestText: requestText, ...refreshed.question ? { question: refreshed.question } : {}, cnlText: cnlText + " " + (refreshed.question?.cnl ?? refreshed.cnlText) });
        } finally {
          busy = false;
        }
      }
      if (pending) {
        pending.revision = revision;
        pending.question.revision = revision;
      }
      return response({ status, turn: turn2, originalRequestText: requestText, effectiveRequestText: requestText, cnlText });
    }
    pending = null;
    const turn = recordTurn(requestText);
    busy = true;
    try {
      return await execute({ original: requestText, effective: requestText, turn, attempt: 1, context: preferenceText(), domain: memoryText(), signal, executionConstraints });
    } finally {
      busy = false;
    }
  }
  function pendingResponse(saved, fields2) {
    return response({ turn: saved.turn, originalRequestText: saved.original, effectiveRequestText: saved.effective, ...fields2 });
  }
  function cancel({ questionId = pending?.question.id, reason = "The proposed interpretation was declined." } = {}) {
    if (busy) throw Error("Only one dialogue turn may execute at a time");
    if (!pending || pending.question.id !== questionId) return response({ status: "stale_question", cnlText: "This question is no longer pending. Use the latest question identifier." });
    const saved = pending;
    pending = null;
    const text = typeof reason === "string" && reason.trim() ? reason : "The proposed interpretation was declined.";
    const row = turns[saved.turn - 1];
    row.status = "cancelled";
    row.detail = text;
    row.exchanges.push({ kind: "rejection", question: questionId, revision, text, circuit: "" });
    return pendingResponse(saved, { status: "cancelled", cnlText: text + " The original goal has not been changed. Supply a revised semantic-goal request when ready." });
  }
  async function reply({ questionId, choice, answerText } = {}) {
    if (busy) throw Error("Only one dialogue turn may execute at a time");
    if (!pending || pending.question.id !== questionId) return response({ status: "stale_question", cnlText: "This question is no longer pending. Use the latest question identifier." });
    const saved = pending, text = typeof answerText === "string" ? answerText.trim() : "";
    if (/^(?:cancel|stop)[.!]?$/iu.test(text) || ["choice", "observed-choice"].includes(saved.question.kind) && /^(?:no|none|neither|reject)[.!]?$/iu.test(text)) return cancel({ questionId });
    busy = true;
    turns[saved.turn - 1].exchanges.push({ kind: "answer", question: questionId, revision, text: answerText ?? (choice !== void 0 ? "Choose " + choice + "." : ""), circuit: typeof answerText === "string" && answerText.trim().startsWith("@") ? answerText : "" });
    const retry = (cnlText) => pendingResponse(saved, { status: "needs_input", question: saved.question, cnlText });
    try {
      const projection = regenerate(turns[saved.turn - 1]), activeCatalog = projection?.catalog ?? catalog;
      if (saved.revision !== revision) {
        pending = null;
        return await offer({ ...saved, projection, context: preferenceText(), domain: combinedFacts(saved.domain), result: { status: "needs_input", detail: "Conversation facts or preferences changed.", steps: 0, observations: [], assessments: [] }, stale: true });
      }
      let effective, refinements = saved.refinements ?? [];
      if (saved.question.kind === "observed-choice") {
        const options = saved.clarification.options;
        let requested = choice ?? text;
        if (choice === void 0 && text.startsWith("@")) {
          try {
            requested = literalAnswer(answerText).value;
          } catch (error) {
            return retry(error.message);
          }
        }
        const number = typeof requested === "string" ? /^(?:Choose\s+)?([1-9]\d*)[.]?$/iu.exec(requested) : null;
        const selected = Number.isSafeInteger(requested) ? options[requested - 1] : number ? options[Number(number[1]) - 1] : typeof requested === "string" ? options.find((option) => option.id.toLowerCase() === requested.toLowerCase()) : null;
        if (!selected) return retry("Reply with a listed ID or number, or Cancel before asking a new question.");
        effective = bindObservedChoice(saved.effective, saved.clarification.binding, selected.value);
        refinements = [...refinements, { binding: saved.clarification.binding, selection: selected.id }];
      } else if (saved.question.kind === "choice") {
        if (choice === void 0 && typeof answerText === "string") {
          const match = /^(?:Choose\s+)?([1-9]\d*)[.]?$/iu.exec(text);
          if (match) choice = Number(match[1]);
          else if (saved.candidates.length === 1 && /^(?:yes|confirm)[.!]?$/iu.test(text)) choice = 1;
          else if (text.startsWith("@")) {
            try {
              const value = literalAnswer(answerText).value;
              if (Number.isSafeInteger(value)) choice = value;
            } catch (error) {
              return retry(error.message);
            }
          }
        }
        if (!Number.isSafeInteger(choice) || choice < 1 || choice > saved.candidates.length) return retry(saved.candidates.length === 1 ? "Reply Yes, No, or Choose 1." : "Choose one displayed number, or reply Cancel.");
        effective = saved.candidates[choice - 1].circuit;
      } else {
        let answer;
        try {
          answer = literalAnswer(answerText, { datatype: saved.question.datatype, types: activeCatalog.types });
        } catch (error) {
          return retry(error.message);
        }
        if (answer.label && ![saved.question.role, saved.question.label].some((label) => label?.toLowerCase() === answer.label.toLowerCase())) return retry("This question asks for " + saved.question.label + " (" + saved.question.role + ").");
        if (!matchesDatatype(answer.value, saved.question.datatype, activeCatalog.types)) return retry("The answer must have datatype " + saved.question.datatype + ".");
        try {
          if (saved.question.inputPath !== void 0) effective = applyInputAnswer(saved.effective, saved.question, answer.value, { catalog: activeCatalog, metadata });
          else {
            const wires = parseSop(saved.effective).wires, wire = wires.find((w) => w.id.$ref === saved.question.wire), usedIds = new Set(wires.map((w) => w.id.$ref));
            let prefix = "answer_" + sequence;
            while ([...usedIds].some((id) => id.startsWith(prefix + "_"))) prefix += "_value";
            const writer = createValueWriter(prefix);
            wire[saved.question.role] = writer.lower(saved.question.role, answer.value);
            wires.push(...writer.wires);
            effective = emitSemantic(wires, { sourceText: saved.effective });
          }
        } catch (error) {
          return retry("The answer could not be applied: " + error.message);
        }
      }
      try {
        compileRequest(effective, activeCatalog);
      } catch (error) {
        if (error.status !== "needs_input") return retry("The proposed answer does not form an executable request: " + error.message);
      }
      pending = null;
      return await execute({ ...saved, effective, refinements, attempt: saved.attempt + 1 });
    } finally {
      busy = false;
    }
  }
  async function resume() {
    if (busy) throw Error("Only one dialogue turn may execute at a time");
    if (!suspended) return response({ status: "no_suspended_execution", cnlText: "There is no suspended execution." });
    if (!runOptions.journal) return response({ status: "needs_checkpoint", cnlText: "The suspended execution needs its original journal before it can resume." });
    const saved = suspended;
    busy = true;
    try {
      return await execute({ ...saved, executionId: saved.execution, resuming: true });
    } finally {
      busy = false;
    }
  }
  function exportText() {
    if (busy) throw Error("Export after the turn reaches an observation or question boundary");
    const rows = [{ id: ref7("session"), type: "dialogue.session", format: 1, name: sessionId, revision, sequence, catalog: catalogText, interpretation: interpretationText }, { id: ref7("context"), type: "dialogue.context", facts: memoryText(), preferences: preferenceText() }];
    turns.forEach((turn, index) => {
      const id = "turn_" + (index + 1);
      const { observations, exchanges, ...data } = turn;
      rows.push({ id: ref7(id), type: "dialogue.turn", ...data });
      observations.forEach((o, at) => rows.push({ id: ref7(id + "_observation_" + (at + 1)), type: "dialogue.observation", turn: ref7(id), order: at + 1, operation: o.operation, tool: o.tool, accepted: o.accepted, circuit: o.text }));
      exchanges.forEach((e, at) => rows.push({ id: ref7(id + "_exchange_" + (at + 1)), type: "dialogue.exchange", turn: ref7(id), order: at + 1, ...e }));
    });
    remembers.forEach((r, index) => rows.push({ id: ref7("remember_" + (index + 1)), type: "dialogue.remember", order: index + 1, ...r }));
    for (const [execution, item] of usage) rows.push({ id: ref7("usage_" + (rows.length + 1)), type: "dialogue.execution", turn: ref7("turn_" + item.turn), execution, steps: item.steps, spentCost: item.spentCost });
    if (pending) {
      const p = pending;
      rows.push({ id: ref7("pending"), type: "dialogue.pending", ...constraintSnapshot(p.executionConstraints), question: p.question.id, revision: p.revision, turn: p.turn, attempt: p.attempt, original: p.original, effective: p.effective, context: p.context, domain: p.domain, kind: p.question.kind, cnl: p.question.cnl, circuit: p.question.circuit, ...p.question.kind === "value" ? { wire: p.question.wire, role: p.question.role, datatype: p.question.datatype, ...p.question.inputPath !== void 0 ? { inputPath: p.question.inputPath } : {} } : {} });
      p.candidates.forEach((c, index) => rows.push({ id: ref7("choice_" + (index + 1)), type: "dialogue.choice", order: index + 1, circuit: c.circuit, cnl: c.cnl, equivalent: c.equivalent, probe: c.probe }));
    }
    (pending?.refinements ?? suspended?.refinements ?? []).forEach((value, index) => rows.push({ id: ref7("refinement_" + index), type: "dialogue.refinement", order: index + 1, ...value }));
    if (suspended) {
      const { refinements, executionConstraints, ...saved } = suspended;
      rows.push({ id: ref7("suspended"), type: "dialogue.suspended", ...saved, ...constraintSnapshot(executionConstraints) });
    }
    const text = serializeCircuit(rows);
    if (textBytes(text) > bounds.maxSnapshotBytes) throw Error("Session snapshot byte budget exhausted");
    return text;
  }
  function restoreText(text) {
    if (busy || turns.length || remembers.length || state.activeCount() || preferences.size) throw Error("Restore into a new, empty dialogue");
    if (textBytes(text) > bounds.maxSnapshotBytes) throw Error("Session snapshot byte budget exhausted");
    const wires = parseSop(text).wires, errors = validateWires(wires, dialogueSchemas), root = wires[0], contexts = wires.filter((w) => w.type === "dialogue.context");
    if (errors.length) throw Error(errors.join("; "));
    if (root?.type !== "dialogue.session" || root.format !== 1 || root.name !== sessionId || root.catalog !== catalogText || root.interpretation !== interpretationText || contexts.length !== 1 || wires.filter((w) => w.type === "dialogue.session").length !== 1) throw Error("Session identity, schema or catalog mismatch");
    for (const value of [root.revision, root.sequence]) if (!Number.isSafeInteger(value) || value < 0) throw Error("Invalid session counter");
    const rows = wires.filter((w) => w.type === "dialogue.turn").sort((a, b) => a.order - b.order);
    if (rows.length > bounds.maxTurns || rows.some((row, index) => row.order !== index + 1)) throw Error("Invalid turn history");
    const memory = parseNativeFacts(contexts[0].facts, { catalog });
    if (memory.entries.length > bounds.maxMemoryFacts || memory.entries.some((e) => catalog.facts.get(e.fact.concept).mode !== "state")) throw Error("Invalid session memory");
    const fresh = createBeliefState(catalog, [], { clock });
    fresh.integrate(memory.facts, { metadataByFact: new Map(memory.entries.map((e) => [stableKey(e.fact), { source: e.source, observedAt: e.observedAt }])) });
    const prefs = parseRemember(contexts[0].preferences, catalog, fresh);
    compileControls('@check semantic-goal.task concept="check" agent=assistant\n', contexts[0].preferences);
    const nextTurns = rows.map((w) => {
      const { id, type, ...row } = w;
      return { ...row, observations: wires.filter((o) => o.type === "dialogue.observation" && o.turn.$ref === id.$ref).sort((a, b) => a.order - b.order).map((o) => ({ operation: o.operation, tool: o.tool, accepted: o.accepted, text: o.circuit })), exchanges: wires.filter((o) => o.type === "dialogue.exchange" && o.turn.$ref === id.$ref).sort((a, b) => a.order - b.order).map(({ kind, question, revision: revision2, text: text2, circuit }) => ({ kind, question, revision: revision2, text: text2, circuit })) };
    });
    const pendings = wires.filter((w) => w.type === "dialogue.pending"), suspensions = wires.filter((w) => w.type === "dialogue.suspended");
    if (pendings.length > 1 || suspensions.length > 1 || pendings.length && suspensions.length) throw Error("Invalid pending session state");
    const refinements = wires.filter((w) => w.type === "dialogue.refinement").sort((a, b) => a.order - b.order).map(({ binding, selection, order }, index) => {
      if (order !== index + 1) throw Error("Invalid input refinement order");
      return { binding, selection };
    });
    if (refinements.length > bounds.maxCandidates || refinements.length && pendings[0]?.kind !== "observed-choice" && !suspensions.length)
      throw Error("Unexpected input refinements");
    function validateRefinements(saved, observations, projection) {
      let current = projection?.effective ?? saved.original;
      const activeCatalog = projection?.catalog ?? catalog;
      for (const { binding, selection } of refinements) {
        const offered = observedClarification(current, observations, activeCatalog, bounds.maxCandidates);
        const selected = offered?.binding === binding && offered.options.find((option) => option.id === selection);
        if (!selected) throw Error("Unverified input refinement in restored dialogue");
        current = bindObservedChoice(current, binding, selected.value);
      }
      if (current !== saved.effective) throw Error("Restored input refinements changed the request");
    }
    const projectedTurns = nextTurns.map((turn) => {
      const active = [...pendings, ...suspensions].find((saved) => saved.turn === turn.order);
      const projected = regenerate(turn, active && { context: active.context, executionConstraints: restoreConstraints(active) });
      if (projected && !active && turn.effective !== projected.effective)
        throw Error("Recorded projected request changed the generated task");
      return projected;
    });
    function validateRestoredRelation(saved, projection) {
      if (projection) {
        if (saved.effective !== projection.effective) throw Error("Restored projected request changed the generated task");
      } else validateInterpretationRelation(saved.original, saved.effective, { catalog, metadata });
    }
    let nextPending = null, nextSuspended = null;
    if (pendings.length) {
      const p = pendings[0];
      if (!["choice", "value", "observed-choice"].includes(p.kind) || !Number.isSafeInteger(p.turn) || p.turn < 1 || p.turn > rows.length || !Number.isSafeInteger(p.revision) || p.revision < 0 || p.revision > root.revision || !Number.isSafeInteger(p.attempt) || p.attempt < 1 || !/^[A-Za-z_][A-Za-z0-9_.-]*$/u.test(p.question)) throw Error("Invalid pending question");
      if (p.original !== rows[p.turn - 1].original || p.effective !== rows[p.turn - 1].effective) throw Error("Pending question differs from its recorded request");
      const observations = nextTurns[p.turn - 1].observations, projection = projectedTurns[p.turn - 1], activeCatalog = projection?.catalog ?? catalog;
      if (p.kind === "observed-choice") validateRefinements(p, observations, projection);
      else validateRestoredRelation(p, projection);
      const controlsFor = (text2) => [...compileControls('@check semantic-goal.task concept="check" agent=assistant\n', text2).values].sort(([a], [b]) => a.localeCompare(b));
      if (p.revision === root.revision && stableKey(controlsFor(p.context)) !== stableKey(controlsFor(contexts[0].preferences))) throw Error("Pending context changed persistent operational preferences");
      const pendingFacts = parseNativeFacts(p.domain, { catalog });
      if (pendingFacts.entries.length > bounds.maxMemoryFacts) throw Error("Pending evidence exceeds the memory budget");
      const choices = wires.filter((w) => w.type === "dialogue.choice").sort((a, b) => a.order - b.order);
      if (choices.length > bounds.maxCandidates || choices.some((c, index) => c.order !== index + 1) || p.kind === "choice" && !choices.length || p.kind !== "choice" && choices.length) throw Error("Invalid pending choices");
      const candidates = choices.map((c) => {
        try {
          compileRequest(c.circuit, catalog);
        } catch (error) {
          if (error.status !== "needs_input" || error.goalIssue?.kind !== "missing_role") throw error;
        }
        const relation = validateInterpretationRelation(p.effective, c.circuit, { catalog, metadata });
        const probe = probeInterpretation({ catalogText, preparedCatalog, requestText: c.circuit, contextText: p.context, domainContextText: p.domain, clock, availability: invoke.availability });
        return { circuit: c.circuit, cnl: renderGoalCnl(c.circuit, { catalog, metadata }), equivalent: relation.equivalent, probe: probe.status };
      });
      let question, clarification;
      if (p.kind === "observed-choice") {
        clarification = observedClarification(p.effective, observations, activeCatalog, bounds.maxCandidates);
        if (!clarification) throw Error("Cannot reconstruct observed source choices");
        question = { ...observedChoiceQuestion(clarification), choices: clarification.options.map(({ id, label }, index) => ({ id, label, number: index + 1 })) };
      } else if (p.kind === "value" && p.inputPath !== void 0) {
        question = findInputClarification(p.effective, { catalog: activeCatalog, metadata });
        if (!question || question.wire !== p.wire || question.role !== p.role || question.datatype !== p.datatype || question.inputPath !== p.inputPath) throw Error("Invalid structured input question");
      } else if (p.kind === "value") {
        const source = parseSop(p.effective).wires.find((w) => w.id.$ref === p.wire), slot = metadata.slots.find((s) => s.concept === source?.concept && s.role === p.role);
        if (source?.type !== "semantic-goal.task" || Object.hasOwn(source, p.role) && unresolvedTaskArgument(p.effective)?.role !== p.role || !slot || p.datatype !== slot.datatype) throw Error("Invalid typed value question");
        question = missingQuestion(p.effective, { failure: { wire: p.wire, role: p.role } }, activeCatalog);
        if (!question) throw Error("Cannot reconstruct typed question");
      } else question = { kind: "choice", cnl: questionCnl(candidates), circuit: choiceCircuit(candidates) };
      nextPending = { executionConstraints: restoreConstraints(p), original: p.original, effective: p.effective, turn: p.turn, attempt: p.attempt, context: p.context, domain: p.domain, revision: p.revision, candidates, clarification, refinements, question: { ...question, id: p.question, revision: p.revision, choices: question.choices ?? candidates.map((c, i) => ({ number: i + 1, ...c })) } };
    }
    if (suspensions.length) {
      const { id, type, ...saved } = suspensions[0];
      const turn = nextTurns[saved.turn - 1];
      if (!Number.isSafeInteger(saved.turn) || !turn || saved.original !== turn.original || saved.effective !== turn.effective)
        throw Error("Invalid suspended turn");
      const projection = projectedTurns[saved.turn - 1];
      if (refinements.length) validateRefinements(saved, turn.observations, projection);
      else validateRestoredRelation(saved, projection);
      nextSuspended = { ...saved, refinements, executionConstraints: restoreConstraints(saved) };
      for (const key of Object.keys(constraintKeys)) delete nextSuspended[key];
    }
    const nextUsage = /* @__PURE__ */ new Map();
    for (const u of wires.filter((w) => w.type === "dialogue.execution")) {
      const target = rows.find((w) => w.id.$ref === u.turn.$ref);
      if (!target || nextUsage.has(u.execution) || !Number.isSafeInteger(u.steps) || u.steps < 0 || !Number.isFinite(u.spentCost) || u.spentCost < 0) throw Error("Invalid execution accounting");
      nextUsage.set(u.execution, { turn: target.order, steps: u.steps, spentCost: u.spentCost });
    }
    for (const t of nextTurns) {
      const values = [...nextUsage.values()].filter((v) => v.turn === t.order);
      if (t.steps !== values.reduce((sum, v) => sum + v.steps, 0) || t.spentCost !== values.reduce((sum, v) => sum + v.spentCost, 0)) throw Error("Inconsistent turn accounting");
    }
    state = fresh;
    preferences = new Map(prefs.prefs.map((p) => [p.key, p.text]));
    revision = root.revision;
    sequence = root.sequence;
    turns.push(...nextTurns);
    for (const [key, value] of nextUsage) usage.set(key, value);
    remembers.push(...wires.filter((w) => w.type === "dialogue.remember").sort((a, b) => a.order - b.order).map(({ revision: revision2, semantic, domain }) => ({ revision: revision2, semantic, domain })));
    pending = nextPending;
    suspended = nextSuspended;
    return { revision, turns: turns.length, pendingQuestion: pending?.question.id ?? null };
  }
  if (contextText || domainContextText) remember({ contextText, domainContextText });
  return { submit, reply, cancel, remember, resume, exportText, restoreText, get revision() {
    return revision;
  }, get history() {
    return clone(turns);
  }, get context() {
    return { contextText: preferenceText(), domainContextText: memoryText() };
  }, get pendingQuestion() {
    return pending ? clone(pending.question) : null;
  }, get suspendedExecution() {
    return suspended ? clone(suspended) : null;
  } };
}

// lib/intent-provider.mjs
function providesIntent(catalog, tool, intent) {
  return Boolean(catalog.tools.find((candidate) => candidate.name === tool)?.provides.some((pattern) => pattern.concept === "intent-result" && pattern.intent === intent) || catalog.rules.some((rule) => rule.head.concept === "intent-result" && rule.head.intent === intent && rule.head.tool === tool && rule.needs.some((need) => need.concept === "cognition-result" && need.tool === tool && need.status === "ok" && need.complete === true && need.usable === true)));
}

// lib/intuition-feedback.mjs
var feedbackSchemas = { "intuition.feedback-journal": { open: false, fields: { format: { type: "number", required: true }, session: { type: "string", required: true }, commands: { type: "ref", required: true } } } };
var clone2 = (x) => structuredClone(x);
var bytes = (x) => new TextEncoder().encode(x).length;
function createVerifiedFeedbackRecorder({ sessionId = "feedback", maxOperations = 1e4, maxBytes = 16 * 1024 * 1024, ...collectorOptions } = {}) {
  if (!Number.isSafeInteger(maxOperations) || maxOperations < 1 || !Number.isSafeInteger(maxBytes) || maxBytes < 1) throw TypeError("Invalid feedback journal limits");
  let collector = createEpisodeCollector({ sessionId, ...collectorOptions });
  const commands = [], receipts = /* @__PURE__ */ new Map();
  function encode(rows) {
    const writer = createValueWriter("feedback_value", { maxNodes: 1e6 });
    return serializeCircuit([{ id: { $ref: "feedback" }, type: "intuition.feedback-journal", format: 1, session: sessionId, commands: writer.write(rows) }]) + emitSemantic(writer.wires);
  }
  function perform(target, event) {
    if (!event || typeof event !== "object" || Array.isArray(event)) throw TypeError("A feedback event record is required");
    if (event.kind === "begin") {
      if (!event.episode) throw TypeError("A begin event needs an episode");
      return { recorded: true, episodeId: target.begin(event.episode), labelsAdded: 0 };
    }
    if (event.kind === "select") return target.select(event.episodeId, { candidateIds: event.candidateIds, modelId: event.modelId, policy: event.policy });
    if (event.kind === "resolve") return target.resolve(event.episodeId, { supportIds: event.supportIds, negativeIds: event.negativeIds, verifier: event.verifier });
    throw TypeError("Feedback kind must be begin, select or resolve");
  }
  const record3 = (input, { operationId } = {}) => {
    if (typeof operationId !== "string" || !operationId.length || operationId.length > 256) throw TypeError("A bounded operation identity is required");
    const fingerprint = stableKey(input), prior = receipts.get(operationId);
    if (prior) {
      if (prior.fingerprint !== fingerprint) throw TypeError("An operation identity cannot be reused with other feedback");
      return clone2(prior.result);
    }
    if (commands.length >= maxOperations) throw Error("Feedback operation budget exhausted; archive this batch");
    const command = { operationId, input: clone2(input) };
    if (bytes(encode([...commands, command])) > maxBytes) throw Error("Feedback journal byte budget exhausted");
    const result = perform(collector, command.input.event);
    commands.push(command);
    receipts.set(operationId, { fingerprint, result: clone2(result) });
    return clone2(result);
  };
  record3.exportText = () => encode(commands);
  record3.collectionText = () => collector.exportText();
  record3.episodes = () => collector.episodes;
  record3.restoreText = (text) => {
    if (commands.length) throw Error("Restore feedback into an empty recorder");
    if (typeof text !== "string" || bytes(text) > maxBytes) throw Error("Feedback journal byte budget exhausted");
    const wires = parseSop(text).wires, headers = wires.filter((w) => w.type === "intuition.feedback-journal");
    if (headers.length !== 1 || validateWires(headers, feedbackSchemas).length || headers[0].format !== 1 || headers[0].session !== sessionId) throw Error("Invalid feedback journal identity");
    const rows = unboxData(decodeValueReference(headers[0].commands, wires, { maxNodes: 1e6, maxValueCells: 1e6 }).value);
    if (!Array.isArray(rows) || rows.length > maxOperations) throw Error("Invalid feedback command list");
    const fresh = createEpisodeCollector({ sessionId, ...collectorOptions }), next = /* @__PURE__ */ new Map();
    for (const row of rows) {
      if (!row || typeof row.operationId !== "string" || !row.operationId.length || next.has(row.operationId)) throw Error("Invalid stored feedback operation");
      const fingerprint = stableKey(row.input), result = perform(fresh, row.input.event);
      next.set(row.operationId, { fingerprint, result: clone2(result) });
    }
    collector = fresh;
    commands.push(...clone2(rows));
    for (const [key, value] of next) receipts.set(key, value);
    return { operations: commands.length, episodes: collector.episodes.length };
  };
  return record3;
}

// lib/visible-history.mjs
var maxTurns = 1e3;
var maxCharacters = 4 * 1024 * 1024;
var maxField = 1024 * 1024;
function visibleHistory(source, engineTurns) {
  const rows = source();
  if (!Array.isArray(rows) || rows.length > maxTurns)
    throw new TypeError("Host history must return at most " + maxTurns + " turn records");
  const actualTurns = new Map(engineTurns.filter((turn) => turn.status !== "running").map((turn) => [turn.order, turn]));
  const linked = /* @__PURE__ */ new Set();
  let previous = 0;
  let characters = 0;
  function boundedText2(value, label) {
    if (value === void 0) return "";
    if (typeof value !== "string" || value.length > maxField || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(value))
      throw new TypeError("Invalid host history " + label);
    characters += value.length;
    if (characters > maxCharacters) throw new TypeError("Host history exceeds its text budget");
    return value;
  }
  function circuit(value, label) {
    const text = boundedText2(value, label);
    if (text && !checkSemanticGoal(text).ok) throw new TypeError("Invalid semantic-goal circuit in host history " + label);
    return text;
  }
  return rows.flatMap((row) => {
    if (!row || !Number.isSafeInteger(row.order) || row.order <= previous || typeof row.status !== "string" || !/^[a-z][a-z0-9_-]{0,63}$/u.test(row.status))
      throw new TypeError("Host history order must increase and every turn needs a status");
    previous = row.order;
    if (row.status === "running") return [];
    if (row.engineTurn !== void 0 && row.engineTurns !== void 0)
      throw new TypeError("Use engineTurn or engineTurns for a host history row");
    const linkedTurns = row.engineTurns ?? (row.engineTurn === void 0 ? [] : [row.engineTurn]);
    if (!Array.isArray(linkedTurns) || linkedTurns.length > maxTurns)
      throw new TypeError("Invalid host history engineTurns");
    const records = linkedTurns.map((order, index) => {
      const turn = actualTurns.get(order);
      if (!turn || linked.has(order) || index && order <= linkedTurns[index - 1])
        throw new TypeError("Host history engineTurns must identify distinct completed engine turns in order");
      linked.add(order);
      return turn;
    });
    const engine = records.length === 1 ? records[0] : void 0;
    const text = boundedText2(row.text, "text");
    const original = circuit(row.original, "original") || engine?.original || "";
    const effective = engine?.effective || circuit(row.effective, "effective");
    return [{
      order: row.order,
      status: row.status,
      text,
      original,
      effective,
      observations: structuredClone(records.flatMap((turn) => turn.observations ?? [])),
      exchanges: structuredClone(records.flatMap((turn) => turn.exchanges ?? []))
    }];
  });
}

// lib/thinking-session.mjs
var clone3 = (x) => structuredClone(x);
var ref8 = (id) => ({ $ref: id });
var now = () => globalThis.performance?.now() ?? Date.now();
var bytes2 = (x) => new TextEncoder().encode(x).length;
var safe = (x) => typeof x === "string" && /^[A-Za-z_][A-Za-z0-9_.-]*$/.test(x);
var unresolved = /* @__PURE__ */ new Set(["needs_observation", "paused", "persistence_error", "persistence_conflict", "state_export_error", "needs_checkpoint", "needs_reconciliation"]);
var thinkingSessionSchemas = {
  ...defaultToolSchemas,
  "thinking.feedback": { open: false, fields: { text: { type: "string", required: true } } },
  "thinking.response": { open: false, fields: Object.fromEntries(Object.entries({ status: "string", task: "string", goalEstablished: "boolean", continuationAvailable: "boolean", cnl: "string", original: "string", effective: "string", elapsedMs: "number", innerStatus: "string" }).map(([name, type]) => [name, { type, required: true }])) }
};
function decodeTask(text) {
  let wires;
  try {
    wires = parseSop(text).wires;
  } catch {
    return null;
  }
  const root = wires[0];
  if (root?.type !== "semantic-goal.task") return null;
  if (!root.theme?.$ref) return { tool: root.concept, input: root.theme };
  try {
    const decoded = decodeValueReference(root.theme, wires);
    return { tool: root.concept, input: decoded.handled ? unboxData(decoded.value) : null };
  } catch {
    return null;
  }
}
function replaceInput(text, input) {
  const wires = parseSop(text).wires, root = wires[0], used = /* @__PURE__ */ new Set();
  decodeValueReference(root.theme, wires, { used });
  const ids = new Set(wires.map((w) => w.id.$ref));
  let prefix = "slice_input";
  while ([...ids].some((id) => id.startsWith(prefix + "_"))) prefix += "x";
  const writer = createValueWriter(prefix);
  root.theme = writer.lower("theme", input);
  const all = [...wires, ...writer.wires], byId = new Map(all.map((w) => [w.id.$ref, w])), reachable = /* @__PURE__ */ new Set(), agenda = [root.id.$ref];
  while (agenda.length) {
    const id = agenda.pop();
    if (reachable.has(id)) continue;
    reachable.add(id);
    const wire = byId.get(id);
    if (!wire) continue;
    for (const [key, value] of Object.entries(wire)) if (key !== "id") {
      for (const item of Array.isArray(value) ? value : [value]) if (isRef(item)) agenda.push(item.$ref);
    }
  }
  return emitSemantic(all.filter((w) => !used.has(w.id.$ref) || reachable.has(w.id.$ref)), { sourceText: text });
}
function createThinkingSession({ sessionId = "thinking", intuitionModel, intuitionRanker, definitions = defaultTools, compiled = buildToolCatalog(definitions), facts = [], tasks = [], questions = [], maxJobs = 100, maxSnapshotBytes = 32 * 1024 * 1024, runOptions = {}, historySource, clock = () => Date.now(), monotonicClock = now, context = {}, snapshotText, presentEvidence = false, failurePresentationText = "", requestProjection } = {}) {
  if (!safe(sessionId) || !Number.isSafeInteger(maxJobs) || maxJobs < 1 || !Number.isSafeInteger(maxSnapshotBytes) || maxSnapshotBytes < 1) throw Error("Invalid thinking session configuration");
  if (intuitionRanker !== void 0 && typeof intuitionRanker !== "function") throw new TypeError("intuitionRanker must be callable");
  if (historySource !== void 0 && typeof historySource !== "function") throw new TypeError("historySource must be a read-only callback");
  const failures = presentEvidence ? definitions.flatMap((tool) => (tool.failurePresentation ?? []).map((notice) => ({ ...notice, tool: tool.name }))) : [];
  const presenters = presentEvidence ? new Map(definitions.filter((tool) => tool.presentation).map((tool) => [tool.name, tool])) : null;
  let hostHistory;
  let dialogue, sequence = 0, busy = false, lastJob = null, contextSeeded = false, workspaceContextRevision = null, confirmedSnapshot = null;
  const history = () => historySource ? hostHistory ?? visibleHistory(historySource, dialogue?.history ?? []) : (dialogue?.history ?? []).filter((turn) => turn.status !== "running"), workspace = createConversationWorkspace({ history, facts, tasks, questions });
  const feedbackRecorder = createVerifiedFeedbackRecorder({ sessionId: sessionId + "_feedback" });
  const registered = registerToolDefinitions(definitions, { compiled, context: { ...context, workspace, history, intuitionModel, intuitionRanker, feedbackRecorder, monotonicClock, knowledgeStore: runOptions.knowledgeStore ?? context.knowledgeStore } });
  const jobs = /* @__PURE__ */ new Map();
  dialogue = createDialogue({ catalogText: compiled.catalogText, interpretationText: compiled.interpretationText, invoke: registered.invoke, sessionId, clock, requestProjection, presentEvidence, failurePresentationText, failurePresentation: failures, runOptions: { ...runOptions, monotonicClock, onState: async (snapshot, metadata) => {
    confirmedSnapshot = metadata.initialized ? clone3(snapshot) : null;
    if (runOptions.onState) await runOptions.onState(snapshot, metadata);
  } }, domainContextText: "" });
  async function exclusive(fn) {
    if (busy) throw Error("Only one thinking turn may run at a time");
    busy = true;
    try {
      if (historySource) hostHistory = visibleHistory(historySource, dialogue.history);
      return await fn();
    } finally {
      hostHistory = void 0;
      busy = false;
    }
  }
  function responseEnvelope(fields2) {
    const row = { id: ref8("thinking_response"), type: "thinking.response", status: fields2.status, task: fields2.taskId ?? "", goalEstablished: fields2.goalEstablished === true, continuationAvailable: fields2.continuationAvailable === true, cnl: fields2.cnlText ?? "", original: fields2.originalRequestText ?? "", effective: fields2.effectiveRequestText ?? "", elapsedMs: fields2.elapsedMs ?? 0, innerStatus: fields2.innerStatus ?? fields2.status };
    return { ...fields2, responseText: serializeCircuit([row]) };
  }
  function receiptFor(result, tool) {
    return cognitiveResult(result ?? {}, tool) ?? cognitiveResult({ facts: confirmedSnapshot?.records?.filter((record3) => record3.active).map((record3) => record3.fact) ?? [] }, tool);
  }
  function intentReceipt(response, task) {
    if (!task?.input || !registered.catalog.intents.has(task.tool)) return null;
    const run = response.result, input = stableKey(task.input), solved = response.status === "solved";
    const claimed = solved && run?.facts?.findLast((fact) => fact.concept === "intent-result" && fact.intent === task.tool && stableKey(unboxData(fact.input)) === input);
    const call = solved ? run?.calls?.findLast((row) => row.tool === claimed?.tool && stableKey(row.args?.input) === input) : response.status === "tool_stopped" ? run?.calls?.at(-1) : null;
    if (!call || stableKey(call.args?.input) !== input || !run.observations?.some((row) => row.tool === call.tool && row.operation === call.operation)) return null;
    if (!providesIntent(registered.catalog, call.tool, task.tool)) return null;
    const receipt = cognitiveResult(run, call.tool);
    if (!receipt || stableKey(receipt.input) !== input) return null;
    return solved ? receipt.status === "ok" && receipt.complete && receipt.usable && stableKey(receipt.value) === stableKey(unboxData(claimed.value)) ? receipt : null : receipt.status !== "ok" ? receipt : null;
  }
  function syncKnownWorkspaceRevision() {
    const row = parseSop(dialogue.context.domainContextText).wires.find((w) => w.type === "kb.fact" && w.concept === "conversation-revision" && w.scope === "main");
    workspaceContextRevision = row?.revision ?? null;
  }
  function present2(response, started) {
    const task = decodeTask(response.effectiveRequestText ?? ""), receipt = task ? receiptFor(response.result, task.tool) ?? intentReceipt(response, task) : null;
    const observation = receipt && task.input !== null && stableKey(receipt.input) === stableKey(task.input) ? receipt : null;
    const { presentedEvidence: nativeEvidence, ...fields2 } = response;
    let cnlText = response.cnlText ?? "", presentedEvidence = nativeEvidence === true;
    if (!response.question && observation) {
      if (response.status === "solved") {
        const rendered = presenters && presentReceiptRows(observation, presenters.get(observation.tool));
        cnlText = rendered || observation.summary;
        presentedEvidence = Boolean(rendered);
      } else if (!response.presentedFailure && !unresolved.has(response.status)) cnlText = observation.summary + " " + cnlText;
    }
    const elapsedMs = Math.max(0, monotonicClock() - started);
    let responseText = response.responseText;
    if (responseText && cnlText !== response.cnlText) {
      const wires = parseSop(responseText).wires;
      const root = wires.find((w) => w.type === "dialogue.response");
      if (root) {
        root.cnl = cnlText;
        responseText = serializeCircuit(wires);
      }
    }
    return { ...fields2, responseText, observation, cnlText, elapsedMs, ...presentedEvidence ? { presentedEvidence: true } : {} };
  }
  async function executeRequest(requestText, options = {}) {
    const started = monotonicClock();
    confirmedSnapshot = null;
    if (!contextSeeded) {
      dialogue.remember({ domainContextText: registered.domainContextText });
      contextSeeded = true;
      workspaceContextRevision = workspace.revision;
    }
    const revisionText = workspaceContextRevision === workspace.revision ? "" : workspaceRevisionText(workspace);
    const response = await dialogue.submit({ ...options, requestText, domainContextText: revisionText + (options.domainContextText ?? "") });
    if (revisionText || workspaceContextRevision !== workspace.revision) syncKnownWorkspaceRevision();
    return present2(response, started);
  }
  function problemError(input) {
    const checked = frontierStep({ ...clone3(input), timeMs: 0 });
    return checked.status === "invalid" ? checked.summary : null;
  }
  function validateProblem(input) {
    const error = problemError(input);
    if (error) throw Error(error);
  }
  function pendingResponse() {
    const question = dialogue.pendingQuestion;
    return responseEnvelope({ status: "needs_input", question, goalEstablished: false, continuationAvailable: false, cnlText: "Please answer the pending question before continuing retained work. " + question.cnl });
  }
  function searchedValue(response, input) {
    const rendered = response.observation?.tool === "answer.progress-cnl" ? response.observation.value : null;
    const receipt = receiptFor(response.result, "guidance.frontier-step");
    const searched = rendered?.work ?? (receipt && stableKey(receipt.input) === stableKey(input) ? receipt.value : null);
    return { rendered, searched };
  }
  function recordSlice(job, response, input, requestText) {
    const { rendered, searched } = searchedValue(response, input);
    job.slices++;
    job.input = { ...clone3(input) };
    delete job.input.frontier;
    if (searched) {
      job.frontier = clone3(searched.frontier);
      job.totalExpanded = searched.totalExpanded;
      job.status = searched.solved ? "solved" : searched.canContinue ? "progress" : "exhausted";
      job.lastAnswer = rendered?.text ?? (searched.solved ? "A checked path reaches " + input.goal + "." : "The goal is not established. Retained " + searched.frontier.open.length + " frontier states. Reply: Continue.");
      if (searched.solved) {
        job.path = clone3(searched.path);
        job.cost = searched.cost;
      }
    } else job.lastAnswer = response.cnlText;
    if (unresolved.has(response.status) && response.result?.executionId) job.pendingExecution = response.result.executionId;
    else delete job.pendingExecution;
    const stopped = Boolean(response.question) || unresolved.has(response.status), goalEstablished = job.status === "solved" && !stopped;
    if (stopped) job.lastAnswer = response.cnlText;
    const status = stopped ? response.status : searched ? goalEstablished ? "solved" : job.status === "exhausted" ? "blocked" : "progress" : response.status;
    const continuationAvailable = job.status === "progress" && !response.question && !unresolved.has(response.status) && ["progress", "budget"].includes(status);
    job.continuationAvailable = continuationAvailable;
    const execution = response.result?.executionId, priorSteps = execution ? job.executionUsage?.[execution] ?? 0 : 0, newCalls = Math.max(0, (response.result?.steps ?? 0) - priorSteps);
    if (execution) {
      job.executionUsage ??= {};
      job.executionUsage[execution] = response.result.steps ?? 0;
    }
    const slice = { id: ref8("slice"), type: "thinking.slice", task: job.id, order: job.slices, status, goalEstablished, elapsedMs: response.elapsedMs ?? 0, calls: newCalls, detail: job.lastAnswer };
    job.sliceReports.push(slice);
    lastJob = job.id;
    return responseEnvelope({ ...response, status, taskId: job.id, goalEstablished, originalRequestText: job.originalRequestText ?? job.requestText, effectiveRequestText: requestText, cnlText: job.lastAnswer, continuationAvailable, innerStatus: response.status, newCalls: response.result?.calls?.slice(priorSteps) ?? [], dialogueResponseText: response.responseText, sliceText: serializeCircuit([slice]), work: searched ? clone3(searched) : null });
  }
  function adoptProgress(response) {
    const task = decodeTask(response.effectiveRequestText ?? "");
    if (task?.tool !== "answer.progress-cnl" || !checkSemanticGoal(response.effectiveRequestText).ok || problemError(task.input) || response.question || unresolved.has(response.status)) return response;
    const { searched } = searchedValue(response, task.input);
    if (!searched && response.status !== "budget") return response;
    if (jobs.size >= maxJobs || !Number.isSafeInteger(sequence + 1)) return responseEnvelope({ ...response, status: "budget", goalEstablished: false, continuationAvailable: false, innerStatus: response.status, cnlText: "The retained-task budget is full. Archive completed work before starting another retained search." });
    const id = "work_" + ++sequence, job = { id, originalRequestText: response.originalRequestText, requestText: response.effectiveRequestText, input: clone3(task.input), frontier: null, status: "progress", slices: 0, totalExpanded: 0, lastAnswer: "", path: [], cost: null, sliceReports: [], revisions: [] };
    jobs.set(id, job);
    return recordSlice(job, response, task.input, response.effectiveRequestText);
  }
  async function runSlice(job, updates = {}) {
    if (dialogue.pendingQuestion) return pendingResponse();
    if (dialogue.suspendedExecution) {
      const saved = dialogue.suspendedExecution;
      return responseEnvelope({ status: "needs_reconciliation", goalEstablished: false, continuationAvailable: false, originalRequestText: saved.original, effectiveRequestText: saved.effective, cnlText: "An earlier operation has an uncertain or suspended outcome. Reply: Resume. before continuing retained work." });
    }
    if (job.status === "solved") {
      lastJob = job.id;
      return responseEnvelope({ status: "solved", taskId: job.id, goalEstablished: true, continuationAvailable: false, originalRequestText: job.originalRequestText ?? job.requestText, effectiveRequestText: job.requestText, cnlText: job.lastAnswer, calls: 0 });
    }
    if (job.status === "exhausted") {
      lastJob = job.id;
      return responseEnvelope({ status: "blocked", taskId: job.id, goalEstablished: false, continuationAvailable: false, originalRequestText: job.originalRequestText ?? job.requestText, effectiveRequestText: job.requestText, cnlText: "The retained frontier is exhausted. Revise the problem explicitly.", calls: 0 });
    }
    const allowed = /* @__PURE__ */ new Set(["expansions", "timeMs", "maxFrontier", "heuristic", "weight"]);
    if (Object.keys(updates).some((k) => !allowed.has(k))) throw Error("A continuation changes only slice budgets or declared heuristic estimates");
    const input = { ...clone3(job.input), ...clone3(updates), ...job.frontier ? { frontier: clone3(job.frontier) } : {} };
    validateProblem(input);
    const requestText = replaceInput(job.requestText, input), response = await executeRequest(requestText);
    return recordSlice(job, response, input, requestText);
  }
  async function submit({ requestText, ...options } = {}) {
    let root;
    try {
      root = parseSop(requestText).wires[0];
    } catch {
    }
    if (root?.type === "semantic-goal.answer") return reply(requestText, options);
    return exclusive(async () => {
      const task = decodeTask(requestText);
      if (task?.tool === "answer.progress-cnl") {
        if (task.input?.frontier !== void 0) return responseEnvelope({ status: "needs_input", originalRequestText: requestText, effectiveRequestText: requestText, cnlText: "Start with a fresh problem. Restore a saved session to resume its frontier.", goalEstablished: false });
        if (jobs.size >= maxJobs) return responseEnvelope({ status: "budget", originalRequestText: requestText, effectiveRequestText: requestText, cnlText: "The retained-task budget is full. Archive completed work before starting another retained search.", goalEstablished: false });
      }
      return adoptProgress(await executeRequest(requestText, options));
    });
  }
  async function continueSearch({ taskId = lastJob, ...updates } = {}) {
    return exclusive(async () => {
      const job = jobs.get(taskId);
      if (!job) throw Error("Unknown retained task");
      return runSlice(job, updates);
    });
  }
  async function reviseSearch({ taskId = lastJob, input, reason } = {}) {
    return exclusive(async () => {
      if (dialogue.pendingQuestion) return pendingResponse();
      if (dialogue.suspendedExecution) {
        const saved = dialogue.suspendedExecution;
        return responseEnvelope({ status: "needs_reconciliation", goalEstablished: false, continuationAvailable: false, originalRequestText: saved.original, effectiveRequestText: saved.effective, cnlText: "Resume the suspended operation before revising retained work. Reply: Resume." });
      }
      const job = jobs.get(taskId);
      if (!job || typeof reason !== "string" || !reason.trim()) throw Error("A known task and an explicit revision reason are required");
      if (input?.frontier !== void 0) throw Error("A revised problem starts a new frontier");
      validateProblem(input);
      job.revisions.push({ requestText: job.requestText, originalRequestText: job.originalRequestText ?? job.requestText, input: clone3(job.input), frontier: clone3(job.frontier), status: job.status, reason, slices: job.slices });
      job.requestText = replaceInput(job.requestText, input);
      job.originalRequestText = job.requestText;
      job.input = clone3(input);
      job.frontier = null;
      job.status = "progress";
      job.path = [];
      job.cost = null;
      job.totalExpanded = 0;
      return runSlice(job);
    });
  }
  async function reply(answerText, options = {}) {
    return exclusive(async () => {
      const question = dialogue.pendingQuestion;
      if (!question) return responseEnvelope({ status: "needs_input", goalEstablished: false, cnlText: "There is no pending question. Submit a new semantic-goal task, or continue retained work." });
      const started = monotonicClock();
      confirmedSnapshot = null;
      const revisionText = workspaceContextRevision === workspace.revision ? "" : workspaceRevisionText(workspace);
      if (revisionText || options.contextText || options.domainContextText) {
        try {
          dialogue.remember({ contextText: options.contextText ?? "", domainContextText: revisionText + (options.domainContextText ?? "") });
          syncKnownWorkspaceRevision();
        } catch (error) {
          return responseEnvelope({ status: "needs_input", question, goalEstablished: false, cnlText: "The supplied context is not usable: " + error.message + ". No new context was retained." });
        }
      }
      const response = present2(await dialogue.reply({ questionId: question.id, answerText }), started);
      if (workspaceContextRevision !== workspace.revision) syncKnownWorkspaceRevision();
      return adoptProgress(response);
    });
  }
  async function resume() {
    return exclusive(async () => {
      const suspended = dialogue.suspendedExecution, started = monotonicClock();
      confirmedSnapshot = null;
      const response = present2(await dialogue.resume(), started);
      if (workspaceContextRevision !== workspace.revision) syncKnownWorkspaceRevision();
      const task = decodeTask(response.effectiveRequestText ?? "");
      if (task?.tool === "answer.progress-cnl" && task.input?.frontier) {
        const job = [...jobs.values()].find((j) => j.pendingExecution === suspended?.execution) ?? [...jobs.values()].filter((j) => stableKey(j.frontier) === stableKey(task.input.frontier) && stableKey([j.input.nodes, j.input.edges, j.input.start, j.input.goal]) === stableKey([task.input.nodes, task.input.edges, task.input.start, task.input.goal])).find((j) => j.id === lastJob);
        if (job) return recordSlice(job, response, task.input, response.effectiveRequestText);
      }
      return adoptProgress(response);
    });
  }
  async function submitText(text) {
    if (typeof text !== "string") throw Error("Chat text must be a string");
    const trimmed = text.trim();
    if (/^Continue\.?$/iu.test(trimmed)) {
      if (dialogue.pendingQuestion) return pendingResponse();
      if (!lastJob || !jobs.has(lastJob)) return responseEnvelope({ status: "needs_input", goalEstablished: false, continuationAvailable: false, cnlText: "There is no retained search to continue. Submit a semantic-goal task first." });
      return continueSearch();
    }
    if (/^Resume\.?$/iu.test(trimmed)) return resume();
    if (trimmed.startsWith("@")) {
      let root;
      try {
        root = parseSop(text).wires[0];
      } catch {
      }
      if (root?.type === "semantic-goal.answer") return reply(text);
      return submit({ requestText: text });
    }
    if (dialogue.pendingQuestion) return reply(text);
    return responseEnvelope({ status: "needs_input", goalEstablished: false, cnlText: "Supply a semantic-goal task circuit, or use the displayed English command. To continue a retained search, reply: Continue." });
  }
  function exportText() {
    if (busy) throw Error("Export at an observation boundary");
    const writer = createValueWriter("thinking_value", { maxNodes: 1e6 }), rows = [{ id: ref8("thinking"), type: "thinking.session", format: 1, name: sessionId, sequence, dialogue: dialogue.exportText(), workspace: workspace.exportText(), jobs: writer.write([...jobs.values()]), ...lastJob ? { lastJob } : {} }, { id: ref8("feedback"), type: "thinking.feedback", text: feedbackRecorder.exportText() }];
    const text = serializeCircuit(rows) + emitSemantic(writer.wires);
    if (bytes2(text) > maxSnapshotBytes) throw Error("Thinking snapshot byte budget exhausted");
    return text;
  }
  function restoreText(text) {
    if (busy || jobs.size || dialogue.history.length || workspace.revision || facts.length || tasks.length || questions.length) throw Error("Restore into an empty thinking session");
    if (typeof text !== "string" || bytes2(text) > maxSnapshotBytes) throw Error("Thinking snapshot byte budget exhausted");
    const wires = parseSop(text).wires, headers = wires.filter((w) => w.type.startsWith("thinking.")), root = headers.find((w) => w.type === "thinking.session"), feedback = headers.find((w) => w.type === "thinking.feedback");
    if (headers.length !== 2 || validateWires(headers, thinkingSessionSchemas).length || !root || root.format !== 1 || root.name !== sessionId || !Number.isSafeInteger(root.sequence) || root.sequence < 0 || !feedback) throw Error("Invalid thinking session identity");
    const rows = unboxData(decodeValueReference(root.jobs, wires, { maxNodes: 1e6, maxValueCells: 1e6 }).value), ids = /* @__PURE__ */ new Set();
    if (!Array.isArray(rows) || rows.length > maxJobs) throw Error("Invalid job list");
    for (const job of rows) {
      const identity = /^work_([1-9]\d*)$/.exec(job.id ?? "");
      if (!identity || !Number.isSafeInteger(Number(identity[1])) || Number(identity[1]) > root.sequence || ids.has(job.id) || !["progress", "solved", "exhausted"].includes(job.status) || !Number.isSafeInteger(job.slices) || job.slices < 0 || !Array.isArray(job.sliceReports) || job.sliceReports.length !== job.slices || !Array.isArray(job.revisions)) throw Error("Invalid retained job or identity sequence");
      if (job.pendingExecution !== void 0 && !safe(job.pendingExecution) || job.executionUsage !== void 0 && (job.executionUsage === null || typeof job.executionUsage !== "object" || Array.isArray(job.executionUsage) || Object.entries(job.executionUsage).some(([id, steps]) => !safe(id) || !Number.isSafeInteger(steps) || steps < 0))) throw Error("Invalid retained execution accounting");
      ids.add(job.id);
      const request = decodeTask(job.requestText);
      if (request?.tool !== "answer.progress-cnl" || !request.input || stableKey([request.input.nodes, request.input.edges, request.input.start, request.input.goal]) !== stableKey([job.input.nodes, job.input.edges, job.input.start, job.input.goal])) throw Error("Retained job differs from its semantic goal");
      validateProblem({ ...job.input, ...job.frontier ? { frontier: job.frontier } : {} });
      if (job.status === "solved") {
        const witness = { format: 1, signature: job.frontier?.signature, open: [{ node: job.input.goal, cost: job.cost, path: job.path }], best: [{ node: job.input.goal, cost: job.cost }], expanded: job.totalExpanded, discarded: 0 };
        const checked = frontierStep({ ...job.input, frontier: witness, expansions: 1, timeMs: 1e3 });
        if (checked.status !== "ok" || !checked.value.solved) throw Error("Stored success has no valid path witness");
      }
    }
    if (root.lastJob !== void 0 && !ids.has(root.lastJob)) throw Error("The active retained task does not exist");
    const probeWorkspace = createConversationWorkspace({ history });
    probeWorkspace.restoreText(root.workspace);
    const probeDialogue = createDialogue({ catalogText: compiled.catalogText, interpretationText: compiled.interpretationText, invoke: registered.invoke, sessionId, clock, requestProjection, runOptions });
    probeDialogue.restoreText(root.dialogue);
    const probeFeedback = createVerifiedFeedbackRecorder({ sessionId: sessionId + "_feedback" });
    probeFeedback.restoreText(feedback.text);
    workspace.restoreText(root.workspace);
    dialogue.restoreText(root.dialogue);
    feedbackRecorder.restoreText(feedback.text);
    sequence = root.sequence;
    contextSeeded = Boolean(dialogue.context.domainContextText);
    syncKnownWorkspaceRevision();
    for (const job of rows) jobs.set(job.id, clone3(job));
    lastJob = root.lastJob ?? rows.at(-1)?.id ?? null;
    return { turns: dialogue.history.length, jobs: jobs.size };
  }
  if (snapshotText) restoreText(snapshotText);
  return { submit, submitText, reply, resume, continueSearch, reviseSearch, exportText, restoreText, workspace, feedbackRecorder, dialogue, registered, get jobs() {
    return clone3([...jobs.values()]);
  }, get activeJob() {
    return lastJob ? clone3(jobs.get(lastJob)) : null;
  }, get history() {
    return clone3(history());
  } };
}

// lib/intuition/model-zip.mjs
async function loadIntuitionZip(input) {
  const files = await readZipFiles(input, { maxBytes: 1024 * 1024, maxFiles: 8 });
  const modelText = files.get("model.sop");
  if (!modelText) throw new TypeError("The model archive must contain model.sop");
  return loadModel(modelText);
}
export {
  checkSemanticGoal,
  compilePlanIntuition,
  createDialogue,
  createThinkingSession,
  createValueWriter,
  decodeInterchangeSop,
  emitSemantic,
  encodeInterchangeSop,
  interchangeSchemaText,
  loadCatalog,
  loadIntuitionZip,
  loadModel,
  makeSemanticToolObservation,
  newExecutionId,
  parseObservation,
  parseSop,
  parseToolObservation,
  prepareCatalog,
  providesIntent,
  queriedTarget,
  runAgent,
  semanticGoalSchema,
  serializeCircuit,
  serializeWire,
  validateWires
};
