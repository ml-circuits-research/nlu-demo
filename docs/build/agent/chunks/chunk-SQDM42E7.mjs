import {
  checkSemanticGoal,
  clone,
  createValueWriter,
  data,
  decodeValueReference,
  emitSemantic,
  encodeValue,
  isData,
  isGround,
  isRef,
  isVar,
  matchRecord,
  parseSop,
  semanticGoalSchema,
  serializeCircuit,
  stableKey,
  subst,
  unboxData,
  validateWires
} from "./chunk-S4LXZF5I.mjs";

// lib/types.mjs
var shape = (fields2) => ({ open: false, fields: Object.fromEntries(Object.entries(fields2).map(([name, type]) => [name, { type: type.replace(/\?$/, ""), required: !type.endsWith("?") }])) });
var typeSchemas = {
  "type.spec": shape({ name: "string", kind: "string", base: "string?", item: "string?", closed: "boolean?", minimum: "number?", maximum: "number?", description: "string?" }),
  "type.enum": shape({ of: "ref", value: "term" }),
  "type.field": shape({ of: "ref", name: "string", datatype: "string", required: "boolean", description: "string?" }),
  "type.option": shape({ of: "ref", datatype: "string" })
};
var BUILTIN_TYPES = new Map(["string", "text", "path", "number", "integer", "boolean", "null"].map((name) => [name, Object.freeze({ name, kind: "primitive" })]));
var NAME = /^[A-Za-z_][A-Za-z0-9_.-]*$/;
var fail = (message) => {
  throw new TypeError(message);
};
var plain = (value) => value !== null && typeof value === "object" && !Array.isArray(value) && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
var equal = (a, b) => Object.is(a, b) || typeof a === "number" && typeof b === "number" && a === b;
var registryOf = (types) => types?.types ?? types ?? BUILTIN_TYPES;
function dataTree(value, { maxDepth = 64, maxNodes = 1e5 } = {}) {
  const seen = /* @__PURE__ */ new Set();
  let visited = 0;
  function visit(item, depth) {
    if (++visited > maxNodes || depth > maxDepth)
      return false;
    if (item === null || typeof item === "string" || typeof item === "boolean")
      return true;
    if (typeof item === "number")
      return Number.isFinite(item);
    if (!Array.isArray(item) && !plain(item))
      return false;
    if (seen.has(item))
      return false;
    seen.add(item);
    const valid = Object.values(item).every((child) => visit(child, depth + 1));
    seen.delete(item);
    return valid;
  }
  return visit(value, 0);
}
function matchesDatatype(value, name, types = BUILTIN_TYPES) {
  const registry = registryOf(types);
  if (!registry.has(name))
    fail("Unknown datatype " + name);
  if (!isData(value) && (isRef(value) || isVar(value)))
    return false;
  const native2 = unboxData(value);
  if (!dataTree(native2))
    return false;
  function match(item, typeName, depth) {
    if (depth > 64)
      return false;
    const type = registry.get(typeName);
    if (!type)
      fail("Unknown datatype " + typeName);
    if (type.kind === "primitive") {
      if (["string", "text", "path"].includes(type.name))
        return typeof item === "string";
      if (type.name === "number")
        return typeof item === "number" && Number.isFinite(item);
      if (type.name === "integer")
        return Number.isSafeInteger(item);
      if (type.name === "boolean")
        return typeof item === "boolean";
      return item === null;
    }
    if (type.kind === "scalar")
      return match(item, type.base, depth + 1) && (type.minimum === void 0 || item >= type.minimum) && (type.maximum === void 0 || item <= type.maximum) && (!type.values.length || type.values.some((value2) => equal(value2, item)));
    if (type.kind === "union")
      return type.options.some((option) => match(item, option, depth + 1));
    if (type.kind === "list")
      return Array.isArray(item) && item.length >= type.minimum && item.length <= type.maximum && item.every((child) => match(child, type.item, depth + 1));
    if (!plain(item))
      return false;
    for (const [key, field] of type.fields)
      if (field.required && !Object.hasOwn(item, key) || Object.hasOwn(item, key) && !match(item[key], field.datatype, depth + 1))
        return false;
    return !type.closed || Object.keys(item).every((key) => type.fields.has(key));
  }
  return match(native2, name, 0);
}
function loadTypes(wires) {
  const registry = new Map(BUILTIN_TYPES), definitions = /* @__PURE__ */ new Map();
  for (const wire of wires.filter((w) => w.type === "type.spec")) {
    if (!NAME.test(wire.name) || registry.has(wire.name) || !["scalar", "record", "list", "union"].includes(wire.kind))
      fail("Invalid or duplicate datatype " + wire.name);
    const type = { name: wire.name, kind: wire.kind, id: wire.id.$ref, description: wire.description };
    registry.set(type.name, type);
    definitions.set(type.id, { wire, type });
  }
  const children = (id2, kind) => wires.filter((w) => w.type === kind && w.of?.$ref === id2);
  for (const wire of wires.filter((w) => ["type.enum", "type.field", "type.option"].includes(w.type)))
    if (!definitions.has(wire.of?.$ref))
      fail("Unknown datatype owner");
  for (const { wire, type } of definitions.values()) {
    const enums = children(type.id, "type.enum"), fields2 = children(type.id, "type.field"), options = children(type.id, "type.option");
    const allowed = { scalar: ["base", "minimum", "maximum"], record: ["closed"], list: ["item", "minimum", "maximum"], union: [] }[type.kind];
    for (const key of ["base", "item", "closed", "minimum", "maximum"])
      if (Object.hasOwn(wire, key) && !allowed.includes(key))
        fail("Datatype " + type.name + " cannot declare " + key);
    if (enums.length && type.kind !== "scalar" || fields2.length && type.kind !== "record" || options.length && type.kind !== "union")
      fail("Datatype child does not match its kind");
    if (type.kind === "scalar") {
      if (typeof wire.base !== "string")
        fail("Scalar datatype requires base");
      type.base = wire.base;
      type.values = [];
      for (const row of enums) {
        if (row.value !== null && !["string", "number", "boolean"].includes(typeof row.value))
          fail("Enum members must be scalar literals");
        if (type.values.some((v) => equal(v, row.value)))
          fail("Duplicate enum member");
        type.values.push(row.value);
      }
      for (const key of ["minimum", "maximum"])
        if (Object.hasOwn(wire, key)) {
          if (!Number.isFinite(wire[key]))
            fail("A scalar range must be finite");
          type[key] = wire[key];
        }
      if (type.minimum !== void 0 && type.maximum !== void 0 && type.minimum > type.maximum)
        fail("Invalid scalar range");
    } else if (type.kind === "record") {
      type.closed = wire.closed ?? true;
      type.fields = /* @__PURE__ */ new Map();
      for (const row of fields2) {
        if (typeof row.name !== "string" || type.fields.has(row.name))
          fail("Invalid or duplicate record field");
        type.fields.set(row.name, { datatype: row.datatype, required: row.required, ...row.description ? { description: row.description } : {} });
      }
    } else if (type.kind === "list") {
      if (typeof wire.item !== "string")
        fail("List datatype requires item");
      type.item = wire.item;
      type.minimum = wire.minimum ?? 0;
      type.maximum = wire.maximum ?? Infinity;
      if (!Number.isSafeInteger(type.minimum) || type.minimum < 0 || type.maximum !== Infinity && !Number.isSafeInteger(type.maximum) || type.maximum < type.minimum)
        fail("Invalid list length range");
    } else {
      type.options = options.map((row) => row.datatype);
      if (!type.options.length || new Set(type.options).size !== type.options.length)
        fail("A union needs distinct alternatives");
    }
  }
  const done = /* @__PURE__ */ new Set(), active = /* @__PURE__ */ new Set();
  function check(name) {
    const type = registry.get(name);
    if (!type)
      fail("Unknown datatype " + name);
    if (done.has(name))
      return;
    if (active.has(name))
      fail("Recursive datatype definitions are not supported");
    active.add(name);
    const references = type.kind === "scalar" ? [type.base] : type.kind === "list" ? [type.item] : type.kind === "record" ? [...type.fields.values()].map((field) => field.datatype) : type.kind === "union" ? type.options : [];
    references.forEach(check);
    if (type.kind === "scalar") {
      let base = registry.get(type.base);
      while (base.kind === "scalar")
        base = registry.get(base.base);
      if (base.kind !== "primitive")
        fail("A scalar refinement requires a primitive base");
      if ((type.minimum !== void 0 || type.maximum !== void 0) && !["integer", "number"].includes(base.name))
        fail("Numeric bounds require a numeric base");
      for (const value of type.values)
        if (!matchesDatatype(value, type.base, registry) || type.minimum !== void 0 && value < type.minimum || type.maximum !== void 0 && value > type.maximum)
          fail("Enum member violates its base datatype or range");
      if (!typesCompatible([name], registry))
        fail("Datatype has an empty value range: " + name);
    }
    active.delete(name);
    done.add(name);
  }
  for (const name of registry.keys())
    check(name);
  return registry;
}
function typesCompatible(names, types = BUILTIN_TYPES) {
  const registry = registryOf(types);
  let branches = 0;
  const scalarInfo = (name) => {
    const t = registry.get(name);
    if (t.kind === "primitive")
      return { primitive: t.name, minimum: -Infinity, maximum: Infinity, values: [] };
    if (t.kind !== "scalar")
      return null;
    const base = scalarInfo(t.base);
    return { ...base, minimum: Math.max(base.minimum, t.minimum ?? -Infinity), maximum: Math.min(base.maximum, t.maximum ?? Infinity), values: t.values.length ? t.values : base.values };
  };
  function possible(group, depth = 0) {
    if (depth > 64 || ++branches > 4096)
      fail("Datatype compatibility budget exhausted");
    const descriptors = group.map((name) => {
      const t = registry.get(name);
      if (!t)
        fail("Unknown datatype " + name);
      return t;
    });
    const choice = descriptors.findIndex((t) => t.kind === "union");
    if (choice >= 0)
      return descriptors[choice].options.some((option) => possible(group.map((name, index) => index === choice ? option : name), depth + 1));
    const family = (t) => t.kind === "primitive" || t.kind === "scalar" ? "scalar" : t.kind;
    if (!descriptors.every((t) => family(t) === family(descriptors[0])))
      return false;
    if (family(descriptors[0]) === "scalar") {
      const info = group.map(scalarInfo), kind = (t) => ["string", "text", "path"].includes(t.primitive) ? "string" : ["integer", "number"].includes(t.primitive) ? "number" : t.primitive;
      if (!info.every((t) => kind(t) === kind(info[0])))
        return false;
      const enumeration = info.find((t) => t.values.length);
      if (enumeration)
        return enumeration.values.some((value) => group.every((name) => matchesDatatype(value, name, registry)));
      if (kind(info[0]) !== "number")
        return true;
      let minimum = Math.max(...info.map((t) => t.minimum)), maximum = Math.min(...info.map((t) => t.maximum));
      if (info.some((t) => t.primitive === "integer")) {
        minimum = Math.max(Math.ceil(minimum), -Number.MAX_SAFE_INTEGER);
        maximum = Math.min(Math.floor(maximum), Number.MAX_SAFE_INTEGER);
      }
      return minimum <= maximum;
    }
    if (family(descriptors[0]) === "list") {
      const minimum = Math.max(...descriptors.map((t) => t.minimum)), maximum = Math.min(...descriptors.map((t) => t.maximum));
      return minimum <= maximum && (minimum === 0 || possible(descriptors.map((t) => t.item), depth + 1));
    }
    const required = new Set(descriptors.flatMap((t) => [...t.fields].filter(([, f]) => f.required).map(([name]) => name)));
    for (const key of required) {
      if (descriptors.some((t) => t.closed && !t.fields.has(key)))
        return false;
      const fieldTypes = descriptors.filter((t) => t.fields.has(key)).map((t) => t.fields.get(key).datatype);
      if (!possible(fieldTypes, depth + 1))
        return false;
    }
    return true;
  }
  return names.length ? possible([...new Set(names)]) : true;
}

// knowledge/knowledge.mjs
var shape2 = (fields2) => ({ open: false, fields: Object.fromEntries(Object.entries(fields2).map(([name, type]) => [name, { type: type.replace(/\?$/, ""), required: !type.endsWith("?") }])) });
var knowledgeSchemas = {
  "rule.spec": shape2({ name: "string", description: "string?" }),
  "rule.when": shape2({ rule: "ref", order: "number", pattern: "ref" }),
  "rule.then": shape2({ rule: "ref", pattern: "ref" }),
  "rule.guard": shape2({ rule: "ref", order: "number", operator: "string", left: "term", right: "term" })
};
var operators = /* @__PURE__ */ new Set(["eq", "ne", "lt", "le", "gt", "ge", "member"]);
var fail2 = (message) => {
  throw new TypeError(message);
};
var opaque = (value) => value !== null && typeof value === "object" && !Array.isArray(value) && Object.keys(value).length === 1 && Object.hasOwn(value, "$data");
function variables(value, out = /* @__PURE__ */ new Set()) {
  if (isVar(value))
    out.add(value.$var);
  else if (value && typeof value === "object" && !opaque(value))
    Object.values(value).forEach((item) => variables(item, out));
  return out;
}
function ruleTerm(value, { compound = false } = {}) {
  if (isVar(value))
    return;
  if (isRef(value))
    fail2("Rule terms use variables or literal values, not wire references");
  if (opaque(value)) {
    if (!compound)
      fail2("Guard constants must be scalar; bind structured values through a body fact");
    return;
  }
  if (value === null || typeof value === "string" || typeof value === "boolean" || typeof value === "number" && Number.isFinite(value))
    return;
  if (compound && Array.isArray(value)) {
    value.forEach((item) => ruleTerm(item, { compound: true }));
    return;
  }
  fail2("Rule terms cannot construct functions or structured values");
}
function compileRules(wires, { catalog, pattern, ordered, own, target }) {
  const ruleWires = wires.filter((wire) => wire.type.startsWith("rule."));
  const errors = validateWires(ruleWires, knowledgeSchemas, { allowVariables: true });
  if (errors.length)
    fail2(errors.join("; "));
  for (const wire of ruleWires)
    for (const [key, value] of Object.entries(wire)) {
      if (["id", "type"].includes(key))
        continue;
      if (Array.isArray(value))
        fail2("@" + wire.id.$ref + ": repeated rule field " + key);
      if (isVar(value) && !(wire.type === "rule.guard" && ["left", "right"].includes(key)))
        fail2("@" + wire.id.$ref + ": variable in rule metadata " + key);
    }
  const rules = [], names = /* @__PURE__ */ new Set();
  for (const wire of ruleWires.filter((wire2) => wire2.type === "rule.spec")) {
    if (typeof wire.name !== "string" || !wire.name.trim() || /\s/u.test(wire.name) || names.has(wire.name))
      fail2("Invalid or duplicate rule name " + String(wire.name));
    names.add(wire.name);
    const id2 = wire.id.$ref;
    const needs = ordered(own("rule.when", "rule", id2), "rule body " + id2).map((row) => pattern(row.pattern));
    if (!needs.length)
      fail2("Rule " + wire.name + " needs at least one confirmed body fact");
    const conclusions = own("rule.then", "rule", id2);
    if (conclusions.length !== 1)
      fail2("Rule " + wire.name + " must have exactly one head");
    const head = pattern(conclusions[0].pattern), definition = catalog.facts.get(head.concept);
    if (!definition || definition.mode !== "derived")
      fail2("Rule head " + head.concept + " must have fact mode derived");
    for (const key of definition.keys)
      if (!Object.hasOwn(head, key))
        fail2("Rule " + wire.name + " head is missing identity " + key);
    for (const [key, slot] of Object.entries(definition.slots))
      if (slot.required && !Object.hasOwn(head, key))
        fail2("Rule " + wire.name + " head is missing required role " + key);
    for (const fact of [...needs, head])
      for (const value of Object.values(fact))
        ruleTerm(value, { compound: true });
    const guards = ordered(own("rule.guard", "rule", id2), "rule guards " + id2).map((row) => {
      if (!operators.has(row.operator))
        fail2("Unknown rule guard operator " + String(row.operator));
      ruleTerm(row.left);
      ruleTerm(row.right);
      return { operator: row.operator, left: clone(row.left), right: clone(row.right) };
    });
    const bound = variables(needs);
    for (const variable of variables([head, ...guards]))
      if (!bound.has(variable))
        fail2("Rule " + wire.name + " has an unbound head/guard variable ?" + variable);
    rules.push({ id: id2, name: wire.name, needs, head, guards, ...wire.description ? { description: wire.description } : {} });
  }
  for (const wire of ruleWires)
    if (wire.type !== "rule.spec")
      target(wire.rule, "rule.spec", "Rule owner");
  return rules;
}
function unknown(value) {
  if (isVar(value) || isRef(value))
    return true;
  if (opaque(value))
    return false;
  return value !== null && typeof value === "object" && Object.values(value).some(unknown);
}
var native = (value) => opaque(value) ? value.$data : value;
var equal2 = (left, right) => stableKey(native(left)) === stableKey(native(right));
function guardsHold(guards, env = /* @__PURE__ */ new Map(), { optimistic = false } = {}) {
  for (const guard of guards) {
    if (!operators.has(guard.operator))
      fail2("Unknown rule guard operator " + String(guard.operator));
    const left = subst(guard.left, env), right = subst(guard.right, env);
    if (unknown(left) || unknown(right)) {
      if (optimistic)
        continue;
      return false;
    }
    const a = native(left), b = native(right);
    let holds;
    if (guard.operator === "eq")
      holds = equal2(left, right);
    else if (guard.operator === "ne")
      holds = !equal2(left, right);
    else if (guard.operator === "member")
      holds = Array.isArray(b) && b.some((item) => equal2(left, item));
    else if (typeof a !== "number" || typeof b !== "number" || !Number.isFinite(a) || !Number.isFinite(b))
      holds = false;
    else if (guard.operator === "lt")
      holds = a < b;
    else if (guard.operator === "le")
      holds = a <= b;
    else if (guard.operator === "gt")
      holds = a > b;
    else
      holds = a >= b;
    if (!holds)
      return false;
  }
  return true;
}

