// lib/semantic-goal.mjs
var SEMANTIC_GOAL_UPSTREAM = Object.freeze({
  repository: "https://github.com/ml-circuits-research/soplang-nlu",
  commit: "ba24630b086b0c01219e64bffd33fdb5cda028ac",
  schemaPath: "schemas/semantic-goal/schema.sop",
  schemaSha256: "10b5be713319befcaac32b3bd86a1fab37f1d74ecbd5a6d5e20dc46189d17670",
  checkerPath: "lib/semantic-goal.mjs"
});
var typeNames = "info query task constraint expressive attachment profile preference desire intention opinion suggestion commitment declaration answer correction agreement disagreement acknowledgement topic".split(" ");
var schemaRows = String.raw`
concept kind=string head=true
name kind=string many=true
property kind=string kind=ref type=semantic-goal.wire many=true
most kind=string many=true
more kind=string many=true
less kind=string many=true
least kind=string many=true
quantity kind=integer kind=atom
year kind=integer
month kind=integer
day kind=integer
measure kind=integer kind=decimal
minimum kind=integer kind=decimal
maximum kind=integer kind=decimal
animacy enum=human enum=nonhuman
gender enum=female enum=male
unit kind=string kind=ref type=semantic-goal.wire
rate kind=string kind=integer kind=ref type=semantic-goal.wire many=true
either kind=string kind=integer kind=atom kind=ref type=semantic-goal.wire many=true
relation enum=before enum=after enum=until enum=since enum=during enum=within enum=between enum=around enum=near enum=inside enum=outside enum=above enum=below enum=behind enum=across enum=along enum=against enum=beyond enum=toward enum=through
text kind=string
tense enum=past enum=present enum=future
aspect enum=progressive enum=perfect many=true
modality enum=possibility enum=necessity
polarity enum=negative enum=asked
identity enum=asked
focus enum=addition enum=only enum=even enum=particular
certainty enum=uncertain enum=sure
emphasis enum=strong
attitude enum=positive enum=negative enum=hope
degree enum=high enum=low enum=excess enum=enough
speaker kind=atom kind=ref type=semantic-goal.wire
mood enum=hypothetical
agent kind=string kind=integer kind=atom kind=ref type=semantic-goal.wire many=true argument=subject argument=holder
theme kind=string kind=integer kind=atom kind=ref type=semantic-goal.wire many=true argument=object argument=holder
recipient kind=string kind=integer kind=atom kind=ref type=semantic-goal.wire many=true
possessor kind=string kind=integer kind=atom kind=ref type=semantic-goal.wire many=true
whole kind=string kind=integer kind=atom kind=ref type=semantic-goal.wire many=true
location kind=string kind=integer kind=atom kind=ref type=semantic-goal.wire many=true
time kind=string kind=integer kind=atom kind=ref type=semantic-goal.wire many=true
source kind=string kind=integer kind=atom kind=ref type=semantic-goal.wire many=true
destination kind=string kind=integer kind=atom kind=ref type=semantic-goal.wire many=true
beneficiary kind=string kind=integer kind=atom kind=ref type=semantic-goal.wire many=true
instrument kind=string kind=integer kind=atom kind=ref type=semantic-goal.wire many=true
manner kind=string kind=integer kind=atom kind=ref type=semantic-goal.wire many=true
cause kind=string kind=integer kind=atom kind=ref type=semantic-goal.wire many=true
concession kind=string kind=integer kind=atom kind=ref type=semantic-goal.wire many=true
result kind=string kind=integer kind=atom kind=ref type=semantic-goal.wire many=true
purpose kind=string kind=integer kind=atom kind=ref type=semantic-goal.wire many=true
condition kind=string kind=integer kind=atom kind=ref type=semantic-goal.wire many=true
topic kind=string kind=integer kind=atom kind=ref type=semantic-goal.wire many=true argument=object
duration kind=string kind=integer kind=atom kind=ref type=semantic-goal.wire many=true
frequency kind=string kind=integer kind=atom kind=ref type=semantic-goal.wire many=true
accompanier kind=string kind=integer kind=atom kind=ref type=semantic-goal.wire many=true
standard kind=string kind=integer kind=atom kind=ref type=semantic-goal.wire many=true
exception kind=string kind=integer kind=atom kind=ref type=semantic-goal.wire many=true
given kind=ref type=semantic-goal.info type=semantic-goal.constraint type=semantic-goal.attachment type=semantic-goal.profile type=semantic-goal.preference type=semantic-goal.desire type=semantic-goal.intention type=semantic-goal.opinion type=semantic-goal.commitment type=semantic-goal.declaration type=semantic-goal.answer type=semantic-goal.correction type=semantic-goal.agreement type=semantic-goal.disagreement many=true
depends kind=ref type=semantic-goal.query type=semantic-goal.task many=true
inferred kind=atom many=true
`;
var semanticGoalSchema = (() => {
  const slots = /* @__PURE__ */ Object.create(null), order = [];
  for (const row of schemaRows.trim().split("\n")) {
    const key = row.split(" ", 1)[0];
    const all = (name) => [...row.matchAll(new RegExp(`\\s${name}=(\\S+)`, "gu"))].map((match) => match[1]);
    order.push(key);
    slots[key] = Object.freeze({
      kinds: Object.freeze(all("kind")),
      options: Object.freeze(all("enum")),
      targets: Object.freeze(all("type")),
      many: all("many")[0] === "true"
    });
  }
  return Object.freeze({
    types: Object.freeze(typeNames.map((name) => "semantic-goal." + name)),
    slots: Object.freeze(slots),
    order: Object.freeze(order)
  });
})();
var ROLE_ATOMS = /* @__PURE__ */ new Set(["user", "assistant", "asked"]);
var QUANTITY_ATOMS = /* @__PURE__ */ new Set(["all", "some", "none", "several", "more", "less", "asked"]);
var SPEAKER_ATOMS = /* @__PURE__ */ new Set(["assistant", "system", "user"]);
var LINK_KEYS = /* @__PURE__ */ new Set(["given", "depends"]);
var LINKING_KEYS = new Set("about above across after against along although among around as at because before behind below beneath beside between beyond by despite down during except for from if in inside into like near of off on onto out outside over past per since so than though through throughout till to toward towards under unless until up upon via when whether while with within without".split(" "));
var atomsOf = (key) => key === "quantity" ? QUANTITY_ATOMS : key === "speaker" ? SPEAKER_ATOMS : ROLE_ATOMS;
var valueKind = (raw) => raw.startsWith('"') ? "string" : raw.startsWith("$") ? "ref" : /^-?\d+$/u.test(raw) ? "integer" : /^-?\d*\.\d+$/u.test(raw) ? "decimal" : "atom";
function decoded(raw, kind) {
  if (kind === "ref")
    return { $ref: raw.slice(1) };
  if (kind === "decimal")
    return Number(raw);
  if (kind === "integer") {
    const number = Number(raw);
    return Number.isSafeInteger(number) ? number : BigInt(raw);
  }
  if (kind === "string") {
    try {
      return JSON.parse(raw);
    } catch {
      return void 0;
    }
  }
  return raw;
}
function readWires(sourceText) {
  if (typeof sourceText !== "string")
    throw new TypeError("Semantic-goal source must be text");
  let nonemptyLine = 0;
  return sourceText.split("\n").flatMap((line, offset) => {
    if (!line.trim())
      return [];
    const number = ++nonemptyLine;
    const head = /^@([A-Za-z0-9_.-]+)\s+([a-z][a-z.-]*)(?=\s|$)/u.exec(line);
    if (!head)
      throw new SyntaxError(`Line ${number} is not a wire: ${line.slice(0, 40)}`);
    const rest = line.slice(head[0].length);
    const matches = [...rest.matchAll(/\s+([a-z_]+)=("(?:[^"\\]|\\.)*"|[^\s"]+)/gu)];
    if (matches.reduce((sum, match) => sum + match[0].length, 0) !== rest.trimEnd().length) {
      throw new SyntaxError(`Line ${number} has text that is no key=value pair`);
    }
    const attrs = /* @__PURE__ */ Object.create(null);
    const slots = matches.map((match) => {
      const key = match[1], raw = match[2], kind = valueKind(raw), value = decoded(raw, kind);
      if (!Object.hasOwn(attrs, key))
        attrs[key] = value;
      else if (Array.isArray(attrs[key]))
        attrs[key].push(value);
      else
        attrs[key] = [attrs[key], value];
      return { key, raw, kind, value };
    });
    return [{ id: head[1], type: head[2], attrs, slots, sourceLine: line, line: offset + 1 }];
  });
}
function references(wire, includeLinks = true) {
  return wire.slots.filter((slot) => slot.kind === "ref" && (includeLinks || !LINK_KEYS.has(slot.key))).map((slot) => slot.raw.slice(1));
}
function reachedFrom(wires, root, includeLinks = true) {
  const byId = new Map(wires.map((wire) => [wire.id, wire])), reached = /* @__PURE__ */ new Set(), queue = [root];
  for (let at = 0; at < queue.length; at++) {
    const id = queue[at];
    if (reached.has(id) || !byId.has(id))
      continue;
    reached.add(id);
    queue.push(...references(byId.get(id), includeLinks));
  }
  return reached;
}
function checkSemanticGoal(sourceText, { mode = "circuit" } = {}) {
  if (mode !== "circuit" && mode !== "context")
    throw new TypeError("Semantic-goal mode must be circuit or context");
  let wires;
  try {
    wires = readWires(sourceText);
  } catch (error) {
    return { ok: false, root: null, sourceText, wires: [], findings: [{ code: "not-a-circuit", message: error.message }] };
  }
  const root = mode === "circuit" ? wires[0]?.id ?? null : null;
  if (!wires.length) {
    return { ok: mode === "context", root, sourceText, wires, findings: mode === "context" ? [] : [{ code: "empty-circuit" }] };
  }
  const findings = [], byId = /* @__PURE__ */ new Map(), goal = wires[0];
  for (const wire of wires) {
    if (byId.has(wire.id))
      findings.push({ code: "duplicate-id", wire: wire.id });
    byId.set(wire.id, wire);
  }
  for (const wire of wires) {
    if (!semanticGoalSchema.types.includes(wire.type)) {
      findings.push({ code: "unknown-type", wire: wire.id, value: wire.type });
      continue;
    }
    const seen = /* @__PURE__ */ new Map();
    let last = -1;
    for (const { key, raw, kind } of wire.slots) {
      const slot = semanticGoalSchema.slots[key];
      if (!slot) {
        findings.push({ code: LINKING_KEYS.has(key) ? "linking-word-key" : "unknown-key", wire: wire.id, key });
        continue;
      }
      seen.set(key, (seen.get(key) ?? 0) + 1);
      if (seen.get(key) > 1 && !slot.many)
        findings.push({ code: "repeated-key", wire: wire.id, key });
      const position = semanticGoalSchema.order.indexOf(key);
      if (position < last)
        findings.push({ code: "key-order", wire: wire.id, key });
      last = Math.max(last, position);
      if (slot.options.length) {
        if (!slot.options.includes(raw))
          findings.push({ code: "unknown-value", wire: wire.id, key, value: raw });
        continue;
      }
      if (!slot.kinds.includes(kind)) {
        findings.push({ code: "wrong-value-kind", wire: wire.id, key, value: raw });
        continue;
      }
      if (kind === "atom" && key !== "inferred" && !atomsOf(key).has(raw))
        findings.push({ code: "unknown-value", wire: wire.id, key, value: raw });
      if (kind === "string") {
        let text;
        try {
          text = JSON.parse(raw);
        } catch {
          findings.push({ code: "bad-quote", wire: wire.id, key });
          continue;
        }
        if (key !== "text" && /\s/u.test(text.trim()))
          findings.push({ code: "several-words", wire: wire.id, key, value: text });
        if (!text.trim())
          findings.push({ code: "empty-value", wire: wire.id, key });
      }
      if (kind === "ref") {
        const target = byId.get(raw.slice(1));
        if (!target)
          findings.push({ code: "missing-wire", wire: wire.id, key, value: raw });
        else if (target === wire)
          findings.push({ code: "refers-to-itself", wire: wire.id, key });
        else if (!slot.targets.includes("semantic-goal.wire") && !slot.targets.includes(target.type)) {
          findings.push({ code: "wrong-wire-type", wire: wire.id, key, value: raw });
        }
      }
    }
    for (const { key, raw } of wire.slots)
      if (key === "inferred" && (!seen.has(raw) || raw === "inferred" || LINK_KEYS.has(raw)))
        findings.push({ code: "inferred-key-absent", wire: wire.id, key, value: raw });
    if (wire.type === "semantic-goal.attachment" && !seen.has("text"))
      findings.push({ code: "attachment-without-text", wire: wire.id });
    if (wire.type !== "semantic-goal.attachment" && seen.has("text"))
      findings.push({ code: "text-outside-attachment", wire: wire.id });
    if (!wire.slots.length)
      findings.push({ code: "empty-wire", wire: wire.id });
    if (mode === "circuit" && wire !== goal && wire.slots.some((slot) => LINK_KEYS.has(slot.key))) {
      findings.push({ code: "links-on-a-copy", wire: wire.id });
    }
  }
  if (mode === "circuit") {
    const own2 = reachedFrom(wires, goal.id, false);
    const clause = /* @__PURE__ */ new Set();
    for (const slot of goal.slots) {
      if (slot.key !== "property" || slot.kind !== "ref")
        continue;
      for (const id of reachedFrom(wires, slot.raw.slice(1), false))
        if (id !== goal.id)
          clause.add(id);
    }
    if (wires.some((wire) => own2.has(wire.id) && !clause.has(wire.id) && references(wire).includes(goal.id)))
      findings.push({ code: "goal-referred", wire: goal.id });
    const reached = reachedFrom(wires, goal.id);
    for (const wire of wires)
      if (!reached.has(wire.id))
        findings.push({ code: "loose-wire", wire: wire.id });
  }
  return { ok: findings.length === 0, root, sourceText, wires, findings };
}
function queriedTarget(slot, byId) {
  if (!slot || ["identity", "polarity", "quantity"].includes(slot.key))
    return null;
  if (slot.kind === "atom" && slot.value === "asked")
    return { kind: "bare", role: slot.key, slot };
  if (slot.kind !== "ref")
    return null;
  const target = byId.get(slot.value.$ref);
  if (target?.type !== "semantic-goal.query")
    return null;
  const identity = target.slots.find((entry) => entry.key === "identity");
  if (identity?.kind !== "atom" || identity.value !== "asked")
    return null;
  const head = target.slots.find((entry) => entry.key === "concept" && entry.kind === "string");
  return {
    kind: "noun",
    role: slot.key,
    slot,
    reference: slot.value,
    node: target.id,
    noun: head?.value,
    constraints: target.slots.filter((entry) => entry !== identity && entry !== head)
  };
}

