import {
  loadCatalog,
  matchesDatatype,
  normalizeFact,
  parseNativeFacts,
  validateFact
} from "./chunk-ZP542DFV.mjs";
import {
  isGround,
  isRef,
  isVar,
  parseSop,
  serializeCircuit,
  stableKey,
  validateWires
} from "./chunk-P3MREBDK.mjs";

// knowledge/knowledge-package.mjs
var shape = (fields) => ({ open: false, fields: Object.fromEntries(Object.entries(fields).map(([name, type]) => [name, { type: type.replace(/\?$/, ""), required: !type.endsWith("?") }])) });
var packageSchemas = {
  "knowledge.package": shape({ name: "string", version: "string", catalog: "string", policy: "string", description: "string?" }),
  "knowledge.source": shape({ name: "string", uri: "string", license: "string" }),
  "knowledge.dataset": shape({ source: "ref", path: "string", format: "string", mapping: "ref?", observedAt: "number?", delimiter: "string?" }),
  "knowledge.mapping": shape({ concept: "string" }),
  "knowledge.field": shape({ mapping: "ref", column: "string", role: "string", datatype: "string", trim: "boolean?" }),
  "knowledge.constant": shape({ mapping: "ref", role: "string", value: "term" }),
  "knowledge.value": shape({ mapping: "ref", role: "string", from: "string", to: "term" }),
  "knowledge.check": shape({ name: "string", pattern: "ref", min: "number", max: "number?" }),
  "kb.pattern": { open: true, fields: { concept: { type: "string", required: true }, polarity: { type: "term", required: false } } }
};
var knowledgeReportSchemas = {
  "knowledge.report": shape({ command: "string", status: "string", name: "string?", version: "string?", facts: "number?", datasets: "number?", warnings: "number?", snapshot: "string?", previousSnapshot: "string?", generation: "number?", imported: "number?", policy: "string?", digest: "string?", error: "string?", detail: "string?" }),
  "knowledge.count": shape({ report: "ref", kind: "string", count: "number" }),
  "knowledge.decision": shape({ report: "ref", index: "number", identity: "string", kind: "string", reason: "string" }),
  "knowledge.notice": shape({ report: "ref", code: "string", message: "string" }),
  "knowledge.check-result": shape({ report: "ref", name: "string", status: "string", min: "number", max: "number?", count: "number", complete: "boolean", examined: "number", pages: "number", snapshot: "string?", detail: "string?" })
};
var defaultKnowledgeLimits = Object.freeze({ maxFacts: 1e4, maxBytes: 16 * 1024 * 1024, maxDatasets: 100, maxChecks: 100, maxColumns: 1e3 });
var scalarTypes = /* @__PURE__ */ new Set(["string", "integer", "number", "boolean"]);
var scalar = (value) => ["string", "boolean"].includes(typeof value) || typeof value === "number" && Number.isFinite(value);
var fail = (message) => {
  throw new TypeError(message);
};
var text = (value, label) => {
  if (typeof value !== "string" || !value.trim()) fail(label + " must be a nonempty string");
  return value;
};
var primitive = (value, label) => {
  if (!scalar(value)) fail(label + " must be one literal scalar");
  return value;
};
var wireFields = (row) => Object.fromEntries(Object.entries(row).filter(([key]) => key !== "id" && key !== "type"));
var ref = (name) => ({ $ref: name });
function knowledgeLimits(overrides = {}) {
  const result = { ...defaultKnowledgeLimits };
  for (const [name, value] of Object.entries(overrides)) {
    if (!Object.hasOwn(result, name) || !Number.isSafeInteger(value) || value < 1) fail("Invalid knowledge limit " + name);
    result[name] = value;
  }
  return result;
}
function packageRelativePath(value) {
  text(value, "Package path");
  if (value.includes("\\") || value.includes("\0") || value.startsWith("/") || /^[A-Za-z]:/.test(value) || value.split("/").some((part) => !part || part === "." || part === "..")) fail("Package paths must be confined relative paths: " + value);
  return value;
}
function parseKnowledgePackage(source, { catalog, limits: overrides } = {}) {
  const limits = knowledgeLimits(overrides);
  if (typeof source !== "string" || new TextEncoder().encode(source).length > limits.maxBytes) fail("Knowledge manifest byte budget exceeded");
  const wires = parseSop(source).wires;
  const errors = validateWires(wires, packageSchemas, { allowVariables: true });
  for (const row of wires) for (const [key, value] of Object.entries(row)) {
    if (Array.isArray(value)) errors.push("@" + row.id.$ref + ": repeated " + key);
    if (isVar(value) && row.type !== "kb.pattern") errors.push("@" + row.id.$ref + ": variable in authoring metadata");
  }
  if (errors.length) fail(errors.join("; "));
  const packages = wires.filter((row) => row.type === "knowledge.package");
  if (packages.length !== 1) fail("A package must declare exactly one knowledge.package");
  const root = packages[0];
  for (const name of ["name", "version"]) text(root[name], "Package " + name);
  packageRelativePath(root.catalog);
  if (!["reject-conflict", "same-source-newer"].includes(root.policy)) fail("Unsupported import policy " + root.policy);
  const byId = new Map(wires.map((row) => [row.id.$ref, row]));
  function target(reference, type) {
    const found = byId.get(reference?.$ref);
    if (found?.type !== type) fail("Reference must identify " + type);
    return found;
  }
  const sources = /* @__PURE__ */ new Map(), sourceNames = /* @__PURE__ */ new Set();
  for (const row of wires.filter((row2) => row2.type === "knowledge.source")) {
    for (const name of ["name", "uri", "license"]) text(row[name], "Source " + name);
    if (sourceNames.has(row.name)) fail("Duplicate source name " + row.name);
    sourceNames.add(row.name);
    sources.set(row.id.$ref, row);
  }
  const mappings = /* @__PURE__ */ new Map();
  for (const row of wires.filter((row2) => row2.type === "knowledge.mapping")) {
    text(row.concept, "Mapping concept");
    if (catalog && !catalog.facts.has(row.concept)) fail("Mapping uses undeclared concept " + row.concept);
    mappings.set(row.id.$ref, { ...row, fields: [], constants: [], values: /* @__PURE__ */ new Map() });
  }
  const ownRoles = new Map([...mappings.keys()].map((key) => [key, /* @__PURE__ */ new Set()]));
  for (const row of wires.filter((row2) => ["knowledge.field", "knowledge.constant"].includes(row2.type))) {
    const owner = target(row.mapping, "knowledge.mapping"), mapping = mappings.get(owner.id.$ref);
    text(row.role, "Mapped role");
    if (["concept", "id", "type", "__proto__", "constructor", "prototype"].includes(row.role)) fail("Invalid mapped role " + row.role);
    if (ownRoles.get(owner.id.$ref).has(row.role)) fail("Duplicate mapped role " + row.role);
    ownRoles.get(owner.id.$ref).add(row.role);
    if (catalog && row.role !== "polarity" && !catalog.facts.get(owner.concept).slots[row.role]) fail("Mapping uses undeclared role " + row.role);
    if (row.type === "knowledge.field") {
      text(row.column, "CSV column");
      if (!scalarTypes.has(row.datatype)) fail("Unsupported CSV datatype " + row.datatype);
      mapping.fields.push(row);
    } else {
      primitive(row.value, "Mapping constant");
      mapping.constants.push(row);
    }
  }
  for (const row of wires.filter((row2) => row2.type === "knowledge.value")) {
    const owner = target(row.mapping, "knowledge.mapping"), mapping = mappings.get(owner.id.$ref);
    const field = mapping.fields.find((field2) => field2.role === row.role);
    if (!field) fail("Value mapping must refer to a mapped field " + row.role);
    primitive(row.to, "Canonical mapped value");
    if (!matchesDatatype(row.to, field.datatype)) fail("Mapped value has incompatible datatype for " + row.role);
    if (!mapping.values.has(row.role)) mapping.values.set(row.role, /* @__PURE__ */ new Map());
    const values = mapping.values.get(row.role);
    if (values.has(row.from)) fail("Duplicate source value mapping for " + row.role);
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
    if (paths.has(row.path) || row.path === root.catalog) fail("Repeated or reserved dataset path " + row.path);
    paths.add(row.path);
    if (!["sop", "csv"].includes(row.format)) fail("Unsupported dataset format " + row.format);
    if (row.observedAt !== void 0 && (!Number.isFinite(row.observedAt) || row.observedAt < 0)) fail("Invalid dataset observation time");
    if (row.format === "csv") {
      const mapping = mappings.get(target(row.mapping, "knowledge.mapping").id.$ref);
      const delimiter = row.delimiter ?? ",";
      if (delimiter.length !== 1 || ['"', "\r", "\n"].includes(delimiter)) fail("CSV delimiter must be one non-quote, non-newline character");
      if (!mapping.fields.length && !mapping.constants.length) fail("CSV mapping cannot be empty");
      datasets.push({ ...row, source: source2, mapping, delimiter });
    } else {
      if (row.mapping !== void 0 || row.delimiter !== void 0) fail("SOP datasets cannot declare CSV mapping/delimiter");
      datasets.push({ ...row, source: source2 });
    }
  }
  if (!datasets.length || datasets.length > limits.maxDatasets) fail("Dataset count must be between 1 and " + limits.maxDatasets);
  const checks = [], usedPatterns = /* @__PURE__ */ new Set(), checkNames = /* @__PURE__ */ new Set();
  for (const row of wires.filter((row2) => row2.type === "knowledge.check")) {
    text(row.name, "Check name");
    if (checkNames.has(row.name)) fail("Duplicate check name " + row.name);
    checkNames.add(row.name);
    if (!Number.isSafeInteger(row.min) || row.min < 0 || row.max !== void 0 && (!Number.isSafeInteger(row.max) || row.max < row.min)) fail("Invalid check count bounds");
    const patternRow = target(row.pattern, "kb.pattern"), pattern = normalizeFact(wireFields(patternRow));
    if (Object.values(pattern).some(isRef)) fail("Check patterns use variables or scalars, not references");
    if (catalog) validateFact(pattern, catalog, { partial: true, variablesAllowed: true });
    checks.push({ ...row, pattern });
    usedPatterns.add(patternRow.id.$ref);
  }
  if (!checks.length || checks.length > limits.maxChecks) fail("Package needs 1.." + limits.maxChecks + " knowledge.check declarations");
  for (const row of wires.filter((row2) => row2.type === "kb.pattern")) if (!usedPatterns.has(row.id.$ref)) fail("Unreferenced check pattern " + row.id.$ref);
  return { ...root, sources, mappings, datasets, checks, wires, limits };
}
function parseCsv(source, { delimiter = ",", maxRows = 1e4, maxColumns = 1e3 } = {}) {
  if (typeof source !== "string") fail("CSV source must be text");
  if (delimiter.length !== 1 || ['"', "\r", "\n"].includes(delimiter)) fail("Invalid CSV delimiter");
  if (!Number.isSafeInteger(maxRows) || maxRows < 0 || !Number.isSafeInteger(maxColumns) || maxColumns < 1) fail("Invalid CSV limits");
  const input = source.replace(/^\uFEFF/, ""), rows = [];
  let row = [], field = "", quoted = false, closedQuote = false, fieldStarted = false, touched = false;
  function appendField() {
    row.push(field);
    field = "";
    fieldStarted = false;
    closedQuote = false;
    if (row.length > maxColumns) fail("CSV column budget exceeded");
  }
  function appendRow() {
    appendField();
    rows.push(row);
    row = [];
    touched = false;
    if (rows.length > maxRows + 1) fail("CSV row budget exceeded");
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
    if (closedQuote) fail("Characters after a closed CSV quote");
    if (c === '"') {
      if (fieldStarted) fail("Unexpected quote in CSV field");
      quoted = true;
      fieldStarted = true;
      touched = true;
      continue;
    }
    field += c;
    fieldStarted = true;
    touched = true;
  }
  if (quoted) fail("Unclosed CSV quoted field");
  if (touched || fieldStarted || row.length) appendRow();
  if (!rows.length) fail("CSV requires a header row");
  const [header, ...values] = rows;
  if (header.some((value) => !value) || new Set(header).size !== header.length) fail("CSV header names must be nonempty and unique");
  for (const [index, value] of values.entries()) if (value.length !== header.length) fail("CSV row " + (index + 2) + " has a different column count");
  return { header, rows: values };
}
function convertScalar(value, datatype) {
  if (datatype === "string") return value;
  if (datatype === "boolean") {
    if (value === "true") return true;
    if (value === "false") return false;
    fail("Boolean requires true or false, or an explicit knowledge.value mapping");
  }
  if (datatype === "integer") {
    if (!/^[+-]?\d+$/.test(value) || !Number.isSafeInteger(Number(value))) fail("Integer requires a safe, complete decimal integer");
    return Number(value);
  }
  if (datatype === "number") {
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(value) || !Number.isFinite(Number(value))) fail("Number requires a finite, complete decimal number");
    return Number(value);
  }
  fail("Unsupported scalar conversion");
}
function convertKnowledgeDataset(dataset, source, { catalog, remainingFacts = 1e4, maxColumns = 1e3 } = {}) {
  const entries = [];
  const append = (entry) => {
    validateFact(entry.fact, catalog);
    if (!isGround(entry.fact)) fail("Imported facts must be ground");
    if (catalog.facts.get(entry.fact.concept).mode === "derived") fail("Imported assertions cannot bypass a derived concept: " + entry.fact.concept);
    entries.push(entry);
    if (entries.length > remainingFacts) fail("Knowledge package fact budget exceeded");
  };
  if (dataset.format === "sop") {
    const parsed = parseNativeFacts(source, { catalog });
    const evidenceIds = new Set(parseSop(source).wires.filter((row) => row.type === "kb.evidence").map((row) => row.fact.$ref));
    for (const entry of parsed.entries) {
      if (evidenceIds.has(entry.id) && entry.source !== dataset.source.name) fail("Fact evidence source disagrees with declared dataset source");
      append({ fact: entry.fact, source: dataset.source.name, observedAt: evidenceIds.has(entry.id) ? entry.observedAt : dataset.observedAt ?? null });
    }
  } else {
    const table = parseCsv(source, { delimiter: dataset.delimiter, maxRows: remainingFacts, maxColumns });
    const offsets = new Map(table.header.map((name, index) => [name, index])), mapping = dataset.mapping;
    for (const field of mapping.fields) if (!offsets.has(field.column)) fail("Missing CSV column " + field.column);
    for (const [rowIndex, row] of table.rows.entries()) {
      const fact = { concept: mapping.concept };
      for (const item of mapping.constants) fact[item.role] = item.value;
      for (const field of mapping.fields) {
        let value = row[offsets.get(field.column)];
        if (field.trim) value = value.trim();
        const table2 = mapping.values.get(field.role);
        try {
          if (table2) {
            if (!table2.has(value)) fail("Unmapped source value " + value + " for " + field.role);
            fact[field.role] = table2.get(value);
          } else fact[field.role] = convertScalar(value, field.datatype);
        } catch (error) {
          fail(dataset.path + ": row " + (rowIndex + 2) + ", " + field.column + ": " + error.message);
        }
      }
      append({ fact: normalizeFact(fact), source: dataset.source.name, observedAt: dataset.observedAt ?? null });
    }
  }
  return entries;
}
function prepareKnowledgePackage({ manifestText, catalogText, datasets, limits: overrides } = {}) {
  const limits = knowledgeLimits(overrides), encoder = new TextEncoder();
  if (typeof manifestText !== "string" || typeof catalogText !== "string") fail("Manifest and catalog must be SOP text");
  let bytes = encoder.encode(manifestText).length + encoder.encode(catalogText).length;
  if (bytes > limits.maxBytes) fail("Knowledge package byte budget exceeded");
  const catalog = loadCatalog(catalogText);
  const manifest = parseKnowledgePackage(manifestText, { catalog, limits }), entries = [], notices = [];
  const datasetTexts = datasets instanceof Map ? datasets : new Map(Object.entries(datasets ?? {}));
  for (const dataset of manifest.datasets) {
    if (!datasetTexts.has(dataset.path)) fail("Missing dataset content " + dataset.path);
    const source = datasetTexts.get(dataset.path);
    if (typeof source !== "string") fail("Dataset source must be text");
    bytes += encoder.encode(source).length;
    if (bytes > limits.maxBytes) fail("Knowledge package byte budget exceeded");
    entries.push(...convertKnowledgeDataset(dataset, source, { catalog, remainingFacts: limits.maxFacts - entries.length, maxColumns: limits.maxColumns }));
  }
  if (bytes > limits.maxBytes) fail("Knowledge package byte budget exceeded");
  if (!entries.length) fail("Knowledge package must contain at least one assertion");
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
    if (identities.has(identity) && stableKey(identities.get(identity)) !== stableKey(entry)) fail("Conflicting assertions or provenance for one identity inside package");
    identities.set(identity, entry);
  }
  return { manifest, catalog, catalogText, entries: [...identities.values()], bytes, notices, limits };
}
function knowledgeReport(command, prepared, result = {}) {
  const manifest = prepared?.manifest;
  const root = { id: ref("report"), type: "knowledge.report", command, status: result.status ?? (result.ok === false ? "rejected" : "ok") };
  if (manifest) Object.assign(root, { name: manifest.name, version: manifest.version, facts: prepared.entries.length, datasets: manifest.datasets.length, warnings: prepared.notices.length, policy: manifest.policy });
  for (const key of ["snapshot", "previousSnapshot", "generation", "imported", "digest", "error", "detail"]) if (result[key] !== void 0) root[key] = result[key];
  const rows = [root];
  for (const [kind, count] of Object.entries(result.counts ?? {})) rows.push({ id: ref("count_" + rows.length), type: "knowledge.count", report: ref("report"), kind, count });
  for (const decision of result.decisions ?? []) rows.push({ id: ref("decision_" + rows.length), type: "knowledge.decision", report: ref("report"), index: decision.index, identity: decision.identity, kind: decision.kind, reason: decision.reason });
  for (const notice of prepared?.notices ?? []) rows.push({ id: ref("notice_" + rows.length), type: "knowledge.notice", report: ref("report"), ...notice });
  for (const check of result.checks ?? []) rows.push({ id: ref("check_" + rows.length), type: "knowledge.check-result", report: ref("report"), ...check });
  const errors = validateWires(rows, knowledgeReportSchemas);
  if (errors.length) fail("Invalid generated knowledge report: " + errors.join("; "));
  return serializeCircuit(rows);
}

