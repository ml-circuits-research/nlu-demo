import {
  PriorityQueue
} from "./chunk-75ODHX5A.mjs";
import {
  parseSop,
  serializeCircuit,
  validateWires
} from "./chunk-3RFJ5VP2.mjs";

// lib/intuition/corridor-features.mjs
var CORRIDOR_FEATURE_NAMES = Object.freeze([
  "within_cost_bound",
  "minimum_cost_slack",
  "minimum_hop_witness",
  "premises_reachable",
  "fraction_reachable",
  "proof_layer_proximity"
]);
function shortestPaths(start, edges) {
  const distance = /* @__PURE__ */ new Map();
  const queue = new PriorityQueue((left, right) => left.cost - right.cost || left.hops - right.hops);
  queue.push({ node: start, cost: 0, hops: 0 });
  while (queue.size) {
    const current = queue.pop();
    if (distance.has(current.node)) continue;
    distance.set(current.node, current);
    for (const { node, weight } of edges.get(current.node) ?? []) {
      if (!distance.has(node)) queue.push({ node, cost: current.cost + weight, hops: current.hops + 1 });
    }
  }
  return distance;
}
function weightedContext(goal, candidates) {
  if (typeof goal.start !== "string" || typeof goal.target !== "string") return null;
  const expected = { route: "edge", bound: "bound" }[goal.concept];
  if (!expected) return null;
  const forward = /* @__PURE__ */ new Map(), reverse = /* @__PURE__ */ new Map();
  function add(index, key, node, weight) {
    const adjacent = index.get(key) ?? [];
    adjacent.push({ node, weight });
    index.set(key, adjacent);
  }
  for (const { concept, roles } of candidates) {
    if (concept !== expected || roles.polarity === "negative") continue;
    const { from, to, cost, offset } = roles;
    const weight = cost ?? offset;
    if (typeof from !== "string" || typeof to !== "string" || !Number.isFinite(weight) || weight < 0) continue;
    add(forward, from, to, weight);
    add(reverse, to, from, weight);
  }
  const fromStart = shortestPaths(goal.start, forward);
  const minimum = fromStart.get(goal.target);
  return minimum ? { fromStart, toTarget: shortestPaths(goal.target, reverse), minimum, expected } : null;
}
function ruleDepths(goal, candidates) {
  if (goal.concept !== "prove") return null;
  const depth = /* @__PURE__ */ new Map();
  const rules = [];
  for (const { concept, roles } of candidates) {
    if (roles.polarity === "negative") continue;
    if (concept === "assertion" && typeof roles.atom === "string") depth.set(roles.atom, 0);
    if (concept === "rule" && typeof roles.head === "string" && Array.isArray(roles.body) && roles.body.length <= 128)
      rules.push(roles);
  }
  for (let layer = 1; layer <= 12; layer++) {
    const frontier = /* @__PURE__ */ new Set();
    for (const { head, body } of rules)
      if (!depth.has(head) && body.every((atom) => depth.has(atom))) frontier.add(head);
    if (!frontier.size) break;
    for (const atom of frontier) depth.set(atom, layer);
  }
  return depth;
}
function prepareCorridorFeatures(goal, candidates) {
  const weighted = weightedContext(goal, candidates);
  const depth = ruleDepths(goal, candidates);
  return ({ concept, roles }, core) => {
    const features = new Float64Array(CORRIDOR_FEATURE_NAMES.length);
    if (roles.polarity === "negative") return features;
    if (weighted && concept === weighted.expected) {
      const from = weighted.fromStart.get(roles.from), to = weighted.toTarget.get(roles.to);
      const weight = roles.cost ?? roles.offset;
      if (from && to && Number.isFinite(weight) && weight >= 0) {
        const total = from.cost + weight + to.cost;
        const slack = Math.max(0, total - weighted.minimum.cost);
        features[0] = total <= (goal.maxCost ?? weighted.minimum.cost) ? 1 : 0;
        features[1] = 1 / (1 + slack);
        features[2] = slack === 0 && from.hops + 1 + to.hops === weighted.minimum.hops ? 1 : 0;
      }
    }
    if (depth && concept === "rule" && Array.isArray(roles.body)) {
      const known = roles.body.filter((atom) => depth.has(atom));
      features[3] = Number(known.length === roles.body.length);
      features[4] = known.length / Math.max(1, roles.body.length);
      features[5] = depth.has(roles.head) ? core[11] / (1 + depth.get(roles.head)) : 0;
    }
    return features;
  };
}
function symbolicWeightedCorridor(features) {
  const graph = features[17] || features[18];
  if (features[21]) return -1;
  if (graph) return 16 * features[34] + 8 * features[32] + 4 * features[33] + features[11];
  return (features[15] ? 8 : 5 * features[35]) + 2 * features[11] + features[36] + features[37];
}