// lib/policy.mjs
var shape3 = (fields2) => ({ open: false, fields: Object.fromEntries(Object.entries(fields2).map(([name, type]) => [name, { type: type.replace(/\?$/, ""), required: !type.endsWith("?") }])) });
var policySchemas = {
  "policy.scope": shape3({ purpose: "string", kind: "string", allowed: "boolean", description: "string?" }),
  "policy.forbid": shape3({ tool: "ref", when: "ref?", purpose: "string?", description: "string?" }),
  "policy.penalty": shape3({ tool: "ref", amount: "number", when: "ref?", purpose: "string?", description: "string?" })
};
var vars = (value) => {
  const out = /* @__PURE__ */ new Set();
  function visit(x2) {
    if (isData(x2))
      return;
    if (isVar(x2))
      out.add(x2.$var);
    else if (x2 && typeof x2 === "object")
      Object.values(x2).forEach(visit);
  }
  visit(value);
  return out;
};
function compilePolicies(wires, { catalog, pattern }) {
  const scopes = /* @__PURE__ */ new Map(), forbids = [], penalties = [];
  for (const wire of wires) {
    if (wire.type === "policy.scope") {
      if (!["query", "task"].includes(wire.purpose) || !["pure", "read", "write"].includes(wire.kind))
        throw Error("Invalid policy scope");
      const key = wire.purpose + ":" + wire.kind;
      if (scopes.has(key))
        throw Error("Duplicate policy scope " + key);
      scopes.set(key, wire.allowed);
      continue;
    }
    if (!["policy.forbid", "policy.penalty"].includes(wire.type))
      continue;
    const tool = catalog.toolById.get(wire.tool.$ref), purpose = wire.purpose ?? "any";
    if (!tool || !["any", "query", "task"].includes(purpose))
      throw Error("Invalid tool policy owner or purpose");
    if (wire.type === "policy.penalty" && (!Number.isFinite(wire.amount) || wire.amount < 0))
      throw Error("Policy penalty must be finite and nonnegative");
    const condition = wire.when ? pattern(wire.when) : null;
    for (const name of vars(condition)) {
      const param = tool.params.find((p) => p.variable === name);
      if (!param || !param.required && !Object.hasOwn(param, "default"))
        throw Error("Policy condition must use a required or defaulted input: ?" + name);
    }
    const policy = { id: wire.id.$ref, tool: tool.id, purpose, condition, ...wire.type === "policy.penalty" ? { amount: wire.amount } : {} };
    (wire.type === "policy.forbid" ? forbids : penalties).push(policy);
  }
  return { scopes, forbids, penalties };
}
function assessTool(tool, args, state, catalog, purpose = "task") {
  const policies = catalog.policies ?? { scopes: /* @__PURE__ */ new Map(), forbids: [], penalties: [] }, kind = purpose === "query" ? "query" : "task";
  const scoped = policies.scopes.get(kind + ":" + tool.kind) ?? !(kind === "query" && tool.kind === "write");
  if (!scoped)
    return { allowed: false, cost: tool.cost, reasons: ["scope:" + kind + ":" + tool.kind] };
  const env = new Map(tool.params.filter((p) => Object.hasOwn(args, p.name)).map((p) => [p.variable, args[p.name]])), reasons = [];
  const applies = (policy) => {
    if (policy.tool !== tool.id || !["any", kind].includes(policy.purpose))
      return false;
    if (!policy.condition)
      return true;
    for (const name of vars(policy.condition)) {
      const value = env.get(name);
      if (value === void 0 || isVar(value) || isRef(value))
        return false;
    }
    const wanted = subst(policy.condition, env);
    return state.candidates(wanted).some((r) => matchRecord(wanted, r.fact, /* @__PURE__ */ new Map()));
  };
  for (const policy of policies.forbids)
    if (applies(policy))
      reasons.push(policy.id);
  if (reasons.length)
    return { allowed: false, cost: tool.cost, reasons };
  let cost = tool.cost;
  for (const policy of policies.penalties)
    if (applies(policy)) {
      cost += policy.amount;
      reasons.push(policy.id);
    }
  if (!Number.isFinite(cost))
    throw Error("Effective tool cost overflow");
  return { allowed: true, cost, reasons };
}
function applyToolAvailability(catalog, availability) {
  if (availability === void 0) return;
  if (!Array.isArray(availability)) throw Error("Invoker availability must be an array");
  const names = /* @__PURE__ */ new Set();
  catalog.unavailableTools = /* @__PURE__ */ new Map();
  for (const item of availability) {
    const tool = catalog.tools.find((t) => t.name === item?.tool);
    if (!tool || names.has(item.tool) || typeof item.available !== "boolean" || typeof item.reason !== "string") throw Error("Invalid invoker availability declaration");
    names.add(item.tool);
    if (!item.available) {
      catalog.unavailableTools.set(tool.id, item.reason);
      catalog.policies.forbids.push({ id: "adapter_unavailable_" + tool.id, tool: tool.id, purpose: "any", condition: null });
    }
  }
}
function actionFingerprint(tool, args, state, catalog) {
  const env = new Map(tool.params.filter((param) => Object.hasOwn(args, param.name)).map((param) => [param.variable, args[param.name]]));
  const patterns = [...tool.needs, ...tool.provides];
  for (const policy of [...catalog.policies?.forbids ?? [], ...catalog.policies?.penalties ?? []])
    if (policy.tool === tool.id && policy.condition)
      patterns.push(policy.condition);
  const values = [];
  for (const pattern of patterns) {
    const wanted = subst(pattern, env);
    for (const record of state.candidates(wanted))
      if (matchRecord(wanted, record.fact, /* @__PURE__ */ new Map()))
        values.push(stableKey(record.fact));
  }
  return stableKey([...new Set(values)].sort());
}

// lib/transitions.mjs
var shape4 = (fields2) => ({ open: false, fields: Object.fromEntries(Object.entries(fields2).map(([name, type]) => [name, { type: type.replace(/\?$/, ""), required: !type.endsWith("?") }])) });
var transitionSchemas = {
  "tool.transition": shape4({ tool: "ref", outcome: "string", complete: "boolean", description: "string?" }),
  "tool.effect": shape4({ transition: "ref", action: "string", pattern: "ref" })
};
var vars2 = (value, out = /* @__PURE__ */ new Set()) => {
  if (isData(value))
    return out;
  if (isVar(value))
    out.add(value.$var);
  else if (value && typeof value === "object")
    Object.values(value).forEach((item) => vars2(item, out));
  return out;
};
var fail3 = (message) => {
  throw new TypeError(message);
};
function compileTransitions(wires, { catalog, pattern }) {
  const transitions = /* @__PURE__ */ new Map(), byId = /* @__PURE__ */ new Map();
  for (const wire of wires.filter((wire2) => wire2.type === "tool.transition")) {
    const tool = catalog.toolById.get(wire.tool.$ref), outcome = tool?.outcomes.get(wire.outcome);
    if (!tool || !outcome || outcome.action !== "continue" || outcome.applied === "unknown")
      fail3("Transition must name one declared, confirmed continuation outcome");
    if (!wire.complete)
      fail3("A global transition must explicitly declare complete=true");
    if (transitions.has(tool.id))
      fail3("Only one optimistic transition model is allowed per tool");
    const model = { id: wire.id.$ref, tool: tool.id, outcome: outcome.name, complete: true, add: [], remove: [], description: wire.description ?? "" };
    transitions.set(tool.id, model);
    byId.set(wire.id.$ref, { model, tool, outcome });
  }
  for (const wire of wires.filter((wire2) => wire2.type === "tool.effect")) {
    const owner = byId.get(wire.transition.$ref);
    if (!owner || !["add", "delete"].includes(wire.action))
      fail3("Invalid transition effect owner or action");
    const { model, tool, outcome } = owner, effect = pattern(wire.pattern), definition = catalog.facts.get(effect.concept);
    if (!definition || definition.mode !== "state")
      fail3("Transition effects must address mutable state concepts; derived facts are recomputed");
    const available = new Map([...tool.params, ...tool.locals].map((port) => [port.variable, port.datatype]));
    for (const name of vars2(effect))
      if (!available.has(name))
        fail3("Transition effect must use input or precondition variables, not outputs: ?" + name);
    for (const [role2, value] of Object.entries(effect))
      if (isVar(value) && definition.slots[role2] && !typesCompatible([available.get(value.$var), definition.slots[role2].datatype], catalog.types))
        fail3("Incompatible transition variable type ?" + value.$var);
    if (wire.action === "add") {
      for (const [role2, slot] of Object.entries(definition.slots))
        if (slot.required && !Object.hasOwn(effect, role2))
          fail3("Transition add must declare complete state fact: " + role2);
      for (const role2 of definition.keys)
        if (!Object.hasOwn(effect, role2))
          fail3("Transition add is missing state identity " + role2);
      if (!outcome.observe.some((spec) => spec.required && matchRecord(spec.pattern, effect, /* @__PURE__ */ new Map())))
        fail3("Transition addition must satisfy a required observation of its modeled outcome");
      model.add.push(effect);
    } else
      model.remove.push(effect);
  }
  for (const { model, tool, outcome } of byId.values()) {
    if (!model.add.length && !model.remove.length)
      fail3("A transition must declare at least one effect");
    const seen = /* @__PURE__ */ new Set();
    for (const [action, effects] of [["add", model.add], ["delete", model.remove]])
      for (const effect of effects) {
        const key = action + stableKey(effect);
        if (seen.has(key))
          fail3("Duplicate transition effect");
        seen.add(key);
      }
    for (const removed of model.remove)
      if (!outcome.invalidate.some((selector) => stableKey(selector) === stableKey(removed)) && !model.add.some((add) => add.concept === removed.concept && catalog.facts.get(add.concept).keys.every((key) => stableKey(add[key]) === stableKey(removed[key]))))
        fail3("Transition deletion must be observable through a declared invalidation or state replacement");
    for (const spec of outcome.observe) {
      if (typeof spec.pattern.concept !== "string")
        fail3("A complete transition cannot use a wildcard observation concept");
      const definition = catalog.facts.get(spec.pattern.concept);
      if (definition?.mode === "state" && !model.add.some((effect) => matchRecord(spec.pattern, effect, /* @__PURE__ */ new Map())))
        fail3("Transition omits a mutable observation effect");
    }
    for (const selector of outcome.invalidate)
      if (!model.remove.some((effect) => stableKey(effect) === stableKey(selector)) && !model.add.some((effect) => effect.concept === selector.concept && catalog.facts.get(effect.concept).keys.every((key) => Object.hasOwn(selector, key) && stableKey(selector[key]) === stableKey(effect[key]))))
        fail3("Transition omits a declared invalidation effect");
  }
  return transitions;
}

