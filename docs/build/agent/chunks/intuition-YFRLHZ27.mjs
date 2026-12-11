import {
  collectionSchemas,
  createEpisodeCollector,
  createModelRegistry,
  evaluatePromotion,
  loadCollection,
  prepareTrainingEpisodes
} from "./chunk-X5T5ZC5U.mjs";
import {
  datasetFromSop,
  datasetSchemas,
  datasetToSop,
  generateDataset,
  generateProblem,
  random,
  solveCandidates,
  verifySupport
} from "./chunk-UXJTNZF7.mjs";
import {
  CORRIDOR_FEATURE_VERSION,
  FEATURE_NAMES,
  FEATURE_VERSION,
  assertRankingInput,
  encodeFeatures,
  encodePool,
  featureCount,
  lexicalScore,
  loadModel,
  modelSchemas,
  prepareFeatureContext,
  rankCandidates,
  scoreFeatures,
  serializeModel,
  symbolicCorridorScore,
  symbolicScore,
  symbolicWeightedCorridor
} from "./chunk-JFA7USIQ.mjs";
import "./chunk-S6W3QRNN.mjs";
import "./chunk-3RFJ5VP2.mjs";

// lib/intuition/retrieval.mjs
var terms = (roles) => Object.entries(roles ?? {}).filter(([k]) => !["polarity", "label", "relevance"].includes(k)).flatMap(([, v]) => Array.isArray(v) ? v : [v]).filter((v) => typeof v === "string");
function createCandidateIndex(candidates) {
  assertRankingInput({}, candidates, { maxCandidates: 1e6 });
  const byId = /* @__PURE__ */ new Map(), byEntity = /* @__PURE__ */ new Map();
  for (const original of candidates) {
    const c = structuredClone(original);
    byId.set(c.id, c);
    for (const term of new Set(terms(c.roles))) {
      if (!byEntity.has(term)) byEntity.set(term, []);
      byEntity.get(term).push(c.id);
    }
  }
  return { size: byId.size, retrieve({ goal, limit = 512, maxExamined = 5e3, hops = 2 } = {}) {
    if (!goal || !Number.isSafeInteger(limit) || limit < 1 || limit > 1e4 || !Number.isSafeInteger(maxExamined) || maxExamined < 1 || !Number.isSafeInteger(hops) || hops < 0 || hops > 8) throw TypeError("Invalid retrieval budget");
    const queue = [...new Set([goal.target, goal.start, ...goal.entities ?? [], ...goal.known ?? []].filter((x) => typeof x === "string" && x))].map((entity) => ({ entity, depth: 0 })), visited = /* @__PURE__ */ new Set(), chosen = /* @__PURE__ */ new Map();
    let examined = 0, truncated = false;
    outer: for (let at = 0; at < queue.length; at++) {
      const { entity, depth } = queue[at];
      if (visited.has(entity)) continue;
      visited.add(entity);
      for (const id of byEntity.get(entity) ?? []) {
        if (++examined > maxExamined) {
          examined--;
          truncated = true;
          break outer;
        }
        if (chosen.has(id)) continue;
        const candidate = byId.get(id);
        chosen.set(id, candidate);
        if (chosen.size >= limit) {
          truncated = true;
          break outer;
        }
        if (depth < hops) {
          for (const next of terms(candidate.roles)) if (!visited.has(next)) queue.push({ entity: next, depth: depth + 1 });
        }
      }
    }
    return { candidates: structuredClone([...chosen.values()]), examined, visitedEntities: visited.size, truncated, complete: false, scope: "bounded-entity-neighborhood", indexSize: byId.size };
  } };
}

