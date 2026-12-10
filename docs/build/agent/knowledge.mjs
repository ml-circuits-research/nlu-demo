import {
  enumerateRetrievalFrontiers,
  lookupGoalPattern,
  relevantRetrievalPatterns
} from "./chunks/chunk-B7CL7QSV.mjs";
import {
  convertKnowledgeDataset,
  defaultKnowledgeLimits,
  knowledgeLimits,
  knowledgeReport,
  knowledgeReportSchemas,
  normalizeFact,
  packageRelativePath,
  packageSchemas,
  parseContext,
  parseCsv,
  parseKnowledgePackage,
  parseNativeFacts,
  parseObservation,
  prepareKnowledgePackage,
  readInterchangeSop,
  readZipFiles,
  serializeNativeFacts,
  throwIfAborted,
  validateFact,
  withDeadline
} from "./chunks/chunk-3TWNDIAG.mjs";
import {
  require_sql_wasm_browser
} from "./chunks/chunk-FFFDM2S2.mjs";
import {
  sha256
} from "./chunks/chunk-UW34FR44.mjs";
import "./chunks/chunk-HX24CL76.mjs";
import {
  assertRankingInput,
  loadModel,
  rankCandidates
} from "./chunks/chunk-SYUERZ3C.mjs";
import {
  checkSemanticGoal,
  createValueWriter,
  data,
  decodeValueReference,
  emitSemantic,
  isGround,
  isRef,
  isVar,
  matchRecord,
  stableKey,
  unboxData
} from "./chunks/chunk-75ODHX5A.mjs";
import {
  __toESM,
  parseSop,
  serializeCircuit,
  validateWires
} from "./chunks/chunk-3RFJ5VP2.mjs";

// knowledge/browser.mjs
var import_sql_wasm_browser = __toESM(require_sql_wasm_browser(), 1);

