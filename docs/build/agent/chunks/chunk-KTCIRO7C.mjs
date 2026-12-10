import {
  pinnedFiles,
  release,
  sopSha256
} from "./chunk-DL3R3HY5.mjs";
import {
  require_sql_wasm_browser
} from "./chunk-FFFDM2S2.mjs";
import {
  sha256
} from "./chunk-UW34FR44.mjs";
import {
  gunzipSync,
  strFromU8,
  unzipSync
} from "./chunk-HX24CL76.mjs";
import {
  __toESM,
  parseSop,
  validateWires
} from "./chunk-3RFJ5VP2.mjs";

// skills/schema-vocabulary/browser.mjs
var import_sql_wasm_browser = __toESM(require_sql_wasm_browser(), 1);

// skills/schema-vocabulary/read.mjs
var normalizeLabel = (value) => value.normalize("NFC").trim().toLowerCase();
var source = "https://schema.org/";
var bounded = (value) => Number.isSafeInteger(value) && value >= 1 && value <= 128;
var queries = Object.freeze({
  metadata: "SELECT key,value FROM metadata",
  term: "SELECT * FROM term WHERE iri=?",
  id: "SELECT * FROM term WHERE identifier=?",
  label: "SELECT t.* FROM alias a JOIN term t ON t.iri=a.iri WHERE a.normalized=? ORDER BY a.iri LIMIT 3",
  forward: "SELECT * FROM relation WHERE subject=? AND predicate=? ORDER BY ordinal LIMIT ?",
  reverse: "SELECT * FROM relation WHERE predicate=? AND target=? ORDER BY subject,ordinal LIMIT ?",
  literal: "SELECT * FROM literal WHERE subject=? AND predicate=? ORDER BY ordinal LIMIT ?",
  literalMatches: "SELECT subject,predicate,lexical,datatype,language FROM literal WHERE predicate=? AND normalized=? ORDER BY subject,ordinal LIMIT ?"
});
function makeVocabularyReader(driver) {
  const statement = Object.fromEntries(Object.entries(queries).map(([name, sql]) => [name, driver.prepare(sql)]));
  const meta = Object.fromEntries(statement.metadata.all().map((row) => [row.key, row.value]));
  if (meta.format !== "1" || meta.sopSha256 !== sopSha256 || meta.sourceSha256 !== release.sha256 || meta.release !== release.version)
    throw Error("Unsupported Schema.org SQLite distribution");
  const prefixes = JSON.parse(meta.context), accounting = Object.freeze(JSON.parse(meta.accounting));
  const citation = (row) => ({
    id: row.identifier,
    url: row.iri,
    dataset: release.source,
    release: release.version,
    sha256: release.sha256,
    license: release.license,
    credit: release.credit
  });
  const readEdges = (iri, predicate, max) => statement.forward.all(iri, predicate, max).map((edge) => ({
    id: edge.identifier,
    iri: edge.target,
    inSnapshot: Boolean(edge.resolved),
    wireId: edge.wireId,
    targetWire: edge.targetWire
  }));
  function termRecord(row) {
    return {
      id: row.identifier,
      iri: row.iri,
      kind: row.kind,
      inSnapshot: true,
      label: row.label || null,
      comment: row.comment || null,
      retired: Boolean(row.retired),
      section: row.section,
      types: readEdges(row.iri, "@type", 129),
      subclassOf: readEdges(row.iri, "rdfs:subClassOf", 129),
      subpropertyOf: readEdges(row.iri, "rdfs:subPropertyOf", 129),
      domainIncludes: readEdges(row.iri, "schema:domainIncludes", 129),
      rangeIncludes: readEdges(row.iri, "schema:rangeIncludes", 129),
      supersededBy: readEdges(row.iri, "schema:supersededBy", 129),
      record: JSON.parse(row.record),
      citation: citation(row)
    };
  }
  function find(term) {
    const kind = term.indexOf(":");
    const prefix = kind > 0 ? term.slice(0, kind) : null;
    const iri = !prefix ? source + term : Object.hasOwn(prefixes, prefix) ? prefixes[prefix] + term.slice(kind + 1) : term;
    const exact = statement.term.get(iri) ?? statement.id.get(term);
    return exact ? [exact] : statement.label.all(normalizeLabel(term));
  }
  function related(first, { operation, inherited, maxItems, maxVisited, signal }) {
    const queue = [{ iri: first.iri }], visited = /* @__PURE__ */ new Set(), included = /* @__PURE__ */ new Set(), rows = [];
    let limited = false;
    while (queue.length && visited.size < maxVisited && !limited) {
      signal?.throwIfAborted();
      const next = queue.shift();
      if (visited.has(next.iri)) continue;
      visited.add(next.iri);
      const current = statement.term.get(next.iri);
      if (operation === "ancestors" && next.iri !== first.iri) {
        if (rows.length >= maxItems) {
          limited = true;
          break;
        }
        rows.push(current ? { ...termRecord(current), via: next.edge } : { ...next.edge, kind: "unresolved-reference" });
      }
      if (operation === "properties") for (const edge of statement.reverse.all("schema:domainIncludes", next.iri, maxItems + included.size + 1)) {
        if (included.has(edge.subject)) continue;
        if (rows.length >= maxItems) {
          limited = true;
          break;
        }
        const term = statement.term.get(edge.subject);
        if (!term) throw Error("Unresolved indexed property source");
        rows.push({
          ...termRecord(term),
          matchedDomain: next.iri,
          inherited: next.iri !== first.iri,
          via: { predicate: "schema:domainIncludes", wireId: edge.wireId, targetWire: edge.targetWire }
        });
        included.add(edge.subject);
      }
      if (!limited && (operation === "ancestors" || inherited)) {
        const type = first.kind === "property" ? "rdfs:subPropertyOf" : "rdfs:subClassOf";
        for (const edge of readEdges(next.iri, type, maxVisited + 1)) if (!visited.has(edge.iri))
          queue.push({ iri: edge.iri, edge });
      }
    }
    const complete = !limited && !queue.some((entry) => !visited.has(entry.iri));
    return { status: complete ? "ok" : "partial", complete, rows, visited: visited.size };
  }
  return Object.freeze({
    release,
    accounting,
    close: () => driver.close(),
    read({ term, operation = "lookup", predicate, lexical, maxItems = 64, maxVisited = 64, inherited = false, signal } = {}) {
      signal?.throwIfAborted();
      if (!["lookup", "ancestors", "properties", "literal", "literal-matches"].includes(operation) || !bounded(maxItems) || !bounded(maxVisited) || typeof inherited !== "boolean") return { status: "invalid", complete: false };
      if (operation === "literal-matches") {
        if (typeof lexical !== "string" || lexical.length > 512 || typeof predicate !== "string" || predicate.length > 512)
          return { status: "invalid", complete: false };
        const matches = statement.literalMatches.all(predicate, normalizeLabel(lexical), maxItems + 1);
        return {
          status: matches.length > maxItems ? "partial" : "ok",
          complete: matches.length <= maxItems,
          rows: matches.slice(0, maxItems).map((match) => ({ ...match, citation: citation(statement.term.get(match.subject)) }))
        };
      }
      if (typeof term !== "string" || !term.trim() || term.length > 512) return { status: "invalid", complete: false };
      const found = find(term.trim());
      if (!found.length) return { status: "not-found", complete: false };
      if (found.length !== 1) return { status: "partial", complete: false, reason: "ambiguous-label", rows: found.map(termRecord) };
      const [first] = found, record = termRecord(first);
      if (operation === "lookup") return { status: "ok", complete: true, term: record, rows: [record] };
      if (operation === "literal") {
        if (typeof predicate !== "string" || predicate.length > 512) return { status: "invalid", complete: false };
        const entries = statement.literal.all(first.iri, predicate, maxItems + 1);
        const complete = entries.length <= maxItems;
        return {
          status: complete ? "ok" : "partial",
          complete,
          term: record,
          rows: entries.slice(0, maxItems).map((entry) => ({ ...entry, citation: record.citation }))
        };
      }
      if (operation === "properties" && first.kind !== "class" || operation === "ancestors" && !["class", "property"].includes(first.kind)) return { status: "invalid", complete: false };
      return { ...related(first, { operation, inherited, maxItems, maxVisited, signal }), term: record };
    }
  });
}