// lib/search.mjs
var shape5 = (fields2) => ({ open: false, fields: Object.fromEntries(Object.entries(fields2).map(([name, type]) => [name, { type: type.replace(/\?$/, ""), required: !type.endsWith("?") }])) });
var searchSchemas = { "tool.search": shape5({ tool: "ref", pattern: "ref", source: "string", cursor: "string?", pageSize: "string?", description: "string?" }) };
var vars3 = (value, out = /* @__PURE__ */ new Set()) => {
  if (isData(value))
    return out;
  if (isVar(value))
    out.add(value.$var);
  else if (value && typeof value === "object")
    Object.values(value).forEach((item) => vars3(item, out));
  return out;
};
var error = (status, message) => {
  const value = new Error(message);
  value.status = status;
  throw value;
};
function compileSearch(wires, { catalog, pattern }) {
  for (const wire of wires.filter((w) => w.type === "tool.search")) {
    const tool = catalog.toolById.get(wire.tool.$ref);
    if (!tool || tool.kind === "write" || tool.search)
      throw Error("Search requires a unique pure/read tool contract");
    const scope = pattern(wire.pattern);
    if (typeof wire.source !== "string" || !wire.source.trim())
      throw Error("Search source must be a stable nonempty identity");
    for (const name of vars3(scope))
      if (!tool.params.some((p) => p.variable === name))
        throw Error("Search scope can use only input parameters");
    const cursor = wire.cursor ? tool.params.find((p) => p.name === wire.cursor) : null, pageSize = wire.pageSize ? tool.params.find((p) => p.name === wire.pageSize) : null;
    if (wire.cursor && (!cursor || cursor.datatype !== "string" || typeof cursor.default !== "string"))
      throw Error("Search cursor needs an optional string input with explicit initial default");
    if (wire.pageSize && (!pageSize || pageSize.datatype !== "integer" || !Number.isSafeInteger(pageSize.default) || pageSize.default < 1))
      throw Error("Search page size needs an optional positive integer input default");
    if (cursor && vars3(scope).has(cursor.variable) || pageSize && vars3(scope).has(pageSize.variable))
      throw Error("Cursor and page size cannot change the logical search scope");
    tool.search = { id: wire.id.$ref, pattern: scope, source: wire.source, cursor: wire.cursor ?? null, start: cursor?.default ?? "start", pageSize: wire.pageSize ?? null };
  }
}
var keyOf = (source, scope) => stableKey([source, normalizeFact(scope)]);
var matches = (pattern, fact) => matchRecord(pattern, fact, /* @__PURE__ */ new Map());
var covers = (scope, pattern) => Object.entries(scope).every(([role2, value]) => Object.hasOwn(pattern, role2) && stableKey(pattern[role2]) === stableKey(value));
function validateCoverage(observation, call, { now = Date.now() } = {}) {
  const page = observation.coverage, search = call.tool.search;
  if (!page) {
    if (search && call.tool.outcomes.get(observation.outcome)?.action === "continue")
      throw Error("A search continuation must report its coverage");
    return null;
  }
  if (!search)
    throw Error("Tool has no declared search coverage capability");
  const scope = normalizeFact(subst(search.pattern, call.bindings)), cursor = search.cursor ? call.args[search.cursor] : search.start;
  if (!isGround(scope) || page.source !== search.source || stableKey(page.scope) !== stableKey(scope) || page.cursor !== cursor)
    throw Error("Search receipt does not match source, scope or requested cursor");
  if (!page.snapshot.length || page.nextCursor === cursor || !search.cursor && !page.complete)
    throw Error("Search pagination cannot make progress");
  if (page.count !== observation.facts.filter((fact) => matches(scope, fact)).length)
    throw Error("Search page count does not match its facts");
  const observedAt = page.observedAt ?? now;
  if (!Number.isFinite(observedAt) || observedAt < 0 || observedAt > now)
    throw Error("Invalid or future search observation time");
  return { ...page, observedAt, explicitTime: page.observedAt !== void 0, start: search.start };
}
function createCoverageLedger({ snapshot } = {}) {
  const entries = new Map(snapshot?.entries ?? []);
  let pages = snapshot?.pages ?? 0;
  const get = (source, scope) => entries.get(keyOf(source, scope));
  function accept(page, facts, state) {
    pages++;
    const key = keyOf(page.source, page.scope), previous = entries.get(key), start = page.start ?? "start";
    const selected = facts.map(normalizeFact).filter((fact) => matches(page.scope, fact)), oldFacts = () => state.candidates(page.scope).filter((record) => record.source === page.source && matches(page.scope, record.fact));
    if (page.cursor !== start && (!previous || previous.snapshot !== page.snapshot)) {
      entries.delete(key);
      return { restart: true, invalidate: oldFacts().map((record) => record.fact), source: page.source, observedAt: page.observedAt };
    }
    if (page.cursor !== start && !page.explicitTime && previous)
      page = { ...page, observedAt: previous.observedAt };
    let entry = page.cursor === start ? { source: page.source, scope: page.scope, snapshot: page.snapshot, authority: page.authority ?? "tool", start, cursors: [], seen: [], identities: [], complete: false, nextCursor: start, observedAt: page.observedAt } : structuredClone(previous);
    if (entry.complete || entry.nextCursor !== page.cursor || entry.cursors.includes(page.cursor) || entry.observedAt !== page.observedAt)
      throw Error("Search pages are out of order or have inconsistent snapshot time");
    const identities = new Map(entry.identities ?? []);
    for (const fact of selected) {
      const identity = state.identityOf(fact), value = stableKey(fact);
      if (identities.has(identity) && identities.get(identity) !== value)
        throw Error("Conflicting fact identity across pages of one search snapshot");
      identities.set(identity, value);
    }
    entry.identities = [...identities];
    entry.cursors.push(page.cursor);
    entry.seen = [.../* @__PURE__ */ new Set([...entry.seen, ...selected.map(stableKey)])];
    entry.complete = page.complete;
    entry.nextCursor = page.nextCursor;
    entries.set(key, entry);
    const invalidate = page.complete ? oldFacts().filter((record) => !entry.seen.includes(stableKey(record.fact))).map((record) => record.fact) : [];
    return { restart: false, invalidate, source: page.source, observedAt: page.observedAt };
  }
  function completed(pattern, controls, query, now, startedAt) {
    const source = controls.get("knowledge.source", pattern.concept, query), age = controls.get("knowledge.max-age", pattern.concept, query), after = controls.get("knowledge.observed-after", pattern.concept, query), fresh = controls.get("knowledge.freshness", pattern.concept, query) === "current-run";
    return [...entries.values()].filter((entry) => entry.complete && covers(entry.scope, pattern) && (source === null || entry.source === source) && entry.observedAt <= now && (age === null || now - entry.observedAt <= age) && (after === null || entry.observedAt >= after) && (!fresh || entry.observedAt >= startedAt));
  }
  function invalidateAffected(update, state, { except } = {}) {
    const keep = except ? keyOf(except.source, except.scope) : null, changed = [.../* @__PURE__ */ new Set([...update.added ?? [], ...update.removed ?? []])].map((id2) => state.getRecord(id2)).filter(Boolean), invalidated = [];
    for (const [key, entry] of entries)
      if (key !== keep && changed.some((record) => matches(entry.scope, record.fact))) {
        entries.delete(key);
        invalidated.push(key);
      }
    return invalidated;
  }
  return { get, accept, completed, invalidateAffected, exportSnapshot: () => ({ entries: [...entries], pages }), get pages() {
    return pages;
  } };
}
function createQueryGuard({ catalog, state, controls, coverage, clock = () => Date.now(), startedAt = clock(), retrievalSeen = /* @__PURE__ */ new Set() }) {
  return ({ wire, pattern, role: role2, candidates, support }) => {
    const id2 = wire.id.$ref, selection = controls.get("query.selection", pattern.concept, id2), requireComplete = controls.get("knowledge.coverage", pattern.concept, id2) === "complete";
    for (const [key, candidate] of candidates) {
      candidate.support = candidate.support.filter((fact) => state.eligible(state.getRecord(fact), pattern.concept, id2));
      if (!candidate.support.length)
        candidates.delete(key);
    }
    const derivedByRules = catalog.rules.some((rule) => rule.head.concept === pattern.concept);
    const completed = coverage.completed(pattern, controls, id2, clock(), startedAt).filter((entry) => !derivedByRules || entry.authority === "tool");
    if (requireComplete && completed.length) {
      const seen = new Set(completed.flatMap((entry) => entry.seen));
      for (const [key, candidate] of candidates) {
        candidate.support = candidate.support.filter((id3) => seen.has(stableKey(state.getRecord(id3)?.fact)));
        if (!candidate.support.length)
          candidates.delete(key);
      }
    }
    if (requireComplete && !completed.length) {
      if (coverage.pages >= controls.get("retrieval.max-pages"))
        error("budget", "Search page budget exhausted before complete coverage");
      const wantedSource = controls.get("knowledge.source", pattern.concept, id2), options = [];
      for (const tool of catalog.tools) {
        if (!tool.search || wantedSource !== null && tool.search.source !== wantedSource)
          continue;
        const env = /* @__PURE__ */ new Map();
        if (!matchRecord(tool.search.pattern, pattern, env))
          continue;
        const args = {};
        let valid = true;
        for (const param of tool.params) {
          const value = subst({ $var: param.variable }, env);
          if (!isVar(value))
            args[param.name] = value;
          else if (param.default !== void 0)
            args[param.name] = param.default;
          else if (param.required)
            valid = false;
        }
        if (!valid)
          continue;
        const scope = normalizeFact(subst(tool.search.pattern, new Map(tool.params.filter((p) => Object.hasOwn(args, p.name)).map((p) => [p.variable, args[p.name]]))));
        if (!isGround(scope))
          continue;
        const entry = coverage.get(tool.search.source, scope);
        if (tool.search.cursor)
          args[tool.search.cursor] = entry && !entry.complete ? entry.nextCursor : tool.search.start;
        if (tool.search.pageSize)
          args[tool.search.pageSize] = controls.get("retrieval.page-size");
        const policy = assessTool(tool, args, state, catalog, "query");
        if (policy.allowed)
          options.push({ tool, args, scope, cost: policy.cost });
      }
      options.sort((a, b) => a.cost - b.cost || a.tool.id.localeCompare(b.tool.id));
      if (options.length)
        return { ready: false, goal: { ...pattern, [role2]: { $var: "query_" + id2 } }, support, reason: "complete_query", query: id2, search: options[0] };
      const signature = stableKey(pattern);
      if (controls.get("knowledge.store") === "external" && !retrievalSeen.has(signature))
        return { ready: false, goal: { ...pattern, [role2]: { $var: "query_" + id2 } }, pattern, support, reason: "retrieve_query", query: id2 };
      error("needs_coverage", "No admissible tool or source can certify complete coverage for query @" + id2);
    }
    if (!candidates.size) {
      if (requireComplete) {
        const seen = new Set(completed.flatMap((entry) => entry.seen));
        if ((state.rawCandidates ?? state.candidates)(pattern).some((record) => record.active && seen.has(stableKey(record.fact)) && matches(pattern, record.fact) && !state.eligible(record, pattern.concept, id2)))
          error("needs_observation", "Matching source records exist but do not satisfy the requested evidence freshness or origin");
        if (selection === "all")
          return { ready: true, value: data([]), support };
        error("not_found", "The complete source has no matching value for query @" + id2);
      }
      return void 0;
    }
    const ordered = [...candidates.values()].sort((a, b) => stableKey(a.value).localeCompare(stableKey(b.value)));
    if (selection === "first")
      return { ready: true, value: ordered[0].value, support: [...support, ...ordered[0].support] };
    if (selection === "all")
      return { ready: true, value: data(ordered.map((item) => item.value?.$data ?? item.value)), support: [.../* @__PURE__ */ new Set([...support, ...ordered.flatMap((item) => item.support)])] };
    return void 0;
  };
}