// lib/intuition/features.mjs
var CORRIDOR_FEATURE_VERSION = "sop-relevance-features-v2";
var FEATURE_VERSION = "sop-relevance-features-v1";
var FEATURE_NAMES = Object.freeze(["lexical_overlap", "entity_overlap", "concept_match", "head_is_target", "from_is_start", "body_has_start", "body_known_fraction", "atom_known", "forward_head", "forward_body_max", "forward_body_min", "backward_head", "backward_body_max", "body_count", "cost_inverse", "is_assertion", "is_rule", "is_edge", "is_bound", "in_degree", "out_degree", "negative_polarity", "positive_polarity", "role_name_overlap", "target_token_overlap", "start_token_overlap", "pool_fraction", "bias_feature", "forward_backward_product", "body_known_backward_product", "direct_request_match", "has_source"]);
var scalar = (value) => typeof value === "string" || typeof value === "number" || typeof value === "boolean";
var words = (value) => String(value ?? "").toLowerCase().split(/[^\p{L}\p{N}_-]+/u).filter(Boolean);
var list = (value) => value === void 0 ? [] : Array.isArray(value) ? value : [value];
var plain = (x) => x && typeof x === "object" && !Array.isArray(x) && (Object.getPrototypeOf(x) === Object.prototype || Object.getPrototypeOf(x) === null);
function assertRankingInput(goal, candidates, { maxCandidates = 1e4 } = {}) {
  if (!plain(goal) || !Array.isArray(candidates) || candidates.length > maxCandidates) throw TypeError("Expected a goal record and a bounded candidate array");
  const seen = /* @__PURE__ */ new Set();
  for (const c of candidates) {
    if (!plain(c) || typeof c.id !== "string" || !c.id || seen.has(c.id) || typeof c.concept !== "string" || !plain(c.roles ?? {})) throw TypeError("Candidates require unique IDs, concepts, and role records");
    seen.add(c.id);
  }
}
function terms(value, out = [], depth = 0) {
  if (depth > 8 || out.length > 1024) return out;
  if (scalar(value)) out.push(String(value));
  else if (Array.isArray(value)) for (const item of value) terms(item, out, depth + 1);
  else if (plain(value)) for (const [key, item] of Object.entries(value)) {
    if (["id", "label", "relevance", "split", "family", "proof", "support", "solution"].includes(key)) continue;
    terms(item, out, depth + 1);
  }
  return out;
}
function endpoints(c) {
  const r = c.roles ?? {};
  if (c.concept === "assertion") return { head: String(r.atom ?? ""), body: [] };
  if (c.concept === "rule") return { head: String(r.head ?? ""), body: list(r.body).map(String) };
  return { head: String(r.to ?? r.target ?? ""), body: list(r.from ?? r.source).map(String) };
}
function boundedDistances(seeds, adj, maxDepth = 4) {
  const d = /* @__PURE__ */ new Map(), queue = [];
  for (const seed of seeds) if (seed && !d.has(seed)) {
    d.set(seed, 0);
    queue.push(seed);
  }
  for (let i = 0; i < queue.length; i++) {
    const at = queue[i], depth = d.get(at);
    if (depth >= maxDepth) continue;
    for (const next of adj.get(at) ?? []) if (!d.has(next)) {
      d.set(next, depth + 1);
      queue.push(next);
    }
  }
  return d;
}
var proximity = (dist, node) => dist.has(node) ? 1 / (1 + dist.get(node)) : 0;
function prepareFeatureContext(goal, candidates) {
  assertRankingInput(goal, candidates);
  const forward = /* @__PURE__ */ new Map(), backward = /* @__PURE__ */ new Map(), known = new Set(list(goal.known).map(String));
  if (goal.start !== void 0) known.add(String(goal.start));
  const add = (map, key, value) => {
    if (!map.has(key)) map.set(key, /* @__PURE__ */ new Set());
    map.get(key).add(value);
  };
  for (const candidate of candidates) {
    const { head, body } = endpoints(candidate);
    for (const from of body) if (from && head) {
      add(forward, from, head);
      add(backward, head, from);
    }
  }
  const target = String(goal.target ?? goal.roles?.target ?? ""), start = String(goal.start ?? ""), gterms = terms(goal), gtokens = new Set(gterms.flatMap(words)), entities = new Set([...list(goal.entities).map(String), target, start, ...known].filter(Boolean));
  return { goal, candidates, known, target, start, gtokens, entities, forward, backward, fd: boundedDistances([...known], forward), bd: boundedDistances([target], backward), gkeys: new Set(Object.keys(goal.roles ?? goal)) };
}
function withContext(goal, candidate, context) {
  const r = candidate.roles ?? {}, values = terms(r), tokens = /* @__PURE__ */ new Set([candidate.concept, ...values.flatMap(words)]), { head, body } = endpoints(candidate), knownFraction = body.length ? body.filter((x) => context.known.has(x)).length / body.length : 0;
  const fHead = proximity(context.fd, head), fBody = body.map((x) => proximity(context.fd, x)), bHead = proximity(context.bd, head), bBody = body.map((x) => proximity(context.bd, x));
  const overlap = [...tokens].filter((x) => context.gtokens.has(x)).length / Math.max(1, tokens.size), entity = values.filter((x) => context.entities.has(x)).length / Math.max(1, values.length), cost = Number(r.cost ?? r.offset ?? 1);
  const targetTokens = new Set(words(context.target)), startTokens = new Set(words(context.start)), roleKeys = Object.keys(r).filter((k) => !["id", "label", "relevance", "split", "family", "proof", "support", "solution"].includes(k));
  return Float64Array.from([
    overlap,
    entity,
    candidate.concept === goal.concept ? 1 : 0,
    head && head === context.target ? 1 : 0,
    body.length && body[0] === context.start ? 1 : 0,
    body.includes(context.start) ? 1 : 0,
    knownFraction,
    context.known.has(String(r.atom ?? "")) ? 1 : 0,
    fHead,
    fBody.length ? Math.max(...fBody) : 0,
    fBody.length ? Math.min(...fBody) : 0,
    bHead,
    bBody.length ? Math.max(...bBody) : 0,
    Math.min(body.length, 8) / 8,
    Number.isFinite(cost) && cost >= 0 ? 1 / (1 + cost) : 0,
    candidate.concept === "assertion" ? 1 : 0,
    candidate.concept === "rule" ? 1 : 0,
    candidate.concept === "edge" ? 1 : 0,
    candidate.concept === "bound" ? 1 : 0,
    Math.min(context.backward.get(head)?.size ?? 0, 16) / 16,
    Math.min(context.forward.get(head)?.size ?? 0, 16) / 16,
    r.polarity === "negative" ? 1 : 0,
    r.polarity === "positive" || r.polarity === void 0 ? 1 : 0,
    roleKeys.filter((k) => context.gkeys.has(k)).length / Math.max(1, roleKeys.length),
    [...tokens].filter((t) => targetTokens.has(t)).length / Math.max(1, targetTokens.size),
    [...tokens].filter((t) => startTokens.has(t)).length / Math.max(1, startTokens.size),
    Math.min(context.candidates.length, 256) / 256,
    1,
    fHead * bHead,
    knownFraction * bHead,
    candidate.concept === goal.requestedConcept ? 1 : 0,
    candidate.source ? 1 : 0
  ]);
}
function encodeFeatures(goal, candidate, pool = [candidate]) {
  return withContext(goal, candidate, prepareFeatureContext(goal, pool));
}
function featureCount(version) {
  if (version === FEATURE_VERSION) return FEATURE_NAMES.length;
  if (version === CORRIDOR_FEATURE_VERSION) return FEATURE_NAMES.length + CORRIDOR_FEATURE_NAMES.length;
  return void 0;
}
function encodePool(goal, candidates, version = FEATURE_VERSION) {
  const context = prepareFeatureContext(goal, candidates);
  if (version === FEATURE_VERSION) return candidates.map((candidate) => withContext(goal, candidate, context));
  if (version !== CORRIDOR_FEATURE_VERSION) throw new TypeError("Unknown intuition feature version");
  const corridor = prepareCorridorFeatures(goal, candidates);
  return candidates.map((candidate) => {
    const core = withContext(goal, candidate, context);
    const features = new Float64Array(featureCount(version));
    features.set(core);
    features.set(corridor(candidate, core), core.length);
    return features;
  });
}
function lexicalScore(goal, candidate) {
  return encodeFeatures(goal, candidate, [candidate])[0];
}
function symbolicScore(features) {
  return 2 * features[3] + features[11] + features[9] + features[6] + features[7];
}
function symbolicCorridorScore(f) {
  if (f[21]) return -1;
  const backward = f[11], forward = f[10];
  if (f[15]) return backward > 0 ? 3 + backward : 0;
  const both = forward > 0 && backward > 0;
  return (both ? 4 : forward > 0 || backward > 0 ? 1 : 0) + 0.25 * f[14] + 0.1 * forward + 0.1 * backward;
}