// knowledge/sqlite-core.mjs
var IMPORT_POLICIES = /* @__PURE__ */ new Set(["reject-conflict", "same-source-newer"]);
function validateMetadata({ source, observedAt }) {
  if (typeof source !== "string" || !source.trim() || !(observedAt === null || Number.isFinite(observedAt) && observedAt >= 0))
    throw new TypeError("Import entries require a nonempty source and observedAt as a finite nonnegative time or null");
}
function decideEntry(incoming, existing, policy) {
  if (!existing)
    return { kind: "insert", reason: "new_identity" };
  const sameFact = stableKey(incoming.fact) === stableKey(existing.fact);
  if (incoming.source !== existing.source)
    return { kind: "reject", reason: "different_source" };
  const newer = incoming.observedAt !== null && (existing.observedAt === null || incoming.observedAt > existing.observedAt);
  if (sameFact)
    return newer ? { kind: "refresh", reason: "newer_same_fact_evidence" } : { kind: "unchanged", reason: "same_fact_no_newer_evidence" };
  if (policy === "reject-conflict")
    return { kind: "reject", reason: "different_fact" };
  if (incoming.observedAt === null || existing.observedAt === null)
    return { kind: "reject", reason: "unknown_observation_order" };
  if (!newer)
    return { kind: "reject", reason: "not_strictly_newer" };
  return { kind: "update", reason: "newer_same_source_fact" };
}
function createSqliteFactStore(db, { catalog, source = "knowledge", clock = () => Date.now() }) {
  if (!catalog?.facts || typeof source !== "string" || !source || typeof clock !== "function")
    throw new TypeError("Store catalog, source and clock are required");
  let closed = false;
  db.exec("PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS metadata (name TEXT PRIMARY KEY, value INTEGER NOT NULL); INSERT OR IGNORE INTO metadata VALUES ('generation',0); CREATE TABLE IF NOT EXISTS facts (id INTEGER PRIMARY KEY, identity TEXT UNIQUE NOT NULL, concept TEXT NOT NULL, sop TEXT NOT NULL, observed_at REAL, source TEXT NOT NULL); CREATE INDEX IF NOT EXISTS idx_facts_concept ON facts(concept,id); CREATE TABLE IF NOT EXISTS roles (fact_id INTEGER NOT NULL REFERENCES facts(id) ON DELETE CASCADE, role TEXT NOT NULL, value TEXT NOT NULL, PRIMARY KEY(fact_id,role)); CREATE INDEX IF NOT EXISTS idx_roles_lookup ON roles(role,value,fact_id);");
  db.prepare("INSERT OR IGNORE INTO metadata(name,value) VALUES ('store-id',?)").run(globalThis.crypto.randomUUID());
  const storeId = String(db.prepare("SELECT value FROM metadata WHERE name='store-id'").get().value);
  const readClock = () => {
    const now = clock();
    if (!Number.isFinite(now) || now < 0)
      throw new TypeError("Invalid repository clock");
    return now;
  };
  db.prepare("INSERT OR IGNORE INTO metadata(name,value) VALUES ('generation-time',?)").run(readClock());
  const assertOpen = () => {
    if (closed)
      throw new Error("Fact store is closed");
  };
  const generation = () => Number(db.prepare("SELECT value FROM metadata WHERE name='generation'").get().value);
  const snapshotOf = (value) => storeId + ":" + value;
  const identity = (fact) => {
    const definition = catalog.facts.get(fact.concept);
    return definition.mode !== "receipt" && definition.keys.length ? stableKey([fact.concept, ...definition.keys.map((key) => fact[key])]) : stableKey(fact);
  };
  const decode = (row) => {
    const fact = (/^@[^ ]+ kb\.fact /u.test(row.sop) ? parseNativeFacts(row.sop, { catalog }) : parseObservation(row.sop)).facts[0];
    validateFact(fact, catalog);
    return { id: "stored_" + row.id, fact, observedAt: row.observed_at, source: row.source };
  };
  const upsert = db.prepare("INSERT INTO facts(identity,concept,sop,observed_at,source) VALUES (?,?,?,?,?) ON CONFLICT(identity) DO UPDATE SET concept=excluded.concept,sop=excluded.sop,observed_at=excluded.observed_at,source=excluded.source RETURNING id");
  const removeRoles = db.prepare("DELETE FROM roles WHERE fact_id=?");
  const insertRole = db.prepare("INSERT INTO roles(fact_id,role,value) VALUES (?,?,?)");
  const findIdentity = db.prepare("SELECT * FROM facts WHERE identity=?");
  function normalizeEntries(entries, latestObservation) {
    if (!Array.isArray(entries))
      throw new TypeError("Import entries must be an array");
    return entries.map((entry) => {
      if (!entry || typeof entry !== "object" || Array.isArray(entry) || !Object.hasOwn(entry, "fact") || !Object.hasOwn(entry, "source") || !Object.hasOwn(entry, "observedAt"))
        throw new TypeError("Each import entry requires fact, source and observedAt");
      validateMetadata(entry);
      if (latestObservation !== void 0 && entry.observedAt !== null && entry.observedAt > latestObservation)
        throw new TypeError("Imported evidence cannot be observed in the future");
      const fact = normalizeFact(entry.fact);
      validateFact(fact, catalog);
      if (!isGround(fact) || Object.values(fact).some(isRef))
        throw new TypeError("Imported facts must contain ground values");
      return { fact, source: entry.source, observedAt: entry.observedAt };
    });
  }
  function writeEntry(entry) {
    const { fact, observedAt, source: origin } = entry;
    const id = upsert.get(identity(fact), fact.concept, serializeNativeFacts([fact]), observedAt, origin).id;
    removeRoles.run(id);
    for (const [role, value] of Object.entries(fact))
      if (role !== "concept")
        insertRole.run(id, role, stableKey(value));
  }
  function advanceGeneration(now) {
    db.exec("UPDATE metadata SET value=value+1 WHERE name='generation'");
    db.prepare("UPDATE metadata SET value=? WHERE name='generation-time'").run(now);
  }
  function checkedOptions({ policy = "reject-conflict", expectedSnapshot } = {}) {
    if (!IMPORT_POLICIES.has(policy))
      throw new TypeError("Unknown import policy");
    if (expectedSnapshot !== void 0 && (typeof expectedSnapshot !== "string" || !expectedSnapshot))
      throw new TypeError("expectedSnapshot must be a nonempty snapshot identity");
    return { policy, expectedSnapshot };
  }
  function checkExpectedSnapshot(expected, actual) {
    if (expected !== void 0 && expected !== actual) {
      const error = new Error("Knowledge store changed after the import preview");
      error.code = "stale_snapshot";
      throw error;
    }
  }
  function planImport(entries, { policy, expectedSnapshot }) {
    const current = generation(), snapshot = snapshotOf(current);
    checkExpectedSnapshot(expectedSnapshot, snapshot);
    const groups = /* @__PURE__ */ new Map();
    for (const [index, entry] of entries.entries()) {
      const key = identity(entry.fact);
      if (!groups.has(key))
        groups.set(key, []);
      groups.get(key).push({ index, entry, content: stableKey(entry) });
    }
    const decisions = new Array(entries.length);
    for (const [key, group] of groups) {
      if (new Set(group.map((item) => item.content)).size > 1) {
        for (const item of group)
          decisions[item.index] = { index: item.index, identity: key, kind: "reject", reason: "conflicting_batch_identity" };
        continue;
      }
      const row = findIdentity.get(key), choice = decideEntry(group[0].entry, row ? decode(row) : null, policy);
      decisions[group[0].index] = { index: group[0].index, identity: key, ...choice };
      for (const item of group.slice(1))
        decisions[item.index] = { index: item.index, identity: key, kind: "unchanged", reason: "duplicate_batch_entry" };
    }
    const counts = { insert: 0, update: 0, refresh: 0, unchanged: 0, reject: 0 };
    for (const decision of decisions)
      counts[decision.kind]++;
    return { ok: counts.reject === 0, policy, snapshot, generation: current, counts, decisions, source };
  }
  async function previewImport(rawEntries, options = {}) {
    assertOpen();
    const entries = normalizeEntries(rawEntries, readClock()), settings = checkedOptions(options);
    db.exec("BEGIN");
    try {
      const report = planImport(entries, settings);
      db.exec("COMMIT");
      return report;
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }
  async function importEntries(rawEntries, options = {}) {
    assertOpen();
    const now = readClock(), entries = normalizeEntries(rawEntries, now), settings = checkedOptions(options);
    db.exec("BEGIN IMMEDIATE");
    try {
      const report = planImport(entries, settings);
      if (!report.ok) {
        const error = new Error("Knowledge import conflicts with existing evidence or within the batch");
        error.code = "import_conflict";
        error.report = report;
        throw error;
      }
      let imported = 0;
      for (const decision of report.decisions) {
        if (!["insert", "update", "refresh"].includes(decision.kind))
          continue;
        writeEntry(entries[decision.index]);
        imported++;
      }
      if (imported)
        advanceGeneration(now);
      const current = generation();
      db.exec("COMMIT");
      return { ...report, previousSnapshot: report.snapshot, snapshot: snapshotOf(current), generation: current, imported };
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }
  async function importUncheckedEntries(rawEntries) {
    assertOpen();
    const incoming = [...new Map(normalizeEntries(rawEntries).map((entry) => [stableKey(entry.fact), entry])).values()];
    const identities = /* @__PURE__ */ new Map();
    for (const entry of incoming) {
      const key = identity(entry.fact), prior = identities.get(key);
      if (prior !== void 0 && prior !== stableKey(entry.fact))
        throw new TypeError("Conflicting imported state identities");
      identities.set(key, stableKey(entry.fact));
    }
    const now = readClock();
    db.exec("BEGIN IMMEDIATE");
    try {
      for (const entry of incoming)
        writeEntry(entry);
      if (incoming.length)
        advanceGeneration(now);
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
    return { imported: incoming.length, generation: generation(), source };
  }
  async function importFacts(facts, { observedAt = null, source: origin = source } = {}) {
    if (!Array.isArray(facts))
      throw new TypeError("Imported facts must be an array");
    validateMetadata({ source: origin, observedAt });
    return importUncheckedEntries(facts.map((fact) => ({ fact, source: origin, observedAt })));
  }
  async function importSop(text, { observedAt = null, source: origin = source } = {}) {
    validateMetadata({ source: origin, observedAt });
    const native = parseSop(text).wires.some((wire) => wire.type === "kb.fact" || wire.type === "kb.evidence");
    if (!native)
      return importFacts(parseContext(text), { observedAt, source: origin });
    const parsed = parseNativeFacts(text, { catalog });
    return importUncheckedEntries(parsed.entries.map((entry) => ({
      fact: entry.fact,
      source: entry.observedAt === null ? origin : entry.source,
      observedAt: entry.observedAt === null ? observedAt : entry.observedAt
    })));
  }
  function queryParts(pattern) {
    const wanted = normalizeFact(pattern);
    validateFact(wanted, catalog, { partial: true, variablesAllowed: true });
    const keys = catalog.facts.get(wanted.concept).keys;
    const exact = keys.length && keys.every((key) => Object.hasOwn(wanted, key) && isGround(wanted[key])) && catalog.facts.get(wanted.concept).mode !== "receipt";
    const bound = Object.entries(wanted).filter(([role, value]) => role !== "concept" && isGround(value)).map(([role, value]) => [role, stableKey(value)]);
    let base = { from: "facts f INDEXED BY idx_facts_concept", where: "f.concept=?", params: [wanted.concept], order: "f.id" };
    if (exact)
      base = { from: "facts f", where: "f.identity=?", params: [identity(wanted)], order: "f.id" };
    else if (bound.length) {
      const sample = db.prepare("SELECT COUNT(*) AS n FROM (SELECT fact_id FROM roles INDEXED BY idx_roles_lookup WHERE role=? AND value=? LIMIT 33)");
      const ranked = bound.map(([role, value]) => ({ role, value, n: sample.get(role, value).n })).sort((a, b) => a.n - b.n);
      if (ranked[0].n < 33) {
        const anchor = ranked[0];
        base = { from: "roles r INDEXED BY idx_roles_lookup JOIN facts f ON f.id=r.fact_id", where: "r.role=? AND r.value=?", params: [anchor.role, anchor.value], order: "r.fact_id" };
      }
    }
    const filters = ["c.concept=?"], filterParams = [wanted.concept];
    for (const [role, value] of bound) {
      filters.push("EXISTS (SELECT 1 FROM roles b WHERE b.fact_id=c.id AND b.role=? AND b.value=?)");
      filterParams.push(role, value);
    }
    const variables = /* @__PURE__ */ new Map();
    for (const [role, value] of Object.entries(wanted)) {
      if (!isVar(value))
        continue;
      const previous = variables.get(value.$var);
      if (previous !== void 0) {
        filters.push("EXISTS (SELECT 1 FROM roles a JOIN roles b ON b.fact_id=a.fact_id AND b.value=a.value WHERE a.fact_id=c.id AND a.role=? AND b.role=?)");
        filterParams.push(previous, role);
      } else
        variables.set(value.$var, role);
    }
    const sql = "WITH candidates AS MATERIALIZED (SELECT f.* FROM " + base.from + " WHERE " + base.where + " AND " + base.order + ">? ORDER BY " + base.order + " LIMIT ?) SELECT c.*, (" + filters.join(" AND ") + ") AS matched FROM candidates c ORDER BY c.id";
    return { wanted, sql, baseParams: base.params, filterParams };
  }
  async function query(pattern, { limit = 100, cursor = null, snapshot = null, maxExamined = 1e4 } = {}) {
    assertOpen();
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 1e4)
      throw new TypeError("Query page limit must be 1..10000");
    if (!Number.isSafeInteger(maxExamined) || maxExamined < 1 || maxExamined > 1e6)
      throw new TypeError("Query maxExamined must be 1..1000000");
    const normalized = normalizeFact(pattern);
    const signature = await sha256(stableKey(normalized));
    assertOpen();
    const { wanted, sql, baseParams, filterParams } = queryParts(normalized);
    db.exec("BEGIN");
    try {
      const current = generation(), currentSnapshot = snapshotOf(current);
      let after = 0;
      if (snapshot !== null && snapshot !== currentSnapshot) {
        const error = new Error("Store snapshot changed");
        error.code = "stale_cursor";
        throw error;
      }
      if (cursor !== null) {
        if (typeof cursor !== "string")
          throw new TypeError("Invalid store cursor");
        const [owner, version, last2, queryKey, ...extra] = cursor.split(":");
        if (extra.length || owner !== storeId || !/^\d+$/.test(version) || !/^\d+$/.test(last2) || queryKey !== signature)
          throw new TypeError("Cursor does not belong to this query");
        if (Number(version) !== current) {
          const error = new Error("Store changed between query pages");
          error.code = "stale_cursor";
          throw error;
        }
        after = Number(last2);
        if (!Number.isSafeInteger(after))
          throw new TypeError("Invalid cursor position");
      }
      const rows = db.prepare(sql).iterate(...baseParams, after, maxExamined, ...filterParams), records = [];
      let last = after, examined = 0, hasMore = false;
      for (const row of rows) {
        examined++;
        if (!row.matched) {
          last = Number(row.id);
          continue;
        }
        const decoded = decode(row);
        if (!matchRecord(wanted, decoded.fact, /* @__PURE__ */ new Map())) {
          last = Number(row.id);
          continue;
        }
        if (records.length === limit) {
          hasMore = true;
          break;
        }
        records.push(decoded);
        last = Number(row.id);
      }
      const budgetExhausted = examined === maxExamined;
      hasMore ||= budgetExhausted;
      const nextCursor = hasMore ? storeId + ":" + current + ":" + last + ":" + signature : null;
      const observedAt = Number(db.prepare("SELECT value FROM metadata WHERE name='generation-time'").get().value);
      db.exec("COMMIT");
      return { records, generation: current, source, complete: !hasMore, cursor: nextCursor, nextCursor, snapshot: currentSnapshot, observedAt, from: after, examined, budgetExhausted };
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }
  async function explain(pattern) {
    assertOpen();
    const { sql, baseParams, filterParams } = queryParts(pattern);
    return db.prepare("EXPLAIN QUERY PLAN " + sql).all(...baseParams, 0, 1e4, ...filterParams).map((row) => row.detail);
  }
  return {
    query,
    explain,
    importFacts,
    importSop,
    previewImport,
    importEntries,
    info: async () => {
      assertOpen();
      const current = generation();
      return { backend: "sqlite", generation: current, snapshot: snapshotOf(current), count: Number(db.prepare("SELECT COUNT(*) AS count FROM facts").get().count), source };
    },
    close: async () => {
      if (!closed) {
        db.close();
        closed = true;
      }
    }
  };
}

// knowledge/fact-store.mjs
var shape = (fields) => ({ open: false, fields: Object.fromEntries(Object.entries(fields).map(([name, type]) => [name, { type: type.replace(/\?$/, ""), required: !type.endsWith("?") }])) });
var storeSchemas = {
  "store.packet": shape({ operation: "string", status: "string", payload: "ref" }),
  "store.environment": shape({ node: "string", platform: "string", arch: "string", facts: "number" }),
  "store.benchmark": shape({ name: "string", facts: "number", milliseconds: "number", returned: "number?", examined: "number?", matches: "number?", bytes: "number?", equal: "boolean?" })
};
function encodeStorePacket(operation, payload, status = "request") {
  if (!["request", "ok", "error"].includes(status) || typeof operation !== "string" || !operation)
    throw new TypeError("Invalid store packet envelope");
  const writer = createValueWriter("store_value"), value = writer.write(data(payload));
  return serializeCircuit([{ id: { $ref: "packet" }, type: "store.packet", operation, status, payload: value }]) + emitSemantic(writer.wires);
}
function decodeStorePacket(text, { operation, status } = {}) {
  const wires = parseSop(text).wires, root = wires[0];
  if (root?.type !== "store.packet")
    throw new TypeError("Expected a store.packet");
  const errors = validateWires([root], storeSchemas);
  if (errors.length)
    throw new TypeError(errors.join("; "));
  if (operation !== void 0 && root.operation !== operation)
    throw new TypeError("Store operation mismatch");
  if (status !== void 0 && root.status !== status)
    throw new TypeError("Store status mismatch");
  if (!["request", "ok", "error"].includes(root.status))
    throw new TypeError("Invalid store status");
  const carriers = wires.slice(1), checked = checkSemanticGoal(emitSemantic(carriers), { mode: "context" });
  if (!checked.ok)
    throw new TypeError("Invalid store value circuit");
  const used = /* @__PURE__ */ new Set(), decoded = decodeValueReference(root.payload, new Map(carriers.map((w) => [w.id.$ref, w])), { used });
  if (!decoded.handled || carriers.some((w) => !used.has(w.id.$ref)))
    throw new TypeError("Unbound store payload values");
  return { operation: root.operation, status: root.status, payload: unboxData(decoded.value) };
}
function createRemoteFactStore({ url, fetch: request = globalThis.fetch }) {
  if (typeof request !== "function" || typeof url !== "string" || !url)
    throw new TypeError("A fact-store URL and fetch implementation are required");
  async function exchange(operation, payload, signal) {
    const response = await request(url.replace(/\/$/, "") + "/" + operation, { method: "POST", headers: { "Content-Type": "text/plain; charset=utf-8" }, body: encodeStorePacket(operation, payload), signal });
    const packet = decodeStorePacket(await response.text(), { operation });
    if (!response.ok || packet.status !== "ok") {
      const error = new Error(packet.payload.message ?? "Fact-store request failed");
      error.code = packet.payload.code ?? "store_error";
      throw error;
    }
    return packet.payload;
  }
  return { query: (pattern, options = {}) => {
    const { signal, ...queryOptions } = options;
    return exchange("query", { pattern, options: queryOptions }, signal);
  }, importSop: (text, options = {}) => exchange("import", { text, options }), info: () => exchange("info", {}), close: async () => {
  } };
}
async function hydrateFromStore(state, store, pattern, options = {}) {
  const page = await store.query(pattern, options), metadataByFact = new Map(page.records.map((row) => [stableKey(row.fact), { observedAt: row.observedAt, source: row.source }]));
  const update = state.integrate(page.records.map((row) => row.fact), { metadataByFact });
  return { ...page, update };
}

// knowledge/knowledge-zip.mjs
var packages = /* @__PURE__ */ new WeakMap();
async function loadKnowledgeZip(input, { manifestPath = "manifest.sop", limits: overrides } = {}) {
  const limits = knowledgeLimits(overrides);
  packageRelativePath(manifestPath);
  const files = await readZipFiles(input, { maxBytes: limits.maxBytes, maxFiles: limits.maxDatasets * 2 + 20 });
  const root = manifestPath.slice(0, manifestPath.lastIndexOf("/") + 1);
  const read = (path) => {
    const content2 = files.get(path);
    if (content2 === void 0) throw new TypeError("ZIP entry is missing: " + path);
    return content2;
  };
  const manifestText = read(manifestPath);
  const manifestSop = readInterchangeSop(manifestText, "knowledge");
  const manifest = parseKnowledgePackage(manifestSop, { limits });
  const catalogText = read(root + manifest.catalog);
  const datasets = new Map(manifest.datasets.map((dataset) => [dataset.path, read(root + dataset.path)]));
  const prepared = prepareKnowledgePackage({
    manifestText: manifestSop,
    catalogText: readInterchangeSop(catalogText, "catalog"),
    datasets: new Map(manifest.datasets.map((dataset) => [dataset.path, dataset.format === "sop" ? readInterchangeSop(datasets.get(dataset.path), "knowledge") : datasets.get(dataset.path)])),
    limits
  });
  const encode = new TextEncoder();
  const framed = [["manifest", manifestText], [manifest.catalog, catalogText], ...datasets].map(([name, value]) => encode.encode(encode.encode(name).length + ":" + name + ":" + encode.encode(value).length + ":" + value));
  const content = new Uint8Array(framed.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of framed) {
    content.set(part, offset);
    offset += part.length;
  }
  const digest2 = await sha256(content);
  const result = Object.freeze({ ...prepared, digest: digest2 });
  packages.set(result, { entries: structuredClone(prepared.entries), policy: manifest.policy, digest: digest2 });
  return result;
}
function getPackage(packageHandle) {
  const compiled = packages.get(packageHandle);
  if (!compiled) throw new TypeError("Load a knowledge ZIP before importing its assertions");
  return compiled;
}
async function previewKnowledgeZip(packageHandle, { store } = {}) {
  const { entries, policy, digest: digest2 } = getPackage(packageHandle);
  return { ...await store.previewImport(structuredClone(entries), { policy }), digest: digest2 };
}
async function importKnowledgeZip(packageHandle, { store, expectedSnapshot, expectedDigest } = {}) {
  const { entries, policy, digest: digest2 } = getPackage(packageHandle);
  if (expectedDigest !== void 0 && expectedDigest !== digest2) {
    const error = new Error("Package content differs from the reviewed digest");
    error.code = "stale_package";
    throw error;
  }
  return { ...await store.importEntries(structuredClone(entries), { policy, expectedSnapshot }), digest: digest2 };
}

// knowledge/relevance-horn.mjs
var hornPremiseSchemaText = `
@premise fact.spec concept="premise" mode="state"
@premise_id fact.slot fact=$premise role="identity" datatype="string" required=true
@premise_problem fact.slot fact=$premise role="problem" datatype="string" required=true
@premise_kind fact.slot fact=$premise role="kind" datatype="string" required=true
@premise_head fact.slot fact=$premise role="head" datatype="string" required=true
@premise_body fact.slot fact=$premise role="body" datatype="Strings" required=true
@premise_sign fact.slot fact=$premise role="sign" datatype="string" required=true
@premise_key fact.key fact=$premise role="identity" order=1
`;
function premiseFact(candidate, problem) {
  if (!["assertion", "rule"].includes(candidate?.concept) || !["positive", "negative"].includes(candidate.roles.polarity ?? "positive")) throw TypeError("Expected a signed ground Horn premise");
  return { concept: "premise", identity: candidate.id, problem, kind: candidate.concept, head: candidate.roles.head ?? candidate.roles.atom, body: candidate.roles.body ?? [], sign: candidate.roles.polarity ?? "positive" };
}
function hornCandidateFromFact({ fact }) {
  if (fact?.concept !== "premise") return null;
  if (!["assertion", "rule"].includes(fact.kind) || !["positive", "negative"].includes(fact.sign)) throw TypeError("Unknown stored premise semantics");
  return { id: fact.identity, concept: fact.kind, roles: { ...fact.kind === "rule" ? { head: fact.head, body: unboxData(fact.body) } : { atom: fact.head }, polarity: fact.sign } };
}
var literal = (atom, polarity) => polarity === "negative" ? atom.startsWith("~") ? atom.slice(1) : "~" + atom : atom;
function hornInputFromCandidates(goal, candidates) {
  if (goal?.concept !== "prove" || typeof goal.target !== "string") throw TypeError("A Horn proof goal is required");
  const facts = [], rules = [];
  for (const candidate of candidates) {
    if (candidate.concept === "assertion") facts.push(literal(candidate.roles.atom, candidate.roles.polarity));
    else if (candidate.concept === "rule") {
      if (candidate.roles.polarity === "negative") throw TypeError("The negation of an implication is outside this Horn adapter");
      rules.push({ id: candidate.id, when: candidate.roles.body, then: candidate.roles.head });
    } else throw TypeError("Unsupported candidate in Horn adapter");
  }
  return { facts: [...new Set(facts)], rules, query: goal.target };
}
function hornProofSupportIds(proof, candidates) {
  const ids = /* @__PURE__ */ new Set();
  for (const step of proof) {
    if (step.rule) {
      if (!candidates.some((c) => c.id === step.rule && c.concept === "rule")) throw Error("Proof refers to an unavailable rule");
      ids.add(step.rule);
    } else {
      const fact = candidates.find((c) => c.concept === "assertion" && literal(c.roles.atom, c.roles.polarity) === step.literal);
      if (!fact) throw Error("Proof refers to an unavailable assertion");
      ids.add(fact.id);
    }
  }
  return [...ids];
}

// knowledge/relevance-store.mjs
var relevanceBudgetDefaults = Object.freeze({
  maxPages: 8,
  maxExamined: 4096,
  maxReturned: 1024,
  maxRecords: 1024,
  maxCandidates: 512,
  pageSize: 128,
  pageExamined: 512,
  maxMillis: 200,
  maxRecordBytes: 65536,
  maxPoolBytes: 4194304,
  maxCheckpointBytes: 16777216
});
var caps = Object.freeze({
  maxPages: 1e4,
  maxExamined: 1e6,
  maxReturned: 1e6,
  maxRecords: 1e4,
  maxCandidates: 1e4,
  pageSize: 1e4,
  pageExamined: 1e6,
  maxMillis: 2147483647,
  maxRecordBytes: 1048576,
  maxPoolBytes: 16777216,
  maxCheckpointBytes: 33554432
});
var plain = (value) => value !== null && typeof value === "object" && !Array.isArray(value) && [Object.prototype, null].includes(Object.getPrototypeOf(value));
var clone = (value) => structuredClone(value);
var encoder = new TextEncoder();
var bytes = (text) => encoder.encode(text).byteLength;
var number = (value, min, max) => Number.isSafeInteger(value) && value >= min && value <= max;
var fail = (code, message) => {
  const error = new TypeError(message);
  error.code = code;
  throw error;
};
function finiteValue(value, label, { maxDepth = 16, maxNodes = 16384 } = {}) {
  const ancestors = /* @__PURE__ */ new Set();
  let nodes = 0;
  function visit(item, depth) {
    if (++nodes > maxNodes || depth > maxDepth) fail("relevance_value_bound", label + " exceeds the structural bound");
    if (item === null || typeof item === "string" || typeof item === "boolean" || typeof item === "number" && Number.isFinite(item)) return;
    if (!Array.isArray(item) && !plain(item) || ancestors.has(item)) fail("relevance_invalid_value", label + " must contain finite, acyclic data");
    ancestors.add(item);
    for (const child of Object.values(item)) visit(child, depth + 1);
    ancestors.delete(item);
  }
  visit(value, 0);
}
function budgetsOf(input = {}) {
  if (!plain(input)) fail("relevance_invalid_budget", "Budgets must be a record");
  for (const key of Object.keys(input)) if (!Object.hasOwn(caps, key)) fail("relevance_invalid_budget", "Unknown relevance budget: " + key);
  const value = { ...relevanceBudgetDefaults, ...input };
  for (const [key, bound] of Object.entries(value)) if (!number(bound, 1, caps[key])) fail("relevance_invalid_budget", key + " is outside its supported bound");
  if (value.maxCandidates > value.maxRecords) fail("relevance_invalid_budget", "maxCandidates cannot exceed maxRecords");
  return value;
}
function checkedSelectors(selectors, catalog) {
  if (!Array.isArray(selectors) || selectors.length < 1 || selectors.length > 128) fail("relevance_invalid_selector", "Provide 1..128 indexed selectors");
  const ids = /* @__PURE__ */ new Set(), patterns = /* @__PURE__ */ new Set();
  return selectors.map((selector) => {
    if (!plain(selector) || typeof selector.id !== "string" || !selector.id || selector.id.length > 256 || ids.has(selector.id) || !plain(selector.pattern))
      fail("relevance_invalid_selector", "Each selector requires a unique ID and a fact pattern");
    finiteValue(selector.pattern, "Selector", { maxNodes: 1024 });
    if (bytes(stableKey(selector.pattern)) > 65536) fail("relevance_invalid_selector", "Selector is too large");
    const pattern = normalizeFact(selector.pattern);
    if (!isGround(pattern) || Object.values(pattern).some(isRef)) fail("relevance_invalid_selector", "Selectors must bind a concept and contain only ground role values");
    if (catalog) validateFact(pattern, catalog, { partial: true });
    const key = stableKey(pattern);
    if (patterns.has(key)) fail("relevance_invalid_selector", "Duplicate selector pattern");
    ids.add(selector.id);
    patterns.add(key);
    return { id: selector.id, pattern };
  });
}
async function digest(text) {
  if (!globalThis.crypto?.subtle) fail("relevance_crypto_unavailable", "Web Crypto SHA-256 is required for continuation binding");
  const value = await globalThis.crypto.subtle.digest("SHA-256", encoder.encode(text));
  return Array.from(new Uint8Array(value), (item) => item.toString(16).padStart(2, "0")).join("");
}
function identityFor(record, catalog) {
  const definition = catalog?.facts.get(record.fact.concept);
  return definition && definition.mode !== "receipt" && definition.keys.length ? stableKey([record.fact.concept, ...definition.keys.map((key) => record.fact[key])]) : stableKey(record.fact);
}
function checkRecord(row, pattern, catalog, maxRecordBytes) {
  if (!plain(row) || typeof row.id !== "string" || !row.id || !plain(row.fact) || typeof row.source !== "string" || !row.source.trim() || !(row.observedAt === null || Number.isFinite(row.observedAt) && row.observedAt >= 0))
    fail("relevance_store_protocol", "A fact-store record requires ID, fact, source and observation time");
  finiteValue(row, "Fact-store record");
  if (bytes(stableKey(row)) > maxRecordBytes) fail("relevance_record_too_large", "A returned record exceeds maxRecordBytes");
  const record = { id: row.id, fact: normalizeFact(row.fact), source: row.source, observedAt: row.observedAt };
  if (!isGround(record.fact) || Object.values(record.fact).some(isRef)) fail("relevance_store_protocol", "A fact-store returned a nonground fact");
  if (catalog) validateFact(record.fact, catalog);
  if (!matchRecord(pattern, record.fact, /* @__PURE__ */ new Map())) fail("relevance_store_protocol", "A returned fact does not match its indexed selector");
  return record;
}
function checkPage(page, previous, snapshot, limit, maxExamined) {
  if (!plain(page) || !Array.isArray(page.records) || page.records.length > limit || !number(page.examined, page.records.length, maxExamined) || typeof page.complete !== "boolean" || typeof page.snapshot !== "string" || !page.snapshot || !Object.hasOwn(page, "nextCursor"))
    fail("relevance_store_protocol", "Malformed or over-budget fact-store page");
  if (snapshot !== null && page.snapshot !== snapshot) fail("relevance_snapshot_mismatch", "A fact-store returned a different snapshot");
  if (page.complete ? page.nextCursor !== null : typeof page.nextCursor !== "string" || !page.nextCursor || page.nextCursor === previous)
    fail("relevance_cursor_invalid", "Incomplete pages must advance a cursor; complete pages must close it");
  if (Object.hasOwn(page, "cursor") && page.cursor !== page.nextCursor) fail("relevance_cursor_invalid", "Store cursor aliases disagree");
}
function createStoreRelevanceRetriever({
  store,
  model,
  toCandidate,
  mapperId,
  catalog,
  clock = () => globalThis.performance.now()
} = {}) {
  if (typeof store?.query !== "function" || typeof toCandidate !== "function" || typeof mapperId !== "string" || !mapperId || typeof clock !== "function")
    fail("relevance_invalid_adapter", "Provide an indexed store, a fact mapper, a versioned mapperId and a clock");
  if (typeof model?.source !== "string") fail("relevance_invalid_model", "Provide a model loaded from its SOP source");
  const rankingModel = loadModel(model.source);
  const schemaIdentity = catalog ? stableKey([...catalog.facts].map(([name, spec]) => [name, spec.mode, spec.keys, spec.slots])) : "structural-fact-identity";
  let modelDigest, lastClock = -Infinity;
  const readClock = () => {
    const now = clock();
    if (!Number.isFinite(now) || now < 0 || now < lastClock) fail("relevance_invalid_clock", "Retrieval clock must be finite, nonnegative and monotonic");
    lastClock = now;
    return now;
  };
  function mappedCandidate(record, goal) {
    const result = toCandidate(clone(record), { goal: clone(goal) });
    if (result === null) return null;
    if (!plain(result) || typeof result.then === "function") fail("relevance_mapping_error", "The fact mapper must synchronously return a candidate record or null");
    const candidate = { ...clone(result), id: result.id ?? record.id };
    finiteValue(candidate, "Mapped candidate", { maxDepth: 8, maxNodes: 4096 });
    assertRankingInput(goal, [candidate]);
    return candidate;
  }
  function checkState(state, binding, selectors, goal, budget) {
    if (!plain(state) || state.format !== 1 || state.binding !== binding || !Array.isArray(state.selectors) || !Array.isArray(state.entries) || state.selectors.length !== selectors.length || !number(state.nextSelector, 0, selectors.length - 1) || !(state.snapshot === null || typeof state.snapshot === "string" && state.snapshot) || state.entries.length > budget.maxRecords)
      fail("relevance_continuation_mismatch", "Continuation does not match this goal, selectors, mapper, schema or model");
    const ids = /* @__PURE__ */ new Set(), candidates = /* @__PURE__ */ new Set(), rowIds = /* @__PURE__ */ new Map();
    for (let index = 0; index < selectors.length; index++) {
      const saved = state.selectors[index];
      if (!plain(saved) || saved.id !== selectors[index].id || stableKey(saved.pattern) !== stableKey(selectors[index].pattern) || typeof saved.complete !== "boolean" || !["pages", "examined", "returned"].every((key) => number(saved[key], 0, Number.MAX_SAFE_INTEGER)) || !(saved.cursor === null || typeof saved.cursor === "string" && saved.cursor) || saved.complete && saved.cursor !== null || saved.pages === 0 && (saved.cursor !== null || saved.complete || saved.examined || saved.returned) || saved.pages > 0 && !saved.complete && saved.cursor === null)
        fail("relevance_continuation_invalid", "Invalid selector checkpoint");
    }
    if (state.snapshot === null && (state.entries.length || state.selectors.some((item) => item.pages))) fail("relevance_continuation_invalid", "A populated checkpoint requires a snapshot");
    for (const entry of state.entries) {
      if (!plain(entry) || !Array.isArray(entry.selectors) || !entry.selectors.length || new Set(entry.selectors).size !== entry.selectors.length || entry.selectors.some((id) => !selectors.some((selector) => selector.id === id))) fail("relevance_continuation_invalid", "Invalid retained record provenance");
      let record;
      for (const id of entry.selectors) record = checkRecord(entry.record, selectors.find((selector) => selector.id === id).pattern, catalog, budget.maxRecordBytes);
      const identity = identityFor(record, catalog);
      if (identity !== entry.identity || ids.has(identity)) fail("relevance_continuation_invalid", "Duplicate or invalid fact identity in checkpoint");
      ids.add(identity);
      if (rowIds.has(record.id)) fail("relevance_continuation_invalid", "Duplicate store ID in checkpoint");
      rowIds.set(record.id, identity);
      const expected = mappedCandidate(record, goal);
      if (stableKey(expected) !== stableKey(entry.candidate)) fail("relevance_continuation_invalid", "A checkpoint candidate disagrees with its fact mapper");
      if (expected !== null) {
        if (candidates.has(expected.id)) fail("relevance_continuation_invalid", "Candidate ID collision in checkpoint");
        candidates.add(expected.id);
      }
    }
    if (candidates.size > budget.maxCandidates || bytes(stableKey(state.entries)) > budget.maxPoolBytes)
      fail("relevance_continuation_budget", "The retained pool exceeds the supplied cumulative budget");
    return state;
  }
  async function retrieve({ goal, selectors: inputSelectors, budgets, rankLimit = 32, continuationText, signal } = {}) {
    const budget = budgetsOf(budgets), started = readClock();
    throwIfAborted(signal);
    if (!plain(goal)) fail("relevance_invalid_goal", "Relevance requires a goal record");
    finiteValue(goal, "Goal", { maxDepth: 8, maxNodes: 4096 });
    if (bytes(stableKey(goal)) > 65536) fail("relevance_invalid_goal", "Goal is too large");
    if (!number(rankLimit, 0, 1e4)) fail("relevance_invalid_budget", "rankLimit must be 0..10000");
    const selectors = checkedSelectors(inputSelectors, catalog), ownedGoal = clone(goal);
    modelDigest ??= await digest(rankingModel.source);
    const binding = await digest(stableKey({ goal: ownedGoal, selectors, mapperId, schemaIdentity, model: modelDigest }));
    let state;
    if (continuationText !== void 0 && continuationText !== null) {
      if (typeof continuationText !== "string" || bytes(continuationText) > budget.maxCheckpointBytes) fail("relevance_continuation_budget", "Continuation exceeds maxCheckpointBytes");
      state = checkState(decodeStorePacket(continuationText, { operation: "relevance-continuation", status: "ok" }).payload, binding, selectors, ownedGoal, budget);
    } else state = {
      format: 1,
      binding,
      snapshot: null,
      nextSelector: 0,
      selectors: selectors.map((selector) => ({ ...selector, cursor: null, complete: false, pages: 0, examined: 0, returned: 0 })),
      entries: []
    };
    const accounting = {
      pages: 0,
      reportedPages: 0,
      examined: 0,
      returned: 0,
      unreportedExaminedUpperBound: 0,
      unreportedReturnedUpperBound: 0,
      duplicates: 0,
      excluded: 0,
      queryMilliseconds: 0,
      conversionMilliseconds: 0,
      rankingMilliseconds: 0,
      checkpointMilliseconds: 0
    };
    let reason = null, snapshotValidated = false, rankingComplete = false;
    const visitedCursors = new Map(state.selectors.map((selector) => [selector.id, new Set(selector.cursor === null ? [] : [selector.cursor])]));
    const elapsed = () => Math.max(0, readClock() - started);
    const candidateCount = () => state.entries.reduce((count, entry) => count + (entry.candidate !== null ? 1 : 0), 0);
    const unfinished = () => state.selectors.some((selector) => !selector.complete);
    while (unfinished()) {
      throwIfAborted(signal);
      if (elapsed() >= budget.maxMillis) {
        reason = "time_budget";
        break;
      }
      if (accounting.pages >= budget.maxPages) {
        reason = "page_budget";
        break;
      }
      if (accounting.examined >= budget.maxExamined) {
        reason = "examined_budget";
        break;
      }
      if (accounting.returned >= budget.maxReturned) {
        reason = "returned_budget";
        break;
      }
      if (state.entries.length >= budget.maxRecords) {
        reason = "record_budget";
        break;
      }
      if (candidateCount() >= budget.maxCandidates) {
        reason = "candidate_budget";
        break;
      }
      let index = state.nextSelector;
      while (state.selectors[index].complete) index = (index + 1) % state.selectors.length;
      const selector = state.selectors[index];
      const limit = Math.min(budget.pageSize, budget.maxReturned - accounting.returned, budget.maxRecords - state.entries.length, budget.maxCandidates - candidateCount());
      const examinedLimit = Math.min(budget.pageExamined, budget.maxExamined - accounting.examined);
      let page;
      const queryStarted = readClock();
      accounting.pages++;
      try {
        page = await withDeadline((localSignal) => store.query(clone(selector.pattern), {
          limit,
          maxExamined: examinedLimit,
          cursor: selector.cursor,
          snapshot: state.snapshot,
          signal: localSignal
        }), { timeoutMs: Math.max(1, Math.ceil(budget.maxMillis - elapsed())), signal, label: "Relevance fact-store page" });
      } catch (error) {
        accounting.queryMilliseconds += Math.max(0, readClock() - queryStarted);
        if (error.code === "operation_timeout") {
          accounting.unreportedExaminedUpperBound = examinedLimit;
          accounting.unreportedReturnedUpperBound = limit;
          reason = "time_budget";
          break;
        }
        throw error;
      }
      accounting.queryMilliseconds += Math.max(0, readClock() - queryStarted);
      checkPage(page, selector.cursor, state.snapshot, limit, examinedLimit);
      if (page.nextCursor !== null && visitedCursors.get(selector.id).has(page.nextCursor)) fail("relevance_cursor_invalid", "A cursor cycled within this retrieval window");
      if (page.nextCursor !== null) visitedCursors.get(selector.id).add(page.nextCursor);
      accounting.reportedPages++;
      accounting.examined += page.examined;
      accounting.returned += page.records.length;
      snapshotValidated = true;
      state.snapshot = page.snapshot;
      const conversionStarted = readClock(), staged = clone(state.entries), identities = new Map(staged.map((entry) => [entry.identity, entry])), rowIds = new Map(staged.map((entry) => [entry.record.id, entry.identity])), candidateIds = new Set(staged.filter((entry) => entry.candidate).map((entry) => entry.candidate.id));
      let poolFits = true, duplicates = 0, excluded = 0;
      for (const raw of page.records) {
        if (elapsed() >= budget.maxMillis) {
          reason = "time_budget";
          poolFits = false;
          break;
        }
        const record = checkRecord(raw, selector.pattern, catalog, budget.maxRecordBytes), identity = identityFor(record, catalog), prior = identities.get(identity);
        if (rowIds.has(record.id) && rowIds.get(record.id) !== identity) fail("relevance_identity_conflict", "One store ID changed its fact identity within a snapshot");
        if (prior) {
          if (stableKey(prior.record.fact) !== stableKey(record.fact)) fail("relevance_identity_conflict", "One fact identity has conflicting values within a snapshot");
          if (!prior.selectors.includes(selector.id)) prior.selectors.push(selector.id);
          rowIds.set(record.id, identity);
          duplicates++;
          continue;
        }
        const candidate = mappedCandidate(record, ownedGoal);
        if (candidate !== null && candidateIds.has(candidate.id)) fail("relevance_candidate_collision", "Distinct facts mapped to the same candidate ID");
        if (candidate !== null) candidateIds.add(candidate.id);
        else excluded++;
        const entry = { identity, record, candidate, selectors: [selector.id] };
        staged.push(entry);
        identities.set(identity, entry);
        rowIds.set(record.id, identity);
      }
      if (poolFits && bytes(stableKey(staged)) > budget.maxPoolBytes) {
        reason = "pool_byte_budget";
        poolFits = false;
      }
      accounting.conversionMilliseconds += Math.max(0, readClock() - conversionStarted);
      if (!poolFits) break;
      state.snapshot = page.snapshot;
      state.entries = staged;
      selector.cursor = page.nextCursor;
      selector.complete = page.complete;
      selector.pages++;
      selector.examined += page.examined;
      selector.returned += page.records.length;
      state.nextSelector = (index + 1) % state.selectors.length;
      accounting.duplicates += duplicates;
      accounting.excluded += excluded;
    }
    throwIfAborted(signal);
    const pool = state.entries.filter((entry) => entry.candidate !== null);
    let ranked = [];
    if (reason !== "time_budget" && elapsed() < budget.maxMillis) {
      const rankingStarted = readClock();
      const result = rankCandidates({ goal: ownedGoal, candidates: pool.map((entry) => entry.candidate), model: rankingModel, limit: rankLimit });
      const byCandidate = new Map(pool.map((entry) => [entry.candidate.id, entry]));
      ranked = result.candidates.map((item) => ({
        ...item,
        record: clone(byCandidate.get(item.candidate.id).record),
        identity: byCandidate.get(item.candidate.id).identity,
        selectors: [...byCandidate.get(item.candidate.id).selectors]
      }));
      accounting.rankingMilliseconds = Math.max(0, readClock() - rankingStarted);
      rankingComplete = true;
    } else reason ??= "time_budget";
    const checkpointStarted = readClock();
    let next = encodeStorePacket("relevance-continuation", state, "ok");
    let resumable = true;
    if (bytes(next) > budget.maxCheckpointBytes) {
      next = null;
      resumable = false;
      reason ??= "checkpoint_byte_budget";
    }
    accounting.checkpointMilliseconds = Math.max(0, readClock() - checkpointStarted);
    accounting.milliseconds = elapsed();
    if (accounting.milliseconds > budget.maxMillis) reason ??= "time_budget";
    const selectorsComplete = !unfinished();
    return {
      status: reason || !selectorsComplete || !rankingComplete ? "partial" : "ok",
      complete: false,
      scope: "bounded-indexed-selector-pool",
      modelId: rankingModel.id,
      mapperId,
      snapshot: state.snapshot,
      candidates: clone(ranked),
      records: ranked.map((item) => clone(item.record)),
      coverage: {
        globalComplete: false,
        selectorsComplete,
        rankingComplete,
        returnedAllCandidates: rankingComplete && rankLimit >= pool.length,
        snapshotValidated,
        retainedRecords: state.entries.length,
        retainedCandidates: pool.length,
        excludedRecords: state.entries.length - pool.length,
        poolBytes: bytes(stableKey(state.entries)),
        selectors: clone(state.selectors)
      },
      accounting,
      budgets: budget,
      stopReason: reason,
      resumable,
      continuationText: next,
      widening: [
        ...!resumable ? [{ kind: "restart-with-larger-checkpoint-budget", requires: "No continuation was exported. Raise maxCheckpointBytes and restart acquisition." }] : [],
        ...!selectorsComplete && resumable ? [{ kind: "continue-selectors", reason: reason ?? "unfinished-selectors", requires: "Retain this snapshot and raise the exhausted budget; reduce pageSize if one page exceeds the pool byte budget." }] : [],
        ...rankLimit < pool.length ? [{ kind: "increase-rank-limit", available: pool.length, requires: "Use the same retained pool and independently check the proposed proof or plan." }] : [],
        { kind: "add-symbolic-selectors", requires: "Derive new concept/role anchors from missing premises; start a new retrieval with an expanded selector set." }
      ],
      summary: "The retriever retained " + pool.length + " candidates from " + state.entries.length + " distinct facts. " + (selectorsComplete ? "The specified selectors ended at one snapshot. " : "The specified selectors are not exhausted. ") + (rankingComplete ? "The returned ranks compare the retained candidates. " : "Ranking did not finish within the budget. ") + "The result does not establish global coverage or prove the goal."
    };
  }
  return Object.freeze({
    retrieve,
    async retrieveText(text, { signal } = {}) {
      if (typeof text !== "string" || bytes(text) > caps.maxCheckpointBytes + 1048576) fail("relevance_request_budget", "Relevance request exceeds the SOP request bound");
      const packet = decodeStorePacket(text, { operation: "relevance-query", status: "request" });
      if (!plain(packet.payload)) fail("relevance_invalid_request", "A relevance-query packet requires a record payload");
      return encodeStorePacket("relevance-query", await retrieve({ ...packet.payload, signal }), "ok");
    }
  });
}

// knowledge/browser.mjs
var defaultSqlite;
async function openBrowserSqliteFactStore({ database, wasmUrl, wasmBinary, ...options } = {}) {
  const initialize = () => (0, import_sql_wasm_browser.default)({
    ...wasmBinary ? { wasmBinary } : {},
    locateFile: () => String(wasmUrl ?? new URL("./sql-wasm-browser.wasm", import.meta.url))
  });
  const sqlite = await (wasmUrl || wasmBinary ? initialize() : defaultSqlite ??= initialize().catch((error) => {
    defaultSqlite = void 0;
    throw error;
  }));
  const db = new sqlite.Database(database);
  let closed = false;
  const driver = {
    exec: (text) => db.exec(text),
    prepare(sql) {
      function* iterate(...values) {
        const statement = db.prepare(sql);
        try {
          statement.bind(values);
          while (statement.step()) yield statement.getAsObject();
        } finally {
          statement.free();
        }
      }
      return {
        iterate,
        get(...values) {
          for (const row of iterate(...values)) return row;
        },
        all: (...values) => [...iterate(...values)],
        run: (...values) => db.run(sql, values)
      };
    },
    close() {
      db.close();
      closed = true;
    }
  };
  try {
    const store = createSqliteFactStore(driver, options);
    return {
      ...store,
      exportDatabase() {
        if (closed) throw new Error("Fact store is closed");
        const bytes2 = db.export();
        db.exec("PRAGMA foreign_keys=ON");
        return bytes2;
      }
    };
  } catch (error) {
    driver.close();
    throw error;
  }
}
export {
  convertKnowledgeDataset,
  createRemoteFactStore,
  createStoreRelevanceRetriever,
  decodeStorePacket,
  defaultKnowledgeLimits,
  encodeStorePacket,
  enumerateRetrievalFrontiers,
  hornCandidateFromFact,
  hornInputFromCandidates,
  hornPremiseSchemaText,
  hornProofSupportIds,
  hydrateFromStore,
  importKnowledgeZip,
  knowledgeLimits,
  knowledgeReport,
  knowledgeReportSchemas,
  loadKnowledgeZip,
  lookupGoalPattern,
  relevantRetrievalPatterns as lookupPrerequisites,
  openBrowserSqliteFactStore,
  packageRelativePath,
  packageSchemas,
  parseCsv,
  parseKnowledgePackage,
  premiseFact,
  prepareKnowledgePackage,
  previewKnowledgeZip,
  relevanceBudgetDefaults,
  relevantRetrievalPatterns,
  storeSchemas
};