// lib/contracts.mjs
var NAME2 = /^[A-Za-z_][A-Za-z0-9_.-]*$/;
var RESERVED_FACTS = /* @__PURE__ */ new Set(["tool-result", "evidence", "search-page", "value-record", "value-list", "value-field", "value-item", "value-null", "number", "boolean", "text"]);
var shape6 = (fields2) => ({ open: false, fields: Object.fromEntries(Object.entries(fields2).map(([name, type]) => [name, { type: type.replace(/\?$/, ""), required: !type.endsWith("?") }])) });
var patternSlots = Object.fromEntries(semanticGoalSchema.order.filter((key) => !["text", "given", "depends"].includes(key)).map((key) => [key, { type: "term", required: key === "concept" }]));
var catalogSchemas = {
  ...typeSchemas,
  ...knowledgeSchemas,
  ...policySchemas,
  ...transitionSchemas,
  ...searchSchemas,
  "tool.spec": shape6({ name: "string", handler: "string", kind: "string", cost: "number", retries: "number", idempotent: "boolean", executable: "string?", description: "string?" }),
  "tool.param": shape6({ tool: "ref", name: "string", variable: "term", datatype: "string", required: "boolean", default: "term?", description: "string?" }),
  "tool.output": shape6({ tool: "ref", name: "string", variable: "term", datatype: "string", scope: "string?", description: "string?" }),
  "tool.local": shape6({ tool: "ref", variable: "term", datatype: "string", description: "string?" }),
  "tool.need": shape6({ tool: "ref", order: "number", pattern: "ref" }),
  "tool.provide": shape6({ tool: "ref", pattern: "ref" }),
  "tool.outcome": shape6({ tool: "ref", name: "string", action: "string", applied: "string", description: "string?" }),
  "tool.observe": shape6({ outcome: "ref", pattern: "ref", required: "boolean" }),
  "tool.invalidate": shape6({ outcome: "ref", pattern: "ref" }),
  "tool.reconcile": shape6({ tool: "ref", using: "ref", port: "string", receipt: "ref?" }),
  "tool.argv": shape6({ tool: "ref", order: "number", value: "term" }),
  "sg.pattern": { open: false, fields: patternSlots },
  "kb.pattern": { open: true, fields: { concept: { type: "term", required: true }, polarity: { type: "term", required: false } } },
  "query.role": shape6({ concept: "string", semantic: "string", field: "string" }),
  "goal.intent": shape6({ concept: "string", description: "string?" }),
  "goal.want": shape6({ intent: "ref", order: "number", pattern: "ref" }),
  "query.binding": shape6({ concept: "string", role: "string" }),
  "fact.spec": shape6({ concept: "string", mode: "string", description: "string?" }),
  "fact.key": shape6({ fact: "ref", role: "string", order: "number" }),
  "fact.slot": shape6({ fact: "ref", role: "string", datatype: "string", required: "boolean", description: "string?" })
};
var id = (w) => w.id.$ref;
var fields = (w) => Object.fromEntries(Object.entries(w).filter(([key]) => !["id", "type"].includes(key)));
var fail4 = (message) => {
  throw new TypeError(message);
};
var nonempty = (value, label) => {
  if (typeof value !== "string" || !value.trim())
    fail4(label + " must be nonempty");
  return value;
};
var identifier = (value, label) => {
  if (typeof value !== "string" || !NAME2.test(value))
    fail4(label + " must be an identifier");
  return value;
};
var role = (value) => {
  if (typeof value !== "string" || !NAME2.test(value) || ["concept", "id", "type", "__proto__", "prototype", "constructor"].includes(value))
    fail4("Unsupported fact role " + value);
  return value;
};
var variables2 = (value) => {
  const out = /* @__PURE__ */ new Set();
  function visit(v) {
    if (isData(v))
      return;
    if (isVar(v))
      out.add(v.$var);
    else if (v && typeof v === "object")
      Object.values(v).forEach(visit);
  }
  visit(value);
  return out;
};
function normalizeFact(fact) {
  if (!fact || typeof fact !== "object" || Array.isArray(fact))
    fail4("Fact must be a record");
  const result = clone(fact);
  delete result.id;
  delete result.type;
  for (const [key, value] of Object.entries(result))
    if (value && typeof value === "object" && !isData(value) && !isVar(value) && !isRef(value))
      result[key] = data(value);
  if (typeof result.concept !== "string" || !result.concept.trim() || /\s/u.test(result.concept))
    fail4("Fact concept must be one nonempty content token");
  result.polarity ??= "positive";
  if (!["positive", "negative"].includes(result.polarity))
    fail4("Fact polarity must be positive or negative");
  return result;
}
function validateFact(fact, catalog, { variablesAllowed = false, partial = false } = {}) {
  const value = normalizeFact(fact), definition = catalog.facts.get(value.concept);
  if (!definition)
    fail4("Undeclared fact concept " + value.concept);
  if (!partial) {
    for (const key of definition.keys)
      if (!Object.hasOwn(value, key))
        fail4(value.concept + ": missing state identity " + key);
  }
  if (!partial) {
    for (const [key, spec] of Object.entries(definition.slots))
      if (spec.required && !Object.hasOwn(value, key))
        fail4(value.concept + ": missing " + key);
  }
  for (const [key, item] of Object.entries(value)) {
    if (["concept", "polarity"].includes(key))
      continue;
    const slot = definition.slots[key];
    if (!slot)
      fail4(value.concept + ": undeclared role " + key);
    if (variablesAllowed && isVar(item))
      continue;
    if (!matchesDatatype(item, slot.datatype, catalog.types))
      fail4(value.concept + ": " + key + " must be " + slot.datatype);
  }
  return true;
}
function schemasText(schemas = catalogSchemas, prefix = "catalog_schema_") {
  const rows = [];
  for (const [name, schema] of Object.entries(schemas)) {
    const identity = prefix + name.replaceAll(".", "_");
    rows.push({ id: { $ref: identity }, type: "schema", name, closed: !schema.open });
    Object.entries(schema.fields).forEach(([name2, slot], index) => rows.push({ id: { $ref: identity + "_" + name2 }, type: "slot", schema: { $ref: identity }, name: name2, kind: slot.type, required: slot.required, order: index + 1 }));
  }
  return serializeCircuit(rows);
}
var preparedCatalogs = /* @__PURE__ */ new WeakMap();
function prepareCatalog(source) {
  const catalog = loadCatalog(source), handle = Object.freeze({ source });
  preparedCatalogs.set(handle, catalog);
  return handle;
}
function instantiatePreparedCatalog(handle, source) {
  const catalog = preparedCatalogs.get(handle);
  if (!catalog || handle.source !== source)
    throw Error("Prepared catalog identity does not match the requested source");
  return structuredClone(catalog);
}
function loadCatalog(source) {
  const wires = parseSop(source).wires, byId = new Map(wires.map((w) => [id(w), w])), errors = validateWires(wires, catalogSchemas, { allowVariables: true });
  for (const w of wires)
    for (const [key, value] of Object.entries(w)) {
      if (Array.isArray(value))
        errors.push("@" + id(w) + ": repeated " + key + "; use explicit list values");
      if (isVar(value) && !(["sg.pattern", "kb.pattern"].includes(w.type) || ["tool.param", "tool.output", "tool.local"].includes(w.type) && key === "variable" || w.type === "tool.argv" && key === "value" || w.type === "rule.guard" && ["left", "right"].includes(key)))
        errors.push("@" + id(w) + ": variable in metadata " + key);
    }
  if (errors.length)
    fail4(errors.join("; "));
  const types = loadTypes(wires), used = /* @__PURE__ */ new Set(), tools = [], toolById = /* @__PURE__ */ new Map(), toolNames = /* @__PURE__ */ new Set(), intents = /* @__PURE__ */ new Map(), queryBindings = /* @__PURE__ */ new Map(), facts = /* @__PURE__ */ new Map(), factsById = /* @__PURE__ */ new Map();
  const owned = /* @__PURE__ */ new Map();
  for (const wire of wires) for (const [key, value] of Object.entries(wire))
    if (key !== "id" && isRef(value)) {
      const index = wire.type + "|" + key + "|" + value.$ref;
      const rows = owned.get(index) ?? [];
      rows.push(wire);
      owned.set(index, rows);
    }
  const own = (type, key, owner) => owned.get(type + "|" + key + "|" + owner) ?? [];
  function ordered(rows, label) {
    const positions = /* @__PURE__ */ new Set();
    for (const w of rows) {
      if (!Number.isSafeInteger(w.order) || w.order < 1 || positions.has(w.order))
        fail4("Invalid or duplicate order in " + label);
      positions.add(w.order);
    }
    return [...rows].sort((a, b) => a.order - b.order);
  }
  function target(reference2, type, label) {
    const w = byId.get(reference2.$ref);
    if (w?.type !== type)
      fail4(label + " refers to missing " + type);
    return w;
  }
  function pattern(reference2, { wildcard = false } = {}) {
    const w = byId.get(reference2.$ref);
    if (!w || !["sg.pattern", "kb.pattern"].includes(w.type))
      fail4("Pattern refers to missing sg.pattern or kb.pattern");
    used.add(id(w));
    const p = clone(fields(w));
    p.polarity ??= "positive";
    if (isVar(p.concept)) {
      if (!wildcard)
        fail4("A dynamic concept is only allowed in observation selectors");
    } else if (typeof p.concept !== "string" || !p.concept.trim() || /\s/u.test(p.concept))
      fail4("Pattern concept must be one token");
    if (isVar(p.polarity)) {
      if (!wildcard)
        fail4("Dynamic polarity is only allowed in observation selectors");
    } else if (!["positive", "negative"].includes(p.polarity))
      fail4("Invalid pattern polarity");
    for (const [key, value] of Object.entries(p))
      for (const item of Array.isArray(value) ? value : [value])
        if (isRef(item))
          fail4("@" + id(w) + ": pattern references require variables, not wire IDs");
    return p;
  }
  for (const w of wires.filter((w2) => w2.type === "fact.spec")) {
    if (RESERVED_FACTS.has(w.concept))
      fail4("Fact concept is reserved by the semantic transport protocol: " + w.concept);
    nonempty(w.concept, "Fact concept");
    if (/\s/u.test(w.concept) || facts.has(w.concept) || !["state", "derived", "receipt"].includes(w.mode))
      fail4("Invalid or duplicate fact specification " + w.concept);
    const slots = {};
    for (const s of own("fact.slot", "fact", id(w))) {
      role(s.role);
      if (s.role === "polarity" || slots[s.role])
        fail4("Duplicate or reserved fact slot " + s.role);
      if (!types.has(s.datatype))
        fail4("Unknown datatype " + s.datatype);
      slots[s.role] = { datatype: s.datatype, required: s.required, ...s.description ? { description: s.description } : {} };
    }
    const keys = ordered(own("fact.key", "fact", id(w)), "fact " + id(w)).map((k) => {
      role(k.role);
      if (!slots[k.role])
        fail4("Fact key must have a declared slot " + k.role);
      return k.role;
    });
    if (new Set(keys).size !== keys.length)
      fail4("Repeated fact key");
    if (w.mode === "state" && !keys.length)
      fail4("A mutable state fact needs a key");
    const definition = { id: id(w), concept: w.concept, mode: w.mode, keys, slots, ...w.description ? { description: w.description } : {} };
    facts.set(w.concept, definition);
    factsById.set(id(w), definition);
  }
  for (const w of wires.filter((w2) => w2.type === "tool.spec")) {
    let port = function(p, input) {
      identifier(p.name, "Port name");
      if (["__proto__", "prototype", "constructor"].includes(p.name))
        fail4("Reserved tool port name " + p.name + "; declare a canonical port and map the external name in the binding");
      if (ports.has(p.name) || !isVar(p.variable) || !types.has(p.datatype))
        fail4("Invalid or duplicate parameter/output at @" + id(p));
      ports.add(p.name);
      const name = p.variable.$var, targetSet = input ? inputVariables : outputVariables;
      if (variableTypes.has(name))
        fail4("Port variables must have one declaration: ?" + name);
      targetSet.add(name);
      variableTypes.set(name, [p.datatype]);
      if (Object.hasOwn(p, "default") && (!matchesDatatype(p.default, p.datatype, types) || p.required))
        fail4("A default needs an optional parameter of matching type");
      if (!input && p.scope !== void 0 && !["call", "row"].includes(p.scope))
        fail4("Output scope must be call or row");
      return { name: p.name, variable: name, datatype: p.datatype, ...input ? { required: p.required } : { scope: p.scope ?? "call" }, ...Object.hasOwn(p, "default") ? { default: p.default } : {}, ...p.description ? { description: p.description } : {} };
    }, checkVariableTypes = function(patterns) {
      const constraints = new Map([...variableTypes].map(([name, uses]) => [name, [...uses]]));
      for (const p of patterns) {
        const rowConstraints = /* @__PURE__ */ new Map();
        for (const [key, value] of Object.entries(p))
          if (isVar(value) && variableTypes.has(value.$var)) {
            const datatype = ["concept", "polarity"].includes(key) ? "string" : typeof p.concept === "string" ? facts.get(p.concept)?.slots[key]?.datatype : null;
            if (datatype) {
              const target2 = rowVariables.has(value.$var) ? rowConstraints : constraints;
              if (!target2.has(value.$var))
                target2.set(value.$var, [...variableTypes.get(value.$var)]);
              target2.get(value.$var).push(datatype);
            }
          }
        for (const [name, uses] of rowConstraints)
          if (!typesCompatible(uses, types))
            fail4("Incompatible datatype uses for ?" + name + " in " + w.name);
      }
      for (const [name, uses] of constraints)
        if (!typesCompatible(uses, types))
          fail4("Incompatible datatype uses for ?" + name + " in " + w.name);
    };
    nonempty(w.name, "Tool name");
    identifier(w.handler, "Tool handler");
    if (/\s/u.test(w.name) || toolNames.has(w.name) || !["pure", "read", "write"].includes(w.kind))
      fail4("Invalid or duplicate tool " + w.name);
    toolNames.add(w.name);
    if (!Number.isFinite(w.cost) || w.cost < 0 || !Number.isSafeInteger(w.retries) || w.retries < 0)
      fail4("Invalid tool cost or retries");
    const ports = /* @__PURE__ */ new Set(), inputVariables = /* @__PURE__ */ new Set(), outputVariables = /* @__PURE__ */ new Set(), localVariables = /* @__PURE__ */ new Set(), variableTypes = /* @__PURE__ */ new Map();
    const params = own("tool.param", "tool", id(w)).map((p) => port(p, true)), outputs = own("tool.output", "tool", id(w)).map((p) => port(p, false));
    const locals = own("tool.local", "tool", id(w)).map((local) => {
      if (!isVar(local.variable) || !types.has(local.datatype) || variableTypes.has(local.variable.$var))
        fail4("Invalid or duplicate tool local");
      const name = local.variable.$var;
      localVariables.add(name);
      variableTypes.set(name, [local.datatype]);
      return { variable: name, datatype: local.datatype, ...local.description ? { description: local.description } : {} };
    });
    const needs = ordered(own("tool.need", "tool", id(w)), "tool " + id(w)).map((n) => pattern(n.pattern)), provides = own("tool.provide", "tool", id(w)).map((p) => pattern(p.pattern));
    const needVariables = variables2(needs);
    for (const name of needVariables) {
      if (outputVariables.has(name))
        fail4("Output variable cannot occur in preconditions: ?" + name);
      if (!inputVariables.has(name) && !localVariables.has(name))
        fail4("Precondition variable needs an explicit tool.local: ?" + name);
    }
    for (const name of localVariables)
      if (!needVariables.has(name))
        fail4("Unused precondition local ?" + name);
    const available = /* @__PURE__ */ new Set([...inputVariables, ...outputVariables, ...localVariables]);
    for (const name of variables2(provides))
      if (!available.has(name))
        fail4("Unbound promised variable ?" + name + " in " + w.name);
    const bindable = /* @__PURE__ */ new Set([...variables2(needs), ...variables2(provides)]);
    for (const p of params)
      if (provides.length && p.required && !bindable.has(p.variable))
        fail4("Input parameter ?" + p.variable + " has no goal or precondition binding");
    const outcomes = /* @__PURE__ */ new Map();
    for (const o of own("tool.outcome", "tool", id(w))) {
      identifier(o.name, "Outcome name");
      if (outcomes.has(o.name) || !["continue", "retry", "disable", "reconcile", "stop"].includes(o.action) || !["none", "yes", "unknown"].includes(o.applied))
        fail4("Invalid outcome " + o.name);
      if (o.applied === "unknown" && o.action !== "reconcile" && o.action !== "stop")
        fail4("Unknown effects must reconcile or stop");
      if (o.action === "retry" && o.applied !== "none")
        fail4("Automatic retry requires confirmed no effect");
      const observe = own("tool.observe", "outcome", id(o)).map((x2) => ({ pattern: pattern(x2.pattern, { wildcard: true }), required: x2.required })), invalidate = own("tool.invalidate", "outcome", id(o)).map((x2) => pattern(x2.pattern));
      for (const name of variables2([...observe.map((x2) => x2.pattern), ...invalidate]))
        if (!available.has(name))
          fail4("Undeclared observed variable ?" + name + " in " + w.name);
      for (const name of variables2(invalidate))
        if (!inputVariables.has(name))
          fail4("Invalidation must be bound by call inputs: ?" + name);
      outcomes.set(o.name, { id: id(o), name: o.name, action: o.action, applied: o.applied, observe, invalidate, ...o.description ? { description: o.description } : {} });
    }
    if (!outcomes.size)
      fail4("Tool " + w.name + " must declare its possible outcomes");
    const rec = own("tool.reconcile", "tool", id(w));
    if (rec.length > 1)
      fail4("Duplicate reconciliation adapter");
    const argv = ordered(own("tool.argv", "tool", id(w)), "argv " + id(w)).map((a) => {
      if (isRef(a.value) || Array.isArray(a.value) || !isVar(a.value) && !["string", "number", "boolean"].includes(typeof a.value))
        fail4("Invalid argv token");
      for (const name of variables2(a.value))
        if (!inputVariables.has(name))
          fail4("argv variable must be an input parameter");
      return clone(a.value);
    });
    if (argv.length && !w.executable)
      fail4("argv requires a declared executable");
    if (w.executable !== void 0)
      nonempty(w.executable, "Executable");
    const allPatterns = [...needs, ...provides, ...[...outcomes.values()].flatMap((outcome) => [...outcome.observe.map((spec) => spec.pattern), ...outcome.invalidate])], semanticVariables = variables2([allPatterns, argv]);
    for (const param of params)
      if (!param.required && !Object.hasOwn(param, "default") && semanticVariables.has(param.variable))
        fail4("Optional semantic input requires an explicit default: ?" + param.variable);
    for (const output of outputs)
      if (![...outcomes.values()].some((outcome) => outcome.observe.some((spec) => variables2(spec.pattern).has(output.variable))))
        fail4("Output variable has no declared observation binding: ?" + output.variable);
    const rowVariables = new Set(outputs.filter((output) => output.scope === "row").map((output) => output.variable));
    checkVariableTypes(needs);
    for (const promised of provides)
      checkVariableTypes([...needs, promised]);
    for (const outcome of outcomes.values()) {
      const required = [...needs, ...outcome.invalidate, ...outcome.observe.filter((spec) => spec.required).map((spec) => spec.pattern)];
      checkVariableTypes(required);
      for (const spec of outcome.observe.filter((spec2) => !spec2.required))
        checkVariableTypes([...required, spec.pattern]);
    }
    const tool = { id: id(w), name: w.name, handler: w.handler, kind: w.kind, cost: w.cost, retries: w.retries, idempotent: w.idempotent, params, outputs, locals, types, needs, provides, outcomes, argv, ...w.executable ? { executable: w.executable } : {}, ...w.description ? { description: w.description } : {}, ...rec.length ? { reconcile: { tool: rec[0].using.$ref, port: rec[0].port, ...rec[0].receipt ? { receipt: pattern(rec[0].receipt) } : {} } } : {} };
    tools.push(tool);
    toolById.set(tool.id, tool);
  }
  for (const tool of tools)
    if (tool.reconcile) {
      const other = toolById.get(tool.reconcile.tool);
      if (!other || !other.params.some((p) => p.name === tool.reconcile.port))
        fail4("Invalid reconciliation tool or operation port for " + tool.name);
      if (other.kind === "write")
        fail4("Reconciliation must not be a write tool");
      for (const name of variables2(tool.reconcile.receipt)) {
        const param = other.params.find((p) => p.variable === name);
        if (!param)
          fail4("Reconciliation receipt must be bound by reconciler inputs: ?" + name);
        if (!param.required && !Object.hasOwn(param, "default"))
          fail4("Optional reconciliation receipt input requires an explicit default: ?" + name);
        const constraints = [param.datatype];
        for (const [role2, value] of Object.entries(tool.reconcile.receipt))
          if (isVar(value) && value.$var === name) {
            const datatype = ["concept", "polarity"].includes(role2) ? "string" : facts.get(tool.reconcile.receipt.concept)?.slots[role2]?.datatype;
            if (datatype)
              constraints.push(datatype);
          }
        if (!typesCompatible(constraints, types))
          fail4("Incompatible datatype in reconciliation receipt for ?" + name);
      }
    }
  for (const w of wires.filter((w2) => w2.type === "goal.intent")) {
    nonempty(w.concept, "Intent concept");
    if (intents.has(w.concept))
      fail4("Duplicate goal intent " + w.concept);
    const wants = ordered(own("goal.want", "intent", id(w)), "intent " + id(w)).map((p) => pattern(p.pattern));
    if (!wants.length)
      fail4("Intent has no desired facts");
    for (const variable of variables2(wants))
      if (!semanticGoalSchema.order.includes(variable))
        fail4("Intent variable must name a semantic-goal role: ?" + variable);
    intents.set(w.concept, { id: id(w), concept: w.concept, wants, ...w.description ? { description: w.description } : {} });
  }
  for (const w of wires.filter((w2) => w2.type === "query.binding")) {
    nonempty(w.concept, "Query concept");
    role(w.role);
    if (queryBindings.has(w.concept))
      fail4("Duplicate query binding " + w.concept);
    queryBindings.set(w.concept, w.role);
  }
  const queryRoles = /* @__PURE__ */ new Map();
  for (const w of wires.filter((w2) => w2.type === "query.role")) {
    const definition = facts.get(w.concept);
    if (!definition || !Object.hasOwn(patternSlots, w.semantic) || ["concept", "polarity"].includes(w.semantic) || !definition.slots[w.field])
      fail4("Invalid query role projection");
    const key = w.concept + "|" + w.semantic;
    if (queryRoles.has(key))
      fail4("Duplicate query role projection " + key);
    queryRoles.set(key, w.field);
  }
  for (const [concept, field] of queryBindings)
    if (facts.has(concept) && !facts.get(concept).slots[field])
      fail4("Query binding names an undeclared fact field: " + concept + "." + field);
  const catalog = { tools, toolById, intents, queryBindings, queryRoles, facts, types, source };
  catalog.rules = compileRules(wires, { catalog, pattern, ordered, own, target });
  catalog.policies = compilePolicies(wires, { catalog, pattern });
  catalog.transitions = compileTransitions(wires, { catalog, pattern });
  compileSearch(wires, { catalog, pattern });
  for (const w of wires) {
    if (w.type.startsWith("tool.") && w.type !== "tool.spec" && Object.hasOwn(w, "tool") && !toolById.has(w.tool.$ref))
      fail4("Unknown tool owner at @" + id(w));
    if (["tool.observe", "tool.invalidate"].includes(w.type))
      target(w.outcome, "tool.outcome", "Outcome owner");
    if (["fact.key", "fact.slot"].includes(w.type) && !factsById.has(w.fact.$ref))
      fail4("Unknown fact owner");
    if (w.type === "goal.want")
      target(w.intent, "goal.intent", "Intent owner");
    if (["sg.pattern", "kb.pattern"].includes(w.type) && !used.has(id(w)))
      fail4("Unused pattern @" + id(w));
  }
  for (const w of wires.filter((w2) => ["sg.pattern", "kb.pattern"].includes(w2.type)))
    if (!isVar(w.concept))
      validateFact({ ...fields(w), polarity: "positive" }, catalog, { variablesAllowed: true, partial: true });
  return catalog;
}

