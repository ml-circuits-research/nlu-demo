import {
  assertRankingInput
} from "./chunk-BNKIEFZC.mjs";
import {
  createValueWriter,
  decodeValueReference,
  emitSemantic,
  parseSop,
  serializeCircuit,
  unboxData,
  validateWires
} from "./chunk-P3MREBDK.mjs";

// lib/intuition/dataset.mjs
var ref = (name) => ({ $ref: name });
var many = (value) => value === void 0 ? [] : Array.isArray(value) ? value : [value];
var shape = (fields) => ({ open: false, fields: Object.fromEntries(Object.entries(fields).map(([name, type]) => [name, { type: type.replace(/\?$/, ""), required: !type.endsWith("?") }])) });
var datasetSchemas = {
  "intuition.source": shape({ name: "string", version: "string", origin: "string", license: "string", artifact: "string", checksum: "string", transform: "string", verification: "string", status: "string" }),
  "intuition.problem": shape({ name: "string", group: "string", split: "string", family: "string", seed: "number", concept: "string", target: "string", start: "string?", known: "term?", maxCost: "number?" }),
  "intuition.candidate": shape({ problem: "ref", name: "string", concept: "string", atom: "string?", head: "string?", body: "term?", from: "string?", to: "string?", cost: "number?", offset: "number?", polarity: "string?" }),
  "intuition.label": shape({ problem: "ref", candidate: "ref", relevance: "number", basis: "string", verifier: "string" })
};
function random(seed) {
  let x = seed >>> 0;
  return () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return (x >>> 0) / 4294967296;
  };
}
var shuffle = (array, rng) => {
  for (let i = array.length - 1; i > 0; i--) {
    const at = Math.floor(rng() * (i + 1));
    [array[i], array[at]] = [array[at], array[i]];
  }
  return array;
};
function solveCandidates(goal, candidates, { maxOperations = 1e5 } = {}) {
  if (!Number.isSafeInteger(maxOperations) || maxOperations < 0 || !goal || typeof goal.target !== "string" || !Array.isArray(candidates) || candidates.length > 1e4) throw TypeError("Invalid bounded verification input");
  if (Object.keys(goal).some((key) => !["concept", "target", "start", "known", "maxCost", "entities", "requestedConcept"].includes(key))) return { solved: false, complete: false, support: [], operations: 0, value: null, verifier: "unsupported-goal-fields" };
  if (goal.maxCost !== void 0 && (!Number.isFinite(goal.maxCost) || goal.maxCost < 0)) throw TypeError("Invalid requested cost bound");
  const seen = /* @__PURE__ */ new Set();
  for (const c of candidates) {
    if (!c || typeof c.id !== "string" || seen.has(c.id) || typeof c.concept !== "string" || !c.roles || typeof c.roles !== "object") throw TypeError("Invalid verification candidate");
    seen.add(c.id);
    const r = c.roles;
    if (r.polarity !== void 0 && !["positive", "negative"].includes(r.polarity)) throw TypeError("Invalid candidate polarity");
    if (c.concept === "assertion" && typeof r.atom !== "string" || c.concept === "rule" && (typeof r.head !== "string" || !Array.isArray(r.body) || r.body.some((x) => typeof x !== "string")) || ["edge", "bound"].includes(c.concept) && (typeof r.from !== "string" || typeof r.to !== "string")) throw TypeError("Incomplete premise");
  }
  let operations = 0;
  const tick = () => {
    if (++operations > maxOperations) throw Error("budget");
  };
  try {
    if (goal.concept === "prove") {
      const proofs = /* @__PURE__ */ new Map();
      for (const c of candidates) if (c.concept === "assertion" && c.roles.polarity !== "negative") proofs.set(c.roles.atom, /* @__PURE__ */ new Set([c.id]));
      let changed = true;
      while (changed) {
        changed = false;
        for (const c of candidates) {
          if (c.concept !== "rule" || c.roles.polarity === "negative") continue;
          tick();
          const body = many(c.roles.body);
          if (body.every((atom) => proofs.has(atom))) {
            const proof = /* @__PURE__ */ new Set([c.id, ...body.flatMap((atom) => [...proofs.get(atom)])]), old = proofs.get(c.roles.head);
            if (!old || proof.size < old.size) {
              proofs.set(c.roles.head, proof);
              changed = true;
            }
          }
        }
      }
      return { solved: proofs.has(goal.target), complete: true, support: proofs.has(goal.target) ? [...proofs.get(goal.target)].sort() : [], operations, value: proofs.has(goal.target), verifier: "finite-positive-horn-v1" };
    }
    if (["route", "bound"].includes(goal.concept)) {
      if (typeof goal.start !== "string") throw TypeError("A path request needs a start");
      const edges = candidates.filter((c) => c.concept === (goal.concept === "route" ? "edge" : "bound") && c.roles.polarity !== "negative"), distance = /* @__PURE__ */ new Map([[goal.start, 0]]), proofs = /* @__PURE__ */ new Map([[goal.start, []]]), remaining = /* @__PURE__ */ new Set([goal.start]);
      for (const e of edges) {
        const cost = e.roles.cost ?? e.roles.offset;
        if (typeof cost !== "number" || !Number.isFinite(cost) || cost < 0) throw TypeError("Verifier accepts nonnegative finite edge weights only");
        remaining.add(e.roles.from);
        remaining.add(e.roles.to);
      }
      while (remaining.size) {
        let at = null, smallest = Infinity;
        for (const node of remaining) if ((distance.get(node) ?? Infinity) < smallest) {
          at = node;
          smallest = distance.get(node);
        }
        if (at === null) break;
        remaining.delete(at);
        if (at === goal.target) break;
        for (const edge of edges) {
          tick();
          if (edge.roles.from !== at) continue;
          const cost = smallest + (edge.roles.cost ?? edge.roles.offset);
          if (cost < (distance.get(edge.roles.to) ?? Infinity)) {
            distance.set(edge.roles.to, cost);
            proofs.set(edge.roles.to, [...proofs.get(at), edge.id]);
          }
        }
      }
      const value = distance.get(goal.target), solved = value !== void 0 && (goal.maxCost === void 0 || value <= goal.maxCost);
      return { solved, complete: true, support: solved ? proofs.get(goal.target) : [], operations, value: value ?? null, verifier: "nonnegative-path-v1" };
    }
    return { solved: false, complete: false, support: [], operations, value: null, verifier: "unsupported" };
  } catch (error) {
    if (error.message !== "budget") throw error;
    return { solved: false, complete: false, support: [], operations, value: null, verifier: "budget" };
  }
}
function verifySupport(episode, supportIds) {
  if (!Array.isArray(supportIds) || new Set(supportIds).size !== supportIds.length) throw TypeError("Support IDs must be a unique array");
  const byId = new Map(episode.candidates.map((c) => [c.id, c]));
  if (supportIds.some((id) => !byId.has(id))) throw TypeError("Unknown support candidate");
  const result = solveCandidates(episode.goal, supportIds.map((id) => byId.get(id)));
  return { ...result, support: result.solved ? result.support : [] };
}
function generateProblem({ seed = 1, split = "train", family = "horn-chain", index = 0 } = {}) {
  const rng = random(seed), prefix = split + "_" + family.replaceAll("-", "_") + "_" + index, atom = (n) => prefix + "_v" + n, candidates = [];
  let serial = 0;
  const add = (concept, roles) => {
    const c = { id: prefix + "_c" + ++serial, concept, roles };
    candidates.push(c);
    return c;
  };
  const depth = split === "train" ? 3 + Math.floor(rng() * 2) : split === "validation" ? 5 : 6;
  let goal;
  if (family.startsWith("horn")) {
    const known = [];
    for (let i = 0; i < 7; i++) {
      add("assertion", { atom: atom(i), polarity: "positive" });
      known.push(atom(i));
    }
    let previous = atom(0);
    for (let i = 0; i < depth; i++) {
      const body = [previous];
      if (family.includes("fork") || family.includes("diamond")) body.push(atom(1 + i % 5));
      const head = atom(20 + i);
      add("rule", { head, body, polarity: "positive" });
      previous = head;
    }
    goal = { concept: "prove", target: previous, known };
    for (let i = 0; i < 10; i++) add("rule", { head: previous, body: [atom(100 + i), ...i % 2 ? [atom(i % 7)] : []], polarity: "positive" });
    add("assertion", { atom: previous, polarity: "negative" });
    for (let i = 0; i < 26; i++) add("rule", { head: atom(150 + i), body: [i % 3 ? atom(180 + i) : atom(i % 7)], polarity: "positive" });
    for (let i = 0; i < depth; i++) add("rule", { head: atom(20 + i), body: [atom(300 + i)], polarity: "positive" });
  } else {
    const concept = family.startsWith("bound") ? "bound" : "edge", weight = concept === "bound" ? "offset" : "cost";
    let total = 0;
    for (let i = 0; i < depth; i++) {
      const cost = 1 + Math.floor(rng() * 3);
      total += cost;
      add(concept, { from: atom(i), to: atom(i + 1), [weight]: cost });
    }
    goal = { concept: concept === "bound" ? "bound" : "route", start: atom(0), target: atom(depth), maxCost: total };
    for (let i = 0; i < 12; i++) {
      add(concept, { from: atom(0), to: atom(30 + i), [weight]: 1 });
      add(concept, { from: atom(60 + i), to: atom(depth), [weight]: 1 });
    }
    for (let i = 0; i < depth; i++) {
      add(concept, { from: atom(i), to: atom(100 + i), [weight]: 1 });
      if (family.includes("detour") || family.includes("diamond") || family.includes("branch")) add(concept, { from: atom(100 + i), to: atom(i + 1), [weight]: total + 2 });
    }
    for (let i = 0; i < 12; i++) add(concept, { from: atom(150 + i), to: atom(151 + i), [weight]: 1 });
  }
  shuffle(candidates, rng);
  const oracle = solveCandidates(goal, candidates);
  if (!oracle.solved || !oracle.complete) throw Error("Generator must emit a verified solvable task");
  const support = new Set(oracle.support), labels = candidates.map((c) => ({ candidate: c.id, relevance: support.has(c.id) ? 1 : 0, basis: support.has(c.id) ? "verified-proof-support" : "unused-in-this-verified-proof" }));
  return { id: prefix, group: prefix, split, family, seed, goal, candidates, labels, oracle };
}
function generateDataset() {
  const out = [], sets = [{ split: "train", families: ["horn-chain", "horn-fork", "graph-chain", "graph-detour", "bound-chain", "bound-fork"], count: 60, seed: 1e3 }, { split: "validation", families: ["horn-diamond", "graph-branch", "bound-detour"], count: 30, seed: 5e4 }, { split: "test", families: ["horn-deep-fork", "graph-diamond", "bound-long"], count: 40, seed: 9e4 }];
  for (const set of sets) for (const [familyIndex, family] of set.families.entries()) for (let index = 0; index < set.count; index++) out.push(generateProblem({ seed: set.seed + familyIndex * 1e3 + index, split: set.split, family, index }));
  return out;
}
function datasetToSop(episodes) {
  const rows = [];
  for (const e of episodes) {
    const problem = ref(e.id);
    rows.push({ id: problem, type: "intuition.problem", name: e.id, group: e.group, split: e.split, family: e.family, seed: e.seed, ...e.goal });
    const byId = /* @__PURE__ */ new Map();
    for (const c of e.candidates) {
      const id = ref(c.id);
      byId.set(c.id, id);
      rows.push({ id, type: "intuition.candidate", problem, name: c.id, concept: c.concept, ...c.roles });
    }
    for (const [index, label] of (e.labels ?? []).entries()) rows.push({ id: ref(e.id + "_label_" + index), type: "intuition.label", problem, candidate: byId.get(label.candidate), relevance: label.relevance, basis: label.basis, verifier: label.verifier ?? e.oracle?.verifier ?? "host-verified" });
  }
  const errors = validateWires(rows, datasetSchemas);
  if (errors.length) throw Error(errors.join("; "));
  return serializeCircuit(rows);
}
function datasetFromSop(text) {
  const rows = parseSop(text).wires, errors = validateWires(rows, datasetSchemas);
  if (errors.length) throw TypeError(errors.join("; "));
  const episodes = /* @__PURE__ */ new Map(), candidateOwner = /* @__PURE__ */ new Map();
  for (const w of rows.filter((w2) => w2.type === "intuition.problem")) {
    if (!["train", "validation", "test", "unassigned"].includes(w.split)) throw TypeError("Invalid dataset split");
    const goal = Object.fromEntries(Object.entries(w).filter(([key]) => ["concept", "target", "start", "known", "maxCost"].includes(key)).map(([key, value]) => [key, key === "known" ? many(value) : value]));
    episodes.set(w.id.$ref, { id: w.name, group: w.group, split: w.split, family: w.family, seed: w.seed, goal, candidates: [], labels: [] });
  }
  for (const w of rows.filter((w2) => w2.type === "intuition.candidate")) {
    const e = episodes.get(w.problem.$ref);
    if (!e || e.candidates.some((c) => c.id === w.name)) throw TypeError("Unknown owner or duplicate candidate name");
    const roles = {};
    for (const key of ["atom", "head", "body", "from", "to", "cost", "offset", "polarity"]) if (w[key] !== void 0) roles[key] = key === "body" ? many(w[key]) : w[key];
    e.candidates.push({ id: w.name, concept: w.concept, roles });
    candidateOwner.set(w.id.$ref, { episode: e, candidate: w.name });
  }
  for (const w of rows.filter((w2) => w2.type === "intuition.label")) {
    const e = episodes.get(w.problem.$ref), owner = candidateOwner.get(w.candidate.$ref);
    if (!e || owner?.episode !== e || ![0, 1].includes(w.relevance) || e.labels.some((l) => l.candidate === owner.candidate)) throw TypeError("Invalid label ownership");
    e.labels.push({ candidate: owner.candidate, relevance: w.relevance, basis: w.basis, verifier: w.verifier });
  }
  return [...episodes.values()];
}

