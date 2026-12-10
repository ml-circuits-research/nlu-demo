// lib/intuition/features.mjs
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
function encodePool(goal, candidates) {
  const context = prepareFeatureContext(goal, candidates);
  return candidates.map((c) => withContext(goal, c, context));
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

export {
  FEATURE_VERSION,
  FEATURE_NAMES,
  assertRankingInput,
  prepareFeatureContext,
  encodeFeatures,
  encodePool,
  lexicalScore,
  symbolicScore,
  symbolicCorridorScore
};