// lib/native-facts.mjs
var shape7 = (fields2) => ({ open: false, fields: Object.fromEntries(Object.entries(fields2).map(([key, type]) => [key, { type: type.replace(/\?$/, ""), required: !type.endsWith("?") }])) });
var nativeSchemas = {
  "kb.fact": { open: true, fields: { concept: { type: "string", required: true }, polarity: { type: "string", required: false } } },
  "kb.observation": shape7({ operation: "string", tool: "string", outcome: "string" }),
  "kb.evidence": shape7({ fact: "ref", observedAt: "number", source: "string" }),
  "kb.page": shape7({ source: "string", snapshot: "string", scope: "ref", cursor: "string", nextCursor: "string?", complete: "boolean", count: "number", observedAt: "number?" })
};
var ref = (id2) => ({ $ref: id2 });
function requiresNative(facts) {
  return facts.some((f) => Object.keys(f).some((key) => !semanticGoalSchema.order.includes(key)));
}
function projectSemanticInfo(fact, catalog) {
  const projected = {};
  for (const [key, value] of Object.entries(fact)) {
    const target = ["concept", "polarity"].includes(key) ? key : catalog.queryRoles.get(fact.concept + "|" + key) ?? key;
    if (Object.hasOwn(projected, target) && stableKey(projected[target]) !== stableKey(value))
      throw Error("Conflicting semantic info projections for " + target);
    projected[target] = value;
  }
  return projected;
}
function projectSemanticContext(context, catalog) {
  const entries = context.entries.map((entry) => ({ ...entry, fact: projectSemanticInfo(entry.fact, catalog) }));
  return { ...context, entries, facts: entries.map((entry) => entry.fact) };
}
function build(facts, { envelope, coverage, catalog, metadata } = {}) {
  const rows = [], writer = createValueWriter("native_value");
  if (envelope)
    rows.push({ id: ref("observation"), type: "kb.observation", ...envelope });
  const lower = (value) => value === null || isData(value) ? writer.write(value) : value;
  for (const [index, raw] of facts.entries()) {
    const fact = normalizeFact(raw);
    if (catalog)
      validateFact(fact, catalog);
    if (!isGround(fact) || Object.values(fact).some(isRef))
      throw Error("Native facts must be ground");
    const id2 = "fact_" + (index + 1);
    rows.push({ id: ref(id2), type: "kb.fact", ...Object.fromEntries(Object.entries(fact).map(([k, v]) => [k, lower(v)])) });
    if (metadata?.[index]?.observedAt != null)
      rows.push({ id: ref("evidence_" + (index + 1)), type: "kb.evidence", fact: ref(id2), observedAt: metadata[index].observedAt, source: metadata[index].source });
  }
  if (coverage)
    rows.push({ id: ref("page"), type: "kb.page", source: coverage.source, snapshot: coverage.snapshot, scope: writer.write(Object.fromEntries(Object.entries(normalizeFact(coverage.scope)).map(([k, v]) => [k, unboxData(v)]))), cursor: coverage.cursor ?? "start", complete: coverage.complete, count: coverage.count ?? facts.length, ...coverage.nextCursor != null ? { nextCursor: coverage.nextCursor } : {}, ...coverage.observedAt !== void 0 ? { observedAt: coverage.observedAt } : {} });
  return serializeCircuit(rows) + emitSemantic(writer.wires);
}
function makeNativeObservation({ operation, tool, outcome, facts = [], coverage, catalog }) {
  for (const x2 of [operation, tool, outcome])
    if (typeof x2 !== "string" || !x2.length || /\s/u.test(x2))
      throw Error("Invalid native observation envelope");
  return build(facts, { envelope: { operation, tool, outcome }, coverage, catalog });
}
var serializeNativeFacts = (facts, options = {}) => build(facts, options);
function decode(text2, { catalog, operation, tool, observation = false } = {}) {
  const wires = parseSop(text2).wires, root = wires[0], byId = new Map(wires.map((w) => [w.id.$ref, w]));
  if (observation && (root?.type !== "kb.observation" || operation !== void 0 && root.operation !== operation || tool !== void 0 && root.tool !== tool))
    throw Error("Native observation identity mismatch");
  const carriers = wires.filter((w) => w.type.startsWith("semantic-goal.")), meta = wires.filter((w) => !w.type.startsWith("semantic-goal."));
  const errors = validateWires(meta, nativeSchemas);
  if (errors.length)
    throw Error(errors.join("; "));
  if (carriers.length) {
    const checked2 = checkSemanticGoal(emitSemantic(carriers), { mode: "context" });
    if (!checked2.ok)
      throw Error("Invalid native literal carriers");
  }
  const used = /* @__PURE__ */ new Set(), entries = [], metadata = /* @__PURE__ */ new Map();
  let coverage = null;
  function literal(v) {
    if (isVar(v) || Array.isArray(v))
      throw Error("Native fields require one ground value");
    if (!isRef(v))
      return v;
    const d = decodeValueReference(v, byId, { used });
    if (!d.handled)
      throw Error("Native reference must name a literal value");
    return d.value;
  }
  for (const row of meta) {
    if (row === root && observation)
      continue;
    if (row.type === "kb.fact") {
      const fact = normalizeFact(Object.fromEntries(Object.entries(row).filter(([key]) => !["id", "type"].includes(key)).map(([key, value]) => [key, literal(value)])));
      if (catalog)
        validateFact(fact, catalog);
      entries.push({ id: row.id.$ref, fact });
    } else if (row.type === "kb.evidence" && !observation) {
      if (metadata.has(row.fact.$ref) || !Number.isFinite(row.observedAt) || row.observedAt < 0 || !row.source)
        throw Error("Invalid native evidence");
      metadata.set(row.fact.$ref, { observedAt: row.observedAt, source: row.source });
    } else if (row.type === "kb.page" && observation && !coverage) {
      const scope = normalizeFact(unboxData(literal(row.scope)));
      if (catalog)
        validateFact(scope, catalog, { partial: true });
      if (!Number.isSafeInteger(row.count) || row.count < 0 || !row.snapshot || !row.source || !row.cursor || row.complete && row.nextCursor !== void 0 || !row.complete && !row.nextCursor)
        throw Error("Invalid native page");
      coverage = { scope, source: row.source, snapshot: row.snapshot, cursor: row.cursor, nextCursor: row.nextCursor ?? null, complete: row.complete, count: row.count, ...row.observedAt !== void 0 ? { observedAt: row.observedAt } : {} };
    } else
      throw Error("Native context/observation contains an unexpected wire " + row.type);
  }
  for (const id2 of metadata.keys())
    if (!entries.some((entry) => entry.id === id2))
      throw Error("Native evidence must refer to a fact");
  if (carriers.some((w) => !used.has(w.id.$ref)))
    throw Error("Unbound native literal carrier");
  return { facts: entries.map((e) => e.fact), entries: entries.map((e) => ({ ...e, ...metadata.get(e.id) ?? { source: "context", observedAt: null } })), ...observation ? { operation: root.operation, tool: root.tool, outcome: root.outcome, coverage, root, wires, source: text2 } : {} };
}
var parseNativeFacts = (text2, options = {}) => decode(text2, options);
var parseNativeObservation = (text2, options = {}) => decode(text2, { ...options, observation: true });
function isNativeObservation(text2) {
  return /^\s*@[A-Za-z_][\w.-]*\s+kb\.observation(?:\s|$)/u.test(text2);
}