// lib/intuition/model.mjs
var shape = (fields) => ({ open: false, fields: Object.fromEntries(Object.entries(fields).map(([key, type]) => [key, { type: type.replace(/\?$/, ""), required: !type.endsWith("?") }])) });
var modelSchemas = {
  "intuition.model": shape({ name: "string", format: "number", featureVersion: "string", inputs: "number", hidden: "number", activation: "string", seed: "number", epoch: "number", trainingGroups: "number", validationGroups: "number", trainingDigest: "string", validationLoss: "number" }),
  "intuition.weight": shape({ model: "ref", layer: "string", row: "number", values: "term", bias: "number" })
};
var arr = (x) => Array.isArray(x) ? x : [x];
function loadModel(text) {
  const wires = parseSop(text).wires, errors = validateWires(wires, modelSchemas);
  if (errors.length) throw TypeError(errors.join("; "));
  const roots = wires.filter((w) => w.type === "intuition.model");
  if (roots.length !== 1) throw TypeError("Expected exactly one intuition model");
  const root = roots[0];
  if (root.format !== 1 || root.inputs !== featureCount(root.featureVersion) || !Number.isSafeInteger(root.hidden) || root.hidden < 0 || root.hidden > 128 || root.activation !== (root.hidden ? "tanh" : "linear")) throw TypeError("Unsupported model architecture");
  const rows = wires.filter((w) => w.type === "intuition.weight");
  if (rows.some((r) => r.model.$ref !== root.id.$ref)) throw TypeError("Unknown model owner");
  const hidden = [];
  let output;
  for (const row of rows) {
    const values = arr(row.values);
    if (!Number.isInteger(row.row) || !values.length || values.some((v) => !Number.isFinite(v)) || !Number.isFinite(row.bias)) throw TypeError("Invalid weights");
    if (row.layer === "hidden") {
      if (row.row < 0 || row.row >= root.hidden || hidden[row.row] || values.length !== root.inputs) throw TypeError("Invalid hidden row");
      hidden[row.row] = { weights: Float64Array.from(values), bias: row.bias };
    } else if (row.layer === "output") {
      if (output || row.row !== 0 || values.length !== (root.hidden || root.inputs)) throw TypeError("Invalid output row");
      output = { weights: Float64Array.from(values), bias: row.bias };
    } else throw TypeError("Unknown model layer");
  }
  if (!output || hidden.filter(Boolean).length !== root.hidden) throw TypeError("Incomplete model");
  return Object.freeze({ id: root.name, featureVersion: root.featureVersion, inputs: root.inputs, hidden: Object.freeze(hidden), output, metadata: Object.freeze({ ...root }), source: text });
}
var sigmoid = (x) => x >= 0 ? 1 / (1 + Math.exp(-x)) : Math.exp(x) / (1 + Math.exp(x));
function scoreFeatures(model, features) {
  if (features.length !== model.inputs || Array.from(features).some((x) => !Number.isFinite(x))) throw TypeError("Invalid feature vector");
  const dot = (w, x, b) => {
    for (let i = 0; i < w.length; i++) b += w[i] * x[i];
    return b;
  };
  const encoded = model.hidden.length ? model.hidden.map((h) => Math.tanh(dot(h.weights, features, h.bias))) : features;
  return sigmoid(dot(model.output.weights, encoded, model.output.bias));
}
function rankCandidates({ goal, candidates, model, limit = 16 }) {
  if (!model?.output) throw TypeError("A loaded model is required");
  if (!Number.isSafeInteger(limit) || limit < 0 || limit > 1e4) throw TypeError("Invalid rank limit");
  const features = encodePool(goal, candidates, model.featureVersion);
  const ranked = candidates.map((candidate, i) => ({ candidate, score: scoreFeatures(model, features[i]), index: i })).sort((a, b) => b.score - a.score || a.index - b.index).slice(0, limit).map(({ candidate, score }, index) => ({ candidate, score, rank: index + 1 }));
  return { candidates: ranked, complete: false, examined: candidates.length, modelId: model.id, scope: "supplied-candidate-pool" };
}
function serializeModel({ name, weights, output, bias, outputBias, seed, epoch, trainingGroups, validationGroups, trainingDigest, validationLoss, featureVersion = FEATURE_VERSION }) {
  const inputs = featureCount(featureVersion);
  if (!inputs) throw TypeError("Unknown intuition feature version");
  const ref = { $ref: "model" }, hidden = weights?.length ?? 0;
  return serializeCircuit([{ id: ref, type: "intuition.model", name, format: 1, featureVersion, inputs, hidden, activation: hidden ? "tanh" : "linear", seed, epoch, trainingGroups, validationGroups, trainingDigest, validationLoss }, ...(weights ?? []).map((w, i) => ({ id: { $ref: "hidden_" + i }, type: "intuition.weight", model: ref, layer: "hidden", row: i, values: Array.from(w), bias: bias[i] })), { id: { $ref: "output" }, type: "intuition.weight", model: ref, layer: "output", row: 0, values: Array.from(output), bias: outputBias }]);
}

export {
  symbolicWeightedCorridor,
  CORRIDOR_FEATURE_VERSION,
  FEATURE_VERSION,
  FEATURE_NAMES,
  assertRankingInput,
  prepareFeatureContext,
  encodeFeatures,
  featureCount,
  encodePool,
  lexicalScore,
  symbolicScore,
  symbolicCorridorScore,
  modelSchemas,
  loadModel,
  scoreFeatures,
  rankCandidates,
  serializeModel
};
