import {
  bindingSchemas,
  buildToolCatalog,
  cognitiveRequest,
  cognitiveResult,
  createBoundInvoker,
  createConversationToolFixture,
  createConversationWorkspace,
  defaultToolByName,
  defaultToolSchemas,
  defaultTools,
  field,
  inspectToolBindings,
  loadToolBindings,
  registerToolDefinitions,
  result,
  workspaceRevisionText
} from "./chunks/chunk-CZSCBJOZ.mjs";
import {
  readZipFiles
} from "./chunks/chunk-DPM3QQ4Z.mjs";
import {
  loadCatalog,
  readInterchangeSop
} from "./chunks/chunk-O7DXQFUO.mjs";
import {
  checkSemanticGoal,
  decodeValueReference,
  isRef,
  matchRecord,
  parseSop,
  semanticGoalSchema,
  stableKey,
  unboxData,
  validateWires
} from "./chunks/chunk-FN6ASBWX.mjs";

// tools/tool-zip.mjs
var profiles = {
  catalogText: "tools.sop",
  bindingText: "bindings.sop",
  interpretationText: "interpretation.sop",
  knowledgeText: "knowledge.sop",
  manifestText: "manifest.sop",
  schemaText: "schema.sop"
};
async function loadToolZip(input) {
  const files = await readZipFiles(input, { maxBytes: 16 * 1024 * 1024, maxFiles: 20 });
  const compiled = {};
  for (const [field2, name] of Object.entries(profiles)) {
    if (!files.has(name)) throw new TypeError("Missing tool profile " + name);
    compiled[field2] = files.get(name);
    parseSop(compiled[field2]);
  }
  for (const [field2, name] of [["skillsText", "skills.sop"], ["arithmeticText", "arithmetic.sop"]]) {
    if (!files.has(name)) continue;
    compiled[field2] = files.get(name);
    parseSop(compiled[field2]);
  }
  compiled.catalogText = readInterchangeSop(compiled.catalogText, "catalog");
  compiled.knowledgeText = readInterchangeSop(compiled.knowledgeText, "knowledge");
  loadCatalog(compiled.catalogText);
  return compiled;
}