// knowledge/knowledge-package.mjs
var shape8 = (fields2) => ({ open: false, fields: Object.fromEntries(Object.entries(fields2).map(([name, type]) => [name, { type: type.replace(/\?$/, ""), required: !type.endsWith("?") }])) });
var packageSchemas = {
  "knowledge.package": shape8({ name: "string", version: "string", catalog: "string", policy: "string", description: "string?" }),
  "knowledge.source": shape8({ name: "string", uri: "string", license: "string" }),
  "knowledge.dataset": shape8({ source: "ref", path: "string", format: "string", mapping: "ref?", observedAt: "number?", delimiter: "string?" }),
  "knowledge.mapping": shape8({ concept: "string" }),
  "knowledge.field": shape8({ mapping: "ref", column: "string", role: "string", datatype: "string", trim: "boolean?" }),
  "knowledge.constant": shape8({ mapping: "ref", role: "string", value: "term" }),
  "knowledge.value": shape8({ mapping: "ref", role: "string", from: "string", to: "term" }),
  "knowledge.check": shape8({ name: "string", pattern: "ref", min: "number", max: "number?" }),
  "kb.pattern": { open: true, fields: { concept: { type: "string", required: true }, polarity: { type: "term", required: false } } }
};
var knowledgeReportSchemas = {
  "knowledge.report": shape8({ command: "string", status: "string", name: "string?", version: "string?", facts: "number?", datasets: "number?", warnings: "number?", snapshot: "string?", previousSnapshot: "string?", generation: "number?", imported: "number?", policy: "string?", digest: "string?", error: "string?", detail: "string?" }),
  "knowledge.count": shape8({ report: "ref", kind: "string", count: "number" }),
  "knowledge.decision": shape8({ report: "ref", index: "number", identity: "string", kind: "string", reason: "string" }),
  "knowledge.notice": shape8({ report: "ref", code: "string", message: "string" }),
  "knowledge.check-result": shape8({ report: "ref", name: "string", status: "string", min: "number", max: "number?", count: "number", complete: "boolean", examined: "number", pages: "number", snapshot: "string?", detail: "string?" })
};
var defaultKnowledgeLimits = Object.freeze({ maxFacts: 1e4, maxBytes: 16 * 1024 * 1024, maxDatasets: 100, maxChecks: 100, maxColumns: 1e3 });
var scalarTypes = /* @__PURE__ */ new Set(["string", "integer", "number", "boolean"]);
var scalar = (value) => ["string", "boolean"].includes(typeof value) || typeof value === "number" && Number.isFinite(value);
var fail5 = (message) => {
  throw new TypeError(message);
};
var text = (value, label) => {
  if (typeof value !== "string" || !value.trim()) fail5(label + " must be a nonempty string");
  return value;
};
var primitive = (value, label) => {
  if (!scalar(value)) fail5(label + " must be one literal scalar");
  return value;
};
var wireFields = (row) => Object.fromEntries(Object.entries(row).filter(([key]) => key !== "id" && key !== "type"));
var ref2 = (name) => ({ $ref: name });
function knowledgeLimits(overrides = {}) {
  const result = { ...defaultKnowledgeLimits };
  for (const [name, value] of Object.entries(overrides)) {
    if (!Object.hasOwn(result, name) || !Number.isSafeInteger(value) || value < 1) fail5("Invalid knowledge limit " + name);
    result[name] = value;
  }
  return result;
}
function packageRelativePath(value) {
  text(value, "Package path");
  if (value.includes("\\") || value.includes("\0") || value.startsWith("/") || /^[A-Za-z]:/.test(value) || value.split("/").some((part) => !part || part === "." || part === "..")) fail5("Package paths must be confined relative paths: " + value);
  return value;
}
function parseKnowledgePackage(source, { catalog, limits: overrides } = {}) {
  const limits = knowledgeLimits(overrides);
  if (typeof source !== "string" || new TextEncoder().encode(source).length > limits.maxBytes) fail5("Knowledge manifest byte budget exceeded");
  const wires = parseSop(source).wires;
  const errors = validateWires(wires, packageSchemas, { allowVariables: true });
  for (const row of wires) for (const [key, value] of Object.entries(row)) {
    if (Array.isArray(value)) errors.push("@" + row.id.$ref + ": repeated " + key);
    if (isVar(value) && row.type !== "kb.pattern") errors.push("@" + row.id.$ref + ": variable in authoring metadata");
  }
  if (errors.length) fail5(errors.join("; "));
  const packages = wires.filter((row) => row.type === "knowledge.package");
  if (packages.length !== 1) fail5("A package must declare exactly one knowledge.package");
  const root = packages[0];
  for (const name of ["name", "version"]) text(root[name], "Package " + name);
  packageRelativePath(root.catalog);
  if (!["reject-conflict", "same-source-newer"].includes(root.policy)) fail5("Unsupported import policy " + root.policy);
  const byId = new Map(wires.map((row) => [row.id.$ref, row]));
  function target(reference2, type) {
    const found = byId.get(reference2?.$ref);
    if (found?.type !== type) fail5("Reference must identify " + type);
    return found;
  }
  const sources = /* @__PURE__ */ new Map(), sourceNames = /* @__PURE__ */ new Set();
  for (const row of wires.filter((row2) => row2.type === "knowledge.source")) {
    for (const name of ["name", "uri", "license"]) text(row[name], "Source " + name);
    if (sourceNames.has(row.name)) fail5("Duplicate source name " + row.name);
    sourceNames.add(row.name);
    sources.set(row.id.$ref, row);
  }
  const mappings = /* @__PURE__ */ new Map();
  for (const row of wires.filter((row2) => row2.type === "knowledge.mapping")) {
    text(row.concept, "Mapping concept");
    if (catalog && !catalog.facts.has(row.concept)) fail5("Mapping uses undeclared concept " + row.concept);
    mappings.set(row.id.$ref, { ...row, fields: [], constants: [], values: /* @__PURE__ */ new Map() });
  }
  const ownRoles = new Map([...mappings.keys()].map((key) => [key, /* @__PURE__ */ new Set()]));
  for (const row of wires.filter((row2) => ["knowledge.field", "knowledge.constant"].includes(row2.type))) {
    const owner = target(row.mapping, "knowledge.mapping"), mapping = mappings.get(owner.id.$ref);
    text(row.role, "Mapped role");
    if (["concept", "id", "type", "__proto__", "constructor", "prototype"].includes(row.role)) fail5("Invalid mapped role " + row.role);
    if (ownRoles.get(owner.id.$ref).has(row.role)) fail5("Duplicate mapped role " + row.role);
    ownRoles.get(owner.id.$ref).add(row.role);
    if (catalog && row.role !== "polarity" && !catalog.facts.get(owner.concept).slots[row.role]) fail5("Mapping uses undeclared role " + row.role);
    if (row.type === "knowledge.field") {
      text(row.column, "CSV column");
      if (!scalarTypes.has(row.datatype)) fail5("Unsupported CSV datatype " + row.datatype);
      mapping.fields.push(row);
    } else {
      primitive(row.value, "Mapping constant");
      mapping.constants.push(row);
    }
  }
  for (const row of wires.filter((row2) => row2.type === "knowledge.value")) {
    const owner = target(row.mapping, "knowledge.mapping"), mapping = mappings.get(owner.id.$ref);
    const field = mapping.fields.find((field2) => field2.role === row.role);
    if (!field) fail5("Value mapping must refer to a mapped field " + row.role);
    primitive(row.to, "Canonical mapped value");
    if (!matchesDatatype(row.to, field.datatype)) fail5("Mapped value has incompatible datatype for " + row.role);
    if (!mapping.values.has(row.role)) mapping.values.set(row.role, /* @__PURE__ */ new Map());
    const values = mapping.values.get(row.role);
    if (values.has(row.from)) fail5("Duplicate source value mapping for " + row.role);
    values.set(row.from, row.to);
  }
  if (catalog) for (const mapping of mappings.values()) {
    const candidate = { concept: mapping.concept };
    for (const field of mapping.fields) candidate[field.role] = { $var: field.role };
    for (const constant of mapping.constants) candidate[constant.role] = constant.value;
    validateFact(candidate, catalog, { variablesAllowed: true });
  }
  const datasets = [], paths = /* @__PURE__ */ new Set();
  for (const row of wires.filter((row2) => row2.type === "knowledge.dataset")) {
    const source2 = target(row.source, "knowledge.source");
    packageRelativePath(row.path);
    if (paths.has(row.path) || row.path === root.catalog) fail5("Repeated or reserved dataset path " + row.path);
    paths.add(row.path);
    if (!["sop", "csv"].includes(row.format)) fail5("Unsupported dataset format " + row.format);
    if (row.observedAt !== void 0 && (!Number.isFinite(row.observedAt) || row.observedAt < 0)) fail5("Invalid dataset observation time");
    if (row.format === "csv") {
      const mapping = mappings.get(target(row.mapping, "knowledge.mapping").id.$ref);
      const delimiter = row.delimiter ?? ",";
      if (delimiter.length !== 1 || ['"', "\r", "\n"].includes(delimiter)) fail5("CSV delimiter must be one non-quote, non-newline character");
      if (!mapping.fields.length && !mapping.constants.length) fail5("CSV mapping cannot be empty");
      datasets.push({ ...row, source: source2, mapping, delimiter });
    } else {
      if (row.mapping !== void 0 || row.delimiter !== void 0) fail5("SOP datasets cannot declare CSV mapping/delimiter");
      datasets.push({ ...row, source: source2 });
    }
  }
  if (!datasets.length || datasets.length > limits.maxDatasets) fail5("Dataset count must be between 1 and " + limits.maxDatasets);
  const checks = [], usedPatterns = /* @__PURE__ */ new Set(), checkNames = /* @__PURE__ */ new Set();
  for (const row of wires.filter((row2) => row2.type === "knowledge.check")) {
    text(row.name, "Check name");
    if (checkNames.has(row.name)) fail5("Duplicate check name " + row.name);
    checkNames.add(row.name);
    if (!Number.isSafeInteger(row.min) || row.min < 0 || row.max !== void 0 && (!Number.isSafeInteger(row.max) || row.max < row.min)) fail5("Invalid check count bounds");
    const patternRow = target(row.pattern, "kb.pattern"), pattern = normalizeFact(wireFields(patternRow));
    if (Object.values(pattern).some(isRef)) fail5("Check patterns use variables or scalars, not references");
    if (catalog) validateFact(pattern, catalog, { partial: true, variablesAllowed: true });
    checks.push({ ...row, pattern });
    usedPatterns.add(patternRow.id.$ref);
  }
  if (!checks.length || checks.length > limits.maxChecks) fail5("Package needs 1.." + limits.maxChecks + " knowledge.check declarations");
  for (const row of wires.filter((row2) => row2.type === "kb.pattern")) if (!usedPatterns.has(row.id.$ref)) fail5("Unreferenced check pattern " + row.id.$ref);
  return { ...root, sources, mappings, datasets, checks, wires, limits };
}
function parseCsv(source, { delimiter = ",", maxRows = 1e4, maxColumns = 1e3 } = {}) {
  if (typeof source !== "string") fail5("CSV source must be text");
  if (delimiter.length !== 1 || ['"', "\r", "\n"].includes(delimiter)) fail5("Invalid CSV delimiter");
  if (!Number.isSafeInteger(maxRows) || maxRows < 0 || !Number.isSafeInteger(maxColumns) || maxColumns < 1) fail5("Invalid CSV limits");
  const input = source.replace(/^\uFEFF/, ""), rows = [];
  let row = [], field = "", quoted = false, closedQuote = false, fieldStarted = false, touched = false;
  function appendField() {
    row.push(field);
    field = "";
    fieldStarted = false;
    closedQuote = false;
    if (row.length > maxColumns) fail5("CSV column budget exceeded");
  }
  function appendRow() {
    appendField();
    rows.push(row);
    row = [];
    touched = false;
    if (rows.length > maxRows + 1) fail5("CSV row budget exceeded");
  }
  for (let i2 = 0; i2 < input.length; i2++) {
    const c = input[i2];
    if (quoted) {
      if (c === '"') {
        if (input[i2 + 1] === '"') {
          field += '"';
          i2++;
        } else {
          quoted = false;
          closedQuote = true;
        }
      } else field += c;
      touched = true;
      continue;
    }
    if (c === delimiter) {
      appendField();
      touched = true;
      continue;
    }
    if (c === "\r" || c === "\n") {
      if (c === "\r" && input[i2 + 1] === "\n") i2++;
      appendRow();
      continue;
    }
    if (closedQuote) fail5("Characters after a closed CSV quote");
    if (c === '"') {
      if (fieldStarted) fail5("Unexpected quote in CSV field");
      quoted = true;
      fieldStarted = true;
      touched = true;
      continue;
    }
    field += c;
    fieldStarted = true;
    touched = true;
  }
  if (quoted) fail5("Unclosed CSV quoted field");
  if (touched || fieldStarted || row.length) appendRow();
  if (!rows.length) fail5("CSV requires a header row");
  const [header, ...values] = rows;
  if (header.some((value) => !value) || new Set(header).size !== header.length) fail5("CSV header names must be nonempty and unique");
  for (const [index, value] of values.entries()) if (value.length !== header.length) fail5("CSV row " + (index + 2) + " has a different column count");
  return { header, rows: values };
}
function convertScalar(value, datatype) {
  if (datatype === "string") return value;
  if (datatype === "boolean") {
    if (value === "true") return true;
    if (value === "false") return false;
    fail5("Boolean requires true or false, or an explicit knowledge.value mapping");
  }
  if (datatype === "integer") {
    if (!/^[+-]?\d+$/.test(value) || !Number.isSafeInteger(Number(value))) fail5("Integer requires a safe, complete decimal integer");
    return Number(value);
  }
  if (datatype === "number") {
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(value) || !Number.isFinite(Number(value))) fail5("Number requires a finite, complete decimal number");
    return Number(value);
  }
  fail5("Unsupported scalar conversion");
}
function convertKnowledgeDataset(dataset, source, { catalog, remainingFacts = 1e4, maxColumns = 1e3 } = {}) {
  const entries = [];
  const append = (entry) => {
    validateFact(entry.fact, catalog);
    if (!isGround(entry.fact)) fail5("Imported facts must be ground");
    if (catalog.facts.get(entry.fact.concept).mode === "derived") fail5("Imported assertions cannot bypass a derived concept: " + entry.fact.concept);
    entries.push(entry);
    if (entries.length > remainingFacts) fail5("Knowledge package fact budget exceeded");
  };
  if (dataset.format === "sop") {
    const parsed = parseNativeFacts(source, { catalog });
    const evidenceIds = new Set(parseSop(source).wires.filter((row) => row.type === "kb.evidence").map((row) => row.fact.$ref));
    for (const entry of parsed.entries) {
      if (evidenceIds.has(entry.id) && entry.source !== dataset.source.name) fail5("Fact evidence source disagrees with declared dataset source");
      append({ fact: entry.fact, source: dataset.source.name, observedAt: evidenceIds.has(entry.id) ? entry.observedAt : dataset.observedAt ?? null });
    }
  } else {
    const table = parseCsv(source, { delimiter: dataset.delimiter, maxRows: remainingFacts, maxColumns });
    const offsets = new Map(table.header.map((name, index) => [name, index])), mapping = dataset.mapping;
    for (const field of mapping.fields) if (!offsets.has(field.column)) fail5("Missing CSV column " + field.column);
    for (const [rowIndex, row] of table.rows.entries()) {
      const fact = { concept: mapping.concept };
      for (const item of mapping.constants) fact[item.role] = item.value;
      for (const field of mapping.fields) {
        let value = row[offsets.get(field.column)];
        if (field.trim) value = value.trim();
        const table2 = mapping.values.get(field.role);
        try {
          if (table2) {
            if (!table2.has(value)) fail5("Unmapped source value " + value + " for " + field.role);
            fact[field.role] = table2.get(value);
          } else fact[field.role] = convertScalar(value, field.datatype);
        } catch (error2) {
          fail5(dataset.path + ": row " + (rowIndex + 2) + ", " + field.column + ": " + error2.message);
        }
      }
      append({ fact: normalizeFact(fact), source: dataset.source.name, observedAt: dataset.observedAt ?? null });
    }
  }
  return entries;
}
function prepareKnowledgePackage({ manifestText, catalogText, datasets, limits: overrides } = {}) {
  const limits = knowledgeLimits(overrides), encoder = new TextEncoder();
  if (typeof manifestText !== "string" || typeof catalogText !== "string") fail5("Manifest and catalog must be SOP text");
  let bytes = encoder.encode(manifestText).length + encoder.encode(catalogText).length;
  if (bytes > limits.maxBytes) fail5("Knowledge package byte budget exceeded");
  const catalog = loadCatalog(catalogText);
  const manifest = parseKnowledgePackage(manifestText, { catalog, limits }), entries = [], notices = [];
  const datasetTexts = datasets instanceof Map ? datasets : new Map(Object.entries(datasets ?? {}));
  for (const dataset of manifest.datasets) {
    if (!datasetTexts.has(dataset.path)) fail5("Missing dataset content " + dataset.path);
    const source = datasetTexts.get(dataset.path);
    if (typeof source !== "string") fail5("Dataset source must be text");
    bytes += encoder.encode(source).length;
    if (bytes > limits.maxBytes) fail5("Knowledge package byte budget exceeded");
    entries.push(...convertKnowledgeDataset(dataset, source, { catalog, remainingFacts: limits.maxFacts - entries.length, maxColumns: limits.maxColumns }));
  }
  if (bytes > limits.maxBytes) fail5("Knowledge package byte budget exceeded");
  if (!entries.length) fail5("Knowledge package must contain at least one assertion");
  const unknownTime = entries.filter((entry) => entry.observedAt === null).length;
  if (unknownTime) notices.push({ code: "unknown_observation_time", message: unknownTime + " assertions have unknown observation time; recent-data requests may reject them." });
  const consumers = new Set(manifest.checks.map((check) => check.pattern.concept));
  const catalogRows = parseSop(catalogText).wires, byId = new Map(catalogRows.map((row) => [row.id.$ref, row]));
  for (const row of catalogRows) {
    if (["tool.need", "rule.when", "goal.want"].includes(row.type)) {
      const pattern = byId.get(row.pattern.$ref);
      if (typeof pattern?.concept === "string") consumers.add(pattern.concept);
    }
    if (row.type === "query.binding") consumers.add(row.concept);
  }
  for (const concept of new Set(entries.map((entry) => entry.fact.concept))) if (!consumers.has(concept)) notices.push({ code: "no_declared_consumer", message: concept + " has no rule premise, tool precondition, goal, binding or package check referring to it; usefulness is unproven." });
  const identities = /* @__PURE__ */ new Map();
  for (const entry of entries) {
    const spec = catalog.facts.get(entry.fact.concept);
    const identity = spec.mode !== "receipt" && spec.keys.length ? stableKey([entry.fact.concept, ...spec.keys.map((key) => entry.fact[key])]) : stableKey(entry.fact);
    if (identities.has(identity) && stableKey(identities.get(identity)) !== stableKey(entry)) fail5("Conflicting assertions or provenance for one identity inside package");
    identities.set(identity, entry);
  }
  return { manifest, catalog, catalogText, entries: [...identities.values()], bytes, notices, limits };
}
function knowledgeReport(command, prepared, result = {}) {
  const manifest = prepared?.manifest;
  const root = { id: ref2("report"), type: "knowledge.report", command, status: result.status ?? (result.ok === false ? "rejected" : "ok") };
  if (manifest) Object.assign(root, { name: manifest.name, version: manifest.version, facts: prepared.entries.length, datasets: manifest.datasets.length, warnings: prepared.notices.length, policy: manifest.policy });
  for (const key of ["snapshot", "previousSnapshot", "generation", "imported", "digest", "error", "detail"]) if (result[key] !== void 0) root[key] = result[key];
  const rows = [root];
  for (const [kind, count] of Object.entries(result.counts ?? {})) rows.push({ id: ref2("count_" + rows.length), type: "knowledge.count", report: ref2("report"), kind, count });
  for (const decision of result.decisions ?? []) rows.push({ id: ref2("decision_" + rows.length), type: "knowledge.decision", report: ref2("report"), index: decision.index, identity: decision.identity, kind: decision.kind, reason: decision.reason });
  for (const notice of prepared?.notices ?? []) rows.push({ id: ref2("notice_" + rows.length), type: "knowledge.notice", report: ref2("report"), ...notice });
  for (const check of result.checks ?? []) rows.push({ id: ref2("check_" + rows.length), type: "knowledge.check-result", report: ref2("report"), ...check });
  const errors = validateWires(rows, knowledgeReportSchemas);
  if (errors.length) fail5("Invalid generated knowledge report: " + errors.join("; "));
  return serializeCircuit(rows);
}