// lib/terms.mjs
var own = (x, key) => Object.prototype.hasOwnProperty.call(x, key);
var object = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
var isData = (x) => object(x) && Object.keys(x).length === 1 && own(x, "$data");
function data(value) {
  if (value === null || typeof value !== "object")
    return value;
  const seen = /* @__PURE__ */ new Set();
  function literal(item) {
    if (item === null || typeof item === "string" || typeof item === "boolean")
      return item;
    if (typeof item === "number" && Number.isFinite(item))
      return item;
    if (!item || typeof item !== "object")
      throw new TypeError("Unsupported application data value");
    if (!Array.isArray(item) && Object.getPrototypeOf(item) !== Object.prototype && Object.getPrototypeOf(item) !== null)
      throw new TypeError("Application data must use plain records, not class instances");
    if (seen.has(item))
      throw new TypeError("Cyclic application data");
    seen.add(item);
    const result = Array.isArray(item) ? item.map(literal) : Object.fromEntries(Object.entries(item).map(([key, entry]) => [key, literal(entry)]));
    seen.delete(item);
    return result;
  }
  return { $data: literal(value) };
}
var unboxData = (value) => isData(value) ? clone(value.$data) : value;
var v = (name) => ({ $var: String(name) });
var isVar = (x) => object(x) && Object.keys(x).length === 1 && own(x, "$var") && typeof x.$var === "string";
var isRef = (x) => object(x) && Object.keys(x).length === 1 && own(x, "$ref") && typeof x.$ref === "string";
function walk(x, env = /* @__PURE__ */ new Map()) {
  const seen = /* @__PURE__ */ new Set();
  while (isVar(x) && env.has(x.$var)) {
    if (seen.has(x.$var))
      throw new Error("Cyclic variable environment");
    seen.add(x.$var);
    x = env.get(x.$var);
  }
  return x;
}
function subst(x, env = /* @__PURE__ */ new Map()) {
  x = walk(x, env);
  if (isData(x))
    return clone(x);
  if (isVar(x))
    return v(x.$var);
  if (Array.isArray(x))
    return x.map((value) => subst(value, env));
  if (object(x))
    return Object.fromEntries(Object.entries(x).map(([key, value]) => [key, subst(value, env)]));
  return x;
}
function occurs(name, x, env) {
  x = walk(x, env);
  if (isData(x))
    return false;
  if (isVar(x))
    return x.$var === name;
  if (Array.isArray(x))
    return x.some((value) => occurs(name, value, env));
  if (object(x))
    return Object.values(x).some((value) => occurs(name, value, env));
  return false;
}
function unify(a, b, env = /* @__PURE__ */ new Map()) {
  a = walk(a, env);
  b = walk(b, env);
  if (Object.is(a, b) || typeof a === "number" && typeof b === "number" && a === b)
    return true;
  if (isVar(a)) {
    if (isVar(b) && a.$var === b.$var)
      return true;
    if (occurs(a.$var, b, env))
      return false;
    env.set(a.$var, b);
    return true;
  }
  if (isVar(b))
    return unify(b, a, env);
  if (isData(a) || isData(b))
    return isData(a) && isData(b) && stableKey(a.$data) === stableKey(b.$data);
  if (Array.isArray(a) || Array.isArray(b)) {
    return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((value, i) => unify(value, b[i], env));
  }
  if (object(a) && object(b)) {
    const keys = Object.keys(a);
    return keys.length === Object.keys(b).length && keys.every((key) => own(b, key) && unify(a[key], b[key], env));
  }
  return false;
}
function matchRecord(goal, provider, env = /* @__PURE__ */ new Map()) {
  if (!object(goal) || !object(provider) || isVar(goal) || isVar(provider))
    return false;
  return Object.keys(goal).every((key) => own(provider, key) && unify(goal[key], provider[key], env));
}
function freshen(x, suffix) {
  if (isData(x))
    return clone(x);
  if (isVar(x))
    return v(`${x.$var}@${suffix}`);
  if (Array.isArray(x))
    return x.map((value) => freshen(value, suffix));
  if (object(x))
    return Object.fromEntries(Object.entries(x).map(([key, value]) => [key, freshen(value, suffix)]));
  return x;
}
function isGround(x) {
  if (isData(x))
    return true;
  if (isVar(x))
    return false;
  if (Array.isArray(x))
    return x.every(isGround);
  return !object(x) || Object.values(x).every(isGround);
}
function stableKey(x) {
  if (x === void 0)
    return "undefined";
  if (x === null)
    return "null";
  if (typeof x === "number") {
    if (!Number.isFinite(x))
      throw new Error("Non-finite term value");
    return JSON.stringify(x === 0 ? 0 : x);
  }
  if (typeof x === "string" || typeof x === "boolean")
    return JSON.stringify(x);
  if (Array.isArray(x))
    return `[${x.map(stableKey).join(",")}]`;
  if (object(x))
    return `{${Object.keys(x).sort().map((key) => `${JSON.stringify(key)}:${stableKey(x[key])}`).join(",")}}`;
  throw new Error(`Unsupported term value: ${typeof x}`);
}
function variantKey(x) {
  const variables = /* @__PURE__ */ new Map();
  function normalize(value) {
    if (isData(value))
      return clone(value);
    if (isVar(value)) {
      if (!variables.has(value.$var))
        variables.set(value.$var, variables.size);
      return v(`v${variables.get(value.$var)}`);
    }
    if (Array.isArray(value))
      return value.map(normalize);
    if (object(value))
      return Object.fromEntries(Object.keys(value).sort().map((key) => [key, normalize(value[key])]));
    return value;
  }
  return stableKey(normalize(x));
}
function clone(x) {
  if (Array.isArray(x))
    return x.map(clone);
  if (object(x)) {
    if (Object.getPrototypeOf(x) !== Object.prototype && Object.getPrototypeOf(x) !== null)
      throw new TypeError("Terms and application data must use plain records");
    return Object.fromEntries(Object.entries(x).map(([key, value]) => [key, clone(value)]));
  }
  return x;
}