// tools/skill-grounder.mjs
var schema = (fields) => ({
  open: false,
  fields: Object.fromEntries(Object.entries(fields).map(([name, type]) => [name, {
    type: type.replace(/\?$/, ""),
    required: !type.endsWith("?")
  }]))
});
var skillSchemas = {
  "skill.spec": schema({ name: "string", action: "term", tool: "string", kind: "term?", description: "string?" }),
  "skill.match": schema({ skill: "ref", path: "string", value: "term" }),
  "skill.allow": schema({ skill: "ref", path: "string", value: "term" }),
  "skill.argument": schema({ skill: "ref", parameter: "string", path: "string?", value: "term?", collect: "boolean?" })
};
function pathOf(source) {
  const path = source.split(".");
  if (path.length > 3 || path.some((key) => !Object.hasOwn(semanticGoalSchema.slots, key) || ["given", "depends", "inferred"].includes(key)))
    throw new TypeError("Invalid semantic role path: " + source);
  return path;
}
var scalar = (value) => ["string", "number", "boolean"].includes(typeof value);
function compileSkillCatalog(catalogText, definitions) {
  const byName = new Map(definitions.map((definition) => [definition.name, definition]));
  const { wires } = parseSop(catalogText);
  const errors = validateWires(wires, skillSchemas);
  if (errors.length) throw new TypeError(errors.join("; "));
  const skills = /* @__PURE__ */ new Map();
  const names = /* @__PURE__ */ new Set();
  for (const row of wires.filter((wire) => wire.type === "skill.spec")) {
    const definition = byName.get(row.tool);
    const actions = Array.isArray(row.action) ? row.action : [row.action];
    const kinds = Array.isArray(row.kind) ? row.kind : [row.kind ?? "task"];
    if (!definition || !["pure", "read"].includes(definition.kind) || kinds.some((kind) => !["task", "query"].includes(kind)) || actions.some((value) => typeof value !== "string" || !value.trim() || /\s/u.test(value)) || names.has(row.name))
      throw new TypeError("Invalid read-only skill: " + row.name);
    names.add(row.name);
    skills.set(row.id.$ref, { name: row.name, kinds, actions, definition, matches: [], allowed: [], arguments: /* @__PURE__ */ new Map() });
  }
  for (const row of wires.filter((wire) => wire.type !== "skill.spec")) {
    const skill = skills.get(row.skill.$ref);
    if (!skill) throw new TypeError("Unknown skill: " + row.skill.$ref);
    if (["skill.match", "skill.allow"].includes(row.type)) {
      if (!scalar(row.value)) throw new TypeError("Skill selectors require scalar values");
      (row.type === "skill.match" ? skill.matches : skill.allowed).push({ path: pathOf(row.path), value: row.value });
    } else {
      const parameter = skill.definition.inputFields.find((field2) => field2.name === row.parameter);
      if (!parameter || skill.arguments.has(row.parameter) || Boolean(row.path) === Object.hasOwn(row, "value") || !row.path && !scalar(row.value) || row.collect && !row.path)
        throw new TypeError("Invalid projection for " + skill.name + "." + row.parameter);
      skill.arguments.set(row.parameter, { parameter, path: row.path ? pathOf(row.path) : null, value: row.value, collect: row.collect });
    }
  }
  return { skills: [...skills.values()], byName };
}
function applySkill(skill, root, wires, byId, lexical) {
  const used = /* @__PURE__ */ new Map([[root.id.$ref, /* @__PURE__ */ new Set(["concept", "agent"])]]);
  const carriers = /* @__PURE__ */ new Set();
  function read(path, decode = false) {
    let wire = root;
    for (const [index, key] of path.entries()) {
      if (!used.has(wire.id.$ref)) used.set(wire.id.$ref, /* @__PURE__ */ new Set());
      used.get(wire.id.$ref).add(key);
      const value = wire[key];
      const last = index === path.length - 1;
      if (last) {
        let literal = function(item, occurrence) {
          if (terms[occurrence]?.kind === "atom" && item === "asked") return void 0;
          if (!isRef(item)) return item;
          const decoded = decodeValueReference(item, byId, { used: carriers });
          return decoded.handled ? unboxData(decoded.value) : void 0;
        };
        if (!decode) return value;
        const terms = lexical.get(wire.id.$ref).filter((slot) => slot.key === key);
        if (!Array.isArray(value)) return literal(value, 0);
        const items = value.map(literal);
        return items.includes(void 0) ? void 0 : items;
      }
      if (!isRef(value))
        return path.length === index + 2 && path.at(-1) === "concept" ? value : void 0;
      wire = byId.get(value.$ref);
      if (!wire || !["semantic-goal.info", "semantic-goal.query"].includes(wire.type)) return void 0;
    }
  }
  if (!skill.matches.every(({ path, value }) => read(path) === value)) return null;
  if (!skill.allowed.every(({ path, value }) => {
    const observed = read(path);
    return observed === void 0 || observed === value;
  })) return null;
  const input = {};
  for (const { parameter, path, value, collect } of skill.arguments.values()) {
    const actual = path ? read(path, true) : value;
    if (actual === void 0) continue;
    input[parameter.name] = collect && !Array.isArray(actual) ? [actual] : actual;
  }
  const unprojected = wires.some((wire) => {
    const marks = used.get(wire.id.$ref);
    return !carriers.has(wire.id.$ref) && (!marks || Object.keys(wire).some((key) => !["id", "type", "inferred"].includes(key) && !marks.has(key)));
  });
  if (unprojected) return null;
  const missing = skill.definition.inputFields.filter((field2) => field2.required && !Object.hasOwn(input, field2.name)).map((field2) => field2.name);
  return { skill: skill.name, tool: skill.definition.name, input, missing, specificity: skill.matches.length };
}
function createSkillGrounder({ catalogText, definitions = defaultTools } = {}) {
  const { skills, byName } = compileSkillCatalog(catalogText, definitions);
  return function groundSkill(source) {
    const checked = checkSemanticGoal(source);
    if (!checked.ok) return { status: "invalid_input", findings: checked.findings };
    const { wires } = parseSop(source);
    const root = wires[0];
    if (root.type === "semantic-goal.task" && root.agent === "assistant" && byName.has(root.concept))
      return { status: "grounded", tool: root.concept, skill: null, requestText: source };
    if (!["semantic-goal.task", "semantic-goal.query"].includes(root.type) || root.agent !== void 0 && root.agent !== "assistant")
      return { status: "unmatched" };
    const kind = root.type.slice("semantic-goal.".length);
    const byId = new Map(wires.map((wire) => [wire.id.$ref, wire]));
    const lexical = new Map(checked.wires.map((wire) => [wire.id, wire.slots]));
    const matches = skills.filter((skill2) => skill2.kinds.includes(kind) && skill2.actions.includes(root.concept)).map((skill2) => applySkill(skill2, root, wires, byId, lexical)).filter(Boolean).sort((left, right) => right.specificity - left.specificity);
    if (!matches.length) return { status: "unmatched" };
    const best = matches.filter((match) => match.specificity === matches[0].specificity);
    if (new Set(best.map(({ tool: tool2, input: input2 }) => stableKey([tool2, input2]))).size > 1)
      return { status: "ambiguous", candidates: best.map(({ skill: skill2, tool: tool2 }) => ({ skill: skill2, tool: tool2 })) };
    const { skill, tool, input, missing } = best[0];
    return { status: missing.length ? "needs_input" : "grounded", skill, tool, missing, requestText: cognitiveRequest(tool, input) };
  };
}