// lib/sop-interchange.mjs
var reference = (id2) => ({ $ref: id2 });
var scalarKinds = "kind=string kind=integer kind=atom";
var semanticFields = Object.fromEntries(semanticGoalSchema.order.map((key) => [key, { type: "term", required: false, many: semanticGoalSchema.slots[key].many }]));
var valueCarriers = Object.fromEntries(["info", "attachment"].map((name) => ["semantic-goal." + name, { open: false, fields: semanticFields }]));
var profiles = {
  catalog: catalogSchemas,
  knowledge: { ...packageSchemas, ...nativeSchemas, ...valueCarriers }
};
function layout(profile) {
  if (!Object.hasOwn(profiles, profile)) throw new TypeError("Unknown SOP interchange profile: " + profile);
  const namespace = "gtt-" + profile;
  const legacy = profiles[profile];
  const types = new Map(Object.keys(legacy).map((name) => [name, namespace + "." + name.replaceAll(".", "-")]));
  const extensionType = namespace + ".field";
  const keys = (legacyType) => Object.fromEntries(Object.keys(legacy[legacyType].fields).map((key) => [key, key.replace(/[A-Z]/g, (char) => "_" + char.toLowerCase())]));
  return { namespace, legacy, types, keys, extensionType };
}
function interchangeSchemaText(profile) {
  const { namespace, legacy, types, keys, extensionType } = layout(profile);
  const targetNames = "type=" + namespace + ".wire";
  const openNames = "type=" + namespace + ".extensible";
  const rows = ["@" + namespace + " core.module name=" + namespace + " version=1 " + [...types.values(), extensionType].map((type) => "exports=" + type.slice(namespace.length + 1)).join(" ")];
  rows.push("@" + namespace + ".wire core.type of=" + namespace + ".wire");
  rows.push("@" + namespace + ".extensible core.type of=" + namespace + ".extensible extends=" + namespace + ".wire");
  function slot(type, key, kinds, required, many) {
    rows.push("@" + type + "." + key + " core.slot of=" + type + " key=" + key + " " + kinds + (required ? " present=true" : "") + (many ? " many=true" : ""));
  }
  for (const [original, type] of types) {
    rows.push("@" + type + " core.type of=" + type + " extends=" + namespace + (legacy[original].open ? ".extensible" : ".wire") + " closed=true");
    for (const [key, name] of Object.entries(keys(original))) {
      const field = legacy[original].fields[key];
      const kinds = {
        string: "kind=string",
        number: "kind=integer kind=atom",
        boolean: "enum=true enum=false",
        ref: "kind=ref " + targetNames,
        term: scalarKinds + " kind=ref " + targetNames
      }[field.type];
      if (!kinds) throw new TypeError("Unsupported SOP field kind: " + field.type);
      slot(type, name, kinds, field.required, field.many ?? field.type === "term");
    }
  }
  rows.push("@" + extensionType + " core.type of=" + extensionType + " closed=true");
  slot(extensionType, "owner", "kind=ref " + openNames, true, false);
  slot(extensionType, "role", "kind=string", true, false);
  slot(extensionType, "value", scalarKinds + " kind=ref " + targetNames, true, true);
  return rows.join("\n") + "\n";
}
function validate(wires, schemas) {
  const errors = validateWires(wires, schemas, { allowVariables: true });
  if (errors.length) throw new TypeError(errors.join("; "));
}
function encodeInterchangeSop(source, profile) {
  const { legacy, types, keys, extensionType } = layout(profile);
  const { wires } = parseSop(source);
  validate(wires, legacy);
  const ids = new Set(wires.map((wire) => wire.id.$ref));
  let next = 0;
  const fresh = () => {
    let id2;
    do {
      id2 = "gtt_field_" + ++next;
    } while (ids.has(id2));
    return reference(id2);
  };
  const rows = [];
  for (const wire of wires) {
    const known = keys(wire.type);
    const row = { id: wire.id, type: types.get(wire.type) };
    rows.push(row);
    for (const [role2, value] of Object.entries(wire)) {
      if (role2 === "id" || role2 === "type") continue;
      if (Object.hasOwn(known, role2)) row[known[role2]] = value;
      else rows.push({ id: fresh(), type: extensionType, owner: wire.id, role: role2, value });
    }
  }
  return serializeCircuit(rows);
}
function decodeInterchangeSop(source, profile) {
  const { legacy, types, keys, extensionType } = layout(profile);
  const { wires } = parseSop(source);
  const originalTypes = new Map([...types].map(([legacyName, interchangeName]) => [interchangeName, legacyName]));
  const decoded = /* @__PURE__ */ new Map();
  const extensions = [];
  for (const wire of wires) {
    if (wire.type === extensionType) {
      extensions.push(wire);
      continue;
    }
    const type = originalTypes.get(wire.type);
    if (!type) throw new TypeError("Unknown SOP interchange type: " + wire.type);
    const allowed = new Map(Object.entries(keys(type)).map(([role2, key]) => [key, role2]));
    const row = { id: wire.id, type };
    for (const [key, value] of Object.entries(wire)) {
      if (key === "id" || key === "type") continue;
      const role2 = allowed.get(key);
      if (!role2) throw new TypeError("Unknown interchange field " + key + " on " + wire.type);
      row[role2] = value;
    }
    decoded.set(wire.id.$ref, row);
  }
  for (const { owner, role: role2, value, ...rest } of extensions) {
    const parent = decoded.get(owner?.$ref);
    if (Object.keys(rest).length !== 2 || !parent || !legacy[parent.type].open || typeof role2 !== "string" || !/^[A-Za-z_][A-Za-z0-9_.-]*$/u.test(role2) || ["__proto__", "constructor", "prototype"].includes(role2) || Object.hasOwn(parent, role2) || Object.hasOwn(legacy[parent.type].fields, role2) || value === void 0)
      throw new TypeError("Invalid interchange field for " + String(role2));
    parent[role2] = value;
  }
  const rows = [...decoded.values()];
  validate(rows, legacy);
  for (const row of rows) for (const value of Object.values(row)) {
    for (const item of Array.isArray(value) ? value : [value]) {
      if (item?.$ref && !decoded.has(item.$ref)) throw new TypeError("Unknown wire reference " + encodeValue(item));
    }
  }
  return serializeCircuit(rows);
}
function readInterchangeSop(source, profile) {
  const first = source.split("\n").find((line) => line.trim() && !line.trimStart().startsWith("#"));
  const namespace = "gtt-" + profile + ".";
  const type = first?.trim().split(/\s+/, 2)[1];
  return type?.startsWith(namespace) ? decodeInterchangeSop(source, profile) : source;
}

// lib/observations.mjs
var ref3 = (id2) => ({ $ref: id2 });
var validTimestamp = (value) => typeof value === "string" && /^\d{4}-\d\d-\d\dT.*(?:Z|[+-]\d\d:\d\d)$/.test(value) && Number.isFinite(Date.parse(value));
function checked(text2, mode) {
  const result = checkSemanticGoal(text2, { mode });
  if (!result.ok) {
    const error2 = new Error("Invalid semantic-goal " + mode + ": " + result.findings.map((f) => [f.code, f.wire, f.key].filter(Boolean).join(" ")).join("; "));
    error2.code = "invalid_observation";
    error2.findings = result.findings;
    throw error2;
  }
  return parseSop(text2).wires;
}
function normalizeWires(wires, { rootId, excluded = /* @__PURE__ */ new Set(), used = /* @__PURE__ */ new Set() } = {}) {
  const byId = new Map(wires.map((w) => [w.id.$ref, w])), carriers = used, candidate = [];
  function literal(value) {
    if (Array.isArray(value))
      throw Error("Repeated state roles need an explicit list value carrier");
    if (!isRef(value))
      return value;
    const decoded = decodeValueReference(value, byId, { used: carriers });
    if (!decoded.handled)
      throw Error("Observation value references must name literal carriers");
    return decoded.value;
  }
  for (const wire of wires) {
    if (wire.id.$ref === rootId || excluded.has(wire.id.$ref))
      continue;
    if (!["semantic-goal.info", "semantic-goal.attachment"].includes(wire.type))
      throw Error("Observations and context cannot introduce executable tasks or queries");
    if (wire.type === "semantic-goal.attachment")
      continue;
    if (["value-record", "value-list", "value-field", "value-item", "value-null"].includes(wire.concept))
      continue;
    const fact = {};
    for (const [key, value] of Object.entries(wire)) {
      if (["id", "type"].includes(key))
        continue;
      if (["given", "depends", "text"].includes(key))
        throw Error("A state fact cannot contain control links or attachment text");
      fact[key] = literal(value);
    }
    candidate.push({ id: wire.id.$ref, fact });
  }
  const entries = candidate.filter((x2) => !carriers.has(x2.id)).map((x2) => ({ id: x2.id, fact: normalizeFact(x2.fact) })), facts = entries.map((x2) => x2.fact);
  for (const wire of wires)
    if (wire.id.$ref !== rootId && (wire.type === "semantic-goal.attachment" || ["value-record", "value-list", "value-field", "value-item", "value-null"].includes(wire.concept)) && !carriers.has(wire.id.$ref))
      throw Error("Unbound literal carrier in observation/context");
  return { facts, entries, carriers: [...carriers] };
}
function makeObservation({ operation, tool, outcome, facts = [], coverage }) {
  for (const [label, value] of Object.entries({ operation, tool, outcome }))
    if (typeof value !== "string" || !value.trim() || /\s/u.test(value))
      throw Error("Observation " + label + " must be one token");
  const rows = [], children = [], writer = createValueWriter("observation_value");
  let serial = 0;
  for (const source of facts) {
    const fact = normalizeFact(source), identity = "observation_fact_" + ++serial, wire = { id: ref3(identity), type: "semantic-goal.info" };
    children.push(ref3(identity));
    for (const [key, value] of Object.entries(fact))
      wire[key] = writer.lower(key, value);
    rows.push(wire);
  }
  if (coverage) {
    const scope = Object.fromEntries(Object.entries(normalizeFact(coverage.scope)).map(([key, value]) => [key, unboxData(value)]));
    const page = { id: ref3("observation_page"), type: "semantic-goal.info", concept: "search-page", source: coverage.source, topic: scope.concept, theme: writer.write(scope), name: coverage.snapshot, property: coverage.complete ? "complete" : "partial", location: coverage.cursor ?? "start", quantity: coverage.count ?? facts.filter((f) => f.concept === scope.concept).length, ...coverage.nextCursor !== null && coverage.nextCursor !== void 0 ? { destination: coverage.nextCursor } : {}, ...coverage.observedAt !== void 0 ? { time: new Date(coverage.observedAt).toISOString() } : {} };
    rows.push(page);
    children.push(page.id);
  }
  const root = { id: ref3("observation"), type: "semantic-goal.info", concept: "tool-result", name: operation, property: outcome, agent: tool, ...children.length ? { given: children } : {} };
  const text2 = emitSemantic([root, ...rows, ...writer.wires]);
  checked(text2, "circuit");
  return text2;
}
function parseObservation(text2, { operation, tool } = {}) {
  const wires = checked(text2, "circuit"), root = wires[0];
  if (root?.type !== "semantic-goal.info" || root.concept !== "tool-result" || typeof root.name !== "string" || typeof root.property !== "string" || typeof root.agent !== "string")
    throw Error("Expected a tool-result semantic observation root");
  for (const key of Object.keys(root))
    if (!["id", "type", "concept", "name", "property", "agent", "given"].includes(key))
      throw Error("Unexpected observation envelope role " + key);
  if (operation !== void 0 && root.name !== operation)
    throw Error("Observation operation identity mismatch");
  if (tool !== void 0 && root.agent !== tool)
    throw Error("Observation tool identity mismatch");
  const used = /* @__PURE__ */ new Set(), excluded = /* @__PURE__ */ new Set(), byId = new Map(wires.map((w) => [w.id.$ref, w])), pages = [];
  for (const wire of wires.filter((w) => w.type === "semantic-goal.info" && w.concept === "search-page")) {
    if (!Object.keys(wire).every((key) => ["id", "type", "concept", "source", "topic", "theme", "name", "property", "location", "quantity", "destination", "time"].includes(key)))
      throw Error("Unexpected search-page role");
    if (typeof wire.source !== "string" || typeof wire.name !== "string" || typeof wire.location !== "string" || !["complete", "partial"].includes(wire.property) || !Number.isSafeInteger(wire.quantity) || wire.quantity < 0 || !isRef(wire.theme))
      throw Error("Malformed search-page receipt");
    const value = decodeValueReference(wire.theme, byId, { used });
    if (!value.handled)
      throw Error("Search scope must be a literal record");
    const scope = normalizeFact(unboxData(value.value));
    if (wire.topic !== scope.concept)
      throw Error("Search-page topic does not match its scope");
    const complete = wire.property === "complete";
    if (complete && wire.destination !== void 0 || !complete && (typeof wire.destination !== "string" || !wire.destination.length))
      throw Error("Search-page continuation contradicts its completion flag");
    const observedAt = wire.time === void 0 ? void 0 : Date.parse(wire.time);
    if (wire.time !== void 0 && !validTimestamp(wire.time))
      throw Error("Invalid search-page observation time");
    pages.push({ source: wire.source, snapshot: wire.name, scope, cursor: wire.location, nextCursor: wire.destination ?? null, complete, count: wire.quantity, ...observedAt !== void 0 ? { observedAt } : {} });
    excluded.add(wire.id.$ref);
  }
  if (pages.length > 1)
    throw Error("An observation has at most one search-page receipt");
  const normalized = normalizeWires(wires, { rootId: root.id.$ref, excluded, used });
  return { outcome: root.property, operation: root.name, tool: root.agent, facts: normalized.facts, coverage: pages[0] ?? null, root, wires, source: text2 };
}
function parseContext(text2) {
  return parseContextDetailed(text2).facts;
}
function parseContextDetailed(text2) {
  const wires = checked(text2, "context"), byId = new Map(wires.map((w) => [w.id.$ref, w])), excluded = /* @__PURE__ */ new Set(), used = /* @__PURE__ */ new Set(), metadata = /* @__PURE__ */ new Map();
  for (const wire of wires) {
    if (wire.type === "semantic-goal.preference") {
      excluded.add(wire.id.$ref);
      if (isRef(wire.theme))
        decodeValueReference(wire.theme, byId, { used });
      continue;
    }
    if (wire.type !== "semantic-goal.info" || wire.concept !== "evidence")
      continue;
    if (!Object.keys(wire).every((key) => ["id", "type", "concept", "theme", "time", "source"].includes(key)) || !isRef(wire.theme) || !validTimestamp(wire.time) || typeof wire.source !== "string" || !wire.source.length)
      throw Error("Evidence metadata requires a fact reference, ISO time and source");
    if (metadata.has(wire.theme.$ref))
      throw Error("Duplicate evidence metadata");
    metadata.set(wire.theme.$ref, { observedAt: Date.parse(wire.time), source: wire.source });
    excluded.add(wire.id.$ref);
  }
  const normalized = normalizeWires(wires, { excluded, used });
  for (const id2 of metadata.keys())
    if (!normalized.entries.some((entry) => entry.id === id2))
      throw Error("Evidence must reference a domain fact");
  return { facts: normalized.facts, entries: normalized.entries.map((entry) => ({ ...entry, ...metadata.get(entry.id) ?? { observedAt: null, source: "context" } })) };
}

// lib/deadline.mjs
function throwIfAborted(signal) {
  if (signal?.aborted) {
    const error2 = new Error("Execution cancelled by the host");
    error2.code = "execution_cancelled";
    error2.status = "cancelled";
    throw error2;
  }
}
async function withDeadline(work, { timeoutMs, signal, label = "Adapter operation" }) {
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 2147483647)
    throw new TypeError("Adapter timeout must be an integer in 1..2147483647 milliseconds");
  if (signal != null && (typeof signal.addEventListener !== "function" || typeof signal.removeEventListener !== "function" || typeof signal.aborted !== "boolean"))
    throw new TypeError("Expected an AbortSignal");
  throwIfAborted(signal);
  const controller = new AbortController();
  let timer, rejectStop;
  const stop = new Promise((resolve, reject) => {
    rejectStop = reject;
  });
  function cancel(code, status, message) {
    const error2 = new Error(message);
    error2.code = code;
    error2.status = status;
    rejectStop(error2);
    controller.abort(error2);
  }
  const onAbort = () => cancel("execution_cancelled", "cancelled", "Execution cancelled by the host");
  signal?.addEventListener("abort", onAbort, { once: true });
  timer = setTimeout(() => cancel("operation_timeout", "timeout", label + " exceeded " + timeoutMs + " ms"), timeoutMs);
  try {
    return await Promise.race([stop, Promise.resolve().then(() => {
      throwIfAborted(controller.signal);
      return work(controller.signal);
    })]);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
  }
}

// ../../../home/salboaie/work/sopworlds/goal-to-tool/node_modules/fflate/esm/browser.js
var u8 = Uint8Array;
var u16 = Uint16Array;
var i32 = Int32Array;
var fleb = new u8([
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  1,
  1,
  1,
  1,
  2,
  2,
  2,
  2,
  3,
  3,
  3,
  3,
  4,
  4,
  4,
  4,
  5,
  5,
  5,
  5,
  0,
  /* unused */
  0,
  0,
  /* impossible */
  0
]);
var fdeb = new u8([
  0,
  0,
  0,
  0,
  1,
  1,
  2,
  2,
  3,
  3,
  4,
  4,
  5,
  5,
  6,
  6,
  7,
  7,
  8,
  8,
  9,
  9,
  10,
  10,
  11,
  11,
  12,
  12,
  13,
  13,
  /* unused */
  0,
  0
]);
var clim = new u8([16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]);
var freb = function(eb, start) {
  var b = new u16(31);
  for (var i2 = 0; i2 < 31; ++i2) {
    b[i2] = start += 1 << eb[i2 - 1];
  }
  var r = new i32(b[30]);
  for (var i2 = 1; i2 < 30; ++i2) {
    for (var j = b[i2]; j < b[i2 + 1]; ++j) {
      r[j] = j - b[i2] << 5 | i2;
    }
  }
  return { b, r };
};
var _a = freb(fleb, 2);
var fl = _a.b;
var revfl = _a.r;
fl[28] = 258, revfl[258] = 28;
var _b = freb(fdeb, 0);
var fd = _b.b;
var revfd = _b.r;
var rev = new u16(32768);
for (i = 0; i < 32768; ++i) {
  x = (i & 43690) >> 1 | (i & 21845) << 1;
  x = (x & 52428) >> 2 | (x & 13107) << 2;
  x = (x & 61680) >> 4 | (x & 3855) << 4;
  rev[i] = ((x & 65280) >> 8 | (x & 255) << 8) >> 1;
}
var x;
var i;
var hMap = (function(cd, mb, r) {
  var s = cd.length;
  var i2 = 0;
  var l = new u16(mb);
  for (; i2 < s; ++i2) {
    if (cd[i2])
      ++l[cd[i2] - 1];
  }
  var le = new u16(mb);
  for (i2 = 1; i2 < mb; ++i2) {
    le[i2] = le[i2 - 1] + l[i2 - 1] << 1;
  }
  var co;
  if (r) {
    co = new u16(1 << mb);
    var rvb = 15 - mb;
    for (i2 = 0; i2 < s; ++i2) {
      if (cd[i2]) {
        var sv = i2 << 4 | cd[i2];
        var r_1 = mb - cd[i2];
        var v = le[cd[i2] - 1]++ << r_1;
        for (var m = v | (1 << r_1) - 1; v <= m; ++v) {
          co[rev[v] >> rvb] = sv;
        }
      }
    }
  } else {
    co = new u16(s);
    for (i2 = 0; i2 < s; ++i2) {
      if (cd[i2]) {
        co[i2] = rev[le[cd[i2] - 1]++] >> 15 - cd[i2];
      }
    }
  }
  return co;
});
var flt = new u8(288);
for (i = 0; i < 144; ++i)
  flt[i] = 8;