// skills/schema-vocabulary/wires.mjs
var world = "k.schema-vocabulary";
var shape = (required, optional = {}) => ({ fields: Object.fromEntries([
  ...Object.entries(required).map(([key, type]) => [key, { type, required: true }]),
  ...Object.entries(optional).map(([key, type]) => [key, { type, required: false }]),
  ["core.source", { type: "string", required: true }]
]) });
var schemaVocabularyWireTypes = Object.freeze({
  [world + ".snapshot"]: shape({ release: "string", origin: "string", revision: "string", digest: "string", bytes: "number", nodes: "number" }),
  [world + ".term"]: shape({ identifier: "string", iri: "string", ordinal: "number" }),
  [world + ".reference"]: shape({ iri: "string", resolved: "boolean" }),
  [world + ".relation"]: shape({ subject: "ref", predicate: "string", target: "ref", identifier: "string", ordinal: "number" }),
  [world + ".value"]: shape({ owner: "ref", ordinal: "number", mode: "string" }, { predicate: "string", lexical: "string" })
});
var ordinal = (value) => Number.isSafeInteger(value) && value > 0;
function exactOrder(rows) {
  const ordered = rows.slice().sort((a, b) => a.ordinal - b.ordinal);
  if (ordered.some((row, index) => row.ordinal !== index + 1)) throw Error("Noncontiguous vocabulary value order");
  return ordered;
}
function decodeSchemaVocabulary(shards, { source: source2, allowPartial = false } = {}) {
  const wires = shards.flatMap((text) => parseSop(text).wires);
  const findings = validateWires(wires, schemaVocabularyWireTypes);
  if (findings.length) throw Error("Invalid vocabulary wire: " + findings[0]);
  const byId = /* @__PURE__ */ new Map(), branches = /* @__PURE__ */ new Map(), terms = [], relations = [];
  let anchors = 0;
  let snapshot;
  for (const wire of wires) {
    const id = wire.id.$ref;
    if (wire["core.source"] !== source2) throw Error("Unexpected vocabulary wire source");
    const previous = byId.get(id);
    if (previous) {
      if (wire.type !== world + ".reference" || JSON.stringify(wire) !== JSON.stringify(previous))
        throw Error("Duplicate vocabulary wire " + id);
      anchors++;
      continue;
    }
    byId.set(id, wire);
    if (wire.type === world + ".snapshot") {
      if (snapshot) throw Error("Multiple vocabulary manifests");
      snapshot = wire;
    } else if (wire.type === world + ".reference") {
      anchors++;
    } else {
      if (!ordinal(wire.ordinal)) throw Error("Invalid vocabulary ordinal");
      if (wire.type === world + ".term") terms.push(wire);
      else if (wire.type === world + ".relation") relations.push(wire);
      else {
        const parent = wire.owner.$ref;
        const list = branches.get(parent) ?? [];
        list.push(wire);
        branches.set(parent, list);
      }
    }
  }
  if (!snapshot || !Number.isSafeInteger(snapshot.nodes) || !Number.isSafeInteger(snapshot.bytes)) throw Error("Missing or invalid snapshot");
  const visited = /* @__PURE__ */ new Set();
  function decode(wire, depth) {
    if (depth > 32 || visited.has(wire.id.$ref)) throw Error("Cyclic or deep vocabulary value");
    visited.add(wire.id.$ref);
    const children = exactOrder(branches.get(wire.id.$ref) ?? []);
    const tagged = Object.hasOwn(wire, "lexical");
    if (wire.mode === "object" || wire.mode === "list" || wire.mode === "null") {
      if (tagged || wire.mode === "null" && children.length) throw Error("Invalid composite vocabulary value");
      if (wire.mode === "object") return object(children, depth + 1);
      if (wire.mode === "null") return null;
      if (children.some((child) => Object.hasOwn(child, "predicate"))) throw Error("List items cannot use vocabulary predicates");
      return children.map((child) => decode(child, depth + 1));
    }
    if (!tagged || children.length) throw Error("Invalid vocabulary scalar");
    if (wire.mode === "string" || wire.mode === "iri") return wire.lexical;
    if (wire.mode === "boolean" && ["true", "false"].includes(wire.lexical)) return wire.lexical === "true";
    if (wire.mode === "number" && /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:e[+-]?\d+)?$/iu.test(wire.lexical) && Number.isFinite(Number(wire.lexical)))
      return Number(wire.lexical);
    throw Error("Unknown or malformed vocabulary scalar");
  }
  function object(children, depth) {
    const keys = /* @__PURE__ */ new Set();
    return Object.fromEntries(children.map((child) => {
      const key = child.predicate;
      if (typeof key !== "string" || keys.has(key)) throw Error("Missing or duplicate vocabulary predicate");
      keys.add(key);
      if ((key === "@id" || key === "@type") && ["string", "number", "boolean", "null"].includes(child.mode))
        throw Error("JSON-LD identifier must preserve its IRI mode");
      return [key, decode(child, depth)];
    }));
  }
  const root = object(exactOrder(branches.get(snapshot.id.$ref) ?? []), 0);
  if (Object.hasOwn(root, "@graph") || !root["@context"] || !allowPartial && terms.length !== snapshot.nodes)
    throw Error("Incomplete vocabulary graph");
  const ordinals = /* @__PURE__ */ new Set();
  const nodes = terms.sort((a, b) => a.ordinal - b.ordinal).map((term) => {
    if (ordinals.has(term.ordinal) || term.ordinal > snapshot.nodes) throw Error("Duplicate or invalid graph order");
    ordinals.add(term.ordinal);
    const value = object(exactOrder(branches.get(term.id.$ref) ?? []), 0);
    if (Object.hasOwn(value, "@id") || !Object.hasOwn(value, "@type")) throw Error("Invalid vocabulary term header");
    return { iri: term.iri, record: { "@id": term.identifier, ...value } };
  });
  if (visited.size !== wires.length - terms.length - relations.length - anchors - 1) throw Error("Orphaned vocabulary values");
  const edges = relations.map((wire) => {
    const subject = byId.get(wire.subject.$ref), target = byId.get(wire.target.$ref);
    if (subject?.type !== world + ".term" || target?.type !== world + ".reference") throw Error("Unbound vocabulary relation");
    return {
      subject: subject.iri,
      predicate: wire.predicate,
      target: target.iri,
      identifier: wire.identifier,
      ordinal: wire.ordinal,
      resolved: target.resolved,
      subjectWire: subject.id.$ref,
      targetWire: target.id.$ref,
      wireId: wire.id.$ref
    };
  });
  const document = { ...root, "@graph": nodes.map((term) => term.record) };
  return { snapshot, document, nodes, edges, anchors, wires: wires.length, values: visited.size };
}