// tools/knowledge-tools.mjs
var inputFields = [
  field("family", "string", false),
  field("name", "string", false),
  field("limit", "integer", false),
  field("cursor", "string", false),
  field("snapshot", "string", false)
];
async function listCapabilities(input, { knowledgeStore, signal }) {
  const { family, name, limit = 128, cursor = null, snapshot = null } = input;
  const invalid = (summary2) => result({}, summary2, { status: "invalid", epistemic: "summary" });
  if (!knowledgeStore?.query) return invalid("A capability knowledge store must be registered by the host.");
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 128 || [family, name, cursor, snapshot].some((value) => value != null && (typeof value !== "string" || !value.trim() || value.length > 512)))
    return invalid("Provide exact names, a page size from 1 to 128, and the returned snapshot and cursor for continuation.");
  if (cursor === null !== (snapshot === null)) return invalid("A continuation needs both its snapshot and cursor.");
  const pattern = { concept: "cognitive-capability", ...family === void 0 ? {} : { family }, ...name === void 0 ? {} : { name } };
  const page = await knowledgeStore.query(pattern, { limit, maxExamined: 512, cursor, snapshot, signal });
  if (!Array.isArray(page.records) || page.records.length > limit || typeof page.snapshot !== "string" || !page.snapshot || typeof page.complete !== "boolean" || (page.complete ? page.nextCursor !== null : typeof page.nextCursor !== "string" || !page.nextCursor || page.nextCursor === cursor) || snapshot !== null && page.snapshot !== snapshot || page.records.some((row) => typeof row.source !== "string" || !row.source || !matchRecord(pattern, row.fact, /* @__PURE__ */ new Map())))
    return invalid("The capability store returned an invalid page.");
  const records = page.records.map(({ id, fact, source, observedAt }) => ({ ...fact, id, source, observedAt: observedAt ?? null }));
  const summary = "Retrieved " + records.length + " registered capabilities." + (page.complete ? "" : " More matching records may be available.");
  return result({ records, snapshot: page.snapshot, cursor: page.nextCursor }, summary, {
    status: page.complete ? "ok" : "partial",
    epistemic: "observed",
    evidence: records.map(({ id, source, observedAt }) => ({ id, source, observedAt }))
  });
}
var knowledgeTools = Object.freeze([{
  name: "knowledge.list-capabilities",
  family: "knowledge",
  kind: "read",
  inputFields,
  description: "List capabilities from the registered knowledge store, with exact name or family filters.",
  semantics: "Return one snapshot-bound page of capability declarations with source evidence.",
  limits: "At most 128 returned capabilities and 512 candidate facts examined per page.",
  sample: { input: {} },
  run: listCapabilities
}]);