var i;
for (i = 144; i < 256; ++i)
  flt[i] = 9;
var i;
for (i = 256; i < 280; ++i)
  flt[i] = 7;
var i;
for (i = 280; i < 288; ++i)
  flt[i] = 8;
var i;
var fdt = new u8(32);
for (i = 0; i < 32; ++i)
  fdt[i] = 5;
var i;
var flrm = /* @__PURE__ */ hMap(flt, 9, 1);
var fdrm = /* @__PURE__ */ hMap(fdt, 5, 1);
var max = function(a) {
  var m = a[0];
  for (var i2 = 1; i2 < a.length; ++i2) {
    if (a[i2] > m)
      m = a[i2];
  }
  return m;
};
var bits = function(d, p, m) {
  var o = p / 8 | 0;
  return (d[o] | d[o + 1] << 8) >> (p & 7) & m;
};
var bits16 = function(d, p) {
  var o = p / 8 | 0;
  return (d[o] | d[o + 1] << 8 | d[o + 2] << 16) >> (p & 7);
};
var shft = function(p) {
  return (p + 7) / 8 | 0;
};
var slc = function(v, s, e) {
  if (s == null || s < 0)
    s = 0;
  if (e == null || e > v.length)
    e = v.length;
  return new u8(v.subarray(s, e));
};
var ec = [
  "unexpected EOF",
  "invalid block type",
  "invalid length/literal",
  "invalid distance",
  "stream finished",
  "no stream handler",
  ,
  // determined by compression function
  "no callback",
  "invalid UTF-8 data",
  "invalid extra field",
  "date not in range 1980-2099",
  "filename too long",
  "stream finishing",
  "invalid zip data",
  // determined by unknown compression method
  "comment too long"
];
var err = function(ind, msg, nt) {
  var e = new Error(msg || ec[ind]);
  e.code = ind;
  if (Error.captureStackTrace)
    Error.captureStackTrace(e, err);
  if (!nt)
    throw e;
  return e;
};
var inflt = function(dat, st, buf, dict) {
  var sl = dat.length, dl = dict ? dict.length : 0, tbts = sl * 8;
  var noBuf = !buf, fst = st.i;
  var resize = noBuf || fst != 2;
  var final = st.f || 0, pos = st.p || 0, bt = st.b || 0, lm = st.l, dm = st.d, lbt = st.m, dbt = st.n;
  if (!sl || final && !lm)
    return noBuf ? new u8(0) : buf.subarray(0, st.b || 0);
  if (noBuf)
    buf = new u8(sl * 3);
  var cbuf = function(l2) {
    var bl = buf.length;
    if (l2 > bl) {
      var nbuf = new u8(Math.max(bl * 2, l2));
      nbuf.set(buf);
      buf = nbuf;
    }
  };
  do {
    if (!lm) {
      final = bits(dat, pos, 1);
      var type = bits(dat, pos + 1, 3);
      pos += 3;
      if (!type) {
        var s = shft(pos) + 4, l = dat[s - 4] | dat[s - 3] << 8, t = s + l;
        if (t > sl) {
          if (fst)
            err(0);
          break;
        }
        if (resize)
          cbuf(bt + l);
        buf.set(dat.subarray(s, Math.min(t, s + buf.length - bt)), bt);
        st.b = bt += l, st.p = pos = t * 8, st.f = final;
        continue;
      } else if (type == 1)
        lm = flrm, dm = fdrm, lbt = 9, dbt = 5;
      else if (type == 2) {
        var hLit = bits(dat, pos, 31) + 257, hcLen = bits(dat, pos + 10, 15) + 4;
        var tl = hLit + bits(dat, pos + 5, 31) + 1;
        pos += 14;
        var ldt = new u8(tl);
        var clt = new u8(19);
        for (var i2 = 0; i2 < hcLen; ++i2) {
          clt[clim[i2]] = bits(dat, pos + i2 * 3, 7);
        }
        pos += hcLen * 3;
        var clb = max(clt), clbmsk = (1 << clb) - 1;
        var clm = hMap(clt, clb, 1);
        for (var i2 = 0; i2 < tl; ) {
          var r = clm[bits(dat, pos, clbmsk)];
          pos += r & 15;
          var s = r >> 4;
          if (s < 16) {
            ldt[i2++] = s;
          } else {
            var c = 0, n = 0;
            if (s == 16)
              n = 3 + bits(dat, pos, 3), pos += 2, c = ldt[i2 - 1];
            else if (s == 17)
              n = 3 + bits(dat, pos, 7), pos += 3;
            else if (s == 18)
              n = 11 + bits(dat, pos, 127), pos += 7;
            while (n--)
              ldt[i2++] = c;
          }
        }
        var lt = ldt.subarray(0, hLit), dt = ldt.subarray(hLit);
        lbt = max(lt);
        dbt = max(dt);
        lm = hMap(lt, lbt, 1);
        dm = hMap(dt, dbt, 1);
      } else
        err(1);
      if (pos > tbts) {
        if (fst)
          err(0);
        break;
      }
    }
    if (resize)
      cbuf(bt + 131072);
    var lms = (1 << lbt) - 1, dms = (1 << dbt) - 1;
    var lpos = pos;
    for (; ; lpos = pos) {
      var c = lm[bits16(dat, pos) & lms], sym = c >> 4;
      pos += c & 15;
      if (pos > tbts) {
        if (fst)
          err(0);
        break;
      }
      if (!c)
        err(2);
      if (sym < 256)
        buf[bt++] = sym;
      else if (sym == 256) {
        lpos = pos, lm = null;
        break;
      } else {
        var add = sym - 254;
        if (sym > 264) {
          var i2 = sym - 257, b = fleb[i2];
          add = bits(dat, pos, (1 << b) - 1) + fl[i2];
          pos += b;
        }
        var d = dm[bits16(dat, pos) & dms], dsym = d >> 4;
        if (!d)
          err(3);
        pos += d & 15;
        var dt = fd[dsym];
        if (dsym > 3) {
          var b = fdeb[dsym];
          dt += bits16(dat, pos) & (1 << b) - 1, pos += b;
        }
        if (pos > tbts) {
          if (fst)
            err(0);
          break;
        }
        if (resize)
          cbuf(bt + 131072);
        var end = bt + add;
        if (bt < dt) {
          var shift = dl - dt, dend = Math.min(dt, end);
          if (shift + bt < 0)
            err(3);
          for (; bt < dend; ++bt)
            buf[bt] = dict[shift + bt];
        }
        for (; bt < end; ++bt)
          buf[bt] = buf[bt - dt];
      }
    }
    st.l = lm, st.p = lpos, st.b = bt, st.f = final;
    if (lm)
      final = 1, st.m = lbt, st.d = dm, st.n = dbt;
  } while (!final && (resize || bt < buf.length));
  return bt != buf.length && noBuf ? slc(buf, 0, bt) : buf.subarray(0, bt);
};
var et = /* @__PURE__ */ new u8(0);
var b2 = function(d, b) {
  return d[b] | d[b + 1] << 8;
};
var b4 = function(d, b) {
  return (d[b] | d[b + 1] << 8 | d[b + 2] << 16 | d[b + 3] << 24) >>> 0;
};
var b8 = function(d, b) {
  return b4(d, b) + b4(d, b + 4) * 4294967296;
};
function inflateSync(data2, opts) {
  return inflt(data2, { i: 2 }, opts && opts.out, opts && opts.dictionary);
}
var td = typeof TextDecoder != "undefined" && /* @__PURE__ */ new TextDecoder();
var tds = 0;
try {
  td.decode(et, { stream: true });
  tds = 1;
} catch (e) {
}
var dutf8 = function(d) {
  for (var r = "", i2 = 0; ; ) {
    var c = d[i2++];
    var eb = (c > 127) + (c > 223) + (c > 239);
    if (i2 + eb > d.length)
      return { s: r, r: slc(d, i2 - 1) };
    if (!eb)
      r += String.fromCharCode(c);
    else if (eb == 3) {
      c = ((c & 15) << 18 | (d[i2++] & 63) << 12 | (d[i2++] & 63) << 6 | d[i2++] & 63) - 65536, r += String.fromCharCode(55296 | c >> 10, 56320 | c & 1023);
    } else if (eb & 1)
      r += String.fromCharCode((c & 31) << 6 | d[i2++] & 63);
    else
      r += String.fromCharCode((c & 15) << 12 | (d[i2++] & 63) << 6 | d[i2++] & 63);
  }
};
function strFromU8(dat, latin1) {
  if (latin1) {
    var r = "";
    for (var i2 = 0; i2 < dat.length; i2 += 16384)
      r += String.fromCharCode.apply(null, dat.subarray(i2, i2 + 16384));
    return r;
  } else if (td) {
    return td.decode(dat);
  } else {
    var _a2 = dutf8(dat), s = _a2.s, r = _a2.r;
    if (r.length)
      err(8);
    return s;
  }
}
var slzh = function(d, b) {
  return b + 30 + b2(d, b + 26) + b2(d, b + 28);
};
var dzs = function(d, u, c) {
  return u ? strFromU8(d) : c ? c(d) : strFromU8(d, true);
};
var rzd = function(e) {
  return new Date((e >> 25) + 1980, (e >> 21 & 15) - 1, e >> 16 & 31, e >> 11 & 31, e >> 5 & 63, (e & 31) << 1);
};
var zh = function(d, b, c) {
  var fnl = b2(d, b + 28), efl = b2(d, b + 30), fn = dzs(d.subarray(b + 46, b + 46 + fnl), b2(d, b + 8) & 2048, c), es = b + 46 + fnl;
  var _a2 = z64hs(d, es, efl, b4(d, b + 20), b4(d, b + 24), b4(d, b + 42)), sc = _a2[0], su = _a2[1], off = _a2[2];
  return [b2(d, b + 10), rzd(b4(d, b + 12)), sc, su, fn, es + efl + b2(d, b + 32), b4(d, b + 38), off];
};
var z64hs = function(d, b, l, sc, su, off) {
  var nsc = sc == 4294967295, nsu = su == 4294967295, noff = off == 4294967295, e = b + l;
  var nf = nsc + nsu + noff;
  if (nf) {
    for (; b + 4 < e; b += 4 + b2(d, b + 2)) {
      if (b2(d, b) == 1) {
        return [
          nsc ? b8(d, b + 4 + 8 * nsu) : sc,
          nsu ? b8(d, b + 4) : su,
          noff ? b8(d, b + 4 + 8 * (nsu + nsc)) : off,
          1
        ];
      }
    }
  }
  return [sc, su, off, 0];
};
function unzipSync(data2, opts) {
  var files = /* @__PURE__ */ Object.create(null);
  var l = data2.length;
  var e = l - 22;
  for (; b4(data2, e) != 101010256; --e) {
    if (e < 0 || l - e > 65558)
      err(13);
  }
  ;
  var c = b2(data2, e + 8);
  var o = b4(data2, e + 16);
  if (b4(data2, e - 20) == 117853008) {
    var ze = b8(data2, e - 12);
    if (b4(data2, ze) == 101075792) {
      c = b4(data2, ze + 32);
      o = b8(data2, ze + 48);
    }
  }
  if (!c)
    return files;
  var fltr = opts && opts.filter;
  var fnd = opts && opts.filenameDecoder;
  for (var i2 = 0; i2 < c; ++i2) {
    var _a2 = zh(data2, o, fnd), c_1 = _a2[0], mtm = _a2[1], sc = _a2[2], su = _a2[3], fn = _a2[4], no = _a2[5], ea = _a2[6], off = _a2[7], b = slzh(data2, off);
    o = no;
    if (o > l || b + sc > l || c_1 == 8 && su > sc * 1032)
      err(13);
    if (!fltr || fltr({
      name: fn,
      compression: c_1,
      mtime: mtm,
      attrs: ea,
      size: sc,
      originalSize: su
    })) {
      if (!c_1)
        files[fn] = slc(data2, b, b + sc);
      else if (c_1 == 8)
        files[fn] = inflateSync(data2.subarray(b, b + sc), { out: new u8(su) });
      else
        err(14, "unknown compression type " + c_1);
    }
  }
  return files;
}

// knowledge/zip-files.mjs
async function readZipFiles(input, { maxBytes, maxFiles }) {
  if (typeof Blob !== "undefined" && input instanceof Blob) {
    if (input.size > maxBytes) throw new TypeError("ZIP byte budget exceeded");
    input = await input.arrayBuffer();
  }
  const bytes = input instanceof ArrayBuffer ? new Uint8Array(input) : input;
  if (!(bytes instanceof Uint8Array)) throw new TypeError("Expected ZIP bytes or a Blob");
  if (bytes.byteLength > maxBytes) throw new TypeError("ZIP byte budget exceeded");
  const lengths = /* @__PURE__ */ new Map();
  let expanded = 0;
  const files = unzipSync(bytes, { filter(entry) {
    const directory = entry.name.endsWith("/");
    const path = packageRelativePath(directory ? entry.name.slice(0, -1) : entry.name);
    if (lengths.has(path)) throw new TypeError("Duplicate ZIP entry " + path);
    lengths.set(path, entry.originalSize);
    if (lengths.size > maxFiles) throw new TypeError("ZIP entry budget exceeded");
    if (directory && entry.originalSize !== 0 || entry.compression === 0 && entry.size !== entry.originalSize)
      throw new TypeError("Invalid ZIP entry length for " + path);
    expanded += entry.originalSize;
    if (expanded > maxBytes) throw new TypeError("ZIP expansion budget exceeded");
    return !directory;
  } });
  const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
  return new Map(Object.entries(files).map(([name, data2]) => {
    if (data2.length !== lengths.get(name)) throw new TypeError("Invalid ZIP entry length for " + name);
    return [name, decoder.decode(data2)];
  }));
}

export {
  matchesDatatype,
  typesCompatible,
  guardsHold,
  assessTool,
  applyToolAvailability,
  actionFingerprint,
  validateCoverage,
  createCoverageLedger,
  createQueryGuard,
  catalogSchemas,
  normalizeFact,
  validateFact,
  schemasText,
  prepareCatalog,
  instantiatePreparedCatalog,
  loadCatalog,
  makeObservation,
  parseObservation,
  parseContext,
  parseContextDetailed,
  requiresNative,
  projectSemanticInfo,
  projectSemanticContext,
  makeNativeObservation,
  serializeNativeFacts,
  parseNativeFacts,
  parseNativeObservation,
  isNativeObservation,
  throwIfAborted,
  withDeadline,
  packageSchemas,
  knowledgeReportSchemas,
  defaultKnowledgeLimits,
  knowledgeLimits,
  packageRelativePath,
  parseKnowledgePackage,
  parseCsv,
  convertKnowledgeDataset,
  prepareKnowledgePackage,
  knowledgeReport,
  interchangeSchemaText,
  encodeInterchangeSop,
  decodeInterchangeSop,
  readInterchangeSop,
  readZipFiles
};