// skills/schema-vocabulary/zip.mjs
async function readSchemaVocabularyZip(input) {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input ?? 0);
  if (bytes.length < 10 || bytes.length > 4e6) throw Error("Invalid Schema.org ZIP size");
  let expanded = 0;
  const names = /* @__PURE__ */ new Set();
  const files = unzipSync(bytes, { filter: (entry) => {
    const metadata = Object.hasOwn(pinnedFiles, entry.name) && entry.originalSize < 3e4;
    const shard = /^shards\/graph-[a-z0-9-]+\.sop$/u.test(entry.name) && entry.originalSize < 27e4;
    if (!metadata && !shard) return false;
    if (names.has(entry.name) || names.size >= 80 || (expanded += entry.originalSize) > 16e6)
      throw Error("Unbounded or duplicate vocabulary ZIP entry");
    names.add(entry.name);
    return true;
  } });
  for (const [name, hash] of Object.entries(pinnedFiles)) {
    if (!files[name] || await sha256(files[name]) !== hash) throw Error("Unexpected vocabulary ZIP provenance file " + name);
  }
  const found = parseSop(strFromU8(files["inventory.sop"])).wires;
  if (found.length !== 76 || new Set(found.map((row) => row.filename)).size !== found.length) throw Error("Invalid vocabulary ZIP inventory");
  const texts = [];
  for (const wire of found) {
    if (wire.type !== "k.schema-vocabulary.shard" || !/^graph-[a-z0-9-]+\.sop$/u.test(wire.filename)) throw Error("Invalid vocabulary ZIP shard path");
    const file = files["shards/" + wire.filename];
    if (!file || file.length !== wire.bytes || await sha256(file) !== wire.digest) throw Error("Vocabulary ZIP shard digest differs");
    texts.push(strFromU8(file));
  }
  if (await sha256(texts.join("")) !== sopSha256) throw Error("Unexpected vocabulary ZIP release");
  return decodeSchemaVocabulary(texts, { source: "schema-org " + release.version });
}