// lib/intuition/collection.mjs
var shape2 = (fields) => ({ open: false, fields: Object.fromEntries(Object.entries(fields).map(([name, type]) => [name, { type: type.replace(/\?$/, ""), required: !type.endsWith("?") }])) });
var collectionSchemas = {
  "intuition.collection": shape2({ format: "number", session: "string", sequence: "number", episodes: "ref", events: "ref" }),
  "intuition.promotion": shape2({ candidate: "string", current: "string", accepted: "boolean", samples: "number", reason: "term?" }),
  "intuition.activation": shape2({ order: "number", model: "string", previous: "string", reason: "string" }),
  "intuition.group": shape2({ name: "string", split: "string" }),
  "intuition.preparation": shape2({ episodes: "number", positiveLabels: "number", negativeLabels: "number", unlabelled: "number", readyForBinaryTraining: "boolean", policy: "string" })
};
var copy = (x) => structuredClone(x);
var safeId = (x) => typeof x === "string" && /^[A-Za-z_][A-Za-z0-9_.-]*$/.test(x);
function createEpisodeCollector({ sessionId, maxEpisodes = 1e3, maxCandidates = 512, maxEvents = 1e4, maxBytes = 16 * 1024 * 1024, verifySupport: verifySupport2 = verifySupport } = {}) {
  if (!safeId(sessionId) || !Number.isSafeInteger(maxEpisodes) || maxEpisodes < 1 || !Number.isSafeInteger(maxCandidates) || maxCandidates < 1 || maxCandidates > 1e4 || !Number.isSafeInteger(maxEvents) || maxEvents < 1 || !Number.isSafeInteger(maxBytes) || maxBytes < 1 || typeof verifySupport2 !== "function") throw TypeError("Invalid collection configuration");
  const episodes = /* @__PURE__ */ new Map(), events = [];
  let sequence = 0;
  const checkEventBudget = () => {
    if (events.length >= maxEvents) throw Error("Collection event budget exceeded; export and create a new collector");
  };
  const event = (kind, id, data) => events.push({ order: ++sequence, kind, episode: id, ...copy(data) });
  function begin({ id, group = sessionId, family = "application", goal, candidates }) {
    checkEventBudget();
    if (!safeId(id) || typeof group !== "string" || !group || episodes.has(id) || episodes.size >= maxEpisodes) throw TypeError("Invalid, duplicate or excess episode");
    assertRankingInput(goal, candidates, { maxCandidates });
    episodes.set(id, copy({ id, group, family, seed: 0, split: "unassigned", goal, candidates, labels: [], status: "open" }));
    event("opened", id, { candidates: candidates.length });
    return id;
  }
  function select(id, { candidateIds, modelId, policy = "ranked" } = {}) {
    checkEventBudget();
    const e = episodes.get(id);
    if (!e || !Array.isArray(candidateIds) || new Set(candidateIds).size !== candidateIds.length || candidateIds.some((x) => !e.candidates.some((c) => c.id === x)) || typeof modelId !== "string") throw TypeError("Invalid selection event");
    event("selected", id, { candidateIds, modelId, policy });
    return { recorded: true, labelsAdded: 0 };
  }
  function resolve(id, { supportIds, negativeIds = [], verifier = "configured-checker" } = {}) {
    checkEventBudget();
    const e = episodes.get(id);
    if (!e || e.status === "verified" || !Array.isArray(supportIds) || !Array.isArray(negativeIds)) throw TypeError("Unknown or already resolved episode");
    const checked = verifySupport2(copy(e), copy(supportIds), copy(negativeIds));
    if (checked && typeof checked.then === "function") throw TypeError("Collector verifier must be synchronous");
    if (!checked?.solved || checked.complete !== true) {
      event("unverified", id, { verifier, detail: "The checker did not establish the requested result." });
      return { recorded: true, verified: false, labelsAdded: 0 };
    }
    const actual = checked.support;
    if (!Array.isArray(actual) || !actual.length || new Set(actual).size !== actual.length || actual.some((x) => !supportIds.includes(x) || !e.candidates.some((c) => c.id === x))) throw TypeError("Verifier returned invalid support");
    const negatives = checked.verifiedNegatives ?? [];
    if (!Array.isArray(negatives) || new Set(negatives).size !== negatives.length || negatives.some((x) => actual.includes(x) || !negativeIds.includes(x) || !e.candidates.some((c) => c.id === x))) throw TypeError("Verifier returned invalid negative evidence");
    e.labels = [...actual.map((candidate) => ({ candidate, relevance: 1, basis: "verified-proof-support", verifier })), ...negatives.map((candidate) => ({ candidate, relevance: 0, basis: "verified-negative", verifier }))];
    e.status = "verified";
    event("verified", id, { verifier, supportIds: actual, negativeIds: negatives });
    return { recorded: true, verified: true, labelsAdded: e.labels.length, unlabelled: e.candidates.length - e.labels.length };
  }
  function exportText() {
    const writer = createValueWriter("collection_value", { maxNodes: 1e6 }), row = { id: { $ref: "collection" }, type: "intuition.collection", format: 1, session: sessionId, sequence, episodes: writer.write([...episodes.values()]), events: writer.write(events) }, text = serializeCircuit([row]) + emitSemantic(writer.wires);
    if (new TextEncoder().encode(text).length > maxBytes) throw Error("Collection snapshot byte budget exceeded; flush smaller episodes");
    return text;
  }
  return { begin, select, resolve, exportText, get episodes() {
    return copy([...episodes.values()]);
  }, get events() {
    return copy(events);
  } };
}
function loadCollection(text, { maxBytes = 16 * 1024 * 1024 } = {}) {
  if (typeof text !== "string" || new TextEncoder().encode(text).length > maxBytes) throw TypeError("Oversized collection");
  const wires = parseSop(text).wires, headers = wires.filter((w) => w.type === "intuition.collection");
  if (headers.length !== 1 || validateWires(headers, collectionSchemas).length) throw TypeError("Invalid collection header");
  const root = headers[0];
  if (root.format !== 1 || !safeId(root.session) || !Number.isSafeInteger(root.sequence) || root.sequence < 0) throw TypeError("Invalid collection metadata");
  const episodes = unboxData(decodeValueReference(root.episodes, wires, { maxNodes: 1e6, maxValueCells: 1e6 }).value), events = unboxData(decodeValueReference(root.events, wires, { maxNodes: 1e6, maxValueCells: 1e6 }).value);
  if (!Array.isArray(episodes) || !Array.isArray(events) || events.length !== root.sequence) throw TypeError("Invalid collection body");
  const ids = /* @__PURE__ */ new Set();
  for (const e of episodes) {
    if (!safeId(e.id) || ids.has(e.id) || !Array.isArray(e.labels)) throw TypeError("Invalid stored episode");
    ids.add(e.id);
    assertRankingInput(e.goal, e.candidates);
  }
  return { sessionId: root.session, episodes, events };
}
function hash(text) {
  let h = 2166136261;
  for (const c of text) {
    h ^= c.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function prepareTrainingEpisodes(episodes, { frozenGroups = /* @__PURE__ */ new Map(), salt = "sop-relevance-split-v1", verifySupport: verifySupport2 = verifySupport } = {}) {
  const seen = /* @__PURE__ */ new Set(), groups = new Map(frozenGroups), out = [];
  for (const original of episodes) {
    if (seen.has(original.id)) throw TypeError("Duplicate episode across collections");
    seen.add(original.id);
    if (original.status !== "verified" || !original.labels?.some((l) => l.relevance === 1)) continue;
    const e = copy(original), positives = e.labels.filter((l) => l.relevance === 1).map((l) => l.candidate), negatives = e.labels.filter((l) => l.relevance === 0).map((l) => l.candidate), verified = verifySupport2(e, positives, negatives);
    if (!verified?.solved || verified.complete !== true || positives.some((id) => !verified.support?.includes(id))) throw TypeError("Stored labels no longer have a valid proof");
    if (negatives.some((id) => !(verified.verifiedNegatives ?? []).includes(id))) throw TypeError("Stored negative labels require a verifier that rechecks them");
    let split = groups.get(e.group);
    if (!split) {
      const bucket = hash(salt + "|" + e.group) % 100;
      split = bucket < 80 ? "train" : bucket < 90 ? "validation" : "test";
      groups.set(e.group, split);
    }
    if (!["train", "validation", "test"].includes(split)) throw TypeError("Invalid frozen group split");
    e.split = split;
    out.push(e);
  }
  return { episodes: out, groups, unknownPolicy: "exclude-unlabelled-from-loss" };
}
function evaluatePromotion({ current, candidate, minSamples = 20, maxRecallDrop = 0, minProofCoverage = 0 } = {}) {
  const reasons = [];
  if (!current || !candidate || typeof candidate.modelId !== "string") throw TypeError("Current and candidate validation metrics required");
  for (const name of ["samples", "recall", "proofCoverage", "falseAccepted"]) if (!Number.isFinite(candidate[name])) throw TypeError("Invalid promotion metric");
  if (candidate.samples < minSamples) reasons.push("insufficient-validation-groups");
  if (candidate.recall < current.recall - maxRecallDrop) reasons.push("recall-regression");
  if (candidate.proofCoverage < Math.max(minProofCoverage, current.proofCoverage - maxRecallDrop)) reasons.push("proof-coverage-regression");
  if (candidate.falseAccepted !== 0) reasons.push("invalid-proof-accepted");
  return { candidate: candidate.modelId, current: current.modelId, accepted: reasons.length === 0, samples: candidate.samples, reasons, text: serializeCircuit([{ id: { $ref: "promotion" }, type: "intuition.promotion", candidate: candidate.modelId, current: current.modelId, accepted: reasons.length === 0, samples: candidate.samples, ...reasons.length ? { reason: reasons } : {} }]) };
}
function createModelRegistry({ models, activeId }) {
  const available = new Map(models.map((m) => [m.id, m]));
  if (!available.has(activeId) || available.size !== models.length) throw TypeError("Invalid active model registry");
  let active = activeId;
  const history = [];
  return { get active() {
    return available.get(active);
  }, activate(id, decision) {
    if (!available.has(id) || decision?.accepted !== true || decision.candidate !== id || decision.current !== active) throw TypeError("Model promotion is not approved for this active version");
    history.push({ order: history.length + 1, model: id, previous: active, reason: "validated-promotion" });
    active = id;
    return active;
  }, rollback() {
    const previous = history.at(-1)?.previous;
    if (!previous || !available.has(previous)) throw Error("No previous model");
    history.push({ order: history.length + 1, model: previous, previous: active, reason: "explicit-rollback" });
    active = previous;
    return active;
  }, exportText() {
    return serializeCircuit(history.map((h, i) => ({ id: { $ref: "activation_" + i }, type: "intuition.activation", ...h })));
  } };
}

export {
  datasetSchemas,
  random,
  solveCandidates,
  verifySupport,
  generateProblem,
  generateDataset,
  datasetToSop,
  datasetFromSop,
  collectionSchemas,
  createEpisodeCollector,
  loadCollection,
  prepareTrainingEpisodes,
  evaluatePromotion,
  createModelRegistry
};