// skills/arithmetic/index.mjs
var tokens = (text) => text.toLowerCase().match(/\d+|\p{L}+|[^\s]/gu) ?? [];
var integer = /^\d{1,128}$/u;
var unsupported = Object.freeze({ status: "unmatched" });
var asList = (value) => Array.isArray(value) ? value : [value];
function readExpression(input, operators) {
  let at = 0;
  function atom() {
    if (input[at] === "(") {
      at++;
      const value2 = expression(0);
      return input[at++] === ")" ? value2 : null;
    }
    if (input[at] === "-") {
      at++;
      const child = atom();
      return child && { op: "negate", args: [child] };
    }
    const value = input[at++];
    return integer.test(value) ? { value } : null;
  }
  function expression(minimum) {
    let left = atom();
    while (left && at < input.length) {
      const operator = operators.find((o) => o.precedence >= minimum && o.words.every((w, i) => input[at + i] === w));
      if (!operator) break;
      at += operator.words.length;
      const right = expression(operator.precedence + 1);
      if (!right) return null;
      left = { op: operator.op, args: [left, right] };
    }
    return left;
  }
  const tree = expression(0);
  return at === input.length && tree?.op ? tree : null;
}
function matchFrame(frame, input, operators) {
  const slots = {};
  let at = 0;
  for (const part of frame.pattern.split(" ")) {
    if (part === "EXPR") return readExpression(input.slice(at), operators);
    if (part === "A" || part === "B") {
      const value = input[at++];
      if (!integer.test(value)) return null;
      slots[part] = { value };
    } else if (input[at++] !== part) return null;
  }
  return at === input.length && slots.A && slots.B ? { op: frame.op, args: [slots.A, slots.B] } : null;
}
function createArithmeticGrounder({ grammarText }) {
  const { wires } = parseSop(grammarText);
  const operators = wires.filter((w) => w.type === "arithmetic.operator").flatMap(
    (w) => asList(w.surface).map((surface) => ({ op: w.op, precedence: w.precedence, words: tokens(surface) }))
  ).sort((a, b) => b.words.length - a.words.length);
  const frames = wires.filter((w) => w.type === "arithmetic.frame");
  return (goal, { syntax, text }) => {
    if (syntax?.length !== 1 || !checkSemanticGoal(goal).ok) return unsupported;
    const { wires: meaning } = parseSop(goal);
    const kind = meaning[0].type.slice("semantic-goal.".length);
    if (!["task", "query"].includes(kind) || meaning.some((w) => w.polarity || w.given || w.depends)) return unsupported;
    const input = tokens(text);
    if (input.length > 96) return unsupported;
    if (["?", ".", "!"].includes(input.at(-1))) input.pop();
    if (input[0] === "please") input.shift();
    const numbers = input.filter((v) => integer.test(v));
    if (numbers.length < 2) return unsupported;
    const retained = meaning.flatMap((w) => Object.entries(w).filter(([k]) => !["id", "type"].includes(k)).flatMap(([, value]) => asList(value).filter((v) => typeof v === "number" || typeof v === "string").flatMap((v) => tokens(String(v)))));
    if (!numbers.every((n) => retained.includes(n))) return unsupported;
    const quoted = [...syntax[0].matchAll(/"(?:[^"\\]|\\.)*"/gu)].flatMap((m) => tokens(JSON.parse(m[0])));
    if (!input.filter((w) => w !== "(" && w !== ")").every((w) => quoted.includes(w))) return unsupported;
    for (const frame of frames.filter((f) => f.kind === kind)) {
      const expression = matchFrame(frame, input, operators);
      if (expression) {
        const tool = "math.rational.evaluate";
        return {
          status: "grounded",
          skill: "arithmetic",
          tool,
          requestText: cognitiveRequest(tool, { expression }),
          evidence: { frame: frame.id.$ref, syntax: syntax[0], semanticGoal: goal }
        };
      }
    }
    return unsupported;
  };
}
export {
  bindingSchemas,
  buildToolCatalog,
  cognitiveRequest,
  cognitiveResult,
  createArithmeticGrounder,
  createBoundInvoker,
  createConversationToolFixture,
  createConversationWorkspace,
  createSkillGrounder,
  defaultToolByName,
  defaultToolSchemas,
  defaultTools,
  inspectToolBindings,
  knowledgeTools,
  loadToolBindings,
  loadToolZip,
  registerToolDefinitions,
  skillSchemas,
  workspaceRevisionText
};