// skills/schema-vocabulary/browser.mjs
var databaseLimit = 16 * 1024 * 1024;
function sqliteVocabularyBytes(input, maxBytes = databaseLimit) {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input ?? 0);
  if (bytes.length < 18 || bytes.length > maxBytes) throw Error("Invalid Schema.org SQLite size");
  if (bytes[0] !== 31 || bytes[1] !== 139) return bytes;
  const rawSize = new DataView(bytes.buffer, bytes.byteOffset + bytes.length - 4, 4).getUint32(0, true);
  if (rawSize < 100 || rawSize > maxBytes) throw Error("Invalid Schema.org gzip output size");
  return gunzipSync(bytes, { out: new Uint8Array(rawSize) });
}
var initializer;
async function openReadonlySqliteDriver({ database, wasmUrl, wasmBinary, maxDatabaseBytes = databaseLimit } = {}) {
  const bytes = sqliteVocabularyBytes(database, maxDatabaseBytes);
  if (bytes.length < 100) throw Error("Invalid Schema.org SQLite size");
  initializer ??= (0, import_sql_wasm_browser.default)({
    ...wasmBinary && { wasmBinary },
    locateFile: () => String(wasmUrl ?? new URL("./sql-wasm-browser.wasm", import.meta.url))
  }).catch((error) => {
    initializer = void 0;
    throw error;
  });
  const sqlite = await initializer;
  const db = new sqlite.Database(bytes);
  db.exec("PRAGMA query_only=ON");
  return {
    prepare(sql) {
      const statement = db.prepare(sql);
      function all(...values) {
        try {
          statement.bind(values);
          const results = [];
          while (statement.step()) results.push(statement.getAsObject());
          return results;
        } finally {
          statement.reset();
        }
      }
      return { all, get: (...params) => all(...params)[0] };
    },
    close: () => db.close()
  };
}
async function openBrowserSchemaVocabulary(options) {
  const driver = await openReadonlySqliteDriver(options);
  try {
    return makeVocabularyReader(driver);
  } catch (error) {
    driver.close();
    throw error;
  }
}

export {
  readSchemaVocabularyZip,
  sqliteVocabularyBytes,
  openReadonlySqliteDriver,
  openBrowserSchemaVocabulary
};