// node_modules/fflate/esm/browser.js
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
function inflateSync(data, opts) {
  return inflt(data, { i: 2 }, opts && opts.out, opts && opts.dictionary);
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
function unzipSync(data, opts) {
  var files = /* @__PURE__ */ Object.create(null);
  var l = data.length;
  var e = l - 22;
  for (; b4(data, e) != 101010256; --e) {
    if (e < 0 || l - e > 65558)
      err(13);
  }
  ;
  var c = b2(data, e + 8);
  var o = b4(data, e + 16);
  if (b4(data, e - 20) == 117853008) {
    var ze = b8(data, e - 12);
    if (b4(data, ze) == 101075792) {
      c = b4(data, ze + 32);
      o = b8(data, ze + 48);
    }
  }
  if (!c)
    return files;
  var fltr = opts && opts.filter;
  var fnd = opts && opts.filenameDecoder;
  for (var i2 = 0; i2 < c; ++i2) {
    var _a2 = zh(data, o, fnd), c_1 = _a2[0], mtm = _a2[1], sc = _a2[2], su = _a2[3], fn = _a2[4], no = _a2[5], ea = _a2[6], off = _a2[7], b = slzh(data, off);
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
        files[fn] = slc(data, b, b + sc);
      else if (c_1 == 8)
        files[fn] = inflateSync(data.subarray(b, b + sc), { out: new u8(su) });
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
  return new Map(Object.entries(files).map(([name, data]) => {
    if (data.length !== lengths.get(name)) throw new TypeError("Invalid ZIP entry length for " + name);
    return [name, decoder.decode(data)];
  }));
}

export {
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
  readZipFiles
};
