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
  isRecord,
  loadToolBindings,
  registerToolDefinitions,
  result,
  workspaceRevisionText
} from "./chunks/chunk-6QASSH6V.mjs";
import {
  loadCatalog,
  matchesDatatype,
  readInterchangeSop,
  readZipFiles
} from "./chunks/chunk-3TWNDIAG.mjs";
import {
  release
} from "./chunks/chunk-DL3R3HY5.mjs";
import {
  sha256
} from "./chunks/chunk-UW34FR44.mjs";
import "./chunks/chunk-HX24CL76.mjs";
import {
  solveCandidates
} from "./chunks/chunk-UXJTNZF7.mjs";
import {
  checkSemanticGoal,
  createValueWriter,
  decodeValueReference,
  emitSemantic,
  isRef,
  matchRecord,
  semanticGoalSchema,
  stableKey,
  unboxData,
  unify
} from "./chunks/chunk-75ODHX5A.mjs";
import {
  parseSop,
  serializeCircuit,
  validateWires
} from "./chunks/chunk-3RFJ5VP2.mjs";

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
  for (const [field3, name] of Object.entries(profiles)) {
    if (!files.has(name)) throw new TypeError("Missing tool profile " + name);
    compiled[field3] = files.get(name);
    parseSop(compiled[field3]);
  }
  for (const [field3, name] of [
    ["skillsText", "skills.sop"],
    ["arithmeticText", "arithmetic.sop"],
    ["passageDialogueText", "passage-dialogue.sop"],
    ["passageRelationsText", "passage-relations.sop"],
    ["passageRelationSchemaText", "passage-relation-schema.sop"],
    ["routingText", "routing.sop"],
    ["consumerText", "consumer.sop"],
    ["workspaceReadText", "workspace-read.sop"],
    ["catalogReadText", "catalog-read.sop"]
  ]) {
    if (!files.has(name)) continue;
    compiled[field3] = files.get(name);
    parseSop(compiled[field3]);
  }
  compiled.catalogText = readInterchangeSop(compiled.catalogText, "catalog");
  compiled.knowledgeText = readInterchangeSop(compiled.knowledgeText, "knowledge");
  loadCatalog(compiled.catalogText);
  return compiled;
}

// tools/skill-grounder.mjs
var schema = (fields6) => ({
  open: false,
  fields: Object.fromEntries(Object.entries(fields6).map(([name, type]) => [name, {
    type: type.replace(/\?$/, ""),
    required: !type.endsWith("?")
  }]))
});
var skillSchemas = {
  "skill.spec": schema({ name: "string", action: "term", tool: "string", intent: "string?", required: "term?", kind: "term?", description: "string?" }),
  "skill.match": schema({ skill: "ref", path: "string", value: "term" }),
  "skill.allow": schema({ skill: "ref", path: "string", value: "term" }),
  "skill.argument": schema({ skill: "ref", parameter: "string", path: "string?", value: "term?", collect: "boolean?" })
};
function pathOf(source3) {
  const path = source3.split(".");
  if (path.length > 3 || path.some((key) => !Object.hasOwn(semanticGoalSchema.slots, key) || ["given", "depends", "inferred"].includes(key)))
    throw new TypeError("Invalid semantic role path: " + source3);
  return path;
}
var scalar = (value) => ["string", "number", "boolean"].includes(typeof value);
function compileSkillCatalog(catalogText, definitions, nativeIntents) {
  const byName = new Map(definitions.map((definition) => [definition.name, definition]));
  const { wires } = parseSop(catalogText);
  const errors = validateWires(wires, skillSchemas);
  if (errors.length) throw new TypeError(errors.join("; "));
  const skills = /* @__PURE__ */ new Map();
  const names = /* @__PURE__ */ new Set();
  for (const row of wires.filter((wire) => wire.type === "skill.spec")) {
    const definition = byName.get(row.tool);
    const actions2 = Array.isArray(row.action) ? row.action : [row.action];
    const kinds2 = Array.isArray(row.kind) ? row.kind : [row.kind ?? "task"];
    if (!definition && !(nativeIntents && row.intent) || definition && !["pure", "read"].includes(definition.kind) || kinds2.some((kind) => !["task", "query"].includes(kind)) || actions2.some((value) => typeof value !== "string" || !value.trim() || /\s/u.test(value)) || names.has(row.name))
      throw new TypeError("Invalid read-only skill: " + row.name);
    if (row.intent !== void 0 && (!/^answer\.[a-z][a-z0-9.-]{0,72}$/u.test(row.intent) || row.intent === row.tool || byName.has(row.intent)))
      throw new TypeError("Invalid desired fact contract: " + row.name);
    const required = row.required === void 0 ? [] : [row.required].flat();
    if (required.some((field3) => typeof field3 !== "string" || !/^[A-Za-z_][A-Za-z0-9_]*$/u.test(field3)) || new Set(required).size !== required.length || required.length && !row.intent || row.intent && definition && stableKey(required.slice().sort()) !== stableKey(definition.inputFields.filter((field3) => field3.required !== false).map((field3) => field3.name).sort()))
      throw new TypeError("Invalid required fields for " + row.name);
    names.add(row.name);
    skills.set(row.id.$ref, {
      name: row.name,
      kinds: kinds2,
      actions: actions2,
      definition,
      tool: row.tool,
      intent: row.intent,
      required,
      matches: [],
      allowed: [],
      arguments: /* @__PURE__ */ new Map()
    });
  }
  for (const row of wires.filter((wire) => wire.type !== "skill.spec")) {
    const skill = skills.get(row.skill.$ref);
    if (!skill) throw new TypeError("Unknown skill: " + row.skill.$ref);
    if (["skill.match", "skill.allow"].includes(row.type)) {
      if (!(row.type === "skill.match" ? [row.value].flat().every(scalar) : scalar(row.value)))
        throw new TypeError("Skill selectors require scalar values");
      (row.type === "skill.match" ? skill.matches : skill.allowed).push({ path: pathOf(row.path), value: row.value });
    } else {
      const parameter = skill.definition?.inputFields.find((field3) => field3.name === row.parameter);
      if (!(parameter || !skill.definition && /^[A-Za-z_][A-Za-z0-9_]*$/u.test(row.parameter)) || skill.arguments.has(row.parameter) || Boolean(row.path) === Object.hasOwn(row, "value") || !row.path && !scalar(row.value) || row.collect && !row.path)
        throw new TypeError("Invalid projection for " + skill.name + "." + row.parameter);
      skill.arguments.set(row.parameter, { parameter: row.parameter, path: row.path ? pathOf(row.path) : null, value: row.value, collect: row.collect });
    }
  }
  for (const skill of skills.values())
    if (skill.required.some((field3) => !skill.arguments.has(field3)))
      throw new TypeError("A required input has no projection in " + skill.name);
  return { skills: [...skills.values()], byName };
}
function applySkill(skill, root, wires, byId, lexical) {
  const used = /* @__PURE__ */ new Map([[root.id.$ref, /* @__PURE__ */ new Set(["concept", "agent"])]]);
  const carriers = /* @__PURE__ */ new Set();
  function read(path, decode2 = false) {
    let wire = root;
    for (const [index, key] of path.entries()) {
      if (!used.has(wire.id.$ref)) used.set(wire.id.$ref, /* @__PURE__ */ new Set());
      used.get(wire.id.$ref).add(key);
      const value = wire[key];
      const last = index === path.length - 1;
      if (last) {
        let literal = function(item, occurrence) {
          if (terms2[occurrence]?.kind === "atom" && item === "asked") return void 0;
          if (!isRef(item)) return item;
          const decoded = decodeValueReference(item, byId, { used: carriers });
          return decoded.handled ? unboxData(decoded.value) : void 0;
        };
        if (!decode2) return value;
        const terms2 = lexical.get(wire.id.$ref).filter((slot) => slot.key === key);
        if (!Array.isArray(value)) return literal(value, 0);
        const items2 = value.map(literal);
        return items2.includes(void 0) ? void 0 : items2;
      }
      if (!isRef(value))
        return path.length === index + 2 && path.at(-1) === "concept" ? value : void 0;
      wire = byId.get(value.$ref);
      if (!wire || !["semantic-goal.info", "semantic-goal.query"].includes(wire.type)) return void 0;
    }
  }
  if (!skill.matches.every(({ path, value }) => [value].flat().includes(read(path)))) return null;
  if (!skill.allowed.every(({ path, value }) => {
    const observed2 = read(path);
    return observed2 === void 0 || observed2 === value;
  })) return null;
  const input = {};
  for (const { parameter, path, value, collect } of skill.arguments.values()) {
    const actual = path ? read(path, true) : value;
    if (actual === void 0) continue;
    input[parameter] = collect && !Array.isArray(actual) ? [actual] : actual;
  }
  const unprojected = wires.some((wire) => {
    const marks = used.get(wire.id.$ref);
    return !carriers.has(wire.id.$ref) && (!marks || Object.keys(wire).some((key) => !["id", "type", "inferred"].includes(key) && !marks.has(key)));
  });
  if (unprojected) return null;
  const required = skill.intent ? skill.required : skill.definition.inputFields.filter((field3) => field3.required).map((field3) => field3.name);
  const missing = required.filter((field3) => !Object.hasOwn(input, field3));
  return { skill: skill.name, tool: skill.tool, intent: skill.intent, input, missing, specificity: skill.matches.length };
}
function createSkillGrounder({ catalogText, definitions = defaultTools, nativeIntents = false } = {}) {
  const { skills, byName } = compileSkillCatalog(catalogText, definitions, nativeIntents);
  return function groundSkill(source3) {
    const checked = checkSemanticGoal(source3);
    if (!checked.ok) return { status: "invalid_input", findings: checked.findings };
    const { wires } = parseSop(source3);
    const root = wires[0];
    if (root.type === "semantic-goal.task" && root.agent === "assistant" && byName.has(root.concept))
      return { status: "grounded", tool: root.concept, skill: null, requestText: source3 };
    if (!["semantic-goal.task", "semantic-goal.query"].includes(root.type) || root.agent !== void 0 && root.agent !== "assistant")
      return { status: "unmatched" };
    const kind = root.type.slice("semantic-goal.".length);
    const byId = new Map(wires.map((wire) => [wire.id.$ref, wire]));
    const lexical = new Map(checked.wires.map((wire) => [wire.id, wire.slots]));
    const matches = skills.filter((skill2) => skill2.kinds.includes(kind) && skill2.actions.includes(root.concept)).map((skill2) => applySkill(skill2, root, wires, byId, lexical)).filter(Boolean).sort((left, right) => right.specificity - left.specificity);
    if (!matches.length) return { status: "unmatched" };
    const best = matches.filter((match) => match.specificity === matches[0].specificity);
    if (new Set(best.map(({ tool: tool4, intent: intent2, input: input2, missing: missing2 }) => stableKey([nativeIntents && !missing2.length ? intent2 ?? tool4 : tool4, input2]))).size > 1)
      return { status: "ambiguous", candidates: best.map(({ skill: skill2, tool: tool4 }) => ({ skill: skill2, tool: tool4 })) };
    const { skill, tool: tool3, intent, input, missing } = best[0];
    const desired = nativeIntents && !missing.length ? intent : void 0;
    return {
      status: missing.length ? "needs_input" : "grounded",
      skill,
      tool: tool3,
      missing,
      ...desired && { intent: desired },
      requestText: cognitiveRequest(desired ?? tool3, input)
    };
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
  const invalid2 = (summary2) => result({}, summary2, { status: "invalid", epistemic: "summary" });
  if (!knowledgeStore?.query) return invalid2("A capability knowledge store must be registered by the host.");
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 128 || [family, name, cursor, snapshot].some((value) => value != null && (typeof value !== "string" || !value.trim() || value.length > 512)))
    return invalid2("Provide exact names, a page size from 1 to 128, and the returned snapshot and cursor for continuation.");
  if (cursor === null !== (snapshot === null)) return invalid2("A continuation needs both its snapshot and cursor.");
  const pattern = { concept: "cognitive-capability", ...family === void 0 ? {} : { family }, ...name === void 0 ? {} : { name } };
  const page = await knowledgeStore.query(pattern, { limit, maxExamined: 512, cursor, snapshot, signal });
  if (!Array.isArray(page.records) || page.records.length > limit || typeof page.snapshot !== "string" || !page.snapshot || typeof page.complete !== "boolean" || (page.complete ? page.nextCursor !== null : typeof page.nextCursor !== "string" || !page.nextCursor || page.nextCursor === cursor) || snapshot !== null && page.snapshot !== snapshot || page.records.some((row) => typeof row.source !== "string" || !row.source || !matchRecord(pattern, row.fact, /* @__PURE__ */ new Map())))
    return invalid2("The capability store returned an invalid page.");
  const records3 = page.records.map(({ id, fact, source: source3, observedAt }) => ({ ...fact, id, source: source3, observedAt: observedAt ?? null }));
  const summary = "Retrieved " + records3.length + " registered capabilities." + (page.complete ? "" : " More matching records may be available.");
  return result({ records: records3, snapshot: page.snapshot, cursor: page.nextCursor }, summary, {
    status: page.complete ? "ok" : "partial",
    epistemic: "observed",
    evidence: records3.map(({ id, source: source3, observedAt }) => ({ id, source: source3, observedAt }))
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

// skills/arithmetic/numbers.mjs
var digit = /^\d{1,128}$/u;
var small = new Map([
  "zero",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "eleven",
  "twelve",
  "thirteen",
  "fourteen",
  "fifteen",
  "sixteen",
  "seventeen",
  "eighteen",
  "nineteen"
].map((word2, value) => [word2, value]));
var tens = new Map(["twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"].map((word2, index) => [word2, (index + 2) * 10]));
var scales = new Map(["thousand", "million", "billion", "trillion", "quadrillion", "quintillion"].map((word2, index) => [word2, 1000n ** BigInt(index + 1)]));
var tokens = (text) => text.toLowerCase().match(/\d+|\p{L}+(?:-\p{L}+)?|[^\s]/gu) ?? [];
function hyphenated(word2) {
  if (!word2?.includes("-")) return null;
  const [decade, unit] = word2.split("-");
  const one2 = small.get(unit);
  return tens.has(decade) && one2 > 0 && one2 < 10 ? [decade, unit] : null;
}
function evidenceTokens(text) {
  return tokens(text).flatMap((word2) => hyphenated(word2) ?? [word2]);
}
function underHundred(input, start) {
  const token2 = input[start], compact = hyphenated(token2);
  if (compact) return { value: tens.get(compact[0]) + small.get(compact[1]), end: start + 1 };
  if (small.has(token2)) return { value: small.get(token2), end: start + 1 };
  if (!tens.has(token2)) return null;
  const one2 = small.get(input[start + 1]);
  return one2 > 0 && one2 < 10 ? { value: tens.get(token2) + one2, end: start + 2 } : { value: tens.get(token2), end: start + 1 };
}
function group(input, start) {
  const head = underHundred(input, start);
  if (!head || head.value < 1 || head.value > 9 || input[head.end] !== "hundred") return head;
  const and = input[head.end + 1] === "and";
  const tail = underHundred(input, head.end + (and ? 2 : 1));
  if (tail?.value > 0) return { value: 100 * head.value + tail.value, end: tail.end };
  return { value: 100 * head.value, end: head.end + 1 };
}
function readInteger(input, start) {
  if (digit.test(input[start])) return { value: input[start], end: start + 1 };
  let current = group(input, start), total = 0n, previous;
  while (current) {
    const scale = scales.get(input[current.end]);
    if (!scale) return { value: String(total + BigInt(current.value)), end: current.end };
    if (current.value === 0 || previous !== void 0 && scale >= previous) return null;
    total += BigInt(current.value) * scale;
    previous = scale;
    const end = current.end + 1;
    const and = input[end] === "and";
    current = group(input, end + (and ? 1 : 0));
    if (!current?.value) return { value: String(total), end };
    if (and) return { value: String(total + BigInt(current.value)), end: current.end };
  }
  return null;
}

// skills/arithmetic/index.mjs
var unsupported = Object.freeze({ status: "unmatched" });
var asList = (value) => Array.isArray(value) ? value : [value];
var unary = /* @__PURE__ */ new Set(["-", "minus", "negative"]);
var lexicalSlots = /* @__PURE__ */ new Set(["head", "dependent", "modifier", "verb", "discourse", "marker", "conjunction"]);
var syntaxTypes = /* @__PURE__ */ new Set(["syntax.clause", "syntax.nominal", "syntax.relation", "syntax.coordination"]);
var punctuation = /* @__PURE__ */ new Set(["(", ")", ","]);
function expressionReader(input, operators) {
  let at = 0, operands = 0;
  function literal() {
    const negative = unary.has(input[at]);
    if (negative) at++;
    const number2 = readInteger(input, at);
    if (!number2) return null;
    at = number2.end;
    operands++;
    const leaf = { value: number2.value };
    return negative ? { op: "negate", args: [leaf] } : leaf;
  }
  function atom() {
    if (input[at] === "(") {
      at++;
      const value = expression(0);
      return input[at++] === ")" ? value : null;
    }
    if (input[at] === "-" && input[at + 1] === "(") {
      at++;
      const child = atom();
      return child && { op: "negate", args: [child] };
    }
    return literal();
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
  return {
    literal,
    done: () => at === input.length,
    read() {
      const tree2 = expression(0);
      return at === input.length && operands >= 2 ? tree2 : null;
    }
  };
}
function matchFrame(frame, input, operators) {
  const parts = frame.pattern.split(" ");
  if (parts.at(-1) === "EXPR") {
    const prefix2 = parts.slice(0, -1);
    return prefix2.every((word2, index) => input[index] === word2) ? expressionReader(input.slice(prefix2.length), operators).read() : null;
  }
  const [verb, left, separator, right] = parts;
  if (parts.length !== 4 || input[0] !== verb || !["AB", "BA"].includes(left + right)) return null;
  const literal = (words7) => {
    const reader = expressionReader(words7, operators), value = reader.literal();
    return reader.done() ? value : null;
  };
  let expression;
  for (let at = 2; at < input.length - 1; at++) {
    if (input[at] !== separator) continue;
    const first = literal(input.slice(1, at)), second = literal(input.slice(at + 1));
    if (!first || !second) continue;
    if (expression) return null;
    expression = { op: frame.op, args: left === "A" ? [first, second] : [second, first] };
  }
  return expression ?? null;
}
function syntaxSupports(source3, input, kind) {
  if (typeof source3 !== "string" || source3.length > 16384) return false;
  const { wires } = parseSop(source3);
  if (!wires.length || wires.length > 64 || wires.some((wire) => !syntaxTypes.has(wire.type))) return false;
  const principal = wires.filter((wire) => wire.type === "syntax.clause" && wire.form !== "nonfinite");
  const forms = kind === "task" ? ["imperative"] : ["interrogative", "fragment"];
  if (principal.length !== 1 || !forms.includes(principal[0].form)) return false;
  const links = new Map(wires.map((wire) => [wire.id.$ref, /* @__PURE__ */ new Set()]));
  if (links.size !== wires.length) return false;
  const available = /* @__PURE__ */ new Map();
  for (const wire of wires) for (const [slot, field3] of Object.entries(wire)) {
    if (slot === "id" || slot === "type") continue;
    for (const value of asList(field3)) {
      if (value?.$ref) {
        if (!links.has(value.$ref)) return false;
        links.get(wire.id.$ref).add(value.$ref);
        links.get(value.$ref).add(wire.id.$ref);
      } else if (lexicalSlots.has(slot) && typeof value === "string") {
        for (const word2 of evidenceTokens(value)) {
          if (!punctuation.has(word2)) available.set(word2, (available.get(word2) ?? 0) + 1);
        }
      }
    }
  }
  const connected = /* @__PURE__ */ new Set([principal[0].id.$ref]);
  for (const id of connected) for (const other of links.get(id)) connected.add(other);
  if (connected.size !== wires.length) return false;
  for (const word2 of input.flatMap(evidenceTokens)) {
    if (punctuation.has(word2)) continue;
    const count = available.get(word2) ?? 0;
    if (!count) return false;
    if (count === 1) available.delete(word2);
    else available.set(word2, count - 1);
  }
  return !available.size;
}
function createArithmeticGrounder({ grammarText, nativeIntents = false }) {
  const { wires } = parseSop(grammarText);
  const intents = wires.filter((wire) => wire.type === "arithmetic.intent");
  const intent = nativeIntents ? intents[0]?.name : void 0;
  if (nativeIntents && (intents.length !== 1 || typeof intent !== "string" || !/^answer\.[a-z][a-z0-9.-]{0,72}$/u.test(intent)))
    throw new TypeError("Expected the arithmetic desired fact contract");
  const operators = wires.filter((w) => w.type === "arithmetic.operator").flatMap(
    (w) => asList(w.surface).map((surface) => ({ op: w.op, precedence: w.precedence, words: tokens(surface) }))
  ).sort((a, b) => b.words.length - a.words.length);
  const wrappers = new Set(wires.filter((w) => w.type === "arithmetic.wrapper").flatMap((w) => asList(w.surface)));
  const frames2 = wires.filter((w) => w.type === "arithmetic.frame");
  const ground = (goal, { syntax, text } = {}) => {
    if (!Array.isArray(syntax) || syntax.length !== 1 || typeof text !== "string" || text.length > 16384 || !checkSemanticGoal(goal).ok) return unsupported;
    const { wires: meaning } = parseSop(goal);
    const kind = meaning[0].type.slice("semantic-goal.".length);
    if (!["task", "query", "suggestion"].includes(kind) || meaning.some((w) => w.polarity || w.given || w.depends)) return unsupported;
    const input = tokens(text);
    if (input.length > 96) return unsupported;
    if (["?", ".", "!"].includes(input.at(-1))) input.pop();
    const evidence = input.slice();
    if (input[0] === "please") input.shift();
    if (kind !== "task" && wrappers.has(input[0])) {
      input.shift();
      if (input[0] === ",") input.shift();
    }
    for (const frame of frames2.filter((f) => f.kind === kind)) {
      const expression = matchFrame(frame, input, operators);
      if (!expression) continue;
      const withoutCourtesy = evidence[0] === "please" ? evidence.slice(1) : evidence;
      try {
        if (!syntaxSupports(syntax[0], evidence, kind) && (withoutCourtesy === evidence || !syntaxSupports(syntax[0], withoutCourtesy, kind))) return unsupported;
      } catch {
        return unsupported;
      }
      const tool3 = "math.rational.evaluate";
      return {
        status: "grounded",
        skill: "arithmetic",
        tool: tool3,
        ...intent && { intent },
        requestText: cognitiveRequest(intent ?? tool3, { expression }),
        evidence: { frame: frame.id.$ref, syntax: syntax[0], semanticGoal: goal }
      };
    }
    return unsupported;
  };
  ground.recover = ({ text, syntax, unread, goals }) => {
    if (!Array.isArray(goals) || goals.length || !Array.isArray(unread) || unread.length)
      return unsupported;
    const semanticGoal = '@goal semantic-goal.query concept="amount" quantity=asked';
    const plan3 = ground(semanticGoal, { text, syntax });
    if (plan3.status !== "grounded") return unsupported;
    return { ...plan3, evidence: {
      ...plan3.evidence,
      semanticGoal,
      originalGoals: [],
      reconstruction: "complete arithmetic expression in the selected syntax"
    } };
  };
  return ground;
}

// skills/dialogue/history-reference.mjs
var list = (value) => value === void 0 ? [] : Array.isArray(value) ? value : [value];
var only = (node, fields6) => Object.keys(node ?? {}).every((key) => ["id", "type", ...fields6].includes(key));
var lower = (value) => typeof value === "string" ? value.toLowerCase() : "";
var actions = /* @__PURE__ */ new Set(["summarize", "recap"]);
var delivery = /* @__PURE__ */ new Set(["give", "provide", "show"]);
var nouns = /* @__PURE__ */ new Set(["summary", "recap", "overview"]);
var pronouns = /* @__PURE__ */ new Set(["them", "these", "those"]);
var lengths = /* @__PURE__ */ new Set(["brief", "short", "concise"]);
var syntaxModifiers = /* @__PURE__ */ new Set(["a", "the", ...lengths]);
var goalTypes = /* @__PURE__ */ new Set(["semantic-goal.query", "semantic-goal.task"]);
function syntaxReference(source3) {
  const documents = list(source3);
  if (documents.length !== 1 || typeof documents[0] !== "string" || documents[0].length > 8192)
    return null;
  const { wires } = parseSop(documents[0]);
  const root = wires[0];
  if (root?.type !== "syntax.clause" || root.form !== "imperative" || !only(root, ["form", "verb", "complement", "modifier"]) || !list(root.modifier).every((modifier) => lower(modifier) === "please"))
    return null;
  const byId = new Map(wires.map((wire) => [wire.id.$ref, wire]));
  const get = (ref6) => byId.get(ref6?.$ref);
  const reference = (node) => node?.type === "syntax.nominal" && only(node, ["head"]) && pronouns.has(lower(node.head));
  const verb = lower(root.verb);
  const complements = list(root.complement).map(get);
  if (actions.has(verb) && wires.length === 2 && complements.length === 1 && reference(complements[0]))
    return { verb, pronoun: lower(complements[0].head) };
  const relation3 = wires.find((wire) => wire.type === "syntax.relation");
  const summary = complements.find((node) => node?.type === "syntax.nominal" && nouns.has(lower(node.head)));
  if (!delivery.has(verb) || !summary || !only(summary, ["head", "dependent"]) || wires.length !== complements.length + 3 || complements.length > 2 || !complements.every((node) => node === summary || node?.type === "syntax.nominal" && lower(node.head) === "me" && only(node, ["head"])) || !list(summary.dependent).every((term2) => syntaxModifiers.has(lower(term2))) || lower(relation3?.marker) !== "of" || relation3.from?.$ref !== summary.id.$ref || !only(relation3, ["marker", "from", "to"]) || !reference(get(relation3.to)))
    return null;
  return { verb, pronoun: lower(get(relation3.to).head), noun: lower(summary.head) };
}
function isHistorySelectionRequest(goal, syntax) {
  if (typeof goal !== "string" || goal.length > 4096) return false;
  try {
    const witness = syntaxReference(syntax);
    if (!witness) return false;
    const { wires } = parseSop(goal);
    const root = wires[0];
    if (!goalTypes.has(root?.type) || root.concept !== witness.verb || root.agent !== "assistant" || !only(root, ["concept", "agent", "theme", "recipient", "manner"]) || root.recipient !== void 0 && root.recipient !== "user" || root.manner !== void 0 && root.manner !== "please")
      return false;
    const find = (ref6) => wires.find((wire) => wire.id.$ref === ref6?.$ref);
    const reference = (value) => {
      const node = find(value);
      if (node?.type !== "semantic-goal.query" || !only(node, ["concept", "possessor", "inferred"]))
        return false;
      return node.concept === witness.pronoun && node.possessor === void 0 || node.concept === "reply" && node.possessor === "assistant" && list(node.inferred).includes("concept");
    };
    if (!witness.noun)
      return root.theme === witness.pronoun ? wires.length === 1 : wires.length === 2 && reference(root.theme);
    const summary = find(root.theme);
    if (!goalTypes.has(summary?.type) || summary.concept !== witness.noun || !only(summary, ["concept", "possessor", "property"]) || !list(summary.property).every((term2) => lengths.has(term2)))
      return false;
    return summary.possessor === witness.pronoun ? wires.length === 2 : wires.length === 3 && reference(summary.possessor);
  } catch {
    return false;
  }
}

// skills/history-selection/index.mjs
var listTool = "history.list-turns";
var summarizeSelectionTool = "history.summarize-selection";
var maxRows = 50;
var boundedId = (value) => typeof value === "string" && /^[\w.:-]{1,160}$/u.test(value);
var positiveInteger = (value) => Number.isSafeInteger(value) && value > 0;
var nonnegativeInteger = (value) => Number.isSafeInteger(value) && value >= 0;
var observationFields = /* @__PURE__ */ new Set([
  "concept",
  "polarity",
  "tool",
  "input",
  "status",
  "complete",
  "usable",
  "epistemic",
  "value",
  "evidence",
  "summary"
]);
var pagination = (input) => isRecord(input) && Object.entries(input).every(([key, value]) => key === "limit" && positiveInteger(value) && value <= 1e3 || key === "offset" && nonnegativeInteger(value) && value <= 1e5);
function checkedSelection({ plan: plan3, response, turn, selectionEligible }) {
  const observation = response?.observation;
  const run = response?.result;
  const value = observation?.value;
  if (selectionEligible !== true || plan3?.tool !== listTool || response?.status !== "solved" || observation?.tool !== listTool || observation.status !== "ok" || observation.complete !== true || observation.usable !== true || observation.epistemic !== "observed" || observation.polarity !== "positive" || !isRecord(value) || !Array.isArray(value.rows) || value.rows.length > maxRows || Object.keys(value).length !== 4 || !nonnegativeInteger(value.offset) || value.nextOffset !== -1 || value.total !== value.offset + value.rows.length || !Object.keys(observation).every((key) => observationFields.has(key)) || observation.concept !== "cognition-result" || !Array.isArray(observation.evidence) || observation.evidence.length !== 0 || typeof observation.summary !== "string" || observation.summary.length > 256 || !pagination(observation.input) || (observation.input.offset ?? 0) !== value.offset || value.rows.length > (observation.input.limit ?? maxRows) || !boundedId(run?.executionId) || run.calls?.length !== 1 || run.observations?.length !== 1 || typeof run.traceText !== "string" || run.traceText.length > 32768)
    return null;
  const rows2 = [];
  for (const row of value.rows) {
    if (!isRecord(row) || Object.keys(row).length !== 4 || !positiveInteger(row.turn) || row.turn >= turn || rows2.length && row.turn <= rows2.at(-1).turn || typeof row.status !== "string" || !/^[a-z][a-z0-9_-]{0,63}$/u.test(row.status) || typeof row.requested !== "string" || row.requested.length > 256 || typeof row.effective !== "string" || row.effective.length > 256)
      return null;
    rows2.push(Object.freeze({ turn: row.turn, status: row.status }));
  }
  const [call] = run.calls;
  const [event] = run.observations;
  if (!boundedId(call?.operation) || call.tool !== listTool || call.handler !== listTool || event?.operation !== call.operation || event.tool !== listTool || !pagination(call.args?.input) || stableKey(call.args.input) !== stableKey(observation.input))
    return null;
  const accepted = parseSop(run.traceText).wires.some((wire) => wire.type === "agent.event" && wire.kind === "observed" && wire.operation === call.operation && wire.tool === listTool && wire.outcome === "ok");
  if (!accepted || stableKey(cognitiveResult(run, listTool)) !== stableKey(observation)) return null;
  return Object.freeze({
    rows: Object.freeze(rows2),
    source: Object.freeze({ tool: listTool, executionId: run.executionId, operation: call.operation, turn })
  });
}
function createHistorySelection() {
  let activeTurn;
  let selection;
  function beginTurn(turn) {
    if (!positiveInteger(turn) || activeTurn !== void 0 && turn < activeTurn) {
      selection = void 0;
      return;
    }
    activeTurn = turn;
    if (selection && selection.source.turn !== turn && selection.source.turn + 1 !== turn)
      selection = void 0;
  }
  function observe(event = {}) {
    selection = void 0;
    if (!positiveInteger(event.turn) || event.turn !== activeTurn) return;
    try {
      const candidate = checkedSelection(event);
      if (candidate) selection = Object.freeze({ ...candidate, receipt: globalThis.crypto.randomUUID() });
    } catch {
    }
  }
  function previous(turn) {
    return selection && turn === activeTurn && selection.source.turn + 1 === turn ? selection : null;
  }
  return {
    beginTurn,
    observe,
    previous,
    read: (receipt2) => {
      const entry = previous(activeTurn);
      return entry?.receipt === receipt2 ? entry : null;
    }
  };
}
var historySelectionTools = [{
  name: summarizeSelectionTool,
  family: "conversation-history",
  kind: "read",
  description: "Summarize the exact selection returned by the immediately previous verified turn-list read.",
  semantics: "Count recorded statuses in an immutable session-local selection. The source is the prior accepted history.list-turns observation.",
  limits: "At most 50 selected rows. The receipt expires after the immediately following user turn.",
  inputFields: [field("receipt", "string")],
  sample: { input: { receipt: "no-active-selection" }, expectedStatus: "not-found" },
  run(input, { historySelection } = {}) {
    const entry = isRecord(input) && Object.keys(input).length === 1 && typeof input.receipt === "string" && input.receipt.length === 36 && historySelection?.read(input.receipt);
    if (!entry)
      return result({}, "There is no verified history selection for that request.", {
        status: "not-found",
        epistemic: "summary"
      });
    const statuses = /* @__PURE__ */ new Map();
    const turnIds = [];
    for (const { turn, status: status2 } of entry.rows) {
      statuses.set(status2, (statuses.get(status2) ?? 0) + 1);
      turnIds.push(turn);
    }
    const statusCounts = Object.fromEntries(statuses);
    const counts = [...statuses].map(([status2, count]) => count + " " + status2);
    const summary = counts.length ? "The previous selection contains " + turnIds.length + " turns: " + counts.join(", ") + "." : "The previous selection contains 0 turns.";
    const provenance = { ...entry.source, turnIds };
    return result({ turns: turnIds.length, statusCounts, turnIds, source: entry.source }, summary, {
      epistemic: "summary",
      evidence: [provenance]
    });
  }
}];

// skills/dialogue/local-scope.mjs
var list2 = (value) => value === void 0 ? [] : Array.isArray(value) ? value : [value];
var lower2 = (value) => typeof value === "string" ? value.toLowerCase() : "";
var only2 = (node, names) => Object.keys(node ?? {}).every(
  (k) => k === "id" || k === "type" || names.includes(k)
);
var storage = /* @__PURE__ */ new Set(["saved", "stored", "recorded"]);
var history = /* @__PURE__ */ new Set(["turn", "turns"]);
var local = /* @__PURE__ */ new Set(["chat", "conversation", "workspace", "session"]);
var records = /* @__PURE__ */ new Set(["fact", "facts", "question", "questions", "task", "tasks", "turn", "turns", "conflict", "conflicts", "contradiction", "contradictions"]);
var historyScopes = /* @__PURE__ */ new Set(["chat", "conversation", "session"]);
var isBareNominal = (node) => node?.type === "syntax.nominal" && only2(node, ["head", "dependent"]);
function isLocalRecordProperty(value, noun) {
  return value === "workspace" && records.has(noun) && !history.has(noun) || historyScopes.has(value) && (history.has(noun) || noun === "history");
}
function isLocalScope(relation3, target) {
  return ["in", "within"].includes(lower2(relation3.marker)) && only2(relation3, ["marker", "from", "to"]) && target?.type === "syntax.nominal" && only2(target, ["head", "dependent"]) && local.has(lower2(target.head)) && list2(target.dependent).every((d) => ["the", "this", "current", "present", "our"].includes(lower2(d)));
}
function localScopeWitnesses(sources3) {
  const flags = /* @__PURE__ */ new Set();
  if (list2(sources3).length !== 1) return flags;
  let wires;
  try {
    ({ wires } = parseSop(list2(sources3)[0]));
  } catch {
    return flags;
  }
  const nodes = new Map(wires.map((w) => [w.id.$ref, w]));
  const get = (ref6) => nodes.get(ref6?.$ref);
  const relations = wires.filter((w) => w.type === "syntax.relation");
  const root = wires[0];
  const complements = list2(root?.complement).map(get);
  if (root?.type === "syntax.clause" && !root.negation) {
    const record2 = complements.length === 1 ? complements[0] : void 0;
    const relation3 = relations.length === 1 ? relations[0] : void 0;
    if (isBareNominal(record2)) {
      const noun = lower2(record2.head);
      const modifiers2 = list2(record2.dependent).map(lower2);
      for (const term2 of modifiers2)
        if (isLocalRecordProperty(term2, noun)) flags.add(`compound:${noun}:${term2}`);
      if (modifiers2.includes("our") && noun === "history" && modifiers2.some((term2) => historyScopes.has(term2)))
        flags.add("shared-history-compound");
    }
    if (root.form === "imperative" && only2(root, ["form", "verb", "complement"]) && complements.length === 2 && wires.length === 3 && complements.every(isBareNominal) && historyScopes.has(lower2(complements[0].head)) && list2(complements[0].dependent).every((d) => ["the", "this", "our", "current"].includes(lower2(d))) && history.has(lower2(complements[1].head))) flags.add(`split-history-compound:${lower2(complements[0].head)}`);
    if (root.form === "imperative" && list2(root.modifier).map(lower2).join(" ") === "instead" && only2(root, ["form", "verb", "modifier", "complement"]) && record2?.type === "syntax.nominal" && only2(record2, ["head", "dependent"]) && records.has(lower2(record2.head)) && relation3?.from?.$ref === record2.id.$ref && isLocalScope(relation3, get(relation3.to)) && list2(get(relation3.to).dependent).some((d) => ["this", "current", "present", "our"].includes(lower2(d)))) flags.add("local-scope-correction");
  }
  for (const w of wires) {
    if (w.type === "syntax.clause" && list2(w.modifier).map(lower2).join(" ") === "so far" && history.has(lower2(get(w.complement)?.head)))
      flags.add("history-to-date");
    if (w.type === "syntax.nominal" && history.has(lower2(w.head)) && list2(w.dependent).map(lower2).includes("previous"))
      flags.add("history-previous");
  }
  for (const rel of relations) {
    const parent = get(rel.from), child = get(rel.to);
    if (lower2(rel.marker) === "in" && local.has(lower2(child?.head)) && list2(child.dependent).some((d) => lower2(d) === "our"))
      flags.add("shared-local-scope");
    if (rel.marker !== void 0 || parent?.type !== "syntax.nominal" || child?.type !== "syntax.clause" || !["fact", "facts"].includes(lower2(parent.head)) || !only2(rel, ["from", "to"]))
      continue;
    const subject = get(child.subject);
    if (lower2(child.verb) === "know" && child.form === "declarative" && only2(child, ["form", "verb", "subject"]) && lower2(subject?.head) === "you" && only2(subject, ["head"]) && !relations.some((r) => r.from?.$ref === child.id.$ref)) {
      flags.add("known-workspace-fact");
      flags.add(rel.id.$ref);
    }
    const scope = relations.filter((r) => r.from?.$ref === child.id.$ref);
    if (storage.has(lower2(child.verb)) && child.form === "nonfinite" && only2(child, ["form", "verb"]) && scope.length === 1 && ["in", "within"].includes(lower2(scope[0].marker)) && local.has(lower2(get(scope[0].to)?.head)) && list2(get(scope[0].to).dependent).every(
      (d) => ["the", "this", "our", "current"].includes(lower2(d))
    )) {
      flags.add("stored-local-fact");
      flags.add(rel.id.$ref);
    }
  }
  return flags;
}

// skills/dialogue/index.mjs
var QUERY = "semantic-goal.query";
var TASK = "semantic-goal.task";
var types = /* @__PURE__ */ new Map([
  ["fact", "memory.list-facts"],
  ["question", "question.list"],
  ["task", "task.list"],
  ["conflict", "memory.find-conflicts"],
  ["contradiction", "memory.find-conflicts"],
  ["turn", "history.list-turns"]
]);
var summaries = /* @__PURE__ */ new Set(["history", "conversation", "chat", "session"]);
var tools = /* @__PURE__ */ new Set([...types.values(), "history.summarize"]);
var readActions = /* @__PURE__ */ new Set(["list", "show", "display", "enumerate", "retrieve", "find"]);
var summarizeActions = /* @__PURE__ */ new Set(["summarize", "recap"]);
var references = /* @__PURE__ */ new Set(["it", "they", "them", "those", "these", "one", "ones", "same"]);
var localScopes = /* @__PURE__ */ new Set(["workspace", "conversation", "session", "chat"]);
var localDeterminers = /* @__PURE__ */ new Set(["the", "this", "current", "present", "our"]);
var neutralTime = /* @__PURE__ */ new Set(["now", "currently", "still", "so far", "to date"]);
var neutralFrequency = /* @__PURE__ */ new Set(["again", "once more"]);
var recordProperties = /* @__PURE__ */ new Set(["current", "recorded", "stored"]);
var questionStatus = /* @__PURE__ */ new Map([
  ["open", "open"],
  ["unresolved", "open"],
  ["unanswered", "open"],
  ["pending", "open"],
  ["outstanding", "open"],
  ["resolved", "resolved"],
  ["answered", "resolved"],
  ["closed", "resolved"]
]);
var taskStatus = new Map(["active", "suspended", "completed", "cancelled"].map((status2) => [status2, status2]));
var statusByTool = /* @__PURE__ */ new Map([["question.list", questionStatus], ["task.list", taskStatus]]);
var participant = (slot, name) => slot.kind === "atom" && slot.value === name;
var items = (value) => value === void 0 ? [] : Array.isArray(value) ? value : [value];
var lower3 = (value) => typeof value === "string" ? value.toLowerCase() : "";
var detWords = /* @__PURE__ */ new Set(["the", "this", "these", "those", "all", "any", "which", "what"]);
var syntaxTypes2 = new Map([
  ...types,
  ["facts", types.get("fact")],
  ["questions", types.get("question")],
  ["tasks", types.get("task")],
  ["conflicts", types.get("conflict")],
  ["contradictions", types.get("contradiction")],
  ["turns", types.get("turn")]
]);
function syntaxEvidence(source3, tool3, scopeEvidence, projected) {
  const documents = items(source3).filter(Boolean);
  if (!documents.length)
    return { safe: true, referential: false };
  for (const doc of documents) {
    let wires;
    try {
      wires = parseSop(doc).wires;
    } catch {
      return { safe: false, referential: false };
    }
    const byId = new Map(wires.map((wire) => [wire.id.$ref, wire]));
    let referential = false, hasCategory = false;
    for (const wire of wires) {
      if (wire.type === "syntax.clause" && wire.negation)
        return { safe: false, referential: false };
      if (wire.type === "syntax.relation") {
        if (tool3 === "memory.list-facts" && scopeEvidence.has(wire.id.$ref)) continue;
        const target = byId.get(wire.to?.$ref);
        const parent = byId.get(wire.from?.$ref);
        const marker2 = lower3(wire.marker);
        const inCurrentScope = isLocalScope(wire, target);
        const nominalList = marker2 === "of" && lower3(parent?.head) === "list" && syntaxTypes2.get(lower3(target?.head)) === tool3;
        if (!inCurrentScope && !nominalList && !(marker2 === "for" && lower3(target?.head) === "me"))
          return { safe: false, referential: false };
        continue;
      }
      if (wire.type !== "syntax.nominal")
        continue;
      const noun = lower3(wire.head);
      if (tool3 === "history.summarize" && summaries.has(noun) && !items(wire.dependent).every((value) => {
        const word2 = lower3(value);
        return detWords.has(word2) || localDeterminers.has(word2) || scopeEvidence.has(`compound:${noun}:${word2}`);
      }))
        return { safe: false, referential: false };
      const nominalTool = syntaxTypes2.get(noun);
      if (nominalTool) {
        if (nominalTool !== tool3)
          return { safe: false, referential: false };
        hasCategory = true;
        const acceptedStatus = statusByTool.get(nominalTool);
        const modifiers2 = items(wire.dependent).map(lower3);
        const syntaxStatuses = new Set(modifiers2.filter((word2) => acceptedStatus?.has(word2)).map((word2) => acceptedStatus.get(word2)));
        if (!modifiers2.every((word2) => {
          return detWords.has(word2) || recordProperties.has(word2) || acceptedStatus?.has(word2) || scopeEvidence.has(`compound:${noun}:${word2}`) || word2 === "only" && syntaxStatuses.size === 1 && syntaxStatuses.has(projected?.input.status) || tool3 === "history.list-turns" && word2 === "previous" && scopeEvidence.has("history-previous");
        })) return { safe: false, referential: false };
      }
      referential ||= references.has(noun);
    }
    if (referential && !hasCategory)
      return { safe: true, referential: true };
  }
  return { safe: true, referential: false };
}
function assessGoal(wires, prior, scopeEvidence) {
  const root = wires[0];
  if (!root)
    return null;
  const byId = new Map(wires.map((wire) => [wire.id, wire]));
  const marked = /* @__PURE__ */ new Set([root.id]);
  const attrs = root.attrs;
  const fetch = readActions.has(attrs.concept);
  const summarize = summarizeActions.has(attrs.concept);
  const followup = root.type === "semantic-goal.answer" && attrs.focus === "only";
  if (![QUERY, TASK].includes(root.type) && !followup)
    return null;
  const dereference = (slot) => slot.kind === "ref" ? byId.get(slot.value.$ref) : void 0;
  const theme = root.slots.find((slot) => slot.key === "theme");
  const subject = fetch || summarize ? dereference(theme ?? {}) : root;
  const kind = subject?.attrs.concept ?? theme?.value;
  const semanticReference = typeof kind === "string" && references.has(kind) || subject && subject.id !== root.id && subject.attrs.concept === void 0;
  if (subject) marked.add(subject.id);
  const referenced = Boolean(semanticReference || followup);
  if (referenced && !prior)
    return { referenced };
  const tool3 = summarize && summaries.has(kind) ? "history.summarize" : referenced ? prior.tool : types.get(kind);
  if (!tool3 || !fetch && !summarize && root.type !== QUERY && !followup)
    return null;
  const input = referenced ? { ...prior.input } : {};
  const statuses = /* @__PURE__ */ new Set();
  const supportedStatuses = statusByTool.get(tool3);
  function recordStatus(value) {
    const status2 = supportedStatuses?.get(lower3(value));
    if (!status2) return false;
    statuses.add(status2);
    return true;
  }
  function scope(slot) {
    const node = dereference(slot);
    if (!node)
      return localScopes.has(lower3(slot.value));
    if (!localScopes.has(node.attrs.concept) || !node.slots.every((value) => ["concept", "inferred"].includes(value.key) || value.key === "property" && localDeterminers.has(lower3(value.value)) || value.key === "possessor" && participant(value, "user") && scopeEvidence.has("shared-local-scope")))
      return false;
    marked.add(node.id);
    return true;
  }
  function property(slot) {
    if (tool3 === "history.list-turns" && slot.value === "previous" && scopeEvidence.has("history-previous")) return true;
    if (recordProperties.has(lower3(slot.value)) || recordStatus(slot.value))
      return true;
    const node = dereference(slot);
    if (!node)
      return false;
    if (node.slots.every((value) => ["concept", "inferred"].includes(value.key)) && recordStatus(node.attrs.concept)) {
      marked.add(node.id);
      return true;
    }
    const predicate = node.attrs.concept;
    if (tool3 === "memory.list-facts" && predicate === "know" && scopeEvidence.has("known-workspace-fact") && node.slots.some((s) => s.key === "agent" && participant(s, "assistant")) && node.slots.every((s) => s.key === "concept" || s.key === "tense" && s.value === "present" || s.key === "agent" && participant(s, "assistant"))) {
      marked.add(node.id);
      return true;
    }
    if (tool3 === "memory.list-facts" && ["save", "store", "record"].includes(predicate) && scopeEvidence.has("stored-local-fact") && node.slots.some((s) => s.key === "location") && node.slots.every((s) => s.key === "concept" || s.key === "location" && scope(s))) {
      marked.add(node.id);
      return true;
    }
    const statusPredicate = ["be", "remain", "stay"].includes(predicate) && node.slots.every((value) => ["concept", "inferred"].includes(value.key) || value.key === "tense" && value.value === "present" || ["property", "manner"].includes(value.key) && supportedStatuses?.has(lower3(value.value)));
    if (!statusPredicate)
      return false;
    const values = node.slots.filter((value) => ["property", "manner"].includes(value.key));
    if (!values.length)
      return false;
    for (const value of values) recordStatus(value.value);
    marked.add(node.id);
    return true;
  }
  function followupTopic(slot) {
    const node = dereference(slot);
    if (!node || node.attrs.concept !== "reply" || !node.slots.every((value) => ["concept", "inferred"].includes(value.key) || value.key === "possessor" && participant(value, "assistant")))
      return false;
    marked.add(node.id);
    return true;
  }
  function supersededSource(slot) {
    const node = dereference(slot);
    if (!node || typeof node.attrs.concept !== "string" || !node.slots.every((value) => ["concept", "inferred"].includes(value.key)))
      return false;
    marked.add(node.id);
    return true;
  }
  function compoundScopeProperty(wire, value) {
    const noun = wire.attrs.concept;
    return wire === subject && (scopeEvidence.has(`compound:${noun}:${value}`) || scopeEvidence.has(`compound:${noun}s:${value}`));
  }
  function splitHistoryScope(slot) {
    const node = dereference(slot);
    return tool3 === "history.list-turns" && scopeEvidence.has(`split-history-compound:${node?.attrs.concept}`) && scope(slot);
  }
  function allowed4(slot, wire) {
    const { key, value, kind: lexicalKind } = slot;
    if (["concept", "inferred"].includes(key)) return true;
    if (key === "agent" && wire === root) return participant(slot, "assistant");
    if (key === "recipient" && wire === root) return participant(slot, "user") || splitHistoryScope(slot);
    if (key === "theme" && wire === root && (fetch || summarize)) return slot === theme;
    if (key === "theme" && wire === subject && wire !== root && tool3 === "history.list-turns" && scopeEvidence.has("shared-local-scope")) return scope(slot);
    if (key === "manner" && wire === root && tool3 === "history.list-turns" && value === "far" && scopeEvidence.has("history-to-date")) return true;
    if (key === "quantity") return lexicalKind === "atom" && ["all", "several"].includes(value);
    if (key === "polarity") return wire === root && root.type === QUERY && value === "asked";
    if (key === "tense") return value === "present";
    if (key === "property") return property(slot) || compoundScopeProperty(wire, value);
    if (key === "possessor" && wire === subject && tool3 === "history.summarize")
      return participant(slot, "user") && scopeEvidence.has("shared-history-compound");
    if (key === "location" || key === "whole") return scope(slot);
    if (key === "source" && scopeEvidence.has("local-scope-correction")) return supersededSource(slot);
    if (key === "time") return neutralTime.has(lower3(value));
    if (key === "frequency") return neutralFrequency.has(lower3(value));
    if (key === "manner") return lower3(value) === "please" || neutralTime.has(lower3(value)) || recordStatus(value) || wire === root && value === "instead" && scopeEvidence.has("local-scope-correction");
    if (key === "focus" && followup) return value === "only";
    if (key === "topic" && followup) return followupTopic(slot);
    return false;
  }
  if (!(subject && subject !== root ? [root, subject] : [root]).every((wire) => wire.slots.every((slot) => allowed4(slot, wire))) || marked.size !== wires.length || statuses.size > 1 || followup && statuses.size !== 1)
    return null;
  if (followup && attrs.concept !== void 0 && !references.has(attrs.concept) && types.get(attrs.concept) !== tool3)
    return null;
  if (statuses.size === 1) input.status = statuses.values().next().value;
  return { tool: tool3, input, referenced };
}
function safeRepeatInput(tool3, value) {
  if (!value || typeof value !== "object" || Array.isArray(value))
    return false;
  return Object.entries(value).every(([key, term2]) => key === "status" && [...statusByTool.get(tool3)?.values() ?? []].includes(term2));
}
function createDialogueGrounder({ ground, historySelection }) {
  let prior;
  function groundDialogue(source3, { syntax, turn } = {}) {
    if (historySelection && isHistorySelectionRequest(source3, syntax) && checkSemanticGoal(source3).ok) {
      const selection = historySelection.previous(turn);
      if (!selection) return {
        status: "needs_input",
        reason: "missing-history-selection",
        message: "Which archived turns should I summarize?"
      };
      const validated2 = ground(cognitiveRequest(summarizeSelectionTool, { receipt: selection.receipt }));
      return validated2.status === "grounded" && validated2.tool === summarizeSelectionTool ? { ...validated2, skill: "dialogue-history-selection", evidence: { source: selection.source } } : { status: "unmatched", reason: "history-selection-tool-unavailable" };
    }
    const initial2 = ground(source3);
    if (initial2.status === "grounded" && !tools.has(initial2.tool))
      return initial2;
    if (!["unmatched", "grounded"].includes(initial2.status))
      return initial2;
    const checked = checkSemanticGoal(source3);
    if (!checked.ok) return initial2;
    const scopeEvidence = localScopeWitnesses(syntax);
    const projected = assessGoal(checked.wires, prior, scopeEvidence);
    const tool3 = initial2.status === "grounded" ? initial2.tool : projected?.tool;
    if (!tool3) {
      return projected?.referenced ? { status: "ambiguous", reason: "missing-dialogue-antecedent", message: "Which records should I show?" } : initial2;
    }
    const evidence = syntaxEvidence(syntax, tool3, scopeEvidence, projected);
    if (!evidence.safe)
      return { status: "unmatched", reason: "unsupported-dialogue-scope" };
    if (evidence.referential && prior?.tool !== tool3)
      return { status: "ambiguous", reason: "missing-dialogue-antecedent", message: "Which records should I show?" };
    const referenced = projected?.referenced || evidence.referential;
    if (initial2.status === "grounded" && !referenced)
      return initial2;
    if (!projected?.tool) return initial2;
    const input = evidence.referential ? { ...prior.input, ...projected.input } : projected.input;
    const requestText = cognitiveRequest(projected.tool, input);
    const validated = ground(requestText);
    return validated.status === "grounded" && validated.tool === projected.tool ? { ...validated, skill: "dialogue-read", projection: referenced ? "continued-query" : "local-record-query" } : initial2;
  }
  function observe(event = {}) {
    historySelection?.observe(event);
    const { plan: plan3, response } = event;
    const tool3 = plan3?.tool;
    const input = response?.observation?.input;
    prior = response?.status === "solved" && tools.has(tool3) && safeRepeatInput(tool3, input) ? { tool: tool3, input: { ...input } } : void 0;
  }
  return { ground: groundDialogue, observe };
}

// skills/dialogue/workspace-read.mjs
var fields = (keys) => Object.fromEntries(Object.entries(keys).map(([key, type]) => [key, { type, required: true }]));
var schema2 = {
  "workspace-read.category": { fields: fields({ noun: "term", scope: "term", intent: "string", mode: "string" }) },
  "workspace-read.filter": { fields: { ...fields({ category: "ref", term: "term", status: "string" }), predicate: { type: "term" } } },
  "workspace-read.scope": { fields: fields({ noun: "term", relation: "term", owner: "term", recipient: "term" }) },
  "workspace-read.view": { fields: { ...fields({ category: "ref", kind: "string" }), field: { type: "term" } } },
  "workspace-read.descriptor": { fields: fields({ category: "ref", concept: "term" }) }
};
var list3 = (value) => value === void 0 ? [] : [value].flat();
var lower4 = (value) => typeof value === "string" ? value.toLowerCase() : "";
var only3 = (wire, keys) => Boolean(wire) && Object.keys(wire).every((key) => ["id", "type", ...keys].includes(key));
var allowed = (set, word2) => set.has(lower4(word2));
var words = (text) => lower4(text).match(/[\p{L}\p{N}]+/gu) ?? [];
var neutral = /* @__PURE__ */ new Set(["the", "a", "an", "all", "this", "our", "my", "current", "present"]);
var sources = /* @__PURE__ */ new Set(["workspace", "chat", "conversation", "session"]);
var general = /* @__PURE__ */ new Set(["in", "within"]);
var safeField = /* @__PURE__ */ new Set(["id", "identity", "text", "status", "turn", "requested", "value"]);
var listVerbs = /* @__PURE__ */ new Set(["list", "show", "display", "enumerate", "retrieve", "find"]);
var summaryVerbs = /* @__PURE__ */ new Set(["summarize", "recap"]);
var summaryNouns = /* @__PURE__ */ new Set(["summary", "recap"]);
var be = /* @__PURE__ */ new Set(["be", "am", "is", "are"]);
var wh = /* @__PURE__ */ new Set(["which", "what", "how many"]);
var recordNeutral = /* @__PURE__ */ new Set(["recorded", "stored", "current"]);
var queryType = "semantic-goal.query";
var taskType = "semantic-goal.task";
function configurations(source3, routingText, definitions) {
  if (typeof source3 !== "string" || source3.length > 16384 || typeof routingText !== "string" || routingText.length > 65536) {
    throw TypeError("Expected bounded workspace read declarations");
  }
  const { wires } = parseSop(source3);
  if (validateWires(wires, schema2).length) throw TypeError("Invalid workspace read declarations");
  const routing = parseSop(routingText).wires;
  const declarations = new Map(routing.filter((wire) => wire.type === "routing.intent").map((wire) => [wire.name, wire.id.$ref]));
  const providers = new Map(definitions.map((tool3) => [tool3.name, tool3]));
  const byId = /* @__PURE__ */ new Map();
  const categories = /* @__PURE__ */ new Map();
  const scopes2 = /* @__PURE__ */ new Map();
  for (const spec of wires.filter((wire) => wire.type === "workspace-read.category")) {
    const choices = routing.filter((effect) => effect.type === "routing.effect" && effect.intent?.$ref === declarations.get(spec.intent)).map((effect) => providers.get(effect.tool));
    if (!choices.length || choices.some((tool3) => tool3?.kind !== "read") || !["records", "summary"].includes(spec.mode)) {
      throw TypeError("Workspace intent requires declared read providers: " + spec.intent);
    }
    const category = {
      ...spec,
      scopes: new Set(list3(spec.scope)),
      statuses: /* @__PURE__ */ new Map(),
      predicates: /* @__PURE__ */ new Map(),
      descriptors: /* @__PURE__ */ new Set(),
      scopeSpecs: scopes2,
      views: /* @__PURE__ */ new Map(),
      providers: choices.map((tool3) => tool3.name),
      tool: choices[0].name,
      acceptsStatus: choices.every((tool3) => tool3.inputFields.some((field3) => field3.name === "status" && field3.datatype === "string"))
    };
    byId.set(spec.id.$ref, category);
    for (const noun of list3(spec.noun)) {
      if (categories.has(noun)) throw TypeError("Duplicate workspace record category: " + noun);
      categories.set(noun, category);
    }
  }
  for (const row of wires.filter((wire) => wire.type === "workspace-read.filter")) {
    const category = byId.get(row.category.$ref);
    if (!category?.acceptsStatus) throw TypeError("Invalid native workspace status contract");
    for (const term2 of list3(row.term)) {
      if (category.statuses.has(term2)) throw TypeError("Duplicate workspace status alias: " + term2);
      category.statuses.set(term2, row.status);
    }
    for (const predicate of list3(row.predicate)) {
      if (category.predicates.has(predicate)) throw TypeError("Duplicate workspace state predicate");
      category.predicates.set(predicate, row.status);
    }
  }
  for (const row of wires.filter((wire) => wire.type === "workspace-read.scope")) {
    for (const noun of list3(row.noun)) {
      if (scopes2.has(noun) || !sources.has(noun) || list3(row.owner).some((role) => role !== "user") || list3(row.recipient).some((role) => role !== "user")) throw TypeError("Unsupported workspace authority");
      scopes2.set(noun, { relations: new Set(list3(row.relation)), owners: new Set(list3(row.owner)), recipients: new Set(list3(row.recipient)) });
    }
  }
  for (const row of wires.filter((wire) => wire.type === "workspace-read.descriptor")) {
    const category = byId.get(row.category.$ref);
    if (!category || category.mode !== "records") throw TypeError("Invalid descriptor category");
    for (const concept of list3(row.concept)) category.descriptors.add(concept);
  }
  for (const row of wires.filter((wire) => wire.type === "workspace-read.view")) {
    const category = byId.get(row.category.$ref), keys = list3(row.field);
    if (!category || category.views.has(row.kind) || !["rows", "count", "status-summary"].includes(row.kind) || keys.some((key) => !safeField.has(key)) || row.kind === "rows" !== Boolean(keys.length) || row.kind === "status-summary" !== (category.mode === "summary")) throw TypeError("Invalid workspace result view");
    category.views.set(row.kind, keys);
  }
  return categories;
}
function semanticMeaning(checked, categories) {
  const byId = new Map(checked.wires.map((wire) => [wire.id, wire]));
  const root = byId.get(checked.root);
  if (![queryType, taskType].includes(root.type)) return null;
  const used = /* @__PURE__ */ new Set([root.id]);
  const byRef = (slot) => byId.get(slot.value?.$ref);
  const verb = root.attrs.concept;
  const fetched = listVerbs.has(verb), summarizing = summaryVerbs.has(verb);
  const existential = verb === "be" && root.type === queryType;
  const theme = byRef(root.slots.find((slot) => slot.key === "theme") ?? {});
  const desired = theme && categories.get(theme.attrs.concept);
  const state = desired?.predicates.get(verb);
  const nominal4 = verb === "summary" ? root : verb === "give" && theme?.attrs.concept === "summary" ? theme : null;
  const summaryScope = nominal4 && byRef(nominal4.slots.find((slot) => slot.key === "possessor") ?? {});
  const role = fetched || summarizing || state ? "theme" : existential ? "agent" : null;
  const item = summaryScope ?? (role ? byRef(root.slots.find((slot) => slot.key === role) ?? {}) : root);
  const category = categories.get(item?.attrs.concept);
  const summary = summarizing || Boolean(nominal4);
  if (!category || summary !== (category.mode === "summary") || !summary && item === root && root.type !== queryType || state && root.type !== queryType) return null;
  let scope = void 0, count = false, status2 = state ?? null;
  used.add(item.id);
  function markScope(noun, owner) {
    if (!category.scopes.has(noun) || scope && scope.noun !== noun) return false;
    scope = { noun, owner: owner ?? scope?.owner };
    return true;
  }
  function scopeNode(node) {
    const noun = node?.attrs.concept;
    const policy = category.scopeSpecs.get(noun);
    if (!category.scopes.has(noun) || node.type !== queryType || !node.slots.every((field3) => field3.key === "concept" || field3.key === "inferred" || field3.key === "relation" && policy?.relations.has(field3.value) || field3.key === "property" && allowed(neutral, field3.value) || field3.key === "possessor" && field3.kind === "atom" && (policy?.owners.has(field3.value) ?? field3.value === "user"))) return false;
    used.add(node.id);
    return markScope(noun, node.attrs.possessor);
  }
  const isScope = (slot) => slot.kind === "ref" ? scopeNode(byRef(slot)) : slot.kind === "string" && markScope(slot.value);
  const stateValue = (value) => {
    if (!value || status2 && status2 !== value) return false;
    status2 = value;
    return true;
  };
  function descriptor(node) {
    if (node?.type !== queryType || used.has(node.id)) return false;
    const concept = node.attrs.concept, predicate = category.predicates.get(concept);
    if (!predicate && !category.descriptors.has(concept)) return false;
    if (!node.slots.every((slot) => slot.key === "concept" || slot.key === "tense" && slot.value === "present" || ["location", "source", "whole"].includes(slot.key) && isScope(slot))) return false;
    used.add(node.id);
    return !predicate || stateValue(predicate);
  }
  function accepts(slot, wire) {
    const { key, value, kind } = slot;
    if (["concept", "inferred"].includes(key)) return true;
    if (wire === root && key === role) return byRef(slot) === item;
    if (wire === root && key === "agent") return kind === "atom" && value === "assistant";
    if (wire === root && ["beneficiary", "recipient"].includes(key))
      return kind === "atom" && category.scopeSpecs.size > 0 && value === "user";
    if (key === "tense") return value === "present";
    if (key === "time") return category.views.size > 0 && kind === "string" && ["now", "currently"].includes(value);
    if (["location", "whole"].includes(key) || key === "source" && category.scopeSpecs.size)
      return isScope(slot);
    if (wire === item && key === "quantity" && kind === "atom") {
      if (value === "asked") {
        count = true;
        return category.mode === "records";
      }
      return ["several", "all"].includes(value);
    }
    if (wire === item && key === "property") {
      if (kind === "ref") return descriptor(byRef(slot));
      if (kind !== "string") return false;
      if (category.scopes.has(value)) return markScope(value);
      return category.statuses.has(value) ? stateValue(category.statuses.get(value)) : recordNeutral.has(value);
    }
    return false;
  }
  if (nominal4) {
    if (!category.views.has("status-summary") || !nominal4.slots.every((slot) => slot.key === "concept" || slot.key === "property" && slot.value === "status" || slot.key === "possessor" && byRef(slot) === item) || nominal4.attrs.property !== "status" || !scopeNode(item)) return null;
    used.add(nominal4.id);
    if (nominal4 !== root && !root.slots.every((slot) => slot.key === "theme" && byRef(slot) === nominal4 || accepts(slot, root))) return null;
  } else if (summary && category.scopeSpecs.has(item.attrs.concept) && item !== root) {
    if (!scopeNode(item) || !root.slots.every((slot) => accepts(slot, root))) return null;
  } else if (![.../* @__PURE__ */ new Set([root, item])].every((wire) => wire.slots.every((slot) => accepts(slot, wire)))) return null;
  if (used.size !== checked.wires.length) return null;
  if (summary && item.attrs.concept !== "history" && !scope) markScope(item.attrs.concept);
  if (!scope) return null;
  const recipients = partsOf(root, ["recipient", "beneficiary"]);
  if (recipients.some((slot) => !category.scopeSpecs.get(scope.noun)?.recipients?.has(slot.value))) return null;
  return { category, status: status2, count, scope, recipient: recipients[0]?.value };
}
var partsOf = (wire, roles) => wire.slots.filter((slot) => roles.includes(slot.key));
function readSyntax(syntax) {
  if (!Array.isArray(syntax) || syntax.length !== 1 || typeof syntax[0] !== "string" || syntax[0].length > 8192) return null;
  try {
    return parseSop(syntax[0]).wires;
  } catch {
    return null;
  }
}
function syntaxVeto(wires, meaning) {
  if (!wires) return false;
  const clauses = wires.filter((wire) => wire.type === "syntax.clause");
  if (clauses.length !== 1 || clauses[0].negation) return true;
  const byId = new Map(wires.map((wire) => [wire.id.$ref, wire]));
  return wires.some((wire) => {
    if (wire.type !== "syntax.relation") return false;
    const target = byId.get(wire.to?.$ref);
    const marker2 = lower4(wire.marker);
    const noun = lower4(target?.head);
    if (general.has(marker2) || meaning.category.scopeSpecs.get(noun)?.relations.has(marker2))
      return !meaning.category.scopes.has(noun) || list3(target?.dependent).some((word2) => !allowed(neutral, word2) && lower4(word2) !== "my");
    return !(marker2 === "of" && meaning.category.mode === "summary" && (meaning.category.scopes.has(lower4(target?.head)) || lower4(target?.head) === "history"));
  });
}
function syntaxMeaning(wires, categories, text) {
  if (!wires) return null;
  const byId = new Map(wires.map((wire) => [wire.id.$ref, wire]));
  const get = (ref6) => byId.get(ref6?.$ref);
  const clause4 = wires.find((wire) => wire.type === "syntax.clause");
  if (!only3(clause4, ["form", "verb", "auxiliary", "subject", "complement", "modifier"])) return null;
  const imperative = clause4.form === "imperative", interrogative = clause4.form === "interrogative";
  const modifiers2 = list3(clause4.modifier).map(lower4).filter((word2) => word2 !== "please");
  if (!imperative && !interrogative || !interrogative && modifiers2.length) return null;
  const verb = lower4(clause4.verb);
  const aux = lower4(clause4.auxiliary);
  const complements = list3(clause4.complement).map(get);
  const normal = imperative && (listVerbs.has(verb) || summaryVerbs.has(verb)) && complements.length === 1;
  const give = imperative && verb === "give" && complements.length === 2 && lower4(complements[0]?.head) === "me" && only3(complements[0], ["head"]) && summaryNouns.has(lower4(complements[1]?.head));
  const used = /* @__PURE__ */ new Set([clause4]);
  const relations = wires.filter((wire) => wire.type === "syntax.relation");
  const edges = (node, markers) => relations.filter((wire) => only3(wire, ["marker", "from", "to"]) && get(wire.from) === node && markers.has(lower4(wire.marker)));
  let item = interrogative ? get(clause4.subject) : normal ? complements[0] : give ? complements[1] : null;
  if (!only3(item, ["head", "dependent"]) || item.type !== "syntax.nominal") return null;
  used.add(item);
  if (give) {
    if (!list3(item.dependent).every((word2) => allowed(neutral, word2))) return null;
    used.add(complements[0]);
    const links = edges(item, /* @__PURE__ */ new Set(["of"]));
    if (links.length !== 1) return null;
    used.add(links[0]);
    item = get(links[0].to);
    if (!only3(item, ["head", "dependent"]) || item.type !== "syntax.nominal") return null;
    used.add(item);
  }
  const category = categories.get(lower4(item.head));
  if (!category || (give || summaryVerbs.has(verb)) !== (category.mode === "summary")) return null;
  const determinants = list3(item.dependent).flatMap(words);
  const marker2 = determinants.slice(0, 2).join(" ") === "how many" ? "how many" : determinants[0];
  if (interrogative && (!wh.has(marker2) || complements.length > 0 || !be.has(aux || verb))) return null;
  const qualifiers = interrogative ? determinants.slice(marker2 === "how many" ? 2 : 1) : determinants;
  let status2 = null, scope = category.mode === "summary" && category.scopes.has(lower4(item.head));
  const containsStatus = (term2) => category.statuses.get(term2);
  if (modifiers2.length > 1 || modifiers2.some((term2) => !containsStatus(term2))) return null;
  qualifiers.push(...modifiers2);
  if (interrogative && aux && !be.has(verb)) qualifiers.push(verb);
  for (const qualifier of qualifiers) {
    if (category.scopes.has(qualifier)) scope = true;
    else if (containsStatus(qualifier) && (!status2 || status2 === containsStatus(qualifier))) status2 = containsStatus(qualifier);
    else if (!neutral.has(qualifier) && !(qualifier === "only" && qualifiers.some(containsStatus)) && !recordNeutral.has(qualifier)) return null;
  }
  for (const node of [item, clause4]) {
    for (const relation3 of edges(node, category.mode === "summary" ? /* @__PURE__ */ new Set([...general, "of"]) : general)) {
      const endpoint = get(relation3.to);
      if (!only3(endpoint, ["head", "dependent"]) || endpoint.type !== "syntax.nominal" || !category.scopes.has(lower4(endpoint.head)) || !list3(endpoint.dependent).every((word2) => allowed(neutral, word2))) return null;
      used.add(relation3);
      used.add(endpoint);
      scope = true;
    }
  }
  if (!scope || used.size !== wires.length) return null;
  const remaining = words(text);
  const witnessed = syntaxTokens(wires);
  if (remaining.sort().join(" ") !== witnessed.sort().join(" ")) return null;
  return { category, status: status2, count: marker2 === "how many" };
}
function syntaxTokens(wires) {
  return wires.flatMap((wire) => [
    ...list3(wire.head),
    ...list3(wire.dependent),
    ...list3(wire.verb),
    ...list3(wire.auxiliary),
    ...list3(wire.modifier),
    ...list3(wire.marker)
  ].flatMap(words));
}
function createWorkspaceReadProjector({ source: source3, routingText, definitions }) {
  const categories = configurations(source3, routingText, definitions);
  return (reading2, { text, mode = "tolerant" } = {}) => {
    if (typeof text !== "string" || !text.trim() || text.length > 512 || reading2?.error || !Array.isArray(reading2?.unread) || reading2.unread.length !== 0 || reading2.goals?.length !== 1) return null;
    const sop = reading2.goals[0]?.sop;
    if (typeof sop !== "string" || sop.length > 8192) return null;
    const checked = checkSemanticGoal(sop);
    if (!checked.ok || ![queryType, taskType].includes(checked.wires[0]?.type) || checked.wires.some((wire) => wire.slots.some((slot) => ["depends", "given", "condition", "concession", "exception", "either", "modality"].includes(slot.key) || slot.key === "polarity" && slot.value === "negative"))) return null;
    const primary = semanticMeaning(checked, categories);
    const syntax = mode === "strict" ? null : readSyntax(reading2.syntax);
    if (primary && syntaxVeto(syntax, primary)) return null;
    const corroborated = syntaxMeaning(syntax, categories, text);
    if (primary && corroborated && (primary.category !== corroborated.category || primary.status && primary.status !== corroborated.status || primary.count && !corroborated.count)) return null;
    const selected = primary ?? corroborated;
    if (!selected) return null;
    if (!primary) {
      const root = checked.wires.find((wire) => wire.id === checked.root);
      const verb = root.attrs.concept;
      const readAction = listVerbs.has(verb) || summaryVerbs.has(verb) || verb === "give" && selected.category.mode === "summary";
      if (root.type === taskType && !readAction) return null;
      if (!checked.wires.some((wire) => categories.get(wire.attrs.concept) === selected.category)) return null;
    }
    const { category } = selected;
    const surface = words(text);
    if (category.views.size && (surface.some((word2) => [
      "other",
      "another",
      "external",
      "shared",
      "foreign",
      "yesterday",
      "tomorrow",
      "last",
      "previous",
      "and",
      "or",
      "without",
      "except"
    ].includes(word2)) || syntax && surface.slice().sort().join(" ") !== syntaxTokens(syntax).sort().join(" "))) return null;
    if (!surface.some((word2) => category.scopes.has(word2))) return null;
    const status2 = selected.status || corroborated?.status;
    const statedStatuses = new Set(surface.map((word2) => category.statuses.get(word2)).filter(Boolean));
    if (status2 && !statedStatuses.has(status2) || [...statedStatuses].some((stated) => stated !== status2)) return null;
    const count = selected.count || corroborated?.count;
    if (!count && surface.some((word2, index) => word2 === "how" && surface[index + 1] === "many")) return null;
    const recovered = !primary || !primary.status && status2 || !primary.count && count;
    const kind = category.mode === "summary" ? "status-summary" : count ? "count" : "rows";
    const view = category.views.has(kind) && { kind, fields: category.views.get(kind), providers: category.providers, status: status2 };
    const input = { ...status2 && { status: status2 }, ...(category.mode === "summary" || view && count) && { limit: 1e3 } };
    return {
      status: "grounded",
      intent: category.intent,
      tool: category.tool,
      requestText: cognitiveRequest(category.intent, input),
      skill: "workspace-read",
      evidence: {
        originalSemanticGoal: sop,
        projection: recovered ? "syntax-corroborated" : "semantic",
        ...count && { requestedView: "count" },
        ...view && { view, scope: selected.scope, recipient: selected.recipient ?? null },
        ...recovered && { syntax: reading2.syntax[0] }
      }
    };
  };
}
function describeWorkspaceView(plan3, response) {
  const view = plan3.evidence?.view;
  if (plan3.skill !== "workspace-read" || !view) return void 0;
  const receipt2 = response.observation;
  if (response.status !== "solved" || receipt2?.status === "partial") return void 0;
  const fail = "I could not verify the requested workspace view.";
  if (!view.providers.includes(receipt2?.tool) || receipt2.status !== "ok" || receipt2.complete !== true || receipt2.usable !== true) return fail;
  const result2 = receipt2.value;
  if (!result2 || typeof result2 !== "object" || Array.isArray(result2)) return void 0;
  const accepted = ["observed", "entailed"].includes(receipt2.epistemic) || view.kind === "status-summary" && receipt2.epistemic === "summary";
  if (!accepted) return fail;
  if (view.kind === "status-summary") {
    const { turns, statusCounts } = result2;
    const counts = Object.entries(statusCounts ?? {});
    if (!Number.isSafeInteger(turns) || turns < 0 || counts.some(([status2, count]) => !/^[-a-z_]+$/u.test(status2) || !Number.isSafeInteger(count) || count < 0) || counts.reduce((n, [, count]) => n + count, 0) !== turns) return fail;
    return "Execution status summary: " + turns + (turns === 1 ? " turn" : " turns") + (counts.length ? " \xB7 " + counts.map(([status2, count]) => count + " " + status2.replaceAll("_", " ")).join(" \xB7 ") : "") + ".";
  }
  const { rows: rows2, total, offset, nextOffset } = result2;
  if (!Number.isSafeInteger(total) || total < 0 || !Array.isArray(rows2) || rows2.length !== total || offset !== 0 || nextOffset !== -1 || (receipt2.input?.status ?? null) !== (view.status ?? null) || view.status && rows2.some((row) => row.status !== view.status)) return fail;
  const header = total + (total === 1 ? " matching record." : " matching records.");
  if (view.kind === "count") return header;
  const rendered = rows2.map((row) => view.fields.map((key) => {
    const value = row[key];
    if (key === "value") return value !== void 0 ? JSON.stringify(value) : null;
    if (key === "turn") return Number.isSafeInteger(value) ? "Turn " + value : null;
    return typeof value === "string" ? value : null;
  }));
  if (rendered.some((row) => row.includes(null))) return fail;
  return [header, ...rendered.map((row) => row.join(" \xB7 "))].join("\n");
}

// skills/factual/keys.mjs
function normalizeKey(value) {
  if (typeof value !== "string" || !value.trim() || value.length > 256) return null;
  const key = value.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  return key || null;
}

// skills/factual/index.mjs
var ASSOCIATION = /* @__PURE__ */ new Set(["have", "use"]);
var list4 = (value) => value == null ? [] : Array.isArray(value) ? value : [value];
var QUERY2 = "semantic-goal.query";
var MAX_WIRES = 24;
var QUERY_LIMIT = 16;
var ROOT_FIELDS = /* @__PURE__ */ new Set(["id", "type", "concept", "possessor", "whole", "purpose", "property", "tense", "inferred"]);
var ENTITY_FIELDS = /* @__PURE__ */ new Set(["id", "type", "concept", "name", "animacy", "gender"]);
var LINK_FIELDS = /* @__PURE__ */ new Set(["id", "type", "concept", "agent", "tense"]);
var allows = (wire, fields6) => Object.keys(wire).every((key) => fields6.has(key));
var unresolved = (status2, summary, value = {}) => result(value, summary, { status: status2, epistemic: "summary" });
function namesOf(wire) {
  if (!wire || ![QUERY2, "semantic-goal.info"].includes(wire.type) || !allows(wire, ENTITY_FIELDS)) return [];
  const names = list4(wire.name);
  if (names.length && names.every((name) => typeof name === "string" && name.length > 0)) return [names.join(" ")];
  return typeof wire.concept === "string" && !wire.possessor && !wire.theme ? [wire.concept] : [];
}
function readFactualQuery(sop) {
  if (typeof sop !== "string" || sop.length > 8192) return null;
  let wires;
  try {
    ({ wires } = parseSop(sop));
  } catch {
    return null;
  }
  const [root] = wires;
  if (root?.type !== QUERY2 || wires.length > MAX_WIRES || typeof root.concept !== "string") return null;
  if (!allows(root, ROOT_FIELDS) || root.tense !== void 0 && root.tense !== "present") return null;
  const byId = new Map(wires.map((wire) => [wire.id.$ref, wire]));
  const entities = [], modifiers2 = [], consumed = /* @__PURE__ */ new Set([root.id.$ref]);
  function addEntity(value) {
    if (typeof value === "string" && !["user", "assistant", "asked"].includes(value)) {
      entities.push(value);
      return true;
    }
    if (!value?.$ref) return false;
    const names = namesOf(byId.get(value.$ref));
    if (!names.length) return false;
    entities.push(...names);
    consumed.add(value.$ref);
    return true;
  }
  if (["possessor", "whole", "purpose"].some((slot) => !list4(root[slot]).every(addEntity))) return null;
  for (const property of list4(root.property)) {
    if (typeof property === "string") {
      modifiers2.push(property);
      continue;
    }
    const relation3 = byId.get(property?.$ref);
    if (relation3?.type !== QUERY2 || !ASSOCIATION.has(relation3.concept) || !allows(relation3, LINK_FIELDS) || relation3.tense !== void 0 && relation3.tense !== "present" || !list4(relation3.agent).every(addEntity)) return null;
    consumed.add(relation3.id.$ref);
  }
  const entity = [...new Set(entities.map(normalizeKey).filter(Boolean))];
  const attribute = normalizeKey([...modifiers2, root.concept].join(" "));
  const postpositive = modifiers2.length === 1 ? normalizeKey(root.concept + " " + modifiers2[0]) : attribute;
  return entity.length === 1 && attribute && consumed.size === wires.length ? { entity: entity[0], attribute, ...postpositive !== attribute && { alternativeAttribute: postpositive } } : null;
}
function groundLegacyFactualQuery(sop) {
  return readFactualQuery(sop) ? {
    status: "grounded",
    tool: "knowledge.lookup-fact",
    skill: "entity-attribute",
    requestText: cognitiveRequest("knowledge.lookup-fact", { sop })
  } : { status: "unmatched" };
}
async function records2(store, pattern, signal, snapshot = null) {
  signal?.throwIfAborted();
  let page;
  try {
    page = await store.query(pattern, { limit: QUERY_LIMIT, maxExamined: 128, signal, snapshot });
  } catch (error) {
    if (error.code === "stale_cursor") return { records: [], complete: false };
    throw error;
  }
  signal?.throwIfAborted();
  if (!Array.isArray(page.records) || typeof page.complete !== "boolean" || typeof page.snapshot !== "string" || snapshot !== null && page.snapshot !== snapshot) throw Error("Invalid fact-store result");
  return page;
}
async function answerFactualQuery(sop, { store, signal } = {}) {
  const request = readFactualQuery(sop);
  if (!request) return unresolved("unsupported", "This lookup needs a semantic query for one entity and one attribute.");
  if (typeof store?.query !== "function") return unresolved("unavailable", "The host has no factual knowledge store.");
  const entityPage = await records2(store, { concept: "world-entity-alias", alias: request.entity }, signal);
  if (!entityPage.complete) return unresolved("partial", "Entity lookup did not complete within the fact-store budget.", request);
  const entities = entityPage.records.map((row) => row.fact);
  if (entities.length === 0) return unresolved("unknown", "There is no known entity for this name in the registered facts.", request);
  if (entities.length > 1) return unresolved("ambiguous", "This name matches more than one entity.", { ...request, options: entities.map((entity2) => entity2.label) });
  const [entity] = entities;
  const attributes = /* @__PURE__ */ new Map();
  for (const alias of [request.attribute, request.alternativeAttribute].filter(Boolean)) {
    const page2 = await records2(store, { concept: "world-attribute-alias", alias }, signal, entityPage.snapshot);
    if (!page2.complete) return unresolved("partial", "Attribute lookup did not complete within the fact-store budget.", request);
    for (const { fact } of page2.records) attributes.set(fact.attribute, fact);
  }
  if (!attributes.size) return unresolved("unknown", "This attribute is absent from the registered vocabulary.", request);
  if (attributes.size > 1) return unresolved("ambiguous", "This name matches more than one attribute.", request);
  const [attribute] = attributes.values();
  const page = await records2(store, { concept: "world-attribute", entity: entity.entity, attribute: attribute.attribute }, signal, entityPage.snapshot);
  if (!page.complete) return unresolved("partial", "Fact lookup did not complete within the fact-store budget.", request);
  if (!page.records.length) return unresolved("unknown", "The registered source has no value for this entity and attribute.", request);
  const values = page.records.map(({ fact, id, source: source3, observedAt }) => ({
    value: fact.value,
    ...fact.unit && { unit: fact.unit },
    id,
    source: source3,
    observedAt: observedAt ?? null
  }));
  const shown = values.map(({ value, unit }) => unit ? value + " " + unit : value).join(", ");
  const sources3 = [...new Set(values.map(({ source: source3 }) => source3))];
  return result(
    { entity: entity.label, attribute: attribute.attribute, values },
    attribute.label + " of " + entity.label + " is " + shown + ". Source " + sources3.join(", ") + ".",
    {
      epistemic: "observed",
      evidence: values.map(({ id, source: source3, observedAt }) => ({ id, source: source3, observedAt }))
    }
  );
}
var factualTools = Object.freeze([{
  name: "knowledge.lookup-fact",
  family: "knowledge",
  kind: "read",
  inputFields: [field("sop", "string", true, "A semantic-goal query about a named entity and attribute.")],
  description: "Read an exact attribute of a named entity from an imported factual knowledge package.",
  semantics: "A successful result reports source-asserted values. Unmatched and ambiguous names remain unresolved.",
  limits: "A bounded scalar semantic query and at most 16 returned facts per store lookup.",
  sample: { input: { sop: '@g semantic-goal.query concept="capital" possessor="Andorra"' } },
  async run(input, { factualStore, signal } = {}) {
    const answer = await answerFactualQuery(input?.sop, { store: factualStore, signal });
    if (["ok", "partial"].includes(answer.status)) return answer;
    const status2 = ["unsupported", "unavailable"].includes(answer.status) ? "invalid" : "not-found";
    return { ...answer, status: status2, value: { ...answer.value, reason: answer.status } };
  }
}]);

// skills/claims/reported-content.mjs
var reportVerbs = /* @__PURE__ */ new Set(["say", "mention", "report", "state"]);
var own = (obj, key) => Object.hasOwn(obj, key);
function reportedContentKey(tree2, has) {
  if (!tree2 || !reportVerbs.has(tree2.concept) || tree2.agent !== "user" || tree2.tense !== "past") return null;
  const content = tree2.theme;
  if (!content || typeof content !== "object" || Array.isArray(content) || typeof content.concept !== "string" || content.agent !== "user") return null;
  const outer = Object.entries(tree2).filter(([key2]) => !["concept", "tense", "agent", "theme"].includes(key2));
  if (outer.length !== 1 || outer[0][0] !== "location" || outer[0][1] !== "asked" || own(content, "location")) return null;
  const key = JSON.stringify(Object.fromEntries(Object.entries({ ...content, location: "asked" }).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)));
  return has(key) ? key : null;
}

// skills/claims/context.mjs
function createGivenIndex() {
  const known = /* @__PURE__ */ new Map();
  const background = /* @__PURE__ */ new Set(["semantic-goal.profile", "semantic-goal.info"]);
  function circuit(text) {
    const parsed = checkSemanticGoal(text);
    if (!parsed.ok || parsed.wires.length > 32) return null;
    const byId = new Map(parsed.wires.map((w) => [w.id, w]));
    function signature(root) {
      const active = /* @__PURE__ */ new Set(), cache = /* @__PURE__ */ new Map();
      function visit(wire) {
        if (!wire || active.has(wire.id)) throw Error("Cyclic semantic premise");
        if (cache.has(wire.id)) return cache.get(wire.id);
        active.add(wire.id);
        const slots = wire.slots.map((slot) => [slot.key, slot.kind, slot.kind === "ref" ? visit(byId.get(slot.raw.slice(1))) : slot.raw]);
        active.delete(wire.id);
        const key = JSON.stringify([wire.type, slots]);
        if (key.length > 16384) throw Error("Semantic premise is too large");
        cache.set(wire.id, key);
        return key;
      }
      try {
        return visit(root);
      } catch {
        return null;
      }
    }
    return { wires: parsed.wires, byId, signature };
  }
  function record2(sop, id) {
    const c = circuit(sop);
    if (!c || !background.has(c.wires[0].type)) return;
    const key = c.signature(c.wires[0]);
    if (key) known.set(key, id);
  }
  function resolve(sop) {
    const c = circuit(sop), used = [], remove = /* @__PURE__ */ new Set();
    if (!c) return null;
    const root = c.wires[0];
    for (const slot of root.slots) {
      if (slot.key !== "given" || slot.kind !== "ref") continue;
      const premise = c.byId.get(slot.raw.slice(1));
      if (!premise || !background.has(premise.type)) continue;
      const source3 = known.get(c.signature(premise));
      if (source3) {
        remove.add(slot);
        used.push({ wire: premise.id, statement: source3 });
      }
    }
    if (!used.length) return null;
    const reachable = /* @__PURE__ */ new Set();
    function mark(w) {
      if (reachable.has(w.id)) return;
      reachable.add(w.id);
      for (const slot of w.slots) if (!remove.has(slot) && slot.kind === "ref") mark(c.byId.get(slot.raw.slice(1)));
    }
    mark(root);
    const request = c.wires.filter((w) => reachable.has(w.id)).map((w) => ["@" + w.id, w.type, ...w.slots.filter((s) => !remove.has(s)).map((s) => s.key + "=" + s.raw)].join(" ")).join("\n");
    return checkSemanticGoal(request).ok ? { request, used } : null;
  }
  return { record: record2, resolve };
}

// skills/claims/admission.mjs
var interrogatives = /\b(?:who|whom|whose|what|where|when|which|why|how)\b/giu;
var relatives = /* @__PURE__ */ new Set(["who", "whom", "whose", "which", "where", "when"]);
var spokenReport = /^(?:i|we|my|our)\b/iu;
var subjectOnset = /^(?:a|an|the|i|we|you|he|she|they|it|my|our|your|his|her|their|its)\b/iu;
var demonstrativeOnset = /^(?:this|these|that|those)\b/iu;
var sentenceMark = /[.!]$/u;
var contractedCopula = /^['’](?:s|m|re)$/iu;
var remember = /^remember\b/iu;
var explicitRetention = /^remember\s+that\b/iu;
var inversion = /^(?:am|is|are|was|were|has|have|had|do|does|did|will|would|shall|should|can|could|may|might|must)\b/iu;
var incompleteTail = /(?:\b(?:a|an|the|as|by|for|from|of|to|with|about|than)|\b(?:be|am|is|are|was|were)\s+(?:called|named|labelled|labeled|termed|defined|known))[.!]?$/iu;
var unfinished = /(?:_{2,}|\.{2,}|…)[.!]?$/u;
var copula = /^(?:be|am|is|are|was|were|been|being)$/iu;
var naming = /^(?:call(?:s|ed|ing)?|nam(?:e|es|ed|ing)|label(?:s|led|ed|ling|ing)?|term(?:s|ed|ing)?|defin(?:e|es|ed|ing))$/iu;
var supportVerb = /^(?:have|has|had|having)$/iu;
var list5 = (value) => value === void 0 ? [] : Array.isArray(value) ? value : [value];
var word = (value) => typeof value === "string" ? value.toLowerCase() : "";
var ref = (value) => value?.$ref;
function syntaxAdmission(source3, explicit) {
  if (typeof source3 !== "string" || source3.length > 16384) return null;
  const { wires } = parseSop(source3);
  if (!wires.length || wires.length > 80) return null;
  const index = new Map(wires.map((wire) => [ref(wire.id), wire]));
  const clauses = wires.filter((wire) => wire.type === "syntax.clause");
  if (clauses.some((clause4) => clause4.form === "interrogative")) return { interrogative: true, relatives: [] };
  const links = /* @__PURE__ */ new Map();
  const embedded = /* @__PURE__ */ new Set();
  const relativeLinks = [];
  const linked = (from, to) => {
    if (!from || !to) return;
    if (!links.has(from)) links.set(from, []);
    links.get(from).push(to);
  };
  const subordinate = (from, to) => {
    if (index.get(to)?.type === "syntax.clause") embedded.add(to);
    linked(from, to);
  };
  for (const wire of wires) {
    const id = ref(wire.id);
    if (wire.type === "syntax.relation") {
      const from = ref(wire.from), to = ref(wire.to);
      if (!index.has(from) || !index.has(to)) return null;
      subordinate(from, to);
      if (index.get(from).type === "syntax.nominal" && index.get(to).type === "syntax.clause") {
        const marker2 = word(wire.marker);
        const who = index.get(ref(index.get(to).subject));
        const token2 = marker2 || word(who?.head);
        if (relatives.has(token2)) relativeLinks.push({ from, token: token2 });
      }
    }
    if (wire.type === "syntax.clause") {
      for (const role of ["subject", "complement", "modifier"]) {
        for (const term2 of list5(wire[role])) {
          if (role === "subject") linked(id, ref(term2));
          else subordinate(id, ref(term2));
        }
      }
    }
    if (wire.type === "syntax.coordination") {
      const [first, ...rest] = list5(wire.conjunct).map(ref);
      if (wire.conjunction === "and") for (const later of rest) subordinate(first, later);
      for (const term2 of [first, ...rest]) linked(id, term2);
    }
  }
  const roots = clauses.filter((clause4) => !embedded.has(ref(clause4.id)));
  if (roots.length !== 1) return null;
  const [main] = roots;
  if (explicit ? main.form !== "imperative" || !remember.test(word(main.verb)) : main.form !== "declarative" || !main.subject || typeof main.verb !== "string") return null;
  if (clauses.some((clause4) => clause4 !== main && !["declarative", "nonfinite"].includes(clause4.form))) return null;
  const reachable = /* @__PURE__ */ new Set();
  function visit(id) {
    if (reachable.has(id)) return;
    reachable.add(id);
    for (const target of links.get(id) ?? []) visit(target);
  }
  visit(ref(main.id));
  if (clauses.some((clause4) => !reachable.has(ref(clause4.id)))) return null;
  if (explicit && !clauses.some((clause4) => clause4 !== main && clause4.form === "declarative" && clause4.subject && clause4.verb))
    return null;
  function missingComplement(clause4) {
    const verb = word(clause4.verb);
    if (clause4.complement || !naming.test(verb) && !supportVerb.test(verb) && !copula.test(verb)) return false;
    return !copula.test(verb) || !list5(clause4.modifier).some((term2) => typeof term2 === "string" || ref(term2)) && !(links.get(ref(clause4.id)) ?? []).some((id) => id !== ref(clause4.subject));
  }
  return {
    missing: clauses.some(missingComplement),
    relatives: relativeLinks.filter(({ from }) => reachable.has(from)).map(({ token: token2 }) => token2),
    contracted: contractedCopula.test(word(main.verb)),
    subjectHead: word(index.get(ref(main.subject))?.head),
    interrogative: clauses.some((clause4) => list5(clause4.modifier).some((term2) => /^(?:how|why|what|where|when)$/iu.test(word(term2))))
  };
}
function statementAdmission(read, text, syntax) {
  if (!read || typeof text !== "string" || !text.trim() || text.length > 4e3) return "unsupported-assertion";
  const surface = text.trim().replace(/"(?:[^"\\]|\\.)*"|“[^”]*”/gu, " quoted ").trim();
  const tokens3 = [...surface.matchAll(interrogatives)].map(([token2]) => word(token2));
  if (/\?/u.test(surface) || inversion.test(surface) || /^(?:who|whom|whose|what|where|when|which|why|how)\b/iu.test(surface))
    return "interrogative-assertion";
  const explicit = read.kind === "task" && read.tree.concept === "remember" && remember.test(surface);
  if (incompleteTail.test(surface) || unfinished.test(surface)) return "incomplete-assertion";
  if (syntax === void 0 || Array.isArray(syntax) && syntax.length === 0) {
    if (tokens3.length) return "interrogative-assertion";
    const supported = remember.test(surface) ? explicit && explicitRetention.test(surface) : spokenReport.test(surface) || sentenceMark.test(surface);
    return supported ? "accepted" : "claim-confirmation-required";
  }
  if (!Array.isArray(syntax) || syntax.length !== 1) return "claim-confirmation-required";
  let form;
  try {
    form = syntaxAdmission(syntax[0], explicit);
  } catch {
    return "claim-confirmation-required";
  }
  const relativeTokens = form?.relatives.slice() ?? [];
  for (const token2 of tokens3) {
    const match = relativeTokens.indexOf(token2);
    if (match === -1) return "interrogative-assertion";
    relativeTokens.splice(match, 1);
  }
  if (!form) return "claim-confirmation-required";
  if (form.interrogative) return "interrogative-assertion";
  if (form.missing) return "incomplete-assertion";
  if (!explicit && !sentenceMark.test(surface)) {
    if (demonstrativeOnset.test(surface) || !subjectOnset.test(surface) && !/^\p{Lu}/u.test(surface))
      return "claim-confirmation-required";
    if (form.contracted && !surface.toLowerCase().replace(/[’]/gu, "'").split(/\s+/u).some((token2) => [form.subjectHead + "'s", form.subjectHead + "'m", form.subjectHead + "'re"].includes(token2)))
      return "claim-confirmation-required";
  }
  return "accepted";
}

// skills/claims/index.mjs
var noMatch = Object.freeze({ status: "unmatched" });
var simple = (value) => typeof value === "string" || Number.isSafeInteger(value);
var inert = /* @__PURE__ */ new Set(["info", "profile", "query", "task"]);
function reading(circuit) {
  if (typeof circuit !== "string" || circuit.length > 8192 || !checkSemanticGoal(circuit).ok) return null;
  const { wires } = parseSop(circuit);
  if (wires.length > 16) return null;
  const byId = new Map(wires.map((w) => [w.id.$ref, w])), seen = /* @__PURE__ */ new Set();
  function visit(w, path) {
    if (!w || path.has(w.id.$ref) || !inert.has(w.type.split(".")[1])) throw Error("Unsupported claim shape");
    seen.add(w.id.$ref);
    const terms2 = {};
    for (const key of Object.keys(w).sort()) {
      if (["id", "type"].includes(key)) continue;
      if (["given", "inferred", "depends", "modality", "polarity", "condition"].includes(key)) throw Error("Qualified claim");
      const resolve = (v) => v?.$ref ? visit(byId.get(v.$ref), /* @__PURE__ */ new Set([...path, w.id.$ref])) : v;
      terms2[key] = Array.isArray(w[key]) ? w[key].map(resolve) : resolve(w[key]);
    }
    return terms2;
  }
  try {
    const tree2 = visit(wires[0], /* @__PURE__ */ new Set());
    return seen.size === wires.length ? { kind: wires[0].type.split(".")[1], tree: tree2 } : null;
  } catch {
    return null;
  }
}
var stable = (x) => JSON.stringify(x);
function projections(read) {
  if (!read) return null;
  let { tree: tree2, kind } = read;
  if (kind === "task" && tree2.concept === "remember" && tree2.agent === "assistant" && Object.keys(tree2).length === 3 && tree2.theme && typeof tree2.theme === "object" && !Array.isArray(tree2.theme)) {
    tree2 = tree2.theme;
    kind = "info";
  }
  if (!["profile", "info"].includes(kind) || !tree2.concept || /"asked"/u.test(stable(tree2))) return null;
  const rows2 = [];
  for (const [role, value] of Object.entries(tree2)) {
    if (["concept", "tense", "agent", "possessor"].includes(role) || !simple(value)) continue;
    rows2.push({ key: stable({ ...tree2, [role]: "asked" }), value });
  }
  const keys = Object.keys(tree2);
  if (keys.every((k) => ["concept", "theme", "tense"].includes(k)) && (!tree2.tense || tree2.tense === "present")) {
    const parts = Array.isArray(tree2.theme) ? tree2.theme : [tree2.theme];
    const entities = parts.filter((x) => x && typeof x === "object");
    const values = parts.filter(simple);
    if (entities.length === 1) {
      const value = tree2.concept === "be" ? values.length === 1 ? values[0] : void 0 : parts.length === 1 ? tree2.concept : void 0;
      if (value !== void 0) rows2.push({ key: stable(entities[0]), value });
    }
  }
  return rows2.length ? rows2 : null;
}
function createClaimMemory() {
  const records3 = /* @__PURE__ */ new Map(), operations = /* @__PURE__ */ new Map(), given = createGivenIndex();
  return {
    has: (key) => records3.has(key),
    resolveGivens: given.resolve,
    lookup: (key) => structuredClone(records3.get(key) ?? []),
    record(circuit, text, operationId, syntax) {
      const prior = operations.get(operationId);
      if (prior) {
        if (prior.circuit !== circuit || prior.text !== text) throw Error("Operation identity reused with different data");
        return prior.id;
      }
      const read = reading(circuit), rows2 = projections(read);
      if (!rows2 || !operationId || statementAdmission(read, text, syntax) !== "accepted" || operations.size >= 256)
        throw Error("This statement exceeds the local claim profile");
      const id = "statement_" + (operations.size + 1);
      for (const { key, value } of rows2) {
        const list11 = records3.get(key) ?? [];
        list11.push({ id, value, source: "user", text });
        records3.set(key, list11);
      }
      given.record(circuit, id);
      operations.set(operationId, { id, circuit, text });
      return id;
    }
  };
}
function createClaimGrounder({ memory }) {
  return (sop, { text, syntax } = {}) => {
    const read = reading(sop);
    const claim = projections(read);
    if (claim) {
      const admission = statementAdmission(read, text, syntax);
      if (admission !== "accepted") return { status: "unmatched", reason: admission };
      return {
        status: "grounded",
        skill: "record-user-statement",
        tool: "claims.record",
        requestText: cognitiveRequest("claims.record", { circuit: sop, text, ...syntax?.length === 1 && { syntax: syntax[0] } })
      };
    }
    if (read?.kind === "query" && (memory.has(stable(read.tree)) || reportedContentKey(read.tree, memory.has) || read.tree.possessor === "user")) {
      return { status: "grounded", skill: "recall-user-statement", tool: "claims.lookup", requestText: cognitiveRequest("claims.lookup", { circuit: sop }) };
    }
    return noMatch;
  };
}
var claimTools = [
  {
    name: "claims.record",
    family: "session-claims",
    kind: "write",
    idempotent: true,
    description: "Retain a user-reported statement with its source in this chat.",
    inputFields: [field("circuit", "string"), field("text", "string"), field("syntax", "string", false)],
    async run({ circuit, text, syntax }, { claimMemory, operationId }) {
      if (!claimMemory) return result({}, "The session has no claim store.", { status: "invalid" });
      const selected = syntax === void 0 ? void 0 : [syntax];
      const reason = statementAdmission(reading(circuit), text, selected);
      if (reason !== "accepted") return result({ reason }, "The input does not establish a complete reported statement.", { status: "invalid" });
      const id = claimMemory.record(circuit, text, operationId, selected);
      return result({ id, source: "user" }, "I\u2019ll remember that for this session.", { epistemic: "observed", evidence: [{ id, source: "user" }] });
    }
  },
  {
    name: "claims.lookup",
    family: "session-claims",
    kind: "read",
    description: "Find previous user statements that match a semantic role query.",
    inputFields: [field("circuit", "string")],
    async run({ circuit }, { claimMemory }) {
      const q = reading(circuit);
      if (q?.kind !== "query" || !claimMemory) return result({}, "A semantic query and a session store are required.", { status: "invalid" });
      const direct = stable(q.tree);
      const key = claimMemory.has(direct) ? direct : reportedContentKey(q.tree, claimMemory.has) ?? direct;
      const rows2 = claimMemory.lookup(key), values = [...new Set(rows2.map((r) => r.value))];
      if (!values.length) return result({}, "You haven\u2019t told me that yet.", { status: "not-found", epistemic: "summary" });
      const summary = values.length === 1 ? "You told me: " + values[0] + "." : "You have given different answers: " + values.join(", ") + ".";
      return result({ values }, summary, { epistemic: "observed", evidence: rows2 });
    }
  }
];

// skills/schema-vocabulary/index.mjs
var schemaVocabularyTool = "schema-vocabulary.read";
var schemaVocabularyIntent = "answer.schema-vocabulary";
var source = (value) => typeof value === "string" && value.toLowerCase() === "schema.org";
var identifier = (value) => typeof value === "string" && /^(?:[a-z][a-z0-9.-]*:)?[a-z0-9_.-]{1,160}$/iu.test(value);
var only4 = (wire, fields6) => wire.slots.every((slot) => fields6.includes(slot.key));
var readText = /^.*\b(?:not|never|without|except|unless|if|or)\b|n['’]t\b/iu;
function groundSchemaVocabulary(sop, { text, syntax } = {}) {
  if (typeof sop !== "string" || sop.length > 2048 || typeof text !== "string" || readText.test(text) || !Array.isArray(syntax) || syntax.length !== 1) return null;
  const checked = checkSemanticGoal(sop);
  const [root, item] = checked.wires;
  if (!checked.ok || root?.type !== "semantic-goal.query" || checked.wires.length > 2) return null;
  let shapes;
  try {
    shapes = parseSop(syntax[0]).wires;
  } catch {
    return null;
  }
  const clauses = shapes.filter((wire) => wire.type === "syntax.clause");
  if (clauses.length !== 1 || clauses[0].negation || shapes.some((wire) => !["syntax.nominal", "syntax.clause", "syntax.relation"].includes(wire.type))) return null;
  let term2, operation = "lookup";
  if (!item && only4(root, ["name", "location"]) && source(root.attrs.location) && clauses[0].form === "interrogative")
    term2 = root.attrs.name;
  else if (!item && only4(root, ["concept", "tense", "agent", "theme", "topic"]) && root.attrs.concept === "say" && root.attrs.tense === "present" && source(root.attrs.agent) && root.attrs.theme === "asked" && clauses[0].form === "interrogative")
    term2 = root.attrs.topic;
  else if (item?.type === "semantic-goal.query" && only4(root, ["concept", "agent", "theme", "location"]) && root.attrs.concept === "list" && root.attrs.agent === "assistant" && root.attrs.theme?.$ref === item.id && source(root.attrs.location) && clauses[0].form === "imperative" && only4(item, ["concept", "quantity", "possessor"]) && item.attrs.quantity === "several" && ["property", "ancestor"].includes(item.attrs.concept)) {
    term2 = item.attrs.possessor;
    operation = item.attrs.concept === "property" ? "properties" : "ancestors";
  }
  if (!identifier(term2)) return null;
  const lexical = (value) => String(value).normalize("NFC").toLowerCase().match(/[\p{L}\p{M}\p{N}_.:-]+/gu) ?? [];
  const entries = (value) => value === void 0 ? [] : [value].flat();
  const captured = shapes.flatMap((wire) => ["head", "dependent", "marker", "verb", "auxiliary"].flatMap((key) => entries(wire[key]).flatMap(lexical)));
  if (captured.sort().join(" ") !== lexical(text.replace(/[?.!]$/u, "")).sort().join(" ") || !captured.includes(term2.toLowerCase()) || !captured.includes("schema.org")) return null;
  return {
    status: "grounded",
    skill: "schema-vocabulary",
    reference: true,
    intent: schemaVocabularyIntent,
    requestText: cognitiveRequest(schemaVocabularyIntent, { term: term2, operation }),
    evidence: { originalSemanticGoal: sop }
  };
}
var schemaVocabularyTools = Object.freeze([{
  name: schemaVocabularyTool,
  kind: "read",
  family: "schema-vocabulary",
  description: "Read Schema.org definitions, declared ancestors, matching property domains or exact vocabulary literals.",
  semantics: "Reports statements recorded in one identified Schema.org release. Domain and range includes are published guidance.",
  limits: "Offline, exact identifiers and indexed aliases, bounds up to 128 graph visits and result rows.",
  inputFields: [
    field("term", "string", false),
    field("operation", "string", false),
    field("inherited", "boolean", false),
    field("predicate", "string", false),
    field("lexical", "string", false),
    field("maxItems", "integer", false),
    field("maxVisited", "integer", false)
  ],
  sample: { input: { term: "SoftwareApplication" } },
  async run(input, context) {
    if (typeof context?.schemaVocabulary?.read !== "function") return result(
      {},
      "Schema.org vocabulary is unavailable.",
      { status: "invalid", epistemic: "summary" }
    );
    const read = await context.schemaVocabulary.read({ ...input, signal: context.signal });
    if (!["ok", "partial"].includes(read.status)) return result(
      read,
      read.reason === "source-unavailable" ? "The pinned Schema.org vocabulary could not be opened." : "I could not find a compatible Schema.org " + release.version + " record.",
      { status: read.status, epistemic: "summary" }
    );
    const term2 = read.term;
    const summaries2 = {
      lookup: term2?.comment ? term2.label + " \u2014 " + term2.comment : term2?.iri + " is declared in Schema.org " + release.version + ".",
      ancestors: read.rows.length ? read.rows.map((row) => row.label ?? row.iri).join(", ") : "No ancestor is declared in this release.",
      properties: read.rows.length ? read.rows.map((row) => row.label ?? row.iri).join(", ") : "No property declares this term as a domain.",
      literal: read.rows.length ? read.rows.map((row) => row.lexical).join(" \xB7 ") : "No matching literal is declared.",
      "literal-matches": read.rows.length ? read.rows.map((row) => row.citation.id).join(", ") : "No matching literal is declared."
    };
    const citations = [term2, ...read.rows].filter((row) => row?.citation).map((row) => [row.citation.id, row.citation]);
    const evidence = [...new Map(citations).values()];
    const summary = read.reason === "ambiguous-label" ? "More than one Schema.org record matches: " + read.rows.map((row) => row.id).join(", ") : summaries2[input.operation ?? "lookup"];
    return result({ ...read, citations: evidence }, summary, { status: read.status, epistemic: "observed", evidence });
  }
}]);

// skills/evidence-qa/reading-source.mjs
var prefix = "user-passage:sha256:";
var hashPattern = /^[a-f0-9]{64}$/u;
var sources2 = /* @__PURE__ */ new WeakMap();
var maxReadingSourceLength = 1e4;
var isReadingSourceId = (id) => typeof id === "string" && id.startsWith(prefix) && id.length === prefix.length + 64 && hashPattern.test(id.slice(prefix.length));
function createReadingSource() {
  let active = null, revision3 = 0;
  const api = Object.freeze({
    async set(text) {
      if (typeof text !== "string" || !text.trim() || text.length > maxReadingSourceLength || /[\uD800-\uDFFF]/u.test(text))
        throw new TypeError("Supply well-formed passage text of 1 to 10,000 UTF-16 code units.");
      const selected = ++revision3;
      active = null;
      const hash = await sha256(text);
      if (selected !== revision3) return null;
      active = Object.freeze({
        id: prefix + hash,
        sourceType: "user",
        source: "User-supplied passage",
        title: "Your passage",
        url: "#reading-source",
        text
      });
      return active;
    },
    current() {
      return active;
    },
    get(id) {
      return id === active?.id ? active : null;
    },
    clear() {
      revision3++;
      active = null;
    }
  });
  sources2.set(api, (id) => api.get(id));
  return api;
}
function selectedReadingSource(store, id) {
  return isReadingSourceId(id) ? sources2.get(store)?.(id) ?? null : null;
}

// skills/evidence-qa/reading-repair.mjs
var passageRepairGoal = '@question semantic-goal.query concept="passage-question" theme=asked';
var whWord = /^(who|whom|whose|what|which|when|where|how|why)\b/iu;
var subordination = /* @__PURE__ */ new Set([
  "after",
  "although",
  "as",
  "because",
  "before",
  "since",
  "that",
  "until",
  "when",
  "where",
  "which",
  "while",
  "who",
  "whom",
  "whose"
]);
var clause = "syntax.clause";
var nominal = "syntax.nominal";
var relation = "syntax.relation";
var coordination = "syntax.coordination";
var refs = {
  [clause]: ["subject", "complement"],
  [nominal]: [],
  [relation]: ["from", "to"],
  [coordination]: ["conjunct"]
};
var surfaces = {
  [clause]: ["verb", "auxiliary", "negation", "modifier", "discourse"],
  [nominal]: ["head", "dependent"],
  [relation]: ["marker", "negation"],
  [coordination]: ["conjunction"]
};
var asList2 = (value) => value === void 0 ? [] : Array.isArray(value) ? value : [value];
var words2 = (value) => value.normalize("NFKC").toLowerCase().replace(/n['’]t/gu, " n t").match(/[\p{L}\p{M}\p{N}]+|[%=+~<>$€£¥]/gu) ?? [];
var one = (field3) => typeof field3 === "string" && field3.length > 0;
function ownsWhWord(wires, question, word2, allowModifier = false) {
  const candidates = [
    ...asList2(question.subject),
    ...asList2(question.complement),
    ...wires.filter((w) => w.type === relation && w.from?.$ref === question.id.$ref && w.marker).map((w) => w.to)
  ];
  if (allowModifier && asList2(question.modifier).some((term2) => String(term2).toLowerCase() === word2)) return true;
  return candidates.some((ref6) => {
    const noun = wires.find((w) => w.id.$ref === ref6?.$ref && w.type === nominal);
    return noun && [noun.head, ...asList2(noun.dependent)].some((value) => String(value).toLowerCase() === word2);
  });
}
function syntaxQuestion(text, syntax) {
  const input = words2(text);
  const interrogativeWords = input.filter((word2) => whWord.test(word2));
  if (input.length > 96 || interrogativeWords.length !== 1) return false;
  const { wires } = parseSop(syntax);
  if (!wires.length || wires.length > 48) return false;
  const primary = wires.filter((wire) => wire.type === clause && wire.form === "interrogative");
  if (primary.length !== 1 || !one(primary[0].verb) || !ownsWhWord(wires, primary[0], interrogativeWords[0], true)) return false;
  const byId = new Map(wires.map((wire) => [wire.id.$ref, wire]));
  const spanWords = [];
  const links = new Map(wires.map((wire) => [wire.id.$ref, /* @__PURE__ */ new Set()]));
  function connect(from, to) {
    links.get(from).add(to);
    links.get(to).add(from);
  }
  for (const wire of wires) {
    const type = wire.type;
    if (!Object.hasOwn(refs, type) || !Object.keys(wire).every((key) => ["id", "type", ...refs[type], ...surfaces[type]].includes(key) || type === clause && key === "form"))
      return false;
    if (type === nominal && !one(wire.head) || type === relation && (!wire.from?.$ref || !wire.to?.$ref || wire.from.$ref === wire.to.$ref) || type === coordination && asList2(wire.conjunct).length < 2) return false;
    for (const key of surfaces[type]) {
      for (const value of asList2(wire[key])) {
        if (!one(value)) return false;
        spanWords.push(...words2(value));
      }
    }
    for (const key of refs[type]) {
      for (const ref6 of asList2(wire[key])) {
        const child = byId.get(ref6?.$ref);
        if (!child || child === wire || type === clause && ![nominal, coordination].includes(child.type) || type === relation && child.type === relation) return false;
        connect(wire.id.$ref, child.id.$ref);
      }
    }
  }
  if (input.sort().join(" ") !== spanWords.sort().join(" ")) return false;
  const visited = /* @__PURE__ */ new Set([primary[0].id.$ref]);
  for (const id of visited) for (const next of links.get(id)) visited.add(next);
  if (visited.size !== wires.length) return false;
  return wires.every((wire) => {
    if (wire.type !== clause || wire === primary[0]) return true;
    if (!one(wire.verb) || !["declarative", "nonfinite"].includes(wire.form)) return false;
    const linked = wires.filter((edge) => edge.type === relation && edge.to?.$ref === wire.id.$ref);
    if (linked.some((edge) => {
      const marker2 = asList2(edge.marker).map((term2) => term2.toLowerCase()).join(" ");
      return wire.form === "nonfinite" ? marker2 === "to" || !marker2 : subordination.has(marker2);
    })) return true;
    return wire.form === "declarative" && !wire.subject && !wire.auxiliary && wires.some((edge) => edge.type === coordination && edge.conjunction?.toLowerCase() === "and" && asList2(edge.conjunct).some((ref6) => ref6?.$ref === primary[0].id.$ref) && asList2(edge.conjunct).some((ref6) => ref6?.$ref === wire.id.$ref));
  });
}
function sourceNames(originalGoals, text) {
  const entities = /* @__PURE__ */ new Set();
  const surface = " " + words2(text).join(" ") + " ";
  for (const goal of originalGoals) {
    const { wires } = parseSop(goal);
    if (!wires.length || wires.length > 32 || wires.some((wire) => !["semantic-goal.query", "semantic-goal.info"].includes(wire.type) || ["given", "depends", "condition", "concession", "exception"].some((key) => Object.hasOwn(wire, key)))) return null;
    if (!checkSemanticGoal(goal).ok) continue;
    for (const wire of wires) {
      const name = asList2(wire.name).join(" ");
      if (name && words2(name).length && surface.includes(" " + words2(name).join(" ") + " "))
        entities.add(name);
    }
  }
  return [...entities];
}
function readingRepairFrame({ sop, text, syntax, sourceId, originalGoals } = {}) {
  if (sop !== passageRepairGoal || !isReadingSourceId(sourceId) || typeof text !== "string" || text.length > 900 || !/^[^?!;\r\n]+\?\s*$/u.test(text) || typeof syntax !== "string" || syntax.length > 16384 || !Array.isArray(originalGoals) || originalGoals.length > 4 || originalGoals.some((goal) => typeof goal !== "string" || goal.length > 8192) || originalGoals.reduce((size, goal) => size + goal.length, 0) > 16e3) return null;
  try {
    if (!syntaxQuestion(text, syntax)) return null;
    const namedEntities = sourceNames(originalGoals, text);
    return namedEntities === null ? null : {
      question: text,
      namedEntities,
      sourceId,
      recovered: true
    };
  } catch {
    return null;
  }
}

// skills/evidence-qa/ground.mjs
var verifyTool = "knowledge.verify-passage-answer";
var query = "semantic-goal.query";
var info = "semantic-goal.info";
var wh2 = whWord;
var personal = /\b(?:i|my|mine|me|we|ours?|us|you|yours?)\b/iu;
var live = /\b(?:current(?:ly)?|latest|now|today|tomorrow|yesterday|(?:this|next|last) (?:week|month|year))\b/iu;
var unfinished2 = /\b(?:he|she|they|his|her|their)\b/iu;
var asList3 = (value) => value === void 0 ? [] : Array.isArray(value) ? value : [value];
function recoveredQuestion(checked, syntax, word2) {
  const root = checked.wires[0];
  if (root.type !== info || !root.slots.some((s) => s.kind === "atom" && s.value === "asked") || typeof syntax !== "string")
    return false;
  let wires;
  try {
    ({ wires } = parseSop(syntax));
  } catch {
    return false;
  }
  return wires.some(
    (wire) => wire.type === "syntax.nominal" && String(wire.head).toLowerCase() === word2 && wires.some(
      (clause4) => clause4.type === "syntax.clause" && ["subject", "complement"].some(
        (role) => asList3(clause4[role]).some((v) => v?.$ref === wire.id.$ref)
      )
    )
  ) || wires.some(
    (clause4) => clause4.type === "syntax.clause" && asList3(clause4.modifier).some(
      (v) => typeof v === "string" && v.toLowerCase() === word2
    )
  );
}
function scopedInterrogative(text, syntax) {
  if (!text.endsWith("?") || typeof syntax !== "string") return null;
  const tokens3 = text.toLowerCase().match(/[\p{L}]+/gu) ?? [];
  const questionWords = tokens3.filter((token2) => wh2.test(token2));
  if (questionWords.length !== 1) return null;
  let wires;
  try {
    ({ wires } = parseSop(syntax));
  } catch {
    return null;
  }
  const clauses = wires.filter((wire) => wire.type === "syntax.clause" && wire.form === "interrogative");
  if (clauses.length !== 1) return null;
  const word2 = questionWords[0];
  return ownsWhWord(wires, clauses[0], word2) ? word2 : null;
}
function publicQuestion({ sop, text, syntax, sourceId, originalGoals } = {}) {
  if (sourceId !== void 0 && !isReadingSourceId(sourceId) || typeof text !== "string" || text.length > 900 || typeof sop !== "string" || sop.length > 8192 || syntax !== void 0 && (typeof syntax !== "string" || syntax.length > 16384))
    return null;
  if (originalGoals !== void 0)
    return !personal.test(text) && !live.test(text) ? readingRepairFrame({ sop, text, syntax, sourceId, originalGoals }) : null;
  if (sop === passageRepairGoal) return null;
  const question = text.trim(), first = wh2.exec(question)?.[1].toLowerCase() ?? (sourceId && scopedInterrogative(question, syntax));
  if (!first || !question.slice(first.length).trim() || /[?!]\s*\S/u.test(question) || personal.test(question) || live.test(question) || sourceId === void 0 && unfinished2.test(question))
    return null;
  const checked = checkSemanticGoal(sop);
  if (!checked.ok || checked.wires.some(
    (w) => ![query, info].includes(w.type) || w.slots.some(
      (slot) => [
        "given",
        "depends",
        "condition",
        "concession",
        "exception",
        "modality"
      ].includes(slot.key) || slot.kind === "atom" && ["assistant", "user"].includes(slot.value)
    )
  ))
    return null;
  if (checked.wires[0].type !== query && !recoveredQuestion(checked, syntax, first))
    return null;
  const namedEntities = checked.wires.map(
    (wire) => wire.slots.filter((slot) => slot.key === "name").map((slot) => String(slot.value)).join(" ")
  ).filter(Boolean);
  return { question, namedEntities, sourceId, recovered: checked.wires[0].type !== query };
}
function groundPassageQuestion(sop, { text, syntax = [], sourceId } = {}) {
  if (!Array.isArray(syntax) || syntax.length !== 1) return { status: "unmatched" };
  const input = { sop, text, syntax: syntax[0], ...sourceId !== void 0 && { sourceId } };
  const frame = publicQuestion(input);
  if (!frame) return { status: "unmatched" };
  return {
    status: "grounded",
    skill: frame.sourceId ? "supplied-passage-question" : "encyclopedia-question",
    tool: verifyTool,
    evidence: { originalSemanticGoal: sop, recoveredQuestion: frame.recovered, ...frame.sourceId && { sourceId: frame.sourceId } },
    requestText: cognitiveRequest(verifyTool, input)
  };
}
function recoverSuppliedPassageQuestion({ text, syntax, sourceId, goals, unread } = {}) {
  if (!Array.isArray(syntax) || syntax.length !== 1 || !Array.isArray(unread) || unread.length !== 0 || !Array.isArray(goals) || goals.length > 4 || goals.some((goal) => typeof goal?.sop !== "string" || goal.sop.length > 8192))
    return { status: "unmatched" };
  const originals = goals.map((goal) => goal.sop);
  const input = { sop: passageRepairGoal, text, syntax: syntax[0], sourceId, originalGoals: originals };
  if (!publicQuestion(input)) return { status: "unmatched" };
  return {
    status: "grounded",
    skill: "supplied-passage-question",
    tool: verifyTool,
    evidence: {
      recoveredQuestion: true,
      originalQuestion: text,
      originalSemanticGoals: originals,
      originalSyntax: syntax[0],
      sourceId
    },
    requestText: cognitiveRequest(verifyTool, input)
  };
}

// skills/passage-dialogue/index.mjs
var recallTool = "knowledge.recall-passage-source";
var query2 = "semantic-goal.query";
var task = "semantic-goal.task";
var ref2 = (id) => ({ $ref: id });
var asList4 = (value) => value === void 0 ? [] : Array.isArray(value) ? value : [value];
var words3 = (value) => String(value ?? "").normalize("NFKC").toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
var normalize = (value) => words3(value).join(" ");
var allowed2 = (wire, fields6) => Object.keys(wire).every((key) => ["id", "type", ...fields6].includes(key));
var sourceForms = [
  /^(?:what|which) is (?:your|the) source(?: for (?:that|this|the) answer)?$/iu,
  /^which source did you use$/iu,
  /^(?:show|cite|quote)(?: me)? (?:your|the) source(?: for (?:that|this|the) answer)?$/iu,
  /^where did you find that$/iu
];
function dialogueKnowledge(source3) {
  const roles = /* @__PURE__ */ new Map(), nonhuman = /* @__PURE__ */ new Set();
  const oneWord = (word2) => typeof word2 === "string" && /^[a-z]+$/u.test(word2);
  for (const wire of parseSop(source3).wires) {
    if (wire.type === "passage-dialogue.role" && allowed2(wire, ["name", "verb"]) && oneWord(wire.name) && !roles.has(wire.name) && wire.verb !== void 0 && asList4(wire.verb).every(oneWord)) {
      roles.set(wire.name, asList4(wire.verb));
    } else if (wire.type === "passage-dialogue.nonhuman" && allowed2(wire, ["noun"]) && wire.noun !== void 0 && asList4(wire.noun).every(oneWord)) {
      for (const noun of asList4(wire.noun)) nonhuman.add(noun);
    } else {
      throw new TypeError("Invalid passage dialogue knowledge");
    }
  }
  return { roles, nonhuman, references: /* @__PURE__ */ new Set(["he", "she", "it", ...roles.keys()]) };
}
var participant2 = ["theme", "agent", "possessor", "topic", "whole"];
var sourceFields = ["concept", "possessor", "purpose", "inferred"];
var forbidden = ["given", "depends", "condition", "concession", "exception", "modality"];
function analyze(sop, syntax) {
  if (typeof sop !== "string" || sop.length > 8192 || !Array.isArray(syntax) || syntax.length !== 1 || typeof syntax[0] !== "string" || syntax[0].length > 16384 || !checkSemanticGoal(sop).ok) return null;
  const { wires } = parseSop(sop);
  const selected = parseSop(syntax[0]).wires;
  if (wires.length > 24 || selected.length > 48 || wires.some((wire) => forbidden.some((field3) => Object.hasOwn(wire, field3)) || wire.polarity === "negative") || selected.some((wire) => wire.negation !== void 0)) return null;
  return { root: wires[0], wires, selected };
}
function sourceRequest(text, reading2) {
  if (!sourceForms.some((pattern) => pattern.test(text))) return false;
  const { root, wires, selected } = reading2 ?? {};
  if (!root || !selected.some((wire) => wire.type === "syntax.nominal" && ["source", "that"].includes(normalize(wire.head))))
    return false;
  const find = (ref6) => wires.find((wire) => wire.id.$ref === ref6?.$ref);
  function source3(wire) {
    if (wire?.type !== query2 || wire.concept !== "source" || !allowed2(wire, sourceFields) || wire.possessor !== void 0 && wire.possessor !== "assistant") return false;
    const answer = find(wire.purpose);
    return wire.purpose === void 0 || answer?.type === query2 && answer.concept === "answer" && allowed2(answer, ["concept", "inferred"]);
  }
  if (source3(root)) return wires.length <= 2;
  if (![task, query2].includes(root.type) || root.agent !== "assistant") return false;
  if (["show", "cite", "quote"].includes(root.concept))
    return wires.length === 2 && allowed2(root, ["concept", "agent", "theme", "recipient"]) && (root.recipient === void 0 || root.recipient === "user") && source3(find(root.theme));
  if (root.type === query2 && root.concept === "use")
    return wires.length === 1 && root.source === "asked" && allowed2(root, ["concept", "agent", "tense", "source"]);
  if (root.type === query2 && root.concept === "find")
    return wires.length === 2 && root.location === "asked" && allowed2(root, ["concept", "agent", "tense", "theme", "location"]) && ["reply", "answer"].includes(find(root.theme)?.concept);
  return false;
}
function boundedString(value, max) {
  return typeof value === "string" && value.length > 0 && value.length <= max;
}
function cite(receipt2, readingSource) {
  const answer = receipt2?.value?.answer;
  const citations = receipt2?.value?.citations;
  if (!boundedString(answer, 240) || !Array.isArray(citations) || citations.length !== 1 || receipt2.epistemic !== "observed" || receipt2.complete !== true || receipt2.status !== "ok") return null;
  const source3 = citations[0];
  const local2 = source3?.sourceType === "user";
  if (local2) {
    const active = selectedReadingSource(readingSource, source3.id);
    if (!active || receipt2.input?.sourceId !== active.id || !Object.keys(active).every((key) => source3[key] === active[key])) return null;
  } else if (readingSource?.current() || receipt2.input?.sourceId) return null;
  if (!source3 || !["id", "title", "url", "source"].every((key) => boundedString(source3[key], 1e3)) || !local2 && !source3.url.startsWith("https://") || !boundedString(source3.text, 12e3) || !Number.isSafeInteger(source3.start) || !Number.isSafeInteger(source3.end) || source3.start < 0 || source3.end <= source3.start || source3.end > source3.text.length || source3.text.slice(source3.start, source3.end) !== answer) return null;
  const shownStart = Math.max(0, source3.start - 64);
  const shownEnd = Math.min(source3.text.length, source3.end + 64);
  return {
    answer,
    ...local2 && { sourceType: "user" },
    id: source3.id,
    title: source3.title,
    url: source3.url,
    source: source3.source,
    text: source3.text.slice(shownStart, shownEnd),
    start: source3.start - shownStart,
    end: source3.end - shownStart,
    sourceStart: source3.start,
    sourceEnd: source3.end,
    excerptStart: shownStart,
    ...Object.fromEntries(["license", "licenseUrl", "snapshot", "sourceRevision", "contributorsUrl"].filter((key) => boundedString(source3[key], 1e3)).map((key) => [key, source3[key]]))
  };
}
function questionInput(receipt2) {
  const input = receipt2?.input;
  if (!boundedString(input?.text, 900) || !analyze(input.sop, [input.syntax])) return null;
  return { text: input.text, sop: input.sop, syntax: input.syntax };
}
function performed(response, tool3) {
  return (response.result?.calls ?? []).some((call) => call.tool === tool3 && response.result?.observations?.some((row) => row.tool === tool3 && row.operation === call.operation));
}
function exactSpan(haystack, needle) {
  const text = " " + normalize(haystack) + " ";
  const fragment = normalize(needle);
  return fragment.length > 1 && text.includes(" " + fragment + " ");
}
function anchor(prior, form, { roles, nonhuman }) {
  if (!prior || form === "he" || form === "she") return null;
  const { question, citation } = prior;
  if (roles.has(form)) {
    const verbs = roles.get(form);
    const reading2 = analyze(question.sop, [question.syntax]);
    const priorText = words3(question.text);
    const title2 = citation.title.replace(/\s+\([^()]+\)$/u, "");
    if (priorText[0] !== "who" || !verbs.includes(reading2?.root.concept) || !exactSpan(question.text, title2) || !/^\p{Lu}[\p{L}'’-]*(?:\s+(?:\p{Lu}[\p{L}'’-]*|de|del|van|von)){1,5}$/u.test(citation.answer))
      return null;
    return { name: citation.answer, relation: "verified-person-answer" };
  }
  const title = citation.title.replace(/\s+\([^()]+\)$/u, "");
  const cleanedTitle = normalize(title);
  if (!/^(?:when\b|(?:in )?what year\b|how many\b)/iu.test(question.text) || !/^\d+(?:[.,]\d+)?$/u.test(citation.answer) || ![...nonhuman].some((noun) => exactSpan(question.text, noun + " " + title))) return null;
  const otherNames = question.text.match(/(?<![\p{L}])\p{Lu}[\p{L}'’-]*(?:\s+\p{Lu}[\p{L}'’-]*)*/gu) ?? [];
  const wh3 = /* @__PURE__ */ new Set(["when", "in", "what", "how"]);
  if (otherNames.some((name) => !wh3.has(normalize(name)) && !exactSpan(cleanedTitle, name))) return null;
  return { name: title, relation: "single-named-subject" };
}
function followupReference(text, reading2, { roles, references: references2 }) {
  if (!/^(?:who|what|which|when|where|how|why)\b/iu.test(text) || /\b(?:current(?:ly)?|latest|now|today|tomorrow|yesterday|this (?:week|month|year))\b/iu.test(text)) return null;
  const subjects = reading2.selected.filter((wire) => wire.type === "syntax.clause" && wire.form === "interrogative").flatMap((wire) => asList4(wire.subject));
  if (subjects.length !== 1) return null;
  const noun = reading2.selected.find((wire) => wire.id.$ref === subjects[0]?.$ref);
  const form = normalize(noun?.head);
  if (noun?.type !== "syntax.nominal" || !references2.has(form) || !allowed2(noun, ["head", "dependent"])) return null;
  if (roles.has(form) && normalize(noun.dependent) !== "the") return null;
  const phrase3 = roles.has(form) ? "the " + form : form;
  const pattern = new RegExp("\\b" + phrase3 + "\\b", "giu");
  if ([...text.matchAll(pattern)].length !== 1) return null;
  return { form, pattern };
}
function revisedGoal(reading2, form, name, source3, { roles }) {
  if (reading2.root.type !== query2) return null;
  const additions = [];
  const slots = [];
  for (const field4 of participant2) for (const term3 of asList4(reading2.root[field4])) {
    const target2 = reading2.wires.find((wire) => wire.id.$ref === term3?.$ref);
    if (target2?.type === query2 && (roles.has(form) && target2.concept === form && allowed2(target2, ["concept", "inferred"]) || !roles.has(form) && target2.quantity === 1 && target2.animacy === (form === "it" ? "nonhuman" : "human") && allowed2(target2, ["quantity", "animacy", "gender", "inferred"]))) slots.push({ field: field4, term: term3, target: target2 });
    else if (typeof term3 === "string" && normalize(term3) === form) slots.push({ field: field4, term: term3 });
  }
  if (slots.length !== 1) return null;
  const { field: field3, term: term2, target } = slots[0];
  const labels = name.match(/[\p{L}\p{N}][\p{L}\p{N}'’.-]*/gu);
  if (!labels?.length || labels.length > 12) return null;
  const ids = new Set(reading2.wires.map((wire) => wire.id.$ref));
  let newId = "verified_referent";
  while (ids.has(newId)) newId += "_";
  const identity3 = target?.id ?? ref2(newId);
  const resolved = { id: identity3, type: "semantic-goal.info", name: labels };
  const wires = reading2.wires.map((wire) => wire === target ? resolved : wire);
  if (!target) {
    const values = asList4(wires[0][field3]).map((value) => value === term2 ? identity3 : value);
    wires[0] = { ...wires[0], [field3]: values.length === 1 ? values[0] : values };
    additions.push(resolved);
  }
  const rewritten = emitSemantic([...wires, ...additions], { sourceText: source3 });
  return checkSemanticGoal(rewritten).ok ? rewritten : null;
}
function createPassageDialogue({ knowledgeText = "", readingSource, groundQuestion = groundPassageQuestion, additionalVerifiers = [] } = {}) {
  if (typeof groundQuestion !== "function") throw new TypeError("A passage grounder is required");
  const knowledge = dialogueKnowledge(knowledgeText);
  const allowedVerifiers = /* @__PURE__ */ new Set([verifyTool, ...additionalVerifiers]);
  let prior, sequence = 0;
  function observe({ plan: plan3, response } = {}) {
    if (plan3?.tool === recallTool && response?.status === "solved" && performed(response, recallTool)) return;
    prior = void 0;
    if (response?.status !== "solved" || !allowedVerifiers.has(plan3?.tool) || response.observation?.tool !== plan3.tool || !performed(response, plan3.tool)) return;
    try {
      const citation = cite(response.observation, readingSource);
      const question = questionInput(response.observation);
      if (citation && question) prior = {
        receipt: "citation_" + ++sequence,
        citation,
        question,
        execution: response.result.executionId
      };
    } catch {
    }
  }
  function ground(sop, { text, syntax } = {}) {
    if (typeof text !== "string" || text.length > 900) return { status: "unmatched" };
    if (prior?.citation.sourceType === "user" && !selectedReadingSource(readingSource, prior.citation.id)) prior = void 0;
    const normalizedText = text.trim().replace(/[.?!]$/u, "");
    try {
      const reading2 = analyze(sop, syntax);
      if (sourceRequest(normalizedText, reading2)) {
        if (!prior) return {
          status: "needs_input",
          reason: "missing-verified-source",
          message: "Which encyclopedia answer would you like a source for?"
        };
        const tool3 = recallTool;
        return {
          status: "grounded",
          tool: tool3,
          skill: "encyclopedia-source",
          requestText: cognitiveRequest(tool3, { receipt: prior.receipt }),
          evidence: { previousExecution: prior.execution, citationId: prior.citation.id }
        };
      }
      if (readingSource?.current() || !reading2) return { status: "unmatched" };
      const mention = followupReference(normalizedText, reading2, knowledge);
      if (!mention) return { status: "unmatched" };
      const referent = anchor(prior, mention.form, knowledge);
      const revised = referent && revisedGoal(reading2, mention.form, referent.name, sop, knowledge);
      if (!revised) return {
        status: "needs_input",
        reason: "unresolved-encyclopedia-reference",
        message: "Which person or subject do you mean? Please restate the question using their name."
      };
      const rewrittenText = text.replace(mention.pattern, () => referent.name);
      const plan3 = groundQuestion(revised, { text: rewrittenText, syntax });
      if (plan3.status !== "grounded" || plan3.tool !== verifyTool) return { status: "unmatched" };
      return { ...plan3, skill: "encyclopedia-followup", evidence: {
        ...plan3.evidence,
        originalText: text,
        originalSemanticGoal: sop,
        syntax: syntax[0],
        resolvedText: rewrittenText,
        referent: referent.name,
        relation: referent.relation,
        previousQuestion: prior.question.text,
        previousAnswer: prior.citation.answer,
        citationId: prior.citation.id,
        previousExecution: prior.execution
      } };
    } catch {
      return { status: "unmatched" };
    }
  }
  return { observe, ground, readSource: (receipt2) => prior?.receipt === receipt2 && (prior.citation.sourceType !== "user" || selectedReadingSource(readingSource, prior.citation.id)) ? structuredClone(prior) : null };
}
var passageDialogueTools = [{
  name: recallTool,
  family: "knowledge",
  kind: "read",
  inputFields: [field("receipt", "string")],
  sample: { input: { receipt: "citation_1" } },
  description: "Recall the source and exact supporting excerpt of the preceding verified passage answer.",
  semantics: "Read a bounded verified citation from this conversation.",
  run({ receipt: receipt2 }, { passageDialogue } = {}) {
    const entry = passageDialogue?.readSource(receipt2);
    if (!entry) return result({}, "There is no verified passage source for that request.", { status: "not-found", epistemic: "summary" });
    const { citation, question } = entry;
    const credit = citation.license ? " \xB7 " + citation.license : "";
    return result(
      { question: question.text, answer: citation.answer, citations: [citation] },
      citation.title + " \xB7 " + citation.source + credit + "\n\u201C" + citation.text + "\u201D\n" + citation.url,
      { epistemic: "observed", evidence: [citation] }
    );
  }
}];

// skills/evidence-qa/relation-asset.generated.mjs
var passageRelationText = '# Explicit source-side predicate witnesses, authored for the passage verifier.\n@official evidence.relation family="designation" label="official name" request="official name" request="formal name" request="legal name" request="official designation" concept="official-name" concept="formal-name" concept="legal-name" prefix="officially called" prefix="officially known as" prefix="officially named" prefix="legally named" prefix="official name is" prefix="formal name is" prefix="legal name is" prefix="official designation is" suffix="is its official name" suffix="is the official name of" suffix="is the formal name of" suffix="is the legal name of"\n@nickname evidence.relation family="designation" label="nickname" request="nickname" request="nicknames" concept="nickname" prefix="nicknamed" prefix="nickname is" prefix="nickname was" prefix="known by the nickname" prefix="given the nickname" suffix="is its nickname" suffix="is the nickname of" suffix="was the nickname of"\n@birth evidence.relation family="designation" label="birth name" request="birth name" concept="birth-name" prefix="born as" prefix="birth name is" prefix="birth name was" suffix="is the birth name of" suffix="was the birth name of"\n@former evidence.relation family="designation" label="former name" request="former name" request="previous name" concept="former-name" prefix="formerly called" prefix="formerly known as" prefix="previously named" prefix="former name is" prefix="previous name was" suffix="was the former name of" suffix="is the former name of"\n@pen evidence.relation family="designation" label="pseudonym" request="pseudonym" request="pen name" request="stage name" concept="pseudonym" concept="pen-name" concept="stage-name" prefix="pseudonym is" prefix="pen name is" prefix="stage name is" prefix="wrote under the pseudonym" prefix="performed under the stage name" suffix="is the pseudonym of" suffix="was the pen name of" suffix="is the stage name of"\n@author evidence.relation family="publication" label="author" request="author" request="writer" concept="author" concept="writer" action="write" prefix="written by" prefix="authored by" prefix="author is" suffix="is the author of" suffix="was the author of"\n@editor evidence.relation family="publication" label="editor" request="editor" concept="editor" prefix="edited by" prefix="editor is" suffix="is the editor of" suffix="was the editor of"\n@translator evidence.relation family="publication" label="translator" request="translator" concept="translator" prefix="translated by" prefix="translator is" suffix="is the translator of" suffix="was the translator of"\n@producer evidence.relation family="production" label="producer" request="producer" concept="producer" prefix="produced by" prefix="producer is" suffix="is the producer of" suffix="was the producer of"\n@director evidence.relation family="production" label="director" request="director" concept="director" action="direct" prefix="directed by" prefix="director is" suffix="is the director of" suffix="was the director of"\n@capital evidence.relation family="municipal-role" label="capital" request="capital" request="capital city" concept="capital" prefix="capital is" prefix="capital city is" suffix="is the capital of" suffix="is the capital city of"\n@largest evidence.relation family="municipal-role" label="largest city" request="largest city" request="biggest city" concept="largest-city" prefix="largest city is" prefix="biggest city is" suffix="is the largest city in" suffix="is the biggest city in"\n@publisher evidence.relation family="publication" label="publisher" request="publisher" concept="publisher" prefix="published by" prefix="publisher is" suffix="is the publisher of" suffix="was the publisher of"\n';

// skills/evidence-qa/relation-verification.mjs
var array = (value) => value === void 0 ? [] : Array.isArray(value) ? value : [value];
var normalized = (value) => String(value ?? "").normalize("NFKC").replace(/[’‘]/gu, "'").toLowerCase().trim().replace(/\s+/gu, " ");
var quote = (value) => value.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
var properSubject = /^\p{Lu}[\p{L}\p{M}\p{N}'’.-]*(?: \p{Lu}[\p{L}\p{M}\p{N}'’.-]*){0,5}$/u;
var article = "(?:(?:the|a|an)\\s+)?";
var gap = `[\\s:"\u201C\u201D'\u2018\u2019(]*`;
var endBound = "(?=$|[^\\p{L}\\p{N}])";
var startBound = "(?:^|[^\\p{L}\\p{N}])";
var relationRows = parseSop(passageRelationText).wires.map((row) => {
  const request = array(row.request);
  const surface = request.map(quote).sort((a, b) => b.length - a.length).join("|");
  const prefix2 = array(row.prefix).map(quote).sort((a, b) => b.length - a.length).join("|");
  const suffix = array(row.suffix).map(quote).sort((a, b) => b.length - a.length).join("|");
  return {
    id: row.id.$ref,
    label: row.label,
    family: row.family,
    request,
    concept: array(row.concept),
    action: array(row.action),
    before: new RegExp(startBound + "(?<predicate>" + prefix2 + ")" + gap + article + gap + "$", "iu"),
    beforeNot: new RegExp(startBound + "(?<predicate>" + prefix2 + ")\\s+(?:not|never)" + gap + article + gap + "$", "iu"),
    after: new RegExp("^" + gap + "(?<predicate>" + suffix + ")" + endBound, "iu"),
    afterNot: new RegExp("^" + gap + "(?:is|was)\\s+not\\s+(?:its|the)\\s+(?:" + surface + ")" + endBound, "iu"),
    labelBefore: new RegExp(startBound + "(?<predicate>" + surface + ")\\s*:" + gap + article + gap + "$", "iu"),
    objectOf: new RegExp("\\s+(?:" + surface + ")\\s+of\\s+(.{1,70}?)\\s+(?:is|was)" + gap + article + gap + "$", "iu"),
    question: new RegExp("^what (?:is|was|are|were) (?:the )?(?:" + surface + ") (?:of|for) .+\\?$|^what (?:is|was|are|were) .+?'s (?:" + surface + ")\\?$", "iu")
  };
});
var concepts = new Set(relationRows.flatMap((row) => row.concept));
function headName(rows2, term2) {
  if (typeof term2 === "string") return term2;
  const node = rows2.find((row) => row.id.$ref === term2?.$ref);
  const names = array(node?.name);
  return names.every((value) => typeof value === "string") ? names.join(" ") : "";
}
function requested(input, allowAction) {
  const rows2 = parseSop(input.sop).wires;
  const root = rows2[0], concept = normalized(root?.concept);
  const typed = relationRows.filter((row) => row.concept.includes(concept) || allowAction && row.action.includes(concept) || array(root?.property).some((property) => row.request.includes(normalized(property)) || row.request.includes(normalized(property) + " " + concept)));
  const phrase3 = normalized(input.text).replace(/\s+\?$/u, "?");
  const surfaced = relationRows.filter((row) => row.question.test(phrase3));
  if (typed.length && surfaced.length && !typed.some((row) => surfaced.includes(row))) return { ambiguous: true };
  const choices = [.../* @__PURE__ */ new Set([...typed, ...surfaced])];
  if (choices.length > 1) return { ambiguous: true };
  if (!choices.length) return null;
  const subject = [root?.possessor, root?.theme, root?.topic].flatMap(array).map((term2) => headName(rows2, term2)).find((value) => value && !concepts.has(normalized(value)) && properSubject.test(value.trim()));
  return { relation: choices[0], subject };
}
function ownerBefore(text) {
  const possessive = /(?:^|[.!?,;(]\s*|^\s*)([\p{Lu}][\p{L}\p{M}\p{N}'’ .-]{0,66})['’]s\s*$/u.exec(text)?.[1];
  if (possessive && properSubject.test(possessive.trim())) return possessive.trim();
  const copula2 = /(?:^|[.!?,;(]\s*|^\s*)([\p{Lu}][\p{L}\p{M}\p{N}'’ .-]{0,66})\s*(?:\(|\b(?:is|was)\s+)$/u.exec(text)?.[1];
  return copula2 && properSubject.test(copula2.trim()) ? copula2.trim() : null;
}
function ownerAfter(text) {
  const name = text.trim().split(/[.,;!?)]/u, 1)[0]?.trim();
  return name && properSubject.test(name) ? name : null;
}
function valuePrefixes(left) {
  const values = [left];
  const tail = /(?:^|\s)((?:\p{Lu}[\p{L}\p{M}\p{N}'’-]*|of|de|del|da|van|von)\s+)$/u;
  let text = left;
  for (let index = 0; index < 8; index++) {
    const match = tail.exec(text);
    if (!match) break;
    text = text.slice(0, text.length - match[1].length);
    values.push(text);
  }
  return values;
}
var tentative = /\b(?:not|never|allegedly|supposedly|reportedly|perhaps|possibly|purportedly|mistakenly)\s*$/iu;
function witnesses(passage, { start, end }, title) {
  const left = passage.slice(Math.max(0, start - 176), start), right = passage.slice(end, end + 130);
  const matches = [], prefixes = valuePrefixes(left);
  for (const row of relationRows) {
    const object = prefixes.map((prefix2) => row.objectOf.exec(prefix2)).find(Boolean);
    const prefixWitness = prefixes.map((prefix2) => {
      const denied = row.beforeNot.exec(prefix2);
      const before = denied ?? row.before.exec(prefix2) ?? row.labelBefore.exec(prefix2);
      return before ? { prefix: prefix2, before, denied: Boolean(denied) } : null;
    }).find(Boolean);
    const after = row.after.exec(right);
    const negative = row.afterNot.exec(right);
    if (object) {
      const owner = object[1].trim();
      if (properSubject.test(owner)) matches.push({ row, owner, negative: false });
    }
    if (prefixWitness) {
      const { prefix: prefix2, before, denied } = prefixWitness;
      const index = prefix2.toLowerCase().lastIndexOf(before.groups.predicate.toLowerCase());
      const subject = prefix2.slice(0, index);
      const declared = title && new RegExp("^" + quote(title) + "\\s+(?:is|was)\\s+[^.,;:()]{1,100}\\s$", "iu").test(subject) && !/\b(?:and|or|but|who|which|that|whose|if|when|while|after|before|not|never|said|claims?|about|by)\b/iu.test(subject.slice(title.length));
      matches.push({ row, owner: ownerBefore(subject) || (declared ? title : null), negative: denied || tentative.test(subject) });
    }
    if (after) {
      const rest = right.slice(after[0].length);
      matches.push({ row, owner: ownerAfter(rest), negative: false });
    }
    if (negative) matches.push({ row, owner: null, negative: true });
  }
  return matches;
}
function checkPassageRelation(input, passage, proposal, { requireOwner = false } = {}) {
  const ask = requested(input, requireOwner);
  if (!ask) return { status: "unscoped" };
  if (ask.ambiguous) return { status: "ambiguous-question" };
  const { relation: relation3, subject } = ask;
  const evidence = witnesses(passage.text, proposal, requireOwner ? passage.title.replace(/\s+\([^()]+\)$/u, "") : void 0);
  const agreesOwner = (witness) => subject && witness.owner ? normalized(subject) === normalized(witness.owner) : !requireOwner;
  const matching = evidence.filter((witness) => witness.row === relation3 && agreesOwner(witness));
  const contrary = evidence.filter((witness) => !witness.negative && witness.row !== relation3 && agreesOwner(witness));
  if (matching.some((witness) => witness.negative))
    return { status: "ambiguous-source", requested: relation3.label };
  const sameFamily = contrary.filter((witness) => witness.row.family === relation3.family);
  if (matching.length && sameFamily.length)
    return { status: "ambiguous-source", requested: relation3.label };
  if (matching.length) return { status: "supported", requested: relation3.label };
  if (contrary.length) return {
    status: "different-relation",
    requested: relation3.label,
    observed: [...new Set((sameFamily.length ? sameFamily : contrary).map((witness) => witness.row.label))]
  };
  if (evidence.some((witness) => !witness.negative && witness.owner && !agreesOwner(witness)))
    return { status: "different-subject", requested: relation3.label };
  return { status: "unwitnessed", requested: relation3.label };
}

// skills/evidence-qa/index.mjs
var searchTool = "knowledge.search-passages";
var extractTool = "knowledge.extract-passage-answer";
var fields2 = [
  field("text", "string"),
  field("sop", "string"),
  field("syntax", "string"),
  field("sourceId", "string", false, "The exact ID of the currently selected user passage, when supplied."),
  field("originalGoals", "Strings", false, "Original semantic circuits for a syntax-verified repair against a supplied passage.")
];
var sample = {
  input: {
    text: "Who painted The Night Watch?",
    sop: '@g semantic-goal.query concept="paint" agent=asked theme="watch"',
    syntax: '@n syntax.nominal head="Who"'
  }
};
var stop = (summary, status2 = "not-found", value = {}) => result(value, summary, { status: status2, epistemic: "summary" });
var string = (value) => typeof value === "string" && value.length > 0;
var status = (question, provider) => !question ? "This lookup needs a standalone factual question." : !provider ? "The host has no passage provider." : null;
function sourceRecord(row) {
  return row && ["id", "title", "url", "text", "source"].every((key) => string(row[key])) && row.sourceType !== "user" && row.url.startsWith("https://") && row.text.length <= 12e3 && row.id.length <= 256;
}
function retainedPassages(passages, frame, readingSource) {
  if (!Array.isArray(passages) || !passages.length || passages.length > 5) return null;
  if (frame.sourceId) {
    const active = selectedReadingSource(readingSource, frame.sourceId);
    const [record2] = passages;
    if (!active || passages.length !== 1 || !Object.keys(active).every((key) => active[key] === record2?.[key])) return null;
    return [active];
  }
  return passages.every(sourceRecord) ? passages : null;
}
function normalizedWords(text) {
  const words7 = text.normalize("NFKD").toLowerCase().replace(/\p{M}/gu, "").match(/[\p{L}\p{N}]+/gu) ?? [];
  return " " + words7.join(" ") + " ";
}
function preservesNamedEntities(passage, frame) {
  const surface = normalizedWords(passage.title + " " + passage.text);
  return frame.namedEntities.every(
    (name) => surface.includes(normalizedWords(name))
  );
}
var evidenceTools = [
  {
    name: searchTool,
    family: "knowledge",
    kind: "read",
    inputFields: fields2,
    sample,
    description: "Retrieve the selected user passage or search encyclopedia passages for a factual question.",
    semantics: "A search observation contains candidate sources; retrieval alone does not establish an answer.",
    async run(input, { passageSearch, readingSource, signal } = {}) {
      const frame = publicQuestion(input);
      signal?.throwIfAborted();
      if (frame?.sourceId) {
        const passage = selectedReadingSource(readingSource, frame.sourceId);
        if (!passage) return stop("The selected reading passage is no longer available.");
        if (!preservesNamedEntities(passage, frame))
          return stop("The selected passage did not identify the named subject of your question.");
        const { id, title, url, sourceType } = passage;
        return result({ passages: [passage], completeSearch: true }, "Retrieved the selected reading passage.", {
          epistemic: "candidate",
          evidence: [{ id, title, url, sourceType }]
        });
      }
      const error = status(frame, passageSearch);
      if (error) return stop(error, "invalid");
      const search2 = await passageSearch();
      const page = await search2.search(frame.question, { limit: 5, signal });
      signal?.throwIfAborted();
      if (!Array.isArray(page?.passages) || page.passages.length > 5 || !page.passages.every(sourceRecord) || new Set(page.passages.map((row) => row.id)).size !== page.passages.length)
        return stop(
          "The search returned invalid passage references.",
          "invalid"
        );
      if (!page.passages.length)
        return stop("I could not find a relevant encyclopedia passage.");
      const passages = page.passages.filter(
        (passage) => preservesNamedEntities(passage, frame)
      );
      if (!passages.length)
        return stop(
          "The retrieved passages did not identify the named subject of your question."
        );
      return result(
        { passages, completeSearch: page.complete === true },
        "Retrieved " + passages.length + " candidate passages.",
        {
          epistemic: "candidate",
          evidence: passages.map(({ id, title, url }) => ({ id, title, url }))
        }
      );
    }
  },
  {
    name: extractTool,
    family: "knowledge",
    kind: "read",
    inputFields: fields2,
    sample,
    dependencies: [{ tool: searchTool, as: "retrieval" }],
    description: "Propose an answer span from the retrieved passages using the local reader.",
    semantics: "A proposed span retains its passage ID and UTF-16 offsets for independent verification.",
    async run(input, { evidence, passageQA, readingSource, signal } = {}) {
      const frame = publicQuestion(input), error = status(frame, passageQA);
      if (error) return stop(error, "invalid");
      const passages = retainedPassages(evidence?.retrieval?.passages, frame, readingSource);
      if (!passages)
        return stop("There is no usable search observation.", "invalid");
      signal?.throwIfAborted();
      const reader = await passageQA();
      const proposal = await reader.answer(
        { question: frame.question, passages },
        { signal }
      );
      signal?.throwIfAborted();
      if (frame.sourceId && selectedReadingSource(readingSource, frame.sourceId) !== passages[0])
        return stop("The selected reading passage changed during extraction.");
      if (proposal?.status !== "answered")
        return stop(
          "The available passages did not support a sufficiently confident answer."
        );
      const span = proposal.evidence;
      if (!string(proposal.answer) || !Number.isFinite(proposal.confidence) || proposal.confidence < 0 || proposal.confidence > 1 || !span)
        return stop(
          "The passage reader returned an invalid proposal.",
          "invalid"
        );
      return result(
        {
          answer: proposal.answer,
          confidence: proposal.confidence,
          passageId: span.passageId,
          start: span.start,
          end: span.end
        },
        "The reader proposed a span in the retrieved evidence.",
        { epistemic: "candidate" }
      );
    }
  },
  {
    name: verifyTool,
    family: "knowledge",
    kind: "read",
    inputFields: fields2,
    sample,
    dependencies: [
      { tool: searchTool, as: "retrieval" },
      { tool: extractTool, as: "proposal" }
    ],
    description: "Verify a proposed answer against its retrieved encyclopedia or user source.",
    semantics: "Verifies source identity and literal offsets, and rejects explicitly conflicting relation evidence.",
    run(input, { evidence, readingSource } = {}) {
      const frame = publicQuestion(input);
      if (!frame)
        return stop(
          "This verification needs a valid factual question.",
          "invalid"
        );
      const proposal = evidence?.proposal;
      const passages = retainedPassages(evidence?.retrieval?.passages, frame, readingSource);
      const passage = passages?.find((p) => p.id === proposal?.passageId);
      if (!passage || !Number.isSafeInteger(proposal.start) || !Number.isSafeInteger(proposal.end) || proposal.start < 0 || proposal.end <= proposal.start || proposal.end > passage.text.length || passage.text.slice(proposal.start, proposal.end) !== proposal.answer)
        return stop(
          "The proposed answer could not be verified against its source."
        );
      const relation3 = checkPassageRelation(input, passage, proposal);
      if (relation3.status === "different-relation") {
        return stop("The cited words establish the property \u201C" + relation3.observed.join("\u201D or \u201C") + "\u201D. The requested property \u201C" + relation3.requested + "\u201D needs separate evidence.");
      }
      if (relation3.status === "different-subject")
        return stop("The cited wording assigns that property to a different subject.");
      if (relation3.status === "ambiguous-source")
        return stop("The cited wording is ambiguous about the requested property.");
      if (relation3.status === "ambiguous-question")
        return stop("Please ask for one property at a time.");
      const {
        id,
        title,
        url,
        source: source3,
        text,
        license,
        licenseUrl,
        contributorsUrl,
        sourceRevision,
        sourceType,
        snapshot
      } = passage;
      const citation = {
        id,
        title,
        url,
        source: source3,
        text,
        start: proposal.start,
        end: proposal.end,
        ...sourceType && { sourceType },
        ...license && { license },
        ...licenseUrl && { licenseUrl },
        ...contributorsUrl && { contributorsUrl },
        ...sourceRevision && { sourceRevision },
        ...snapshot && { snapshot }
      };
      return result(
        {
          answer: proposal.answer,
          confidence: proposal.confidence,
          citations: [citation]
        },
        proposal.answer,
        { epistemic: "observed", evidence: [citation] }
      );
    }
  }
];

// skills/lexicon/index.mjs
var unmatched = Object.freeze({ status: "unmatched" });
var nounPhrase = "[\\p{L}][\\p{L}'\u2019-]*(?:\\s+[\\p{L}][\\p{L}'\u2019-]*){0,4}";
var frames = [
  [
    "copula",
    new RegExp(
      "^what (?:is|are) (?:(?:a|an) )?(" + nounPhrase + ")[?.!]*$",
      "iu"
    )
  ],
  [
    "define",
    new RegExp(
      "^(?:please )?define (?:the word )?(" + nounPhrase + ")[?.!]*$",
      "iu"
    )
  ],
  [
    "mean",
    new RegExp(
      "^what does (?:the word )?(" + nounPhrase + ") mean[?.!]*$",
      "iu"
    )
  ]
];
var normalize2 = (word2) => word2.trim().toLowerCase().replace(/\s+/gu, " ");
var allowed3 = (wire, fields6) => Object.keys(wire).every((key) => ["id", "type", ...fields6].includes(key));
function groundDefinition(sop, { text = "", intent } = {}) {
  let wires;
  try {
    ({ wires } = parseSop(sop));
  } catch {
    return unmatched;
  }
  if (wires.length !== 1) return unmatched;
  const [root] = wires;
  for (const [frame, pattern] of frames) {
    const match = pattern.exec(text.trim());
    if (!match) continue;
    let word2;
    if (frame === "copula" && root.type === "semantic-goal.query" && allowed3(root, ["concept", "property"])) {
      word2 = [...[root.property ?? []].flat(), root.concept].join(" ");
    } else if (frame === "define" && root.type === "semantic-goal.task" && root.concept === "define" && root.agent === "assistant" && allowed3(root, ["concept", "agent", "theme"])) {
      word2 = root.theme;
    } else if (frame === "mean" && root.type === "semantic-goal.query" && root.concept === "mean" && root.theme === "asked" && (root.tense === void 0 || root.tense === "present") && allowed3(root, ["concept", "tense", "agent", "theme"])) {
      word2 = root.agent;
    }
    if (typeof word2 === "string" && normalize2(word2) === normalize2(match[1])) {
      const input = {
        word: normalize2(word2),
        ...frame === "copula" && { partOfSpeech: "noun" }
      };
      return {
        status: "grounded",
        tool: "dictionary.define",
        skill: "word-definition",
        ...intent && { intent },
        requestText: cognitiveRequest(intent ?? "dictionary.define", input),
        evidence: { frame, term: input.word }
      };
    }
  }
  return unmatched;
}
async function loadLexiconZip(bytes) {
  const files = await readZipFiles(bytes, {
    maxBytes: 16 * 1024 * 1024,
    maxFiles: 3
  });
  const metadata = JSON.parse(files.get("manifest.json")), index = new Map(JSON.parse(files.get("senses.json")));
  if (!files.has("LICENSE") || metadata.words !== index.size || metadata.world !== "k.words")
    throw Error("Invalid lexical knowledge pack.");
  return {
    metadata,
    lookup(word2) {
      return index.get(normalize2(word2)) ?? [];
    }
  };
}
var lexicalTools = [
  {
    name: "dictionary.define",
    family: "knowledge",
    kind: "read",
    description: "Look up an exact word or expression in the packaged English lexical knowledge.",
    semantics: "Give attested senses, with their source wire identifiers. Multiple senses are displayed separately.",
    limits: "Returns up to three senses of an exact headword.",
    inputFields: [
      field("word", "string"),
      field("partOfSpeech", "string", false)
    ],
    sample: { input: { word: "compass" } },
    async run({ word: word2, partOfSpeech }, { lexicon, signal } = {}) {
      signal?.throwIfAborted();
      if (!lexicon || typeof word2 !== "string" || !word2.trim() || word2.length > 160)
        return result({}, "A word and a lexical knowledge pack are required.", {
          status: "invalid"
        });
      const book = await lexicon();
      signal?.throwIfAborted();
      const senses = book.lookup(word2).filter((s) => !partOfSpeech || s.pos === partOfSpeech);
      if (!senses.length)
        return result(
          { word: word2 },
          "The lexical knowledge pack has no definition for \u201C" + word2 + "\u201D.",
          { status: "not-found", epistemic: "observed" }
        );
      const shown = senses.slice(0, 3), source3 = book.metadata.source;
      const summary = shown.map((s, i) => (shown.length > 1 ? i + 1 + ". " : "") + s.gloss).join("\n");
      return result(
        { word: word2, senses: shown, total: senses.length, source: source3 },
        word2 + " (" + source3 + ")\n" + summary,
        {
          epistemic: "observed",
          evidence: shown.map(({ id }) => ({ id, source: source3 }))
        }
      );
    }
  }
];

// skills/proof-query/workspace.mjs
var moduleName = "proof-board";
var fields3 = {
  workspace: [["name", "string", true]],
  proposition: [["label", "string", true], ["alias", "string", false, true]],
  assertion: [["name", "string", true], ["proposition", "ref", true]],
  rule: [["name", "string", true], ["premise", "ref", true, true], ["conclusion", "ref", true]]
};
var schemaHeader = "@proof-board core.module name=proof-board version=1 " + Object.keys(fields3).map((name) => "exports=" + name).join(" ");
var fieldSpecs = Object.entries(fields3).map(([name, spec]) => [moduleName + "." + name, spec]);
var schemas = Object.fromEntries(fieldSpecs.map(([name, spec]) => [name, { open: false, fields: Object.fromEntries(spec.map(([key, kind, required, many2]) => [key, { type: many2 ? "term" : kind, required }])) }]));
var proofWorkspaceSchema = [schemaHeader, ...fieldSpecs.flatMap(([name, spec]) => [
  "@" + name + " core.type of=" + name + " closed=true",
  ...spec.map(([key, kind, required, many2]) => "@" + name + "." + key + " core.slot of=" + name + " key=" + key + " kind=" + kind + (kind === "ref" ? " type=proof-board.proposition" : "") + (many2 ? " many=true" : "") + (required ? " required=true present=true" : ""))
])].join("\n") + "\n";
var boards = /* @__PURE__ */ new WeakMap();
var asList5 = (value) => value === void 0 ? [] : Array.isArray(value) ? value : [value];
var normalizeLabel = (value) => typeof value === "string" ? value.normalize("NFKC").trim().toLowerCase().replace(/\s+/gu, " ") : "";
var phrase = (value) => typeof value === "string" && value.length <= 96 && /^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N} _'-]*$/u.test(value);
async function loadProofWorkspace(source3) {
  if (typeof source3 !== "string" || source3.length > 32768 || /[\uD800-\uDFFF]/u.test(source3))
    throw new TypeError("Supply a proof board as bounded UTF-8 SOP text.");
  const { wires } = parseSop(source3);
  const errors = validateWires(wires, schemas);
  if (errors.length) throw new TypeError(errors[0]);
  const roots = wires.filter((wire) => wire.type === "proof-board.workspace");
  const symbols = wires.filter((wire) => wire.type === "proof-board.proposition");
  const premises = wires.filter((wire) => ["proof-board.assertion", "proof-board.rule"].includes(wire.type));
  if (roots.length !== 1 || !phrase(roots[0].name) || !symbols.length || symbols.length > 96 || !premises.length || premises.length > 128)
    throw new TypeError("A proof board needs one workspace, 1\u201396 propositions and 1\u2013128 premises.");
  const byAtom = /* @__PURE__ */ new Map(), labels = /* @__PURE__ */ new Map(), byPremise = /* @__PURE__ */ new Map();
  const propositions = symbols.map((symbol) => {
    const aliases = asList5(symbol.alias);
    if (aliases.length > 8 || ![symbol.label, ...aliases].every(phrase))
      throw new TypeError("Invalid proposition label or aliases on @" + symbol.id.$ref);
    const record2 = Object.freeze({ atom: symbol.id.$ref, label: symbol.label, aliases: Object.freeze(aliases) });
    for (const name of [record2.label, ...record2.aliases]) {
      const key = normalizeLabel(name);
      if (labels.has(key)) throw new TypeError("Duplicate proof proposition label " + name);
      labels.set(key, record2);
    }
    byAtom.set(record2.atom, record2);
    return record2;
  });
  function atom(ref6) {
    if (typeof ref6?.$ref !== "string" || !byAtom.has(ref6.$ref))
      throw new TypeError("Proof premises must reference a declared proposition.");
    return ref6.$ref;
  }
  const candidates = premises.map((premise) => {
    const id2 = premise.id.$ref;
    if (!phrase(premise.name)) throw new TypeError("Invalid premise name on @" + id2);
    const assertion = premise.type === "proof-board.assertion";
    const head = atom(assertion ? premise.proposition : premise.conclusion);
    const body = assertion ? [] : asList5(premise.premise).map(atom);
    if (!assertion && (!body.length || body.length > 8 || new Set(body).size !== body.length))
      throw new TypeError("Rules need 1\u20138 distinct premises on @" + id2);
    byPremise.set(id2, Object.freeze({ id: id2, name: premise.name, kind: assertion ? "assertion" : "rule", head, body: Object.freeze(body) }));
    const roles = assertion ? { atom: head } : { head, body: Object.freeze(body) };
    return Object.freeze({ id: id2, concept: assertion ? "assertion" : "rule", roles: Object.freeze(roles) });
  });
  const id = "proof-board:sha256:" + await sha256(source3);
  const workspace = Object.freeze({
    id,
    name: roots[0].name,
    propositions: Object.freeze(propositions),
    premiseCount: candidates.length
  });
  const known = candidates.filter((candidate) => candidate.concept === "assertion").map((candidate) => candidate.roles.atom);
  boards.set(workspace, Object.freeze({
    label: (name) => labels.get(name),
    proposition: (id2) => byAtom.get(id2),
    premise: (id2) => byPremise.get(id2),
    candidates: Object.freeze(candidates),
    known: Object.freeze([...new Set(known)])
  }));
  return workspace;
}
function loadedBoard(workspace) {
  return boards.get(workspace);
}
async function loadProofExampleZip(bytes) {
  const files = await readZipFiles(bytes, { maxBytes: 64 * 1024, maxFiles: 2 });
  if (files.size !== 2 || files.get("schema.sop") !== proofWorkspaceSchema || !files.has("example.sop"))
    throw new TypeError("Expected the canonical proof-board schema and example SOP.");
  const source3 = files.get("example.sop");
  await loadProofWorkspace(source3);
  return source3;
}

// skills/proof-query/index.mjs
var proofQueryTool = "proof.verify-workspace";
var proofRankingTool = "intuition-relevance";
var query3 = "semantic-goal.query";
var task2 = "semantic-goal.task";
var info2 = "semantic-goal.info";
var nominal2 = "syntax.nominal";
var clause2 = "syntax.clause";
var only5 = (node, keys) => Object.keys(node ?? {}).every((key) => ["id", "type", ...keys].includes(key));
var requestForm = /^(?:(please\s+)?prove\s+|((?:can|could)\s+you)\s+prove\s+)([\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N} _'-]*)[?.]?$/iu;
var maxLimit = 32;
var maxOperations = 2e4;
var validLimit = (limit) => Number.isSafeInteger(limit) && limit >= 1 && limit <= maxLimit;
function surfaceWitness(text, syntax) {
  if (typeof text !== "string" || text.length > 160 || !Array.isArray(syntax) || syntax.length !== 1 || typeof syntax[0] !== "string" || syntax[0].length > 4096) return null;
  const match = requestForm.exec(text.trim());
  if (!match) return null;
  const [, please, question, name] = match;
  const target = normalizeLabel(name);
  const { wires } = parseSop(syntax[0]);
  const head = wires.find((wire) => wire.type === clause2);
  const referred = (ref6) => wires.find((wire) => wire.id.$ref === ref6?.$ref);
  const subject = referred(head?.subject), object = referred(head?.complement);
  if (!head || object?.type !== nominal2 || !only5(object, ["head", "dependent"]) || typeof object.head !== "string" || !asList5(object.dependent).every((term2) => typeof term2 === "string")) return null;
  const terms2 = [...asList5(object.dependent), object.head];
  const discourse = normalizeLabel(head.discourse);
  if (discourse !== (please ? "please" : "")) return null;
  if (head.form === "fragment" && !question && !please && wires.length === 2 && only5(head, ["form", "complement", "modifier"]) && normalizeLabel(terms2.shift()) === "prove") {
    const echoed = normalizeLabel([...terms2, ...asList5(head.modifier)].join(" "));
    return echoed === target ? { target, fragment: true } : null;
  }
  if (normalizeLabel(head.verb) !== "prove" || normalizeLabel([...terms2, ...asList5(head.modifier)].join(" ")) !== target || !only5(head, ["form", "verb", "subject", "auxiliary", "complement", "discourse", "modifier"])) return null;
  const interrogative = question && wires.length === 3 && head.form === "interrogative" && ["can", "could"].includes(normalizeLabel(head.auxiliary)) && normalizeLabel(question).startsWith(normalizeLabel(head.auxiliary) + " ") && subject?.type === nominal2 && normalizeLabel(subject.head) === "you" && only5(subject, ["head"]);
  const imperative = !question && wires.length === 2 && head.form === "imperative" && head.subject === void 0 && head.auxiliary === void 0;
  return interrogative || imperative ? { target, fragment: false } : null;
}
function compatibleGoal(sop, witness) {
  if (typeof sop !== "string" || sop.length > 4096 || !checkSemanticGoal(sop).ok) return false;
  const { wires } = parseSop(sop);
  const [root, term2] = wires;
  const target = new Set(witness.target.split(" "));
  const supports = (value) => typeof value === "string" && normalizeLabel(value).split(" ").every((word2) => target.has(word2));
  if (witness.fragment) {
    const properties = asList5(root.property);
    return wires.length === 1 && root.type === query3 && only5(root, ["concept", "name", "property", "quantity"]) && properties.includes("prove") && supports(root.concept) && properties.filter((value) => value !== "prove").every(supports) && asList5(root.name).every(supports);
  }
  if (![task2, query3].includes(root.type) || root.concept !== "prove" || root.agent !== "assistant" || !only5(root, ["concept", "agent", "theme", "modality", "polarity"]) || root.modality !== void 0 && !["ability", "possibility"].includes(root.modality) || root.polarity !== void 0 && root.polarity !== "asked") return false;
  if (wires.length === 1) return supports(root.theme);
  return wires.length === 2 && root.theme?.$ref === term2.id.$ref && [query3, info2, task2].includes(term2.type) && only5(term2, ["concept", "name", "property", "theme", "quantity"]) && (term2.concept !== void 0 || term2.name !== void 0) && [term2.concept, ...asList5(term2.name), ...asList5(term2.property), ...asList5(term2.theme)].filter((value) => value !== void 0).every(supports);
}
function proofInput(workspace, board, proposition, limit) {
  return {
    sourceId: workspace.id,
    goal: { concept: "prove", target: proposition.atom, known: board.known },
    candidates: board.candidates,
    limit
  };
}
function groundProofQuery(sop, { text, syntax, unread, workspace, limit = 12 } = {}) {
  if (unread !== void 0 && (!Array.isArray(unread) || unread.length)) return { status: "unmatched" };
  try {
    const witness = surfaceWitness(text, syntax);
    if (!witness || !compatibleGoal(sop, witness)) return { status: "unmatched" };
    const board = loadedBoard(workspace);
    if (!board) return { status: "needs_input", reason: "missing-proof-workspace", message: "Select a proof workspace first." };
    const proposition = board.label(witness.target) ?? board.label(witness.target.replace(/^the /u, ""));
    if (!proposition) return {
      status: "needs_input",
      reason: "unknown-proof-target",
      message: "Which proposition in the selected proof workspace should I verify?"
    };
    if (!validLimit(limit)) return { status: "unmatched" };
    return {
      status: "grounded",
      tool: proofQueryTool,
      skill: "workspace-proof",
      requestText: cognitiveRequest(proofQueryTool, proofInput(workspace, board, proposition, limit)),
      evidence: {
        sourceId: workspace.id,
        target: proposition.label,
        atom: proposition.atom,
        originalSemanticGoal: sop,
        originalSyntax: syntax[0],
        ...witness.fragment && { recoveredProofIntent: true }
      }
    };
  } catch {
    return { status: "unmatched" };
  }
}
function orderedPremises(board, support) {
  const pending = support.map((id) => board.premise(id));
  const introduced = /* @__PURE__ */ new Set(), steps = [];
  while (pending.length) {
    const index = pending.findIndex((premise2) => premise2?.body.every((atom) => introduced.has(atom)));
    if (index < 0) throw new Error("Verified support could not be presented in dependency order");
    const [premise] = pending.splice(index, 1);
    introduced.add(premise.head);
    steps.push({
      id: premise.id,
      name: premise.name,
      relation: premise.kind,
      conclusion: { atom: premise.head, label: board.proposition(premise.head).label },
      premises: premise.body.map((atom) => ({ atom, label: board.proposition(atom).label }))
    });
  }
  return steps;
}
function stop2(message, status2 = "invalid") {
  return result({}, message, { status: status2, epistemic: "summary" });
}
var proofQueryTools = [{
  name: proofQueryTool,
  family: "verification",
  kind: "read",
  description: "Verify a named proposition using ranked premises from the selected finite proof workspace.",
  semantics: "Check a positive Horn proof relative to the selected supplied premises. Rank scores contribute no proof evidence.",
  limits: "Up to 128 supplied premises, 1\u201332 ranked candidates, and 20,000 verifier operations. Failure to prove leaves the proposition unknown.",
  inputFields: [field("sourceId", "string"), field("goal", "Record"), field("candidates", "Records"), field("limit", "integer")],
  dependencies: [{ tool: proofRankingTool, as: "ranking" }],
  sample: { input: { sourceId: "missing", goal: { concept: "prove", target: "missing" }, candidates: [], limit: 12 }, expectedStatus: "not-found" },
  run(input, { proofWorkspace, evidence, signal } = {}) {
    const workspace = typeof proofWorkspace === "function" ? proofWorkspace() : proofWorkspace;
    const board = loadedBoard(workspace);
    if (!board || input.sourceId !== workspace.id)
      return stop2("The selected proof workspace is no longer available.", "not-found");
    const proposition = board.proposition(input.goal?.target);
    if (!proposition || !validLimit(input.limit) || !Array.isArray(input.candidates) || input.candidates.length !== board.candidates.length || stableKey(input) !== stableKey(proofInput(workspace, board, proposition, input.limit)))
      return stop2("The proposed proof input does not match the selected workspace.");
    const ranking = evidence?.ranking;
    if (!Array.isArray(ranking?.ranked) || ranking.ranked.length !== Math.min(input.limit, board.candidates.length) || ranking.examined !== board.candidates.length || ranking.retrievalComplete !== false || typeof ranking.modelId !== "string" || ranking.modelId.length > 160)
      return stop2("No checked ranking receipt was available.");
    const byId = new Map(board.candidates.map((candidate) => [candidate.id, candidate])), seen = /* @__PURE__ */ new Set(), chosen = [];
    for (const row of ranking.ranked) {
      const entry = byId.get(row?.candidate?.id);
      if (!entry || seen.has(entry.id) || stableKey(entry) !== stableKey(row.candidate))
        return stop2("The ranker proposed a premise outside the selected workspace.");
      seen.add(entry.id);
      chosen.push(entry);
    }
    signal?.throwIfAborted();
    const checked = solveCandidates(input.goal, chosen, { maxOperations });
    const scope = {
      sourceId: workspace.id,
      workspace: workspace.name,
      target: proposition.label,
      atom: proposition.atom,
      modelId: ranking.modelId,
      candidateIds: chosen.map((candidate) => candidate.id),
      operations: checked.operations,
      verifier: checked.verifier,
      verificationComplete: checked.complete
    };
    if (!checked.solved)
      return result(
        { ...scope, proofStatus: "unknown", established: false, proof: [] },
        "I could not establish " + proposition.label + " from the " + chosen.length + " ranked premises in " + workspace.name + ".",
        { epistemic: "summary", evidence: [{ sourceId: scope.sourceId, kind: "checked-selection" }] }
      );
    const proof = orderedPremises(board, checked.support);
    const chain = proof.map((premise) => premise.relation === "assertion" ? premise.name + " establishes " + premise.conclusion.label + "." : premise.name + " uses " + premise.premises.map((term2) => term2.label).join(" and ") + " to establish " + premise.conclusion.label + ".");
    return result(
      { ...scope, proofStatus: "proved", established: true, proof },
      "Verified " + proposition.label + " within " + workspace.name + ".\n" + chain.join("\n"),
      { epistemic: "observed", evidence: proof.map((step) => ({ sourceId: scope.sourceId, premiseId: step.id, relation: step.relation })) }
    );
  }
}];

// skills/world-catalog/format.mjs
var worldCatalogFormat = "world-catalog-v1";
var bucketCount = 256;
var encoder = new TextEncoder();
function normalizeName(value) {
  return typeof value === "string" ? value.normalize("NFKC").trim().toLowerCase().replace(/\s+/gu, " ") : "";
}
function bucketPath(kind, key) {
  let hash = 2166136261;
  for (const byte of encoder.encode(key)) hash = Math.imul(hash ^ byte, 16777619);
  return kind + "-" + String((hash >>> 0) % bucketCount).padStart(3, "0") + ".json.gz";
}

// skills/world-catalog/clarification.mjs
var words4 = (value) => String(value).replaceAll("_", " ");
var distinct = (values) => new Set(values).size > 1;
function catalogClarification(candidates, input, evidence) {
  if (candidates.length < 2) return null;
  const fields6 = [...new Set(candidates.flatMap((c) => Object.keys(c.identity)))].filter((key) => distinct(candidates.map((c) => c.identity[key])));
  const differentTypes = distinct(candidates.map((c) => c.type));
  const differentSlots = distinct(candidates.map((c) => c.attribute));
  const choices = candidates.map((c) => {
    const parts = [], terms2 = [];
    if (differentTypes) {
      const kind = words4(c.type.split(".").at(-1));
      parts.push(kind);
      terms2.push(kind, words4(c.world.slice(2)));
    }
    for (const key of fields6) {
      if (!Object.hasOwn(c.identity, key)) continue;
      const value = words4(c.identity[key]);
      const name = key === "n" ? "number" : words4(key);
      parts.push(name + " " + value);
      terms2.push(value);
    }
    if (differentSlots) {
      parts.push(words4(c.attribute));
      terms2.push(words4(c.attribute));
    }
    const label = parts.join(", ");
    const args = { ...input, world: c.world, type: c.type, record: c.id, slot: c.attribute };
    return { label, terms: terms2, plan: {
      status: "grounded",
      tool: "knowledge.lookup-world-catalog",
      skill: "world-catalog-attribute",
      requestText: cognitiveRequest("knowledge.lookup-world-catalog", args),
      evidence: { ...evidence, selectedRecord: c.id, attribute: c.attribute }
    } };
  });
  if (choices.some((c) => !c.label) || new Set(choices.map((c) => c.label)).size !== choices.length) return null;
  return { status: "needs_input", question: "Which record for \u201C" + input.entity + "\u201D should I use for its " + input.attribute + "?", choices, evidence };
}

// skills/world-catalog/nominal-grounding.mjs
var list6 = (term2) => term2 === void 0 ? [] : Array.isArray(term2) ? term2 : [term2];
var only6 = (wire, slots) => wire && Object.keys(wire).every((k) => k === "id" || k === "type" || slots.includes(k));
function phrase2(wire) {
  if (wire?.type !== "syntax.nominal" || !only6(wire, ["head", "dependent"]) || typeof wire.head !== "string") return null;
  const words7 = [...list6(wire.dependent), wire.head];
  if (!words7.every((w) => typeof w === "string")) return null;
  return normalizeKey(words7.join(" "))?.replace(/^the /u, "");
}
function sameInflection(surface, lemma) {
  if (typeof lemma !== "string") return false;
  const base = normalizeKey(lemma);
  if (!base) return false;
  const word2 = normalizeKey(surface);
  if (word2 === base) return true;
  const forms = [base + "s", base + "es", base + "ed", base + "ing"];
  if (base.endsWith("e")) forms.push(base + "d", base.slice(0, -1) + "ing");
  if (/[^aeiou]y$/u.test(base)) forms.push(base.slice(0, -1) + "ies");
  return forms.includes(word2);
}
function alignPropertyReading(sop, syntax, witness) {
  if (!Array.isArray(syntax) || syntax.length !== 1 || typeof syntax[0] !== "string" || syntax[0].length > 8192) return false;
  let syntactic, semantic;
  try {
    syntactic = parseSop(syntax[0]).wires;
    semantic = parseSop(sop).wires;
  } catch {
    return false;
  }
  if (syntactic.length !== 5 || semantic.length < 1 || semantic.length > 2) return false;
  const byId = new Map(syntactic.map((w) => [w.id.$ref, w]));
  const clause4 = syntactic.find((w) => w.type === "syntax.clause");
  const of = syntactic.find((w) => w.type === "syntax.relation");
  if (!only6(clause4, ["form", "verb", "subject", "complement"]) || clause4.form !== "interrogative" || !["is", "are"].includes(clause4.verb?.toLowerCase?.()) || !only6(of, ["marker", "from", "to"]) || of.marker?.toLowerCase?.() !== "of") return false;
  const subject = clause4.subject?.$ref, complement = clause4.complement?.$ref, entityId = of.to?.$ref;
  if (byId.size !== 5 || (/* @__PURE__ */ new Set([subject, complement, entityId])).size !== 3 || of.from?.$ref !== subject || phrase2(byId.get(complement)) !== "what") return false;
  const attribute = normalizeKey(witness.attribute), entity = normalizeKey(witness.entity);
  if (!attribute || !entity || phrase2(byId.get(subject)) !== attribute || phrase2(byId.get(entityId)) !== entity) return false;
  const [root, named] = semantic;
  if (root.type !== "semantic-goal.query" || !only6(root, ["concept", "possessor", "whole", "tense"]) || root.tense !== void 0 && root.tense !== "present" || !sameInflection(attribute, root.concept)) return false;
  const owners = [...list6(root.possessor), ...list6(root.whole)];
  if (owners.length !== 1) return false;
  if (typeof owners[0] === "string") return !named && normalizeKey(owners[0]) === entity;
  if (!named || owners[0]?.$ref !== named.id.$ref || named.type !== "semantic-goal.query" || !only6(named, ["concept", "property"]) || typeof named.concept !== "string") return false;
  const parts = [...list6(named.property), named.concept];
  return parts.every((w) => typeof w === "string") && normalizeKey(parts.join(" ")) === entity;
}

// skills/world-catalog/tools.mjs
var tool = "knowledge.lookup-world-catalog";
var noMatch2 = Object.freeze({ status: "unmatched" });
var functionalWords = /\b(?:if|unless|assuming|except|despite|instead|without|otherwise|only|between|compare|not|currently|latest|today|tomorrow|yesterday|my|mine|our|ours|your|yours)\b/iu;
var slotText = String.raw`[\p{L}\p{N}\p{M}][\p{L}\p{N}\p{M} .,'’()/_-]*?`;
var ofQuestion = new RegExp(`^what (?:is|are) (?:the )?(${slotText}) of (?:the )?(${slotText})\\?$`, "iu");
var possessiveQuestion = new RegExp(`^what (?:is|are) (?:the )?(${slotText})['\u2019]s (?:the )?(${slotText})\\?$`, "iu");
function literalSlots(text) {
  if (typeof text !== "string" || text.length > 400 || functionalWords.test(text)) return null;
  const one2 = text.trim().replace(/\s+/gu, " ");
  if (/[,;.!?]\s*\S/u.test(one2)) return null;
  const of = ofQuestion.exec(one2);
  if (of) return { attribute: of[1], entity: of[2] };
  const possessive = possessiveQuestion.exec(one2);
  if (possessive && !/['’]s\b/iu.test(possessive[1]) && !/['’]s\b/iu.test(possessive[2]))
    return { entity: possessive[1], attribute: possessive[2] };
  return null;
}
async function groundWorldCatalogFact(sop, { text, syntax, store, signal } = {}) {
  const witness = literalSlots(text);
  if (!witness || typeof sop !== "string" || sop.length > 8192 || !checkSemanticGoal(sop).ok || typeof store?.lookup !== "function") return noMatch2;
  const goal = readFactualQuery(sop);
  const direct = goal && normalizeKey(witness.entity) === goal.entity && [goal.attribute, goal.alternativeAttribute].includes(normalizeKey(witness.attribute));
  if (!direct && !alignPropertyReading(sop, syntax, witness)) return noMatch2;
  const input = { entity: witness.entity, attribute: witness.attribute };
  const evidence = { originalSemanticGoal: sop, ...!direct && { alignedSyntax: syntax } };
  const fact = await store.lookup(input, { signal });
  if (fact?.status === "ambiguous") {
    const complete = fact.found > fact.candidates.length && fact.found <= 64 ? await store.lookup(input, { limit: fact.found, signal }) : fact;
    if (complete.status === "ambiguous" && complete.found === complete.candidates.length)
      return catalogClarification(complete.candidates, input, evidence) ?? noMatch2;
    return { status: "needs_input", question: "Several records have the name \u201C" + input.entity + "\u201D. Could you include a more specific name in the question?", evidence };
  }
  if (fact?.status !== "ok" || !fact.values?.length || !fact.schemaSlot || !fact.entity?.type) return noMatch2;
  const requestText = cognitiveRequest(tool, { ...input, world: fact.entity.world, type: fact.entity.type });
  return {
    status: "grounded",
    tool,
    skill: "world-catalog-attribute",
    requestText,
    evidence: { ...evidence, entity: fact.entity.name, attribute: fact.attribute, schemaSlot: fact.schemaSlot }
  };
}
var worldCatalogTools = Object.freeze([{
  name: tool,
  family: "knowledge",
  kind: "read",
  description: "Read a declared scalar or set property from a source-attributed world catalog.",
  semantics: "Returns reported world facts and their provenance. Missing or ambiguous facts remain unresolved.",
  inputFields: [
    field("entity", "string"),
    field("attribute", "string"),
    field("world", "string", false),
    field("type", "string", false),
    field("record", "string", false),
    field("slot", "string", false),
    field("maxBytes", "integer", false)
  ],
  sample: { input: { entity: "Bison", attribute: "habitat", type: "k.animals.animal" } },
  async run(input, { worldCatalog, signal } = {}) {
    if (typeof worldCatalog?.lookup !== "function")
      return result({}, "The host has no world catalog.", { status: "invalid" });
    const { maxBytes, ...selector2 } = input;
    if (maxBytes !== void 0 && (!Number.isSafeInteger(maxBytes) || maxBytes < 1 || maxBytes > 4e5))
      return result({}, "The catalog byte budget must be between 1 and 400,000.", { status: "invalid" });
    const read = await worldCatalog.lookup(selector2, { signal, maxBytes });
    if (read?.status !== "ok") return result(
      { reason: read?.status ?? "unavailable", ...read },
      "The world catalog could not resolve a complete and unique fact for this question.",
      { status: "not-found", epistemic: "summary" }
    );
    const shown = [...new Set(read.values.map((entry) => entry.value))].join(", ");
    return result(
      read,
      "The catalog records " + shown + " for " + read.entity.name + " (" + read.attribute.replaceAll("_", " ") + ").",
      { epistemic: "observed", evidence: read.citations }
    );
  }
}]);

// skills/world-catalog/index.mjs
var manifestPath = "manifest.json.gz";
var maxCompressed = 7e5;
var maxExpanded = 6e6;
var decoder = new TextDecoder("utf-8", { fatal: true });
var bound = (number2, min, max) => Number.isSafeInteger(number2) && number2 >= min && number2 <= max;
var archivePath = /^(?:names|facts)-[0-2][0-9]{2}\.json\.gz$/u;
var repository = "https://github.com/ml-circuits-research/sop-knowledge-worlds";
var verifiedLimit = (value, min, max) => {
  if (!bound(value, min, max)) throw new TypeError("Invalid world catalog read limit");
  return value;
};
var ReadBudget = class extends Error {
};
async function consume(stream, max, signal) {
  const reader = stream.getReader();
  const stop4 = () => {
    reader.cancel(signal.reason).catch(() => {
    });
  };
  signal?.addEventListener("abort", stop4, { once: true });
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      signal?.throwIfAborted();
      const { value, done } = await reader.read();
      signal?.throwIfAborted();
      if (done) break;
      size += value.length;
      if (size > max) {
        await reader.cancel();
        throw Error("World catalog asset exceeds its byte bound");
      }
      chunks.push(value);
    }
  } finally {
    signal?.removeEventListener("abort", stop4);
    reader.releaseLock();
  }
  const joined = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    joined.set(chunk, offset);
    offset += chunk.length;
  }
  return joined;
}
async function fetchAsset(loadShard, path, spec, signal) {
  signal?.throwIfAborted();
  const raw = await loadShard(path, { signal });
  signal?.throwIfAborted();
  let bytes = raw;
  if (raw instanceof Response) {
    if (!raw.ok || !raw.body) throw Error("Could not read world catalog asset " + path);
    bytes = await consume(raw.body, spec?.bytes ?? maxCompressed, signal);
  } else if (raw instanceof ArrayBuffer) bytes = new Uint8Array(raw);
  if (!(bytes instanceof Uint8Array) || !bound(bytes.length, 2, maxCompressed) || bytes[0] !== 31 || bytes[1] !== 139)
    throw Error("Invalid world catalog gzip " + path);
  if (spec && (bytes.length !== spec.bytes || await sha256(bytes) !== spec.sha256))
    throw Error("World catalog asset digest mismatch " + path);
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
  const expanded = await consume(stream, spec?.expanded ?? maxExpanded, signal);
  if (spec && expanded.length !== spec.expanded) throw Error("World catalog asset length mismatch " + path);
  return JSON.parse(decoder.decode(expanded));
}
function manifestOf(value) {
  if (value?.format !== worldCatalogFormat || value.repository !== repository || !/^[a-f0-9]{40}$/u.test(value.revision) || !Array.isArray(value.sources) || !value.types || typeof value.types !== "object" || !value.shards || typeof value.shards !== "object")
    throw Error("Invalid world catalog manifest");
  const safePath = /^docs\/worlds\/k\.[\w.-]+\/shards\/[\w.-]+\.sop$/u;
  if (value.sources.some((file) => !safePath.test(file.path) || typeof file.license !== "string" || !Array.isArray(file.credits)))
    throw Error("Invalid world catalog source");
  for (const [path, item] of Object.entries(value.shards)) {
    if (!archivePath.test(path) || !bound(item?.bytes, 1, maxCompressed) || !bound(item.expanded, 1, maxExpanded) || !/^[a-f0-9]{64}$/u.test(item.sha256))
      throw Error("Invalid world catalog shard metadata");
  }
  return value;
}
function selector(value) {
  const name = normalizeName(value);
  if (!name || name.length > 256) throw new TypeError("Invalid bounded world catalog name");
  return name;
}
function scopeOf({ world, type }) {
  if (world !== void 0 && !/^k\.[\w.-]+$/u.test(world) || type !== void 0 && !/^k\.[\w.-]+\.[\w.-]+$/u.test(type))
    throw new TypeError("Use an upstream world or fully qualified record type");
  return { world, type };
}
async function openWorldCatalog({ loadShard, cacheShards = 24, signal } = {}) {
  if (typeof loadShard !== "function") throw new TypeError("A world catalog shard loader is required");
  verifiedLimit(cacheShards, 0, 128);
  signal?.throwIfAborted();
  const manifest = manifestOf(await fetchAsset(loadShard, manifestPath, void 0, signal));
  signal?.throwIfAborted();
  const cache = /* @__PURE__ */ new Map();
  const attributes = /* @__PURE__ */ new Map();
  for (const [type, descriptor] of Object.entries(manifest.types)) {
    const mapping = /* @__PURE__ */ new Map();
    for (const [key, schema3] of Object.entries(descriptor.slots)) {
      for (const alias of [key, key.replaceAll("_", " "), ...schema3.aliases]) {
        const aliasKey = normalizeName(alias);
        if (!mapping.has(aliasKey)) mapping.set(aliasKey, /* @__PURE__ */ new Set());
        mapping.get(aliasKey).add(key);
      }
    }
    attributes.set(type, mapping);
  }
  async function load(path, signal2) {
    signal2?.throwIfAborted();
    let entry = cache.get(path);
    if (entry) cache.delete(path);
    else {
      const controller = new AbortController();
      entry = { controller, readers: 0, settled: false };
      const fetched = fetchAsset(loadShard, path, manifest.shards[path], controller.signal).then((rows2) => {
        if (!Array.isArray(rows2)) throw Error("Invalid world catalog shard rows");
        return new Map(rows2.map((row) => [row[0], row]));
      });
      entry.promise = fetched.then((rows2) => {
        entry.settled = true;
        return rows2;
      }, (error) => {
        entry.settled = true;
        if (cache.get(path) === entry) cache.delete(path);
        throw error;
      });
    }
    if (cacheShards) {
      cache.set(path, entry);
      if (cache.size > cacheShards) cache.delete(cache.keys().next().value);
    }
    entry.readers++;
    let abort;
    try {
      if (!signal2) return await entry.promise;
      const cancelled = new Promise((_, reject) => {
        abort = () => reject(signal2.reason);
        signal2.addEventListener("abort", abort, { once: true });
        if (signal2.aborted) abort();
      });
      return await Promise.race([entry.promise, cancelled]);
    } finally {
      if (abort) signal2.removeEventListener("abort", abort);
      if (--entry.readers === 0 && signal2?.aborted && !entry.settled) {
        if (cache.get(path) === entry) cache.delete(path);
        entry.controller.abort(signal2.reason);
      }
    }
  }
  function request({ limit = 16, maxBytes = 4e5, signal: signal2 } = {}) {
    verifiedLimit(limit, 1, 64);
    verifiedLimit(maxBytes, 1, 2e6);
    let bytes = 0;
    const used = /* @__PURE__ */ new Set();
    return {
      limit,
      async pick(kind, key) {
        signal2?.throwIfAborted();
        const path = bucketPath(kind, key);
        const item = manifest.shards[path];
        if (!item) return void 0;
        if (!used.has(path)) {
          if (bytes + item.bytes > maxBytes) throw new ReadBudget();
          bytes += item.bytes;
          used.add(path);
        }
        const result2 = (await load(path, signal2)).get(key);
        signal2?.throwIfAborted();
        return result2;
      },
      footprint: () => ({ bytes, shards: used.size })
    };
  }
  function provenance(sourceIndex, line, id, origin) {
    const file = manifest.sources[sourceIndex];
    if (!file || !bound(line, 1, 1e6) || typeof id !== "string" || typeof origin !== "string")
      throw Error("Missing world catalog assertion provenance");
    return {
      id,
      source: origin,
      sourceType: origin.startsWith("hand-core") ? "hand-core" : "imported",
      title: "SOP Knowledge Worlds \xB7 " + file.world,
      url: repository + "/blob/" + manifest.revision + "/" + file.path + "#L" + line,
      sourceRevision: manifest.revision,
      license: file.license,
      ...!file.license.includes("CC0-1.0") || { licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/" },
      credits: file.credits.map((key) => ({
        id: key,
        url: repository + "/blob/" + manifest.revision + "/docs/worlds/LICENSES.md#" + encodeURIComponent(key)
      }))
    };
  }
  async function named(entity, scope, read) {
    const record2 = await read.pick("names", selector(entity));
    const matches = /* @__PURE__ */ new Map();
    for (const [id, type, name, identity3, alias] of record2?.[1] ?? []) {
      const world = manifest.types[type]?.world;
      if (!world || scope.world !== void 0 && scope.world !== world || scope.type !== void 0 && scope.type !== type) continue;
      const value = matches.get(id) ?? { id, type, world, name, identity: Object.fromEntries(identity3), lexicalEvidence: [] };
      if (alias) value.lexicalEvidence.push(provenance(...alias));
      matches.set(id, value);
    }
    return [...matches.values()];
  }
  function status2(read, name, details = {}) {
    return { status: name, complete: !["partial", "budget"].includes(name), ...details, ...read.footprint() };
  }
  const catalog2 = {
    summary: Object.freeze({
      ...manifest.statistics,
      sourceRevision: manifest.revision,
      sourceTypes: Object.freeze({ ...manifest.sourceTypes }),
      worldsWithFacts: Object.values(manifest.worldReport).filter((row) => row.entities).length
    }),
    describe() {
      return structuredClone({
        sourceRevision: manifest.revision,
        worldReport: manifest.worldReport,
        licenseReport: manifest.licenseReport,
        types: manifest.types,
        attribution: manifest.attribution
      });
    },
    async find(entity, options = {}) {
      const scope = scopeOf(options);
      const read = request(options);
      try {
        const candidates = await named(entity, scope, read);
        const name = candidates.length > read.limit ? "partial" : candidates.length ? "ok" : "not-found";
        return status2(read, name, { candidates: candidates.slice(0, read.limit), found: candidates.length });
      } catch (error) {
        if (error instanceof ReadBudget) return status2(read, "budget");
        throw error;
      }
    },
    async lookup({ entity, attribute, world, type, record: recordId, slot: selectedSlot } = {}, options = {}) {
      const scope = scopeOf({ world, type });
      const attributeName = selector(attribute);
      const read = request(options);
      try {
        const candidates = (await named(entity, scope, read)).flatMap((candidate) => {
          if (recordId !== void 0 && candidate.id !== recordId) return [];
          let slots = [...attributes.get(candidate.type)?.get(attributeName) ?? []];
          if (selectedSlot !== void 0) slots = slots.filter((key) => key === selectedSlot);
          else if (slots.includes(attributeName)) slots = [attributeName];
          return slots.map((slot2) => ({ ...candidate, attribute: slot2 }));
        });
        if (candidates.length > 1)
          return status2(read, "ambiguous", { candidates: candidates.slice(0, read.limit), found: candidates.length });
        if (!candidates.length) return status2(read, "not-found", { reason: "unresolved-name-or-attribute" });
        const [selected] = candidates;
        const record2 = await read.pick("facts", selected.id);
        const slot = manifest.types[selected.type]?.slots[selected.attribute];
        if (!record2 || record2[1] !== selected.type || !slot)
          throw Error("World catalog entity record did not match its identity index");
        const assertions = record2[4]?.[selected.attribute] ?? [];
        if (!assertions.length) return status2(read, "not-found", { entity: selected, reason: "unasserted-attribute" });
        const values = assertions.flatMap(([items2, source3, line, id, origin, named2]) => items2.map((value) => ({
          value,
          ...provenance(source3, line, id, origin),
          ...named2 && { named: named2 }
        })));
        const distinct2 = [...new Set(values.map((item) => item.value))];
        const resolution = !slot.many && distinct2.length > 1 ? "conflict" : values.length > read.limit ? "partial" : "ok";
        const shown = values.slice(0, read.limit);
        return status2(read, resolution, {
          entity: selected,
          attribute: selected.attribute,
          schemaSlot: slot.declaration,
          datatype: [...slot.kind],
          targetTypes: [...slot.target],
          values: shown,
          citations: shown,
          found: values.length
        });
      } catch (error) {
        if (error instanceof ReadBudget) return status2(read, "budget");
        throw error;
      }
    }
  };
  return Object.freeze(catalog2);
}

// skills/world-facts/index.mjs
var query4 = "semantic-goal.query";
var tool2 = "knowledge.lookup-world-fact";
var list7 = (value) => value === void 0 ? [] : Array.isArray(value) ? value : [value];
var normalized2 = (value) => typeof value === "string" ? value.normalize("NFKC").toLowerCase().trim().replace(/\s+/gu, " ") : "";
var identity = (domain, entity) => stableKey([domain, entity]);
var propertyKey = (domain, key) => domain + "." + key;
var valuesBy = (map, key) => map.get(key) ?? [];
var zipEntries = ["registry.sop", "projection.sop", "facts.sop", "aliases.sop", "ATTRIBUTION.txt"];
var revision = "3b2deebd85aa6ca070b7dc2ce94ff775fc891658";
var scopes = /* @__PURE__ */ new Set(["typical", "class", "definition", "convention"]);
var licenses = Object.freeze({ license: "CC0-1.0", licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/" });
var pin = "https://github.com/ml-circuits-research/sop-knowledge-worlds/blob/" + revision + "/";
var backend = /* @__PURE__ */ new WeakMap();
function sourceField(row, current, legacy) {
  if (row[current] !== void 0 && row[legacy] !== void 0 && row[current] !== row[legacy])
    throw Error("Conflicting world fact metadata " + current);
  return row[current] ?? row[legacy];
}
function add(map, key, value) {
  if (!map.has(key)) map.set(key, []);
  const bucket2 = map.get(key);
  if (!bucket2.includes(value)) bucket2.push(value);
}
function tree(wires) {
  if (!wires.length || wires.length > 12) return null;
  const wiresById = new Map(wires.map((wire) => [wire.id.$ref, wire]));
  const seen = /* @__PURE__ */ new Set();
  function visit(wire) {
    if (wire?.type !== query4 || seen.has(wire.id.$ref)) throw new Error("Expected one plain semantic query tree");
    seen.add(wire.id.$ref);
    const node = {};
    for (const [role, term2] of Object.entries(wire)) {
      let resolve = function(value) {
        return isRef(value) ? visit(wiresById.get(value.$ref)) : value;
      };
      if (role === "id" || role === "type" || role === "tense" && term2 === "present") continue;
      node[role] = Array.isArray(term2) ? term2.map(resolve) : resolve(term2);
    }
    return node;
  }
  const root = visit(wires[0]);
  return seen.size === wires.length ? root : null;
}
function entityName(value) {
  if (typeof value === "string") return normalized2(value);
  if (!value || Array.isArray(value) || typeof value !== "object" || !Object.keys(value).every((key) => ["name", "concept", "quantity"].includes(key)) || value.quantity !== void 0 && ![1, "several"].includes(value.quantity) || value.name !== void 0 && value.concept !== void 0) return "";
  if (value.name !== void 0 && !list7(value.name).every((term2) => typeof term2 === "string")) return "";
  return normalized2(value.name === void 0 ? value.concept : list7(value.name).join(" "));
}
function readGoal(sop) {
  if (typeof sop !== "string" || sop.length > 8192) return null;
  try {
    if (!checkSemanticGoal(sop).ok) return null;
    return tree(parseSop(sop).wires);
  } catch {
    return null;
  }
}
function matchingSlotDatatype(policy, value) {
  if (policy.allowed.length && !policy.allowed.includes(value) || policy.minimum !== void 0 && !(value >= policy.minimum)) return false;
  return policy.datatype.some((kind) => kind === "integer" ? Number.isSafeInteger(value) : kind === "boolean" ? typeof value === "boolean" : ["atom", "string"].includes(kind) && typeof value === "string" && value.length > 0);
}
async function loadWorldFactsZip(bytes) {
  const files = await readZipFiles(bytes, { maxBytes: 2e6, maxFiles: zipEntries.length });
  if (files.size !== zipEntries.length || zipEntries.some((name) => !files.has(name))) throw Error("Invalid world facts ZIP");
  const read = (name) => parseSop(files.get(name)).wires;
  const registry = new Map(read("registry.sop").map((row) => [row.id.$ref, row]));
  const projection = read("projection.sop");
  const policies = /* @__PURE__ */ new Map(), slots = /* @__PURE__ */ new Map(), frames2 = [], entities = /* @__PURE__ */ new Map(), attributeNames = /* @__PURE__ */ new Map(), facts = /* @__PURE__ */ new Map();
  for (const row of projection.filter((row2) => row2.type === "world.slot")) {
    const schema3 = registry.get(row.id.$ref);
    const datatype = list7(schema3?.datatype);
    const key = propertyKey(row.domain, row.key);
    if (schema3?.type !== "world.schema-slot" || row.domain !== schema3.domain || row.key !== schema3.key || !datatype.length || !datatype.every((kind) => ["atom", "string", "integer", "boolean"].includes(kind)) || typeof row.label !== "string" || !scopes.has(row.scope) || policies.has(key)) throw Error("Invalid world slot declaration");
    const declaredBy = sourceField(schema3, "declared_by", "declaredBy");
    if (typeof declaredBy !== "string") throw Error("Missing source schema slot declaration");
    const policy = Object.freeze({
      ...row,
      datatype,
      declaredBy,
      many: schema3.many === true,
      allowed: list7(schema3.allowed),
      minimum: schema3.minimum
    });
    policies.set(key, policy);
    slots.set(row.id.$ref, policy);
    add(attributeNames, normalized2(row.key), policy);
  }
  const statements = read("facts.sop");
  for (const row of statements) {
    if (row.type !== "world.entity") continue;
    const id = identity(row.domain, row.entity);
    if (!normalized2(row.entity) || entities.has(id)) throw Error("Invalid duplicate or empty entity name");
    const entity = Object.freeze({ domain: row.domain, name: row.entity });
    entities.set(id, entity);
  }
  const aliases = /* @__PURE__ */ new Map();
  for (const entity of entities.values()) add(aliases, normalized2(entity.name), entity);
  for (const row of read("aliases.sop")) {
    if (row.type !== "world.lexeme" || typeof row.url !== "string" || !row.url.startsWith(pin) || typeof row.meaning !== "string") throw Error("Invalid world lexeme");
    const targets = row.via ? [entities.get(identity(row.via.replace(/\.name$/u, ""), row.meaning))] : [policies.get(row.meaning)];
    for (const target of targets.filter(Boolean)) for (const name of list7(row.label)) {
      if (!normalized2(name)) throw Error("Invalid world alias");
      add(row.via ? aliases : attributeNames, normalized2(name), target);
    }
  }
  for (const row of projection) {
    if (row.type === "world.slot") continue;
    const slot = slots.get(row.slot?.$ref);
    if (row.type === "world.term" && slot) {
      for (const alias of list7(row.alias)) add(attributeNames, normalized2(alias), slot);
    } else if (row.type === "world.frame" && Boolean(slot) !== Boolean(row.attribute)) {
      const goal = tree(parseSop(row.pattern).wires);
      if (!goal) throw Error("Invalid world semantic frame");
      if (row.kind && !["integer", "boolean", "noncount"].includes(row.kind))
        throw Error("Invalid world frame result kind");
      frames2.push({ id: row.id.$ref, goal, slot, attribute: row.attribute, kind: row.kind });
    } else throw Error("Unknown world projection declaration");
  }
  let valueCount = 0, derivedCount = 0;
  for (const row of statements) {
    if (row.type === "world.entity") continue;
    const entity = entities.get(identity(row.domain, row.entity));
    const policy = policies.get(propertyKey(row.domain, row.slot));
    const values = list7(row.value);
    const upstreamId = sourceField(row, "upstream_id", "upstreamId");
    const ruleUrl = sourceField(row, "rule_url", "ruleUrl");
    if (row.type !== "world.fact" || !entity || !policy || typeof upstreamId !== "string" || typeof row.url !== "string" || !row.url.startsWith(pin) || typeof row.derived !== "boolean" || !values.length || !policy.many && values.length > 1 || !values.every((value) => matchingSlotDatatype(policy, value)) || (row.derived ? !/^rule [\w.]+$/u.test(row.source) || (typeof ruleUrl !== "string" || !ruleUrl.startsWith(pin)) : row.source !== "hand-core 1"))
      throw Error("Invalid source fact " + upstreamId);
    for (const value of values) {
      add(facts, stableKey([entity.domain, entity.name, policy.key]), Object.freeze({
        value,
        id: upstreamId,
        url: row.url,
        source: "SOP Knowledge Worlds \xB7 " + row.source,
        title: "SOP Knowledge Worlds \xB7 " + entity.domain,
        sourceRevision: revision,
        derived: row.derived,
        ...licenses,
        ...row.named && { named: row.named },
        ...ruleUrl && { ruleUrl }
      }));
      valueCount++;
      if (row.derived) derivedCount++;
    }
  }
  function resolve(goal) {
    const matches = /* @__PURE__ */ new Map();
    for (const frame of frames2) {
      const bindings = /* @__PURE__ */ new Map();
      if (!unify(frame.goal, goal, bindings)) continue;
      const name = entityName(bindings.get("entity"));
      if (!name || ["user", "assistant", "asked"].includes(name)) continue;
      const relevant = frame.slot ? [frame.slot] : valuesBy(attributeNames, normalized2(bindings.get(frame.attribute)));
      for (const policy of relevant) {
        if (frame.kind === "noncount" ? policy.datatype.includes("integer") : frame.kind && !policy.datatype.includes(frame.kind)) continue;
        for (const entity of valuesBy(aliases, name)) {
          if (policy.domain !== entity.domain) continue;
          matches.set(stableKey([entity.domain, entity.name, policy.key]), { entity, policy, frame: frame.id });
        }
      }
    }
    return matches;
  }
  const store = Object.freeze({
    counts: Object.freeze({ entities: entities.size, slots: slots.size, values: valueCount, derived: derivedCount }),
    attribution: files.get("ATTRIBUTION.txt"),
    lookup(domain, entity, slot) {
      return [...valuesBy(facts, stableKey([domain, entity, slot]))];
    }
  });
  backend.set(store, resolve);
  return store;
}
function groundWorldFact(sop, { store, intent } = {}) {
  const goal = readGoal(sop), lookup2 = backend.get(store);
  const bindings = goal && lookup2?.(goal);
  if (bindings?.size !== 1) return { status: "unmatched" };
  const [{ entity, policy, frame }] = bindings.values();
  return {
    status: "grounded",
    tool: tool2,
    ...intent && { intent },
    skill: "world-attribute",
    requestText: cognitiveRequest(intent ?? tool2, { sop }),
    evidence: { entity: entity.name, domain: entity.domain, slot: policy.key, frame }
  };
}
var unresolved2 = (status2, summary) => result({}, summary, { status: status2, epistemic: "summary" });
var display = (value) => typeof value === "boolean" ? value ? "yes" : "no" : String(value);
function answerWorldFact(sop, { store, signal } = {}) {
  signal?.throwIfAborted();
  const goal = readGoal(sop), lookup2 = backend.get(store);
  if (!goal || !lookup2) return unresolved2("invalid", "This lookup needs a validated world-fact question and a loaded source.");
  const bindings = lookup2(goal);
  if (bindings.size !== 1) return unresolved2("not-found", bindings.size ? "The world vocabulary has more than one interpretation for this question." : "The world vocabulary did not resolve this question.");
  const [{ entity, policy }] = bindings.values();
  const values = store.lookup(entity.domain, entity.name, policy.key);
  if (!values.length) return unresolved2("not-found", "The source has no recorded " + policy.label.toLowerCase() + " for " + entity.name + ".");
  const distinct2 = [...new Set(values.map((row) => row.value))];
  if (distinct2.length > 1 && !policy.many) return unresolved2("not-found", "The source contains conflicting values for this attribute.");
  const qualification = policy.scope === "typical" ? " (typical)" : "";
  return result(
    {
      entity: entity.name,
      domain: entity.domain,
      attribute: policy.key,
      scope: policy.scope,
      values,
      citations: values,
      schemaSlot: policy.declaredBy
    },
    policy.label + " for " + entity.name + qualification + " \u2014 " + distinct2.map(display).join(", ") + ". Source: SOP Knowledge Worlds.",
    {
      epistemic: policy.scope === "typical" || values.some((value) => value.derived) ? "summary" : "observed",
      evidence: values
    }
  );
}
var worldFactTools = Object.freeze([{
  name: tool2,
  family: "knowledge",
  kind: "read",
  inputFields: [field("sop", "string", true, "The original validated semantic-goal circuit.")],
  description: "Look up a recorded attribute of one animal, shape, or colour.",
  semantics: "Returns the existing value and its attributed world fact. Typical facts describe the named category.",
  sample: { input: { sop: '@g semantic-goal.query concept="habitat" possessor="elephant"' } },
  run(input, { worldFacts, signal } = {}) {
    return answerWorldFact(input?.sop, { store: worldFacts, signal });
  }
}]);

// tools/conversation-tools.mjs
var conversationToolDefinitions = Object.freeze([
  ...defaultTools,
  ...schemaVocabularyTools,
  ...knowledgeTools,
  ...proofQueryTools,
  ...worldFactTools,
  ...worldCatalogTools,
  ...factualTools,
  ...claimTools,
  ...lexicalTools,
  ...evidenceTools,
  ...passageDialogueTools,
  ...historySelectionTools
]);

// skills/clarification/index.mjs
var NUMBER = "[+-]?(?:[0-9]+(?:\\.[0-9]+)?|\\.[0-9]+)(?:[eE][+-]?[0-9]+)?";
var scalarNumber = new RegExp("^" + NUMBER + "$", "u");
var numberList = new RegExp("^" + NUMBER + "(?:,\\s+" + NUMBER + ")*(?:,?\\s+and\\s+" + NUMBER + ")?$", "iu");
var listDelimiter = /,?\s+and\s+|,\s+/iu;
var MAX_TEXT = 65536;
var plainLabel = (name) => name.replace(/([a-z0-9])([A-Z])/gu, "$1 $2").replace(/[-_]+/gu, " ").toLowerCase();
function schemaQuestion(question, catalog2) {
  if (question?.kind !== "value" || typeof question.id !== "string" || typeof question.circuit !== "string" || !catalog2?.types?.has(question.datatype)) return null;
  let root;
  try {
    [root] = parseSop(question.circuit).wires;
  } catch {
    return null;
  }
  if (root?.type !== "semantic-goal.query" || root.concept !== "argument-value" || root.property !== question.datatype || typeof root.topic !== "string") return null;
  const tool3 = catalog2.tools?.find((tool4) => tool4.name === root.topic);
  return { tool: tool3, type: catalog2.types.get(question.datatype), types: catalog2.types };
}
function baseType(type, types2) {
  while (type?.kind === "scalar") type = types2.get(type.base);
  return type;
}
function labelOf(question) {
  const path = typeof question.inputPath === "string" && question.inputPath.startsWith("/") ? question.inputPath.slice(1).split("/").map((part2) => part2.replaceAll("~1", "/").replaceAll("~0", "~")) : [];
  if (path.length > 1 && /^[0-9]{1,6}$/u.test(path.at(-1))) {
    return "item " + (Number(path.at(-1)) + 1) + " in " + plainLabel(path.at(-2));
  }
  return plainLabel(path.at(-1) || question.label || question.role || "input");
}
function typeLabel(type, types2) {
  if (!type) return "value";
  if (type.kind === "list") return "list of " + pluralType(types2.get(type.item), types2);
  if (type.kind === "record") return "JSON object";
  if (type.kind === "union") return type.options.map((name2) => typeLabel(types2.get(name2), types2)).join(" or ");
  const { name } = baseType(type, types2);
  if (name === "integer") return "whole number";
  if (name === "boolean") return "true or false";
  if (name === "string") return "text";
  return name;
}
function pluralType(type, types2) {
  const label = typeLabel(type, types2);
  if (label === "text") return "text values";
  if (label === "true or false") return "true-or-false values";
  if (type?.kind === "union") return "values of type " + label;
  return label + "s";
}
function numeric(type, types2) {
  return ["number", "integer"].includes(baseType(type, types2)?.name);
}
function constraints(type) {
  if (type.kind === "scalar") {
    if (type.values.length) return " Choose from " + type.values.map((value) => JSON.stringify(value)).join(", ") + ".";
    if (type.minimum !== void 0 && type.maximum !== void 0) return " Use a value from " + type.minimum + " to " + type.maximum + ".";
    if (type.minimum !== void 0) return " Use at least " + type.minimum + ".";
    if (type.maximum !== void 0) return " Use at most " + type.maximum + ".";
  }
  if (type.kind === "list" && type.minimum > 0) {
    return " Provide " + (type.minimum === type.maximum ? "exactly " : "at least ") + type.minimum + (type.minimum === 1 ? " item." : " items.");
  }
  return "";
}
function renderInputClarification(question, { catalog: catalog2 } = {}) {
  const shown = schemaQuestion(question, catalog2);
  if (!shown) return question?.cnl ?? null;
  const { type, types: types2 } = shown, label = labelOf(question);
  if (type.kind === "record") {
    const fields6 = [...type.fields].map(([key, field3]) => key + " (" + typeLabel(types2.get(field3.datatype), types2) + (field3.required ? ", required" : ", optional") + ")");
    return "What should I use for " + label + "? Reply with a JSON object" + (fields6.length ? " containing the relevant fields. Available fields are " + fields6.join(", ") + "." : ".");
  }
  if (type.kind === "list" && numeric(types2.get(type.item), types2)) {
    return "Which " + pluralType(types2.get(type.item), types2) + " should I use for " + label + "? Reply with a list like 3, 8 and 10." + constraints(type);
  }
  if (numeric(type, types2)) return "What " + typeLabel(type, types2) + " should I use for " + label + "?" + constraints(type);
  return question.cnl;
}
function jsonValue(text) {
  const value = JSON.parse(text);
  const tokens3 = text.match(/"(?:[^"\\]|\\.)*"|[{}\[\]:,]|[^\s{}\[\]:,"]+/gu) ?? [];
  const containers = [];
  for (const [i, token2] of tokens3.entries()) {
    if (token2 === "{") containers.push(/* @__PURE__ */ new Set());
    else if (token2 === "[") containers.push(null);
    else if (token2 === "}" || token2 === "]") containers.pop();
    else if (token2.startsWith('"') && tokens3[i + 1] === ":") {
      const key = JSON.parse(token2), keys = containers.at(-1);
      if (keys.has(key) || ["__proto__", "constructor", "prototype"].includes(key)) throw Error("Ambiguous object field");
      keys.add(key);
    }
  }
  return value;
}
function parseAnswer(text, type, types2) {
  if (type.kind === "record" || type.kind === "list" && text.startsWith("[")) return jsonValue(text);
  if (type.kind === "list" && numeric(types2.get(type.item), types2)) {
    const list11 = text.replace(/^use\s+/iu, "").replace(/\.$/u, "");
    if (!numberList.test(list11)) throw Error("Expected a numeric list");
    return list11.split(listDelimiter).map(Number);
  }
  if (numeric(type, types2)) {
    const number2 = text.replace(/\.$/u, "");
    if (!scalarNumber.test(number2)) throw Error("Expected one number");
    return Number(number2);
  }
  throw Error("No natural answer adapter for this type");
}
function interpretInputAnswer(text, question, { catalog: catalog2 } = {}) {
  const shown = schemaQuestion(question, catalog2);
  if (!shown) return { ok: false, handled: false, reason: "There is no matching typed clarification." };
  const { type, types: types2, tool: tool3 } = shown;
  if (!tool3 || tool3.kind === "write" || !["list", "record"].includes(type.kind) && !numeric(type, types2)) {
    return { ok: false, handled: false, reason: "Use the existing typed reply for this question." };
  }
  const failure = () => ({ ok: false, handled: true, reason: renderInputClarification(question, { catalog: catalog2 }) });
  if (typeof text !== "string" || !text.trim() || text.length > MAX_TEXT) return failure();
  try {
    const value = parseAnswer(text.trim(), type, types2);
    if (!matchesDatatype(value, type.name, types2)) return failure();
    const writer = createValueWriter("clarifying_value");
    const answer = { id: { $ref: "clarification_answer" }, type: "semantic-goal.answer", concept: "answer", theme: writer.lower("theme", value) };
    return { ok: true, handled: true, questionId: question.id, sop: emitSemantic([answer, ...writer.wires]) };
  } catch {
    return failure();
  }
}
function clarifySemanticReading(findings = []) {
  if (findings.some((finding) => finding.code === "goal-referred")) {
    return "I could not tell which part of the description the question refers to. Could you separate the description from the question?";
  }
  const quantity = findings.find((finding) => finding.code === "wrong-value-kind" && ["minimum", "maximum", "quantity"].includes(finding.key) && /^-?\d+\.\d+$/u.test(String(finding.value)));
  if (quantity) {
    return "I read a quantity of " + quantity.value + ". What does that quantity measure or limit in your question?";
  }
  if (findings.some((finding) => finding.key === "property" && finding.code === "wrong-value-kind")) {
    return "I could not connect the attribute to its subject. Could you name the subject and the detail you want to know about it?";
  }
  if (findings.some((finding) => finding.code === "empty-wire")) {
    return "Part of the request has no identifiable subject or action. Could you restate that part using its name?";
  }
  return "I could read the words, but could not identify a complete request. Could you phrase it as a single question or instruction?";
}

// skills/skill-selection/index.mjs
var kinds = ["semantic-goal.query", "semantic-goal.task"];
var outOfDomain = "unmatched";
function readSkillFeatures(source3) {
  if (typeof source3 !== "string" || source3.length > 16384) return null;
  const checked = checkSemanticGoal(source3);
  if (!checked.ok || checked.wires.length > 32) return null;
  const { wires } = parseSop(source3);
  const root = wires[0];
  if (!kinds.includes(root.type)) return null;
  const signals = /* @__PURE__ */ new Set(["kind=" + root.type]);
  const byId = new Map(wires.map((wire) => [wire.id.$ref, wire]));
  const tokens3 = (value) => typeof value === "string" ? value.toLowerCase().split(/[^\p{L}\p{N}-]+/u).filter(Boolean) : [];
  for (const [role, raw] of Object.entries(root)) {
    if (["id", "type", "inferred"].includes(role)) continue;
    signals.add("role=" + role);
    for (const item of Array.isArray(raw) ? raw : [raw]) {
      const linked = byId.get(item?.$ref);
      for (const token2 of tokens3(linked?.concept ?? item)) signals.add(role + "=" + token2);
      for (const key of ["property", "name", "quantity", "location", "possessor"]) {
        const value = linked?.[key];
        for (const field3 of Array.isArray(value) ? value : [value])
          for (const token2 of tokens3(field3)) signals.add(role + "." + key + "=" + token2);
      }
    }
  }
  return { signals, root, wires };
}
function rankSkillLabels(source3, model) {
  const input = readSkillFeatures(source3);
  if (!input) return [];
  const { signals } = input;
  const scored = model.labels.map((label) => {
    let score = label.bias;
    for (const feature of signals) score += label.weights.get(feature) ?? 0;
    return { label: label.tool, score };
  }).sort((left, right) => right.score - left.score || left.label.localeCompare(right.label));
  const normalizer = scored.reduce((sum, row) => sum + Math.exp(row.score - scored[0].score), 0);
  return scored.map((row) => ({ label: row.label, confidence: Math.exp(row.score - scored[0].score) / normalizer }));
}
function loadSkillSelectionModel(source3) {
  const { wires } = parseSop(source3);
  const metadata = wires.filter((row) => row.type === "skill-selection.model");
  if (metadata.length !== 1 || metadata[0].version !== 1) throw new TypeError("Unsupported skill selection model");
  const { cutoff, margin, enabled } = metadata[0];
  if (![cutoff, margin].every((value) => Number.isFinite(value) && value >= 0 && value <= 1) || typeof enabled !== "boolean")
    throw new TypeError("Invalid skill selection gates");
  const labels = /* @__PURE__ */ new Map();
  for (const row of wires.filter((wire) => wire.type === "skill-selection.label")) {
    if (typeof row.tool !== "string" || !Number.isFinite(row.bias) || labels.has(row.tool) || (row.tool === outOfDomain ? row.action !== void 0 : typeof row.action !== "string" || typeof row.prompt !== "string"))
      throw new TypeError("Invalid skill selection label");
    labels.set(row.tool, { tool: row.tool, action: row.action, prompt: row.prompt, bias: row.bias, weights: /* @__PURE__ */ new Map() });
  }
  for (const row of wires.filter((wire) => wire.type === "skill-selection.weight")) {
    const label = labels.get(row.tool);
    if (!label || typeof row.feature !== "string" || !Number.isFinite(row.weight) || label.weights.has(row.feature))
      throw new TypeError("Invalid skill selection weight");
    label.weights.set(row.feature, row.weight);
  }
  if (!labels.has(outOfDomain) || labels.size < 2 || wires.some((row) => !["skill-selection.model", "skill-selection.label", "skill-selection.weight"].includes(row.type)))
    throw new TypeError("Incomplete skill selection model");
  return { cutoff, margin, enabled, labels: [...labels.values()] };
}
async function loadSkillSelectionZip(bytes) {
  const files = await readZipFiles(bytes, { maxFiles: 8, maxBytes: 1024 * 1024 });
  const model = files.get("model.sop");
  if (!model) throw new TypeError("Missing selection model");
  return loadSkillSelectionModel(model);
}
function createSkillSuggester({ model, ground }) {
  if (!model?.labels?.length || typeof ground !== "function") throw new TypeError("A selection model and symbolic grounder are required");
  const pending = /* @__PURE__ */ new WeakMap();
  function propose(source3, gates = model) {
    if (ground(source3).status !== "unmatched") return null;
    const input = readSkillFeatures(source3);
    if (!input || input.root.given || input.root.depends || input.root.polarity || input.root.agent !== void 0 && input.root.agent !== "assistant") return null;
    const ranked = rankSkillLabels(source3, model);
    const [first, second] = ranked;
    if (!first || first.label === outOfDomain || first.confidence < gates.cutoff || first.confidence - (second?.confidence ?? 0) < gates.margin) return null;
    const label = model.labels.find((item) => item.tool === first.label);
    const [root, ...children] = input.wires;
    const revised = emitSemantic([{ ...root, concept: label.action }, ...children], { sourceText: source3 });
    const plan3 = ground(revised);
    return plan3.tool === label.tool && ["grounded", "needs_input"].includes(plan3.status) ? { plan: plan3, revised, label, confidence: first.confidence } : null;
  }
  return {
    suggest(source3) {
      if (!model.enabled) return { status: "unmatched" };
      const candidate = propose(source3);
      if (!candidate) return { status: "unmatched" };
      const result2 = Object.freeze({
        status: "needs_confirmation",
        tool: candidate.label.tool,
        message: candidate.label.prompt,
        missing: Object.freeze([...candidate.plan.missing ?? []])
      });
      pending.set(result2, candidate);
      return result2;
    },
    confirm(suggestion) {
      const candidate = pending.get(suggestion);
      if (!candidate) return { status: "unmatched" };
      pending.delete(suggestion);
      const plan3 = ground(candidate.revised);
      return plan3.tool === candidate.label.tool ? plan3 : { status: "unmatched" };
    },
    // Offline calibration may inspect whether the symbolic check admits a
    // candidate independently of deployment thresholds.
    evaluate(source3, gates) {
      const candidate = propose(source3, gates);
      return candidate ? { label: candidate.label.tool, confidence: candidate.confidence } : null;
    }
  };
}

// skills/continuation/index.mjs
var ref3 = (id) => ({ $ref: id });
var list8 = (value) => value === void 0 ? [] : Array.isArray(value) ? value : [value];
var readonly = (tool3) => ["read", "pure"].includes(tool3?.kind);
var nounReferences = /* @__PURE__ */ new Set(["that", "it", "same"]);
var modifiers = /* @__PURE__ */ new Set(["again", "instead"]);
var number = /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?$/iu;
var keysWithin = (wire, keys) => Object.keys(wire).every((key) => ["id", "type", ...keys].includes(key));
var equal = (left, right) => stableKey(left) === stableKey(right);
function syntaxWires(source3) {
  if (!Array.isArray(source3) || source3.length !== 1 || typeof source3[0] !== "string" || source3[0].length > 16384) return null;
  const { wires } = parseSop(source3[0]);
  return wires.length > 0 && wires.length <= 32 && new Set(wires.map((wire) => wire.id.$ref)).size === wires.length ? wires : null;
}
function syntaxGraph(wires, root) {
  const byId = new Map(wires.map((wire) => [wire.id.$ref, wire])), used = /* @__PURE__ */ new Set([root.id.$ref]);
  function pick(value, type, keys) {
    const wire = byId.get(value?.$ref);
    if (!wire || used.has(wire.id.$ref) || wire.type !== type || !keysWithin(wire, keys)) return void 0;
    used.add(wire.id.$ref);
    return wire;
  }
  function terms2(reference) {
    const node = byId.get(reference?.$ref);
    if (node?.type === "syntax.coordination") {
      const group2 = pick(reference, "syntax.coordination", ["conjunct", "conjunction"]);
      const conjuncts = list8(group2?.conjunct);
      if (!group2 || group2.conjunction !== "and" || conjuncts.length < 2) return null;
      const values = conjuncts.map(numericTerm);
      return values.includes(null) ? null : values;
    }
    const value = numericTerm(reference);
    return value === null ? null : [value];
  }
  function numericTerm(reference) {
    const node = pick(reference, "syntax.nominal", ["head"]);
    return typeof node?.head === "string" && number.test(node.head) && Number.isFinite(Number(node.head)) ? Number(node.head) : null;
  }
  return { byId, pick, terms: terms2, complete: () => used.size === wires.length };
}
function selectedSyntax(source3) {
  const wires = syntaxWires(source3);
  if (!wires) return null;
  const [root] = wires;
  if (root.type !== "syntax.clause" || root.form !== "imperative" || !keysWithin(root, ["form", "verb", "modifier", "complement"]) || typeof root.verb !== "string") return null;
  const verb = root.verb.toLowerCase(), modifier = root.modifier?.toLowerCase?.();
  const initialNow = modifier === "now";
  const cue = initialNow ? void 0 : modifier;
  if (root.modifier !== void 0 && !initialNow && !modifiers.has(cue)) return null;
  const { byId, pick, terms: terms2, complete } = syntaxGraph(wires, root);
  let antecedent, values, prefix2, suffix;
  if (verb === "use" && cue === "instead") {
    values = terms2(root.complement);
    prefix2 = "use";
    suffix = "instead";
  } else {
    if (root.complement !== void 0) {
      const noun = pick(root.complement, "syntax.nominal", ["head", "dependent"]);
      if (!nounReferences.has(noun?.head?.toLowerCase?.())) return null;
      antecedent = noun.head.toLowerCase();
      if (noun.dependent !== void 0 && (antecedent !== "same" || noun.dependent.toLowerCase?.() !== "the")) return null;
    }
    if (!(verb === "repeat" || verb === "do" && (antecedent === "same" || antecedent && cue === "again") || ["try", "run"].includes(verb) && cue === "again") || cue === "instead") return null;
    const relations = wires.filter((wire) => wire.type === "syntax.relation" && wire.from?.$ref === root.id.$ref);
    if (relations.length !== 1) return null;
    const relation3 = pick(relations[0].id, "syntax.relation", ["from", "to", "marker"]);
    if (!relation3) return null;
    let connector;
    if (relation3.marker?.toLowerCase?.() === "with" || antecedent === "same" && relation3.marker?.toLowerCase?.() === "for") {
      connector = relation3.marker.toLowerCase();
      values = terms2(relation3.to);
    } else if (relation3.marker === void 0) {
      const clause4 = pick(relation3.to, "syntax.clause", ["form", "verb", "complement"]);
      if (clause4?.form !== "nonfinite" || clause4.verb?.toLowerCase?.() !== "using") return null;
      connector = "using";
      values = terms2(clause4.complement);
    } else {
      return null;
    }
    const nominal4 = antecedent === "same" && byId.get(root.complement.$ref).dependent ? "the same" : antecedent;
    prefix2 = [initialNow ? "now" : "", verb, nominal4, cue, connector].filter(Boolean).join(" ");
    return values && complete() ? { verb, cue, antecedent, connector, prefix: prefix2, values } : null;
  }
  return values && complete() ? { verb, cue, prefix: prefix2, suffix, values } : null;
}
function selectedGoal(source3, syntax, boundReferent) {
  if (typeof source3 !== "string" || source3.length > 16384 || !checkSemanticGoal(source3).ok) return null;
  const { wires } = parseSop(source3);
  const [root] = wires;
  if (root.type !== "semantic-goal.task" || root.concept !== syntax.verb || root.agent !== "assistant" || !keysWithin(root, ["concept", "agent", "theme", "instrument", "accompanier", "frequency", "manner", "inferred"])) return null;
  if (root.frequency !== void 0 && root.frequency !== syntax.cue || root.manner !== void 0 && root.manner !== syntax.cue || syntax.cue && root.frequency !== syntax.cue && root.manner !== syntax.cue) return null;
  const byId = new Map(wires.map((wire) => [wire.id.$ref, wire]));
  const used = /* @__PURE__ */ new Set([root.id.$ref]);
  const semantic = [];
  let linkedUse = false, linkedAntecedent = false;
  for (const term2 of list8(root.theme)) {
    if (typeof term2 === "number" && (syntax.verb === "use" || syntax.connector === "for")) {
      semantic.push(term2);
      continue;
    }
    const wire = byId.get(term2?.$ref);
    if (!wire || used.has(wire.id.$ref)) return null;
    const inferredReply = ["that", "it"].includes(syntax.antecedent) && wire.concept === "reply" && wire.possessor === "assistant" && equal(list8(wire.inferred).slice().sort(), ["concept", "possessor"]) && keysWithin(wire, ["concept", "possessor", "inferred"]);
    if (syntax.antecedent && !linkedAntecedent && wire.type === "semantic-goal.query" && (inferredReply || ["that", "it"].includes(syntax.antecedent) && boundReferent(wire) || (syntax.antecedent === "same" ? wire.concept === "same" && keysWithin(wire, ["concept"]) : wire.quantity === 1 && wire.animacy === "nonhuman" && keysWithin(wire, ["quantity", "animacy"])))) {
      linkedAntecedent = true;
    } else if (syntax.connector === "using" && !linkedUse && wire.type === "semantic-goal.task" && wire.concept === "use" && wire.agent === "assistant" && keysWithin(wire, ["concept", "agent", "theme"])) {
      linkedUse = true;
      semantic.push(...list8(wire.theme));
    } else {
      return null;
    }
    used.add(wire.id.$ref);
  }
  if (Boolean(syntax.antecedent) !== linkedAntecedent || syntax.connector === "using" !== linkedUse || root.instrument !== void 0 && root.accompanier !== void 0 || syntax.connector !== "with" && (root.instrument !== void 0 || root.accompanier !== void 0)) return null;
  semantic.push(...list8(root.instrument ?? root.accompanier));
  return used.size === wires.length && semantic.every((value) => typeof value === "number") && equal(semantic, syntax.values) ? semantic : null;
}
function replacementText(text, syntax) {
  if (typeof text !== "string" || text.length > 5e3) return null;
  const normalized3 = text.trim().replace(/\s+/gu, " ").replace(/[.!?]$/u, "");
  const prefix2 = syntax.prefix + " ";
  const suffix = syntax.suffix ? " " + syntax.suffix : "";
  if (!normalized3.toLowerCase().startsWith(prefix2) || !normalized3.toLowerCase().endsWith(suffix)) return null;
  return normalized3.slice(prefix2.length, suffix ? -suffix.length : void 0).trim();
}
function cognitiveInput(source3, tool3) {
  const checked = checkSemanticGoal(source3);
  if (!checked.ok) return void 0;
  const { wires } = parseSop(source3);
  const [root] = wires;
  if (root.type !== "semantic-goal.task" || root.concept !== tool3 || root.agent !== "assistant" || !keysWithin(root, ["concept", "agent", "theme"]) || !isRef(root.theme)) return void 0;
  const used = /* @__PURE__ */ new Set();
  const decoded = decodeValueReference(root.theme, wires, { used });
  return decoded.handled && used.size === wires.length - 1 ? unboxData(decoded.value) : void 0;
}
function requiredOperand(tool3, catalog2) {
  const port = tool3.params.find((param) => param.name === "input");
  const shape = catalog2.types.get(port?.datatype);
  if (shape?.kind !== "record") return null;
  const required = [...shape.fields].filter(([, field4]) => field4.required);
  if (required.length !== 1) return null;
  const [name, field3] = required[0];
  return { name, datatype: field3.datatype, record: port.datatype };
}
var isRecord2 = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
function answerValue(source3) {
  const { wires } = parseSop(source3);
  const field3 = wires[0].theme;
  const decoded = isRef(field3) ? decodeValueReference(field3, wires) : null;
  return decoded?.handled ? unboxData(decoded.value) : field3;
}
function explicitValues(text, expected) {
  const parts = text.split(/,?\s+and\s+|,\s+/iu);
  return parts.every((part2) => number.test(part2) && Number.isFinite(Number(part2))) && equal(parts.map(Number), expected);
}
function nominalComputation(concept, values, { catalog: catalog2, ground, tools: tools2 }) {
  if (typeof concept !== "string" || !/^[\p{L}][\p{L} -]{0,63}$/u.test(concept) || !values.length || !values.every(Number.isFinite)) return null;
  const projection = emitSemantic([
    { id: ref3("compute"), type: "semantic-goal.query", concept: "compute", theme: ref3("operation"), topic: values },
    { id: ref3("operation"), type: "semantic-goal.query", concept: concept.toLowerCase() }
  ]);
  const plan3 = ground(projection);
  const tool3 = tools2.get(plan3.tool);
  if (plan3.status !== "grounded" || !readonly(tool3)) return null;
  const editable = requiredOperand(tool3, catalog2);
  const input = cognitiveInput(plan3.requestText, plan3.intent ?? plan3.tool);
  if (!editable || !isRecord2(input) || Object.keys(input).length !== 1 || !equal(list8(input[editable.name]), values) || !matchesDatatype(input, editable.record, catalog2.types)) return null;
  return { plan: plan3, input, projection };
}
function selectedFragment(source3, syntax, text) {
  const wires = syntaxWires(syntax);
  if (!wires || !checkSemanticGoal(source3).ok) return null;
  const roots = wires.filter((wire) => wire.type === "syntax.clause" && wire.form === "fragment");
  const [root] = roots;
  if (roots.length !== 1 || !keysWithin(root, ["form", "complement"])) return null;
  const { pick, terms: terms2, complete } = syntaxGraph(wires, root);
  const complements = list8(root.complement);
  if (complements.length < 1 || complements.length > 2) return null;
  const nominal4 = pick(complements[0], "syntax.nominal", ["head"]);
  if (typeof nominal4?.head !== "string") return null;
  let operand = complements[1];
  if (!operand) {
    const relation3 = wires.find((wire) => wire.type === "syntax.relation" && equal(wire.from, nominal4.id));
    operand = pick(relation3?.id, "syntax.relation", ["from", "to"])?.to;
  }
  const values = terms2(operand);
  if (!values || !complete()) return null;
  const { wires: goal } = parseSop(source3);
  const [node] = goal;
  if (goal.length !== 1 || node.type !== "semantic-goal.query" || !keysWithin(node, ["name", "property"]) || node.name?.toLowerCase?.() !== nominal4.head.toLowerCase()) return null;
  const properties = list8(node.property);
  if (properties.length && (!properties.every((term2) => typeof term2 === "string" && number.test(term2)) || !equal(properties.map(Number), values))) return null;
  const replacement = replacementText(text, { prefix: nominal4.head.toLowerCase() });
  return replacement && explicitValues(replacement, values) ? { concept: nominal4.head, values } : null;
}
function createContinuationGrounder({ catalog: catalog2, ground }) {
  if (!catalog2?.types || !Array.isArray(catalog2.tools) || typeof ground !== "function")
    throw new TypeError("A compiled catalog and symbolic grounder are required");
  const tools2 = new Map(catalog2.tools.map((tool3) => [tool3.name, tool3]));
  const contract = { catalog: catalog2, ground, tools: tools2 };
  const continuations = /* @__PURE__ */ new WeakMap();
  let prior, queued, pending;
  let proposal = /* @__PURE__ */ new WeakMap();
  function beginTurn() {
    pending = queued;
    queued = void 0;
    proposal = /* @__PURE__ */ new WeakMap();
  }
  function retainPending(result2) {
    const candidate = proposal.get(result2);
    if (!candidate || queued) return false;
    proposal.delete(result2);
    queued = candidate;
    return true;
  }
  function takePending({ plan: plan3, response } = {}) {
    const saved = pending;
    pending = void 0;
    const name = plan3?.tool, tool3 = tools2.get(name), question = response?.question;
    if (!saved || !readonly(tool3) || response?.status !== "needs_input" || question?.kind !== "value" || response.result?.calls?.length) return null;
    try {
      const editable = requiredOperand(tool3, catalog2);
      const input = cognitiveInput(plan3.requestText, name);
      if (!editable || !isRecord2(input) || Object.keys(input).length || !equal(input, cognitiveInput(response.effectiveRequestText, name)) || question.datatype !== editable.datatype || question.role !== "theme" || question.inputPath !== "/" + editable.name || parseSop(question.circuit).wires[0]?.topic !== name)
        return null;
      const answer = interpretInputAnswer(saved.replacement, question, { catalog: catalog2 });
      if (!answer.ok) return null;
      const value = answerValue(answer.sop);
      if (!equal(list8(value), saved.values) || !matchesDatatype({ [editable.name]: value }, editable.record, catalog2.types))
        return null;
      return { ...answer, evidence: {
        tool: name,
        operand: editable.name,
        value,
        syntax: saved.syntax,
        semanticGoal: saved.semanticGoal
      } };
    } catch {
      return null;
    }
  }
  function observe({ plan: plan3, response } = {}) {
    const previous = prior;
    prior = void 0;
    const receipt2 = response?.observation;
    const name = plan3?.intent ? receipt2?.tool : plan3?.tool;
    const tool3 = tools2.get(name), intent = plan3?.intent;
    if (!readonly(tool3) || response?.status !== "solved" || receipt2?.tool !== name || receipt2.status !== "ok" || receipt2.complete !== true || receipt2.usable !== true) return;
    try {
      const input = cognitiveInput(plan3.requestText, intent ?? name);
      if (!input || !equal(input, receipt2.input) || !equal(input, cognitiveInput(response.effectiveRequestText, intent ?? name))) return;
      const calls = response.result?.calls ?? [];
      const [call] = calls;
      if (calls.length !== 1 || call.tool !== name || !equal(call.args?.input, input) || typeof call.operation !== "string" || typeof response.result.executionId !== "string" || !response.result?.observations?.some((observed2) => observed2.tool === name && observed2.operation === call.operation)) return;
      const editable = requiredOperand(tool3, catalog2);
      if (editable && isRecord2(input) && Object.keys(input).length === 1 && Object.hasOwn(input, editable.name)) {
        const inherited = previous && continuations.get(plan3) === previous ? previous.lineage : [];
        const verified = { input, operation: call.operation, execution: response.result.executionId };
        prior = { name, intent, editable, ...verified, lineage: [verified, ...inherited].slice(0, 8) };
      }
    } catch {
    }
  }
  function groundContinuation(source3, { syntax, text } = {}) {
    try {
      const reading2 = selectedSyntax(syntax);
      if (!reading2) {
        const fragment = selectedFragment(source3, syntax, text);
        const computed = fragment && nominalComputation(fragment.concept, fragment.values, contract);
        return computed ? { ...computed.plan, evidence: {
          syntax: syntax[0],
          semanticGoal: source3,
          projection: computed.projection
        } } : { status: "unmatched", reason: "unsupported-continuation-syntax" };
      }
      let referent;
      const values = selectedGoal(source3, reading2, (wire) => {
        if (!prior || !keysWithin(wire, ["concept", "possessor"])) return false;
        const computation = nominalComputation(wire.concept, list8(wire.possessor), contract);
        if (!computation || (prior.intent ? computation.plan.intent !== prior.intent : computation.plan.tool !== prior.name))
          return false;
        referent = prior.lineage.find((rec) => equal(rec.input, computation.input));
        return Boolean(referent);
      });
      if (!values) return { status: "unmatched", reason: "replacement-not-preserved-in-semantic-goal" };
      const replacement = replacementText(text, reading2);
      if (!replacement) return { status: "unmatched", reason: "replacement-not-explicit-in-text" };
      if (!prior) {
        if (!explicitValues(replacement, values)) return { status: "unmatched", reason: "replacement-evidence-disagrees" };
        const result3 = {
          status: "needs_input",
          reason: "missing-fresh-continuation-antecedent",
          message: "Which operation should I apply to these numbers? Name the operation to use."
        };
        proposal.set(result3, { replacement, values, syntax: syntax[0], semanticGoal: source3 });
        return result3;
      }
      const { name: tool3, intent, editable, operation, execution } = prior;
      const circuit = emitSemantic([{
        id: ref3("operand"),
        type: "semantic-goal.query",
        concept: "argument-value",
        property: editable.datatype,
        topic: tool3
      }]);
      const parsed = interpretInputAnswer(replacement, {
        id: "continuation_operand",
        kind: "value",
        circuit,
        datatype: editable.datatype,
        inputPath: "/" + editable.name
      }, { catalog: catalog2 });
      if (!parsed.ok) return { status: "unmatched", reason: "replacement-does-not-satisfy-operand-schema" };
      const operandValue = answerValue(parsed.sop);
      const input = { [editable.name]: operandValue };
      if (!equal(values, list8(operandValue)) || !matchesDatatype(input, editable.record, catalog2.types))
        return { status: "unmatched", reason: "replacement-evidence-disagrees" };
      const requestText = cognitiveRequest(intent ?? tool3, input);
      const validated = intent ? catalog2.intents.has(intent) && checkSemanticGoal(requestText).ok ? { status: "grounded", tool: tool3, intent, requestText } : { status: "unmatched" } : ground(requestText);
      if (validated.status !== "grounded" || validated.tool !== tool3)
        return { status: "unmatched", reason: "replacement-rejected-by-symbolic-grounder" };
      const result2 = { ...validated, skill: "replace-input", evidence: {
        previousExecution: execution,
        previousOperation: operation,
        operand: editable.name,
        datatype: editable.datatype,
        value: operandValue,
        syntax: syntax[0],
        semanticGoal: source3,
        ...referent && { referencedExecution: referent.execution, referencedOperation: referent.operation }
      } };
      continuations.set(result2, prior);
      return result2;
    } catch {
      return { status: "unmatched", reason: "invalid-continuation-evidence" };
    }
  }
  return { ground: groundContinuation, observe, beginTurn, retainPending, takePending };
}

// skills/qa-retrieval/provenance.mjs
var revision2 = "fb26a3073b1fe636c97302890a27b491d6530130";
var source2 = "Natural Questions Open (train)";
var dataPath = "nq_open/NQ-open.train.jsonl";
var sourceURL = "https://raw.githubusercontent.com/google-research-datasets/natural-questions/" + revision2 + "/" + dataPath;
var sourceSha256 = "0c93aaf13b12f855628489665e4ef85ffb8573ad444646f11f4fabdc57a0aabf";
var datasetLicense = "https://creativecommons.org/licenses/by-sa/3.0/";
var rows = 87925;
var citationOf = (line) => "https://github.com/google-research-datasets/natural-questions/blob/" + revision2 + "/" + dataPath + "#L" + line;

// skills/qa-retrieval/index.mjs
var TOOL = "knowledge.answer-question";
var WH = /^(?:who|what|when|where|which|why|how|whose|whom)\s/u;
var WRAPPER = /^(?:please tell me|could you tell me|can you tell me|i would like to know)\s+/u;
var VOLATILE = /\b(?:now|today|currently|current|latest|tomorrow|yesterday|(?:this|last|next) (?:week|month|year))\b/u;
var DEICTIC = /\b(?:this|that|these|those) (?:person|place|thing|one|day|week|year)\b/u;
var STOP = /* @__PURE__ */ new Set([
  "a",
  "an",
  "the",
  "is",
  "was",
  "are",
  "were",
  "in",
  "of",
  "on",
  "by",
  "at",
  "for",
  "to",
  "does",
  "did",
  "do",
  "has",
  "have",
  "had",
  "who",
  "what",
  "which",
  "where",
  "when",
  "why",
  "how",
  "with"
]);
var LIMIT = 0.84;
var MARGIN = 0.04;
var normalizeQuestion = (text) => text.normalize("NFC").trim().replace(/\s+/gu, " ").replace(/\s*\?$/u, "").toLowerCase();
var terms = (text) => [...new Set((text.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu) ?? []).filter((word2) => !STOP.has(word2)))];
var questionClass = (text) => text.startsWith("which person ") ? "who" : year.test(text) ? "when" : text.split(" ", 1)[0];
var protectedScope = (text) => (text.match(/\b(?:[0-9]+|no|not|never|without|except|before|after|from|to|between|since|until)\b/gu) ?? []).join(" ");
function sameSharedOrder(query6, candidate) {
  const other = terms(candidate);
  const left = query6.filter((word2) => other.includes(word2));
  const right = other.filter((word2) => query6.includes(word2));
  return left.every((word2, i) => word2 === right[i]);
}
function standAlone(sop) {
  if (typeof sop !== "string" || sop.length > 8192 || !checkSemanticGoal(sop).ok) return false;
  const wires = parseSop(sop).wires;
  return wires[0]?.type === "semantic-goal.query" && wires.every((wire) => ["semantic-goal.query", "semantic-goal.info"].includes(wire.type) && !["given", "depends", "inferred", "speaker", "condition", "concession", "exception"].some((key) => wire[key] !== void 0));
}
var author = /^who (?:wrote|is the author of) (.+)$/u;
var year = /^(?:in )?what year ((?:did|was|were|is|are|had|has|have|will) .+)$/u;
var scopeWords = /\b(?:of|in|for|at|as|on|from|to|by|or|and|before|after|against|since|except|not|never|without|with|during|if|when|where|which|who|than)\b/u;
var literalEntity = (name) => /^[\p{L}\p{N}][\p{L}\p{N} -]{0,120}$/u.test(name) && !scopeWords.test(name) && !/\b[0-9]{4}\b/u.test(name);
function createEquivalence(roles) {
  const role = "(" + roles.join("|") + ")";
  const ofRole = new RegExp("^what is the " + role + " of (.+)$", "u");
  const hasRole = new RegExp("^what is (.+)['\u2019]s " + role + "$", "u");
  return (text) => {
    const temporal = year.exec(text);
    if (temporal) return JSON.stringify(["year", temporal[1]]);
    const writer = author.exec(text);
    if (writer && literalEntity(writer[1])) return JSON.stringify(["author", writer[1]]);
    const of = ofRole.exec(text), possessive = hasRole.exec(text);
    const parts = of ? [of[1], of[2]] : possessive ? [possessive[2], possessive[1]] : null;
    return parts && literalEntity(parts[1]) ? JSON.stringify(parts) : null;
  };
}
function questionText(text) {
  if (typeof text !== "string" || text.length > 1024) return null;
  const query6 = normalizeQuestion(text);
  const unwrapped = query6.replace(WRAPPER, "");
  const root = unwrapped === query6 ? query6 : unwrapped.replace(/^(?:"([^"]+)"|“([^”]+)”)$/u, (_, plain2, curly) => normalizeQuestion(plain2 ?? curly));
  return (WH.test(root) || year.test(root)) && !root.includes("?") && !VOLATILE.test(root) && !DEICTIC.test(root) ? { query: query6, root } : null;
}
function isQuestionCandidate(sop, text) {
  return questionText(text) !== null && standAlone(sop);
}
function createIndex(records3, roles) {
  const equivalence = createEquivalence(roles);
  const exact2 = /* @__PURE__ */ new Map(), equivalents = /* @__PURE__ */ new Map(), posting = /* @__PURE__ */ new Map(), docNorm = [];
  for (const [id, record2] of records3.entries()) {
    const key = normalizeQuestion(record2.question);
    if (!exact2.has(key)) exact2.set(key, []);
    exact2.get(key).push(id);
    const pattern = equivalence(key);
    if (pattern) {
      if (!equivalents.has(pattern)) equivalents.set(pattern, []);
      equivalents.get(pattern).push(id);
    }
    for (const term2 of terms(key)) {
      if (!posting.has(term2)) posting.set(term2, []);
      posting.get(term2).push(id);
    }
    docNorm.push(0);
  }
  const weights = /* @__PURE__ */ new Map();
  for (const [term2, ids] of posting) {
    const weight = Math.log1p((records3.length - ids.length + 0.5) / (ids.length + 0.5)) ** 2;
    weights.set(term2, weight);
    for (const id of ids) docNorm[id] += weight;
  }
  function resultFor(ids, match) {
    const first = records3[ids[0]];
    const compatible = first.answer.find((answer) => ids.every((id) => records3[id].answer.some((candidate) => candidate.normalize("NFC").toLowerCase() === answer.normalize("NFC").toLowerCase())));
    if (compatible === void 0) return { status: "ambiguous", sourceQuestion: first.question };
    const line = ids[0] + 1;
    return {
      status: "answered",
      match,
      answer: compatible,
      sourceQuestion: first.question,
      source: source2,
      citation: citationOf(line),
      recordId: "nq-open-train:" + line
    };
  }
  function lookup2(text, { exactOnly = false, threshold = LIMIT } = {}) {
    const compatible = questionText(text);
    if (!compatible) return { status: "unmatched" };
    const { query: query6, root } = compatible;
    if (exact2.has(query6)) return resultFor(exact2.get(query6), "exact");
    if (exactOnly) return { status: "unmatched" };
    if (query6 !== root && exact2.has(root)) return resultFor(exact2.get(root), "paraphrase");
    const pattern = equivalence(root);
    if (pattern && equivalents.has(pattern)) return resultFor(equivalents.get(pattern), "paraphrase");
    const overlap = /* @__PURE__ */ new Map();
    let norm = 0, known = 0;
    const queryTerms = terms(root);
    for (const term2 of queryTerms) {
      const weight = weights.get(term2) ?? Math.log1p(records3.length) ** 2;
      norm += weight;
      if (!posting.has(term2)) continue;
      known++;
      for (const id of posting.get(term2)) overlap.set(id, (overlap.get(id) ?? 0) + weight);
    }
    if (known < 2) return { status: "unmatched" };
    const scope = protectedScope(root), kind = questionClass(root);
    const ranked = [...overlap].map(([id, weight]) => ({ id, score: weight / Math.sqrt(norm * docNorm[id]) })).filter(({ id, score }) => {
      if (score < threshold - MARGIN) return false;
      const candidate = normalizeQuestion(records3[id].question);
      return questionText(candidate) !== null && protectedScope(candidate) === scope && questionClass(candidate) === kind && sameSharedOrder(queryTerms, candidate);
    }).sort((a, b) => b.score - a.score || a.id - b.id);
    if (!ranked.length || ranked[0].score < threshold) return { status: "unmatched" };
    const best = ranked[0], question = records3[best.id].question;
    const next = ranked.find((candidate) => normalizeQuestion(records3[candidate.id].question) !== normalizeQuestion(question));
    if (next && best.score - next.score < MARGIN) return { status: "unmatched" };
    return { status: "related", sourceQuestion: question, score: best.score };
  }
  return Object.freeze({ size: records3.length, lookup: lookup2 });
}
async function loadQuestionIndex(bytes) {
  const files = await readZipFiles(bytes, { maxBytes: 10 * 1024 * 1024, maxFiles: 4 });
  const [metadata, ...extra] = parseSop(files.get("metadata.sop") ?? "").wires;
  const data = files.get("NQ-open.train.jsonl");
  if (metadata?.type !== "qa.archive" || extra.length || metadata.source !== source2 || metadata.revision !== revision2 || metadata.license !== datasetLicense || metadata.url !== sourceURL || (metadata.digest ?? metadata.sha256) !== sourceSha256 || metadata.sha256 !== void 0 && metadata.sha256 !== sourceSha256 || metadata.rows !== rows || !data || !files.get("NOTICE.txt") || await sha256(new TextEncoder().encode(data)) !== sourceSha256) {
    throw Error("Expected the pinned Natural Questions Open training index");
  }
  const roleWires = parseSop(files.get("roles.sop") ?? "").wires;
  const roles = roleWires.map((wire) => wire.phrase);
  if (!roles.length || roles.length > 64 || new Set(roles).size !== roles.length || roleWires.some((wire) => wire.type !== "qa.role" || Object.keys(wire).length !== 3 || typeof wire.phrase !== "string" || !/^[a-z]+(?: [a-z]+)*$/u.test(wire.phrase))) {
    throw Error("Invalid standalone question roles");
  }
  const records3 = data.trimEnd().split("\n").map((line) => JSON.parse(line));
  if (records3.length !== rows || records3.some((row) => typeof row.question !== "string" || !Array.isArray(row.answer) || !row.answer.length || row.answer.some((answer) => typeof answer !== "string" || !answer.trim()))) {
    throw Error("Invalid Natural Questions Open training rows");
  }
  return createIndex(records3, roles);
}
function createQuestionGrounder(questionIndex) {
  return (sop, { text } = {}) => {
    if (!isQuestionCandidate(sop, text)) return { status: "unmatched" };
    const match = questionIndex.lookup(text);
    if (match.status === "related" || match.status === "ambiguous") {
      return {
        status: match.status,
        sourceQuestion: match.sourceQuestion,
        message: match.status === "related" ? "I found a related question. Did you mean \u201C" + match.sourceQuestion + "\u201D?" : "The archived annotations disagree for this question."
      };
    }
    if (match.status !== "answered") return { status: "unmatched" };
    return {
      status: "grounded",
      tool: TOOL,
      skill: "question-retrieval",
      requestText: cognitiveRequest(TOOL, { sop, text })
    };
  };
}
var qaTools = Object.freeze([{
  name: TOOL,
  family: "knowledge",
  kind: "read",
  description: "Retrieve a source-attributed answer to a standalone question in the pinned training archive.",
  semantics: "Answer an exact match or an explicitly recognized grammatical paraphrase. Lexical similarity only proposes a question for confirmation.",
  limits: "Only the local NQ-Open training archive. One standalone semantic-goal query and at most 1,024 source-text characters.",
  inputFields: [field("sop", "string"), field("text", "string")],
  sample: { input: { sop: '@g semantic-goal.query concept="film" location=asked', text: "where did they film hot tub time machine" } },
  run({ sop, text }, { questionIndex } = {}) {
    const match = questionIndex && isQuestionCandidate(sop, text) ? questionIndex.lookup(text) : { status: "unmatched" };
    if (match.status !== "answered") {
      return result({}, "The training archive has no confirmed answer for this question.", { status: "not-found", epistemic: "summary" });
    }
    const { status: status2, ...value } = match;
    const evidence = [{ recordId: value.recordId, source: value.source, citation: value.citation }];
    return result(value, "The training annotation lists \u201C" + value.answer + "\u201D. Source " + source2 + ".", { epistemic: "observed", evidence });
  }
}]);

// skills/passage-search/index.mjs
var stops = new Set("a an and are at be been being but by did do does for from had has have how i in is it its of on or s she that the their them they this to was were what when where which who why will with would you your".split(" "));
var encode = new TextEncoder();
var decode = new TextDecoder();
var tokenize = (text) => (text.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "").match(/[\p{L}\p{N}]{2,40}/gu) ?? []).filter((word2) => !stops.has(word2));
var bound2 = (value, minimum, maximum) => Number.isSafeInteger(value) && value >= minimum && value <= maximum;
var rankOrder = (a, b) => b.score - a.score || a.row - b.row;
function bucket(term2, count) {
  let hash = 2166136261;
  for (const byte of encode.encode(term2)) hash = Math.imul(hash ^ byte, 16777619);
  return (hash >>> 0) % count;
}
async function decodeShard(raw) {
  const response = raw instanceof Response ? raw : null;
  if (response && !response.ok) throw new Error("Passage shard request failed: " + response.status);
  const value = response ? await response.arrayBuffer() : raw;
  const bytes = value instanceof Uint8Array ? value : new Uint8Array(value);
  if (bytes[0] !== 31 || bytes[1] !== 139) return JSON.parse(decode.decode(bytes));
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
  return new Response(stream).json();
}
function manifestOf2(manifest) {
  if (manifest.format !== 1 || !bound2(manifest.articles, 1, 1e7) || !bound2(manifest.postingsShards, 1, 4096) || !bound2(manifest.recordsPerShard, 1, 4096) || !manifest.shards || typeof manifest.shards !== "object" || ["source", "snapshot", "sourceRevision", "license", "licenseUrl"].some((key) => typeof manifest[key] !== "string"))
    throw new Error("Invalid passage index manifest");
  return manifest;
}
function decodePostings([count, encoded], articles) {
  if (!bound2(count, 1, articles) || typeof encoded !== "string") throw new Error("Invalid passage postings");
  const bytes = atob(encoded), rows2 = new Uint32Array(count);
  let packed = 0, delta = 0, shift = 0, index = 0;
  for (let position = 0; position < bytes.length; position++) {
    const byte = bytes.charCodeAt(position);
    delta += (byte & 127) * 2 ** shift;
    if (byte >= 128) {
      shift += 7;
      if (shift > 28) throw new Error("Invalid passage posting delta");
    } else {
      packed += delta;
      if (index === rows2.length || packed >= articles * 16 || !delta)
        throw new Error("Invalid passage posting position");
      rows2[index++] = packed;
      delta = shift = 0;
    }
  }
  if (shift || index !== rows2.length) throw new Error("Invalid passage postings length");
  return rows2;
}
function phraseScore(terms2, title, text, idf) {
  let score = 0;
  const name = tokenize(title);
  if (name.length && name.every((word2) => terms2.includes(word2))) score += 4 + Math.min(name.length, 6) * 2;
  const sequence = tokenize(text).join(" ");
  const nameSequence = name.join(" ");
  for (let index = 1; index < terms2.length; index++) {
    const phrase3 = " " + terms2[index - 1] + " " + terms2[index] + " ";
    const weight = Math.min(idf.get(terms2[index - 1]) ?? 1, idf.get(terms2[index]) ?? 1);
    if ((" " + sequence + " ").includes(phrase3)) score += 0.65 * weight;
    if ((" " + nameSequence + " ").includes(phrase3)) score += 1.5 * weight;
  }
  return score;
}
function simpleWikiRecord({ record: [articleId] }) {
  return {
    id: "simplewiki:" + articleId + ":lead",
    articleId,
    contributorsUrl: "https://simple.wikipedia.org/w/index.php?curid=" + articleId + "&action=history"
  };
}
function createPassageSearch({ loadShard, cacheShards = 48, describeRecord = simpleWikiRecord } = {}) {
  if (typeof loadShard !== "function" || typeof describeRecord !== "function" || !bound2(cacheShards, 0, 256))
    throw new TypeError("A passage shard loader and bounded cache are required");
  let manifestPromise;
  const cache = /* @__PURE__ */ new Map();
  function source3() {
    return manifestPromise ??= Promise.resolve().then(() => loadShard("manifest.json.gz")).then(decodeShard).then(manifestOf2).catch((error) => {
      manifestPromise = void 0;
      throw error;
    });
  }
  function read(path) {
    if (cache.has(path)) {
      const pending2 = cache.get(path);
      cache.delete(path);
      cache.set(path, pending2);
      return pending2;
    }
    const pending = Promise.resolve().then(() => loadShard(path)).then(decodeShard).catch((error) => {
      if (cache.get(path) === pending) cache.delete(path);
      throw error;
    });
    if (cacheShards) {
      cache.set(path, pending);
      if (cache.size > cacheShards) cache.delete(cache.keys().next().value);
    }
    return pending;
  }
  async function search2(query6, { limit = 5, maxShards = 32, maxPostings = 16e4, maxBytes = 8e6, signal } = {}) {
    if (typeof query6 !== "string" || query6.length > 2048 || !bound2(limit, 1, 20) || !bound2(maxShards, 1, 128) || !bound2(maxPostings, 1, 1e6) || !bound2(maxBytes, 1, 64e6))
      throw new TypeError("Invalid passage query or retrieval budget");
    signal?.throwIfAborted();
    const queryTerms = tokenize(query6), terms2 = [...new Set(queryTerms)].slice(0, 12);
    let complete = new Set(queryTerms).size <= 12;
    let examined = 0, bytes = 0;
    const seen = /* @__PURE__ */ new Map();
    if (!terms2.length) return { passages: [], complete, examined, bytes, shards: 0 };
    const manifest = await source3();
    signal?.throwIfAborted();
    async function get(path) {
      signal?.throwIfAborted();
      if (seen.has(path)) return seen.get(path);
      const size = manifest.shards[path];
      if (!bound2(size, 1, 5e7)) throw new Error("Missing or invalid passage shard: " + path);
      if (seen.size >= maxShards || bytes + size > maxBytes) {
        complete = false;
        return null;
      }
      bytes += size;
      const data = read(path);
      seen.set(path, data);
      return data;
    }
    const postingLists = (await Promise.all(terms2.map(async (term2) => {
      const name = "p" + String(bucket(term2, manifest.postingsShards)).padStart(3, "0") + ".json.gz";
      const shard = await get(name);
      return { term: term2, rows: shard && Object.hasOwn(shard, term2) ? decodePostings(shard[term2], manifest.articles) : [] };
    }))).sort((left, right) => left.rows.length - right.rows.length);
    signal?.throwIfAborted();
    const candidates = /* @__PURE__ */ new Map(), idf = /* @__PURE__ */ new Map();
    for (const { term: term2, rows: rows3 } of postingLists) {
      const weight = Math.log1p((manifest.articles - rows3.length + 0.5) / (rows3.length + 0.5));
      idf.set(term2, weight);
      for (const packed of rows3) {
        if (examined >= maxPostings) {
          complete = false;
          break;
        }
        examined++;
        const row = Math.floor(packed / 16), evidence = packed % 16;
        const candidate = candidates.get(row) ?? { row, score: 0, hits: 0 };
        candidate.hits++;
        candidate.score += weight * ((evidence >= 8 ? 2.4 : 0) + Math.log1p(evidence % 8));
        candidates.set(row, candidate);
      }
    }
    if (candidates.size === 0) return { passages: [], complete, examined, bytes, shards: seen.size };
    for (const candidate of candidates.values()) candidate.score *= (candidate.hits / terms2.length) ** 0.85;
    const shortlist = [...candidates.values()].sort(rankOrder).slice(0, Math.min(48, limit * 3));
    const rows2 = await Promise.all(shortlist.map(async (candidate) => {
      const shard = Math.floor(candidate.row / manifest.recordsPerShard);
      const values = await get("r" + String(shard).padStart(4, "0") + ".json.gz");
      if (!values) return null;
      const record2 = values[candidate.row % manifest.recordsPerShard];
      const [, title, url, text] = record2;
      return {
        ...candidate,
        record: record2,
        title,
        url,
        text,
        score: candidate.score + phraseScore(queryTerms.slice(0, 12), title, text, idf)
      };
    }));
    signal?.throwIfAborted();
    const passages = rows2.filter(Boolean).sort(rankOrder).slice(0, limit).map(({ record: record2, title, url, text, score }) => ({
      ...describeRecord({ record: record2, manifest }),
      title,
      url,
      text,
      score,
      source: manifest.source,
      snapshot: manifest.snapshot,
      sourceRevision: manifest.sourceRevision,
      license: manifest.license,
      licenseUrl: manifest.licenseUrl,
      adaptation: manifest.adaptation
    }));
    return { passages, complete, examined, bytes, shards: seen.size };
  }
  return { search: search2 };
}

// skills/relational-proof/syntax-path.mjs
var many = (value) => value === void 0 ? [] : Array.isArray(value) ? value : [value];
var only7 = (wire, fields6) => wire && Object.keys(wire).every((key) => key === "id" || key === "type" || fields6.includes(key));
var normalize3 = (value) => value.normalize("NFKC").toLowerCase().replaceAll("\u2019", "'");
var tokens2 = (value) => normalize3(value).match(/[\p{L}\p{M}\p{N}_-]+|'s\b|[^\s]/gu) ?? [];
function cover(text, wires) {
  const input = tokens2(text);
  const punctuation2 = ["?", "."].includes(input.at(-1)) ? input.pop() : void 0;
  const occupied = Array(input.length).fill(false), assigned = /* @__PURE__ */ new Map();
  for (const wire of wires) {
    const spans = /* @__PURE__ */ new Map();
    assigned.set(wire.id.$ref, spans);
    for (const [key, values] of Object.entries(wire)) {
      if (key === "type" || key === "form") continue;
      for (const value of many(values)) {
        if (typeof value !== "string") continue;
        const wanted = tokens2(value);
        const start = input.findIndex((_, i) => wanted.length && wanted.every((token2, j) => input[i + j] === token2 && !occupied[i + j]));
        if (start < 0) return null;
        occupied.fill(true, start, start + wanted.length);
        const span = { start, end: start + wanted.length };
        spans.set(key, [...spans.get(key) ?? [], span]);
      }
    }
  }
  return occupied.every(Boolean) ? { assigned, punctuation: punctuation2 } : null;
}
var touches = (left, right) => left?.end === right?.start;
function readRelationalSyntax(text, syntax, validatePart, maxHops2) {
  const readings = typeof syntax === "string" ? [syntax] : syntax;
  if (!Array.isArray(readings) || readings.length !== 1 || typeof readings[0] !== "string" || readings[0].length > 8192 || typeof text !== "string" || text.length > 400) return null;
  let wires;
  try {
    wires = parseSop(readings[0]).wires;
  } catch {
    return null;
  }
  const byId = new Map(wires.map((wire) => [wire.id.$ref, wire]));
  if (byId.size !== wires.length) return null;
  const clauses = wires.filter((wire) => wire.type === "syntax.clause");
  const [clause4] = clauses.filter((wire) => wire.form !== "fragment");
  const fragments = clauses.filter((wire) => wire.form === "fragment");
  if (clauses.length - fragments.length !== 1 || fragments.length > 1) return null;
  if (!only7(clause4, ["form", "verb", "subject", "complement", "auxiliary"]) || typeof clause4.verb !== "string" || clause4.auxiliary !== void 0 && typeof clause4.auxiliary !== "string") return null;
  const verb = normalize3(clause4.verb), auxiliary = clause4.auxiliary === void 0 ? void 0 : normalize3(clause4.auxiliary);
  const possession = ["have", "has"].includes(verb);
  const subject = clause4.subject?.$ref, complements = many(clause4.complement).map((ref6) => ref6?.$ref);
  const roles = [...subject ? [subject] : [], ...complements];
  const parents = roles.filter((id) => wires.some((wire) => wire.type === "syntax.relation" && wire.from?.$ref === id));
  if (new Set(roles).size !== roles.length || parents.length !== 1) return null;
  const root = parents[0], other = roles.filter((id) => id !== root);
  if (fragments.length && !possession) return null;
  const used = /* @__PURE__ */ new Set([clause4.id.$ref]), path = [];
  const coverage = cover(text, wires);
  if (!coverage) return null;
  const { assigned, punctuation: punctuation2 } = coverage;
  function nominal4(id, fields6) {
    const wire = byId.get(id);
    if (wire?.type !== "syntax.nominal" || !only7(wire, fields6) || typeof wire.head !== "string" || !many(wire.dependent).every((word2) => typeof word2 === "string") || used.has(id)) return null;
    const fieldsSpans = assigned.get(id), pieces = [...fieldsSpans.get("dependent") ?? [], ...fieldsSpans.get("head") ?? []];
    if (!pieces.length || pieces.slice(1).some((part2, i) => !touches(pieces[i], part2))) return null;
    used.add(id);
    return { start: pieces[0].start, end: pieces.at(-1).end, wire };
  }
  function read(id) {
    if (path.length > maxHops2) return null;
    const phrase3 = nominal4(id, ["head", "dependent"]);
    if (!phrase3) return null;
    const { wire, ...span } = phrase3;
    const label = [...many(wire.dependent), wire.head].join(" ").replace(/^the\s+/iu, "");
    if (!validatePart(label)) return null;
    path.push(label);
    const relations = wires.filter((edge2) => edge2.type === "syntax.relation" && edge2.from?.$ref === id);
    if (!relations.length) return span;
    if (relations.length !== 1) return null;
    const edge = relations[0];
    if (!only7(edge, ["marker", "from", "to"]) || typeof edge.marker !== "string") return null;
    const marker2 = normalize3(edge.marker), connector = assigned.get(edge.id.$ref).get("marker")?.[0];
    used.add(edge.id.$ref);
    const owner = read(edge.to?.$ref);
    if (!owner) return null;
    const [left, right] = marker2 === "of" ? [span, owner] : marker2 === "'s" ? [owner, span] : [];
    return left && touches(left, connector) && touches(connector, right) ? { start: left.start, end: right.end } : null;
  }
  const property = read(root);
  if (!property) return null;
  if (possession) {
    if (root !== subject || path.length < 2 || punctuation2 !== "?" || !["interrogative", "declarative"].includes(clause4.form)) return null;
    const [fragment] = fragments;
    const detached = fragment?.complement?.$ref;
    if (fragment && (!only7(fragment, ["form", "complement"]) || !detached || other.length)) return null;
    if (!fragment && other.length !== 1) return null;
    const asked = nominal4(detached ?? other[0], ["head", "dependent"]);
    if (!asked) return null;
    if (fragment) used.add(fragment.id.$ref);
    const [determiner, ...modifiers2] = many(asked.wire.dependent);
    if (!determiner || !["what", "which"].includes(normalize3(determiner))) return null;
    const attribute = [...modifiers2, asked.wire.head].join(" ");
    const spans = assigned.get(clause4.id.$ref);
    const [verbSpan] = spans.get("verb") ?? [], [auxiliarySpan] = spans.get("auxiliary") ?? [];
    const inverted = clause4.form === "interrogative" && verb === "have" && ["do", "does"].includes(auxiliary) && asked.start === 0 && touches(asked, auxiliarySpan) && touches(auxiliarySpan, property) && touches(property, verbSpan);
    const postposed = !auxiliary && property.start === 0 && touches(property, verbSpan) && touches(verbSpan, asked);
    if (!(inverted || postposed) || !validatePart(attribute) || used.size !== wires.length) return null;
    return { witness: [...path.reverse(), attribute], possession: true, split: Boolean(fragment) };
  }
  const arguments_ = other.map((id) => nominal4(id, ["head"]));
  if (arguments_.some((value) => !value) || used.size !== wires.length || path.length < 3) return null;
  return {
    witness: path.reverse(),
    form: clause4.form,
    punctuation: punctuation2,
    verb,
    auxiliary,
    arguments: arguments_.map(({ wire }) => ({
      role: wire.id.$ref === subject ? "subject" : "complement",
      word: normalize3(wire.head)
    }))
  };
}

// skills/relational-proof/index.mjs
var catalogTool = "knowledge.lookup-world-catalog";
var maxHops = 4;
var part = /^[\p{L}\p{N}][\p{L}\p{N}\p{M} '_-]{0,90}$/u;
var blocked = /\b(?:and|or|if|unless|except|without|instead|currently|latest|not|my|our|your)\b/iu;
var validPart = (value) => typeof value === "string" && part.test(value) && !blocked.test(value);
var canonical = (value) => normalizeName(value);
var unique = (values) => [...new Set(values)];
function inspectRelationalFact(data, expectedType) {
  if (!data?.entity?.id || !data.schemaSlot || typeof data.attribute !== "string" || !Array.isArray(data.values) || !data.values.length || !data.values.every((row) => row?.id && typeof row.url === "string" && /^https:\/\//u.test(row.url)) || expectedType && data.entity.type !== expectedType) return null;
  return {
    key: JSON.stringify([data.entity.id, data.attribute]),
    values: unique(data.values.map((row) => row.value)),
    citations: [...data.entity.lexicalEvidence ?? [], ...data.values]
  };
}
function relationalTarget(data, values) {
  const targets = unique(data.targetTypes ?? []);
  if (values.length !== 1) return { reason: "multiple-intermediate-values" };
  if (!validPart(values[0]) || !targets.length || !targets.every((type) => /^k\.[\w.-]+\.[\w.-]+$/u.test(type)))
    return { reason: "untyped-intermediate-value" };
  return { entity: values[0], targets };
}
function resolvedRelationalType(found, targets) {
  return found?.complete && found.candidates?.length === 1 && targets.includes(found.candidates[0].type) ? found.candidates[0].type : void 0;
}
function textPath(text) {
  if (typeof text !== "string" || text.length > 400) return null;
  const match = /^what is (?:the )?(.+)\?$/iu.exec(text.trim().replace(/\s+/gu, " "));
  if (!match) return null;
  const parts = match[1].split(/ of (?:the )?/iu).reverse();
  return parts.length >= 3 && parts.length <= maxHops + 1 && parts.every(validPart) ? parts : null;
}
function nominalLabel(wire, ownerRole) {
  if (wire?.type !== "semantic-goal.query") return void 0;
  const slots = wire.slots;
  if (!ownerRole && slots.length && slots.every((slot) => slot.key === "name" && slot.kind === "string")) {
    return slots.map((slot) => slot.value).join(" ");
  }
  if (slots.some((slot) => !(slot.key === "concept" || slot.key === "property" || slot.key === ownerRole))) return void 0;
  if (!validPart(wire.attrs.concept)) return void 0;
  const modifiers2 = slots.filter((slot) => slot.key === "property");
  if (!modifiers2.every((slot) => slot.kind === "string" && validPart(slot.value))) return void 0;
  return [...modifiers2.map((slot) => slot.value), wire.attrs.concept].join(" ");
}
var unmatched2 = () => ({ status: "unmatched" });
function checkedQuery(sop) {
  if (typeof sop !== "string" || sop.length > 8192) return null;
  const check = checkSemanticGoal(sop);
  if (!check.ok) return null;
  const wires = new Map(check.wires.map((wire) => [wire.id, wire]));
  const root = wires.get(check.root);
  return root?.type === "semantic-goal.query" ? { root, wires } : null;
}
function presentPossessor(wire, { split = false } = {}) {
  if (wire?.type !== "semantic-goal.query" || wire.attrs.concept !== "have" || wire.attrs.tense !== "present" || !wire.attrs.agent?.$ref || wire.slots.length !== (split ? 4 : 3) || split && wire.attrs.polarity !== "asked") return null;
  return wire.attrs.agent.$ref;
}
function propertyLabel(wire, relation3) {
  if (!wire) return void 0;
  return nominalLabel({ ...wire, slots: wire.slots.filter((slot) => slot !== relation3) });
}
function projectRelationalMeaning(sop, { allowWhole = false } = {}) {
  const checked = checkedQuery(sop);
  if (!checked) return null;
  const { wires } = checked;
  let cursor = checked.root, envelope;
  const links = cursor.slots.filter((slot) => slot.key === "property" && slot.kind === "ref");
  if (links.length) {
    if (links.length !== 1) return null;
    const [link] = links;
    const have = wires.get(link.value.$ref);
    const possessor = presentPossessor(have);
    const property = propertyLabel(cursor, link);
    if (!possessor || !validPart(property)) return null;
    wires.delete(cursor.id);
    wires.delete(have.id);
    return walkOwnership(wires, wires.get(possessor), [property], "possession", allowWhole);
  }
  if (cursor.attrs.concept === "tell") {
    if (cursor.attrs.agent !== "assistant" || cursor.attrs.recipient !== "user" || cursor.slots.length !== 4 || !cursor.attrs.theme?.$ref) return null;
    envelope = "tell";
    wires.delete(cursor.id);
    cursor = wires.get(cursor.attrs.theme.$ref);
  } else if (cursor.attrs.concept === "be") {
    const themes = cursor.slots.filter((slot) => slot.key === "theme");
    const owner = themes.find((slot) => slot.kind === "ref");
    if (cursor.attrs.tense !== "present" || cursor.slots.length !== 4 || themes.length !== 2 || !owner || !themes.some((slot) => slot.kind === "atom" && slot.value === "asked")) return null;
    envelope = "copula";
    wires.delete(cursor.id);
    cursor = wires.get(owner.value.$ref);
  }
  return walkOwnership(wires, cursor, [], envelope, allowWhole);
}
function walkOwnership(wires, cursor, attributes, envelope, allowWhole) {
  while (cursor && attributes.length < maxHops) {
    const owners = cursor.slots.filter((slot) => slot.key === "possessor" || allowWhole && slot.key === "whole");
    if (owners.length !== 1) return null;
    const owner = owners[0], label = nominalLabel(cursor, owner.key);
    if (!validPart(label)) return null;
    attributes.push(label);
    wires.delete(cursor.id);
    if (owner.kind === "string" && validPart(owner.value)) {
      return wires.size === 0 && attributes.length >= 2 ? { entity: owner.value, attributes: attributes.reverse(), envelope } : null;
    }
    if (owner.kind !== "ref") return null;
    cursor = wires.get(owner.value.$ref);
    const entity = nominalLabel(cursor);
    if (validPart(entity)) {
      wires.delete(cursor.id);
      return wires.size === 0 && attributes.length >= 2 ? { entity, attributes: attributes.reverse(), envelope } : null;
    }
  }
  return null;
}
function projectPossessionFragments(sops) {
  if (sops.length !== 2) return null;
  const fragments = sops.map(checkedQuery);
  if (fragments.some((fragment) => !fragment)) return null;
  const [property, participant3] = fragments[0].root.attrs.concept === "have" ? fragments.reverse() : fragments;
  const label = property.wires.size === 1 && nominalLabel(property.root);
  const possessor = presentPossessor(participant3.root, { split: true });
  if (!validPart(label) || !possessor) return null;
  participant3.wires.delete(participant3.root.id);
  return walkOwnership(participant3.wires, participant3.wires.get(possessor), [label], "possession", true);
}
var plan = (sop, entity, attributes, projection) => ({
  status: "grounded",
  tool: catalogTool,
  skill: "relational-proof",
  input: { entity, attributes },
  evidence: { ...Array.isArray(sop) ? { originalSemanticGoals: sop } : { originalSemanticGoal: sop }, projection }
});
function groundRelationalSemantic(sop) {
  const projected = projectRelationalMeaning(sop);
  return projected ? plan(sop, projected.entity, projected.attributes, projected.envelope === "possession" ? "semantic-possession" : "semantic") : unmatched2();
}
function groundRelationalProof(sop, { text, syntax, syntaxAssist = true } = {}) {
  if (!syntaxAssist) return groundRelationalSemantic(sop);
  const syntaxPath = readRelationalSyntax(text, syntax, validPart, maxHops);
  const witness = syntaxPath?.witness ?? (!syntax ? textPath(text) : null);
  const split = Array.isArray(sop);
  const projected = witness && (split ? syntaxPath?.possession && syntaxPath.split && projectPossessionFragments(sop) : projectRelationalMeaning(sop, { allowWhole: Boolean(syntaxPath) }));
  if (!projected || Boolean(syntaxPath?.possession) !== (projected.envelope === "possession")) return unmatched2();
  if (syntaxPath?.possession) {
    if (syntaxPath.split !== split) return unmatched2();
  } else if (syntaxPath) {
    const { arguments: participants, verb, auxiliary, form, punctuation: punctuation2 } = syntaxPath;
    if (projected.envelope === "tell") {
      const subject = participants.find((role) => role.role === "subject");
      const recipient = participants.find((role) => role.role === "complement");
      const interrogative = form === "interrogative" && punctuation2 === "?" && subject?.word === "you" && ["can", "could", "would", "will"].includes(auxiliary) && participants.length === 2;
      const imperative = form === "imperative" && punctuation2 !== "?" && !auxiliary && !subject && participants.length === 1;
      if (verb !== "tell" || recipient?.word !== "me" || !(interrogative || imperative)) return unmatched2();
    } else {
      const question = participants[0];
      if (form !== "interrogative" || punctuation2 !== "?" || auxiliary || !["is", "are"].includes(verb) || participants.length !== 1 || question.word !== "what") return unmatched2();
    }
  } else if (projected.envelope) return unmatched2();
  const projectedPath = [projected.entity, ...projected.attributes];
  if (projectedPath.length !== witness.length || projectedPath.some((label, i) => canonical(label) !== canonical(witness[i]))) return unmatched2();
  return plan(sop, witness[0], witness.slice(1), syntaxPath ? "syntax-assisted" : "surface-corroborated");
}
var sameInput = (given, expected) => given && Object.keys(given).length === Object.keys(expected).length && Object.entries(expected).every(([key, value]) => given[key] === value);
function createRelationalCursor(plan3, {
  resolveTargets,
  clock = () => performance.now(),
  maxMs = 1500,
  maxBytes = 96e3,
  maxReads = 7,
  setTimer = setTimeout,
  clearTimer = clearTimeout
} = {}) {
  const { entity, attributes } = plan3?.input ?? {};
  const bounded = (value, max) => Number.isSafeInteger(value) && value > 0 && value <= max;
  if (plan3?.skill !== "relational-proof" || !validPart(entity) || !Array.isArray(attributes) || attributes.length < 2 || attributes.length > maxHops || !attributes.every(validPart) || !bounded(maxMs, 1e4) || !bounded(maxBytes, 4e5) || !bounded(maxReads, 7))
    throw new TypeError("Invalid relational proof plan or budget");
  const path = [...attributes];
  const end = clock() + maxMs;
  const controller = new AbortController();
  const deadlineError = () => new DOMException("Relational proof deadline expired", "TimeoutError");
  const timer = setTimer(() => controller.abort(deadlineError()), maxMs);
  const seen = /* @__PURE__ */ new Set();
  const steps = [], citations = [];
  let next = { entity, attribute: path[0] };
  let pending, terminal, reads = 0, bytes = 0;
  const budget = () => ({ reads, bytes, maxReads, maxBytes, maxMs });
  function expired() {
    if (clock() >= end && !controller.signal.aborted) controller.abort(deadlineError());
    return controller.signal.aborted;
  }
  function finish(fields6) {
    clearTimer(timer);
    next = void 0;
    pending = void 0;
    return terminal = { ...fields6, steps: [...steps], citations: [...citations], budget: budget() };
  }
  const stop4 = (reason, input) => finish({ status: "unresolved", reason, input });
  function charge(used) {
    if (!Number.isSafeInteger(used) || used < 0 || used > maxBytes - bytes) return false;
    bytes += used;
    return true;
  }
  return Object.freeze({
    signal: controller.signal,
    next() {
      if (pending || terminal || !next) return void 0;
      if (expired() || bytes >= maxBytes || reads >= maxReads) {
        stop4("budget", next);
        return void 0;
      }
      reads++;
      const input = Object.freeze({ ...next, maxBytes: maxBytes - bytes });
      const requestText = cognitiveRequest(catalogTool, input);
      pending = Object.freeze({
        skill: plan3.skill,
        tool: catalogTool,
        input,
        requestText,
        evidence: { hop: steps.length + 1, ...!steps.length ? plan3.evidence : { boundFrom: steps.at(-1).request, targetType: input.type } }
      });
      return pending;
    },
    async observe(response) {
      if (!pending || terminal) throw Error("No relational request is awaiting an observation");
      const request = pending;
      pending = void 0;
      next = void 0;
      const calls = response?.result?.calls ?? [];
      const step = { request: request.requestText, input: request.input, calls, status: response?.status };
      steps.push(step);
      if (expired()) return stop4("budget", request.input);
      const observation = response?.observation;
      if (calls.length !== 1 || calls[0].handler !== catalogTool || !sameInput(calls[0].args?.input, request.input)) return stop4("unverified-tool-call", request.input);
      if (response.status !== "solved" || observation?.tool !== catalogTool || observation.status !== "ok" || !observation.complete || !sameInput(observation.input, request.input)) {
        const rejected = response.result?.facts?.find((fact2) => fact2.concept === "cognition-result" && fact2.tool === catalogTool && sameInput(fact2.input?.$data, request.input));
        const payload = rejected?.value?.$data;
        if (payload?.bytes !== void 0 && !charge(payload.bytes)) return stop4("budget", request.input);
        if (payload?.status) step.catalogStatus = payload.status;
        return stop4(payload?.status === "budget" ? "budget" : "unresolved-observation", request.input);
      }
      const data = observation.value;
      const fact = inspectRelationalFact(data, request.input.type);
      if (!fact) return stop4("uncited-or-mismatched-observation", request.input);
      if (!charge(data.bytes)) return stop4("budget", request.input);
      const { key, values, citations: support } = fact;
      if (seen.has(key)) return stop4("cyclic", request.input);
      seen.add(key);
      citations.push(...support);
      Object.assign(step, { schemaSlot: data.schemaSlot, values, citations: support, bytes: data.bytes });
      if (steps.length === path.length)
        return finish({ status: "proved", values });
      const { targets, reason } = relationalTarget(data, values);
      if (reason) return stop4(reason, request.input);
      let type = targets[0];
      if (targets.length > 1) {
        if (!resolveTargets) return stop4("unresolved-target-type", request.input);
        if (bytes >= maxBytes || reads >= maxReads) return stop4("budget", request.input);
        reads++;
        let found;
        try {
          found = await resolveTargets(values[0], targets, { signal: controller.signal, maxBytes: maxBytes - bytes });
        } catch (error) {
          if (expired()) return stop4("budget", request.input);
          throw error;
        }
        if (expired() || !charge(found?.bytes)) return stop4("budget", request.input);
        type = resolvedRelationalType(found, targets);
        if (!type) return stop4(found.status === "budget" ? "budget" : "unresolved-target-type", request.input);
        step.resolution = { type, bytes: found.bytes };
      }
      next = { entity: values[0], type, attribute: path[steps.length] };
      return void 0;
    },
    outcome() {
      return terminal;
    },
    dispose() {
      clearTimer(timer);
      if (!terminal) controller.abort();
    }
  });
}

// skills/agenda-routing/catalog.mjs
var fields4 = (entries) => Object.fromEntries(entries.map(([name, type, required = true]) => [name, { type, required }]));
var routingSchemas = {
  "routing.need": { fields: fields4([["tool", "string"], ["role", "string"], ["intent", "ref"]]) },
  "routing.intent": { fields: fields4([["name", "string"], ["description", "string"]]) },
  "routing.effect": { fields: fields4([["intent", "ref"], ["tool", "string"], ["cost", "number"], ["after", "ref", false], ["fallback", "boolean", false]]) }
};
var ref4 = (id) => ({ $ref: id });
var variable = (name) => ({ $var: name });
var record = (id, type, values) => ({ id: ref4(id), type, ...values });
var token = (name) => /^[a-z][a-z0-9.-]{0,79}$/u.test(name);
function installIntentRoles(compiled, source3) {
  if (typeof source3 !== "string" || source3.length > 65536) throw new TypeError("Expected bounded role policy");
  const declarations = parseSop(source3).wires;
  for (const row of declarations) {
    if (row.type === "routing.effect" && Object.hasOwn(row, "continue-miss") && !Object.hasOwn(row, "fallback")) {
      row.fallback = row["continue-miss"];
      delete row["continue-miss"];
    }
  }
  const errors = validateWires(declarations, routingSchemas);
  if (errors.length || declarations.length > 64) throw Error("Invalid role declarations " + errors.join(" \xB7 "));
  const catalog2 = parseSop(compiled.catalogText).wires, bindings = parseSop(compiled.bindingText).wires;
  const intents = /* @__PURE__ */ new Map(), named = /* @__PURE__ */ new Set(), providers = /* @__PURE__ */ new Set();
  const native2 = (id, type, values) => catalog2.push(record("role_" + id, type, values));
  const binding2 = (id, type, values) => bindings.push(record("role_" + id, type, values));
  native2("receipt", "fact.spec", { concept: "intent-result", mode: "receipt" });
  for (const [role, datatype] of [["intent", "string"], ["tool", "string"], ["input", "Record"], ["value", "Record"]])
    native2("slot_" + role, "fact.slot", { fact: ref4("role_receipt"), role, datatype, required: true });
  for (const row of declarations.filter((row2) => row2.type === "routing.intent")) {
    if (!token(row.name) || named.has(row.name) || catalog2.some((candidate) => candidate.type === "goal.intent" && candidate.concept === row.name))
      throw Error("Invalid or conflicting intent name " + row.name);
    named.add(row.name);
    const id = row.id.$ref;
    intents.set(id, row);
    native2(id + "_intent", "goal.intent", { concept: row.name, description: row.description });
    native2(id + "_target", "kb.pattern", { concept: "intent-result", intent: row.name, input: variable("theme") });
    native2(id + "_want", "goal.want", { intent: ref4("role_" + id + "_intent"), order: 1, pattern: ref4("role_" + id + "_target") });
  }
  for (const row of declarations.filter((row2) => row2.type === "routing.effect")) {
    const intent = intents.get(row.intent.$ref), id = row.id.$ref;
    const tool3 = catalog2.find((native3) => native3.type === "tool.spec" && native3.name === row.tool);
    if (!intent || !tool3 || !["pure", "read"].includes(tool3.kind) || providers.has(row.tool) || !Number.isSafeInteger(row.cost) || row.cost < 1 || row.cost > 100)
      throw Error("Invalid or unsafe intent provider " + row.tool);
    const outcome = catalog2.find((native3) => native3.type === "tool.outcome" && native3.tool.$ref === tool3.id.$ref && native3.name === "ok");
    const mapper = bindings.find((binding3) => binding3.type === "binding.spec" && binding3.tool === row.tool);
    const ok = bindings.find((native3) => native3.type === "binding.outcome" && native3.binding.$ref === mapper?.id.$ref && native3.name === "ok");
    if (outcome?.action !== "continue" || !ok) throw Error("Provider has no complete native success: " + row.tool);
    providers.add(row.tool);
    tool3.cost = row.cost;
    const common = { concept: "intent-result", intent: intent.name, tool: row.tool, input: variable("input"), value: variable("value") };
    native2(id + "_claim", "kb.pattern", common);
    native2(id + "_provides", "tool.provide", { tool: tool3.id, pattern: ref4("role_" + id + "_claim") });
    native2(id + "_observe", "tool.observe", { outcome: outcome.id, pattern: ref4("role_" + id + "_claim"), required: true });
    const fact = ref4("role_" + id + "_fact");
    binding2(id + "_fact", "binding.fact", { outcome: ok.id, concept: "intent-result" });
    for (const [role, value] of [["intent", intent.name], ["tool", row.tool]])
      binding2(id + "_" + role, "binding.field", { fact, role, source: "literal", value });
    binding2(id + "_input", "binding.field", { fact, role: "input", source: "argument", name: "input" });
    binding2(id + "_value", "binding.field", { fact, role: "value", source: "result", path: "/value" });
    if (row.after) {
      const prior = declarations.find((candidate) => candidate.type === "routing.effect" && candidate.id.$ref === row.after.$ref);
      if (!prior || prior.id.$ref === id || prior.intent.$ref !== row.intent.$ref || !prior.fallback)
        throw Error("An alternate must name its own declared definitive-miss premise");
      native2(id + "_miss", "kb.pattern", {
        concept: "cognition-result",
        tool: prior.tool,
        input: variable("input"),
        status: "not-found",
        complete: false,
        usable: false
      });
      const lastNeed = catalog2.filter((native3) => native3.type === "tool.need" && native3.tool.$ref === tool3.id.$ref).reduce((last, native3) => Math.max(last, native3.order), 0);
      native2(id + "_precondition", "tool.need", { tool: tool3.id, order: lastNeed + 1, pattern: ref4("role_" + id + "_miss") });
    }
    if (row.fallback) {
      const miss = catalog2.find((native3) => native3.type === "tool.outcome" && native3.tool.$ref === tool3.id.$ref && native3.name === "not-found");
      if (miss?.action !== "stop" || miss.applied !== "none") throw Error("Only definite read misses can enable fallback");
      miss.action = "continue";
    }
  }
  const assigned = /* @__PURE__ */ new Set();
  for (const row of declarations.filter((row2) => row2.type === "routing.need")) {
    const intent = intents.get(row.intent.$ref);
    const tool3 = catalog2.find((native3) => native3.type === "tool.spec" && native3.name === row.tool);
    const key = row.tool + "/" + row.role;
    const port = tool3 && catalog2.find((native3) => native3.type === "tool.param" && native3.tool.$ref === tool3.id.$ref && native3.name === "evidence_" + row.role);
    const need = port && catalog2.filter((native3) => native3.type === "tool.need" && native3.tool.$ref === tool3.id.$ref).map((link) => catalog2.find((pattern) => pattern.id.$ref === link.pattern.$ref)).find((pattern) => pattern?.concept === "cognition-result" && pattern.value?.$var === port.variable.$var);
    if (!intent || !need || assigned.has(key) || !declarations.some((candidate) => candidate.type === "routing.effect" && candidate.intent.$ref === row.intent.$ref))
      throw Error("An intent prerequisite must bind a unique existing evidence port with declared producers");
    assigned.add(key);
    providers.add(row.tool);
    Object.assign(need, { concept: "intent-result", intent: intent.name });
    for (const field3 of ["tool", "status", "complete", "usable"]) delete need[field3];
  }
  const catalogText = serializeCircuit(catalog2), bindingText = serializeCircuit(bindings);
  const loaded = loadCatalog(catalogText);
  const byName = new Map(loaded.tools.map((tool3) => [tool3.name, tool3]));
  const checked = /* @__PURE__ */ new Set();
  const offered = new Set(loaded.tools.flatMap((tool3) => tool3.provides.map((pattern) => pattern.concept)));
  function checkProvider(tool3, path = /* @__PURE__ */ new Set()) {
    if (!tool3 || !["pure", "read"].includes(tool3.kind) || path.has(tool3.name))
      throw Error("An intent may reach only read-only registered providers");
    if (checked.has(tool3.name)) return;
    const ancestors = /* @__PURE__ */ new Set([...path, tool3.name]);
    for (const need of tool3.needs) {
      if (loaded.facts.get(need.concept)?.mode === "state" && !offered.has(need.concept)) continue;
      if (need.concept === "intent-result" && typeof need.intent === "string") {
        const alternatives = loaded.tools.filter((candidate) => candidate.provides.some((pattern) => pattern.concept === "intent-result" && pattern.intent === need.intent));
        if (!alternatives.length) throw Error("An intent prerequisite has no registered provider");
        for (const alternative of alternatives) checkProvider(alternative, ancestors);
        continue;
      }
      if (need.concept !== "cognition-result" || typeof need.tool !== "string")
        throw Error("An intent provider must name its complete read-only evidence prerequisites");
      checkProvider(byName.get(need.tool), ancestors);
    }
    checked.add(tool3.name);
  }
  for (const name of providers) checkProvider(byName.get(name));
  return { ...compiled, catalogText, bindingText };
}

// skills/agenda-routing/supplied.mjs
var initial = "knowledge.extract-selected-passage";
var focused = "knowledge.focus-selected-passage";
var selectedVerifier = "knowledge.verify-selected-passage";
var extractor = evidenceTools.find((tool3) => tool3.name === extractTool);
var verifier = evidenceTools.find((tool3) => tool3.name === verifyTool);
var invalid = (summary) => result({}, summary, { status: "invalid", epistemic: "summary" });
function selectedExtractor(name, method) {
  return {
    ...extractor,
    name,
    async run(input, context) {
      const selected = selectedReadingSource(context.readingSource, input.sourceId);
      if (!selected || typeof context.passageQA !== "function") return invalid("No immutable source passage is selected.");
      let definitive = false;
      const observed2 = await extractor.run(input, { ...context, passageQA: async () => {
        const reader = await context.passageQA();
        return { async answer(request, options) {
          if (typeof reader?.[method] !== "function") return null;
          const result2 = await reader[method](request, options);
          definitive = result2?.status === "abstained";
          return result2;
        } };
      } });
      if (observed2.status === "not-found" && (!definitive || selectedReadingSource(context.readingSource, input.sourceId) !== selected))
        return invalid("The selected passage or its extraction observation was unavailable.");
      return observed2;
    }
  };
}
var selectedPassageTools = [
  selectedExtractor(initial, "answer"),
  selectedExtractor(focused, "focusAnswer"),
  { ...verifier, name: selectedVerifier, dependencies: [
    { tool: searchTool, as: "retrieval" },
    { tool: initial, as: "proposal" }
  ] }
];
function selectedPassagePlan(plan3, sourceId) {
  if (plan3?.status !== "grounded" || plan3.tool !== verifyTool || !sourceId) return plan3;
  const { wires } = parseSop(plan3.requestText);
  const decoded = decodeValueReference(wires[0].theme, wires);
  const input = decoded.handled && unboxData(decoded.value);
  return input?.sourceId === sourceId ? { ...plan3, tool: selectedVerifier, requestText: cognitiveRequest(selectedVerifier, input) } : plan3;
}

// skills/reference-request/index.mjs
var overviewIntent = "answer.topic-overview";
var definitionIntent = "answer.source-backed-definition";
var query5 = "semantic-goal.query";
var task3 = "semantic-goal.task";
var info3 = "semantic-goal.info";
var clause3 = "syntax.clause";
var nominal3 = "syntax.nominal";
var relation2 = "syntax.relation";
var banned = /\b(?:if|unless|except|not|never|or|instead|latest|currently|today|my|our|your|his|her|their|he|him|she|they|it|them|this|that|these|those)\b|n['’]t\b/iu;
var list9 = (value) => value === void 0 ? [] : Array.isArray(value) ? value : [value];
var only8 = (wire, keys) => wire && Object.keys(wire).every((key) => ["id", "type", ...keys].includes(key));
var trimArticle = (text) => text.trim().replace(/^(?:the|an?)\s+/iu, "");
var words5 = (text) => text.normalize("NFKC").toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
var comparable = (text) => typeof text === "string" ? words5(trimArticle(text)).join(" ") : "";
var same = (actual, expected) => comparable(actual) !== "" && comparable(actual) === comparable(expected);
var syntaxSlots = {
  [clause3]: ["form", "verb", "auxiliary", "subject", "complement", "discourse"],
  [nominal3]: ["head", "dependent"],
  [relation2]: ["marker", "from", "to"]
};
function completeSyntax(text, syntax) {
  const selected = typeof syntax === "string" ? syntax : list9(syntax).length === 1 ? syntax[0] : null;
  if (typeof selected !== "string" || selected.length > 8192) return null;
  const { wires } = parseSop(selected);
  if (!wires.length || wires.length > 24 || wires.some((wire) => !syntaxSlots[wire.type] || !only8(wire, syntaxSlots[wire.type])))
    return null;
  const consumed = wires.flatMap((wire) => Object.entries(wire).flatMap(([key, value]) => ["type", "form"].includes(key) ? [] : list9(value).flatMap((term2) => typeof term2 === "string" ? words5(term2) : [])));
  if (words5(text).sort().join(" ") !== consumed.sort().join(" ")) return null;
  const byId = new Map(wires.map((wire) => [wire.id.$ref, wire]));
  if (byId.size !== wires.length) return null;
  const edges = wires.filter((wire) => wire.type === relation2), clauses = wires.filter((wire) => wire.type === clause3);
  const tops = clauses.filter((wire) => !edges.some((edge) => edge.to?.$ref === wire.id.$ref));
  if (tops.length !== 1 || !["imperative", "interrogative"].includes(tops[0].form)) return null;
  const root = tops[0];
  const nominalText = (ref6) => {
    const wire = byId.get(ref6?.$ref);
    return wire?.type === nominal3 && typeof wire.head === "string" ? trimArticle([...list9(wire.dependent), wire.head].join(" ")) : "";
  };
  const lexical = (ref6) => {
    const wire = byId.get(ref6?.$ref);
    return wire?.type === nominal3 && typeof wire.head === "string" && !wire.dependent ? comparable(wire.head) : "";
  };
  const subject = root.subject ? lexical(root.subject) : "";
  const auxiliary = root.auxiliary ? comparable(root.auxiliary) : "";
  if (root.form === "interrogative" && (subject !== "you" || !["do", "can", "could", "will", "would"].includes(auxiliary)) || root.form === "imperative" && (root.subject !== void 0 || root.auxiliary !== void 0) || root.discourse !== void 0 && !list9(root.discourse).every((term2) => comparable(term2) === "please")) return null;
  const used = /* @__PURE__ */ new Set([root.id.$ref]);
  if (root.subject) used.add(root.subject.$ref);
  return { root, clauses, edges, wires, byId, nominalText, lexical, used, surface: words5(text) };
}
function attachNominal(ref6, frame) {
  const name = frame.nominalText(ref6);
  if (!name || frame.used.has(ref6.$ref)) return "";
  frame.used.add(ref6.$ref);
  const edges = frame.edges.filter((edge) => edge.from?.$ref === ref6.$ref);
  if (!edges.length) return name;
  if (edges.length !== 1 || comparable(edges[0].marker) !== "of") return "";
  frame.used.add(edges[0].id.$ref);
  const qualifier = attachNominal(edges[0].to, frame);
  return qualifier ? name + " of " + qualifier : "";
}
function term(slot, byId, consumed) {
  if (typeof slot === "string" && !["asked", "user", "assistant"].includes(slot)) return slot;
  const wire = byId.get(slot?.$ref);
  if (!wire || consumed.has(wire.id.$ref) || ![query5, info3].includes(wire.type) || !only8(wire, ["concept", "property", "name"])) return "";
  const names = list9(wire.name), modifiers2 = list9(wire.property);
  if (names.length && (modifiers2.length || wire.concept !== void 0) || [...names, ...modifiers2].some((value) => typeof value !== "string")) return "";
  if (!names.length && typeof wire.concept !== "string") return "";
  consumed.add(wire.id.$ref);
  return names.length ? names.join(" ") : [...modifiers2, wire.concept].join(" ");
}
function followsMarker(surface, marker2, term2) {
  const phrase3 = words5(term2);
  return surface.some((word2, index) => word2 === marker2 && (phrase3.every((item, offset) => surface[index + offset + 1] === item) || ["the", "a", "an"].includes(surface[index + 1]) && phrase3.every((item, offset) => surface[index + offset + 2] === item)));
}
function overview(root, byId, frame, consumed) {
  if (frame.clauses.length !== 1 || root.agent !== "assistant") return null;
  const action = root.concept, roots = list9(frame.root.complement);
  let semanticTopic, scope, participants;
  if (action === "know" && root.type === query5 && only8(root, ["concept", "tense", "agent", "theme", "topic"]) && root.tense === "present" && root.theme === "asked" !== (root.topic === "asked")) {
    semanticTopic = term(root.theme === "asked" ? root.topic : root.theme, byId, consumed);
    scope = "about";
    participants = ["what"];
  } else if (action === "tell" && root.type === query5 && only8(root, ["concept", "agent", "theme", "recipient", "topic"]) && root.theme === "user" && [void 0, "user", "asked"].includes(root.recipient)) {
    semanticTopic = term(root.topic, byId, consumed);
    scope = "about";
    participants = root.recipient === "asked" ? ["what", "me"] : ["me"];
  } else if (action === "give" && root.type === task3 && only8(root, ["concept", "agent", "theme", "recipient"]) && root.recipient === "user") {
    const goal = byId.get(root.theme?.$ref);
    if (goal?.type !== task3 || goal.concept !== "overview" || !only8(goal, ["concept", "possessor"])) return null;
    consumed.add(goal.id.$ref);
    semanticTopic = term(goal.possessor, byId, consumed);
    scope = "of";
    participants = ["me", "overview"];
  } else return null;
  if (comparable(frame.root.verb) !== action || roots.length !== participants.length) return null;
  const origin = scope === "about" ? frame.root.id.$ref : roots.at(-1).$ref;
  const links = frame.edges.filter((edge) => edge.from?.$ref === origin);
  if (links.length !== 1 || comparable(links[0].marker) !== scope) return null;
  if (action === "know" && root.topic === "asked" && semanticTopic && frame.lexical(links[0].to) === "what" && same(frame.nominalText(roots[0]), semanticTopic) && followsMarker(frame.surface, scope, semanticTopic)) {
    frame.used.add(links[0].id.$ref);
    frame.used.add(links[0].to.$ref);
    return attachNominal(roots[0], frame);
  }
  if (roots.some((ref6, i) => comparable(frame.nominalText(ref6)) !== participants[i])) return null;
  roots.forEach((ref6) => frame.used.add(ref6.$ref));
  frame.used.add(links[0].id.$ref);
  return same(attachNominal(links[0].to, frame), semanticTopic) ? semanticTopic : null;
}
function embeddedDefinition(root, byId, frame, consumed) {
  if (frame.clauses.length !== 2 || root.agent !== "assistant" || !["know", "tell", "explain"].includes(root.concept) || ![task3, query5].includes(root.type) || !only8(root, ["concept", "agent", "theme", "recipient", "polarity", "tense"]) || root.polarity !== void 0 && (root.concept !== "know" || root.polarity !== "asked") || root.tense !== void 0 && root.tense !== "present" || ![void 0, "user"].includes(root.recipient) || comparable(frame.root.verb) !== root.concept) return null;
  const recipients = list9(frame.root.complement);
  if (recipients.length > 1 || recipients.some((ref6) => frame.lexical(ref6) !== "me") || root.recipient === "user" !== (recipients.length === 1)) return null;
  recipients.forEach((ref6) => frame.used.add(ref6.$ref));
  const edges = frame.edges.filter((edge) => edge.from?.$ref === frame.root.id.$ref);
  if (edges.length !== 1 || edges[0].marker !== void 0) return null;
  const inner = frame.byId.get(edges[0].to?.$ref);
  if (inner?.type !== clause3 || inner.form !== "declarative" || inner.auxiliary || inner.discourse) return null;
  frame.used.add(edges[0].id.$ref);
  frame.used.add(inner.id.$ref);
  const predicate = comparable(inner.verb), operands = [inner.subject, ...list9(inner.complement)].filter(Boolean);
  let lexicalTerm, targetNominal;
  if (["is", "are"].includes(predicate)) {
    if (operands.length !== 2 || operands.filter((ref6) => frame.lexical(ref6) === "what").length !== 1) return null;
    const target = operands.find((ref6) => frame.lexical(ref6) !== "what");
    targetNominal = frame.byId.get(target.$ref);
    if (list9(targetNominal?.dependent).some((value) => ["a", "an", "the"].includes(comparable(value))))
      frame.partOfSpeech = "noun";
    frame.used.add(operands.find((ref6) => frame.lexical(ref6) === "what").$ref);
    lexicalTerm = attachNominal(target, frame);
  } else if (predicate === "means") {
    const subject = frame.byId.get(inner.subject?.$ref);
    if (subject?.type !== nominal3) return null;
    const embedded = list9(subject.dependent).filter((value) => comparable(value) === "what");
    const requested2 = list9(inner.complement);
    if (embedded.length === 1 && !requested2.length) {
      lexicalTerm = [...list9(subject.dependent).filter((v) => comparable(v) !== "what"), subject.head].join(" ");
    } else if (!embedded.length && requested2.length === 1 && frame.lexical(requested2[0]) === "what") {
      frame.used.add(requested2[0].$ref);
      lexicalTerm = frame.nominalText(inner.subject);
    } else return null;
    frame.used.add(subject.id.$ref);
  } else return null;
  let semanticTerm = term(root.theme, byId, consumed);
  if (!semanticTerm && predicate === "is" && targetNominal?.type === nominal3 && list9(targetNominal.dependent).length === 1 && ["a", "an"].includes(comparable(list9(targetNominal.dependent)[0]))) {
    const shortened = byId.get(root.theme?.$ref), head = comparable(targetNominal.head);
    if (shortened?.type === query5 && only8(shortened, ["concept", "quantity"]) && shortened.quantity === "several" && typeof shortened.concept === "string" && /^[\p{L}]+s$/u.test(head) && head === comparable(shortened.concept) + "s") {
      consumed.add(shortened.id.$ref);
      semanticTerm = lexicalTerm;
      frame.semanticMismatch = {
        semanticConcept: shortened.concept,
        semanticQuantity: "several",
        surfaceTerm: lexicalTerm,
        surfaceNumber: "singular"
      };
    }
  }
  if (!semanticTerm && predicate === "means") {
    const innerGoal = byId.get(root.theme?.$ref);
    if (innerGoal?.type !== query5) return null;
    if (innerGoal.concept === "mean" && innerGoal.theme === "asked" && only8(innerGoal, ["concept", "theme", "agent", "tense"]) && [void 0, "present"].includes(innerGoal.tense)) {
      consumed.add(innerGoal.id.$ref);
      semanticTerm = term(innerGoal.agent, byId, consumed);
    } else if (only8(innerGoal, ["concept", "property"])) {
      const marker2 = byId.get(innerGoal.property?.$ref);
      if (marker2?.type === query5 && marker2.concept === "mean" && only8(marker2, ["concept", "tense"]) && [void 0, "present"].includes(marker2.tense)) {
        consumed.add(innerGoal.id.$ref);
        consumed.add(marker2.id.$ref);
        semanticTerm = innerGoal.concept;
      }
    }
  }
  return same(lexicalTerm, semanticTerm) ? lexicalTerm : null;
}
function explicitMeaning(root, byId, consumed) {
  if (root.concept === "know" && root.type === query5 && root.agent === "assistant" && root.tense === "present" && root.theme === "asked" && only8(root, ["concept", "tense", "agent", "theme", "topic"]))
    return { topic: term(root.topic, byId, consumed), definition: false };
  if (root.concept === "tell" && root.type === query5 && root.agent === "assistant" && root.theme === "user" && [void 0, "user", "asked"].includes(root.recipient) && only8(root, ["concept", "agent", "theme", "recipient", "topic"]))
    return { topic: term(root.topic, byId, consumed), definition: false };
  if (root.concept === "give" && root.type === task3 && root.agent === "assistant" && root.recipient === "user" && only8(root, ["concept", "agent", "theme", "recipient"])) {
    const requested2 = byId.get(root.theme?.$ref);
    if (requested2?.type === task3 && requested2.concept === "overview" && only8(requested2, ["concept", "possessor"])) {
      consumed.add(requested2.id.$ref);
      return { topic: term(requested2.possessor, byId, consumed), definition: false };
    }
  }
  if (root.concept === "define" && root.type === task3 && root.agent === "assistant" && only8(root, ["concept", "agent", "theme"]))
    return { topic: term(root.theme, byId, consumed), definition: true };
  if (root.concept === "mean" && root.type === query5 && root.theme === "asked" && [void 0, "present"].includes(root.tense) && only8(root, ["concept", "tense", "agent", "theme"]))
    return { topic: term(root.agent, byId, consumed), definition: true };
  return null;
}
function plan2(sop, topic, definition, projection, availableIntents, partOfSpeech) {
  if (!topic || topic.length > 100 || !words5(topic).length || words5(topic).length > 12 || banned.test(topic)) return null;
  const intent = definition ? definitionIntent : overviewIntent;
  if (!availableIntents?.has(intent)) return null;
  return {
    status: "grounded",
    reference: true,
    intent,
    requestText: cognitiveRequest(intent, definition ? { word: topic, ...partOfSpeech && { partOfSpeech } } : { topic }),
    evidence: { originalSemanticGoal: sop, projection, topic }
  };
}
function lowerReferenceRequest(sop, { text, syntax, wholeQuestion, sourceId, allowSyntax = true, availableIntents } = {}) {
  if (!wholeQuestion || sourceId !== void 0 || typeof text !== "string" || text.length > 500 || !/^[^.!?;\r\n]+[.!?]?$/u.test(text.trim()) || banned.test(text) || typeof sop !== "string" || sop.length > 8192)
    return null;
  const checked = checkSemanticGoal(sop);
  if (!checked.ok) return null;
  try {
    const { wires } = parseSop(sop), root = wires[0], byId = new Map(wires.map((wire) => [wire.id.$ref, wire]));
    const consumed = /* @__PURE__ */ new Set([root.id.$ref]);
    const explicit = explicitMeaning(root, byId, consumed);
    if (explicit && consumed.size === wires.length)
      return plan2(sop, explicit.topic, explicit.definition, "semantic", availableIntents);
    if (!allowSyntax) return null;
    const frame = completeSyntax(text, syntax), used = /* @__PURE__ */ new Set([root.id.$ref]);
    if (!frame) return null;
    const definition = frame.clauses.length === 2;
    const topic = (definition ? embeddedDefinition : overview)(root, byId, frame, used);
    if (used.size !== wires.length || frame.used.size !== frame.wires.length) return null;
    const projected = plan2(sop, topic, definition, "syntax-assisted", availableIntents, frame.partOfSpeech);
    return projected && frame.semanticMismatch ? { ...projected, evidence: {
      ...projected.evidence,
      semanticMismatch: frame.semanticMismatch
    } } : projected;
  } catch {
    return null;
  }
}

// skills/reference-request/tools.mjs
var overviewTool = "knowledge.lookup-topic-overview";
var overviewDictionary = "knowledge.lookup-topic-senses";
var dictionaryProvider = "knowledge.lookup-reference-senses";
var articleProvider = "knowledge.lookup-term-explanation";
var dictionary = lexicalTools.find((tool3) => tool3.name === "dictionary.define");
var plain = (value) => typeof value === "string" && value.trim().length > 0;
var validTerm = (value) => plain(value) && value.length <= 100 && /^[\p{L}\p{N}\p{M}][\p{L}\p{N}\p{M} ’'(),-]*$/u.test(value);
var stems = (title) => /^(.*?)\s+\(([^()]+)\)$/u.exec(title);
var parser = new Intl.Segmenter("en", { granularity: "sentence" });
var unavailable = (summary, status2 = "not-found", value = {}) => result(value, summary, { status: status2, epistemic: "summary" });
function excerpt(passage) {
  const sentences = [...parser.segment(passage.text)].filter((row) => row.segment.trim());
  const first = sentences[0];
  if (!first || first.segment.trim().length > 330) return null;
  const end = sentences[1] && sentences[1].index + sentences[1].segment.length - first.index <= 250 ? sentences[1].index + sentences[1].segment.length : first.index + first.segment.length;
  return {
    id: passage.id,
    title: passage.title,
    url: passage.url,
    source: passage.source,
    text: passage.text,
    start: first.index,
    end,
    ...passage.license && { license: passage.license },
    ...passage.licenseUrl && { licenseUrl: passage.licenseUrl },
    ...typeof passage.contributorsUrl === "string" && passage.contributorsUrl.startsWith("https://") && { contributorsUrl: passage.contributorsUrl },
    ...passage.sourceRevision && { sourceRevision: passage.sourceRevision }
  };
}
function usable(passage) {
  return plain(passage?.id) && plain(passage.title) && plain(passage.text) && passage.text.length <= 12e3 && plain(passage.source) && plain(passage.url) && passage.url.startsWith("https://") && excerpt(passage);
}
async function search(topic, { passageSearch, signal }) {
  if (typeof passageSearch !== "function") return [];
  const index = await passageSearch();
  signal?.throwIfAborted();
  const page = await index.search(topic, { limit: 16, maxShards: 32, maxBytes: 12e6, signal });
  signal?.throwIfAborted();
  return [...new Map((page?.passages ?? []).filter(usable).map((row) => [row.id, row])).values()];
}
function exact(term2, passages) {
  const key = comparable(term2);
  return passages.filter((passage) => comparable(passage.title) === key);
}
function observed(title, citations, summary) {
  return result({ title, citations }, summary, { epistemic: "observed", evidence: citations });
}
function quoted(citation) {
  return citation.text.slice(citation.start, citation.end).trim();
}
function lead(citation) {
  return parser.segment(quoted(citation))[Symbol.iterator]().next().value.segment.trim();
}
function brief(citation) {
  const content = lead(citation);
  return content.length <= 100 ? content : content.slice(0, 100).replace(/\s+\S*$/u, "") + "\u2026";
}
function relatedTitle(title, topic) {
  const wanted = comparable(topic);
  return wanted && (" " + comparable(title) + " ").includes(" " + wanted + " ");
}
function bindingChoices(topic, passages, related = false) {
  return passages.slice(0, 6).map((row) => {
    const qualifiers = stems(row.title);
    const terms2 = [row.title, ...qualifiers ? [qualifiers[2]] : []];
    return { label: row.title + " \u2014 " + brief(excerpt(row)), terms: terms2, plan: {
      status: "grounded",
      reference: true,
      intent: overviewIntent,
      requestText: cognitiveRequest(overviewIntent, { topic, selectedTitle: row.title, selectedId: row.id, ...related && { related: true } }),
      evidence: { selectedSource: row.id }
    } };
  });
}
function aliasExpansion(alias, passages) {
  return passages.filter((passage) => {
    const prefix2 = /^([^()]{2,100})\(([^()]{1,100})\)/u.exec(passage.text.trim());
    if (!prefix2 || comparable(prefix2[1]) !== comparable(passage.title)) return false;
    const text = prefix2[2], options = text.match(/[\p{L}\p{N}]+/gu) ?? [];
    return !/\b(?:not|never|except|unrelated|rather|mistakenly|incorrectly)\b/iu.test(text) && (options.length === 1 || /\b(?:shortened|abbreviated|known|called)\b/iu.test(text)) && options.includes(alias) && comparable(passage.title).split(" ").map((word2) => word2[0]).join("").toUpperCase() === alias;
  });
}
var referenceRequestTools = [
  {
    name: overviewTool,
    kind: "read",
    family: "knowledge",
    description: "Find directly named public articles or disambiguate a topic using sourced candidates.",
    inputFields: [field("topic", "string"), field("selectedTitle", "string", false), field("selectedId", "string", false), field("related", "boolean", false)],
    async run(input, context) {
      if (!validTerm(input?.topic) || Boolean(input.selectedTitle) !== Boolean(input.selectedId) || input.selectedTitle && !validTerm(input.selectedTitle) || input.related && !input.selectedTitle)
        return unavailable("A complete public topic is required.", "invalid");
      const key = comparable(input.topic);
      if (input.selectedTitle && !(input.related ? relatedTitle(input.selectedTitle, input.topic) : [comparable(input.selectedTitle), comparable(stems(input.selectedTitle)?.[1])].includes(key)))
        return unavailable("That article is outside the requested topic.", "invalid");
      if (typeof context.passageSearch !== "function")
        return unavailable("The public article index is unavailable for \u201C" + input.topic + "\u201D.", "invalid");
      const candidates = await search(input.selectedTitle ?? input.topic, context);
      const matched = input.selectedTitle ? exact(input.selectedTitle, candidates).filter((row) => row.id === input.selectedId) : candidates.filter((row) => comparable(row.title) === key || comparable(stems(row.title)?.[1]) === key).filter((row) => comparable(stems(row.title)?.[2]) !== "disambiguation");
      if (!matched.length) {
        if (!input.selectedTitle) {
          const related = candidates.filter((row) => validTerm(row.title) && relatedTitle(row.title, input.topic) && comparable(stems(row.title)?.[2]) !== "disambiguation").slice(0, 6);
          if (related.length > 1) {
            const question = "I found no direct title for \u201C" + input.topic + "\u201D. Which related article would you like?";
            return unavailable(question, "invalid", {
              question,
              disposition: "related-choices",
              choices: bindingChoices(input.topic, related, true),
              citations: related.map(excerpt)
            });
          }
          if (related.length === 1) {
            const citation2 = excerpt(related[0]);
            return result(
              { topic: input.topic, missing: ["direct-topic"], citations: [citation2] },
              "I found no direct title for \u201C" + input.topic + "\u201D. A related article is " + citation2.title + " \u2014 " + quoted(citation2),
              { status: "partial", epistemic: "summary", evidence: [citation2] }
            );
          }
        }
        if (input.selectedTitle) return unavailable("I could not verify the selected article.", "invalid");
        return unavailable("The public article search found no direct or related title for \u201C" + input.topic + "\u201D.");
      }
      if (matched.length > 1) {
        const choices = bindingChoices(input.topic, matched);
        return unavailable(
          "Which \u201C" + input.topic + "\u201D did you mean?",
          "invalid",
          { question: "Which \u201C" + input.topic + "\u201D did you mean?", choices, citations: matched.slice(0, 6).map(excerpt) }
        );
      }
      const citation = excerpt(matched[0]);
      return observed(citation.title, [citation], citation.title + " \u2014 " + quoted(citation));
    }
  },
  {
    ...dictionary,
    name: overviewDictionary,
    description: "Look up the exact topic in the English dictionary after an article search miss.",
    inputFields: [field("topic", "string")],
    async run(input, context) {
      if (!validTerm(input?.topic) || input.selectedTitle || input.selectedId || input.related)
        return unavailable("A complete unselected topic is required.", "invalid");
      const lookup2 = await dictionary.run({ word: input.topic }, context);
      if (lookup2.status === "not-found")
        return unavailable("I found no article in the public article search and no exact English dictionary entry for \u201C" + input.topic + "\u201D.");
      return lookup2;
    }
  },
  { ...dictionary, name: dictionaryProvider },
  {
    name: articleProvider,
    kind: "read",
    family: "knowledge",
    description: "Find an exact public term article or an independently documented expansion of an abbreviated modifier.",
    inputFields: [field("word", "string"), field("partOfSpeech", "string", false)],
    async run(input, context) {
      const word2 = input?.word;
      if (!validTerm(word2) || input.partOfSpeech && input.partOfSpeech !== "noun")
        return unavailable("An identified noun or noun phrase is required.", "invalid");
      const articles = exact(word2, await search(word2, context));
      if (articles.length === 1) {
        const citation = excerpt(articles[0]);
        return observed(word2, [citation], citation.title + " \u2014 " + quoted(citation));
      }
      const parts = word2.split(/\s+/u);
      const head = parts.at(-1), modifier = parts.slice(0, -1).join(" ");
      if (!modifier || parts.length > 6 || !parts.every((part2) => /^[\p{L}][\p{L}\p{M}'’-]*$/u.test(part2)))
        return unavailable("I found neither a dictionary sense nor a directly named public article for \u201C" + word2 + "\u201D.");
      const alias = /^[A-Z]{2,6}$/u.test(modifier) ? modifier : null;
      const [alternatives, heads] = await Promise.all([alias ? search(alias, context) : [], search(head, context)]);
      const expansions = alias ? aliasExpansion(alias, alternatives) : [], exactHeads = exact(head, heads);
      const expansion = expansions.length === 1 ? excerpt(expansions[0]) : null;
      const noun = exactHeads.length === 1 ? excerpt(exactHeads[0]) : null;
      const citations = [expansion, noun].filter(Boolean);
      if (expansion && noun) {
        const composition = expansion.title.toLowerCase() + " " + head;
        return result(
          { word: word2, composition, disposition: "source-supported-composition", citations },
          "The sources support reading \u201C" + word2 + "\u201D as \u201C" + composition + "\u201D.\n" + lead(expansion) + "\n" + lead(noun),
          { epistemic: "summary", evidence: citations }
        );
      }
      if (!citations.length) return unavailable("I found neither an exact definition nor a verified component of \u201C" + word2 + "\u201D.");
      const missing = [...!expansion ? ["modifier"] : [], ...!noun ? ["head"] : [], "whole-term"];
      const detail = expansion ? "One source spells out \u201C" + alias + "\u201D as \u201C" + expansion.title + "\u201D. " + lead(expansion) : "I found a source for \u201C" + head + "\u201D. " + lead(noun);
      const limit = !expansion && expansions.length > 1 ? "The sources give several expansions of \u201C" + modifier + "\u201D, so the modifier remains unresolved." : !expansion ? "I could not verify the modifier \u201C" + modifier + "\u201D in this phrase." : "I could not verify what \u201C" + head + "\u201D refers to in this expression.";
      return result(
        { word: word2, missing, citations },
        detail + " " + limit,
        { status: "partial", epistemic: "summary", evidence: citations }
      );
    }
  }
];

// skills/relational-proof/trace.mjs
var isDeepStrictEqual = (left, right) => stableKey(left) === stableKey(right);
var box = (value) => value && Object.hasOwn(value, "$data") ? value.$data : value;
var catalog = "knowledge.lookup-world-catalog";
var native = ["knowledge.relational.first", "knowledge.relational.finish"];
var relationalRead = "knowledge.relational.read";
var relationalFinish = "knowledge.relational.finish";
var identity2 = (call) => typeof call?.operation === "string" && call.operation && call.handler === call.tool ? call.tool : void 0;
var hasCitations = (rows2) => Array.isArray(rows2) && rows2.length && rows2.every((row) => typeof row?.url === "string" && row.url.startsWith("https://"));
function receipt(trace, call) {
  const fact = trace.attempts?.find((row) => row.concept === "cognition-result" && row.polarity === "positive" && row.tool === call.tool && row.status === "ok" && row.complete === true && isDeepStrictEqual(box(row.input), call.args.input));
  return fact && box(fact.value);
}
function witnessedTerminal(trace, call, value) {
  const observation = trace.observation;
  return trace.status === "solved" && observation?.status === "ok" && observation.complete === true && observation.tool === call.tool && isDeepStrictEqual(observation.input, call.args.input) && isDeepStrictEqual(observation.value, value);
}
function readNestedTrace(trace) {
  const { calls } = trace;
  const rendered = identity2(calls.at(-1)) === relationalFinish;
  const reads = rendered ? calls.slice(0, -1) : calls;
  const render = rendered ? calls.at(-1) : null;
  const attrs = reads[0]?.args?.input?.attributes;
  const steps = [];
  let previous;
  let bound3 = Array.isArray(attrs) && attrs.length >= 2 && attrs.length <= 4;
  for (const [i, call] of reads.entries()) {
    const value2 = receipt(trace, call);
    const citations = value2?.path?.[i]?.citations;
    bound3 = bound3 && identity2(call) === relationalRead && (!i || isDeepStrictEqual(call.args.input, previous)) && call.args?.attribute === attrs[i] && i + 1 === value2?.path?.length && hasCitations(citations);
    steps.push({ calls: [call], input: call.args?.input, citations });
    previous = value2;
  }
  const value = render && receipt(trace, render);
  const complete = Boolean(bound3 && reads.length === attrs.length && render && value && new Set(calls.map((call) => call.operation)).size === calls.length && isDeepStrictEqual(previous, render.args.input) && isDeepStrictEqual(value.values, previous.values) && isDeepStrictEqual(value.citations, steps.flatMap((step) => step.citations)) && witnessedTerminal(trace, render, value));
  return { format: "native", calls, steps, complete, values: value?.values };
}
function readRelationalTrace(trace) {
  if (Array.isArray(trace?.steps)) {
    const calls2 = trace.steps.flatMap((step) => step.calls ?? []);
    const complete = trace.status === "proved" && trace.steps.length >= 2 && trace.steps.length <= 4 && trace.steps.every((step) => step.calls?.length === 1 && identity2(step.calls[0]) === catalog && isDeepStrictEqual(step.calls[0].args.input, step.input) && hasCitations(step.citations));
    return { format: "cursor", calls: calls2, complete, steps: trace.steps, values: trace.values };
  }
  const calls = trace?.calls;
  if (!Array.isArray(calls)) return null;
  if (identity2(calls[0]) === relationalRead) return readNestedTrace(trace);
  if (!native.includes(identity2(calls[0]))) return null;
  const link = receipt(trace, calls[0]);
  const terminal = calls[1] && receipt(trace, calls[1]);
  const matched = trace.status === "solved" && calls.length === 2 && calls.every((call, i) => identity2(call) === native[i]) && link?.entity && link.type && isDeepStrictEqual(calls[0].args.input, calls[1].args.input) && isDeepStrictEqual(calls[1].args.evidence_link, link) && terminal && witnessedTerminal(trace, calls[1], terminal);
  const first = Array.isArray(link?.citations) ? link.citations : [];
  const all = Array.isArray(terminal?.citations) ? terminal.citations : [];
  const second = isDeepStrictEqual(all.slice(0, first.length), first) ? all.slice(first.length) : [];
  const steps = calls.map((call, i) => ({ calls: [call], input: call.args?.input, citations: i === 0 ? first : second }));
  return { format: "native", calls, steps, complete: Boolean(matched && hasCitations(first) && hasCitations(second) && Array.isArray(terminal.values) && terminal.values.length), values: terminal?.values };
}

// skills/agenda-routing/reference.mjs
var stepFact = "relational-observation";
var unrepresentedPolarity = /(?:\b(?:not|never)\b|n['’]t\b)/iu;
var standaloneFields = [field("sop", "string"), field("text", "string"), field("syntax", "string")];
var stop3 = (reason, status2 = "not-found") => result({ reason }, "The source chain is unresolved.", { status: status2, epistemic: "summary" });
var lookup = worldCatalogTools[0].run;
var chainBytes = 96e3;
var chainMs = 1500;
async function chainRead(context, deadline, read) {
  const remaining = Math.ceil(deadline - performance.now());
  if (remaining <= 0) return void 0;
  const timeout = AbortSignal.timeout(remaining);
  const signal = context.signal ? AbortSignal.any([context.signal, timeout]) : timeout;
  try {
    const observed2 = await read({ ...context, signal });
    return timeout.aborted || performance.now() >= deadline ? void 0 : observed2;
  } catch (error) {
    if (timeout.aborted && !context.signal?.aborted) return void 0;
    throw error;
  }
}
var validBytes = (value, limit) => Number.isSafeInteger(value) && value >= 0 && value <= limit;
var worldIntentTool = {
  name: "knowledge.resolve-catalog-property",
  kind: "read",
  family: "knowledge",
  description: "Resolve one standalone property in the typed world catalog.",
  inputFields: [...standaloneFields, field("catalogChoice", "string", false)],
  async run(input, context) {
    const { worldCatalog, signal, catalogFacts } = context;
    const fromIndexedSource = await catalogFacts?.read(input, { signal });
    if (fromIndexedSource) return fromIndexedSource;
    if (input.catalogChoice !== void 0) return stop3("unresolved-catalog-choice", "invalid");
    if (!worldCatalog?.lookup) return stop3("catalog-unavailable", "invalid");
    let observed2;
    const plan3 = await groundWorldCatalogFact(input.sop, {
      text: input.text,
      syntax: [input.syntax],
      signal,
      store: { async lookup(selector2, options) {
        return observed2 = await worldCatalog.lookup(selector2, { maxBytes: 4e4, ...options });
      } }
    });
    if (plan3.status === "needs_input")
      return result(
        { reason: "ambiguous", question: plan3.question, ...plan3.choices && { choices: plan3.choices } },
        plan3.question,
        { status: "invalid", epistemic: "summary" }
      );
    if (plan3.status !== "grounded")
      return observed2 && !["not-found", "ok"].includes(observed2.status) ? stop3(observed2.status, "invalid") : stop3("catalog-property-not-found");
    const shown = [...new Set(observed2.values.map((row) => row.value))].join(", ");
    return result(observed2, "The catalog records " + shown + " for " + observed2.entity.name + " (" + observed2.attribute.replaceAll("_", " ") + ").", { epistemic: "observed", evidence: observed2.citations });
  }
};
var chainFields = [field("entity", "string"), field("attributes", "Strings")];
var ref5 = (id) => ({ $ref: id });
var chainSeed = (input) => input && validPart(input.entity) && Array.isArray(input.attributes) && input.attributes.length >= 2 && input.attributes.length <= maxHops && input.attributes.every(validPart);
var traceFields = (input) => input.path ?? [];
var sourceRows = (path) => path.flatMap((row) => row.citations);
var failChain = (reason, path, summary = "The source chain is unresolved.", data = {}) => {
  const citations = sourceRows(path);
  return result({ ...data, reason, citations, ...path.length && { verifiedStep: path.at(-1) } }, summary, { status: "not-found", epistemic: "summary", evidence: citations });
};
function certifiedPath(path) {
  return Array.isArray(path) && path.every((step) => step && typeof step.key === "string" && Array.isArray(step.citations) && step.citations.length && step.citations.every((row) => row?.id && typeof row.url === "string" && row.url.startsWith("https://"))) && new Set(path.map((step) => step.key)).size === path.length;
}
function relationalRequest(input) {
  const writer = createValueWriter("relational");
  let source3 = writer.lower("source", input);
  const queries = input.attributes.map((attribute, i) => {
    const id = ref5("hop_" + (i + 1));
    const query6 = { id, type: "semantic-goal.query", concept: stepFact, possessor: source3, property: writer.lower("property", attribute) };
    source3 = id;
    return query6;
  });
  return emitSemantic([{
    id: ref5("task"),
    type: "semantic-goal.task",
    concept: "answer.composed-property",
    agent: "assistant",
    theme: source3
  }, ...queries.reverse(), ...writer.wires]);
}
var relationalIntentTools = [
  {
    name: relationalRead,
    nativeParameters: true,
    kind: "read",
    family: "knowledge",
    description: "Read one catalog property and bind its next typed entity.",
    inputFields: chainFields,
    async run(input, context) {
      const attribute = context.parameters?.attribute;
      const path = traceFields(input), index = path.length;
      const deadline = index ? input.deadline : performance.now() + chainMs;
      let bytes = index ? input.bytes : 0;
      if (!chainSeed(input) || !certifiedPath(path) || index >= input.attributes.length || attribute !== input.attributes[index] || index && (!Number.isFinite(deadline) || typeof input.type !== "string") || !validBytes(bytes, chainBytes)) return stop3("invalid-chain-state", "invalid");
      if (bytes === chainBytes) return failChain("budget", path);
      const found = await chainRead(context, deadline, (within) => lookup({
        entity: input.entity,
        attribute,
        ...index && { type: input.type },
        maxBytes: chainBytes - bytes
      }, within));
      if (!found) return failChain("budget", path);
      if (found.status !== "ok") return failChain(found.value?.reason, path, found.summary, found.value);
      const fact = inspectRelationalFact(found.value, index ? input.type : void 0);
      if (!fact) return failChain("uncited-or-mismatched-observation", path);
      if (!validBytes(found.value.bytes, chainBytes - bytes)) return failChain("budget", path);
      if (path.some((step) => step.key === fact.key)) return failChain("cyclic", path);
      bytes += found.value.bytes;
      const nextPath = [...path, {
        key: fact.key,
        input: { entity: input.entity, attribute },
        values: fact.values,
        citations: fact.citations
      }];
      const citations = sourceRows(nextPath);
      const state = { ...input, path: nextPath, bytes, deadline };
      if (nextPath.length === input.attributes.length)
        return result(
          { ...state, values: fact.values },
          "Observed the terminal catalog property.",
          { epistemic: "observed", evidence: citations }
        );
      const { entity, targets, reason } = relationalTarget(found.value, fact.values);
      if (reason) return failChain(reason, nextPath);
      let type = targets[0];
      if (targets.length > 1) {
        if (bytes === chainBytes) return failChain("budget", nextPath);
        if (!context.worldCatalog?.find) return failChain("unresolved-target-type", nextPath);
        const discovered = await chainRead(context, deadline, (within) => within.worldCatalog.find(
          entity,
          { limit: 64, signal: within.signal, maxBytes: chainBytes - bytes }
        ));
        if (!validBytes(discovered?.bytes, chainBytes - bytes)) return failChain("budget", nextPath);
        bytes += discovered.bytes;
        type = resolvedRelationalType({ ...discovered, candidates: discovered.candidates?.filter((row) => targets.includes(row.type)) }, targets);
        if (!type) return failChain(discovered.status === "budget" ? "budget" : "unresolved-target-type", nextPath);
      }
      return result(
        { ...state, entity, type, bytes },
        "Observed one catalog-linked entity with its declared type.",
        { epistemic: "observed", evidence: citations }
      );
    }
  },
  {
    name: relationalFinish,
    kind: "pure",
    family: "knowledge",
    description: "Verify and render the terminal fact of an observed source chain.",
    inputFields: chainFields,
    async run(input) {
      const path = traceFields(input);
      if (!chainSeed(input) || path.length !== input.attributes.length || !certifiedPath(path) || !Array.isArray(input.values) || !input.values.length) return stop3("missing-observed-binding", "invalid");
      const citations = sourceRows(path);
      if (!Number.isFinite(input.deadline) || performance.now() >= input.deadline) return failChain("budget", path);
      return result(
        { values: input.values, citations, hopCitations: path.map((step) => step.citations) },
        "The cited records give " + input.values.join(", ") + ".",
        { epistemic: "observed", evidence: citations }
      );
    }
  }
];
function lowerRelationalIntent(sop, { text, syntax, wholeQuestion, syntaxAssist = true } = {}) {
  if (!wholeQuestion || typeof text === "string" && unrepresentedPolarity.test(text)) return null;
  const semantic = groundRelationalSemantic(sop);
  const possession = semantic.evidence?.projection === "semantic-possession" && typeof text === "string";
  const projected = semantic.status === "grounded" && !possession ? semantic : syntax && (syntaxAssist || possession) ? groundRelationalProof(sop, { text, syntax }) : null;
  return projected?.status === "grounded" ? { requestText: relationalRequest(projected.input), evidence: projected.evidence } : null;
}
function lowerReferenceIntent(sop, { text, syntax, wholeQuestion, allowPassage = false, syntaxAssist = true } = {}) {
  const relational = lowerRelationalIntent(sop, { text, syntax, wholeQuestion, syntaxAssist });
  if (relational) return relational.requestText;
  if (!wholeQuestion || typeof sop !== "string" || sop.length > 8192 || !checkSemanticGoal(sop).ok || typeof text !== "string") return null;
  const single = Array.isArray(syntax) && syntax.length === 1 ? syntax[0] : syntax;
  if (typeof single !== "string") return null;
  if (!allowPassage && !readFactualQuery(sop) || !publicQuestion({ sop, text, syntax: single })) return null;
  return cognitiveRequest("answer.source-question", { sop, text, syntax: single });
}
var factualAdapter = {
  ...factualTools[0],
  name: "knowledge.intent.lookup-fact",
  async run(input, context) {
    if (!readFactualQuery(input?.sop)) return stop3("no-factual-projection");
    const observed2 = await factualTools[0].run(input, context);
    return observed2.status === "not-found" && observed2.value?.reason === "ambiguous" ? { ...observed2, status: "invalid" } : observed2;
  }
};
var passageAdapter = {
  ...evidenceTools.find((tool3) => tool3.name === verifyTool),
  name: "knowledge.intent.verify-passage-answer"
};
function declareRelationalObservation(compiled) {
  const catalog2 = parseSop(compiled.catalogText).wires, bindings = parseSop(compiled.bindingText).wires;
  const row = (destination, id, type, fields6) => destination.push({ id: ref5("relational_" + id), type, ...fields6 });
  const native2 = (id, type, fields6) => row(catalog2, id, type, fields6);
  const binding2 = (id, type, fields6) => row(bindings, id, type, fields6);
  const variable2 = ($var) => ({ $var });
  const provider = catalog2.find((wire) => wire.type === "tool.spec" && wire.name === relationalRead);
  const terminal = catalog2.find((wire) => wire.type === "tool.spec" && wire.name === relationalFinish);
  const outcome = catalog2.find((wire) => wire.type === "tool.outcome" && wire.tool.$ref === provider.id.$ref && wire.name === "ok");
  const mapper = bindings.find((wire) => wire.type === "binding.spec" && wire.tool === relationalRead);
  const ok = bindings.find((wire) => wire.type === "binding.outcome" && wire.binding.$ref === mapper.id.$ref && wire.name === "ok");
  const fact = ref5("relational_receipt");
  native2("receipt", "fact.spec", { concept: stepFact, mode: "receipt" });
  for (const [role, datatype] of [["possessor", "Record"], ["property", "string"], ["theme", "Record"]])
    native2("slot_" + role, "fact.slot", { fact, role, datatype, required: true });
  native2("value", "query.binding", { concept: stepFact, role: "theme" });
  native2("attribute", "tool.param", { tool: provider.id, name: "attribute", variable: variable2("attribute"), datatype: "string", required: true });
  const pattern = ref5("relational_observed");
  native2("observed", "kb.pattern", { concept: stepFact, possessor: variable2("input"), property: variable2("attribute"), theme: variable2("value") });
  native2("provide", "tool.provide", { tool: provider.id, pattern });
  native2("observe", "tool.observe", { outcome: outcome.id, pattern, required: true });
  native2("terminal_pattern", "kb.pattern", { concept: stepFact, theme: variable2("input") });
  native2("terminal_need", "tool.need", { tool: terminal.id, order: 1, pattern: ref5("relational_terminal_pattern") });
  const mapped = ref5("relational_mapped");
  binding2("mapped", "binding.fact", { outcome: ok.id, concept: stepFact });
  for (const [role, name] of [["possessor", "input"], ["property", "attribute"]])
    binding2("bind_" + role, "binding.field", { fact: mapped, role, source: "argument", name });
  binding2("bind_theme", "binding.field", { fact: mapped, role: "theme", source: "result", path: "/value" });
  return { ...compiled, catalogText: serializeCircuit(catalog2), bindingText: serializeCircuit(bindings) };
}
function prepareReferenceIntents(definitions, source3, base) {
  const declarations = parseSop(source3).wires;
  const effects = declarations.filter((row) => row.type === "routing.effect");
  const providers = referenceRequestTools.filter((tool3) => effects.some((row) => row.tool === tool3.name));
  const availableIntents = new Set(declarations.filter((row) => row.type === "routing.intent" && [overviewIntent, definitionIntent].includes(row.name) && effects.some((effect) => effect.intent.$ref === row.id.$ref)).map((row) => row.name));
  const hasSelectedSpan = declarations.some((row) => row.type === "routing.need" && row.tool === selectedVerifier);
  const all = [
    ...definitions,
    factualAdapter,
    worldIntentTool,
    passageAdapter,
    ...relationalIntentTools,
    ...providers,
    ...hasSelectedSpan ? selectedPassageTools : []
  ];
  const generated = buildToolCatalog(all);
  const combined = { ...generated, ...base };
  if (base) for (const key of ["catalogText", "bindingText", "interpretationText", "knowledgeText", "manifestText"]) {
    const original = parseSop(base[key]).wires;
    const ids = new Set(original.map((wire) => wire.id.$ref));
    const added = parseSop(generated[key]).wires.filter((wire) => !ids.has(wire.id.$ref));
    combined[key] = serializeCircuit([...original, ...added]);
  }
  return {
    definitions: all,
    compiled: declareRelationalObservation(installIntentRoles(combined, source3)),
    lowerReferenceRequest: (sop, evidence) => lowerReferenceRequest(sop, { ...evidence, availableIntents })
  };
}
function readReferenceIntentResult(response) {
  if (response?.status !== "solved") return null;
  const answer = response.result?.facts?.findLast((fact) => fact.concept === "intent-result");
  if (!answer || !response.result.calls.some((call) => call.tool === answer.tool && stableKey(call.args.input) === stableKey(unboxData(answer.input)))) return null;
  const observation = cognitiveResult(response.result, answer.tool);
  if (observation?.status !== "ok" || !observation.complete || stableKey(observation.value) !== stableKey(unboxData(answer.value))) return null;
  if (observation.tool === relationalFinish && !readRelationalTrace({
    status: response.status,
    observation,
    calls: response.result.calls,
    attempts: response.result.facts
  })?.complete) return null;
  return observation;
}
function readReferenceIntentStop(response) {
  const tool3 = response?.result?.calls?.at(-1)?.tool;
  const receipt2 = tool3 && cognitiveResult(response.result, tool3);
  return receipt2 && receipt2.status !== "ok" ? receipt2 : null;
}
function referenceObservationForDialogue(observation) {
  return [passageAdapter.name, selectedVerifier].includes(observation?.tool) ? { ...observation, tool: verifyTool } : observation;
}

// skills/agenda-routing/consumer.mjs
var field2 = (type, required = true) => ({ type, required });
var fields5 = {
  binding: field2("string"),
  access: field2("string"),
  soft: field2("boolean", false),
  intent: field2("string", false),
  "legacy": field2("boolean", false),
  "reference": field2("boolean", false)
};
var schemas2 = { "consumer.lowerer": { open: false, fields: fields5 } };
var unmatched3 = Object.freeze({ status: "unmatched" });
var referenceConflict = Object.freeze({
  status: "needs_input",
  reason: "conflicting-goal-projections",
  message: "Please name the action and its target more explicitly."
});
var readKinds = /* @__PURE__ */ new Set(["pure", "read"]);
var safeText = (value, limit) => typeof value === "string" && value.trim().length > 0 && value.length <= limit && !/[\p{Cc}\p{Cf}]/u.test(value);
var folded = (value) => value.normalize("NFKC").toLowerCase().trim().replace(/[.!?]+$/u, "").replace(/^(?:the|a|an)\s+/u, "").replace(/\s+/gu, " ");
var choiceOrder = (left, right) => left < right ? -1 : left > right ? 1 : 0;
function describeValue(value) {
  if (value === void 0) return "not supplied";
  const scalar2 = (item) => item === null || typeof item === "boolean" || Number.isFinite(item) || safeText(item, 64);
  if (!scalar2(value) && !(Array.isArray(value) && value.length <= 6 && value.every(scalar2))) return null;
  const label = JSON.stringify(value);
  return label.length <= 100 ? label : null;
}
function describeInputs(requestText) {
  try {
    const { wires } = parseSop(requestText);
    const [root] = wires;
    if (Object.keys(root).some((key) => !["id", "type", "concept", "agent", "theme"].includes(key))) return null;
    if (root.theme === void 0 && wires.length === 1) return {};
    if (!isRef(root.theme)) return null;
    const seen = /* @__PURE__ */ new Set();
    const decoded = decodeValueReference(root.theme, wires, { used: seen });
    const input = decoded.handled && unboxData(decoded.value);
    return input && typeof input === "object" && !Array.isArray(input) && seen.size === wires.length - 1 ? input : null;
  } catch {
    return null;
  }
}
function describeIssues(options) {
  const messages = [...new Set(options.map((row) => row.message).filter((message) => safeText(message, 180)))].sort(choiceOrder);
  return {
    status: "needs_input",
    reason: "competing-grounding-issues",
    message: messages.length ? messages.slice(0, 3).join("\n") : "I need a clearer request before I can act. Please specify the action and what it applies to."
  };
}
function createGoalConsumer({ source: source3, lowerers, definitions, nativeIntents = false, intentSource = "", resolveGivens }) {
  const { wires } = parseSop(source3);
  const errors = validateWires(wires, schemas2);
  if (errors.length || wires.length > 32 || new Set(wires.map((row) => row.binding)).size !== wires.length)
    throw new Error("Invalid semantic consumer declarations " + errors.join("; "));
  const bindings = wires.filter((row) => !nativeIntents || !row["legacy"]);
  if (bindings.some((row) => typeof lowerers[row.binding] !== "function" || !["read", "claim"].includes(row.access) || row.intent && !/^answer\.[a-z][a-z0-9.-]+$/u.test(row.intent)))
    throw new Error("Invalid semantic consumer binding");
  const tools2 = new Map(definitions.map((tool3) => [tool3.name, tool3]));
  const intents = new Map(nativeIntents ? parseSop(intentSource).wires.filter((wire) => wire.type === "routing.intent").map((wire) => [wire.name, wire.description]) : []);
  function readChoices(actions2, sop) {
    if (actions2.length > 6) return referenceConflict;
    const options = actions2.map((plan3) => ({
      plan: plan3,
      input: describeInputs(plan3.requestText),
      description: plan3.intent ? intents.get(plan3.intent) : tools2.get(plan3.tool)?.description
    }));
    if (options.some(({ plan: plan3, input, description }) => plan3.status !== "grounded" || !input || !readKinds.has(tools2.get(plan3.tool)?.kind) || !safeText(description, 160)))
      return referenceConflict;
    const keys = [...new Set(options.flatMap((row) => Object.keys(row.input)))].sort(choiceOrder);
    const differing = keys.filter((key) => new Set(options.map((row) => stableKey(row.input[key]))).size > 1);
    const choices = [];
    for (const { plan: plan3, input, description } of options) {
      const parts = [];
      for (const key of differing) {
        const value = describeValue(Object.hasOwn(input, key) ? input[key] : void 0);
        if (value === null || !/^[a-z][a-z0-9_-]{0,31}$/iu.test(key)) return referenceConflict;
        parts.push(key + " " + value);
      }
      const label = description.trim().replace(/[.]$/u, "") + (parts.length ? " (" + parts.join(", ") + ")" : "");
      if (label.length > 260) return referenceConflict;
      choices.push({ label, terms: [], plan: plan3 });
    }
    if (new Set(choices.map((choice) => folded(choice.label))).size !== choices.length)
      return referenceConflict;
    choices.sort((a, b) => choiceOrder(folded(a.label), folded(b.label)));
    const question = "Which read should I run?";
    return {
      status: "needs_input",
      reason: "read-intent-choice",
      kind: "read-intent",
      question,
      message: question,
      choices,
      semantic: sop
    };
  }
  function permits(row, next) {
    const tool3 = tools2.get(next.tool);
    if (!tool3 || !["pure", "read"].includes(tool3.kind) && !(row.access === "claim" && tool3.kind === "write" && tool3.family === "session-claims")) return false;
    if (next.intent && !intents.has(next.intent)) return false;
    try {
      const [request] = parseSop(next.requestText).wires;
      return request?.type === "semantic-goal.task" && request.concept === (next.intent ?? next.tool);
    } catch {
      return false;
    }
  }
  function decide(sop, evidence) {
    const actions2 = /* @__PURE__ */ new Map(), decisive = [], deferred = [];
    for (const row of bindings) {
      const next = lowerers[row.binding](sop, evidence, { intent: nativeIntents ? row.intent : void 0 });
      if (!next || next.status === "unmatched") continue;
      if (next.requestText) {
        if (!permits(row, next)) continue;
        const previous = actions2.get(next.requestText);
        if (!previous || previous.status !== "grounded")
          actions2.set(next.requestText, row["reference"] ? { ...next, referenceOnMiss: true } : next);
      } else {
        (row.soft ? deferred : decisive).push(next);
      }
    }
    const [action] = actions2.values();
    if (actions2.size > 1) return readChoices([...actions2.values()], sop);
    if (action && decisive.some((row) => row.status === "ambiguous")) return describeIssues(decisive);
    if (action) return action;
    const options = decisive.length ? decisive : deferred;
    if (new Set(options.map((row) => JSON.stringify([row.status, row.reason, row.message]))).size > 1)
      return describeIssues(options);
    return options[0] ?? unmatched3;
  }
  return (sop, evidence) => {
    const direct = decide(sop, evidence);
    if (direct.status !== "unmatched") return direct;
    const resolved = resolveGivens?.(sop);
    if (!resolved) return direct;
    const plan3 = decide(resolved.request, evidence);
    return ["grounded", "needs_input"].includes(plan3.status) ? {
      ...plan3,
      evidence: { ...plan3.evidence, satisfiedGivens: resolved.used, original: sop }
    } : direct;
  };
}

// skills/catalog-read/index.mjs
var list10 = (value) => value === void 0 ? [] : [value].flat();
var binding = (required, optional = {}) => ({ fields: Object.fromEntries([
  ...Object.entries(required).map(([key, type]) => [key, { type, required: true }]),
  ...Object.entries(optional).map(([key, type]) => [key, { type }])
]) });
var schemas3 = {
  "catalog-read.profile": binding({ name: "string", world: "string", record: "string", title: "string" }, { note: "string" }),
  "catalog-read.attribute": binding({ profile: "ref", label: "string", field: "string", alias: "term" }, { unit: "string" }),
  "catalog-read.frame": binding(
    { attribute: "ref", predicate: "string", entity: "string" },
    {
      tense: "string",
      asked: "string",
      container: "string",
      qualifier: "string",
      value: "string",
      scope: "string",
      demand: "string",
      demand_concept: "string",
      demand_role: "string"
    }
  )
};
var rejectedSurface = /\b(?:not|never|and|or|unless|except|without|my|mine|our|used to|after|before|during|citizenship|nationality|current|latest|today|now|exact date)\b|n['’]t\b/iu;
var words6 = (value) => normalizeKey(value).match(/[\p{L}\p{M}\p{N}]+/gu)?.join(" ") ?? "";
var only9 = (wire, fields6) => wire && wire.slots.every((slot) => fields6.includes(slot.key));
var marker = (token2) => /^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N}'’. \-]{0,219}$/u.test(token2);
function compileCatalogRead(source3) {
  if (typeof source3 !== "string" || source3.length > 16384) throw TypeError("Invalid catalog-read rules");
  const { wires } = parseSop(source3);
  if (validateWires(wires, schemas3).length) throw TypeError("Malformed catalog-read policy");
  const of = (kind) => wires.filter((wire) => wire.type === "catalog-read." + kind);
  const profiles2 = new Map(of("profile").map((row) => [row.id.$ref, row]));
  const attributes = new Map(of("attribute").map((row) => [row.id.$ref, row]));
  const aliases = /* @__PURE__ */ new Map();
  for (const attribute of attributes.values()) {
    if (!profiles2.has(attribute.profile.$ref) || !/^[a-z_]{1,48}$/u.test(attribute.field))
      throw TypeError("Malformed declared catalog field");
    for (const alias of list10(attribute.alias)) {
      const key = normalizeKey(alias), values = aliases.get(key) ?? [];
      values.push(attribute);
      aliases.set(key, values);
    }
  }
  const frames2 = of("frame");
  for (const frame of frames2) if (!attributes.has(frame.attribute.$ref) || !frame.asked && !frame.container && !frame.scope && !frame.demand || !["agent", "theme", "topic", "possessor", "location"].includes(frame.entity) || frame.asked && !["theme", "time", "location", "quantity", "topic"].includes(frame.asked) || frame.qualifier && (!["purpose", "manner"].includes(frame.qualifier) || typeof frame.value !== "string") || frame.scope && (!["location"].includes(frame.scope) || frame.scope === frame.entity || frame.scope === frame.asked) || frame.demand && (!["agent", "location"].includes(frame.demand) || frame.demand === frame.entity || !frame.demand_concept || !["quantity", "property"].includes(frame.demand_role) || !frame.value))
    throw TypeError("Invalid declared catalog semantic frame");
  return (sop, text) => {
    if (typeof sop !== "string" || sop.length > 8192 || typeof text !== "string" || text.length > 600 || !text.trim().endsWith("?") || rejectedSurface.test(text) || /[;!?]\s*\S/u.test(text.trim()) || !/\b(?:what|which|where|when|whose|how many)\b/iu.test(text)) return null;
    const checked = checkSemanticGoal(sop), [root] = checked.wires;
    if (!checked.ok || root?.type !== "semantic-goal.query" || checked.wires.length > 4) return null;
    const byId = new Map(checked.wires.map((wire) => [wire.id, wire]));
    const candidate = [];
    const stated = words6(text);
    const contains = (value) => (" " + stated + " ").includes(" " + words6(value) + " ");
    const literal = readFactualQuery(sop);
    if (literal && contains(literal.entity)) {
      const seen = /* @__PURE__ */ new Set();
      for (const key of [literal.attribute, literal.alternativeAttribute]) for (const field4 of aliases.get(key) ?? []) {
        if (seen.has(field4.id.$ref) || !contains(key)) continue;
        seen.add(field4.id.$ref);
        candidate.push({ entity: literal.entity, field: field4 });
      }
    }
    for (const frame of frames2) {
      const used = /* @__PURE__ */ new Set([root.id]);
      const event = frame.container && root.attrs.concept === frame.container && only9(root, ["concept", "property"]) ? byId.get(root.attrs.property?.$ref) : frame.container ? null : root;
      if (event?.type !== "semantic-goal.query" || event.attrs.concept !== frame.predicate || event.attrs.tense !== frame.tense || !only9(event, ["concept", "tense", frame.entity, frame.asked, frame.qualifier, frame.scope, frame.demand])) continue;
      const expected = frame.qualifier ? "asked" : frame.value ?? "asked";
      if (frame.asked && event.attrs[frame.asked] !== expected || frame.qualifier && event.attrs[frame.qualifier] !== frame.value || frame.value && !frame.qualifier && !frame.demand && (!contains(frame.value) || !/\b(?:what|which)\b/iu.test(text))) continue;
      used.add(event.id);
      let scope2;
      if (frame.scope) {
        scope2 = event.attrs[frame.scope];
        if (typeof scope2 !== "string" || !marker(scope2) || !contains(scope2)) continue;
      }
      if (frame.demand) {
        const demand = byId.get(event.attrs[frame.demand]?.$ref);
        if (demand?.type !== "semantic-goal.query" || !only9(demand, ["concept", frame.demand_role]) || demand.attrs.concept !== frame.demand_concept || demand.attrs[frame.demand_role] !== frame.value) continue;
        used.add(demand.id);
      }
      const bound3 = event.attrs[frame.entity];
      const node = byId.get(bound3?.$ref);
      let entity2;
      if (node?.type === "semantic-goal.query" && only9(node, ["concept", "name"])) {
        const names = list10(node.attrs.name);
        entity2 = names.length ? names.join(" ") : node.attrs.concept;
        used.add(node.id);
      } else if (typeof bound3 === "string" && bound3 !== "user" && bound3 !== "assistant") entity2 = bound3;
      if (!entity2 || !marker(entity2) || !contains(entity2) || used.size !== checked.wires.length) continue;
      candidate.push({ entity: entity2, scope: scope2, field: attributes.get(frame.attribute.$ref) });
    }
    const options = new Map(candidate.map((row) => [JSON.stringify([normalizeKey(row.entity), row.scope, row.field.id.$ref]), row]));
    if (options.size !== 1) return null;
    const [{ entity, field: field3, scope }] = options.values();
    return { entity, scope, attribute: field3.field, label: field3.label, unit: field3.unit, profile: profiles2.get(field3.profile.$ref) };
  };
}
function createCatalogFactReader({ source: source3, open }) {
  const project = compileCatalogRead(source3);
  return {
    project,
    lower(sop, { text, syntax } = {}) {
      if (!project(sop, text)) return null;
      const original = Array.isArray(syntax) ? syntax.join("\n") : syntax;
      return cognitiveRequest("answer.source-question", { sop, text, syntax: original ?? "" });
    },
    async read(input, { signal } = {}) {
      const requested2 = project(input?.sop, input?.text);
      if (!requested2) return null;
      const { attribute, entity, scope, label, unit, profile } = requested2;
      const database = await open(profile.name);
      if (!database) return null;
      const read = await database.lookup({ entity, attribute, scope, record: input.catalogChoice }, { signal });
      if (!read || read.status === "unmatched") return null;
      if (read.status === "not-found") {
        if (!scope) return null;
        const citations = [database.catalogCitation].filter(Boolean);
        return result(
          { reason: "no-qualified-record", citations },
          profile.title + " has no source record for \u201C" + entity + "\u201D in \u201C" + scope + "\u201D.",
          { status: "partial", epistemic: "observed", evidence: citations }
        );
      }
      if (read.status === "ambiguous") {
        const choices = read.candidates.map((candidate) => ({
          label: candidate.name + " \u2014 " + (candidate.disambiguator || "record") + " [" + candidate.id + "]",
          terms: [candidate.id, candidate.scope, candidate.disambiguator].filter(Boolean),
          plan: {
            status: "grounded",
            reference: true,
            intent: "answer.source-question",
            requestText: cognitiveRequest("answer.source-question", { ...input, catalogChoice: candidate.id }),
            evidence: { originalSemanticGoal: input.sop, record: candidate.id }
          }
        }));
        const output = {
          question: choices.length ? "Which record for \u201C" + entity + "\u201D should I use?" : "More than sixteen records share \u201C" + entity + "\u201D. Which country or more specific name should I look up?",
          choices,
          citations: choices.length ? read.candidates.map((candidate) => candidate.citation) : [database.catalogCitation].filter(Boolean)
        };
        return result(output, output.question, { status: "invalid", epistemic: "summary" });
      }
      if (read.status === "unreported") return result(read, profile.title + " lists " + read.entity.name + ", but its record has no reported " + label + ".", { status: "partial", epistemic: "observed", evidence: read.citations });
      if (read.status !== "ok" || read.values.length !== 1) return null;
      return result(read, "Recorded " + label + " of " + read.entity.name + ": " + String(read.values[0].value) + (unit ? " " + unit : "") + ". Source: " + profile.title + "." + (profile.note ? " " + profile.note : ""), { epistemic: "observed", evidence: read.citations });
    }
  };
}
export {
  answerFactualQuery,
  bindingSchemas,
  buildToolCatalog,
  claimTools,
  clarifySemanticReading,
  cognitiveRequest,
  cognitiveResult,
  conversationToolDefinitions,
  createArithmeticGrounder,
  createBoundInvoker,
  createCatalogFactReader,
  createClaimGrounder,
  createClaimMemory,
  createContinuationGrounder,
  createConversationToolFixture,
  createConversationWorkspace,
  createDialogueGrounder,
  createGoalConsumer,
  createHistorySelection,
  createPassageDialogue,
  createPassageSearch,
  createQuestionGrounder,
  createReadingSource,
  createRelationalCursor,
  createSkillGrounder,
  createSkillSuggester,
  createWorkspaceReadProjector,
  defaultToolByName,
  defaultToolSchemas,
  defaultTools,
  describeWorkspaceView,
  factualTools,
  groundDefinition,
  groundLegacyFactualQuery,
  groundPassageQuestion,
  groundProofQuery,
  groundRelationalProof,
  groundRelationalSemantic,
  groundSchemaVocabulary,
  groundWorldCatalogFact,
  groundWorldFact,
  inspectToolBindings,
  interpretInputAnswer,
  isQuestionCandidate,
  knowledgeTools,
  loadLexiconZip,
  loadProofExampleZip,
  loadProofWorkspace,
  loadQuestionIndex,
  loadSkillSelectionZip,
  loadToolBindings,
  loadToolZip,
  loadWorldFactsZip,
  lowerReferenceIntent,
  lowerRelationalIntent,
  openWorldCatalog,
  prepareReferenceIntents,
  readFactualQuery,
  readReferenceIntentResult,
  readReferenceIntentStop,
  recoverSuppliedPassageQuestion,
  referenceObservationForDialogue,
  registerToolDefinitions,
  renderInputClarification,
  schemaVocabularyIntent,
  schemaVocabularyTool,
  selectedPassagePlan,
  selectedVerifier,
  skillSchemas,
  workspaceRevisionText
};