// lib/values.mjs
var NAME = /^[A-Za-z_][A-Za-z0-9_.-]*$/;
var ref = (id) => ({ $ref: id });
var asId = (value) => typeof value === "string" ? value : value?.$ref;
var atomSet = (key) => new Set(key === "quantity" ? ["all", "some", "none", "several", "more", "less", "asked"] : key === "speaker" ? ["assistant", "system", "user"] : ["user", "assistant", "asked"]);
function encode(key, value, literal = false) {
  const slot = semanticGoalSchema.slots[key];
  if (!slot)
    throw Error("Unknown semantic-goal slot " + key);
  if (isRef(value)) {
    if (!slot.kinds.includes("ref") || !NAME.test(value.$ref))
      throw Error("Invalid semantic reference for " + key);
    return "$" + value.$ref;
  }
  if (isVar(value))
    throw Error("An observed semantic-goal circuit must be ground");
  if (slot.options.length) {
    if (!slot.options.includes(value))
      throw Error("Invalid semantic enum " + key);
    return value;
  }
  if (typeof value === "number") {
    if (!Number.isSafeInteger(value) || !slot.kinds.includes("integer"))
      throw Error("Semantic role " + key + " cannot encode this number");
    return String(value);
  }
  if (typeof value === "string") {
    if (key === "inferred" && /^[a-z_]+$/u.test(value)) return value;
    if (!literal && slot.kinds.includes("atom") && atomSet(key).has(value))
      return value;
    if (!slot.kinds.includes("string"))
      throw Error("Semantic role " + key + " cannot encode this string");
    return JSON.stringify(value);
  }
  throw Error("Unsupported semantic value at " + key);
}
function emitSemantic(wires, { sourceText = "" } = {}) {
  const rows = [];
  const lexical = new Map(sourceText ? checkSemanticGoal(sourceText, { mode: "context" }).wires.map((w) => [w.id, w.slots]) : []);
  for (const original of wires) {
    const wire = clone(original), identity = asId(wire.id), type = wire.type ?? "semantic-goal.info";
    if (!NAME.test(identity ?? "") || !semanticGoalSchema.types.includes(type))
      throw Error("Invalid semantic wire identity/type");
    if (wire.polarity === "positive")
      delete wire.polarity;
    for (const key of Object.keys(wire))
      if (!["id", "type"].includes(key) && !semanticGoalSchema.order.includes(key))
        throw Error("Undeclared semantic role " + key);
    const pieces = [];
    for (const key of semanticGoalSchema.order)
      if (Object.hasOwn(wire, key)) {
        const values = Array.isArray(wire[key]) ? wire[key] : [wire[key]];
        if (values.length > 1 && !semanticGoalSchema.slots[key].many)
          throw Error("Repeated scalar semantic role " + key);
        const prior = (lexical.get(identity) ?? []).filter((slot) => slot.key === key);
        pieces.push(...values.map((value, index) => key + "=" + encode(key, value, prior[index]?.kind === "string")));
      }
    rows.push("@" + identity + " " + type + (pieces.length ? " " + pieces.join(" ") : ""));
  }
  return rows.join("\n") + (rows.length ? "\n" : "");
}
function createValueWriter(prefix = "value", { maxDepth = 48, maxNodes = 1e5 } = {}) {
  if (!NAME.test(prefix))
    throw Error("Invalid value prefix");
  const wires = [], active = /* @__PURE__ */ new Set();
  let serial = 0;
  const fresh = () => {
    if (++serial > maxNodes)
      throw Error("Literal value node budget exhausted");
    return prefix + "_" + serial;
  };
  function visit(value, depth, literal = false) {
    if (depth > maxDepth)
      throw Error("Literal value depth budget exhausted");
    if (isData(value) && !literal) {
      value = unboxData(value);
      literal = true;
    }
    if (!literal && (isRef(value) || isVar(value)))
      throw Error("Values must contain ground normalized data");
    const id = fresh(), wire = { id: ref(id), type: "semantic-goal.info" };
    wires.push(wire);
    if (value === null)
      wire.concept = "value-null";
    else if (typeof value === "string")
      Object.assign(wire, value.length ? { type: "semantic-goal.attachment", concept: "text", text: value } : { concept: "text", quantity: 0 });
    else if (typeof value === "boolean")
      Object.assign(wire, { concept: "boolean", property: String(value) });
    else if (typeof value === "number" && Number.isFinite(value))
      Object.assign(wire, { concept: "number", property: String(value) });
    else if (value && typeof value === "object") {
      if (active.has(value))
        throw Error("Cyclic literal value");
      active.add(value);
      const array = Array.isArray(value), entries = array ? value.map((item, index) => [index, item]) : Object.entries(value);
      if (!array && Object.getPrototypeOf(value) !== Object.prototype && Object.getPrototypeOf(value) !== null)
        throw Error("Literal records must be plain records");
      Object.assign(wire, { concept: array ? "value-list" : "value-record", quantity: entries.length });
      const children = [];
      for (const [key, item] of entries) {
        const childId = fresh(), child = { id: ref(childId), type: "semantic-goal.info", concept: array ? "value-item" : "value-field" };
        wires.push(child);
        children.push(ref(childId));
        if (array)
          child.quantity = key + 1;
        else
          child.property = lower("property", String(key), depth + 1, true);
        child.theme = lower("theme", item, depth + 1, true);
      }
      if (children.length)
        wire.theme = children;
      active.delete(value);
    } else
      throw Error("Unsupported literal value");
    return ref(id);
  }
  function lower(role, value, depth = 0, literal = false) {
    const slot = semanticGoalSchema.slots[role];
    if (!slot)
      throw Error("Unknown semantic-goal slot " + role);
    const directString = typeof value === "string" && value.length > 0 && !/\s/u.test(value) && !(slot.kinds.includes("atom") && atomSet(role).has(value));
    const directNumber = typeof value === "number" && Number.isSafeInteger(value) && slot.kinds.includes("integer");
    if (directString || directNumber)
      return value;
    if (!slot.kinds.includes("ref"))
      throw Error("Typed value needs a reference-capable semantic role: " + role);
    return visit(value, depth, literal);
  }
  return { wires, write: (value) => visit(value, 0), lower: (role, value) => lower(role, value) };
}
function decodeValueReference(reference, wires, { used = /* @__PURE__ */ new Set(), maxDepth = 48, maxNodes = 1e5, maxValueCells = 1e5 } = {}) {
  const identity = asId(reference);
  if (typeof identity !== "string" || !NAME.test(identity))
    throw Error("Expected a value reference");
  const byId = wires instanceof Map ? wires : new Map(wires.map((w) => [asId(w.id), w])), active = /* @__PURE__ */ new Set(), memo = /* @__PURE__ */ new Map();
  let visited = 0;
  const allowed = (wire, keys) => {
    if (!Object.keys(wire).every((key) => ["id", "type", "concept", ...keys].includes(key)))
      throw Error("Malformed literal value carrier");
  };
  const many = (value2) => value2 === void 0 ? [] : Array.isArray(value2) ? value2 : [value2];
  function value(item, depth) {
    if (Array.isArray(item))
      throw Error("A literal field has exactly one value");
    if (isRef(item)) {
      const result2 = visit(item.$ref, depth + 1);
      if (!result2.handled)
        throw Error("Literal values cannot reference domain facts or executable goals");
      return result2;
    }
    if (item === null || ["string", "number", "boolean"].includes(typeof item))
      return { handled: true, value: item, cells: 1 };
    throw Error("Malformed literal field");
  }
  function visit(id, depth) {
    if (depth > maxDepth || ++visited > maxNodes)
      throw Error("Literal value decoding budget exhausted");
    if (active.has(id))
      throw Error("Cyclic literal value references");
    if (memo.has(id))
      return memo.get(id);
    const wire = byId.get(id);
    if (!wire)
      throw Error("Missing value reference " + id);
    let result2;
    if (wire.type === "semantic-goal.attachment") {
      if (typeof wire.text !== "string")
        throw Error("Malformed attachment value");
      result2 = { handled: true, value: wire.text, cells: 1 };
    } else if (wire.type !== "semantic-goal.info")
      return { handled: false };
    else if (wire.concept === "text" && wire.quantity === 0) {
      allowed(wire, ["quantity"]);
      result2 = { handled: true, value: "", cells: 1 };
    } else if (["boolean", "number"].includes(wire.concept) && Object.hasOwn(wire, "property")) {
      allowed(wire, ["property"]);
      if (typeof wire.property !== "string")
        throw Error("Malformed typed value carrier");
      if (wire.concept === "boolean") {
        if (!["true", "false"].includes(wire.property))
          throw Error("Invalid Boolean value carrier");
        result2 = { handled: true, value: wire.property === "true", cells: 1 };
      } else {
        if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(wire.property) || !Number.isFinite(Number(wire.property)))
          throw Error("Invalid numeric value carrier");
        result2 = { handled: true, value: Number(wire.property), cells: 1 };
      }
    } else if (wire.concept === "value-null") {
      allowed(wire, []);
      result2 = { handled: true, value: null, cells: 1 };
    } else if (["value-list", "value-record"].includes(wire.concept)) {
      allowed(wire, ["quantity", "theme"]);
      const links = many(wire.theme), array = wire.concept === "value-list";
      if (!Number.isSafeInteger(wire.quantity) || wire.quantity < 0 || wire.quantity !== links.length)
        throw Error("Literal collection count mismatch");
      active.add(id);
      const entries = /* @__PURE__ */ new Map();
      let cells = 1;
      for (const link of links) {
        if (!isRef(link))
          throw Error("Literal collections require entry references");
        const entry = byId.get(link.$ref);
        if (!entry || entry.type !== "semantic-goal.info" || entry.concept !== (array ? "value-item" : "value-field"))
          throw Error("Malformed literal collection entry");
        allowed(entry, array ? ["quantity", "theme"] : ["property", "theme"]);
        if (!Object.hasOwn(entry, "theme"))
          throw Error("Literal entry lacks a value");
        let key;
        if (array) {
          key = entry.quantity;
          if (!Number.isSafeInteger(key) || key < 1 || key > wire.quantity)
            throw Error("Invalid literal list position");
        } else {
          if (!Object.hasOwn(entry, "property"))
            throw Error("Literal record field lacks a key");
          const decoded3 = value(entry.property, depth + 1);
          key = unboxData(decoded3.value);
          cells += decoded3.cells;
          if (typeof key !== "string")
            throw Error("Literal record keys must be text");
        }
        if (entries.has(key))
          throw Error("Duplicate literal collection key");
        used.add(link.$ref);
        const decoded2 = value(entry.theme, depth + 1);
        entries.set(key, unboxData(decoded2.value));
        cells += decoded2.cells;
        if (cells > maxValueCells)
          throw Error("Expanded literal value budget exhausted");
      }
      active.delete(id);
      const native = array ? Array.from({ length: wire.quantity }, (_, index) => entries.get(index + 1)) : Object.fromEntries(entries);
      result2 = { handled: true, value: { $data: native }, cells };
    } else if (["value-field", "value-item"].includes(wire.concept))
      throw Error("A literal entry must belong to a collection");
    else
      return { handled: false };
    used.add(id);
    memo.set(id, result2);
    return result2;
  }
  const result = visit(identity, 0);
  return result.handled ? { handled: true, value: result.value } : { handled: false };
}