// lib/intuition/evaluation.mjs
var shape = (fields) => ({ open: false, fields: Object.fromEntries(Object.entries(fields).map(([name, type]) => [name, { type: type.replace(/\?$/, ""), required: !type.endsWith("?") }])) });
var evaluationSchemas = {
  "intuition.training": shape({ seed: "number", trainGroups: "number", validationGroups: "number", testGroups: "number", trainDigest: "string", testDigest: "string", seconds: "number", pythonOnlyTraining: "boolean", runtimeDependencies: "number", selection: "string", testUsedForTraining: "boolean" }),
  "intuition.metric": shape({ split: "string", family: "string", method: "string", k: "number", problems: "number", groups: "number", candidates: "number", recall: "number", precision: "number", proofCoverage: "number", solved: "number", meanVerifierOperations: "number", falseAccepted: "number" }),
  "intuition.latency": shape({ candidates: "number", samples: "number", medianMs: "number", p95Ms: "number", featureCount: "number", parameterCount: "number", node: "string", scope: "string" }),
  "intuition.demo": shape({ problem: "string", family: "string", method: "string", k: "number", solved: "boolean", support: "term?", selected: "term?", operations: "number", status: "string" }),
  "intuition.split": shape({ split: "string", groups: "number", families: "term", digest: "string", sharedGroups: "number", sharedCandidateIds: "number" }),
  "intuition.negative-check": shape({ split: "string", method: "string", problems: "number", falseAccepted: "number", construction: "string" })
};
function rankBaseline({ method, episode, model }) {
  const vectors = encodePool(episode.goal, episode.candidates, method === "symbolic-weighted" ? CORRIDOR_FEATURE_VERSION : model?.featureVersion), rng = random(episode.seed + 991);
  return episode.candidates.map((candidate, i) => ({ candidate, score: method === "lexical" ? vectors[i][0] : method === "symbolic-local" ? symbolicScore(vectors[i]) : method === "symbolic-corridor" ? symbolicCorridorScore(vectors[i]) : method === "symbolic-weighted" ? symbolicWeightedCorridor(vectors[i]) : method === "random" ? rng() : scoreFeatures(model, vectors[i]), index: i })).sort((a, b) => b.score - a.score || a.index - b.index);
}
function evaluateDataset(episodes, { neural, linear, ks = [4, 8, 12, 24] } = {}) {
  const rows = [];
  const families = ["all", ...new Set(episodes.map((e) => e.family))];
  for (const family of families) {
    const set = family === "all" ? episodes : episodes.filter((e) => e.family === family);
    if (!set.length) continue;
    for (const method of ["random", "lexical", "symbolic-local", "symbolic-corridor", "linear", "neural"]) {
      const ranking = set.map((episode) => ({ episode, ranked: rankBaseline({ method, episode, model: method === "linear" ? linear : neural }) }));
      for (const k of ks) {
        let recall = 0, precision = 0, coverage = 0, solved = 0, operations = 0, candidates = 0, falseAccepted = 0;
        for (const { episode, ranked } of ranking) {
          const positive = new Set(episode.labels.filter((l) => l.relevance === 1).map((l) => l.candidate)), selected = ranked.slice(0, k).map((r) => r.candidate), retrieved = selected.filter((c) => positive.has(c.id)).length;
          recall += retrieved / Math.max(1, positive.size);
          precision += retrieved / Math.max(1, selected.length);
          coverage += retrieved === positive.size ? 1 : 0;
          const checked = solveCandidates(episode.goal, selected), full = solveCandidates(episode.goal, episode.candidates);
          solved += checked.solved ? 1 : 0;
          falseAccepted += checked.solved && !full.solved ? 1 : 0;
          operations += checked.operations;
          candidates += episode.candidates.length;
        }
        rows.push({ split: set[0].split, family, method, k, problems: set.length, groups: new Set(set.map((e) => e.group)).size, candidates, recall: recall / set.length, precision: precision / set.length, proofCoverage: coverage / set.length, solved: solved / set.length, meanVerifierOperations: operations / set.length, falseAccepted });
      }
    }
  }
  return rows;
}
export {
  CORRIDOR_FEATURE_VERSION,
  FEATURE_NAMES,
  FEATURE_VERSION,
  collectionSchemas,
  createCandidateIndex,
  createEpisodeCollector,
  createModelRegistry,
  datasetFromSop,
  datasetSchemas,
  datasetToSop,
  encodeFeatures,
  encodePool,
  evaluateDataset,
  evaluatePromotion,
  evaluationSchemas,
  featureCount,
  generateDataset,
  generateProblem,
  lexicalScore,
  loadCollection,
  loadModel,
  modelSchemas,
  prepareFeatureContext,
  prepareTrainingEpisodes,
  rankBaseline,
  rankCandidates,
  scoreFeatures,
  serializeModel,
  solveCandidates,
  symbolicCorridorScore,
  symbolicScore,
  verifySupport
};