// lib/priority-queue.mjs
var PriorityQueue = class {
  #items = [];
  constructor(compare) {
    this.compare = compare;
  }
  get size() {
    return this.#items.length;
  }
  peek() {
    return this.#items[0];
  }
  push(value) {
    const items = this.#items;
    let i = items.length;
    items.push(value);
    while (i > 0) {
      const p = i - 1 >>> 1;
      if (this.compare(items[p], value) <= 0)
        break;
      items[i] = items[p];
      i = p;
    }
    items[i] = value;
  }
  pop() {
    const items = this.#items;
    if (!items.length)
      return void 0;
    const first = items[0], last = items.pop();
    if (!items.length)
      return first;
    let i = 0;
    while (i * 2 + 1 < items.length) {
      let c = i * 2 + 1;
      if (c + 1 < items.length && this.compare(items[c + 1], items[c]) < 0)
        c++;
      if (this.compare(last, items[c]) <= 0)
        break;
      items[i] = items[c];
      i = c;
    }
    items[i] = last;
    return first;
  }
};

export {
  semanticGoalSchema,
  checkSemanticGoal,
  queriedTarget,
  isData,
  data,
  unboxData,
  isVar,
  isRef,
  walk,
  subst,
  unify,
  matchRecord,
  freshen,
  isGround,
  stableKey,
  variantKey,
  clone,
  PriorityQueue,
  emitSemantic,
  createValueWriter,
  decodeValueReference
};
