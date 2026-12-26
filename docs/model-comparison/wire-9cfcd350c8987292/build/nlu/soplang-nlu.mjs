var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// <define:process.env>
var define_process_env_default;
var init_define_process_env = __esm({
  "<define:process.env>"() {
    define_process_env_default = {};
  }
});

// portableLib/archive.mjs
async function inflateArchive(source) {
  let bytes;
  if (source instanceof ArrayBuffer || ArrayBuffer.isView(source)) {
    bytes = new Uint8Array(source.buffer ?? source, source.byteOffset ?? 0, source.byteLength);
  } else {
    const response = await fetch(source);
    if (!response.ok) throw Error("Unable to load " + source + " (HTTP " + response.status + ")");
    bytes = new Uint8Array(await response.arrayBuffer());
  }
  const view2 = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.length < 30 || view2.getUint32(0, true) !== 67324752 || view2.getUint16(8, true) !== 8) {
    throw Error("Invalid portable NLU ZIP");
  }
  const start2 = 30 + view2.getUint16(26, true) + view2.getUint16(28, true);
  const end = start2 + view2.getUint32(18, true);
  if (end > bytes.length) throw Error("Truncated portable NLU ZIP");
  const packed = new Blob([bytes.subarray(start2, end)]);
  const body = await new Response(packed.stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer();
  if (body.byteLength !== view2.getUint32(22, true)) throw Error("Truncated portable NLU archive entry");
  return body;
}
var init_archive = __esm({
  "portableLib/archive.mjs"() {
    init_define_process_env();
  }
});

// portable:portable:assets
var archive, assets, asset;
var init_portable_assets = __esm({
  async "portable:portable:assets"() {
    init_define_process_env();
    init_archive();
    archive = await inflateArchive(new URL("./soplang-nlu-assets.zip", import.meta.url));
    assets = new Map(JSON.parse(new TextDecoder().decode(archive)));
    asset = (key) => assets.get(key);
  }
});

// lib/schema.mjs
function parseWires(sop) {
  return sop.split("\n").map((line, index) => [line, index]).filter(([line]) => line.trim() && !line.trimStart().startsWith("#")).map(([line, index]) => {
    const head = /^@([A-Za-z0-9_.-]+)\s+([A-Za-z][A-Za-z0-9_.-]*)(?=\s|$)/u.exec(line);
    if (!head) throw new SyntaxError(`Line ${index + 1} is not a wire: ${line.slice(0, 40)}`);
    const rest = line.slice(head[0].length);
    const slots = [...rest.matchAll(/\s+([a-z_]+)=("(?:[^"\\]|\\.)*"|[^\s"]+)/gu)];
    if (slots.reduce((sum, match) => sum + match[0].length, 0) !== rest.trimEnd().length) throw new SyntaxError(`Line ${index + 1} has text that is no key=value pair`);
    return { id: head[1], type: head[2], slots: slots.map((match) => [match[1], match[2]]) };
  });
}
function loadSchema(text) {
  const wires = parseWires(text);
  const all = (wire, key) => wire.slots.filter(([k]) => k === key).map(([, raw]) => raw);
  const moduleWire = wires.find((wire) => wire.type === "core.module");
  const module = moduleWire ? {
    id: moduleWire.id,
    name: all(moduleWire, "name")[0],
    version: Number(all(moduleWire, "version")[0] ?? NaN),
    exports: all(moduleWire, "exports")
  } : null;
  const own = {};
  for (const wire of wires.filter((w) => w.type === "core.type")) {
    const name = all(wire, "of")[0];
    own[name] = { closed: all(wire, "closed")[0] !== "false", extends: all(wire, "extends"), content: all(wire, "content"), slots: {}, order: [] };
  }
  for (const wire of wires.filter((w) => w.type === "core.slot")) {
    const [of] = all(wire, "of"), [key] = all(wire, "key");
    if (!own[of]) continue;
    own[of].slots[key] ??= {
      key,
      kinds: all(wire, "kind"),
      options: all(wire, "enum"),
      targets: all(wire, "type"),
      many: all(wire, "many")[0] === "true",
      required: all(wire, "required")[0] === "true",
      present: all(wire, "present")[0] === "true",
      head: all(wire, "head")[0] === "true",
      arguments: all(wire, "argument")
    };
    if (!own[of].order.includes(key)) own[of].order.push(key);
  }
  const types2 = {};
  const resolve = (name, seen = /* @__PURE__ */ new Set()) => {
    if (types2[name]) return types2[name];
    const type = own[name];
    if (!type || seen.has(name)) return null;
    seen.add(name);
    const slots = {}, order2 = [];
    for (const parent of type.extends) {
      const base = resolve(parent, seen);
      if (!base) continue;
      for (const key of base.order) if (!slots[key]) {
        slots[key] = base.slots[key];
        order2.push(key);
      }
    }
    for (const key of type.order) if (!slots[key]) {
      slots[key] = type.slots[key];
      order2.push(key);
    }
    const prefix = module?.name ? module.name + "." : null;
    const content = type.content.length ? type.content : type.extends.map((parent) => types2[parent]?.content ?? []).find((c) => c.length) ?? [];
    return types2[name] = {
      closed: type.closed,
      extends: type.extends,
      slots,
      order: order2,
      content,
      exported: Boolean(prefix && name.startsWith(prefix) && module.exports.includes(name.slice(prefix.length)))
    };
  };
  for (const name of Object.keys(own)) resolve(name);
  return { module, types: types2, wires };
}
function isA(schema2, name, target, seen = /* @__PURE__ */ new Set()) {
  if (name === target) return true;
  if (seen.has(name)) return false;
  seen.add(name);
  return (schema2.types[name]?.extends ?? []).some((parent) => isA(schema2, parent, target, seen));
}
function checkCircuit(circuit, schema2, options = {}) {
  const findings = [], push = (finding) => findings.push(finding);
  let wires = circuit;
  if (typeof circuit === "string") {
    try {
      wires = parseWires(circuit);
    } catch (error) {
      return [{ code: "not-a-circuit", message: error.message }];
    }
  }
  if (!wires.length) return [{ code: "empty-circuit" }];
  const byId = /* @__PURE__ */ new Map();
  for (const wire of wires) {
    if (byId.has(wire.id)) push({ code: "duplicate-id", wire: wire.id });
    byId.set(wire.id, wire);
  }
  const prefix = schema2.module?.name;
  const referrers = /* @__PURE__ */ new Map();
  for (const wire of wires) for (const [key, raw] of wire.slots) if (raw.startsWith("$")) {
    const list = referrers.get(raw.slice(1)) ?? referrers.set(raw.slice(1), []).get(raw.slice(1));
    list.push([wire, key]);
  }
  for (const wire of wires) {
    const type = schema2.types[wire.type];
    if (prefix && namespaceOf(wire.type) !== prefix) {
      push({ code: "wrong-namespace", wire: wire.id, value: wire.type });
      continue;
    }
    if (!type?.exported) {
      push({ code: "unknown-type", wire: wire.id, value: wire.type });
      continue;
    }
    const seen = /* @__PURE__ */ new Map();
    let last = -1;
    for (const [key, raw] of wire.slots) {
      const slot = type.slots[key];
      if (!slot) {
        if (type.closed) push({ code: options.unknownKey?.(key) ?? "unknown-key", wire: wire.id, key });
        continue;
      }
      seen.set(key, (seen.get(key) ?? 0) + 1);
      if (seen.get(key) > 1 && !slot.many) push({ code: "repeated-key", wire: wire.id, key });
      if (options.order) {
        const position = type.order.indexOf(key);
        if (position < last) push({ code: "key-order", wire: wire.id, key });
        last = Math.max(last, position);
      }
      if (slot.options.length) {
        if (!slot.options.includes(raw)) push({ code: "unknown-value", wire: wire.id, key, value: raw });
        continue;
      }
      const kind = valueKind(raw);
      if (!slot.kinds.includes(kind)) {
        push({ code: "wrong-value-kind", wire: wire.id, key, value: raw });
        continue;
      }
      if (kind === "atom") {
        const atoms = options.atoms?.(key);
        if (atoms && !atoms.includes(raw)) push({ code: "unknown-value", wire: wire.id, key, value: raw });
      }
      if (kind === "ref") {
        const target = byId.get(raw.slice(1));
        if (!target) push({ code: "missing-wire", wire: wire.id, key, value: raw });
        else if (target === wire) push({ code: "refers-to-itself", wire: wire.id, key });
        else if (!slot.targets.some((name) => isA(schema2, target.type, name))) push({ code: "wrong-wire-type", wire: wire.id, key, value: raw });
      }
      options.value?.(wire, key, raw, slot, push);
    }
    for (const key of type.order) if (type.slots[key].present && !seen.has(key)) push({ code: "missing-key", wire: wire.id, key });
    if (options.complete) {
      if (type.content.length && !type.content.some((key) => seen.has(key))) push({ code: "missing-content", wire: wire.id });
      const headKey = type.order.find((key) => type.slots[key].head && seen.has(key));
      const headRaw = headKey && wire.slots.find(([k]) => k === headKey)[1];
      const head = headRaw && valueKind(headRaw) === "string" ? JSON.parse(headRaw) : null;
      for (const argument of options.needs?.(wire, { byId, seen, referrers, type, head }) ?? []) {
        if (![...seen.keys()].some((key) => type.slots[key].arguments.includes(argument))) push({ code: "missing-argument", wire: wire.id, key: argument });
      }
    }
    options.wire?.(wire, { byId, seen, referrers, type }, push);
  }
  return findings;
}
function checkSchema(text) {
  const findings = checkCircuit(text, core());
  if (findings.some((f) => f.code === "not-a-circuit" || f.code === "empty-circuit")) return findings;
  const schema2 = loadSchema(text), wires = schema2.wires, push = (finding) => findings.push(finding);
  const all = (wire, key) => wire.slots.filter(([k]) => k === key).map(([, raw]) => raw);
  const modules = wires.filter((wire) => wire.type === "core.module");
  if (modules.length !== 1) {
    push({ code: "module-count", value: modules.length });
    return findings;
  }
  const { name } = schema2.module, prefix = name + ".";
  if (!NAME.test(name ?? "")) push({ code: "bad-name", wire: modules[0].id, key: "name", value: name });
  if (modules[0].id !== name) push({ code: "module-id", wire: modules[0].id, value: name });
  const declared = new Set(wires.filter((w) => w.type === "core.type").map((w) => all(w, "of")[0]));
  const inModule = (type) => type.startsWith(prefix) && NAME.test(type.slice(prefix.length));
  for (const wire of wires) {
    if (wire.type === "core.type") {
      const [of] = all(wire, "of");
      if (!inModule(of)) push({ code: "bad-name", wire: wire.id, key: "of", value: of });
      if (wire.id !== of) push({ code: "wrong-id", wire: wire.id, value: of });
      for (const parent of all(wire, "extends")) if (!declared.has(parent)) push({ code: "unknown-extends", wire: wire.id, key: "extends", value: parent });
    }
    if (wire.type === "core.slot") {
      const [of] = all(wire, "of"), [key] = all(wire, "key"), kinds2 = all(wire, "kind"), targets = all(wire, "type");
      if (!declared.has(of)) push({ code: "unknown-of", wire: wire.id, key: "of", value: of });
      if (!KEY.test(key ?? "")) push({ code: "bad-name", wire: wire.id, key: "key", value: key });
      if (wire.id !== `${of}.${key}`) push({ code: "wrong-id", wire: wire.id, value: `${of}.${key}` });
      for (const target of targets) if (!declared.has(target)) push({ code: "unknown-target", wire: wire.id, key: "type", value: target });
      if (kinds2.includes("ref") && !targets.length) push({ code: "ref-without-type", wire: wire.id });
      if (targets.length && !kinds2.includes("ref")) push({ code: "type-without-ref", wire: wire.id });
      if (kinds2.length && all(wire, "enum").length) push({ code: "kind-and-enum", wire: wire.id });
      if (!kinds2.length && !all(wire, "enum").length) push({ code: "no-kind", wire: wire.id });
    }
  }
  for (const wire of wires.filter((w) => w.type === "core.type")) {
    const [of] = all(wire, "of"), keys2 = schema2.types[of]?.order ?? [];
    for (const key of all(wire, "content")) if (!keys2.includes(key)) push({ code: "unknown-content", wire: wire.id, key: "content", value: key });
  }
  for (const exported of schema2.module.exports) if (!declared.has(prefix + exported)) push({ code: "unknown-export", wire: modules[0].id, key: "exports", value: exported });
  const ownKeys = /* @__PURE__ */ new Map();
  for (const wire of wires.filter((w) => w.type === "core.slot")) {
    const [of] = all(wire, "of"), [key] = all(wire, "key");
    const keys2 = ownKeys.get(of) ?? ownKeys.set(of, []).get(of);
    if (keys2.includes(key)) push({ code: "duplicate-key", wire: wire.id, key });
    keys2.push(key);
  }
  const inherited = (type, seen = /* @__PURE__ */ new Set()) => seen.has(type) ? [] : (seen.add(type), (schema2.types[type]?.extends ?? []).flatMap((parent) => [...ownKeys.get(parent) ?? [], ...inherited(parent, seen)]));
  for (const [type, keys2] of ownKeys) {
    const from = new Set(inherited(type));
    for (const key of keys2) if (from.has(key)) push({ code: "duplicate-key", wire: `${type}.${key}`, key });
  }
  return findings;
}
var CORE_TEXT, valueKind, namespaceOf, coreSchema, core, NAME, KEY;
var init_schema = __esm({
  async "lib/schema.mjs"() {
    init_define_process_env();
    await init_portable_assets();
    CORE_TEXT = asset("schema/core");
    valueKind = (raw) => raw.startsWith('"') ? "string" : raw.startsWith("$") ? "ref" : /^-?\d+$/u.test(raw) ? "integer" : /^-?\d*\.\d+$/u.test(raw) ? "decimal" : "atom";
    namespaceOf = (type) => type.includes(".") ? type.slice(0, type.lastIndexOf(".")) : "";
    core = () => coreSchema ??= loadSchema(CORE_TEXT);
    NAME = /^[a-z][a-z0-9]*(?:[-_][a-z0-9]+)*$/u;
    KEY = /^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/u;
  }
});

// lib/syntax.mjs
function wordsOf(text) {
  const words = [];
  for (const match of text.matchAll(WORD)) {
    const surface = match[0];
    if (MARK.test(surface)) continue;
    const cut = CLITIC.exec(surface);
    if (cut?.index > 0) {
      words.push(
        { text: surface.slice(0, cut.index), start: match.index, end: match.index + cut.index },
        { text: surface.slice(cut.index), start: match.index + cut.index, end: match.index + surface.length }
      );
    } else words.push({ text: surface, start: match.index, end: match.index + surface.length });
  }
  return words;
}
function abbreviationDot(words, gaps, i) {
  const w = words[i], next = words[i + 1], prev = words[i - 1];
  const opener = OPENER.has(next.toLowerCase());
  if (LETTER.test(w)) {
    if (LETTER.test(next) && gaps[i + 2] === ".") return true;
    const inRun = prev !== void 0 && LETTER.test(prev) && gaps[i] === ".";
    if (LOWER.test(w)) return next !== "i" && (LOWER.test(next) || next === "&" || /^\d/u.test(next));
    if (inRun) return !opener;
    return prev !== void 0 && prev.length > 1 && UPPER.test(prev) && next.length > 1 && UPPER.test(next) && !opener;
  }
  if (TITLE.has(w.toLowerCase()) && !opener) return true;
  return SHORT_FORM.test(w) && prev !== void 0 && !/[.!?…:;]/u.test(gaps[i]) && LOWER.test(next) && next !== "i";
}
function clockColon(words, gaps, i) {
  const h = words[i], m = words[i + 1];
  return /^\d{1,2}$/u.test(h) && +h <= 24 && /^[0-5]\d$/u.test(m) && gaps[i + 2] !== ",";
}
function listGaps(text, tokens, gaps) {
  if (!text.includes("\n")) return;
  const labels2 = /* @__PURE__ */ new Set();
  let previous;
  for (const match of text.matchAll(/^([ \t]*)([A-Z]|[a-z]|[0-9]{1,3})([.)])[ \t]+\S[^\r\n]*/gmu)) {
    const [, indent, label2, mark] = match;
    const number = /^\d/u.test(label2);
    const item = {
      start: match.index + indent.length,
      end: match.index + match[0].length,
      style: indent + mark + (number ? "number" : label2 === label2.toUpperCase() ? "upper" : "lower"),
      ordinal: number ? Number(label2) : label2.charCodeAt(0)
    };
    if (previous && item.style === previous.style && item.ordinal === previous.ordinal + 1 && /^\r?\n$/u.test(text.slice(previous.end, match.index))) {
      labels2.add(previous.start);
      labels2.add(item.start);
    }
    previous = item;
  }
  for (let i = 0; i < tokens.length; i++) {
    if (!labels2.has(tokens[i].start)) continue;
    gaps[i + 1] = gaps[i + 1].replace(/^[.)]/u, "");
    if (i && !gaps[i]) gaps[i] = ";";
  }
}
function documentSegments(text, tokens, gaps) {
  const starts = /* @__PURE__ */ new Map([[0, {}]]);
  const protectedSpans = [];
  let fence, previousLine, quotedLineEnd;
  for (const line of text.matchAll(/^[^\r\n]+/gmu)) {
    const at2 = line.index, end = at2 + line[0].length;
    const prior = previousLine;
    previousLine = { at: at2, end, surface: line[0] };
    const adjacent = prior && /^\r?\n$/u.test(text.slice(prior.end, at2));
    const marker = /^[ \t]*(`{3,}|~{3,})(.*)$/u.exec(line[0]);
    if (fence) {
      if (marker && marker[1][0] === fence.mark[0] && marker[1].length >= fence.mark.length && !marker[2].trim()) {
        protectedSpans.push([fence.start, end]);
        starts.set(end, {});
        fence = null;
      }
      continue;
    }
    if (marker && !(marker[1][0] === "`" && marker[2].includes("`"))) {
      fence = { mark: marker[1], start: at2 };
      starts.set(at2, { literal: true });
      continue;
    }
    if (adjacent && prior.surface.trim() && /^[ \t]*(?:={2,}|-{3,})[ \t]*$/u.test(line[0])) {
      if (!starts.has(prior.at) && !protectedSpans.some(([a, b]) => a <= prior.at && prior.at < b)) starts.set(prior.at, {});
      starts.set(at2, { literal: true });
      starts.set(end, {});
      continue;
    }
    if (/^[ \t]*(?:(?:\*[ \t]*){3,}|(?:_[ \t]*){3,}|(?:-[ \t]*){3,})$/u.test(line[0])) {
      starts.set(at2, { literal: true });
      starts.set(end, {});
      continue;
    }
    const prefix = /^[ \t]*(#{1,6}(?=[ \t])|>[ \t]?|[-+*](?=[ \t])|•)[ \t]*/u.exec(line[0]);
    if (prefix && line[0].slice(prefix[0].length).trim()) {
      const quote = prefix[1].startsWith(">");
      if (!quote || !adjacent || quotedLineEnd !== prior.end) starts.set(at2, { body: at2 + prefix[0].length });
      if (quote) quotedLineEnd = end;
      if (prefix[1].startsWith("#")) starts.set(end, {});
    } else if (adjacent && quotedLineEnd === prior.end) starts.set(at2, {});
  }
  if (fence) protectedSpans.push([fence.start, text.length]);
  for (const code of text.matchAll(/(?<!`)(`+)(?!`)[^\n]*?(?<!`)\1(?!`)/gu)) protectedSpans.push([code.index, code.index + code[0].length]);
  const protectedAt = (at2) => protectedSpans.some(([a, b]) => a <= at2 && at2 < b);
  const cut = (at2) => {
    if (!protectedAt(at2) && !starts.has(at2) && ![...starts].some(([start2, s]) => start2 < at2 && at2 <= s.body)) starts.set(at2, {});
  };
  for (const m of text.matchAll(/(?:\r?\n[ \t]*){2,}|:[ \t]*\r?\n[ \t]*/gu)) cut(m.index + m[0].length);
  let previous;
  for (const m of text.matchAll(/(?<!\S)(\(?)([A-Za-z]|\d{1,3})([.)])[ \t]+(?=\S)/gu)) {
    if (protectedAt(m.index)) continue;
    const [, open, label2, delimiter] = m;
    if (open && delimiter !== ")") continue;
    const numeric = /^\d/u.test(label2);
    const lineBefore = text.slice(text.lastIndexOf("\n", m.index - 1) + 1, m.index);
    const lineStart = !lineBefore.trim();
    const item = {
      start: m.index,
      body: m.index + m[0].length,
      style: open + delimiter + (numeric ? "n" : UPPER.test(label2) ? "A" : "a"),
      ordinal: numeric ? Number(label2) : label2.charCodeAt(0),
      eligible: lineStart || /[.!?…:;][”’»"')\]]*\s*$/u.test(lineBefore)
    };
    if (previous?.eligible && previous.style === item.style && previous.ordinal + 1 === item.ordinal) {
      const between = text.slice(previous.body, item.start);
      if (between.trim() && (lineStart || !/\n[ \t]*\r?\n/u.test(between) && !/\b(?:and|or)[ \t]+$/iu.test(between))) {
        starts.set(previous.start, { body: previous.body });
        starts.set(item.start, { body: item.body });
        item.eligible = true;
      }
    }
    previous = item;
  }
  const quoted = [];
  for (const m of text.matchAll(/“[^”]+”|«[^»]+»|"[^"\n]+"|‘[^’]+’|(?<![\p{L}\p{N}])'[^'\n]+'(?![\p{L}\p{N}])/gu)) {
    if (protectedAt(m.index)) continue;
    if (/:\s*$/u.test(text.slice(0, m.index))) cut(m.index);
    else if (text.slice(0, m.index).trim() && !/[.!?]\s*$/u.test(text.slice(0, m.index)) && !/\n\s*\n\s*$/u.test(text.slice(0, m.index))) {
      quoted.push([m.index, m.index + m[0].length - 1]);
    }
  }
  for (const m of text.matchAll(/\([^()\n]*[.!?…][^()\n]*\)/gu)) {
    const before4 = text.slice(0, m.index);
    if (!protectedAt(m.index) && before4.trim() && !/[.!?…:]\s*$/u.test(before4) && !/\n\s*$/u.test(before4)) quoted.push([m.index, m.index + m[0].length - 1]);
  }
  const bodies = new Set([...starts.values()].map((s) => s.body).filter((v) => v !== void 0));
  for (let i = 1; i < tokens.length; i++) {
    if (!/[.!?…]/u.test(gaps[i]) || bodies.has(tokens[i].start)) continue;
    const left = tokens[i - 1].end, raw = text.slice(left, tokens[i].start);
    const end = /^([.!?…]+[”’»"')\]]*)(\s+)(?=[“‘«"'(\[]*$)/u.exec(raw);
    if (!end || protectedAt(left) || quoted.some(([a, b]) => a < left && left + end[1].length <= b)) continue;
    if (/[”’»"']$/u.test(end[1]) && LOWER.test(tokens[i].text)) continue;
    if (!/[\r\n]/u.test(end[2]) && /(?:[)\]]|^(?:\.{2,}|…)[.…]*)$/u.test(end[1]) && LOWER.test(tokens[i].text)) continue;
    cut(left + end[1].length + end[2].length);
  }
  const bounds = [...starts.keys()].sort((a, b) => a - b);
  const parts2 = [];
  for (const [i, start2] of bounds.entries()) {
    const end = bounds[i + 1] ?? text.length;
    const meta = starts.get(start2);
    if (end <= start2 || !wordsOf(text.slice(start2, end)).length) continue;
    parts2.push({ start: start2, end, body: meta.body ?? start2, literal: meta.literal ?? false });
  }
  return parts2;
}
function readerInput(text, { listBoundaries = true, segments = false } = {}) {
  const ws = wordsOf(text);
  let prev = 0;
  const gaps = [];
  for (const w of ws) {
    gaps.push(text.slice(prev, w.start).replace(/\s+/gu, ""));
    prev = w.end;
  }
  gaps.push(text.slice(prev).replace(/\s+/gu, ""));
  const words = ws.map((w) => w.text);
  const inside = words.map((w, i) => i + 1 < words.length && (gaps[i + 1] === "." && abbreviationDot(words, gaps, i) || gaps[i + 1] === ":" && clockColon(words, gaps, i)));
  inside.forEach((no, i) => {
    if (no) gaps[i + 1] = "";
  });
  if (listBoundaries) listGaps(text, ws, gaps);
  return segments ? { words, gaps, segments: documentSegments(text, ws, gaps) } : { words, gaps };
}
function wordsOfValue(surface) {
  const parts2 = [];
  for (const piece of String(surface).trim().split(/\s+/u)) {
    if (LONE_CLITIC.test(piece)) parts2.push(piece);
    else parts2.push(...wordsOf(piece).map((word) => word.text));
  }
  return parts2;
}
function readSchema(source) {
  const types2 = {};
  for (const line of source.split("\n")) {
    if (!line.startsWith("@") || !line.includes(" core.slot ")) continue;
    const attrs = [...line.matchAll(/([a-z_]+)=(\S+)/gu)].map((match) => [match[1], match[2]]);
    const all = (name) => attrs.filter((pair) => pair[0] === name).map((pair) => pair[1]);
    const [of] = all("of"), [key] = all("key");
    const options = all("enum");
    (types2[of] ??= {})[key] = {
      kind: options.length ? "enum" : all("kind")[0],
      many: all("many")[0] === "true",
      required: all("required")[0] === "true",
      options,
      targets: all("type")
    };
  }
  return types2;
}
function parseCircuit(sop) {
  return sop.split("\n").filter((line) => line.trim()).map((line, number) => {
    const head = /^@([A-Za-z0-9_.-]+)\s+([a-z.]+)(?=\s|$)/u.exec(line);
    if (!head) throw new SyntaxError(`Line ${number + 1} is not a wire: ${line.slice(0, 40)}`);
    const rest = line.slice(head[0].length);
    const slots = [...rest.matchAll(/\s+([a-z_]+)=("(?:[^"\\]|\\.)*"|[^\s"]+)/gu)];
    if (slots.reduce((sum, match) => sum + match[0].length, 0) !== rest.trimEnd().length) throw new SyntaxError(`Line ${number + 1} has text that is no key=value pair`);
    return { id: head[1], type: head[2], slots: slots.map((match) => [match[1], match[2]]) };
  });
}
function validateSyntax(text, sop) {
  const findings = [], placements = [];
  const words = wordsOf(text);
  const fail = () => ({ valid: false, findings, placements, words: words.length });
  let wires;
  try {
    wires = parseCircuit(sop);
  } catch (error) {
    findings.push({ code: "not-a-circuit", message: error.message });
    return fail();
  }
  if (!wires.length) {
    findings.push({ code: "empty-circuit" });
    return fail();
  }
  const byId = new Map(wires.map((wire) => [wire.id, wire]));
  const generic = checkCircuit(wires, schemaChecked, { wire: (wire, { seen }, push) => {
    const has2 = (key) => seen.has(key);
    const value = (key) => wire.slots.find((slot) => slot[0] === key)?.[1];
    if (wire.type === "syntax.clause") {
      if (value("form") === "fragment" && has2("verb")) push({ code: "fragment-with-verb", wire: wire.id });
      if (has2("form") && value("form") !== "fragment" && !has2("verb")) push({ code: "clause-without-verb", wire: wire.id });
      if (has2("ellipsis") && value("form") !== "fragment") push({ code: "ellipsis-outside-fragment", wire: wire.id });
      if (has2("ellipsis") && !byId.get(value("ellipsis").slice(1))?.slots.some((slot) => slot[0] === "verb")) push({ code: "ellipsis-of-a-clause-without-verb", wire: wire.id });
    }
    if (wire.type === "syntax.coordination") {
      const members = wire.slots.filter((slot) => slot[0] === "conjunct").map((slot) => slot[1]);
      if (members.length < 2 || new Set(members).size !== members.length) push({ code: "coordination-needs-two-conjuncts", wire: wire.id });
      if (new Set(members.map((member) => byId.get(member.slice(1))?.type)).size > 1) push({ code: "mixed-conjuncts", wire: wire.id });
    }
  } });
  for (const finding of generic) {
    const slot = schema[byId.get(finding.wire)?.type]?.[finding.key];
    if (finding.code === "wrong-namespace" || finding.code === "unknown-type") findings.push({ code: "unknown-type", wire: finding.wire, type: finding.value });
    else if (finding.code === "wrong-value-kind") findings.push({ ...finding, code: slot.kind === "ref" ? "missing-wire" : "expected-quoted-words" });
    else if (finding.code === "refers-to-itself" && !slot.targets.includes(byId.get(finding.wire).type)) {
      findings.push({ code: "wrong-wire-type", wire: finding.wire, key: finding.key, value: "$" + finding.wire });
    } else findings.push(finding);
  }
  if (!wires.some((wire) => wire.type === "syntax.clause")) findings.push({ code: "no-clause" });
  const lexical = [];
  for (const wire of wires) for (const [key, raw] of wire.slots) {
    if (raw.startsWith('"') && schema[wire.type]?.[key]?.kind === "string")
      lexical.push({ wire, key, raw, order: lexical.length });
  }
  function align(slots, reserve) {
    const findings2 = [], placements2 = [];
    const taken = new Array(words.length).fill(false);
    for (const { wire, key, raw, order: order2 } of slots) {
      let surface;
      try {
        surface = JSON.parse(raw);
      } catch {
        findings2.push({ code: "bad-quote", wire: wire.id, key });
        continue;
      }
      const wanted = wordsOfValue(surface);
      if (!wanted.length) {
        findings2.push({ code: "value-without-words", wire: wire.id, key, value: surface });
        continue;
      }
      let at2 = -1;
      for (let start2 = 0; start2 + wanted.length <= words.length && at2 < 0; start2++) {
        if (reserve && /[-‐‑]/u.test(surface) && text.slice(words[start2].start, words[start2 + wanted.length - 1].end) !== surface) continue;
        if (wanted.every((word, k) => !taken[start2 + k] && words[start2 + k].text === word)) at2 = start2;
      }
      if (at2 < 0) {
        findings2.push({ code: "words-not-in-message", wire: wire.id, key, value: surface });
        continue;
      }
      for (let k = 0; k < wanted.length; k++) taken[at2 + k] = true;
      placements2[order2] = { wire: wire.id, key, first: at2, last: at2 + wanted.length - 1 };
    }
    const uncovered = words.filter((_, index) => !taken[index]).map((word) => word.text);
    if (uncovered.length) findings2.push({ code: "uncovered-words", words: uncovered });
    return { findings: findings2, placements: placements2.filter(Boolean) };
  }
  let match = align(lexical, false);
  if (!findings.length && match.findings.some((f) => f.code === "words-not-in-message" && /[-‐‑]/u.test(f.value))) {
    const priority = (s) => Number(/[-‐‑]/u.test(s.raw));
    const next = align([...lexical].sort((a, b) => priority(b) - priority(a)), true);
    if (!next.findings.length) match = next;
  }
  findings.push(...match.findings);
  placements.push(...match.placements);
  return { valid: findings.length === 0, findings, placements, words: words.length };
}
function writeCircuit(text, wires) {
  const words = wordsOf(text);
  const owner = new Array(words.length).fill(null);
  for (const wire of wires) for (const slot of wire.slots) {
    if (!slot.span) continue;
    const [first2, last] = slot.span;
    if (!(first2 >= 0 && last >= first2 && last < words.length)) throw new RangeError(`Wire ${wire.id} has a span outside the message`);
    for (let index = first2; index <= last; index++) {
      if (owner[index]) throw new Error(`The word "${words[index].text}" is claimed twice (${owner[index].wire.id} and ${wire.id})`);
      owner[index] = { wire, slot };
    }
  }
  const missing = words.filter((_, index) => !owner[index]).map((word) => word.text);
  if (missing.length) throw new Error("Words not covered: " + missing.join(" "));
  const sequence = (slot) => words.slice(slot.span[0], slot.span[1] + 1).map((word) => word.text);
  const before4 = new Map(wires.map((wire) => [wire, /* @__PURE__ */ new Set()]));
  for (const wire of wires) for (const slot of wire.slots) {
    if (!slot.span) continue;
    const wanted = sequence(slot);
    for (let start2 = 0; start2 < slot.span[0]; start2++) {
      if (!wanted.every((word, k) => words[start2 + k]?.text === word)) continue;
      const blocker = owner[start2].wire;
      if (blocker !== wire) before4.get(wire).add(blocker);
    }
  }
  const firstWord2 = (wire) => Math.min(...wire.slots.filter((slot) => slot.span).map((slot) => slot.span[0]), Infinity);
  const pending = [...wires].sort((a, b) => firstWord2(a) - firstWord2(b)), ordered = [];
  let crossing = null;
  while (pending.length) {
    const next = pending.findIndex((wire) => [...before4.get(wire)].every((other) => ordered.includes(other)));
    if (next < 0) {
      crossing = pending.map((wire) => wire.id);
      ordered.push(...pending.splice(0));
      break;
    }
    ordered.push(...pending.splice(next, 1));
  }
  const quote = (slot) => {
    const start2 = words[slot.span[0]].start, end = words[slot.span[1]].end;
    const surface = text.slice(start2, end);
    if (!/[)\]}]/u.test(text[end] ?? "")) return JSON.stringify(surface);
    const close = { '"': '"', "'": "'", "\u201C": "\u201D", "\u2018": "\u2019", "\xAB": "\xBB" }[text[start2 - 1]];
    if (!close || surface.includes(close)) return JSON.stringify(surface);
    const pairs = { "(": ")", "[": "]", "{": "}" }, pending2 = [];
    for (const c of surface) {
      if (pairs[c]) pending2.push(pairs[c]);
      else if (/[)\]}]/u.test(c) && pending2.pop() !== c) return JSON.stringify(surface);
    }
    const tail = pending2.reverse().join("");
    if (!tail || !text.startsWith(tail, end)) return JSON.stringify(surface);
    const rest = text.slice(end + tail.length).match(/^[,.!?…]?[ \t]*/u)[0];
    return JSON.stringify(surface + (text[end + tail.length + rest.length] === close ? tail : ""));
  };
  const sop = ordered.map((wire) => {
    const atoms = wire.slots.filter((slot) => slot.value !== void 0).map((slot) => `${slot.key}=${slot.value}`);
    const quoted = wire.slots.filter((slot) => slot.span).sort((a, b) => a.span[0] - b.span[0]).map((slot) => `${slot.key}=${quote(slot)}`);
    const refs3 = wire.slots.filter((slot) => slot.ref !== void 0).map((slot) => `${slot.key}=$${slot.ref}`);
    return [`@${wire.id} ${wire.type}`, ...atoms, ...quoted, ...refs3].join(" ");
  }).join("\n");
  if (crossing && validateSyntax(text, sop).findings.some((finding) => ["words-not-in-message", "uncovered-words"].includes(finding.code)))
    throw new Error("Repeated words cross between wires: no order of the wires aligns them (" + crossing.join(", ") + ")");
  return sop;
}
function coreOf(text, sop) {
  const check = validateSyntax(text, sop);
  if (!check.valid) return null;
  const wires = parseCircuit(sop), byId = new Map(wires.map((wire) => [wire.id, wire]));
  const firstOf = /* @__PURE__ */ new Map();
  for (const { wire, first: first2 } of check.placements) firstOf.set(wire, Math.min(firstOf.get(wire) ?? Infinity, first2));
  const name = (id, depth = 0) => {
    const wire = byId.get(id);
    if (firstOf.has(id) && wire.type !== "syntax.relation" && wire.type !== "syntax.coordination") return String(firstOf.get(id));
    const refs3 = wire.slots.filter((slot) => slot[1].startsWith("$")).map((slot) => depth > 6 ? "?" : name(slot[1].slice(1), depth + 1));
    return wire.type === "syntax.coordination" ? "[" + refs3.sort().join("+") + "]" : "(" + refs3.join(">") + ")";
  };
  const lines = check.placements.map(({ wire, key, first: first2, last }) => `${first2}-${last} ${key} @${name(wire)}`);
  for (const wire of wires) for (const [key, raw] of wire.slots) {
    if (raw.startsWith('"')) continue;
    lines.push(`${wire.type.slice(7)} ${name(wire.id)} ${key} ${raw.startsWith("$") ? name(raw.slice(1)) : raw}`);
  }
  return [...new Set(lines)].sort().join("\n");
}
var WORD, CLITIC, MARK, TITLE, OPENER, LETTER, UPPER, LOWER, SHORT_FORM, LONE_CLITIC, schemaText, schema, schemaChecked;
var init_syntax = __esm({
  async "lib/syntax.mjs"() {
    init_define_process_env();
    await init_portable_assets();
    await init_schema();
    WORD = /[0-9]{4}-[0-9]{2}-[0-9]{2}(?![\p{L}\p{M}\p{N}_])|[0-9]{1,2}:[0-9]{2}(?::[0-9]{2})?(?![\p{L}\p{M}\p{N}_])|(?<![\p{L}\p{M}\p{N}_+\-])[+-][0-9]+(?![\p{L}\p{M}\p{N}_]|[.:]\d)|[+-]?(?:[0-9]+\.[0-9]+|\.[0-9]+)(?![\p{L}\p{M}\p{N}_])|[\p{L}\p{M}\p{N}_]+(?:['’][\p{L}\p{M}\p{N}_]+)*|[^\s]/gu;
    CLITIC = /(?:n[’']t|[’'](?:s|d|m|re|ve|ll))$/iu;
    MARK = /^[.,;:!?()[\]{}"'“”‘’«»—–\-…/\\]+$/u;
    TITLE = /* @__PURE__ */ new Set(["mr", "mrs", "ms", "dr", "prof", "st", "mt", "vs", "v"]);
    OPENER = new Set("i the a an this that these those it its he she we they you there here then and but so or if when what who whom whose where why how which please thanks thank is are was were can could would will should shall do does did let also now ok okay yes no hi hey hello my our your his her their in on at for with from to by of as after before not just well oh".split(" "));
    LETTER = /^\p{L}$/u;
    UPPER = /^\p{Lu}/u;
    LOWER = /^\p{Ll}/u;
    SHORT_FORM = /^\p{Lu}\p{Ll}{1,3}$/u;
    LONE_CLITIC = /^[’'](?:s|d|m|re|ve|ll)$/iu;
    schemaText = asset("schema/syntax");
    schema = readSchema(schemaText);
    schemaChecked = loadSchema(schemaText);
  }
});

// portableLib/brainvss/model/matrix.mjs
function moduleBytes() {
  const code = [
    4,
    3,
    i32,
    1,
    v128,
    4,
    i32,
    4,
    v128,
    // row, byte offset, row address, accumulator; three more addresses, bytes a row; input, three more accumulators
    ...get(4),
    ...num(4),
    108,
    ...set(12),
    2,
    64,
    3,
    64,
    ...get(5),
    ...num(4),
    106,
    ...get(3),
    75,
    13,
    1,
    ...get(0),
    ...get(5),
    ...get(12),
    108,
    106,
    ...set(7),
    ...get(7),
    ...get(12),
    106,
    ...set(9),
    ...get(9),
    ...get(12),
    106,
    ...set(10),
    ...get(10),
    ...get(12),
    106,
    ...set(11),
    ...num(0),
    ...set(6),
    ...[8, 14, 15, 16].flatMap((acc) => [...zero, ...set(acc)]),
    2,
    64,
    3,
    64,
    ...get(6),
    ...get(12),
    79,
    13,
    1,
    ...get(1),
    ...get(6),
    106,
    ...vload,
    ...set(13),
    ...term(8, 7),
    ...term(14, 9),
    ...term(15, 10),
    ...term(16, 11),
    ...inc(6, 16),
    12,
    0,
    11,
    11,
    ...total(8, 0),
    ...total(14, 1),
    ...total(15, 2),
    ...total(16, 3),
    ...inc(5, 4),
    12,
    0,
    11,
    11,
    2,
    64,
    3,
    64,
    ...get(5),
    ...get(3),
    79,
    13,
    1,
    ...get(0),
    ...get(5),
    ...get(12),
    108,
    106,
    ...set(7),
    ...num(0),
    ...set(6),
    ...zero,
    ...set(8),
    2,
    64,
    3,
    64,
    ...get(6),
    ...get(12),
    79,
    13,
    1,
    ...get(1),
    ...get(6),
    106,
    ...vload,
    ...set(13),
    ...term(8, 7),
    ...inc(6, 16),
    12,
    0,
    11,
    11,
    ...total(8, 0),
    ...inc(5, 1),
    12,
    0,
    11,
    11,
    11
  ];
  return Uint8Array.from([
    0,
    97,
    115,
    109,
    1,
    0,
    0,
    0,
    1,
    ...block([1, 96, 5, i32, i32, i32, i32, i32, 0]),
    3,
    ...block([1, 0]),
    5,
    ...block([1, 0, 1]),
    7,
    ...block([2, ...utf("memory"), 2, 0, ...utf("rows"), 0, 0]),
    10,
    ...block([1, ...block(code)])
  ]);
}
function matrixKernel() {
  const wasm = new WebAssembly.Instance(new WebAssembly.Module(moduleBytes())).exports;
  let cursor = 0;
  function reserve(count2) {
    const ptr = cursor;
    cursor += count2 * 4;
    if (cursor > wasm.memory.buffer.byteLength) wasm.memory.grow(Math.ceil((cursor - wasm.memory.buffer.byteLength) / 65536));
    return ptr;
  }
  const view2 = (p, n) => new Float32Array(wasm.memory.buffer, p, n);
  return function compile(rows2, transpose = false) {
    const height = transpose ? rows2[0].length : rows2.length, width = transpose ? rows2.length : rows2[0].length;
    const stride = Math.ceil(width / 4) * 4, p = reserve(height * stride), input = reserve(stride), output = reserve(height);
    const table2 = view2(p, height * stride);
    if (transpose) {
      for (let j = 0; j < width; j++) for (let i = 0; i < height; i++) table2[i * stride + j] = rows2[j][i];
    } else rows2.forEach((row, i) => table2.set(row, i * stride));
    return (x) => {
      view2(input, stride).set(x);
      wasm.rows(p, input, output, height, stride);
      return view2(output, height).slice();
    };
  };
}
var i32, v128, leb, block, utf, get, set, num, inc, simd, vload, vadd, vmul, lane, zero, total, term;
var init_matrix = __esm({
  "portableLib/brainvss/model/matrix.mjs"() {
    init_define_process_env();
    i32 = 127;
    v128 = 123;
    leb = (n) => n < 128 ? [n] : [n & 127 | 128, ...leb(n >>> 7)];
    block = (data) => [...leb(data.length), ...data];
    utf = (s) => block(Array.from(new TextEncoder().encode(s)));
    get = (n) => [32, n];
    set = (n) => [33, n];
    num = (n) => [65, n];
    inc = (n, by) => [...get(n), ...num(by), 106, ...set(n)];
    simd = (n) => [253, ...leb(n)];
    vload = [...simd(0), 2, 0];
    vadd = simd(228);
    vmul = simd(230);
    lane = (i) => [...simd(31), i];
    zero = [...simd(12), ...Array(16).fill(0)];
    total = (acc, row) => [
      ...get(2),
      ...get(5),
      ...num(4),
      108,
      106,
      ...get(acc),
      ...lane(0),
      ...get(acc),
      ...lane(1),
      146,
      ...get(acc),
      ...lane(2),
      146,
      ...get(acc),
      ...lane(3),
      146,
      56,
      2,
      ...leb(4 * row)
    ];
    term = (acc, address) => [...get(acc), ...get(address), ...get(6), 106, ...vload, ...get(13), ...vmul, ...vadd, ...set(acc)];
  }
});

// portableLib/brainvss/model/math.mjs
function registerMatrices(tables2) {
  const compile = matrixKernel();
  function visit(rows2) {
    if (!Array.isArray(rows2)) return;
    if (rows2[0] instanceof Float32Array) {
      if (rows2.length * rows2[0].length >= 1024) frozenMatrices.set(rows2, { compile });
    } else rows2.forEach(visit);
  }
  Object.values(tables2).forEach(visit);
}
function dot(a, b) {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += a[i] * b[i];
  return sum;
}
function dots(a, rows2) {
  const out = new Array(rows2.length);
  let row = 0;
  for (; row + 4 <= rows2.length; row += 4) {
    const r0 = rows2[row], r1 = rows2[row + 1], r2 = rows2[row + 2], r3 = rows2[row + 3];
    let s0 = 0, s1 = 0, s2 = 0, s3 = 0;
    for (let i = 0; i < a.length; i++) {
      const v = a[i];
      s0 += v * r0[i];
      s1 += v * r1[i];
      s2 += v * r2[i];
      s3 += v * r3[i];
    }
    out[row] = s0;
    out[row + 1] = s1;
    out[row + 2] = s2;
    out[row + 3] = s3;
  }
  for (; row < rows2.length; row++) out[row] = dot(a, rows2[row]);
  return out;
}
function mix(weights, rows2) {
  const frozen = frozenMatrices.get(rows2);
  if (frozen) {
    frozen.mix ??= frozen.compile(rows2, true);
    return frozen.mix(weights);
  }
  const out = zeros(rows2[0].length);
  for (let j = 0; j < weights.length; j++) {
    const w = weights[j], row = rows2[j];
    if (w) for (let i = 0; i < out.length; i++) out[i] += w * row[i];
  }
  return out;
}
function scores(x, rows2, scale = 1) {
  const frozen = frozenMatrices.get(rows2);
  if (!frozen) return vector(rows2.length, (i) => dot(x, rows2[i]) * scale);
  frozen.scores ??= frozen.compile(rows2);
  const v = frozen.scores(x);
  if (scale !== 1) for (let i = 0; i < v.length; i++) v[i] *= scale;
  return v;
}
function plusInto(a, b, scale = 1) {
  for (let i = 0; i < a.length; i++) a[i] += b[i] * scale;
  return a;
}
function product(a, b) {
  const out = zeros(a.length);
  for (let i = 0; i < a.length; i += 2) {
    out[i] = a[i] * b[i] - a[i + 1] * b[i + 1];
    out[i + 1] = a[i] * b[i + 1] + a[i + 1] * b[i];
  }
  return out;
}
function unit(a) {
  const r = zeros(a.length);
  for (let i = 0; i < a.length; i += 2) {
    const scale = 1 / Math.max(1e-6, Math.sqrt(a[i] * a[i] + a[i + 1] * a[i + 1]));
    r[i] = a[i] * scale;
    r[i + 1] = a[i + 1] * scale;
  }
  return r;
}
function polar(a) {
  const out = zeros(2 * a.length);
  for (let i = 0; i < a.length; i++) {
    out[2 * i] = Math.cos(a[i]);
    out[2 * i + 1] = Math.sin(a[i]);
  }
  return out;
}
function softmax(x, log = false) {
  const max = Math.max(...x);
  const v = x.map((k) => Math.exp(k - max));
  const sum = v.reduce((a, b) => a + b, 0);
  return log ? x.map((k) => k - max - Math.log(sum)) : v.map((k) => k / sum);
}
function linear(x, t, key) {
  return add(scores(x, t[key + ".weight"]), t[key + ".bias"]);
}
function concat(...xs) {
  const out = zeros(xs.reduce((n, x) => n + x.length, 0));
  let i = 0;
  for (const x of xs) {
    out.set(x, i);
    i += x.length;
  }
  return out;
}
function halfRound(x) {
  if (x === 0) return 0;
  half.setFloat32(0, x);
  const bits = half.getUint32(0), exp = (bits >>> 23 & 255) - 127;
  const step = 2 ** Math.max(-24, exp - 10), v = x / step, lo = Math.floor(v);
  return (v - lo === 0.5 ? lo + lo % 2 : Math.round(v)) * step;
}
var frozenMatrices, zeros, vector, oneHot, add, conjugate, permute, half;
var init_math = __esm({
  "portableLib/brainvss/model/math.mjs"() {
    init_define_process_env();
    init_matrix();
    frozenMatrices = /* @__PURE__ */ new WeakMap();
    zeros = (n) => new Float32Array(n);
    vector = (n, fn) => {
      const out = zeros(n);
      for (let i = 0; i < n; i++) out[i] = fn(i);
      return out;
    };
    oneHot = (n, index) => vector(n, (i) => Number(i === index));
    add = (a, b) => plusInto(a.slice(), b);
    conjugate = (a) => a.map((v, i) => i % 2 ? -v : v);
    permute = (a, p) => vector(2 * p.length, (i) => a[2 * p[i >> 1] + i % 2]);
    half = new DataView(new ArrayBuffer(4));
  }
});

// portableLib/brainvss/model/segment.mjs
function grams(word) {
  const chars = Array.from(word), padded = ["<", ...chars, ">"], parts2 = /* @__PURE__ */ new Set();
  for (const size2 of [3, 4, 5]) for (let i = 0; i <= padded.length - size2; i++) parts2.add(padded.slice(i, i + size2).join(""));
  for (let n = 1; n <= 3; n++) parts2.add("P:" + chars.slice(0, n).join(""));
  for (let n = 1; n <= 4; n++) parts2.add("S:" + chars.slice(-n).join(""));
  return [...new Set(Array.from(parts2, (part) => {
    let hash = 4294967295;
    for (const byte of new TextEncoder().encode(part)) hash = hash >>> 8 ^ crc[(hash ^ byte) & 255];
    return ((hash ^ 4294967295) >>> 0) % 20011;
  }))].sort((a, b) => a - b);
}
function shape(w) {
  if (/\p{Nd}/u.test(w)) return /^[\p{Nd}.,]+$/u.test(w) ? 1 : 2;
  if (!/\p{L}/u.test(w)) return 3;
  const isUpper = (s) => /\p{Lu}/u.test(s) && s === s.toUpperCase(), isLower = (s) => /\p{Ll}/u.test(s) && s === s.toLowerCase();
  if (isUpper(w) && w.length > 1) return 4;
  if (isUpper(Array.from(w)[0])) return w.length === 1 || isLower(w.slice(1)) ? 5 : 6;
  return isLower(w) ? 7 : 0;
}
function normalize(x, weight, bias) {
  const mean = x.reduce((a, b) => a + b, 0) / x.length, variance = x.reduce((a, b) => a + (b - mean) ** 2, 0) / x.length;
  return x.map((v, i) => (v - mean) / Math.sqrt(variance + 1e-5) * weight[i] + bias[i]);
}
function gelu(x) {
  const a = Math.abs(x) / Math.SQRT2, t = 1 / (1 + 0.3275911 * a);
  const erf = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a);
  return 0.5 * x * (1 + Math.sign(x) * erf);
}
function transformer(hidden, t, prefix, { d, layers, heads: count2 }) {
  const width = d / count2;
  const norm = (x, k) => normalize(x, t[k + ".weight"], t[k + ".bias"]);
  for (let layer = 0; layer < layers; layer++) {
    const key = prefix + "enc.layers." + layer + ".";
    const projections = hidden.map((x) => {
      const h = norm(x, key + "norm1");
      const matrix = t[key + "self_attn.in_proj_weight"], bias = t[key + "self_attn.in_proj_bias"];
      const products = dots(h, matrix);
      return vector(matrix.length, (i) => products[i] + bias[i]);
    });
    const cut = (start2, head) => projections.map((r) => r.subarray(start2 + head * width, start2 + (head + 1) * width));
    const keys2 = Array.from({ length: count2 }, (_, head) => cut(d, head)), values = Array.from({ length: count2 }, (_, head) => cut(2 * d, head));
    hidden = hidden.map((x, i) => {
      const y = zeros(d);
      for (let head = 0; head < count2; head++) {
        const offset2 = head * width, q = projections[i].subarray(offset2, offset2 + width);
        const products = dots(q, keys2[head]);
        const weights = softmax(vector(hidden.length, (j) => products[j] / Math.sqrt(width)));
        y.set(mix(weights, values[head]), offset2);
      }
      const h = add(x, linear(y, t, key + "self_attn.out_proj"));
      return add(h, linear(linear(norm(h, key + "norm2"), t, key + "linear1").map(gelu), t, key + "linear2"));
    });
  }
  return hidden.map((x) => norm(x, prefix + "norm"));
}
function encodeSegment(words, gaps, t, meta) {
  if (!indices.has(meta)) indices.set(meta, [meta.words, meta.gaps].map((xs) => new Map(xs.map((x, i) => [x, i]))));
  const [wi, gi] = indices.get(meta), { d } = meta.cfg;
  const emb = (name, i) => t["seg." + name + ".weight"][i];
  const hidden = words.map((word, i) => {
    const lw = word.toLowerCase(), ids = grams(lw);
    const x = add(emb("word", wi.get(lw) ?? 1), emb("shape", shape(word)));
    const g = zeros(d);
    for (const id of ids) plusInto(g, emb("grams", id));
    plusInto(x, g, 1 / ids.length);
    plusInto(x, emb("gb", gi.get(gaps[i]) ?? 1));
    plusInto(x, emb("ga", gi.get(gaps[i + 1]) ?? 1));
    return plusInto(x, emb("pos", Math.min(i, 255)));
  });
  return transformer(hidden, t, "seg.", meta.cfg);
}
function segmentRoles(words, gaps, t, meta) {
  const hidden = encodeSegment(words, gaps, t, meta);
  return channel(hidden.map((x) => linear(x, t, "seg.tag")), hidden.map((x) => linear(x, t, "seg.start")), meta.tags.length + 1);
}
function segmentChannel(words, gaps, t, meta) {
  const hidden = encodeSegment(words, gaps, t, meta);
  const heads = {};
  for (const key of ["tag", "start", "np", "slot", "role", "kind"]) if (t["seg." + key + ".weight"]) heads[key] = hidden.map((x) => linear(x, t, "seg." + key));
  if (t["seg.ptr.weight"]) {
    const projected = hidden.map((x) => linear(x, t, "seg.ptr")), w = t["seg.none"].length;
    for (const [i, name] of ["anchor", "attach", "tf", "tt"].entries()) {
      heads[name] = projected.map((p, at2) => {
        const q = p.subarray(i * 2 * w, (i * 2 + 1) * w);
        const row = vector(words.length, (j) => name === "anchor" && j > at2 ? -1e4 : dot(q, projected[j].subarray((i * 2 + 1) * w, (i * 2 + 2) * w)) / Math.sqrt(w));
        return name === "attach" ? concat([dot(q, t["seg.none"]) / Math.sqrt(w)], row) : row;
      });
    }
  }
  const crole = channel(heads.tag, heads.start, meta.tags.length + 1);
  return { heads, crole, hidden };
}
var crc, indices, channel;
var init_segment = __esm({
  "portableLib/brainvss/model/segment.mjs"() {
    init_define_process_env();
    init_math();
    crc = Uint32Array.from({ length: 256 }, (_, value) => {
      for (let bit = 0; bit < 8; bit++) value = value >>> 1 ^ (value & 1 ? 3988292384 : 0);
      return value >>> 0;
    });
    indices = /* @__PURE__ */ new WeakMap();
    channel = (tags, starts, width) => {
      const crole = tags.map((row, i) => concat(softmax(row), [softmax(starts[i])[1]]).map(halfRound));
      crole.push(zeros(width));
      return crole;
    };
  }
});

// strategies/goal-rules/switches.mjs
var switches_exports = {};
__export(switches_exports, {
  BUGS: () => BUGS,
  EXTFAIL: () => EXTFAIL,
  EXTFAIL2: () => EXTFAIL2,
  EXTFAIL3: () => EXTFAIL3,
  HEADFORM: () => HEADFORM,
  HEADS: () => HEADS,
  LOST: () => LOST,
  MEANING: () => MEANING,
  MISSING_SW: () => MISSING_SW,
  ROLES_SW: () => ROLES_SW,
  SEG: () => SEG,
  SEG2: () => SEG2,
  STACK_DEFAULTS: () => STACK_DEFAULTS,
  TYPES: () => TYPES,
  stackOn: () => stackOn
});
function stackOn(name) {
  const v = define_process_env_default["SOP_GOAL_" + name.toUpperCase()];
  if (v === "on") return true;
  if (v === "off") return false;
  if (BUGS.includes(name) && define_process_env_default.SOP_GOAL_BUGS === "on") return true;
  if (BUGS.includes(name) && define_process_env_default.SOP_GOAL_BUGS === "off") return false;
  if (SEG.includes(name) && define_process_env_default.SOP_GOAL_GOALSEG === "on") return true;
  if (SEG.includes(name) && define_process_env_default.SOP_GOAL_GOALSEG === "off") return false;
  if (SEG.includes(name)) return STACK_DEFAULTS[name];
  if (SEG2.includes(name) && define_process_env_default.SOP_GOAL_GOALSEG2 === "on") return true;
  if (SEG2.includes(name) && define_process_env_default.SOP_GOAL_GOALSEG2 === "off") return false;
  if (SEG2.includes(name)) return STACK_DEFAULTS[name];
  if (HEADS.includes(name) && define_process_env_default.SOP_GOAL_HEADS === "on") return true;
  if (HEADS.includes(name) && define_process_env_default.SOP_GOAL_HEADS === "off") return false;
  if (HEADS.includes(name)) return STACK_DEFAULTS[name];
  if (TYPES.includes(name) && define_process_env_default.SOP_GOAL_TYPES === "on") return true;
  if (TYPES.includes(name) && define_process_env_default.SOP_GOAL_TYPES === "off") return false;
  if (TYPES.includes(name)) return STACK_DEFAULTS[name];
  if (LOST.includes(name) && define_process_env_default.SOP_GOAL_LOST === "on") return true;
  if (LOST.includes(name) && define_process_env_default.SOP_GOAL_LOST === "off") return false;
  if (LOST.includes(name)) return STACK_DEFAULTS[name];
  if (EXTFAIL.includes(name) && define_process_env_default.SOP_GOAL_EXTFAIL === "on") return true;
  if (EXTFAIL.includes(name) && define_process_env_default.SOP_GOAL_EXTFAIL === "off") return false;
  if (EXTFAIL.includes(name)) return STACK_DEFAULTS[name];
  if (EXTFAIL2.includes(name) && define_process_env_default.SOP_GOAL_EXTFAIL2 === "on") return true;
  if (EXTFAIL2.includes(name) && define_process_env_default.SOP_GOAL_EXTFAIL2 === "off") return false;
  if (EXTFAIL2.includes(name)) return STACK_DEFAULTS[name];
  if (EXTFAIL3.includes(name) && define_process_env_default.SOP_GOAL_EXTFAIL3 === "on") return true;
  if (EXTFAIL3.includes(name) && define_process_env_default.SOP_GOAL_EXTFAIL3 === "off") return false;
  if (EXTFAIL3.includes(name)) return STACK_DEFAULTS[name];
  if (MEANING.includes(name) && define_process_env_default.SOP_GOAL_MEANING === "on") return true;
  if (MEANING.includes(name) && define_process_env_default.SOP_GOAL_MEANING === "off") return false;
  if (MEANING.includes(name)) return STACK_DEFAULTS[name];
  if (ROLES_SW.includes(name) && define_process_env_default.SOP_GOAL_ROLES === "on") return true;
  if (ROLES_SW.includes(name) && define_process_env_default.SOP_GOAL_ROLES === "off") return false;
  if (ROLES_SW.includes(name)) return STACK_DEFAULTS[name] ?? false;
  if (!BUGS.includes(name) && define_process_env_default.SOP_GOAL_STACK === "on") return true;
  if (!BUGS.includes(name) && define_process_env_default.SOP_GOAL_STACK === "off") return false;
  return STACK_DEFAULTS[name] ?? false;
}
var BUGS, SEG, SEG2, HEADS, TYPES, TYPES_ON, LOST, STACK_DEFAULTS, EXTFAIL, EXTFAIL2, EXTFAIL3, ROLES_SW, MISSING_SW, MEANING, HEADFORM;
var init_switches = __esm({
  "strategies/goal-rules/switches.mjs"() {
    init_define_process_env();
    BUGS = [
      "shownreply",
      "timevalue",
      "standing",
      "copulaall",
      "verbwords",
      "keeplinking",
      "lastline",
      "examplelayout",
      "contextmerge",
      "turndecay",
      "possessordef",
      "namesubset",
      "dotted"
    ];
    SEG = ["segfragment", "segreaction", "segcrash", "segmaterial", "segoptions"];
    SEG2 = ["segcoord", "segfacts", "segif"];
    HEADS = ["headthanks", "headwrap", "headphrasal"];
    TYPES = ["typeasks", "typething", "typewish", "typeabsolute", "typebe", "typerulemain", "typefiller", "typemarker", "typewishrule", "typerole"];
    TYPES_ON = ["typeasks", "typething", "typewish", "typeabsolute", "typemarker"];
    LOST = ["relcoord", "thanksfor", "coordrel", "copulamod"];
    STACK_DEFAULTS = { timekind: true, discourse: true, implicit: false, forpurpose: false, linkscore: true, linkroles: true, ...Object.fromEntries(BUGS.map((b) => [b, b !== "lastline"])), ...Object.fromEntries(SEG.map((b) => [b, b !== "segfragment"])), ...Object.fromEntries(SEG2.map((b) => [b, b === "segfacts"])), ...Object.fromEntries(HEADS.map((b) => [b, b !== "headwrap"])), ...Object.fromEntries(TYPES.map((b) => [b, TYPES_ON.includes(b)])), goalsplit: false, goaltype: false, refscore: false, refscoretie: false, strandedask: true, pronounword: true, rootgap: true, afterstatement: true, ...Object.fromEntries(LOST.map((b) => [b, b === "copulamod" || b === "coordrel"])) };
    EXTFAIL = ["arithop", "numargs", "singular", "whosubject", "validwires", "insitu", "strandedend", "blank"];
    Object.assign(STACK_DEFAULTS, Object.fromEntries(EXTFAIL.map((b) => [b, true])));
    EXTFAIL2 = ["askedtime", "ordergiven"];
    Object.assign(STACK_DEFAULTS, Object.fromEntries(EXTFAIL2.map((b) => [b, true])));
    EXTFAIL3 = ["phrasaltime", "sofar", "fragsearch", "titleowner"];
    Object.assign(STACK_DEFAULTS, Object.fromEntries(EXTFAIL3.map((b) => [b, true])));
    STACK_DEFAULTS.askedwire = true;
    ROLES_SW = ["hearer", "timespan", "fillerwords"];
    MISSING_SW = ["indefhead", "particular"];
    STACK_DEFAULTS.particular = true;
    STACK_DEFAULTS.hearer = true;
    STACK_DEFAULTS.timespan = true;
    STACK_DEFAULTS.relgap = true;
    STACK_DEFAULTS.relcoord = true;
    STACK_DEFAULTS.namevalues = true;
    STACK_DEFAULTS.pairdoers = true;
    MEANING = ["identity", "goalor", "linkneg", "quantneg", "aspects", "measure", "frames", "dates", "relgapfix"];
    Object.assign(STACK_DEFAULTS, Object.fromEntries(MEANING.map((b) => [b, true])));
    STACK_DEFAULTS.ownlists = true;
    HEADFORM = ["causehave", "semimodal", "whatis", "existbe", "coordsplit"];
    Object.assign(STACK_DEFAULTS, { causehave: true, semimodal: true, whatis: true, existbe: true, coordsplit: false });
  }
});

// portableLib/brainvss/model/stars.mjs
function seedState(lo, hi) {
  let constant = 1135663077;
  function hash(value) {
    value ^= constant;
    constant = Math.imul(constant, 2468251765);
    value = Math.imul(value, constant);
    return (value ^ value >>> 16) >>> 0;
  }
  const pool = [lo, hi, 0, 0].map(hash);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    if (i === j) continue;
    const v = Math.imul(3389127133, pool[j]) - Math.imul(1232336661, hash(pool[i]));
    pool[j] = (v ^ v >>> 16) >>> 0;
  }
  constant = 2337405405;
  const words = Array.from({ length: 8 }, (_, i) => {
    const value = pool[i % 4] ^ constant;
    constant = Math.imul(constant, 1492356589);
    const v = Math.imul(value, constant);
    return BigInt((v ^ v >>> 16) >>> 0);
  });
  const u64 = (i) => words[i] | words[i + 1] << 32n;
  const init = u64(0) << 64n | u64(2);
  const inc2 = (u64(4) << 64n | u64(6)) * 2n + 1n & mask128;
  let state = (init + inc2) * multiplier + inc2 & mask128;
  return () => {
    state = state * multiplier + inc2 & mask128;
    const value = (state >> 64n ^ state) & mask64;
    const rot = state >> 122n;
    return Number(((value >> rot | value << 64n - rot) & mask64) >> 11n) / 9007199254740992;
  };
}
async function seeded(name, dimension) {
  const digest = new DataView(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(name)));
  const random = seedState(digest.getUint32(0, true), digest.getUint32(4, true));
  const out = new Float32Array(2 * dimension);
  for (let i = 0; i < out.length; i += 2) {
    const phase = random() * (2 * Math.PI) - Math.PI;
    out[i] = Math.cos(phase);
    out[i + 1] = Math.sin(phase);
  }
  return out;
}
async function wordStar(word, d, getStar = seeded) {
  const chars = Array.from("#" + word + "#");
  const grams2 = Array.from({ length: Math.max(1, chars.length - 2) }, (_, i) => chars.slice(i, i + 3).join(""));
  const id = await getStar("sop-stars-v1:id:" + word, d);
  const sum = new Float32Array(2 * d);
  for (const gram of grams2) {
    const star = await getStar("sop-stars-v1:tri:" + gram, d);
    for (let i = 0; i < sum.length; i++) sum[i] += star[i];
  }
  for (let i = 0; i < sum.length; i += 2) {
    const re = id[i] + sum[i] / Math.sqrt(grams2.length), im = id[i + 1] + sum[i + 1] / Math.sqrt(grams2.length);
    const mag = Math.hypot(re, im);
    sum[i] = mag > 1e-9 ? re / mag : 1;
    sum[i + 1] = mag > 1e-9 ? im / mag : 0;
  }
  return sum;
}
var mask64, mask128, multiplier;
var init_stars = __esm({
  "portableLib/brainvss/model/stars.mjs"() {
    init_define_process_env();
    mask64 = (1n << 64n) - 1n;
    mask128 = (1n << 128n) - 1n;
    multiplier = 0x2360ed051fc65da44385df649fccf645n;
  }
});

// portableLib/state.mjs
function node2(h, t, o) {
  return { h, t, o, words: [], atoms: [], refs: [], children: [], parent: null, key: null, status: "open", first: null };
}
function copyNode(value) {
  const { words, atoms, refs: refs3, children } = value;
  return { ...value, words: [...words], atoms: [...atoms], refs: [...refs3], children: [...children] };
}
function label(move) {
  const { op, key, at: at2, t, atoms } = move;
  switch (op) {
    case "open":
      return op + ":" + t + ":" + at2;
    case "coord":
      return op + ":" + at2;
    case "close":
      return op + ":" + atoms.map((atom2) => atom2.join("=")).join(",");
    case "place":
    case "claim":
    case "point":
      return op + ":" + key;
    case "reopen":
      return op;
    default:
      throw Error("Unknown move " + op);
  }
}
var entry, State;
var init_state = __esm({
  "portableLib/state.mjs"() {
    init_define_process_env();
    entry = (h, at2) => ({ h, at: at2, held: [] });
    State = class {
      constructor(words, gaps) {
        this.words = words;
        this.gaps = gaps;
        this.n = words.length;
        this.nodes = /* @__PURE__ */ new Map();
        this.M = node2("M", "M", 0);
        this.stack = [entry("M", null)];
        this.p = 0;
        this.hist = [];
        this.lastClosed = null;
        this.sincePlace = 0;
        this.closedNow = /* @__PURE__ */ new Set();
      }
      clone() {
        const state = Object.assign(Object.create(Object.getPrototypeOf(this)), this);
        state.nodes = new Map([...this.nodes].map(([h, value]) => [h, copyNode(value)]));
        state.M = copyNode(this.M);
        state.stack = this.stack.map((item) => ({ ...item, held: [...item.held] }));
        state.hist = [...this.hist];
        state.closedNow = new Set(this.closedNow);
        return state;
      }
      node(h) {
        return h === "M" ? this.M : this.nodes.get(h);
      }
      top() {
        return this.stack.at(-1);
      }
      opener(value) {
        if (value.first !== null) return value.first;
        if (value.children.length) return Math.min(...value.children.map((h) => this.opener(this.node(h))));
        return Math.min(value.o, this.n - 1);
      }
      detach(h) {
        const value = this.node(h);
        if (value.parent !== null) {
          const children = this.node(value.parent).children;
          children.splice(children.indexOf(h), 1);
          value.parent = null;
          value.key = null;
          return;
        }
        const found = this.stack.find((item) => item.held.includes(h));
        if (!found) throw Error("Star " + h + " not found");
        found.held.splice(found.held.indexOf(h), 1);
      }
      attach(h, parent, key) {
        const value = this.node(h);
        value.parent = parent;
        value.key = key;
        this.node(parent).children.push(h);
      }
      apply(move) {
        switch (move.op) {
          case "open":
          case "coord": {
            const { h, at: at2 } = move;
            this.nodes.set(h, node2(h, move.t ?? "coordination", this.p));
            this.stack.push(entry(h, at2));
            for (const member of move.gather ?? []) {
              this.detach(member);
              this.attach(member, h, "conjunct");
            }
            break;
          }
          case "claim":
            this.detach(move.item);
            this.attach(move.item, this.top().h, move.key);
            break;
          case "place": {
            const value = this.node(this.top().h);
            value.words.push([this.p, move.key]);
            value.first ??= this.p;
            this.p += 1;
            this.sincePlace = -1;
            this.closedNow.clear();
            break;
          }
          case "close": {
            const { h, at: at2, held } = this.stack.pop();
            if (held.length) throw Error("Closed with held items");
            const value = this.node(h);
            value.atoms = move.atoms;
            value.status = "closed";
            this.lastClosed = h;
            this.closedNow.add(h);
            if (at2 === "held") this.top().held.push(h);
            else this.attach(h, this.top().h, at2);
            break;
          }
          case "reopen":
            for (const h of move.chain) {
              const value = this.node(h);
              const key = value.key;
              this.detach(h);
              value.status = "open";
              this.stack.push(entry(h, key));
            }
            break;
          case "point":
            this.node(this.top().h).refs.push([move.key, move.target]);
            break;
          default:
            throw Error("Unknown move " + move.op);
        }
        this.hist.push(label(move));
        this.sincePlace += 1;
      }
      done() {
        return this.p === this.n && this.stack.length === 1 && !this.top().held.length;
      }
      heldItems() {
        return this.stack.slice().reverse().flatMap((item, depth) => item.held.map((h) => [h, depth, "held"]));
      }
      closedReachable() {
        const result = [];
        for (const [depth, item] of this.stack.slice().reverse().entries()) {
          const todo = [...this.node(item.h).children];
          while (todo.length) {
            const h = todo.pop(), value = this.node(h);
            if (value.status === "closed" && !this.closedNow.has(h)) {
              result.push([h, depth, "child"]);
              todo.push(...value.children);
            }
          }
        }
        return result;
      }
      chainTo(target) {
        const open = new Set(this.stack.map((item) => item.h)), chain = [];
        for (let h = target; !open.has(h); h = this.node(h).parent) {
          if (h === null) return null;
          chain.unshift(h);
        }
        return chain;
      }
      gatherCands() {
        const result = [];
        for (const [depth, item] of this.stack.slice().reverse().entries()) {
          const parent = this.node(item.h);
          for (const h of parent.children) {
            const child = this.node(h);
            if (child.status === "closed" && !(parent.t === "coordination" && child.key === "conjunct")) result.push([h, depth, "child"]);
          }
          for (const h of item.held) result.push([h, depth, "held"]);
        }
        return result;
      }
      pointCands() {
        const top = this.top().h;
        return [...this.nodes.keys()].filter((h) => h !== top).map((h) => [h, 0, "any"]);
      }
    };
  }
});

// lib/station-model/legend.mjs
function parseWires2(source) {
  const wires = [];
  for (const line of source.split(/\r?\n/u)) {
    const head = /^@(\S+)\s+(\S+)/u.exec(line);
    if (!head) continue;
    const attrs = {};
    const pattern2 = /([\w.]+)=("(?:[^"\\]|\\.)*"|\S+)/gu;
    pattern2.lastIndex = head[0].length;
    for (let match; match = pattern2.exec(line); ) {
      const value = match[2].startsWith('"') ? JSON.parse(match[2]) : match[2];
      (attrs[match[1]] ??= []).push(value);
    }
    wires.push({ id: head[1], type: head[2], attrs });
  }
  return wires;
}
function readLegend(source) {
  const wires = parseWires2(source);
  const stations = wires.filter((wire) => wire.type === "vss.station").map((wire, index) => ({
    index,
    name: wire.id.replace(/^st\./u, ""),
    unit: wire.attrs.unit[0],
    key: wire.attrs.key[0],
    core: wire.attrs.core?.[0] === "true",
    closed: wire.attrs.closed?.[0] === "true",
    opens: wire.attrs.opens?.[0] !== "false",
    ends: wire.attrs.ends?.[0] === "true",
    as: wire.attrs.as?.[0] ?? null,
    after: wire.attrs.after ?? null,
    clause: wire.attrs.clause?.[0] ?? null,
    like: wire.attrs.like?.[0] ?? null,
    shapes: wire.attrs.shape ?? [],
    suffixes: wire.attrs.suffix ?? [],
    follows: wire.attrs.follows ?? []
  }));
  const byName = new Map(stations.map((station) => [station.name, station]));
  const need = (name) => {
    if (!byName.has(name)) throw Error("The legend names an unknown station: " + name);
    return byName.get(name).index;
  };
  for (const station of stations) {
    if (station.after) {
      if (!station.after.includes("start")) station.opens = false;
      station.after = station.after.filter((name) => name !== "start").map(need);
    }
    station.follows = station.follows.map(need);
    station.like = station.like === null ? null : need(station.like);
  }
  const places = /* @__PURE__ */ new Map(), links = /* @__PURE__ */ new Map(), tags = /* @__PURE__ */ new Map();
  for (const wire of wires.filter((wire2) => wire2.type === "vss.words")) {
    const station = need(wire.attrs.station[0]);
    const open = wire.attrs.open?.[0] === "true";
    for (const word of wire.attrs.word ?? []) {
      if (wire.attrs.link && !links.has(word)) links.set(word, wire.attrs.link[0]);
      if (wire.attrs.link) (tags.get(word) ?? tags.set(word, /* @__PURE__ */ new Set()).get(word)).add(wire.attrs.link[0]);
      const entry2 = places.get(word) ?? { stations: /* @__PURE__ */ new Set(), confined: false };
      entry2.stations.add(station);
      if (!open) entry2.confined = true;
      places.set(word, entry2);
    }
  }
  const kinds2 = wires.filter((wire) => wire.type === "vss.kind").map((wire) => ({
    unit: wire.attrs.unit[0],
    kind: wire.attrs.kind[0],
    cues: wire.attrs.cue ?? [],
    joins: wire.attrs.joins?.[0] ?? null
  }));
  const compounds = /* @__PURE__ */ new Map();
  for (const word of places.keys()) {
    const parts2 = word.split(" ");
    if (parts2.length < 2) continue;
    const list = compounds.get(parts2[0]) ?? [];
    list.push(parts2);
    compounds.set(parts2[0], list.sort((a, b) => b.length - a.length));
  }
  compounds.listed = new Set(places.keys());
  const endings = wires.filter((wire) => wire.type === "vss.endings").flatMap((wire) => wire.attrs.ending ?? []);
  const forms2 = wires.filter((wire) => wire.type === "vss.forms").map((wire) => ({
    name: wire.id.replace(/^forms\./u, ""),
    station: need(wire.attrs.station[0]),
    also: (wire.attrs.also ?? []).map(need),
    confine: wire.attrs.confine?.[0] === "true",
    endings: wire.attrs.ending ?? []
  }));
  endings.irregular = /* @__PURE__ */ new Map();
  for (const wire of wires.filter((wire2) => wire2.type === "vss.irregular")) {
    const rule = forms2.find((form) => form.name === wire.attrs.form[0]);
    if (!rule) throw new Error("The legend names an unknown form: " + wire.attrs.form[0]);
    rule.endings.irregular ??= /* @__PURE__ */ new Map();
    for (const pair of wire.attrs.pair ?? []) {
      const [base, form] = String(pair).split(" ");
      rule.endings.irregular.set(form, base);
      endings.irregular.set(form, base);
    }
  }
  const pairs = new Map(wires.filter((wire) => wire.type === "vss.pair").map((wire) => [wire.attrs.second[0], wire.attrs.first[0]]));
  return { stations, places, kinds: kinds2, endings, forms: forms2, compounds, links, tags, pairs };
}
function sentencesOf2(legend, tokens) {
  const closing = legend.stations.filter((station) => station.ends).map((station) => station.index);
  const closes = (token) => closing.some((station) => legend.places.get(token.word)?.stations.has(station));
  const ranges2 = [];
  let start2 = 0;
  for (let i = 0; i < tokens.length; i++) {
    if (closes(tokens[i]) && i + 1 < tokens.length && !closes(tokens[i + 1])) {
      ranges2.push([start2, i + 1]);
      start2 = i + 1;
    }
  }
  if (start2 < tokens.length) ranges2.push([start2, tokens.length]);
  return ranges2;
}
var init_legend = __esm({
  "lib/station-model/legend.mjs"() {
    init_define_process_env();
  }
});

// lib/station-model/tables.mjs
function stationTables(model4) {
  const legend = readLegend(model4.legend);
  legend.variants = new Map(Object.entries(model4.variants ?? {}));
  const n = legend.stations.length, v = model4.symbols.length;
  const emission = new Float64Array(n * v);
  const active = model4.emission.map((row, symbol) => {
    const stations = [];
    for (let k = 0; k < row.length; k += 2) {
      emission[row[k] * v + symbol] = row[k + 1];
      stations.push(row[k]);
    }
    return stations;
  });
  const base = Int32Array.from(legend.stations, (station) => station.like ?? station.index);
  const activeAll = active.map((rows2) => Int32Array.from(legend.stations.filter((station) => rows2.includes(base[station.index])).map((station) => station.index)));
  const book = {
    symbols: model4.symbols,
    transition: Float64Array.from(model4.transition),
    start: Float64Array.from(model4.start),
    end: Float64Array.from(model4.end),
    emission,
    shape: Float64Array.from(model4.shape),
    base,
    active: activeAll
  };
  const index = new Map(model4.symbols.map((symbol, id) => [symbol, id]));
  return { legend, book, index };
}
var init_tables = __esm({
  "lib/station-model/tables.mjs"() {
    init_define_process_env();
    init_legend();
  }
});

// lib/station-model/tokens.mjs
function tokenize(text) {
  const tokens = [];
  for (const match of text.matchAll(pattern)) {
    const surface = match[0];
    const cut = clitic.exec(surface);
    if (cut?.index > 0) {
      tokens.push(
        { text: surface.slice(0, cut.index), start: match.index, end: match.index + cut.index },
        { text: surface.slice(cut.index), start: match.index + cut.index, end: match.index + surface.length }
      );
    } else tokens.push({ text: surface, start: match.index, end: match.index + surface.length });
  }
  return tokens;
}
function shapeOf(surface, sentenceInitial) {
  if (isNumber.test(surface)) {
    if (/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/u.test(surface)) return "date";
    if (/^[0-9]{1,2}:[0-9]{2}/u.test(surface)) return "clock";
    if (/^[+-]?[0-9.,]+$/u.test(surface)) return "number";
    return "code";
  }
  if (!isWord.test(surface)) return "mark";
  if (/[\p{L}\p{N}][.\/:@][\p{L}\p{N}\/]/u.test(surface)) return "quote";
  if (/^[\p{N}]+,[\p{N}.,]+$/u.test(surface)) return "number";
  if (/[\p{N}_]/u.test(surface)) return "code";
  if (surface.length > 1 && surface === surface.toUpperCase()) return "upper";
  if (surface[0] !== surface[0].toLowerCase()) return sentenceInitial ? "initial" : "capital";
  return "lower";
}
var pattern, clitic, fold2, isWord, isNumber;
var init_tokens = __esm({
  "lib/station-model/tokens.mjs"() {
    init_define_process_env();
    pattern = /[0-9]{4}-[0-9]{2}-[0-9]{2}(?![\p{L}\p{M}\p{N}_])|[0-9]{1,2}:[0-9]{2}(?::[0-9]{2})?(?![\p{L}\p{M}\p{N}_])|(?<![\p{L}\p{M}\p{N}_+\-])[+-][0-9]+(?![\p{L}\p{M}\p{N}_]|[.:]\d)|[+-]?(?:[0-9]+\.[0-9]+|\.[0-9]+)(?![\p{L}\p{M}\p{N}_])|[\p{L}\p{M}\p{N}_]+(?:['’][\p{L}\p{M}\p{N}_]+)*|[^\s]/gu;
    clitic = /(?:n[’']t|[’'](?:s|d|m|re|ve|ll))$/iu;
    fold2 = (surface) => surface.toLowerCase().replace(/’/gu, "'");
    isWord = /^[\p{L}\p{M}]/u;
    isNumber = /^[+-]?[\p{N}]/u;
  }
});

// lib/station-model/observe.mjs
function observe(text, compounds = /* @__PURE__ */ new Map(), variants = null) {
  const raw = joinWritten(text, tokenize(text));
  const out = [];
  const canon = (word) => variants?.get(word) ?? word;
  for (let i = 0; i < raw.length; i++) {
    const closing = opening2.get(raw[i].text);
    if (closing) {
      let j = i + 1;
      while (j < raw.length && raw[j].text !== closing) j++;
      if (j < raw.length && j > i + 1) {
        out.push({ text: text.slice(raw[i].start, raw[j].end), start: raw[i].start, end: raw[j].end, word: "~quote", shape: "quote", first: raw[i].first, last: raw[j].last });
        i = j;
        continue;
      }
    }
    const initial = out.length === 0 || out.at(-1).shape === "mark" && /[.!?]/u.test(out.at(-1).text);
    const joined = (compounds.get(canon(fold2(raw[i].text))) ?? []).find((parts2) => parts2.every((part, k) => raw[i + k] && canon(fold2(raw[i + k].text)) === part && (k === 0 || raw[i + k].start === raw[i + k - 1].end || /^\s+$/u.test(text.slice(raw[i + k - 1].end, raw[i + k].start)))));
    if (joined) {
      const j = i + joined.length - 1;
      const written = shapeOf(raw[i].text, initial);
      out.push({ text: text.slice(raw[i].start, raw[j].end), start: raw[i].start, end: raw[j].end, word: joined.join(" "), shape: written === "capital" ? "capital" : "lower", first: raw[i].first, last: raw[j].last });
      i = j;
      continue;
    }
    const shape3 = shapeOf(raw[i].text, initial);
    const plain = fold2(raw[i].text);
    const word = (shape3 === "capital" || shape3 === "upper") && (!compounds.listed?.has(plain) || shape3 === "capital" && compounds.keepCapital?.has(plain)) ? raw[i].text.replace(/’/gu, "'") : canon(plain);
    out.push({ ...raw[i], word, shape: shape3 });
  }
  return out;
}
function joinWritten(text, tokens) {
  const out = [];
  const wordLike = (token) => /^[\p{L}\p{N}]/u.test(token.text);
  for (let i = 0; i < tokens.length; i++) {
    let j = i;
    while (wordLike(tokens[j]) && tokens[j + 2] && wordLike(tokens[j + 2]) && tokens[j].end === tokens[j + 1].start && tokens[j + 1].end === tokens[j + 2].start && (tokens[j + 1].text === "-" || tokens[j + 1].text === "," && /^\p{N}+$/u.test(tokens[j].text) && /^\p{N}/u.test(tokens[j + 2].text))) j += 2;
    let k = j, addressed = false;
    for (; ; ) {
      let m = k + 1;
      while (tokens[m] && ADDRESS.has(tokens[m].text) && tokens[m].start === tokens[m - 1].end) m++;
      if (m === k + 1 || m > k + 4 || !tokens[m] || !wordLike(tokens[m]) || !wordLike(tokens[k]) || tokens[m].start !== tokens[m - 1].end) break;
      const marks = tokens.slice(k + 1, m).map((token) => token.text).join("");
      if (marks === "." && /^[\p{Ll}\p{N}]/u.test(tokens[m].text) || marks === "://") addressed = true;
      k = m;
    }
    if (addressed) j = k;
    out.push(j > i ? { text: text.slice(tokens[i].start, tokens[j].end), start: tokens[i].start, end: tokens[j].end, first: i, last: j } : { ...tokens[i], first: i, last: i });
    i = j;
  }
  return out;
}
function classOf(word, shape3) {
  if (formShapes.has(shape3)) return "~" + shape3;
  if (shape3 === "capital" || shape3 === "upper" || shape3 === "initial") return "~" + shape3;
  for (const suffix of suffixes) if (word.length > suffix.length + 2 && word.endsWith(suffix)) return "~" + suffix;
  return "~word";
}
var opening2, suffixes, formShapes, SHAPES, ADDRESS, CLASSES, shapeIndex, isFormShape;
var init_observe = __esm({
  "lib/station-model/observe.mjs"() {
    init_define_process_env();
    init_tokens();
    opening2 = /* @__PURE__ */ new Map([['"', '"'], ["\u201C", "\u201D"], ["\u2018", "\u2019"], ["\xAB", "\xBB"], ["'", "'"]]);
    suffixes = ["ing", "ed", "ly", "est", "er", "s"];
    formShapes = /* @__PURE__ */ new Set(["number", "date", "clock", "code", "mark", "quote"]);
    SHAPES = ["lower", "capital", "upper"];
    ADDRESS = /* @__PURE__ */ new Set([".", "/", ":", "@", "_", "#", "?", "=", "&", "~", "%"]);
    CLASSES = [
      "~number",
      "~date",
      "~clock",
      "~code",
      "~mark",
      "~quote",
      "~capital",
      "~upper",
      "~initial",
      "~word",
      ...suffixes.map((suffix) => "~" + suffix)
    ];
    shapeIndex = (shape3) => shape3 === "capital" ? 1 : shape3 === "upper" ? 2 : 0;
    isFormShape = (shape3) => formShapes.has(shape3);
  }
});

// lib/station-model/forms.mjs
function stemsOf(word, endings) {
  const stems = [];
  const listed = endings.irregular?.get(word);
  if (listed) stems.push(listed);
  for (const ending of endings) {
    if (!word.endsWith(ending) || word.length - ending.length < 2) continue;
    const base = word.slice(0, -ending.length);
    if (base.length >= 3) stems.push(base);
    stems.push(base + "e");
    if (base.length < 3) continue;
    if (base.length > 3 && base.at(-1) === base.at(-2)) stems.push(base.slice(0, -1));
    if (base.endsWith("i")) stems.push(base.slice(0, -1) + "y");
  }
  return stems;
}
var init_forms = __esm({
  "lib/station-model/forms.mjs"() {
    init_define_process_env();
  }
});

// lib/station-model/routes.mjs
function symbolOf(index, legend, { word, shape: shape3 }) {
  if (shape3 === "mark") return index.get(word) ?? index.get("~mark");
  if (isFormShape(shape3) && !legend.places.has(word)) return index.get("~" + shape3);
  const known = index.get(word);
  if (known !== void 0) return known;
  if (shape3 === "lower" || shape3 === "initial") {
    for (const stem of stemsOf(word, legend.endings)) {
      const other = index.get(stem);
      if (other !== void 0 && !legend.places.get(stem)?.confined) return other;
    }
  }
  return index.get(classOf(word, shape3));
}
var init_routes = __esm({
  "lib/station-model/routes.mjs"() {
    init_define_process_env();
    init_legend();
    init_observe();
    init_forms();
  }
});

// lib/stations.mjs
function resolveStationModel(name = DEFAULT_STATION_MODEL) {
  if (name !== DEFAULT_STATION_MODEL) throw Error("Unknown bundled station model: " + name);
  return { name, file: "stations/" + name };
}
function openStations(nameOrPath = define_process_env_default.SOP_STATIONS || DEFAULT_STATION_MODEL) {
  const { name, file } = resolveStationModel(nameOrPath);
  if (opened.has(file)) return opened.get(file);
  const { legend, book, index } = stationTables(JSON.parse(asset(file)));
  const STATIONS2 = legend.stations.map((station) => station.name);
  const n = STATIONS2.length, v = book.symbols.length, k = SHAPES.length;
  function posterior(tokens) {
    const T = tokens.length;
    const sym = tokens.map((token) => symbolOf(index, legend, token));
    const form = tokens.map((token) => isFormShape(token.shape) ? -1 : shapeIndex(token.shape));
    const emit = (t, s) => book.emission[book.base[s] * v + sym[t]] * (form[t] < 0 ? 1 : book.shape[book.base[s] * k + form[t]]);
    const alpha = new Float64Array(T * n), beta = new Float64Array(T * n), scale = new Float64Array(T);
    for (let t = 0; t < T; t++) {
      const states = book.active[sym[t]];
      let total2 = 0;
      for (const j of states) {
        let a;
        if (t === 0) a = book.start[j] * emit(t, j);
        else {
          let s = 0;
          for (const i of book.active[sym[t - 1]]) s += alpha[(t - 1) * n + i] * book.transition[i * n + j];
          a = s * emit(t, j);
        }
        alpha[t * n + j] = a;
        total2 += a;
      }
      if (!(total2 > 0)) {
        total2 = 1;
        for (const j of states) alpha[t * n + j] = 1 / states.length;
      } else for (const j of states) alpha[t * n + j] /= total2;
      scale[t] = total2;
    }
    for (const i of book.active[sym[T - 1]]) beta[(T - 1) * n + i] = book.end[i] > 0 ? book.end[i] : 1e-12;
    for (let t = T - 2; t >= 0; t--) for (const i of book.active[sym[t]]) {
      let s = 0;
      for (const j of book.active[sym[t + 1]]) s += book.transition[i * n + j] * emit(t + 1, j) * beta[(t + 1) * n + j];
      beta[t * n + i] = s / scale[t + 1];
    }
    const out = [];
    for (let t = 0; t < T; t++) {
      const p = new Float64Array(n);
      let z = 0;
      for (const j of book.active[sym[t]]) {
        p[j] = alpha[t * n + j] * beta[t * n + j];
        z += p[j];
      }
      if (z > 0) for (let j = 0; j < n; j++) p[j] /= z;
      else for (const j of book.active[sym[t]]) p[j] = 1 / book.active[sym[t]].length;
      out.push(p);
    }
    return out;
  }
  function stationPosteriors2(text) {
    const words = wordsOf(text);
    const tokens = observe(text, legend.compounds, legend.variants);
    const per = new Array(tokens.length);
    for (const [from, to] of sentencesOf2(legend, tokens)) posterior(tokens.slice(from, to)).forEach((p, t) => {
      per[from + t] = p;
    });
    const post = words.map((w) => {
      const over = tokens.map((token, t) => token.start < w.end && token.end > w.start ? per[t] : null).filter(Boolean);
      if (!over.length) return [];
      const m = new Float64Array(n);
      for (const p of over) for (let j = 0; j < n; j++) m[j] += p[j] / over.length;
      const list = [];
      for (let j = 0; j < n; j++) if (m[j] >= 0.01) list.push([j, Math.round(m[j] * 1e3) / 1e3]);
      return list;
    });
    return { words: words.map((w) => w.text), post };
  }
  function tokenKinds(text) {
    return observe(text, legend.compounds, legend.variants).map((token) => {
      if (token.shape === "mark") return { word: token.word, kind: "mark" };
      if (isFormShape(token.shape) && !legend.places.has(token.word)) return { word: token.word, kind: "form" };
      const symbol = book.symbols[symbolOf(index, legend, token)];
      return { word: token.word, kind: index.has(token.word) ? "known" : symbol.startsWith("~") ? "unknown" : "stem" };
    });
  }
  const model4 = { name, file, STATIONS: STATIONS2, stationPosteriors: stationPosteriors2, tokenKinds, symbols: v };
  opened.set(file, model4);
  return model4;
}
var DEFAULT_STATION_MODEL, opened, chosen, STATION_MODEL, STATIONS, stationPosteriors;
var init_stations = __esm({
  async "lib/stations.mjs"() {
    init_define_process_env();
    await init_portable_assets();
    init_tables();
    init_observe();
    init_routes();
    init_legend();
    await init_syntax();
    DEFAULT_STATION_MODEL = "webmeet-2026-11-27";
    opened = /* @__PURE__ */ new Map();
    chosen = openStations();
    STATION_MODEL = chosen.name;
    STATIONS = chosen.STATIONS;
    stationPosteriors = chosen.stationPosteriors;
  }
});

// strategies/rvss/writer.mjs
function constrainRoles(wires, byId) {
  const hasVerb = (w) => w.type === "syntax.clause" && w.slots.some((s) => s.key === "verb" && s.span);
  const form = (w) => w.slots.find((s) => s.key === "form");
  const links = (w) => w.slots.filter((s) => s.key === "ellipsis" && s.ref);
  const resolve = (source, ref) => {
    const seen = /* @__PURE__ */ new Set([source.id]);
    while (ref && !seen.has(ref)) {
      seen.add(ref);
      const next = byId.get(ref);
      if (!next || next.type !== "syntax.clause") break;
      if (hasVerb(next)) return ref;
      const candidates = links(next);
      if (candidates.length !== 1) break;
      ref = candidates[0].ref;
    }
  };
  const changes = [];
  for (const w of wires) {
    if (w.type === "syntax.nominal" && w.slots.length === 1 && w.slots[0].key === "dependent" && w.slots[0].span) {
      w.slots[0].key = "head";
    }
    if (w.type !== "syntax.clause") continue;
    const kind = form(w);
    if (!kind) continue;
    if (!hasVerb(w)) kind.value = "fragment";
    const candidates = links(w);
    if (candidates.length !== 1) continue;
    const link2 = candidates[0];
    const target = kind.value === "fragment" && resolve(w, link2.ref);
    changes.push({ w, link: link2, target });
  }
  for (const { w, link: link2, target } of changes) {
    if (target) link2.ref = target;
    else w.slots = w.slots.filter((s) => s !== link2);
  }
}
function writeNodes(text, nodes) {
  const id = (h) => "x" + h;
  const entries = Object.entries(nodes);
  const built = entries.map(([h, nd]) => ({ id: id(h), type: "syntax." + nd.type, slots: [] }));
  const B = new Map(built.map((b) => [b.id, b]));
  for (const [h, nd] of entries) {
    const slots = B.get(id(h)).slots;
    for (const [i, key] of [...nd.words].sort((a, b) => a[0] - b[0])) {
      const last = slots.at(-1);
      if (last?.span && last.key === key && last.span[1] === i - 1 && !NOJOIN2.includes(key)) last.span[1] = i;
      else slots.push({ key, span: [i, i] });
    }
    for (const [k, v] of nd.atoms) slots.push({ key: k, value: v });
  }
  for (const [h, nd] of entries) {
    if (nd.parent === "M" || nd.parent === null) continue;
    const parent = nodes[String(nd.parent)];
    if (nd.type === "relation" && nd.key === "rel") B.get(id(h)).slots.unshift({ key: "from", ref: id(nd.parent) });
    else if (nd.type === "relation" && nd.key === "conjunct") {
      B.get(id(nd.parent)).slots.push({ key: "conjunct", ref: id(h) });
      B.get(id(h)).slots.unshift({ key: "from", ref: id(parent.parent) });
    } else if (nd.key === "rel") {
    } else B.get(id(nd.parent)).slots.push({ key: nd.key, ref: id(h) });
  }
  for (const [h, nd] of entries) for (const [k, t] of nd.refs) B.get(id(h)).slots.push({ key: k, ref: id(t) });
  constrainRoles(built, B);
  return writeCircuit(text, built);
}
var NOJOIN2;
var init_writer = __esm({
  async "strategies/rvss/writer.mjs"() {
    init_define_process_env();
    await init_syntax();
    NOJOIN2 = ["dependent", "modifier", "auxiliary", "negation", "discourse"];
  }
});

// portableLib/rvss/state.mjs
function legalMoves(state, labels2, allowed, relax = false) {
  const top = state.top(), node3 = state.node(top.h), t = node3.t;
  const held = state.heldItems();
  const hasGather = state.gatherCands().length > 0;
  const hasPoint = state.nodes.size > (t === "M" ? 0 : 1);
  const canReopen = state.closedReachable().length > 0;
  const hasWord = state.p < state.n;
  return labels2.flatMap((label2, i) => {
    if (!allowed.get(t)?.has(label2)) return [];
    const op = label2.split(":", 1)[0];
    let legal = false;
    switch (op) {
      case "place":
        legal = hasWord && t !== "M";
        break;
      case "close":
        legal = t !== "M" && !top.held.length && (relax || node3.words.length + node3.children.length > 0);
        break;
      case "open":
        legal = hasWord || held.length > 0;
        break;
      case "coord":
        legal = hasGather;
        break;
      case "claim":
        legal = held.some(([, depth]) => depth > 0);
        break;
      case "point":
        legal = hasPoint;
        break;
      case "reopen":
        legal = canReopen;
        break;
    }
    return legal ? [i] : [];
  });
}
var NOFF, OFFCLIP, WORD2, CUR, PAR, ASIDE, LAST, HIST, STACK, CAND, CSTAR, LSTAR, offset, gap, PilotState;
var init_state2 = __esm({
  "portableLib/rvss/state.mjs"() {
    init_define_process_env();
    init_state();
    NOFF = 99;
    OFFCLIP = 12;
    [WORD2, CUR, PAR, ASIDE, LAST, HIST, STACK, CAND, CSTAR, LSTAR] = Array.from({ length: 10 }, (_, i) => i);
    offset = (p, q) => Math.max(-OFFCLIP, Math.min(OFFCLIP, p - q));
    gap = (value) => Array.from(value ?? "").slice(0, 3).join("");
    PilotState = class extends State {
      view(version) {
        const terms = [], { p, n } = this;
        function add2(part, atom2, off = NOFF, tok = -1) {
          terms.push([part, atom2, off, tok]);
        }
        for (let d = version === 1 ? -2 : -3; d <= (version === 1 ? 2 : 4); d++) {
          const q = p + d;
          if (q >= 0 && q < n) add2(WORD2, "w" + d, NOFF, q);
          else add2(WORD2, "w" + d + ":none");
        }
        if (p < n) {
          add2(WORD2, "gap-before:" + gap(this.gaps[p]));
          add2(WORD2, "gap-after:" + gap(this.gaps[p + 1]));
          add2(WORD2, "pos:" + Math.min(p, 6));
          add2(WORD2, "left:" + Math.min(n - p, 6));
        } else {
          add2(WORD2, "end");
          add2(WORD2, "gap-end:" + gap(this.gaps[n]));
        }
        const top = this.top(), current = this.node(top.h);
        this.wireTerms(add2, CUR, top, current, true);
        const parent = this.stack.at(-2);
        if (parent) this.wireTerms(add2, PAR, parent, this.node(parent.h), false);
        else add2(PAR, "none");
        const held = this.heldItems();
        for (const [h, depth] of held.slice(0, 6)) {
          const node3 = this.node(h), o = this.opener(node3);
          add2(ASIDE, `held:${node3.t}:${Math.min(depth, 3)}`, offset(p, o), o);
        }
        add2(ASIDE, "nheld:" + Math.min(held.length, 4));
        const last = this.node(this.lastClosed);
        if (last) {
          const o = this.opener(last);
          add2(LAST, `last:${last.t}:${last.parent === null ? "held" : last.key}`, offset(p, o), o);
          add2(LAST, "last-status:" + last.status);
        } else add2(LAST, "last:none");
        add2(HIST, "h1:" + (this.hist.at(-1) ?? "^"));
        add2(HIST, "h12:" + this.hist.slice(-2).join("|"));
        add2(HIST, "since:" + Math.min(this.sincePlace, 5));
        add2(STACK, "depth:" + Math.min(this.stack.length, 8));
        add2(STACK, "stack:" + this.stack.slice(-3).map((item) => this.node(item.h).t).join("/"));
        if (version >= 2 && this.stack.length > 2) {
          const grandparent = this.node(this.stack.at(-3).h);
          if (grandparent.t !== "M") {
            const o = this.opener(grandparent);
            add2(STACK, "grand:" + grandparent.t, offset(p, o), o);
            for (const [q, k] of grandparent.words.slice(-2)) add2(STACK, "grand-word:" + k, offset(p, q), q);
          }
        }
        if (version >= 3) {
          this.starTerms(add2, CSTAR, current.t === "M" ? null : current);
          this.starTerms(add2, LSTAR, last);
        }
        return terms;
      }
      starTerms(add2, part, node3) {
        if (!node3) {
          add2(part, "star:none");
          return;
        }
        add2(part, "star-type:" + node3.t);
        for (const [q, k] of node3.words) add2(part, "star-key:" + k, NOFF, q);
        for (const c of node3.children) {
          const child = this.node(c);
          add2(part, `star-child:${child.key}:${child.t}`, NOFF, this.opener(child));
        }
      }
      wireTerms(add2, part, entry2, node3, full) {
        const p = this.p;
        add2(part, "type:" + node3.t);
        if (node3.t === "M") {
          add2(part, "mtops:" + Math.min(node3.children.length, 3));
          return;
        }
        const o = this.opener(node3);
        add2(part, "opener:" + node3.t, offset(p, o), o);
        add2(part, `at:${node3.t}:${entry2.at}`);
        for (const [q, k] of node3.words.slice(full ? -6 : -3)) add2(part, "word:" + k, offset(p, q), q);
        for (const c of node3.children.slice(full ? -5 : -2)) {
          const child = this.node(c), oc = this.opener(child);
          add2(part, `child:${child.key}:${child.t}`, offset(p, oc), oc);
        }
        const filled = /* @__PURE__ */ new Set([
          ...node3.words.map(([, k]) => k),
          ...node3.children.map((c) => this.node(c).key),
          ...node3.refs.map(([k]) => "ref-" + k)
        ]);
        for (const k of [...filled].sort()) add2(part, `filled:${node3.t}:${k}`);
        add2(part, "size:" + Math.min(node3.words.length + node3.children.length, 5));
        if (entry2.held.length) add2(part, "has-held:" + Math.min(entry2.held.length, 3));
      }
      candidateTerms(kind, h, depth, how, extra = "") {
        const node3 = this.node(h), o = this.opener(node3), p = this.p;
        const terms = [
          [CAND, `c:${kind}:${node3.t}:${how}:${how === "child" ? node3.key : "-"}`, offset(p, o), o],
          [CAND, `c-depth:${kind}:${Math.min(depth, 4)}`, NOFF, -1],
          [CAND, `c-status:${kind}:${node3.status}`, NOFF, -1],
          [CAND, `c-size:${kind}:${Math.min(node3.words.length + node3.children.length, 4)}`, NOFF, -1]
        ];
        const head = node3.words.findLast(([, k]) => k === "head" || k === "verb");
        if (head) terms.push([CAND, `c-head:${kind}:${node3.t}`, offset(p, head[0]), head[0]]);
        if (node3.parent !== null) {
          const parent = this.node(node3.parent);
          terms.push([CAND, `c-holder:${kind}:${parent.t}:${parent.status === "open" ? "open" : "closed"}`, NOFF, -1]);
        }
        if (extra) terms.push([CAND, `c-x:${kind}:${extra}`, NOFF, -1]);
        return terms;
      }
      binders() {
        const current = this.node(this.top().h);
        return [this.p, current.t === "M" ? this.n : this.opener(current)];
      }
    };
  }
});

// portableLib/rvss/complex.mjs
function bind(a, b, conjugate2 = false) {
  const out = new Float32Array(a.length);
  for (let i = 0; i < out.length; i += 2) {
    const re = b[i], im = conjugate2 ? -b[i + 1] : b[i + 1];
    out[i] = a[i] * re - a[i + 1] * im;
    out[i + 1] = a[i] * im + a[i + 1] * re;
  }
  return out;
}
function addScaled(out, vector2, scale = 1) {
  for (let i = 0; i < out.length; i++) out[i] += vector2[i] * scale;
}
function addTo(out, vector2) {
  for (let i = 0; i < out.length; i++) out[i] += vector2[i];
}
function dot2(a, b, start2 = 0) {
  let total2 = 0;
  for (let i = 0; i < a.length; i++) total2 += a[i] * b[start2 + i];
  return total2;
}
function dots2(a, matrix, count2) {
  const width = a.length, out = new Array(count2);
  let row = 0;
  for (; row + 4 <= count2; row += 4) {
    const first2 = row * width, second = first2 + width, third = second + width, fourth = third + width;
    let s0 = 0, s1 = 0, s2 = 0, s3 = 0;
    for (let i = 0; i < width; i++) {
      const value = a[i];
      s0 += value * matrix[first2 + i];
      s1 += value * matrix[second + i];
      s2 += value * matrix[third + i];
      s3 += value * matrix[fourth + i];
    }
    out[row] = s0;
    out[row + 1] = s1;
    out[row + 2] = s2;
    out[row + 3] = s3;
  }
  for (; row < count2; row++) out[row] = dot2(a, matrix, row * width);
  return out;
}
function normalise(vector2, min = 1e-6, fallback = 0) {
  for (let i = 0; i < vector2.length; i += 2) {
    const mag = Math.hypot(vector2[i], vector2[i + 1]);
    if (mag < min && fallback === 1) {
      vector2[i] = 1;
      vector2[i + 1] = 0;
    } else {
      vector2[i] /= Math.max(mag, min);
      vector2[i + 1] /= Math.max(mag, min);
    }
  }
  return vector2;
}
var init_complex = __esm({
  "portableLib/rvss/complex.mjs"() {
    init_define_process_env();
  }
});

// portableLib/rvss/scorer.mjs
function atomId(text) {
  let crc2 = -1;
  for (const b of encoder.encode(text)) crc2 = crcTable[(crc2 ^ b) & 255] ^ crc2 >>> 8;
  return ~crc2 & (1 << 20) - 1;
}
function logSumExp(values) {
  const max = Math.max(...values);
  return max + Math.log(values.reduce((sum, v) => sum + Math.exp(v - max), 0));
}
function mix2(logits, basis, width) {
  const max = Math.max(...logits);
  const weights = logits.map((x) => Math.exp(x - max));
  const total2 = weights.reduce((sum, v) => sum + v, 0);
  const out = new Float32Array(width);
  for (let r = 0; r < weights.length; r++) addScaled(out, basis.subarray(r * width, (r + 1) * width), weights[r] / total2);
  return out;
}
function compilePrototypes(tables2, width) {
  let compile;
  try {
    compile = matrixKernel();
  } catch {
    return (table2, start2, count2, vector2) => Array.from({ length: count2 }, (_, i) => dot2(vector2, tables2[table2], start2 + i * width));
  }
  const compiled = /* @__PURE__ */ new Map();
  return (table2, start2, count2, vector2) => {
    const key = table2 + ":" + start2;
    let rows2 = compiled.get(key);
    if (!rows2) {
      const matrix = tables2[table2];
      rows2 = compile(Array.from({ length: count2 }, (_, i) => matrix.subarray(start2 + i * width, start2 + (i + 1) * width)));
      compiled.set(key, rows2);
    }
    return rows2(vector2);
  };
}
var KINDS2, CANDIDATE, CACHE_VECTOR_BYTES, Recent, crcTable, encoder, Scorer;
var init_scorer = __esm({
  "portableLib/rvss/scorer.mjs"() {
    init_define_process_env();
    init_stars();
    init_matrix();
    init_complex();
    init_state2();
    KINDS2 = ["claim", "reopen", "point", "gather"];
    CANDIDATE = 7;
    CACHE_VECTOR_BYTES = 4 * 1024 * 1024;
    Recent = class {
      constructor(size2) {
        this.size = size2;
        this.map = /* @__PURE__ */ new Map();
      }
      get(key) {
        const value = this.map.get(key);
        if (value !== void 0) {
          this.map.delete(key);
          this.map.set(key, value);
        }
        return value;
      }
      set(key, value) {
        if (this.map.size >= this.size) this.map.delete(this.map.keys().next().value);
        this.map.set(key, value);
      }
    };
    crcTable = Uint32Array.from({ length: 256 }, (_, i) => {
      for (let j = 0; j < 8; j++) i = i >>> 1 ^ (i & 1 ? 3988292384 : 0);
      return i;
    });
    encoder = new TextEncoder();
    Scorer = class {
      constructor(metadata, weights, wordCache) {
        this.config = metadata.config;
        this.D = this.config.D;
        this.width = 2 * this.D;
        this.sqrtD = Math.sqrt(this.D);
        this.cacheVectors = Math.floor(CACHE_VECTOR_BYTES / (this.width * Float32Array.BYTES_PER_ELEMENT));
        this.labels = metadata.labels.length;
        this.parts = this.config.view >= 3 ? [0, 1, 2, 3, 4, 5, 6, 8, 9] : [0, 1, 2, 3, 4, 5, 6];
        this.actPrototypes = metadata.tensors.Pr.shape[2];
        this.candPrototypes = metadata.tensors.G.shape[2];
        this.w = weights;
        this.prototypeDots = compilePrototypes(weights, this.width);
        this.atoms = /* @__PURE__ */ new Map();
        this.atomIds = /* @__PURE__ */ new Map();
        this.words = wordCache ?? /* @__PURE__ */ new Map();
        this.named = /* @__PURE__ */ new Map();
        this.readCaches = /* @__PURE__ */ new WeakMap();
      }
      namedStar(name) {
        if (!this.named.has(name)) this.named.set(name, seeded(name, this.D));
        return this.named.get(name);
      }
      word(word) {
        if (!this.words.has(word)) this.words.set(word, wordStar(word, this.D, (name) => this.namedStar(name)));
        return this.words.get(word);
      }
      // The vector of an atom: itself once it is made, a promise of it the first time.
      atom(atom2) {
        if (!this.atomIds.has(atom2)) this.atomIds.set(atom2, atomId(atom2));
        const id = this.atomIds.get(atom2);
        if (!this.atoms.has(id)) {
          this.atoms.set(id, seeded("rvss-atom-id:" + id, this.D).then((vector2) => {
            this.atoms.set(id, vector2);
            return vector2;
          }));
        }
        return this.atoms.get(id);
      }
      async kinds(words, stations, roles) {
        const { config, D: D2, width, w } = this;
        const vectors = await Promise.all(words.map((word) => this.word(word)));
        const stationVectors = config.hmm && stations.map((row) => {
          const out = new Float32Array(width);
          for (const [index, p] of row) addScaled(out, w.Hs.subarray(index * width, (index + 1) * width), p);
          return out;
        });
        function windows(rows2, basis, lambda, beta, extra) {
          const size2 = basis.length / width;
          return rows2.map((_, position) => {
            const window = new Float32Array(width);
            for (let j = 0; j < 7; j++) {
              const q = position + j - 3;
              if (q < 0 || q >= rows2.length) continue;
              const row = rows2[q], scale = lambda[j], order2 = j * D2;
              for (let i = 0; i < D2; i++) {
                const perm = 2 * w.rho[order2 + i];
                window[2 * i] += scale * row[perm];
                window[2 * i + 1] += scale * row[perm + 1];
              }
              if (!extra) continue;
              const station = stationVectors[q], stationScale = w.lamh[j];
              for (let i = 0; i < D2; i++) {
                const perm = 2 * w.rho[order2 + i];
                window[2 * i] += stationScale * station[perm];
                window[2 * i + 1] += stationScale * station[perm + 1];
              }
            }
            normalise(window);
            const logits = dots2(window, basis, size2).map((value) => beta * value / D2);
            if (extra && config.seg) {
              const role = roles[position];
              for (let k = 0; k < role.length; k++) {
                for (let r = 0; r < size2; r++) logits[r] += role[k] * w.TRC[k * size2 + r];
              }
            }
            return mix2(logits, basis, width);
          });
        }
        const kinds2 = windows(vectors, w.K, w.lam, w.beta_k[0], true);
        if (config.k2) {
          const next = windows(kinds2, w.K2, w.lam2, w.beta_k2[0], false);
          for (let p = 0; p < kinds2.length; p++) addScaled(kinds2[p], next[p], w.g2[0]);
        }
        if (config.lex && w.gam[0]) {
          for (let p = 0; p < kinds2.length; p++) addScaled(kinds2[p], vectors[p], w.gam[0]);
        }
        const none = new Float32Array(width);
        for (let i = 0; i < width; i += 2) none[i] = 1;
        return [...kinds2, none];
      }
      readCache(kinds2) {
        let cache = this.readCaches.get(kinds2);
        if (!cache) {
          cache = { bundles: new Recent(this.cacheVectors), bound: new Recent(this.cacheVectors), actions: /* @__PURE__ */ new WeakMap(), contextual: /* @__PURE__ */ new WeakMap() };
          this.readCaches.set(kinds2, cache);
        }
        return cache;
      }
      // The sum of the terms of one part: at once when every atom of it is made, else when they are.
      bundlePart(kinds2, terms, cache) {
        const key = JSON.stringify(terms);
        const memo = cache.bundles.get(key);
        if (memo) return memo;
        const waiting = terms.map(([atom2]) => this.atom(atom2)).filter((vector2) => vector2 instanceof Promise);
        if (waiting.length) return Promise.all(waiting).then(() => cache.bundles.get(key) ?? this.sumTerms(key, kinds2, terms, cache));
        return this.sumTerms(key, kinds2, terms, cache);
      }
      sumTerms(key, kinds2, terms, { bundles, bound }) {
        const out = new Float32Array(this.width);
        for (const [atom2, offset2, token] of terms) {
          const needsBinding = offset2 !== NOFF || token >= 0;
          const term2 = needsBinding && offset2 + ":" + token + ":" + atom2;
          let vector2 = needsBinding ? bound.get(term2) : void 0;
          if (!vector2) {
            vector2 = this.atom(atom2);
            if (offset2 !== NOFF) {
              const start2 = (offset2 + OFFCLIP) * this.width;
              vector2 = bind(vector2, this.w.Zs.subarray(start2, start2 + this.width));
            }
            if (token >= 0) vector2 = bind(vector2, kinds2[token]);
            if (needsBinding) bound.set(term2, vector2);
          }
          addTo(out, vector2);
        }
        if (terms.length > 1) {
          const divisor = Math.sqrt(terms.length);
          for (let i = 0; i < this.width; i++) out[i] /= divisor;
        }
        bundles.set(key, out);
        return out;
      }
      async act(kinds2, terms, word, legal, roles) {
        const cache = this.readCache(kinds2);
        const features = Array.from({ length: 10 }, () => []);
        for (const [part, ...term2] of terms) features[part].push(term2);
        let parts2 = this.parts.map((part) => this.bundlePart(kinds2, features[part], cache));
        if (parts2.some((part) => part instanceof Promise)) parts2 = await Promise.all(parts2);
        for (const part of [1, 2, 3]) {
          const input = parts2[part];
          let byWord4 = cache.contextual.get(input);
          if (!byWord4) {
            byWord4 = /* @__PURE__ */ new Map();
            cache.contextual.set(input, byWord4);
          }
          let contextual = byWord4.get(word);
          if (!contextual) {
            contextual = bind(input, kinds2[word]);
            byWord4.set(word, contextual);
          }
          parts2.push(contextual);
        }
        const { w, width, actPrototypes: count2 } = this;
        const scored = parts2.map((vector2, part) => {
          let byPart = cache.actions.get(vector2);
          if (!byPart) {
            byPart = /* @__PURE__ */ new Map();
            cache.actions.set(vector2, byPart);
          }
          let values = byPart.get(part);
          if (!values) {
            values = new Float64Array(this.labels).fill(NaN);
            byPart.set(part, values);
          }
          return values;
        });
        return legal.map((label2) => {
          let score = w.bias[label2];
          for (let part = 0; part < parts2.length; part++) {
            const values = scored[part];
            let weighted = values[label2];
            if (Number.isNaN(weighted)) {
              const base = (label2 * parts2.length + part) * count2 * width;
              const beta = w.beta[part];
              const scores2 = this.prototypeDots("Pr", base, count2, parts2[part]).map((value) => beta * value / this.sqrtD);
              weighted = w.u[part] * logSumExp(scores2) / beta;
              values[label2] = weighted;
            }
            score += weighted;
          }
          const n = kinds2.length - 1;
          if (this.config.seg && word < n) {
            const next = Math.min(word + 1, n - 1);
            for (let k = 0; k < this.config.seg; k++) {
              score += roles[word][k] * w.TRA[k * this.labels + label2];
              score += roles[next][k] * w.TRA[(this.config.seg + k) * this.labels + label2];
            }
          }
          return score;
        });
      }
      async candidates(kinds2, kind, terms, word, top) {
        const move = KINDS2.indexOf(kind);
        const { w, width, candPrototypes: count2 } = this;
        return Promise.all(terms.map(async (termsForCandidate) => {
          const terms2 = termsForCandidate.filter(([part]) => part === CANDIDATE).map(([, ...term2]) => term2);
          const v = await this.bundlePart(kinds2, terms2, this.readCache(kinds2));
          const parts2 = [v, bind(v, kinds2[top]), bind(v, kinds2[word])];
          let score = w.biasg[move];
          for (const [part, vector2] of parts2.entries()) {
            const k = move * 3 + part;
            const beta = w.betag[k];
            const scores2 = this.prototypeDots("G", k * count2 * width, count2, vector2).map((score2) => beta * score2 / this.sqrtD);
            score += w.ug[k] * logSumExp(scores2) / beta;
          }
          return score;
        }));
      }
    };
  }
});

// portableLib/rvss/readback.mjs
function explicitNodes(state) {
  return Object.fromEntries([...state.nodes].map(([h, node3]) => [h, {
    type: node3.t,
    words: node3.words,
    atoms: node3.atoms,
    refs: node3.refs,
    parent: node3.parent,
    key: node3.key
  }]));
}
function atlasWires(state) {
  const handles = [...state.nodes.keys()].sort((a, b) => a - b);
  const index = new Map(handles.map((h, i) => [h, i]));
  const origins = /* @__PURE__ */ new Map();
  function origin2(h) {
    if (!origins.has(h)) {
      const node3 = state.node(h);
      origins.set(h, Math.min(1e9, ...node3.words.map(([p]) => p), ...node3.children.map(origin2)));
    }
    return origins.get(h);
  }
  return handles.map((h) => {
    const node3 = state.node(h);
    return {
      type: node3.t === "clause" ? "clause." + (node3.atoms.find(([k]) => k === "form")?.[1] ?? "fragment") : node3.t,
      anchor: origin2(h),
      words: node3.words,
      children: node3.children.map((c) => [state.node(c).key, index.get(c)]),
      refs: node3.refs.map(([key, y]) => [key, index.get(y)]),
      ambiguous: node3.atoms.some(([key, value]) => key === "attachment" && value === "ambiguous"),
      parent: node3.parent === "M" || node3.parent === null ? node3.parent : index.get(node3.parent),
      key: node3.key
    };
  });
}
function sameMap(first2, second, valueEqual = (a, b) => a === b) {
  return first2.size === second.size && [...first2].every(([key, value]) => second.has(key) && valueEqual(value, second.get(key)));
}
async function openAtlas(permutation2, getWord) {
  const D2 = permutation2.length, width = 2 * D2, threshold = 5 / Math.sqrt(2 * D2);
  const inverse = new Uint32Array(D2);
  for (let i = 0; i < D2; i++) inverse[permutation2[i]] = i;
  const [keyRows, typeRows, typeWord, ambiguous, position] = await Promise.all([
    Promise.all([...ALL_KEYS].map(async (key) => [key, await seeded("sop-stars-v1:key:" + key, D2)])),
    Promise.all(TYPES3.map(async (type) => [type, await seeded("sop-stars-v1:type:" + type, D2)])),
    seeded("sop-stars-v1:type:word", D2),
    seeded("sop-stars-v1:value:ambiguous", D2),
    seeded("sop-stars-v1:position", D2)
  ]);
  const keyStars = new Map(keyRows), typeStars = new Map(typeRows);
  const ambiguousStar = bind(keyStars.get("att"), ambiguous);
  const phi = Float32Array.from({ length: D2 }, (_, i) => Math.atan2(position[2 * i + 1], position[2 * i]));
  function permute2(vector2, order2) {
    const out = new Float32Array(width);
    for (let i = 0; i < D2; i++) {
      const from = order2[i] * 2;
      out[2 * i] = vector2[from];
      out[2 * i + 1] = vector2[from + 1];
    }
    return out;
  }
  return async function readback(state) {
    const wires = atlasWires(state), n = state.n;
    const tops = wires.flatMap((wire, i) => wire.parent === "M" ? [i] : []);
    const positions = /* @__PURE__ */ new Map();
    function positionStar(offset2) {
      if (!positions.has(offset2)) {
        const vector2 = new Float32Array(width);
        for (let i = 0; i < D2; i++) {
          const angle = Math.fround(phi[i] * offset2);
          vector2[2 * i] = Math.cos(angle);
          vector2[2 * i + 1] = Math.sin(angle);
        }
        positions.set(offset2, vector2);
      }
      return positions.get(offset2);
    }
    const words = await Promise.all(state.words.map((word) => getWord ? getWord(word) : wordStar(word, D2)));
    const encoded = [];
    function encode(i, trace = /* @__PURE__ */ new Set()) {
      if (encoded[i]) return encoded[i];
      if (trace.has(i) || trace.size > 60) return null;
      const wire = wires[i], vector2 = new Float32Array(width);
      trace.add(i);
      for (const [p, key] of wire.words) {
        const binding = bind(bind(keyStars.get(key), typeWord), positionStar(p - wire.anchor));
        addScaled(vector2, bind(binding, words[p]));
      }
      for (const [key, c] of [...wire.children, ...wire.refs]) {
        const child = encode(c, trace);
        if (!child) return null;
        const binding = bind(bind(keyStars.get(key), typeStars.get(wires[c].type)), positionStar(wires[c].anchor - wire.anchor));
        addScaled(vector2, bind(binding, child));
      }
      if (wire.ambiguous) addScaled(vector2, ambiguousStar);
      trace.delete(i);
      return encoded[i] = permute2(normalise(vector2, 1e-9, 1), permutation2);
    }
    for (let i = 0; i < wires.length; i++) if (!encode(i)) return ["cycle", null];
    const top = new Float32Array(width);
    for (const i of tops) {
      const type = wires[i].type;
      addScaled(top, bind(bind(bind(keyStars.get("top"), typeStars.get(type)), positionStar(wires[i].anchor)), encoded[i]));
    }
    normalise(top, 1e-9, 1);
    const candidates = words.map((word, p) => bind(bind(typeWord, positionStar(p)), word));
    for (const [i, wire] of wires.entries()) {
      candidates.push(bind(bind(typeStars.get(wire.type), positionStar(wire.anchor)), encoded[i]));
    }
    const frontier = [["M", top, "M", 0]], bestWord = /* @__PURE__ */ new Map(), scores2 = /* @__PURE__ */ new Map();
    const found = /* @__PURE__ */ new Map(), amb = /* @__PURE__ */ new Map(), edges = /* @__PURE__ */ new Map();
    for (let step = 0; frontier.length && step < 600; step++) {
      const [i, vector2, type, anchor] = frontier.pop();
      const base = type.split(".")[0], keys2 = [...WORD_KEYS[base] ?? [], ...REF_KEYS[base]];
      for (const key of keys2) {
        const query = bind(bind(vector2, keyStars.get(key), true), positionStar(anchor));
        for (const [j, candidate] of candidates.entries()) {
          const score = dot2(query, candidate) / D2;
          if (score <= threshold) continue;
          if (j < n) {
            if (!scores2.has(j) || score > scores2.get(j)) {
              scores2.set(j, score);
              bestWord.set(j, [i, key]);
            }
            continue;
          }
          const child = j - n, childType = wires[child].type;
          edges.set(edgeKey(i, key, child), [i, key, child]);
          if (found.has(child)) continue;
          found.set(child, childType);
          const restored = permute2(encoded[child], inverse);
          if (dot2(ambiguousStar, restored) / D2 > threshold) amb.set(child, true);
          frontier.push([child, restored, childType, wires[child].anchor]);
        }
      }
    }
    const goldNodes = /* @__PURE__ */ new Map(), goldWords = /* @__PURE__ */ new Map(), goldEdges = /* @__PURE__ */ new Map(), goldAmb = /* @__PURE__ */ new Map(), goldHold = /* @__PURE__ */ new Set();
    for (const i of tops) goldEdges.set(edgeKey("M", "top", i), true);
    for (const [i, wire] of wires.entries()) {
      goldNodes.set(i, wire.type);
      for (const [p, key] of wire.words) goldWords.set(p, [i, key]);
      for (const [key, child] of [...wire.children, ...wire.refs]) goldEdges.set(edgeKey(i, key, child), true);
      if (wire.ambiguous) goldAmb.set(i, true);
      if (wire.parent !== null) goldHold.add(edgeKey(wire.parent, wire.key, i));
    }
    if (sameMap(goldNodes, found) && sameMap(goldWords, bestWord, (a, b) => a[0] === b[0] && a[1] === b[1]) && sameMap(goldEdges, edges, () => true) && sameMap(goldAmb, amb)) return ["same", null];
    if (bestWord.size < n) return ["differs (word lost; explicit kept)", null];
    const hold = /* @__PURE__ */ new Map(), refs3 = /* @__PURE__ */ new Map();
    const ordered = [...edges].sort(([a, first2], [b, second]) => {
      const holdOrder = Number(goldHold.has(b)) - Number(goldHold.has(a));
      if (holdOrder) return holdOrder;
      return pythonEdge(first2) < pythonEdge(second) ? -1 : 1;
    });
    for (const [, [parent, key, child]] of ordered) {
      if (!hold.has(child)) hold.set(child, [parent, key]);
      else {
        if (!refs3.has(parent)) refs3.set(parent, []);
        refs3.get(parent).push([key, child]);
      }
    }
    const out = {};
    for (const [i, type] of found) {
      if (!hold.has(i)) return ["differs (unheld wire; explicit kept)", null];
      const [parent, key] = hold.get(i), [base, form] = type.split(".");
      const atoms = form ? [["form", form]] : [];
      if (amb.has(i)) atoms.push(["attachment", "ambiguous"]);
      out[i] = {
        type: base,
        words: [...bestWord].flatMap(([p, [owner, k]]) => owner === i ? [[p, k]] : []).sort(([a], [b]) => a - b),
        atoms,
        refs: refs3.get(i) ?? [],
        parent,
        key
      };
    }
    return ["differs", out];
  };
}
var WORD_KEYS, REF_KEYS, TYPES3, ALL_KEYS, edgeKey, pythonEdge;
var init_readback = __esm({
  "portableLib/rvss/readback.mjs"() {
    init_define_process_env();
    init_stars();
    init_complex();
    WORD_KEYS = {
      nominal: ["head", "dependent"],
      relation: ["marker", "negation"],
      coordination: ["conjunction"],
      clause: ["verb", "auxiliary", "negation", "modifier", "discourse"]
    };
    REF_KEYS = {
      nominal: ["rel"],
      relation: ["to"],
      coordination: ["conjunct", "rel"],
      clause: ["subject", "complement", "rel", "ellipsis", "conjunct", "to"],
      M: ["top"]
    };
    TYPES3 = [
      "nominal",
      "relation",
      "coordination",
      "clause.imperative",
      "clause.declarative",
      "clause.interrogative",
      "clause.fragment",
      "clause.nonfinite"
    ];
    ALL_KEYS = /* @__PURE__ */ new Set(["att", ...Object.values(WORD_KEYS).flat(), ...Object.values(REF_KEYS).flat()]);
    edgeKey = (parent, key, child) => [parent, key, child].join(":");
    pythonEdge = ([parent, key, child]) => `(${parent === "M" ? "'M'" : parent}, '${key}', ${child})`;
  }
});

// portableLib/rvss/pilot.mjs
function bestIndex2(scores2) {
  let best = 0;
  for (let i = 1; i < scores2.length; i++) if (scores2[i] > scores2[best]) best = i;
  return best;
}
async function openPilot(metadata, buffer, makeRoles, weightOffset = 0) {
  const weights = {}, segmentWeights = {};
  for (const [key, { offset: offset2, length, shape: shape3, index }] of Object.entries(metadata.tensors)) {
    const data = index ? new Uint32Array(buffer, weightOffset + offset2, length) : new Float32Array(buffer, weightOffset + offset2, length);
    if (key.startsWith("seg.")) {
      segmentWeights[key] = shape3.length === 2 ? Array.from({ length: shape3[0] }, (_, i) => data.subarray(i * shape3[1], (i + 1) * shape3[1])) : data;
    } else weights[key] = data;
  }
  if (typeof WebAssembly !== "undefined") {
    try {
      registerMatrices(segmentWeights);
    } catch (error) {
      if (!(error instanceof WebAssembly.CompileError)) throw error;
    }
  }
  const scorer = new Scorer(metadata, weights);
  const atlas = await openAtlas(weights.atlasPermutation, scorer.D === weights.atlasPermutation.length ? (word) => scorer.word(word) : null);
  const labels2 = metadata.labels;
  const allowed = new Map(Object.entries(metadata.allowed).map(([type, ops]) => [type, new Set(ops)]));
  const beam = metadata.reading.beam ?? 1, sync = metadata.reading.sync ?? false;
  async function expand3(state, kinds2, nextId2, context2) {
    let legal = legalMoves(state, labels2, allowed);
    if (!legal.length) {
      context2.forced++;
      legal = legalMoves(state, labels2, allowed, true);
      if (!legal.length) return [];
    }
    const [word, top] = state.binders();
    const scores2 = await scorer.act(kinds2, state.view(metadata.config.view || 1), word, legal, context2.roles);
    const partition = logSumExp(scores2);
    const order2 = legal.map((_, i) => i).sort((a, b) => scores2[b] - scores2[a]).slice(0, beam === 1 ? 1 : 3);
    const moves = [];
    for (const i of order2) {
      const [op, arg, at2] = labels2[legal[i]].split(":");
      let id = nextId2, move;
      if (op === "place") move = { op, key: arg };
      else if (op === "close") move = { op, atoms: arg ? arg.split(",").map((x) => x.split("=")) : [] };
      else if (op === "open") move = { op, t: arg, at: at2, h: id++ };
      else if (op === "coord") {
        const candidates = state.gatherCands().filter(([h]) => state.node(h).t !== "coordination");
        const terms = candidates.map(([h, depth, how]) => state.candidateTerms("gather", h, depth, how, arg));
        const scores3 = await scorer.candidates(kinds2, "gather", terms, word, top);
        const gather = candidates.flatMap(([h], i2) => scores3[i2] > 0 ? [h] : []);
        if (!gather.length && candidates.length) gather.push(candidates[bestIndex2(scores3)][0]);
        gather.sort((a, b) => state.opener(state.node(a)) - state.opener(state.node(b)));
        move = { op, h: id++, at: arg, gather };
      } else {
        const candidates = op === "claim" ? state.heldItems().filter(([, depth]) => depth > 0) : op === "point" ? state.pointCands() : state.closedReachable();
        if (!candidates.length) continue;
        const terms = candidates.map(([h2, depth, how]) => state.candidateTerms(op, h2, depth, how, op === "reopen" ? "" : arg));
        const candidateScores = await scorer.candidates(kinds2, op, terms, word, top);
        const [h] = candidates[bestIndex2(candidateScores)];
        if (op === "claim") move = { op, item: h, key: arg };
        else if (op === "point") move = { op, key: arg, target: h };
        else move = { op, chain: state.chainTo(h) };
      }
      moves.push([scores2[i] - partition, move, id]);
    }
    return moves;
  }
  async function read({ words, gaps, stations, alts }) {
    if (!words.length) throw Error("The message has no words.");
    if (!Array.isArray(gaps) || gaps.length !== words.length + 1) throw Error("Invalid word gaps");
    if (metadata.config.hmm && stations === void 0) throw Error("no station posteriors for this message");
    const start2 = performance.now(), n = words.length;
    const roles = metadata.config.seg ? await makeRoles(words, gaps, segmentWeights, metadata.segment) : null;
    const kinds2 = await scorer.kinds(words, stations, roles);
    const context2 = { roles, forced: 0 };
    let live = [{ score: 0, state: new PilotState(words, gaps), moves: 0, id: 0 }], steps = 0;
    while (live.some((item) => !item.state.done())) {
      if (++steps > (10 * n + 40) * (sync ? beam : 1)) throw Error("too many moves");
      const next = [];
      const earliest = Math.min(...live.flatMap(({ state }) => state.done() ? [] : [state.p]));
      for (const item of live) {
        const { state, score, moves, id } = item;
        if (state.done() || sync && state.p > earliest) {
          next.push(item);
          continue;
        }
        for (const [delta, move, nextId2] of await expand3(state, kinds2, id, context2)) {
          const copy = beam === 1 ? state : state.clone();
          copy.apply(move);
          if (beam > 1 && copy.sincePlace > 12 && next.length + live.length > 1) continue;
          next.push({ score: score + delta, state: copy, moves: moves + 1, id: nextId2 });
        }
      }
      if (!next.length) throw Error("no legal move");
      next.sort((a, b) => b.score - a.score);
      if (sync) {
        const buckets = /* @__PURE__ */ new Map();
        for (const item of next) {
          const bucket3 = item.state.done() ? "done" : item.state.p;
          if (!buckets.has(bucket3)) buckets.set(bucket3, []);
          if (buckets.get(bucket3).length < beam) buckets.get(bucket3).push(item);
        }
        live = [...buckets.values()].flat();
      } else live = next.slice(0, beam);
    }
    const best = live.reduce((a, b) => b.score > a.score ? b : a);
    const beforeAtlas = performance.now();
    const [readback, nodes] = await atlas(best.state);
    const result = {
      nodes: nodes ?? explicitNodes(best.state),
      readback,
      forced: context2.forced,
      ms_pilot: beforeAtlas - start2,
      ms_readback: performance.now() - beforeAtlas
    };
    if (alts) {
      result.alts = await Promise.all(live.map(async ({ state, score, moves }) => {
        const [, fromAtlas] = state === best.state ? [readback, nodes] : await atlas(state);
        return { nodes: fromAtlas ?? explicitNodes(state), score: Number(score.toFixed(4)), moves };
      }));
    }
    return result;
  }
  return { read };
}
var init_pilot = __esm({
  "portableLib/rvss/pilot.mjs"() {
    init_define_process_env();
    init_state2();
    init_scorer();
    init_readback();
    init_math();
  }
});

// portableLib/rvss/index.mjs
var rvss_exports = {};
__export(rvss_exports, {
  default: () => rvss_default,
  loadRvssModel: () => loadRvssModel,
  openWorker: () => openWorker2,
  rvss: () => rvss
});
async function loadRvssModel(source = new URL("./rvss.zip", import.meta.url)) {
  let bytes;
  if (source instanceof ArrayBuffer || ArrayBuffer.isView(source)) {
    bytes = new Uint8Array(source.buffer ?? source, source.byteOffset ?? 0, source.byteLength);
  } else {
    const response = await fetch(source);
    if (!response.ok) throw Error("Unable to fetch rVSS model (HTTP " + response.status + ")");
    bytes = new Uint8Array(await response.arrayBuffer());
  }
  const view2 = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.length < 30 || view2.getUint32(0, true) !== 67324752 || view2.getUint16(8, true) !== 8) {
    throw Error("Invalid rVSS model ZIP");
  }
  const start2 = 30 + view2.getUint16(26, true) + view2.getUint16(28, true);
  const end = start2 + view2.getUint32(18, true);
  if (end > bytes.length) throw Error("Truncated rVSS model ZIP");
  const body = new Blob([bytes.subarray(start2, end)]);
  const buffer = await new Response(body.stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer();
  if (buffer.byteLength < 4 || buffer.byteLength !== view2.getUint32(22, true)) throw Error("Truncated rVSS model");
  const headerLength = new DataView(buffer).getUint32(0, true);
  const weightOffset = 4 + headerLength;
  if (weightOffset > buffer.byteLength || weightOffset % 4) throw Error("Invalid rVSS tensor offsets");
  const metadata = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, headerLength)));
  return { metadata, buffer, weightOffset };
}
async function openWorker2({ modelUrl, model: model4 } = {}) {
  const { metadata, buffer, weightOffset } = model4 ?? await loadRvssModel(modelUrl);
  if (metadata.format !== "rvss-browser-v1") throw Error("Unsupported portable rVSS model format");
  const pilot = await openPilot(metadata, buffer, (words, gaps, tables2, meta) => {
    const gapAtoms = gaps.map((gap2) => Array.from(gap2).slice(0, 3).join(""));
    return segmentRoles(words, gapAtoms, tables2, meta);
  }, weightOffset);
  let closed = false, id = 0;
  return {
    ready: { ready: true, device: "cpu", model: metadata.name, kind: "vsa" },
    async ask(input) {
      if (closed) throw Error("rVSS worker is closed");
      const requestId = input.id ?? ++id;
      try {
        return { id: requestId, ...await pilot.read(input) };
      } catch (error) {
        return { id: requestId, error: "no circuit: " + String(error?.message ?? error).slice(0, 200) };
      }
    },
    async close() {
      closed = true;
    }
  };
}
var rvss, rvss_default;
var init_rvss = __esm({
  async "portableLib/rvss/index.mjs"() {
    init_define_process_env();
    await init_syntax();
    await init_stations();
    await init_writer();
    init_segment();
    init_pilot();
    rvss = {
      name: "rvss",
      schema: "syntax",
      async open(options = {}) {
        const worker = await openWorker2(options);
        const { device, model: model4, kind } = worker.ready;
        const diagnostics = { projector: "rvss", device, model: model4, kind };
        async function analyse(text) {
          try {
            const input = readerInput(text);
            if (!input.words.length) throw Object.assign(Error("The message has no words."), { status: "no-graph" });
            const res = await worker.ask({ ...input, stations: stationPosteriors(text).post });
            if (res.error) throw Error(res.error);
            return {
              analyses: [{ sop: writeNodes(text, res.nodes) }],
              analysisDiagnostics: { ...diagnostics, status: "ok", readback: res.readback, msPilot: res.ms_pilot, msReadback: res.ms_readback }
            };
          } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            return { analyses: [], error: message, analysisDiagnostics: { ...diagnostics, status: error?.status ?? "error", error: message } };
          }
        }
        return { analyse, propose: analyse, close: worker.close };
      }
    };
    rvss_default = rvss;
  }
});

// portableLib/index.mjs
init_define_process_env();

// lib/reader.mjs
init_define_process_env();

// lib/segmented-reader.mjs
init_define_process_env();

// lib/long-piece-cut.mjs
init_define_process_env();
await init_syntax();
var LONG_PIECE_WORDS = 20;
var SHORT_CUTS = ["paren", "colon", "line"];
var PLACEHOLDER = "X";
var MIN_PASSAGE_WORDS = 3;
var MIN_BEFORE_COLON = 3;
var BRACKET_LINE = /^[ \t]*\[[^\[\]\n]*\][ \t]*(?:\r?\n|$)/u;
var QUOTED = /“[^”]+”|«[^»]+»|"[^"\n]+"|‘[^’]+’|(?<![\p{L}\p{N}])'[^'\n]+'(?![\p{L}\p{N}])/gu;
var BRACKETED = /\([^()\n]*\)/gu;
var countWords = (s) => wordsOf(s).length;
function longPieceParts(text, { maxWords = LONG_PIECE_WORDS, short = [], minBeforeColon = MIN_BEFORE_COLON } = {}) {
  const long = countWords(text) > maxWords;
  if (!long && !short.length) return null;
  const use = (kind) => long || short.includes(kind);
  const code = [...text.matchAll(/(`+)[^`]*?\1/gu)].map((m) => [m.index, m.index + m[0].length]);
  const inCode = (a, b) => code.some(([x, y]) => a < y && x < b);
  const found = [];
  for (const [re, kind] of [[QUOTED, "quote"], [BRACKETED, "paren"]]) {
    if (!use(kind)) continue;
    for (const m of text.matchAll(re)) {
      const outer = [m.index, m.index + m[0].length], start2 = outer[0] + 1, end = outer[1] - 1;
      if (inCode(...outer) || countWords(text.slice(start2, end)) < MIN_PASSAGE_WORDS) continue;
      found.push({ start: start2, end, outer, kind });
    }
  }
  found.sort((a, b) => a.outer[0] - b.outer[0]);
  let passages = [];
  for (const p of found) if (!passages.some((q) => p.outer[0] < q.outer[1] && q.outer[0] < p.outer[1])) passages.push(p);
  const inPassage = (at2) => passages.some((p) => p.outer[0] <= at2 && at2 < p.outer[1]);
  const cuts = /* @__PURE__ */ new Set();
  for (const m of text.matchAll(/:[ \t]+(?=\S)|[ \t]*\r?\n\s*/gu)) {
    if (inPassage(m.index) || inCode(m.index, m.index + 1)) continue;
    const at2 = m.index + m[0].length;
    if (m[0][0] === ":") {
      if (!use("colon")) continue;
      const lineStart = text.lastIndexOf("\n", m.index) + 1;
      const before4 = text.slice(lineStart, m.index).replace(/["“”'‘’«»(][^"“”'‘’«»()]*["“”'‘’«»)]/gu, " ");
      if (countWords(before4) < minBeforeColon) continue;
    } else if (!long && !(short.includes("line") && BRACKET_LINE.test(text.slice(at2)) && text.slice(0, m.index).trim())) continue;
    cuts.add(at2);
  }
  const bounds = [0, ...[...cuts].sort((a, b) => a - b), text.length];
  for (; ; ) {
    const empty = [];
    for (let i = 0; i + 1 < bounds.length; i++) {
      const [a, b] = [bounds[i], bounds[i + 1]];
      const inside = passages.filter((p) => p.outer[0] >= a && p.outer[1] <= b);
      if (!inside.length) continue;
      let rest = text.slice(a, b);
      for (const p of [...inside].reverse()) rest = rest.slice(0, p.outer[0] - a) + " " + rest.slice(p.outer[1] - a);
      if (countWords(rest) < 2) empty.push(...inside);
    }
    if (!empty.length) break;
    passages = passages.filter((p) => !empty.includes(p));
  }
  const hosts = [];
  for (let i = 0; i + 1 < bounds.length; i++) {
    const [a, b] = [bounds[i], bounds[i + 1]];
    const inside = passages.filter((p) => p.outer[0] >= a && p.outer[1] <= b);
    const spans = [], holes = [];
    let at2 = a;
    for (const p of inside) {
      spans.push([at2, p.outer[0]]);
      holes.push({ at: p.outer[0], passage: passages.indexOf(p) });
      at2 = p.outer[1];
    }
    spans.push([at2, b]);
    if (!spans.some(([x, y]) => countWords(text.slice(x, y)))) continue;
    for (const p of inside) p.host = hosts.length;
    hosts.push({ spans, holes });
  }
  if (passages.some((p) => p.host === void 0)) return null;
  if (hosts.length === 1 && !passages.length) return null;
  return { hosts, passages };
}
function hostReading(text, host, passages, textWords) {
  const chunks = [];
  let reading = "";
  const add2 = (piece, source) => {
    chunks.push([reading.length, source, piece.length]);
    reading += piece;
  };
  for (const [k, [a, b]] of host.spans.entries()) {
    add2(text.slice(a, b), a);
    const hole = host.holes[k];
    if (hole) {
      if (passages[hole.passage].kind === "quote") {
        add2(" ", -2);
        add2(PLACEHOLDER, -1);
        add2(" ", -2);
      } else add2(" ", -2);
    }
  }
  const byStart = new Map(textWords.map((w, i) => [w.start, i]));
  const map = [];
  for (const w of wordsOf(reading)) {
    const chunk = chunks.findLast(([s]) => s <= w.start);
    if (!chunk || w.end > chunk[0] + chunk[2]) return null;
    if (chunk[1] === -1) {
      map.push(-1);
      continue;
    }
    if (chunk[1] < 0) return null;
    const index = byStart.get(chunk[1] + w.start - chunk[0]);
    if (index === void 0 || textWords[index].text !== w.text) return null;
    map.push(index);
  }
  return { reading: reading.trim() ? reading : "", map };
}
function wiresOf(reading, sop, map, prefix) {
  const check = validateSyntax(reading, sop);
  if (!check.valid) return null;
  const placements = [...check.placements];
  const wires = parseCircuit(sop).map((w) => ({ id: prefix + w.id, type: w.type, slots: [] }));
  const placeholders = [];
  for (const [k, w] of parseCircuit(sop).entries()) {
    for (const [key, raw] of w.slots) {
      const slot = schema[w.type][key];
      if (slot.kind === "string") {
        const { first: first2, last } = placements.shift();
        const runs = [];
        for (let r = first2; r <= last; r++) {
          const index = map[r];
          if (index === -1) {
            placeholders.push({ wire: wires[k], key, at: r });
            continue;
          }
          if (runs.length && runs.at(-1)[1] === index - 1 && map[r - 1] !== -1) runs.at(-1)[1] = index;
          else runs.push([index, index]);
        }
        if (runs.length > 1 && !slot.many) return null;
        for (const span of runs) wires[k].slots.push({ key, span });
      } else if (slot.kind === "ref") wires[k].slots.push({ key, ref: prefix + raw.slice(1) });
      else wires[k].slots.push({ key, value: raw });
    }
  }
  placeholders.sort((a, b) => a.at - b.at);
  return { wires, placeholders };
}
var hasKey = (wire, key) => wire.slots.some((s) => s.key === key);
function complete(wire) {
  if (wire.type === "syntax.nominal") return hasKey(wire, "head");
  if (wire.type === "syntax.clause") {
    const form = wire.slots.find((s) => s.key === "form")?.value;
    return form === "fragment" ? !hasKey(wire, "verb") : hasKey(wire, "verb");
  }
  return true;
}
function topOf(wires) {
  const referred = new Set(wires.flatMap((w) => w.slots.filter((s) => s.ref).map((s) => s.ref)));
  const clauses = wires.filter((w) => w.type === "syntax.clause");
  const roots = wires.filter((w) => !referred.has(w.id) && w.type !== "syntax.relation" && w.type !== "syntax.nominal");
  if (clauses.length === 1 && roots.length === 1 && roots[0] === clauses[0]) {
    const c = clauses[0];
    const others = c.slots.filter((s) => s.key !== "form");
    if (c.slots.find((s) => s.key === "form")?.value === "fragment" && others.length === 1 && others[0].key === "complement") {
      return { top: wires.find((w) => w.id === others[0].ref), drop: c };
    }
  }
  return { top: roots[0] ?? clauses[0] ?? wires[0], drop: null };
}
var relationCount = 0;
var relation = (from, to) => ({ id: "cut_r" + ++relationCount, type: "syntax.relation", slots: [{ key: "from", ref: from }, { key: "to", ref: to }] });
async function analyseLong(engine, text, options = {}) {
  const parts2 = longPieceParts(text, options);
  if (!parts2) return null;
  const textWords = wordsOf(text);
  const read = async (reading) => {
    const { analyses = [] } = await engine.analyse(reading);
    return analyses.find((a) => validateSyntax(reading, a.sop).valid)?.sop ?? null;
  };
  relationCount = 0;
  const all = [], extra = [], hostWires = [];
  const passageTops = [];
  for (const [k, p] of parts2.passages.entries()) {
    const reading = text.slice(p.start, p.end);
    const map = wordsOf(reading).map((w) => textWords.findIndex((t) => t.start === p.start + w.start));
    if (map.some((i) => i < 0)) return null;
    const sop = await read(reading);
    if (!sop) return null;
    const part = wiresOf(reading, sop, map, `q${k}_`);
    if (!part) return null;
    const { top, drop: drop3 } = topOf(part.wires);
    passageTops.push(top);
    all.push(...part.wires.filter((w) => w !== drop3));
  }
  for (const [k, host] of parts2.hosts.entries()) {
    const r = hostReading(text, host, parts2.passages, textWords);
    if (!r) return null;
    if (!r.map.length) return null;
    const sop = await read(r.reading);
    if (!sop) return null;
    const part = wiresOf(r.reading, sop, r.map, `h${k}_`);
    if (!part) return null;
    const quotes2 = host.holes.filter((h) => parts2.passages[h.passage].kind === "quote");
    if (part.placeholders.length !== quotes2.length) return null;
    let wires = part.wires;
    for (const [j, hole] of quotes2.entries()) {
      const { wire } = part.placeholders[j], top = passageTops[hole.passage];
      if (complete(wire)) {
        if (wire.type === "syntax.relation") return null;
        extra.push(relation(wire.id, top.id));
        continue;
      }
      if (wire.type !== "syntax.nominal" || wire.slots.some((s) => s.span)) return null;
      for (const w of wires) {
        for (const s of [...w.slots]) {
          if (s.ref !== wire.id) continue;
          if (w.type === "syntax.relation") s.ref = top.id;
          else if (w.type === "syntax.clause" && (s.key === "subject" || s.key === "complement")) {
            if (top.type === "syntax.nominal" || top.type === "syntax.coordination") s.ref = top.id;
            else {
              w.slots.splice(w.slots.indexOf(s), 1);
              extra.push(relation(w.id, top.id));
            }
          } else if (w.type === "syntax.coordination") {
            const kinds2 = new Set(w.slots.filter((c) => c.ref && c.ref !== wire.id).map((c) => wires.find((x) => x.id === c.ref)?.type));
            if (kinds2.size === 1 && kinds2.has(top.type)) s.ref = top.id;
            else return null;
          } else return null;
        }
      }
      wires = wires.filter((w) => w !== wire);
    }
    hostWires.push(wires);
    all.push(...wires);
  }
  for (const [k, p] of parts2.passages.entries()) {
    if (p.kind !== "paren") continue;
    const before4 = textWords.findLastIndex((w) => w.end <= p.outer[0]);
    const wires = hostWires[p.host];
    let anchor = before4 < 0 ? null : wires.find((w) => w.slots.some((s) => s.span && s.span[0] <= before4 && before4 <= s.span[1]));
    if (!anchor || anchor.type === "syntax.relation") anchor = topOf(wires).top;
    if (!anchor || anchor.type === "syntax.relation") return null;
    extra.push(relation(anchor.id, passageTops[k].id));
  }
  try {
    const sop = writeCircuit(text, [...all, ...extra]);
    return validateSyntax(text, sop).valid ? sop : null;
  } catch {
    return null;
  }
}

// lib/segmented-reader.mjs
await init_syntax();
var longCuts = (engine) => engine.cutLongPieces === true && define_process_env_default.SOP_NLU_LONG_CUTS !== "0";
function cutOptions(engine) {
  const env = define_process_env_default.SOP_NLU_SHORT_CUTS;
  const declared = engine.cutShortPieces === true ? SHORT_CUTS : Array.isArray(engine.cutShortPieces) ? engine.cutShortPieces : [];
  const short = env === "0" ? [] : env ? env.split(",").map((s) => s.trim()).filter((k) => SHORT_CUTS.includes(k)) : declared;
  return { short };
}
function concatCircuits(parts2) {
  let next = 0;
  const lines = [];
  for (const part of parts2) {
    if (!part.sop) continue;
    const wires = parseCircuit(part.sop);
    const name = new Map(wires.map((w) => [w.id, "w" + ++next]));
    for (const w of wires) {
      const slots = w.slots.map(([k, raw]) => `${k}=${raw.startsWith("$") ? "$" + (name.get(raw.slice(1)) ?? raw.slice(1)) : raw}`);
      lines.push([`@${name.get(w.id)} ${w.type}`, ...slots].join(" "));
    }
  }
  return lines.join("\n");
}
function literalCircuit(text) {
  return "@f syntax.clause form=fragment complement=$n\n@n syntax.nominal head=" + JSON.stringify(text.trim());
}
function markItem(prefix, sop) {
  const tokens = wordsOf(prefix);
  if (!tokens.length) return sop;
  const wires = parseCircuit(sop);
  const ids = new Set(wires.map((w) => w.id));
  const fresh = (base) => {
    while (ids.has(base)) base += "_";
    return base;
  };
  const label2 = fresh("label"), relation3 = fresh("layout");
  const embedded = new Set(wires.filter((w) => w.type === "syntax.relation").flatMap((w) => w.slots.filter(([k]) => k === "to").map(([, v]) => v.slice(1))));
  const clauses = wires.filter((w) => w.type === "syntax.clause");
  const first2 = clauses.find((w) => !embedded.has(w.id)) ?? clauses[0];
  const surface = prefix.slice(tokens[0].start, tokens.at(-1).end);
  return "@" + label2 + " syntax.nominal head=" + JSON.stringify(surface) + "\n" + sop + "\n@" + relation3 + " syntax.relation from=$" + first2.id + " to=$" + label2;
}
var LABEL_PART = /^\s*\(?(?:\d{1,2}|\p{L})[.)]\s*$/u;
async function analyseSegments(engine, text, budget) {
  const { segments: cut } = readerInput(text, { segments: true });
  const segments = [];
  for (let i = 0; i < cut.length; i++) {
    const s = cut[i], next = cut[i + 1];
    if (next && !s.literal && !next.literal && LABEL_PART.test(text.slice(s.start, s.end)) && !/[\r\n]/u.test(text.slice(s.end, next.body))) {
      segments.push({ ...next, start: s.start });
      i++;
    } else segments.push(s);
  }
  if (!segments.length || segments.length === 1 && segments[0].body === segments[0].start && !segments[0].literal) {
    const sop = longCuts(engine) ? await analyseLong(engine, text, cutOptions(engine)) : null;
    return sop ? { analyses: [{ sop }], longCut: true } : engine.analyse(text);
  }
  const options = [];
  let longCut = false;
  for (const { start: start2, body, end, literal } of segments) {
    const content = text.slice(body, end).trim(), prefix = text.slice(start2, body);
    const long = !literal && longCuts(engine) ? await analyseLong(engine, content, cutOptions(engine)) : null;
    if (long) longCut = true;
    const candidates = literal ? [{ sop: literalCircuit(content) }] : long ? [{ sop: long }] : (await engine.analyse(content)).analyses ?? [];
    const readings = candidates.filter((c) => validateSyntax(content, c.sop).valid).map((c) => ({ sop: markItem(prefix, c.sop) }));
    if (!readings.length) return engine.analyse(text);
    options.push(readings);
  }
  const first2 = options.map((o) => o[0]), analyses = [], seen = /* @__PURE__ */ new Set();
  const add2 = (parts2) => {
    const sop = concatCircuits(parts2), core2 = coreOf(text, sop);
    if (core2 !== null && !seen.has(core2)) {
      analyses.push({ sop });
      seen.add(core2);
    }
  };
  add2(first2);
  for (let rank2 = 1; rank2 < budget && analyses.length < budget; rank2++) {
    for (let i = 0; i < options.length && analyses.length < budget; i++) {
      if (options[i][rank2]) add2(first2.with(i, options[i][rank2]));
    }
  }
  return analyses.length ? { analyses, ...longCut ? { longCut } : {} } : engine.analyse(text);
}

// lib/source-order.mjs
init_define_process_env();
await init_syntax();

// lib/literal-spans.mjs
init_define_process_env();
await init_syntax();
var quotes = /“[^”\n]+”|«[^»\n]+»|"(?:\\.|[^"\\\n])+"|‘(?:[^’\n]|’(?=[\p{L}\p{N}]))+’|(?<![\p{L}\p{N}])'(?:[^'\n]|'(?=[\p{L}\p{N}]))+'(?![\p{L}\p{N}])/gu;
var compound = /[\p{L}\p{M}\p{N}_]+(?:[-‐‑][\p{L}\p{M}\p{N}_]+)+/gu;
function literalSpans(text, words = wordsOf(text)) {
  const spans = [];
  function add2(kind, start2, end) {
    const first2 = words.findIndex((w) => w.start >= start2);
    if (first2 < 0 || words[first2].end > end || first2 && words[first2 - 1].end > start2) return;
    let last = first2;
    while (last + 1 < words.length && words[last + 1].end <= end) last++;
    if (words[last + 1]?.start < end) return;
    if (kind === "compound" && (words[first2].start !== start2 || words[last].end !== end)) return;
    spans.push({ kind, start: start2, end, first: first2, last, text: text.slice(start2, end) });
  }
  for (const match of text.matchAll(quotes)) add2("quote", match.index + 1, match.index + match[0].length - 1);
  const quoted = spans.slice();
  for (const match of text.matchAll(compound)) {
    const start2 = match.index, end = start2 + match[0].length;
    if (!quoted.some((q) => q.start < end && start2 < q.end)) add2("compound", start2, end);
  }
  return spans.sort((a, b) => a.start - b.start);
}
function preserveLiterals(text, candidate) {
  if (!candidate.check.valid) return candidate;
  const words = wordsOf(text);
  const spans = literalSpans(text, words);
  if (!spans.length) return candidate;
  const wires = parseCircuit(candidate.sop);
  const owners = [];
  let i = 0;
  for (const wire of wires) for (const slot of wire.slots) {
    if (!slot[1].startsWith('"')) continue;
    const placement = candidate.check.placements[i++];
    const owner = { wire, slot, first: placement.first, last: placement.last };
    for (let p = owner.first; p <= owner.last; p++) owners[p] = owner;
  }
  for (const { first: first2, last } of spans) {
    const wire = owners[first2].wire;
    if (wire.type !== "syntax.nominal" || owners[last].wire !== wire) continue;
    for (let j = first2 + 1; j < last; j++) {
      const a = owners[j];
      if (a.wire === wire || a.first !== a.last) continue;
      const matches = owners.filter((b2, k) => (k < first2 || k > last) && b2.wire === wire && b2.first === b2.last && b2.slot[1] === a.slot[1] && words[k].text === words[j].text && !spans.some((s) => s.first <= k && k <= s.last));
      if (matches.length !== 1) continue;
      const b = matches[0];
      owners[b.first] = { ...a, first: b.first, last: b.last };
      owners[j] = { ...b, first: j, last: j };
    }
  }
  const literals = [];
  let changed = false;
  for (const span of spans) {
    const pieces = [...new Set(owners.slice(span.first, span.last + 1))];
    const ids = [...new Set(pieces.map((p) => p.wire.id))];
    literals.push({ ...span, wires: ids });
    if (ids.length !== 1 || pieces[0].first !== span.first || pieces.at(-1).last !== span.last) continue;
    const { wire } = pieces[0];
    if (wire.type !== "syntax.nominal") continue;
    const keep = pieces.find((p) => p.slot[0] === "head") ?? pieces[0];
    if (pieces.length === 1 && JSON.parse(keep.slot[1]) === span.text) continue;
    const remove = new Set(pieces.filter((p) => p !== keep).map((p) => p.slot));
    wire.slots = wire.slots.filter((s) => !remove.has(s));
    keep.slot[1] = JSON.stringify(span.text);
    changed = true;
  }
  if (changed) {
    const sop = wires.map((w) => ["@" + w.id, w.type, ...w.slots.map(([k, v]) => k + "=" + v)].join(" ")).join("\n");
    const check = validateSyntax(text, sop);
    const aligned = check.valid && check.placements.every((p) => {
      for (let j = p.first; j <= p.last; j++) if (owners[j].wire.id !== p.wire) return false;
      return true;
    });
    if (aligned) return { ...candidate, sop, check, literals };
  }
  return { ...candidate, literals };
}

// lib/source-order.mjs
function operatorSpan(text, words, first2, last) {
  let { start: start2 } = words[first2], { end } = words[last];
  if (first2 === last) {
    if (words[first2].text === ">" && text[start2 - 1] === "-" && start2 > (words[first2 - 1]?.end ?? 0)) start2--;
    if (words[first2].text === "<" && text[end] === "-" && end < (words[last + 1]?.start ?? text.length)) end++;
  }
  return { start: start2, end };
}
function sourceOrder(text, candidate) {
  if (!candidate?.check?.valid) throw Error("Source order requires a validated reading");
  const words = wordsOf(text);
  const owners = Array(words.length);
  for (const slot of candidate.check.placements) {
    for (let i = slot.first; i <= slot.last; i++) {
      if (owners[i]) throw Error("Overlapping placements");
      owners[i] = slot;
    }
  }
  const protectedAt = new Map(literalSpans(text, words).map((x) => [x.first, x]));
  const symbol = (i) => /^[\p{Sm}\u2190-\u21ff]+$/u.test(words[i].text);
  const gap2 = (i) => i === 0 ? "" : text.slice(words[i - 1].end, words[i].start);
  const line = (i) => /[\r\n]/u.test(gap2(i));
  const parts2 = [];
  for (let first2 = 0; first2 < words.length; ) {
    const literal = protectedAt.get(first2);
    const operator = !literal && symbol(first2);
    let last = literal?.last ?? first2;
    if (!literal) {
      while (last + 1 < words.length && !protectedAt.has(last + 1) && owners[last + 1] === owners[first2] && symbol(last + 1) === operator && (operator ? gap2(last + 1) === "" : !gap2(last + 1).trim() && !line(last + 1))) last++;
    }
    const wires = [...new Set(owners.slice(first2, last + 1).map((o) => o.wire))];
    const { start: start2, end } = operator ? operatorSpan(text, words, first2, last) : { start: words[first2].start, end: words[last].end };
    const value = literal?.text ?? text.slice(start2, end);
    const boundary = !!(parts2.length && (gap2(first2).trim() || line(first2) || operator || parts2.at(-1).symbol));
    parts2.push({
      value,
      first: first2,
      last,
      wires,
      ...operator ? { symbol: true } : {},
      ...boundary ? { boundary: true } : {},
      ...literal ? { literal: literal.kind } : {}
    });
    first2 = last + 1;
  }
  return parts2;
}

// lib/reader.mjs
await init_syntax();
async function openReader({ strategy, schemaPaths, includeSourceOrder = false, ...configuration }, budget) {
  if (strategy.schema === "syntax") {
    const engine2 = await strategy.open(configuration);
    return {
      async propose(text) {
        if (typeof text !== "string" || !text.trim()) return { engine: strategy.name, schema: "syntax", text: typeof text === "string" ? text : null, candidates: [], rejected: [], error: "Expected a nonempty text string." };
        const result = await analyseSegments(engine2, text, Math.min(engine2.maxReadings ?? 1, budget));
        const hints = engine2.takeHints?.() ?? [];
        const checked = (result.analyses ?? []).slice(0, engine2.maxReadings ?? 1).map((candidate) => ({ ...candidate, check: validateSyntax(text, candidate.sop) }));
        const candidates = checked.filter((candidate) => candidate.check.valid).slice(0, budget).map((candidate) => preserveLiterals(text, candidate));
        if (includeSourceOrder) for (const candidate of candidates) candidate.sourceOrder = sourceOrder(text, candidate);
        return {
          engine: strategy.name,
          schema: "syntax",
          text,
          candidates,
          candidateCount: candidates.length,
          rejected: checked.filter((candidate) => !candidate.check.valid),
          error: candidates.length ? null : result.error ?? (checked.length ? "The circuit failed the syntax check." : "The strategy returned no circuit."),
          ...hints.length ? { hints } : {}
        };
      },
      close: () => engine2.close?.()
    };
  }
  const validate = configuration.validate;
  const engine = await strategy.open(configuration);
  return {
    async propose(text) {
      if (typeof text !== "string" || !text.trim()) {
        return {
          engine: strategy.name,
          text: typeof text === "string" ? text : null,
          candidates: [],
          unresolved: [],
          error: "Expected a nonempty text string."
        };
      }
      const result = engine.analyse ? await engine.analyse(text) : await engine.propose(text);
      if (!Array.isArray(result.analyses)) {
        if (!Array.isArray(result.candidates) || result.candidates.length <= budget) return result;
        const candidates2 = result.candidates.slice(0, budget);
        return {
          ...result,
          candidates: candidates2,
          ..."candidateCount" in result && { candidateCount: candidates2.length },
          ..."multipleInterpretations" in result && { multipleInterpretations: candidates2.length > 1 }
        };
      }
      const { analyses, analysisDiagnostics, engine: name, ...prior } = result;
      const checked = analyses.map((candidate) => validate ? { ...candidate, check: validate(text, candidate.sop) } : candidate);
      const candidates = checked.filter((candidate) => candidate.check?.valid !== false).slice(0, budget);
      const rejected = checked.filter((candidate) => candidate.check?.valid === false);
      return {
        engine: name ?? strategy.name,
        text,
        candidates,
        candidateCount: candidates.length,
        multipleInterpretations: candidates.length > 1,
        rejected,
        analysisDiagnostics,
        error: candidates.length ? null : analysisDiagnostics?.error ?? prior.error ?? null,
        ...prior.candidates ? { legacy: prior } : {}
      };
    },
    close: () => engine.close()
  };
}
async function createReader({ maxReadings = 1, ...options }) {
  if (maxReadings !== 1 && maxReadings !== 2) throw RangeError("maxReadings must be 1 or 2.");
  const defaultBudget = options.strategy.schema === "syntax" ? options.strategy.defaultReadings ?? 1 : maxReadings;
  const budget = Number(options.readings ?? defaultBudget);
  if (![1, 2, 3].includes(budget)) throw RangeError("readings must be 1, 2 or 3.");
  return openReader(options, budget);
}

// lib/compare-alternatives.mjs
init_define_process_env();
function compareAlternatives(references, proposals) {
  const distinct = (circuits) => new Set(circuits.map((circuit) => circuit.replace(/\r\n?/g, "\n").trim()).filter(Boolean));
  const expected = distinct(references);
  const actual = distinct(proposals);
  const matched = [...expected].filter((circuit) => actual.has(circuit)).length;
  return {
    references: expected.size,
    proposals: actual.size,
    matched,
    missing: expected.size - matched,
    unlisted: actual.size - matched
  };
}

// portableLib/index.mjs
await init_schema();
await init_syntax();

// lib/words/index.mjs
var words_exports = {};
__export(words_exports, {
  auxiliaryOf: () => auxiliaryOf,
  baseForms: () => baseForms,
  classesOf: () => classesOf,
  detailOf: () => detailOf,
  formAmong: () => formAmong,
  isFormOf: () => isFormOf,
  isOf: () => isOf,
  looksPlural: () => looksPlural,
  numberOf: () => numberOf,
  wordDetail: () => wordDetail
});
init_define_process_env();

// lib/words/english.mjs
init_define_process_env();
var classes = {
  article: ["a", "an", "the"],
  demonstrative: ["this", "that", "these", "those"],
  possessive: ["my", "your", "his", "her", "its", "our", "their", "mine", "yours", "hers", "ours", "theirs", "whose"],
  // How many of a kind are meant.
  quantifier: [
    "all",
    "every",
    "each",
    "both",
    "any",
    "some",
    "no",
    "none",
    "several",
    "many",
    "few",
    "much",
    "most",
    "either",
    "neither",
    "whole",
    "entire",
    "enough",
    "half"
  ],
  // Words that stand where a noun could and name nothing by themselves.
  pronoun: [
    "i",
    "me",
    "myself",
    "we",
    "us",
    "ourselves",
    "you",
    "yourself",
    "yourselves",
    "he",
    "him",
    "himself",
    "she",
    "her",
    "herself",
    "it",
    "itself",
    "they",
    "them",
    "themselves",
    "one",
    "ones",
    "other",
    "others",
    "another",
    "same",
    "such",
    "rest"
  ],
  indefinite: [
    "something",
    "anything",
    "nothing",
    "everything",
    "someone",
    "somebody",
    "anyone",
    "anybody",
    "everyone",
    "everybody",
    "nobody"
  ],
  negation: ["not", "n't", "never", "no", "neither", "nor", "without"],
  interrogative: ["what", "which", "who", "whom", "whose", "where", "when", "why", "how"]
};
var auxiliaries = {
  be: ["be", "am", "is", "are", "was", "were", "been", "being", "'m", "'re", "'s"],
  have: ["have", "has", "had", "having", "'ve"],
  do: ["do", "does", "did", "doing", "done"]
};
var modals = ["will", "would", "shall", "should", "can", "could", "may", "might", "must", "ought", "'ll", "'d"];

// lib/words/english-forms.mjs
init_define_process_env();
var irregular = { "abode": [["abide", "verb"]], "adieux": [["adieu", "plural"]], "aircraft": [["aircraft", "plural"]], "analyses": [["analysis", "plural"]], "antennae": [["antenna", "plural"]], "anthraces": [["anthrax", "plural"]], "aortae": [["aorta", "plural"]], "appendices": [["appendix", "plural"]], "aquae": [["aqua", "plural"]], "aquaria": [["aquarium", "plural"]], "arisen": [["arise", "verb"]], "arose": [["arise", "verb"]], "asparaguses": [["asparagus", "plural"]], "ate": [["eat", "verb"]], "auditoria": [["auditorium", "plural"]], "aurae": [["aura", "plural"]], "aurorae": [["aurora", "plural"]], "awoke": [["awake", "verb"]], "awoken": [["awake", "verb"]], "axes": [["axe", "plural"], ["axis", "plural"]], "bade": [["bid", "verb"]], "banditti": [["bandit", "plural"]], "bani": [["ban", "plural"]], "banjoes": [["banjo", "plural"]], "barreled": [["barrel", "verb"]], "barreling": [["barrel", "verb"]], "bases": [["basis", "plural"]], "beaten": [["beat", "verb"]], "beaux": [["beau", "plural"]], "became": [["become", "verb"]], "been": [["be", "verb"]], "began": [["begin", "verb"]], "begun": [["begin", "verb"]], "beheld": [["behold", "verb"]], "bent": [["bend", "verb"]], "besought": [["beseech", "verb"]], "bidden": [["bid", "verb"]], "bimboes": [["bimbo", "plural"]], "binoculars": [["binoculars", "plural"]], "bison": [["bison", "plural"]], "bit": [["bite", "verb"]], "bitten": [["bite", "verb"]], "bled": [["bleed", "verb"]], "blest": [["bless", "verb"]], "blew": [["blow", "verb"]], "blown": [["blow", "verb"]], "bongoes": [["bongo", "plural"]], "bore": [["bear", "verb"]], "born": [["bear", "verb"]], "borne": [["bear", "verb"]], "bought": [["buy", "verb"]], "bound": [["bind", "verb"]], "bravoes": [["bravo", "plural"]], "bred": [["breed", "verb"]], "brethren": [["brother", "plural"]], "broke": [["break", "verb"]], "broken": [["break", "verb"]], "brothers-in-law": [["brother-in-law", "plural"]], "brought": [["bring", "verb"]], "buffaloes": [["buffalo", "plural"]], "built": [["build", "verb"]], "bureaux": [["bureau", "plural"]], "burnt": [["burn", "verb"]], "busses": [["bus", "plural"]], "cacti": [["cactus", "plural"]], "calculi": [["calculus", "plural"]], "calves": [["calf", "plural"]], "came": [["come", "verb"]], "camerae": [["camera", "plural"]], "canaled": [["canal", "verb"]], "canaling": [["canal", "verb"]], "canceled": [["cancel", "verb"]], "canceling": [["cancel", "verb"]], "cargoes": [["cargo", "plural"]], "caught": [["catch", "verb"]], "caves": [["cave", "plural"]], "channeled": [["channel", "verb"]], "channeling": [["channel", "verb"]], "chateaux": [["chateau", "plural"]], "children": [["child", "plural"]], "chillies": [["chilli", "plural"]], "chiseled": [["chisel", "verb"]], "chiseling": [["chisel", "verb"]], "chose": [["choose", "verb"]], "chosen": [["choose", "verb"]], "choux": [["chou", "plural"]], "chrysalides": [["chrysalis", "plural"]], "cicadae": [["cicada", "plural"]], "ciscoes": [["cisco", "plural"]], "clothes": [["clothes", "plural"]], "clung": [["cling", "verb"]], "colones": [["colon", "plural"]], "comae": [["coma", "plural"]], "commandoes": [["commando", "plural"]], "continua": [["continuum", "plural"]], "cookies": [["cookie", "plural"]], "corneae": [["cornea", "plural"]], "corpora": [["corpus", "plural"]], "cortices": [["cortex", "plural"]], "costae": [["costa", "plural"]], "counseled": [["counsel", "verb"]], "counseling": [["counsel", "verb"]], "court-martialed": [["court-martial", "verb"]], "court-martialing": [["court-martial", "verb"]], "crematoria": [["crematorium", "plural"]], "crept": [["creep", "verb"]], "crises": [["crisis", "plural"]], "cryings": [["cry", "plural"]], "curricula": [["curriculum", "plural"]], "cyclopes": [["cyclops", "plural"]], "daughters-in-law": [["daughter-in-law", "plural"]], "dealt": [["deal", "verb"]], "deer": [["deer", "plural"]], "diagnoses": [["diagnosis", "plural"]], "dialyses": [["dialysis", "plural"]], "did": [["do", "verb"]], "dies": [["die", "plural"]], "dingoes": [["dingo", "plural"]], "dodoes": [["dodo", "plural"]], "dominoes": [["domino", "plural"]], "done": [["do", "verb"]], "dove": [["dive", "verb"]], "doves": [["dove", "plural"]], "drank": [["drink", "verb"]], "drawn": [["draw", "verb"]], "dreamt": [["dream", "verb"]], "drew": [["draw", "verb"]], "driven": [["drive", "verb"]], "drove": [["drive", "verb"]], "drunk": [["drink", "verb"]], "dug": [["dig", "verb"]], "dui": [["duo", "plural"]], "dwelt": [["dwell", "verb"]], "eaten": [["eat", "verb"]], "echidnae": [["echidna", "plural"]], "echoes": [["echo", "plural"]], "elves": [["elf", "plural"]], "emphases": [["emphasis", "plural"]], "emus": [["emu", "plural"]], "equaled": [["equal", "verb"]], "equaling": [["equal", "verb"]], "fallen": [["fall", "verb"]], "fathers-in-law": [["father-in-law", "plural"]], "fatsoes": [["fatso", "plural"]], "fed": [["feed", "verb"]], "feet": [["foot", "plural"]], "fell": [["fall", "verb"]], "felt": [["feel", "verb"]], "fezzes": [["fez", "plural"]], "fiascoes": [["fiasco", "plural"]], "firemen": [["fireman", "plural"]], "fish": [["fish", "plural"]], "fishermen": [["fisherman", "plural"]], "flamingoes": [["flamingo", "plural"]], "fled": [["flee", "verb"]], "flew": [["fly", "verb"]], "florae": [["flora", "plural"]], "flown": [["fly", "verb"]], "flung": [["fling", "verb"]], "foci": [["focus", "plural"]], "fora": [["forum", "plural"]], "forbad": [["forbid", "verb"]], "forbade": [["forbid", "verb"]], "forbidden": [["forbid", "verb"]], "forceps": [["forceps", "plural"]], "foresaw": [["foresee", "verb"]], "foreseen": [["foresee", "verb"]], "forgave": [["forgive", "verb"]], "forgiven": [["forgive", "verb"]], "forgot": [["forget", "verb"]], "forgotten": [["forget", "verb"]], "formulae": [["formula", "plural"]], "forsaken": [["forsake", "verb"]], "forsook": [["forsake", "verb"]], "fought": [["fight", "verb"]], "found": [["find", "verb"]], "froze": [["freeze", "verb"]], "frozen": [["freeze", "verb"]], "fujis": [["fuji", "plural"]], "fungi": [["fungus", "plural"]], "funneled": [["funnel", "verb"]], "funneling": [["funnel", "verb"]], "gasses": [["gas", "plural"]], "gave": [["give", "verb"]], "gazeboes": [["gazebo", "plural"]], "geckoes": [["gecko", "plural"]], "geese": [["goose", "plural"]], "gemmae": [["gemma", "plural"]], "geneses": [["genesis", "plural"]], "genii": [["genius", "plural"]], "ghettoes": [["ghetto", "plural"]], "given": [["give", "verb"]], "gloves": [["glove", "plural"]], "goes": [["go", "plural"]], "goggles": [["goggles", "plural"]], "gone": [["go", "verb"]], "got": [["get", "verb"]], "gotten": [["get", "verb"]], "graffitis": [["graffiti", "plural"]], "grandchildren": [["grandchild", "plural"]], "graveled": [["gravel", "verb"]], "graveling": [["gravel", "verb"]], "graves": [["grave", "plural"]], "grew": [["grow", "verb"]], "grottoes": [["grotto", "plural"]], "ground": [["grind", "verb"]], "grown": [["grow", "verb"]], "had": [["have", "verb"]], "haloes": [["halo", "plural"]], "halves": [["half", "plural"]], "has": [["have", "verb"]], "heard": [["hear", "verb"]], "held": [["hold", "verb"]], "herniae": [["hernia", "plural"]], "heroes": [["hero", "plural"]], "hid": [["hide", "verb"]], "hidden": [["hide", "verb"]], "hippopotami": [["hippopotamus", "plural"]], "hippopotamuses": [["hippopotamus", "plural"]], "hives": [["hive", "plural"]], "hoboes": [["hobo", "plural"]], "hooves": [["hoof", "plural"]], "housewives": [["housewife", "plural"]], "hove": [["heave", "verb"]], "hung": [["hang", "verb"]], "hydrae": [["hydra", "plural"]], "hypnoses": [["hypnosis", "plural"]], "hypotheses": [["hypothesis", "plural"]], "ibices": [["ibex", "plural"]], "ibises": [["ibis", "plural"]], "indices": [["index", "plural"]], "initialed": [["initial", "verb"]], "initialing": [["initial", "verb"]], "irides": [["iris", "plural"]], "irises": [["iris", "plural"]], "is": [["be", "verb"]], "jeweled": [["jewel", "verb"]], "jeweling": [["jewel", "verb"]], "kenneled": [["kennel", "verb"]], "kenneling": [["kennel", "verb"]], "kept": [["keep", "verb"]], "knelt": [["kneel", "verb"]], "knew": [["know", "verb"]], "knickers": [["knickers", "plural"]], "knives": [["knife", "plural"]], "known": [["know", "verb"]], "labeled": [["label", "verb"]], "labeling": [["label", "verb"]], "lacrosses": [["lacrosse", "plural"]], "laid": [["lay", "verb"]], "lain": [["lie", "verb"]], "latices": [["latex", "plural"]], "lay": [["lie", "verb"]], "leant": [["lean", "verb"]], "leapt": [["leap", "verb"]], "learnt": [["learn", "verb"]], "leaves": [["leaf", "plural"]], "led": [["lead", "verb"]], "left": [["leave", "verb"]], "lenses": [["lens", "plural"]], "lent": [["lend", "verb"]], "leveled": [["level", "verb"]], "leveling": [["level", "verb"]], "lice": [["louse", "plural"]], "lieder": [["lied", "plural"]], "lire": [["lira", "plural"]], "lit": [["light", "verb"]], "litai": [["lit", "plural"]], "lives": [["life", "plural"]], "loaves": [["loaf", "plural"]], "locomotives": [["locomotive", "plural"]], "lost": [["lose", "verb"]], "lotuses": [["lotus", "plural"]], "macaronies": [["macaroni", "plural"]], "macaronis": [["macaroni", "plural"]], "made": [["make", "verb"]], "maestri": [["maestro", "plural"]], "magmata": [["magma", "plural"]], "magpies": [["magpie", "plural"]], "mammae": [["mamma", "plural"]], "mangoes": [["mango", "plural"]], "manifestoes": [["manifesto", "plural"]], "mantes": [["mantis", "plural"]], "mantises": [["mantis", "plural"]], "marceled": [["marcel", "verb"]], "marceling": [["marcel", "verb"]], "marshaled": [["marshal", "verb"]], "marshaling": [["marshal", "verb"]], "marveled": [["marvel", "verb"]], "marveling": [["marvel", "verb"]], "matrices": [["matrix", "plural"]], "mausolea": [["mausoleum", "plural"]], "maxima": [["maximum", "plural"]], "meant": [["mean", "verb"]], "media": [["medium", "plural"]], "medusae": [["medusa", "plural"]], "mementoes": [["memento", "plural"]], "men": [["man", "plural"]], "menus": [["menu", "plural"]], "mesdames": [["madame", "plural"]], "mesdemoiselles": [["mademoiselle", "plural"]], "met": [["meet", "verb"]], "metaled": [["metal", "verb"]], "metaling": [["metal", "verb"]], "mice": [["mouse", "plural"]], "microwaves": [["microwave", "plural"]], "midwives": [["midwife", "plural"]], "millennia": [["millennium", "plural"]], "minae": [["mina", "plural"]], "minima": [["minimum", "plural"]], "mistaken": [["mistake", "verb"]], "mistook": [["mistake", "verb"]], "misunderstood": [["misunderstand", "verb"]], "mitzvoth": [["mitzvah", "plural"]], "modeled": [["model", "verb"]], "modeling": [["model", "verb"]], "momenta": [["momentum", "plural"]], "moose": [["moose", "plural"]], "mosquitoes": [["mosquito", "plural"]], "mothers-in-law": [["mother-in-law", "plural"]], "mottoes": [["motto", "plural"]], "mown": [["mow", "verb"]], "mueslis": [["muesli", "plural"]], "nautili": [["nautilus", "plural"]], "nebulae": [["nebula", "plural"]], "neckties": [["necktie", "plural"]], "nemeses": [["nemesis", "plural"]], "nickeled": [["nickel", "verb"]], "nickeling": [["nickel", "verb"]], "noes": [["no", "plural"]], "novae": [["nova", "plural"]], "nuclei": [["nucleus", "plural"]], "oases": [["oasis", "plural"]], "octopi": [["octopus", "plural"]], "okapis": [["okapi", "plural"]], "olives": [["olive", "plural"]], "ora": [["os", "plural"]], "outran": [["outrun", "verb"]], "overcame": [["overcome", "verb"]], "overdid": [["overdo", "verb"]], "overdone": [["overdo", "verb"]], "overheard": [["overhear", "verb"]], "overran": [["overrun", "verb"]], "overridden": [["override", "verb"]], "overrode": [["override", "verb"]], "oversaw": [["oversee", "verb"]], "overseen": [["oversee", "verb"]], "overtaken": [["overtake", "verb"]], "overthrew": [["overthrow", "verb"]], "overthrown": [["overthrow", "verb"]], "overtook": [["overtake", "verb"]], "oxen": [["ox", "plural"]], "paid": [["pay", "verb"]], "paneled": [["panel", "verb"]], "paneling": [["panel", "verb"]], "paralleled": [["parallel", "verb"]], "paralleling": [["parallel", "verb"]], "paralyses": [["paralysis", "plural"]], "parceled": [["parcel", "verb"]], "parceling": [["parcel", "verb"]], "pease": [["pea", "plural"]], "pedaled": [["pedal", "verb"]], "pedaling": [["pedal", "verb"]], "pelves": [["pelvis", "plural"]], "pence": [["penny", "plural"]], "penes": [["penis", "plural"]], "people": [["person", "plural"]], "personae": [["persona", "plural"]], "phenomena": [["phenomenon", "plural"]], "pies": [["pie", "plural"]], "plateaus": [["plateau", "plural"]], "plateaux": [["plateau", "plural"]], "pled": [["plead", "verb"]], "pliers": [["pliers", "plural"]], "podia": [["podium", "plural"]], "policemen": [["policeman", "plural"]], "postmen": [["postman", "plural"]], "potatoes": [["potato", "plural"]], "primi": [["primo", "plural"]], "prognoses": [["prognosis", "plural"]], "proven": [["prove", "verb"]], "psychoses": [["psychosis", "plural"]], "quanta": [["quantum", "plural"]], "quarreled": [["quarrel", "verb"]], "quarreling": [["quarrel", "verb"]], "quizzes": [["quiz", "plural"]], "radii": [["radius", "plural"]], "ran": [["run", "verb"]], "rang": [["ring", "verb"]], "raviolis": [["ravioli", "plural"]], "reales": [["real", "plural"]], "rebuilt": [["rebuild", "verb"]], "redid": [["redo", "verb"]], "redone": [["redo", "verb"]], "remade": [["remake", "verb"]], "repaid": [["repay", "verb"]], "rethought": [["rethink", "verb"]], "retinae": [["retina", "plural"]], "rewound": [["rewind", "verb"]], "rewritten": [["rewrite", "verb"]], "rewrote": [["rewrite", "verb"]], "rhinoceroses": [["rhinoceros", "plural"]], "rhombi": [["rhombus", "plural"]], "ridden": [["ride", "verb"]], "risen": [["rise", "verb"]], "rivaled": [["rival", "verb"]], "rivaling": [["rival", "verb"]], "rode": [["ride", "verb"]], "rose": [["rise", "verb"]], "rung": [["ring", "verb"]], "said": [["say", "verb"]], "salmon": [["salmon", "plural"]], "sang": [["sing", "verb"]], "sanitaria": [["sanitarium", "plural"]], "sank": [["sink", "verb"]], "sarcophagi": [["sarcophagus", "plural"]], "saris": [["sari", "plural"]], "sat": [["sit", "verb"]], "saw": [["see", "verb"]], "sawn": [["saw", "verb"]], "scarves": [["scarf", "plural"]], "schnapps": [["schnapps", "plural"]], "scissors": [["scissors", "plural"]], "seen": [["see", "verb"]], "selves": [["self", "plural"]], "sent": [["send", "verb"]], "senti": [["sent", "plural"]], "sera": [["serum", "plural"]], "series": [["series", "plural"]], "sewn": [["sew", "verb"]], "shaken": [["shake", "verb"]], "shaven": [["shave", "verb"]], "sheaves": [["sheaf", "plural"]], "sheep": [["sheep", "plural"]], "shelves": [["shelf", "plural"]], "shod": [["shoe", "verb"]], "shone": [["shine", "verb"]], "shook": [["shake", "verb"]], "shot": [["shoot", "verb"]], "shoveled": [["shovel", "verb"]], "shoveling": [["shovel", "verb"]], "shown": [["show", "verb"]], "shrank": [["shrink", "verb"]], "shrunk": [["shrink", "verb"]], "shrunken": [["shrink", "verb"]], "signaled": [["signal", "verb"]], "signaling": [["signal", "verb"]], "silvae": [["silva", "plural"]], "sisters-in-law": [["sister-in-law", "plural"]], "slain": [["slay", "verb"]], "slept": [["sleep", "verb"]], "slew": [["slay", "verb"]], "slid": [["slide", "verb"]], "slung": [["sling", "verb"]], "smelt": [["smell", "verb"]], "snowmen": [["snowman", "plural"]], "snuck": [["sneak", "verb"]], "sold": [["sell", "verb"]], "soli": [["solo", "plural"]], "sons-in-law": [["son-in-law", "plural"]], "soprani": [["soprano", "plural"]], "sought": [["seek", "verb"]], "sown": [["sow", "verb"]], "spaghettis": [["spaghetti", "plural"]], "spat": [["spit", "verb"]], "species": [["species", "plural"]], "spectra": [["spectrum", "plural"]], "sped": [["speed", "verb"]], "spelt": [["spell", "verb"]], "spent": [["spend", "verb"]], "sphinges": [["sphinx", "plural"]], "spilt": [["spill", "verb"]], "spiraled": [["spiral", "verb"]], "spiraling": [["spiral", "verb"]], "spoilt": [["spoil", "verb"]], "spoke": [["speak", "verb"]], "spoken": [["speak", "verb"]], "spotlit": [["spotlight", "verb"]], "sprang": [["spring", "verb"]], "sprung": [["spring", "verb"]], "spun": [["spin", "verb"]], "stadia": [["stadium", "plural"]], "stank": [["stink", "verb"]], "stigmata": [["stigma", "plural"]], "stole": [["steal", "verb"]], "stolen": [["steal", "verb"]], "stood": [["stand", "verb"]], "stoves": [["stove", "plural"]], "stridden": [["stride", "verb"]], "striven": [["strive", "verb"]], "strode": [["stride", "verb"]], "strove": [["strive", "verb"]], "struck": [["strike", "verb"]], "strung": [["string", "verb"]], "stuck": [["stick", "verb"]], "stung": [["sting", "verb"]], "stunk": [["stink", "verb"]], "sung": [["sing", "verb"]], "sunglasses": [["sunglasses", "plural"]], "sunk": [["sink", "verb"]], "sunken": [["sink", "verb"]], "supernovae": [["supernova", "plural"]], "sushis": [["sushi", "plural"]], "swam": [["swim", "verb"]], "swamies": [["swami", "plural"]], "swept": [["sweep", "verb"]], "swollen": [["swell", "verb"]], "swore": [["swear", "verb"]], "sworn": [["swear", "verb"]], "swum": [["swim", "verb"]], "swung": [["swing", "verb"]], "taken": [["take", "verb"]], "tarantulae": [["tarantula", "plural"]], "taught": [["teach", "verb"]], "taxes": [["taxis", "plural"]], "taxies": [["taxi", "plural"]], "teeth": [["tooth", "plural"]], "tempi": [["tempo", "plural"]], "tennises": [["tennis", "plural"]], "theses": [["thesis", "plural"]], "thieves": [["thief", "plural"]], "thought": [["think", "verb"]], "threw": [["throw", "verb"]], "thriven": [["thrive", "verb"]], "throve": [["thrive", "verb"]], "thrown": [["throw", "verb"]], "ties": [["tie", "plural"]], "tights": [["tights", "plural"]], "tobaccoes": [["tobacco", "plural"]], "tofus": [["tofu", "plural"]], "told": [["tell", "verb"]], "tomatoes": [["tomato", "plural"]], "tongs": [["tongs", "plural"]], "took": [["take", "verb"]], "tore": [["tear", "verb"]], "tori": [["torus", "plural"]], "torn": [["tear", "verb"]], "tornadoes": [["tornado", "plural"]], "torpedoes": [["torpedo", "plural"]], "torsi": [["torso", "plural"]], "totaled": [["total", "verb"]], "totaling": [["total", "verb"]], "toweled": [["towel", "verb"]], "toweling": [["towel", "verb"]], "trapezia": [["trapezium", "plural"]], "traumata": [["trauma", "plural"]], "traveled": [["travel", "verb"]], "traveling": [["travel", "verb"]], "trod": [["tread", "verb"]], "trodden": [["tread", "verb"]], "trout": [["trout", "plural"]], "tubae": [["tuba", "plural"]], "tunneled": [["tunnel", "verb"]], "tunneling": [["tunnel", "verb"]], "ultimata": [["ultimatum", "plural"]], "undergone": [["undergo", "verb"]], "understood": [["understand", "verb"]], "undertaken": [["undertake", "verb"]], "undertook": [["undertake", "verb"]], "underwent": [["undergo", "verb"]], "undid": [["undo", "verb"]], "undone": [["undo", "verb"]], "unraveled": [["unravel", "verb"]], "unraveling": [["unravel", "verb"]], "unwound": [["unwind", "verb"]], "upheld": [["uphold", "verb"]], "uteri": [["uterus", "plural"]], "vacua": [["vacuum", "plural"]], "vaginae": [["vagina", "plural"]], "vertebrae": [["vertebra", "plural"]], "vertigines": [["vertigo", "plural"]], "vetoes": [["veto", "plural"]], "volcanoes": [["volcano", "plural"]], "vortices": [["vortex", "plural"]], "was": [["be", "verb"]], "waves": [["wave", "plural"]], "went": [["go", "verb"]], "wept": [["weep", "verb"]], "were": [["be", "verb"]], "withdrawn": [["withdraw", "verb"]], "withdrew": [["withdraw", "verb"]], "withstood": [["withstand", "verb"]], "wives": [["wife", "plural"]], "woke": [["wake", "verb"]], "woken": [["wake", "verb"]], "wolves": [["wolf", "plural"]], "women": [["woman", "plural"]], "won": [["win", "verb"]], "woodlice": [["woodlouse", "plural"]], "wore": [["wear", "verb"]], "worn": [["wear", "verb"]], "wound": [["wind", "verb"]], "wove": [["weave", "verb"]], "woven": [["weave", "verb"]], "written": [["write", "verb"]], "wrote": [["write", "verb"]], "wrought": [["work", "verb"]], "wrung": [["wring", "verb"]], "yogin": [["yogi", "plural"]], "zeroes": [["zero", "plural"]] };
var numbers = { "billion": [[1e9, "cardinal"]], "couple": [[2, "group"]], "double": [[2, "multiple"]], "dozen": [[12, "group"]], "eight": [[8, "cardinal"]], "eighteen": [[18, "cardinal"]], "eighteenth": [[18, "ordinal"]], "eighth": [[8, "ordinal"]], "eightieth": [[80, "ordinal"]], "eighty": [[80, "cardinal"]], "eighty-eight": [[88, "cardinal"]], "eighty-eighth": [[88, "ordinal"]], "eighty-fifth": [[85, "ordinal"]], "eighty-first": [[81, "ordinal"]], "eighty-five": [[85, "cardinal"]], "eighty-four": [[84, "cardinal"]], "eighty-fourth": [[84, "ordinal"]], "eighty-nine": [[89, "cardinal"]], "eighty-ninth": [[89, "ordinal"]], "eighty-one": [[81, "cardinal"]], "eighty-second": [[82, "ordinal"]], "eighty-seven": [[87, "cardinal"]], "eighty-seventh": [[87, "ordinal"]], "eighty-six": [[86, "cardinal"]], "eighty-sixth": [[86, "ordinal"]], "eighty-third": [[83, "ordinal"]], "eighty-three": [[83, "cardinal"]], "eighty-two": [[82, "cardinal"]], "eleven": [[11, "cardinal"]], "eleventh": [[11, "ordinal"]], "fifteen": [[15, "cardinal"]], "fifteenth": [[15, "ordinal"]], "fifth": [[5, "ordinal"]], "fiftieth": [[50, "ordinal"]], "fifty": [[50, "cardinal"]], "fifty-eight": [[58, "cardinal"]], "fifty-eighth": [[58, "ordinal"]], "fifty-fifth": [[55, "ordinal"]], "fifty-first": [[51, "ordinal"]], "fifty-five": [[55, "cardinal"]], "fifty-four": [[54, "cardinal"]], "fifty-fourth": [[54, "ordinal"]], "fifty-nine": [[59, "cardinal"]], "fifty-ninth": [[59, "ordinal"]], "fifty-one": [[51, "cardinal"]], "fifty-second": [[52, "ordinal"]], "fifty-seven": [[57, "cardinal"]], "fifty-seventh": [[57, "ordinal"]], "fifty-six": [[56, "cardinal"]], "fifty-sixth": [[56, "ordinal"]], "fifty-third": [[53, "ordinal"]], "fifty-three": [[53, "cardinal"]], "fifty-two": [[52, "cardinal"]], "first": [[1, "ordinal"]], "five": [[5, "cardinal"]], "fortieth": [[40, "ordinal"]], "forty": [[40, "cardinal"]], "forty-eight": [[48, "cardinal"]], "forty-eighth": [[48, "ordinal"]], "forty-fifth": [[45, "ordinal"]], "forty-first": [[41, "ordinal"]], "forty-five": [[45, "cardinal"]], "forty-four": [[44, "cardinal"]], "forty-fourth": [[44, "ordinal"]], "forty-nine": [[49, "cardinal"]], "forty-ninth": [[49, "ordinal"]], "forty-one": [[41, "cardinal"]], "forty-second": [[42, "ordinal"]], "forty-seven": [[47, "cardinal"]], "forty-seventh": [[47, "ordinal"]], "forty-six": [[46, "cardinal"]], "forty-sixth": [[46, "ordinal"]], "forty-third": [[43, "ordinal"]], "forty-three": [[43, "cardinal"]], "forty-two": [[42, "cardinal"]], "four": [[4, "cardinal"]], "fourteen": [[14, "cardinal"]], "fourteenth": [[14, "ordinal"]], "fourth": [[4, "ordinal"]], "half": [[0.5, "fraction"]], "half a dozen": [[6, "group"]], "hundred": [[100, "cardinal"]], "hundredth": [[100, "ordinal"]], "million": [[1e6, "cardinal"]], "millionth": [[1e6, "ordinal"]], "nine": [[9, "cardinal"]], "nineteen": [[19, "cardinal"]], "nineteenth": [[19, "ordinal"]], "ninetieth": [[90, "ordinal"]], "ninety": [[90, "cardinal"]], "ninety-eight": [[98, "cardinal"]], "ninety-eighth": [[98, "ordinal"]], "ninety-fifth": [[95, "ordinal"]], "ninety-first": [[91, "ordinal"]], "ninety-five": [[95, "cardinal"]], "ninety-four": [[94, "cardinal"]], "ninety-fourth": [[94, "ordinal"]], "ninety-nine": [[99, "cardinal"]], "ninety-ninth": [[99, "ordinal"]], "ninety-one": [[91, "cardinal"]], "ninety-second": [[92, "ordinal"]], "ninety-seven": [[97, "cardinal"]], "ninety-seventh": [[97, "ordinal"]], "ninety-six": [[96, "cardinal"]], "ninety-sixth": [[96, "ordinal"]], "ninety-third": [[93, "ordinal"]], "ninety-three": [[93, "cardinal"]], "ninety-two": [[92, "cardinal"]], "ninth": [[9, "ordinal"]], "once": [[1, "times"]], "one": [[1, "cardinal"]], "pair": [[2, "group"]], "quadruple": [[4, "multiple"]], "quarter": [[0.25, "fraction"]], "second": [[2, "ordinal"]], "seven": [[7, "cardinal"]], "seventeen": [[17, "cardinal"]], "seventeenth": [[17, "ordinal"]], "seventh": [[7, "ordinal"]], "seventieth": [[70, "ordinal"]], "seventy": [[70, "cardinal"]], "seventy-eight": [[78, "cardinal"]], "seventy-eighth": [[78, "ordinal"]], "seventy-fifth": [[75, "ordinal"]], "seventy-first": [[71, "ordinal"]], "seventy-five": [[75, "cardinal"]], "seventy-four": [[74, "cardinal"]], "seventy-fourth": [[74, "ordinal"]], "seventy-nine": [[79, "cardinal"]], "seventy-ninth": [[79, "ordinal"]], "seventy-one": [[71, "cardinal"]], "seventy-second": [[72, "ordinal"]], "seventy-seven": [[77, "cardinal"]], "seventy-seventh": [[77, "ordinal"]], "seventy-six": [[76, "cardinal"]], "seventy-sixth": [[76, "ordinal"]], "seventy-third": [[73, "ordinal"]], "seventy-three": [[73, "cardinal"]], "seventy-two": [[72, "cardinal"]], "single": [[1, "multiple"]], "six": [[6, "cardinal"]], "sixteen": [[16, "cardinal"]], "sixteenth": [[16, "ordinal"]], "sixth": [[6, "ordinal"]], "sixtieth": [[60, "ordinal"]], "sixty": [[60, "cardinal"]], "sixty-eight": [[68, "cardinal"]], "sixty-eighth": [[68, "ordinal"]], "sixty-fifth": [[65, "ordinal"]], "sixty-first": [[61, "ordinal"]], "sixty-five": [[65, "cardinal"]], "sixty-four": [[64, "cardinal"]], "sixty-fourth": [[64, "ordinal"]], "sixty-nine": [[69, "cardinal"]], "sixty-ninth": [[69, "ordinal"]], "sixty-one": [[61, "cardinal"]], "sixty-second": [[62, "ordinal"]], "sixty-seven": [[67, "cardinal"]], "sixty-seventh": [[67, "ordinal"]], "sixty-six": [[66, "cardinal"]], "sixty-sixth": [[66, "ordinal"]], "sixty-third": [[63, "ordinal"]], "sixty-three": [[63, "cardinal"]], "sixty-two": [[62, "cardinal"]], "ten": [[10, "cardinal"]], "tenth": [[10, "ordinal"]], "third": [[3, "ordinal"], ["undefined", "fraction"]], "thirteen": [[13, "cardinal"]], "thirteenth": [[13, "ordinal"]], "thirtieth": [[30, "ordinal"]], "thirty": [[30, "cardinal"]], "thirty-eight": [[38, "cardinal"]], "thirty-eighth": [[38, "ordinal"]], "thirty-fifth": [[35, "ordinal"]], "thirty-first": [[31, "ordinal"]], "thirty-five": [[35, "cardinal"]], "thirty-four": [[34, "cardinal"]], "thirty-fourth": [[34, "ordinal"]], "thirty-nine": [[39, "cardinal"]], "thirty-ninth": [[39, "ordinal"]], "thirty-one": [[31, "cardinal"]], "thirty-second": [[32, "ordinal"]], "thirty-seven": [[37, "cardinal"]], "thirty-seventh": [[37, "ordinal"]], "thirty-six": [[36, "cardinal"]], "thirty-sixth": [[36, "ordinal"]], "thirty-third": [[33, "ordinal"]], "thirty-three": [[33, "cardinal"]], "thirty-two": [[32, "cardinal"]], "thousand": [[1e3, "cardinal"]], "thousandth": [[1e3, "ordinal"]], "three": [[3, "cardinal"]], "three quarters": [[0.75, "fraction"]], "thrice": [[3, "times"]], "trio": [[3, "group"]], "triple": [[3, "multiple"]], "twelfth": [[12, "ordinal"]], "twelve": [[12, "cardinal"]], "twentieth": [[20, "ordinal"]], "twenty": [[20, "cardinal"]], "twenty-eight": [[28, "cardinal"]], "twenty-eighth": [[28, "ordinal"]], "twenty-fifth": [[25, "ordinal"]], "twenty-first": [[21, "ordinal"]], "twenty-five": [[25, "cardinal"]], "twenty-four": [[24, "cardinal"]], "twenty-fourth": [[24, "ordinal"]], "twenty-nine": [[29, "cardinal"]], "twenty-ninth": [[29, "ordinal"]], "twenty-one": [[21, "cardinal"]], "twenty-second": [[22, "ordinal"]], "twenty-seven": [[27, "cardinal"]], "twenty-seventh": [[27, "ordinal"]], "twenty-six": [[26, "cardinal"]], "twenty-sixth": [[26, "ordinal"]], "twenty-third": [[23, "ordinal"]], "twenty-three": [[23, "cardinal"]], "twenty-two": [[22, "cardinal"]], "twice": [[2, "times"]], "two": [[2, "cardinal"]], "zero": [[0, "cardinal"]] };

// lib/words/index.mjs
var fold = (word) => String(word ?? "").normalize("NFKC").toLowerCase().replace(/[’‘]/gu, "'").trim();
var byWord = /* @__PURE__ */ new Map();
for (const [name, words] of Object.entries(classes)) for (const w of words) byWord.set(w, [...byWord.get(w) ?? [], name]);
var verbOf = new Map(Object.entries(auxiliaries).flatMap(([verb, forms2]) => forms2.map((f) => [f, verb])));
for (const m of modals) verbOf.set(m, m);
function classesOf(word) {
  const w = fold(word);
  return [...byWord.get(w) ?? [], ...verbOf.has(w) ? ["auxiliary"] : []];
}
var isOf = (word, name) => classesOf(word).includes(name);
function auxiliaryOf(word) {
  const w = fold(word);
  return verbOf.has(w) ? { verb: verbOf.get(w), modal: modals.includes(w) } : null;
}
function numberOf(word) {
  const w = fold(word).replace(/,/gu, "");
  if (/^\d+$/u.test(w)) return { value: Number(w), kind: "numeral" };
  if (/^\d+(?:st|nd|rd|th)$/u.test(w)) return { value: Number(w.replace(/\D/gu, "")), kind: "ordinal" };
  const known = numbers[w];
  return known ? { value: known[0][0], kind: known[0][1] } : null;
}
var single = (stem) => /([b-df-hj-np-tv-z])\1$/u.test(stem) ? [stem.slice(0, -1)] : [];
function baseForms(word) {
  const w = fold(word), out = [w];
  const add2 = (...c) => {
    for (const x of c) if (x && x.length > 1 && !out.includes(x)) out.push(x);
  };
  for (const [lemma] of irregular[w] ?? []) add2(lemma);
  if (verbOf.has(w)) add2(verbOf.get(w));
  let m;
  if (m = /^(.+)ies$/u.exec(w)) add2(m[1] + "y");
  if (m = /^(.+)es$/u.exec(w)) add2(m[1], m[1] + "e");
  if (m = /^(.+[^s])s$/u.exec(w)) add2(m[1]);
  if (m = /^(.+)ied$/u.exec(w)) add2(m[1] + "y");
  if (m = /^(.+)ed$/u.exec(w)) add2(m[1], m[1] + "e", ...single(m[1]));
  if (m = /^(.+)ying$/u.exec(w)) add2(m[1] + "ie");
  if (m = /^(.+)ing$/u.exec(w)) add2(m[1], m[1] + "e", ...single(m[1]));
  return out;
}
var isFormOf = (word, base) => baseForms(word).includes(fold(base));
var formAmong = (word, bases) => {
  const forms2 = baseForms(word);
  return bases.find((b) => forms2.includes(fold(b)));
};
function looksPlural(word) {
  const w = fold(word);
  return (irregular[w] ?? []).some((e) => e[1] === "plural") || /[^s]s$/u.test(w) && !/(?:us|is)$/u.test(w);
}
function wordDetail(word) {
  const detail = { word }, cls = classesOf(word), aux = auxiliaryOf(word), number = numberOf(word), forms2 = baseForms(word).slice(1);
  if (cls.length) detail.classes = cls;
  if (aux) detail.auxiliary = aux;
  if (number) detail.number = number;
  if (forms2.length) detail.forms = forms2;
  if (looksPlural(word)) detail.plural = true;
  return detail;
}
function detailOf(wires) {
  const out = [];
  for (const wire of wires) wire.slots.forEach((s, slot) => {
    const text = s.length > 2 ? s[1] === "str" ? String(s[2]) : null : typeof s[1] === "string" && s[1][0] === '"' ? JSON.parse(s[1]) : null;
    if (text === null) return;
    text.split(/\s+/u).filter(Boolean).forEach((word, at2) => out.push({ wire: wire.id, key: s[0], slot, at: at2, ...wordDetail(word) }));
  });
  return out;
}

// lib/goal-session.mjs
init_define_process_env();

// portableLib/goals/annotate.mjs
init_define_process_env();
await init_syntax();

// portableLib/brainvss/model/archive.mjs
init_define_process_env();
async function loadTables(source) {
  let bytes;
  if (source instanceof ArrayBuffer || ArrayBuffer.isView(source)) bytes = new Uint8Array(source.buffer ?? source, source.byteOffset ?? 0, source.byteLength);
  else {
    const response = await fetch(source);
    if (!response.ok) throw Error("Could not load brainVSS model (" + response.status + ").");
    bytes = new Uint8Array(await response.arrayBuffer());
  }
  const view2 = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view2.getUint32(0, true) !== 67324752 || view2.getUint16(8, true) !== 8) throw Error("Invalid brainVSS ZIP header.");
  const start2 = 30 + view2.getUint16(26, true) + view2.getUint16(28, true), size2 = view2.getUint32(18, true);
  const packed = new Blob([bytes.subarray(start2, start2 + size2)]);
  const body = await new Response(packed.stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer();
  if (body.byteLength !== view2.getUint32(22, true)) throw Error("Truncated brainVSS weights.");
  const header = new DataView(body).getUint32(0, true);
  const meta = JSON.parse(new TextDecoder().decode(new Uint8Array(body, 4, header)));
  const tables2 = {};
  function unpack(offset2, shape3, flat = false) {
    const length = shape3.reduce((a, b) => a * b, 1);
    if (!shape3.length) return new Float32Array(body, offset2, 1)[0];
    if (flat || shape3.length === 1) return new Float32Array(body, offset2, length);
    const stride = length / shape3[0] * 4;
    return Array.from({ length: shape3[0] }, (_, i) => unpack(offset2 + i * stride, shape3.slice(1)));
  }
  for (const [key, [offset2, dims]] of Object.entries(meta.tables)) {
    const shape3 = dims.slice();
    if (shape3.length >= 2 && shape3.at(-1) === 2 && !key.startsWith("seg.")) {
      shape3.pop();
      shape3[shape3.length - 1] *= 2;
    }
    tables2[key] = unpack(4 + header + 4 * offset2, shape3);
  }
  return { meta, tables: tables2 };
}

// portableLib/goals/annotate.mjs
init_math();
init_segment();

// strategies/goal-rules/nounkind.mjs
init_define_process_env();
await init_syntax();
init_switches();
var PERSON_MIN = Number(define_process_env_default.SOP_GOAL_NOUNKIND_MIN ?? 0.7);
var THING_MAX = 0.3;
var nounKindOn = () => define_process_env_default.SOP_GOAL_NOUNKIND !== "off";
var DEFAULT_PARTS = "add,drop,it";
var nounPart = (part) => (define_process_env_default.SOP_GOAL_NOUNKIND_PARTS ?? DEFAULT_PARTS).split(",").includes(part);
var TIME_MIN = 0.8;
var PHYSICAL_MIN = 0.7;
function kindAt(part, i, min = 0.6) {
  const k = nounKindOn() ? part?.nounkindKind?.[i ?? -1] : null;
  if (!k || k[1] < min) return null;
  if (k[0] !== "thing" && part?.nounkind?.[i] === (PERSON_MIN + THING_MAX) / 2) return null;
  return k[0] === "thing" ? "thing" : "living";
}
function timeAt(part, i) {
  const p = stackOn("timekind") ? part?.timekind?.[i ?? -1] : void 0;
  return p !== void 0 && p !== null && p >= TIME_MIN ? "time" : null;
}
function physicalAt(part, i) {
  const p = stackOn("timekind") ? part?.physical?.[i ?? -1] : void 0;
  return p !== void 0 && p !== null && p >= PHYSICAL_MIN;
}
function nounSign(memory, m) {
  if (!nounKindOn() || m.group || m.node?.kind !== "thing" || m.node.names.length || !m.node.concept) return null;
  const p = memory.parts[m.part]?.nounkind?.[m.headAt ?? -1];
  if (p === void 0 || p === null) return null;
  return p >= PERSON_MIN ? "person" : p <= THING_MAX ? "thing" : null;
}

// strategies/goal-rules/rolehint.mjs
init_define_process_env();
await init_syntax();
var LINK_MIN = 0.6;
var TIME_MIN2 = 0.8;
var ROLE_CLASSES = [
  "time",
  "duration",
  "frequency",
  "location",
  "source",
  "destination",
  "topic",
  "theme",
  "person",
  "instrument",
  "quantity",
  "cause",
  "exception"
];
var SUPPORT = {
  time: ["time"],
  duration: ["duration"],
  frequency: ["frequency"],
  location: ["location", "source", "destination"],
  destination: ["destination"],
  source: ["source"],
  topic: ["topic", "theme"],
  theme: ["theme"],
  beneficiary: ["person"],
  accompanier: ["person"],
  recipient: ["person"],
  agent: ["person"],
  instrument: ["instrument"],
  cause: ["cause"],
  exception: ["exception"]
};
var roleHintOn = () => ["on"].includes(define_process_env_default.SOP_GOAL_ROLEHINT);
var partOn = (part) => roleHintOn() && (define_process_env_default.SOP_GOAL_ROLEHINT_PARTS ?? "link,time").split(",").includes(part);
var at = (part, i) => i === void 0 || i === null || i < 0 ? null : part?.roleHint?.role?.[Math.round(i)] ?? null;
var tally = (memory, name) => {
  const s = memory.stats.rolehint ??= {};
  s[name] = (s[name] ?? 0) + 1;
};
function headWordAt(ctx, wire) {
  if (wire?.type === "syntax.coordination") {
    const first2 = wire.slots.find(([k]) => k === "conjunct")?.[1];
    wire = first2?.startsWith("$") ? ctx.byId.get(first2.slice(1)) : null;
  }
  if (wire?.type !== "syntax.nominal") return null;
  const place = (ctx.pos.get(wire.id) ?? []).filter((p) => p.key === "head").at(-1);
  const raw = wire.slots.filter(([k]) => k === "head").at(-1)?.[1];
  if (!place || !raw) return null;
  const n = JSON.parse(raw).split(/\s+/u).filter(Boolean).length;
  return place.first + Math.max(0, n - 1);
}
function hintedLinkRole(ctx, decisionsBefore, role, target, out, relationFor) {
  if (!partOn("link") || !role) return role;
  const d = ctx.memory.decisions.length > decisionsBefore ? ctx.memory.decisions.at(-1) : null;
  if (d?.kind !== "linking-role" || d.count < 2) return role;
  const p = at(ctx.part, headWordAt(ctx, target));
  if (!p) {
    tally(ctx.memory, "link: no reading");
    return role;
  }
  const personOff = define_process_env_default.SOP_GOAL_ROLEHINT_PERSON === "off";
  const score = (r) => personOff && (SUPPORT[r] ?? []).every((k) => k === "person") ? 0 : (SUPPORT[r] ?? []).reduce((s, k) => s + p[ROLE_CLASSES.indexOf(k)], 0);
  const best = [...new Set(d.labels)].map((r) => [r, score(r)]).reduce((a, b) => b[1] > a[1] ? b : a);
  if (best[0] === role || best[1] < LINK_MIN) {
    tally(ctx.memory, "link: kept");
    return role;
  }
  tally(ctx.memory, "link: changed");
  d.hinted = best[0] + " (role hint " + best[1].toFixed(2) + ")";
  const relation3 = relationFor(best[0]);
  if (relation3) out.relation = relation3;
  else delete out.relation;
  return best[0];
}
function hintedTime(ctx, id, index) {
  if (!partOn("time") || index === 0) return false;
  const p = at(ctx.part, headWordAt(ctx, ctx.byId.get(id)));
  const yes = !!p && p[0] >= TIME_MIN2;
  if (yes) tally(ctx.memory, "time: complement");
  return yes;
}

// portableLib/goals/annotate.mjs
init_switches();

// portableLib/goals/heads.mjs
init_define_process_env();
init_math();
init_segment();
var REF_SPECIAL = ["none", "outside"];
var round = (value) => Math.round(value * 1e3) / 1e3;
function classify(row, classes2) {
  const max = Math.max(...row), i = row.indexOf(max);
  return [classes2[i] ?? i - classes2.length, round(max)];
}
function pointers(projected, i, base, width, special, maskSelf = false) {
  const query = projected[i].subarray(base, base + width), scale = Math.sqrt(width);
  const score = (key) => dot(query, key) / scale;
  return softmax(Float32Array.from([...special.map(score), ...projected.map((row, j) => maskSelf && i === j ? -1e4 : score(row.subarray(base + width, base + 2 * width)))]));
}
function decodeHints(hidden, tables2, cfg) {
  const x = transformer(hidden, tables2, "hints.", cfg);
  const projected = x.map((row) => linear(row, tables2, "hints.ptr"));
  return {
    act: x.map((row) => classify(softmax(linear(row, tables2, "hints.act")), cfg.acts)),
    person: x.map((row) => classify(softmax(linear(row, tables2, "hints.person")), cfg.persons)),
    ref: x.map((_, i) => classify(pointers(projected, i, 0, cfg.dk, tables2["hints.special"]), REF_SPECIAL))
  };
}

// portableLib/goals/annotate.mjs
var KINDS = ["person", "animal", "group", "thing"];
var IMPLICIT_SPECIAL = ["absent", "outside", "user", "assistant"];
var NEUTRAL = new Map(Object.entries({
  he: "they",
  she: "they",
  it: "they",
  him: "them",
  his: "their",
  her: "their",
  hers: "theirs",
  its: "their",
  himself: "themselves",
  herself: "themselves",
  itself: "themselves"
}));
var round2 = (value) => Math.round(value * 1e3) / 1e3;
var cachedModels = /* @__PURE__ */ new Map();
var inMemoryModels = /* @__PURE__ */ new WeakMap();
var defaultURL = () => new URL("./goal-heads.zip", import.meta.url);
function maskWords(words) {
  return words.map((word) => {
    const replacement = NEUTRAL.get(word.toLowerCase());
    if (!replacement) return word;
    return /^\p{Lu}/u.test(word) ? replacement[0].toUpperCase() + replacement.slice(1) : replacement;
  });
}
async function createGoalAnnotator({ goalModelURL = defaultURL() } = {}) {
  if (!nounKindOn() && !roleHintOn() && !stackOn("implicit") && !define_process_env_default.SOP_GOAL_NOUNKIND_HINTS) return void 0;
  const isURL = goalModelURL instanceof URL || typeof goalModelURL === "string";
  const models = isURL ? cachedModels : inMemoryModels;
  const key = isURL ? String(goalModelURL) : goalModelURL;
  if (!models.has(key)) {
    const request = loadTables(goalModelURL);
    models.set(key, request);
    request.catch(() => models.delete(key));
  }
  const { meta, tables: tables2 } = await models.get(key);
  const known = new Set(meta.segment.words), alone = /* @__PURE__ */ new Map();
  function encode(words, gaps) {
    const atoms = gaps.map((gap2) => Array.from(gap2 ?? "").slice(0, 3).join(""));
    return encodeSegment(words, atoms, tables2, meta.segment);
  }
  const refine = (hidden, name) => transformer(hidden, tables2, name + ".", meta.heads[name]);
  const classifyRows = (hidden, layer) => hidden.map((row) => softmax(linear(row, tables2, layer)));
  function nouns(piece, words, hidden) {
    const noun = classifyRows(refine(hidden, "noun"), "noun.kind");
    piece.nounkind = noun.map((row, i) => {
      const person = round2(row[0]), word = words[i];
      if (define_process_env_default.SOP_GOAL_NOUNKIND_KNOWN === "1" && !known.has(word.toLowerCase())) return null;
      if (person < PERSON_MIN || define_process_env_default.SOP_GOAL_NOUNKIND_ALONE === "0") return person;
      if (!alone.has(word)) {
        const context2 = refine(encode(["the", word], ["", "", ""]), "noun");
        alone.set(word, round2(softmax(linear(context2[1], tables2, "noun.kind"))[0]));
      }
      return alone.get(word) >= 0.5 ? person : (PERSON_MIN + THING_MAX) / 2;
    });
    piece.nounkindKind = noun.map((row) => classify(row, KINDS));
    if (stackOn("timekind")) {
      const time = classifyRows(refine(hidden, "time"), "time.kind");
      piece.timekind = time.map((row) => round2(row[1]));
      piece.physical = time.map((row) => round2(row[2]));
    }
  }
  return async function annotatePieces(pieces) {
    for (const piece of pieces) {
      if (piece.attachment || !piece.text) continue;
      const { words, gaps } = readerInput(piece.text);
      if (!words.length || words.length > 256) continue;
      const hidden = encode(words, gaps);
      if (nounKindOn()) {
        const masked = define_process_env_default.SOP_GOAL_NOUNKIND_MASK === "they" ? encode(maskWords(words), gaps) : hidden;
        nouns(piece, words, masked);
      }
      if (roleHintOn()) {
        const x = refine(hidden, "role");
        piece.roleHint = { words, role: classifyRows(x, "role.role").map((row) => Array.from(row, round2)) };
      }
      if (stackOn("implicit")) {
        const x = refine(hidden, "implicit"), { dk } = meta.heads.implicit;
        const projected = x.map((row) => linear(row, tables2, "implicit.ptr"));
        const [doer, obj] = [0, 1].map((k) => x.map((_, i) => classify(
          pointers(projected, i, 2 * k * dk, dk, tables2["implicit.special"][k], true),
          IMPLICIT_SPECIAL
        )));
        piece.implicitHint = { words, doer, obj, elided: round2(softmax(linear(x[0], tables2, "implicit.elided"))[1]) };
      }
      if (meta.heads.hints && !piece.hints?.length) piece.hints = [{ words, ...decodeHints(hidden, tables2, meta.heads.hints) }];
    }
  };
}

// lib/semantic-goal.mjs
init_define_process_env();
await init_portable_assets();
await init_syntax();
await init_schema();

// lib/goal-words.mjs
init_define_process_env();

// lib/lexicon.mjs
init_define_process_env();
await init_portable_assets();
var LEXICON = "lexicon";
var lexiconPath = (...parts2) => [LEXICON, ...parts2].join("/");
function readLexicon(...parts2) {
  const file = lexiconPath(...parts2);
  const text = asset(file);
  if (text === void 0) throw Error("Missing lexicon asset: " + file);
  return text;
}

// lib/goal-words.mjs
function readTable(source) {
  const rows2 = [];
  for (const line of source.split("\n")) {
    const head = /^@(\S+)\s+(\S+)/u.exec(line);
    if (!head) continue;
    const attrs = {};
    for (const m of line.slice(head[0].length).matchAll(/\s([a-z_.]+)=("(?:[^"\\]|\\.)*"|\S+)/gu)) {
      (attrs[m[1]] ??= []).push(m[2].startsWith('"') ? JSON.parse(m[2]) : m[2]);
    }
    rows2.push({ id: head[1], type: head[2], attrs });
  }
  return rows2;
}
var table = (name) => readTable(readLexicon("en.goal", name + ".sop"));
var one = (row, key) => row.attrs[key]?.[0];
var byWord2 = (rows2) => rows2.reduce((map, row) => (map.get(one(row, "word")) ?? map.set(one(row, "word"), []).get(one(row, "word"))).push(row) && map, /* @__PURE__ */ new Map());
var tables = {
  words: byWord2(table("words")),
  classes: new Map(table("classes").map((row) => [one(row, "name"), row])),
  auxiliaries: new Map(table("auxiliaries").map((row) => [one(row, "word"), row])),
  linking: byWord2(table("linking")),
  sequences: table("sequences").map((row) => ({ ...row, words: one(row, "words").split(" ") })),
  verbs: new Map(table("verbs").map((row) => [one(row, "lemma"), row])),
  wrappers: table("wrappers"),
  ...Object.fromEntries(["mood", "kind", "thing", "hint"].map((type) => [type + "s", table("decisions").filter((row) => row.type === "en.goal." + type)]))
};
var wordRows = (word) => tables.words.get(word.toLowerCase()) ?? [];
var isClass = (word, cls, key, value) => wordRows(word).some((row) => one(row, "class") === cls && (!key || one(row, key) === value));
var rowOf = (word, cls) => wordRows(word).find((row) => one(row, "class") === cls);
function grammarWord(word) {
  const w = word.toLowerCase();
  const rows2 = wordRows(w);
  const link2 = tables.linking.get(w);
  if (!rows2.length && !link2) return null;
  const outcomes = /* @__PURE__ */ new Set();
  for (const row of rows2) {
    const own = [...row.attrs.outcome ?? [], ...tables.auxiliaries.get(w)?.attrs.outcome ?? []];
    const cls = one(row, "class");
    for (const outcome of own.length ? own : tables.classes.get(cls)?.attrs.outcome ?? ["nothing"]) outcomes.add(outcome === "key:word" ? "key:" + w : outcome);
  }
  if (link2) {
    for (const row of link2) {
      for (const role of [...row.attrs.sure ?? [], ...row.attrs.role ?? [], ...row.attrs.may ?? []]) outcomes.add("key:" + role);
      for (const relation3 of row.attrs.relation ?? []) outcomes.add("value:relation=" + relation3);
      for (const polarity of row.attrs.polarity ?? []) outcomes.add("value:polarity=" + polarity);
    }
    if (w === "to") outcomes.add("nothing");
  }
  return { kind: rows2.length ? one(rows2[0], "class") : "linking", outcomes: [...outcomes] };
}
function vagueWord(word) {
  const w = word.toLowerCase();
  return wordRows(w).some((row) => ["article", "pronoun", "question", "demonstrative"].includes(one(row, "class")) || one(row, "class") === "auxiliary" && ["be", "modal"].includes(one(tables.auxiliaries.get(w) ?? { attrs: {} }, "chain")));
}
function sequencesIn(words) {
  const found = [];
  for (const row of tables.sequences) for (let i = 0; i + row.words.length <= words.length; i++) {
    if (row.words.every((w, k) => words[i + k] === w)) found.push({ row, at: i });
  }
  return found;
}
var valency = (name) => readLexicon("en.valency", name);
var VERBS = /* @__PURE__ */ new Set();
var FRAMES = /* @__PURE__ */ new Map();
for (const file of ["verbs.sop", "additions.sop"]) for (const line of valency(file).split("\n")) {
  const lemma = /lemma="([^"]+)"/u.exec(line)?.[1];
  if (!lemma) continue;
  VERBS.add(lemma);
  const frames = FRAMES.get(lemma) ?? FRAMES.set(lemma, /* @__PURE__ */ new Set()).get(lemma);
  for (const m of line.matchAll(/\bframe=([a-z_]+)/gu)) frames.add(m[1]);
}
var POS = /* @__PURE__ */ new Map();
for (const line of valency("pos.sop").split("\n")) {
  const lemma = /lemma="([^"]+)"/u.exec(line)?.[1];
  if (!lemma) continue;
  const counts = {};
  for (const m of line.matchAll(/\b(noun|verb|adjective|adverb)=(\d+)/gu)) counts[m[1]] = Number(m[2]);
  POS.set(lemma, counts);
}
var forms = readLexicon("en.forms", "forms.sop");
var IRREGULAR = /* @__PURE__ */ new Map();
var NUMBER = /* @__PURE__ */ new Map();
for (const line of forms.split("\n")) {
  const attr = (key) => new RegExp(`\\s${key}=("[^"]*"|\\S+)`, "u").exec(line)?.[1];
  if (line.includes(" en.forms.irregular ")) {
    const form = JSON.parse(attr("form")), entry2 = { lemma: JSON.parse(attr("lemma")), num: attr("num"), vform: attr("vform"), degree: attr("degree") };
    (IRREGULAR.get(form) ?? IRREGULAR.set(form, []).get(form)).push(entry2);
  } else if (line.includes(" en.forms.number ")) {
    const text = JSON.parse(attr("text"));
    if (!NUMBER.has(text)) NUMBER.set(text, { value: Number(attr("value")), kind: attr("kind") });
  }
}
var isVerbLemma = (word) => VERBS.has(word);
var framesOf = (word) => FRAMES.get(word) ?? /* @__PURE__ */ new Set();
var knownLemma = (word) => VERBS.has(word) || POS.has(word);
var usageOf = (word) => POS.get(word) ?? {};
function numberOf2(word) {
  const w = word.toLowerCase().replace(/,/gu, "");
  if (/^\d+$/u.test(w)) return { value: Number(w), kind: "numeral" };
  if (/^\d+(?:st|nd|rd|th)$/u.test(w)) return { value: Number(w.replace(/\D/gu, "")), kind: "ordinal" };
  return NUMBER.get(w) ?? null;
}
var undouble = (stem) => /([b-df-hj-np-tv-z])\1$/u.test(stem) ? stem.slice(0, -1) : null;
var first = (candidates, known) => candidates.find((c) => c && known(c));
var silentE = (s) => /(?:^|[^aeiou])[aeiou][b-df-hj-np-tvz]$/u.test(s) ? [s + "e", s] : [s, s + "e"];
function verbBase(word) {
  const w = word.toLowerCase();
  const irregular2 = (IRREGULAR.get(w) ?? []).filter((e) => e.vform);
  if (irregular2.length && !VERBS.has(w)) {
    const e = irregular2.find((x) => x.vform === "past") ?? irregular2[0];
    const forms2 = new Set(irregular2.map((x) => x.vform));
    return { lemma: e.lemma, form: forms2.has("past_participle") && !forms2.has("past") ? "participle" : forms2.has("past") && forms2.has("past_participle") ? "past-or-participle" : e.vform === "ing" ? "ing" : e.vform === "third" ? "third" : "past", irregular: true, verified: true };
  }
  if (VERBS.has(w)) {
    if (irregular2.some((x) => x.vform === "past")) return { lemma: irregular2[0].lemma, form: "past-or-participle", irregular: true, verified: true };
    return { lemma: w, form: "base", irregular: false, verified: true };
  }
  let m;
  if (m = /^(.+)ing$/u.exec(w)) {
    const s = m[1], lemma = first([...silentE(s), undouble(s), s.endsWith("y") ? s.slice(0, -1) + "ie" : null], (c) => VERBS.has(c));
    return { lemma: lemma ?? s, form: "ing", irregular: false, verified: !!lemma };
  }
  if (m = /^(.+)ed$/u.exec(w)) {
    const s = m[1], lemma = first([s.endsWith("i") ? s.slice(0, -1) + "y" : null, ...silentE(s), undouble(s)], (c) => VERBS.has(c));
    return { lemma: lemma ?? (s.endsWith("i") ? s.slice(0, -1) + "y" : s), form: "past-or-participle", irregular: false, verified: !!lemma };
  }
  if ((m = /^(.+?)(ies|es|s)$/u.exec(w)) && !/ss$/u.test(w)) {
    const lemma = first([m[2] === "ies" ? m[1] + "y" : null, m[2] === "es" ? m[1] : null, m[2] === "es" ? m[1] + "e" : null, m[2] === "s" ? m[1] : null, w.slice(0, -1)], (c) => VERBS.has(c));
    return { lemma: lemma ?? w.slice(0, -1), form: "third", irregular: false, verified: !!lemma };
  }
  return { lemma: w, form: "base", irregular: false, verified: false };
}
function nounBase(word) {
  const w = word.toLowerCase();
  const irregular2 = (IRREGULAR.get(w) ?? []).find((e) => e.num === "pl");
  if (irregular2) return { lemma: irregular2.lemma, plural: true, verified: true };
  for (let i = 3; i <= w.length - 3; i++) {
    const tail = !/s$/u.test(w) && (IRREGULAR.get(w.slice(i)) ?? []).find((e) => e.num === "pl");
    if (tail && (VERBS.has(w.slice(0, i)) || POS.has(w.slice(0, i)))) return { lemma: w.slice(0, i) + tail.lemma, plural: true, verified: true };
  }
  if (!/s$/u.test(w) || /(?:ss|us|is)$/u.test(w) && knownLemma(w)) return { lemma: w, plural: false, verified: knownLemma(w) };
  const noun = (c) => (POS.get(c)?.noun ?? 0) > 0 || VERBS.has(c) && !POS.has(c);
  const candidates = [
    /ies$/u.test(w) ? w.slice(0, -3) + "y" : null,
    /ves$/u.test(w) ? w.slice(0, -3) + "f" : null,
    /ves$/u.test(w) ? w.slice(0, -3) + "fe" : null,
    /(?:ches|shes|xes|ses|zes|oes)$/u.test(w) ? w.slice(0, -2) : null,
    w.slice(0, -1)
  ];
  const lemma = first(candidates, noun);
  if (lemma) return { lemma, plural: true, verified: true };
  if (knownLemma(w)) return { lemma: w, plural: false, verified: true };
  if (/(?:ss|us|is)$/u.test(w)) return { lemma: w, plural: false, verified: false };
  return { lemma: /(?:ches|shes|xes|sses|zes)$/u.test(w) ? w.slice(0, -2) : /ies$/u.test(w) ? w.slice(0, -3) + "y" : w.slice(0, -1), plural: true, verified: false };
}
function degreeOf(word) {
  const w = word.toLowerCase();
  const irregular2 = (IRREGULAR.get(w) ?? []).find((e) => e.degree === "superlative" || e.degree === "comparative");
  if (irregular2) return { lemma: irregular2.lemma, degree: irregular2.degree === "superlative" ? "most" : "more" };
  if ((POS.get(w)?.noun ?? 0) > 0 || VERBS.has(w)) return null;
  const adjective = (c) => (POS.get(c)?.adjective ?? 0) > 0;
  let m;
  if (m = /^(.+?)(iest|est)$/u.exec(w)) {
    const s = m[1], lemma = first([m[2] === "iest" ? s + "y" : null, s, s + "e", undouble(s)], adjective);
    if (lemma) return { lemma, degree: "most" };
  }
  if (m = /^(.+?)(ier|er)$/u.exec(w)) {
    const s = m[1], lemma = first([m[2] === "ier" ? s + "y" : null, s, s + "e", undouble(s)], adjective);
    if (lemma) return { lemma, degree: "more" };
  }
  return null;
}
function baseForms2(word) {
  const w = word.toLowerCase(), out = /* @__PURE__ */ new Set([word, w]);
  out.add(verbBase(w).lemma);
  out.add(nounBase(w).lemma);
  const degree = degreeOf(w);
  if (degree) out.add(degree.lemma);
  for (const e of IRREGULAR.get(w) ?? []) out.add(e.lemma);
  const strip = [
    [/ing$/u, ""],
    [/ing$/u, "e"],
    [/ed$/u, ""],
    [/ed$/u, "e"],
    [/d$/u, ""],
    [/ied$/u, "y"],
    [/ies$/u, "y"],
    [/es$/u, ""],
    [/s$/u, ""],
    [/est$/u, ""],
    [/est$/u, "e"],
    [/er$/u, ""],
    [/iest$/u, "y"],
    [/ier$/u, "y"],
    [/ves$/u, "f"],
    [/ves$/u, "fe"]
  ];
  for (const [pattern2, add2] of strip) if (pattern2.test(w)) {
    const stem = w.replace(pattern2, add2);
    out.add(stem);
    const single2 = undouble(stem);
    if (single2) out.add(single2);
  }
  const number = numberOf2(w);
  if (number) out.add(String(number.value));
  return out;
}

// lib/semantic-goal.mjs
var schemaSource = asset("schema/semantic-goal");
var goalSchemaChecked = loadSchema(schemaSource);
var goalSchema = (() => {
  const types2 = [], slots = {}, order2 = [];
  for (const line of schemaSource.split("\n")) {
    if (!line.startsWith("@")) continue;
    const all = (name) => [...line.matchAll(new RegExp(`\\s${name}=(\\S+)`, "gu"))].map((m) => m[1]);
    if (line.includes(" core.type ") && all("extends")[0] === "semantic-goal.wire") types2.push(all("of")[0]);
    if (line.includes(" core.slot ")) {
      const [key] = all("key");
      order2.push(key);
      slots[key] = { kinds: all("kind"), options: all("enum"), targets: all("type"), many: all("many")[0] === "true" };
    }
  }
  return { types: types2, slots, order: order2 };
})();
var GOAL_KINDS = goalSchema.types.map((type) => type.slice("semantic-goal.".length));
var ROLE_ATOMS = ["user", "assistant", "asked"];
var QUANTITY_ATOMS = ["all", "some", "none", "several", "more", "less", "asked"];
var SPEAKER_ATOMS = ["assistant", "system", "user"];
var atomsOf = (key) => key === "quantity" ? QUANTITY_ATOMS : key === "speaker" ? SPEAKER_ATOMS : key === "inferred" ? null : ROLE_ATOMS;
var LINK_KEYS = /* @__PURE__ */ new Set(["given", "depends"]);
var isLinkingWord = (key) => tables.linking.has(key) || grammarWord(key)?.kind === "linking";
var ORDERED_KEYS = /* @__PURE__ */ new Set(["name"]);
var ORDERED_OPERANDS = Object.freeze({ subtract: ["theme"], divide: ["theme"] });
var conceptOf = (wire) => {
  const raw = wire.slots.find(([k]) => k === "concept")?.[1];
  try {
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};
var orderedOperands = (wire, key) => !!ORDERED_OPERANDS[String(conceptOf(wire) ?? "").toLowerCase()]?.includes(key);
function parseGoalCircuit(sop) {
  return sop.split("\n").filter((line) => line.trim()).map((line, number) => {
    const head = /^@([A-Za-z0-9_.-]+)\s+([a-z][a-z.-]*)(?=\s|$)/u.exec(line);
    if (!head) throw new SyntaxError(`Line ${number + 1} is not a wire: ${line.slice(0, 40)}`);
    const rest = line.slice(head[0].length);
    const slots = [...rest.matchAll(/\s+([a-z_]+)=("(?:[^"\\]|\\.)*"|[^\s"]+)/gu)];
    if (slots.reduce((sum, match) => sum + match[0].length, 0) !== rest.trimEnd().length) throw new SyntaxError(`Line ${number + 1} has text that is no key=value pair`);
    return { id: head[1], type: head[2], slots: slots.map((match) => [match[1], match[2]]) };
  });
}
var refsOf = (wire, key) => wire.slots.filter(([k, raw]) => raw.startsWith("$") && (!key || k === key)).map(([, raw]) => raw.slice(1));
var valuesOf = (wire) => wire.slots.filter(([, raw]) => raw.startsWith('"')).map(([key, raw]) => {
  try {
    return [key, JSON.parse(raw)];
  } catch {
    return [key, raw.slice(1, -1)];
  }
});
var kindOfType = (type) => type.startsWith("semantic-goal.") ? type.slice("semantic-goal.".length) : type;
function reachable(wires, rootId, { links = true } = {}) {
  const byId = new Map(wires.map((w) => [w.id, w])), seen = /* @__PURE__ */ new Set(), queue = [rootId];
  while (queue.length) {
    const id = queue.shift();
    if (seen.has(id) || !byId.has(id)) continue;
    seen.add(id);
    for (const [key, raw] of byId.get(id).slots) if (raw.startsWith("$") && (links || !LINK_KEYS.has(key))) queue.push(raw.slice(1));
  }
  return seen;
}
function checkForm(sop) {
  const findings = [];
  let wires;
  try {
    wires = parseGoalCircuit(sop);
  } catch (error) {
    return [{ code: "not-a-circuit", message: error.message }];
  }
  if (!wires.length) return [{ code: "empty-circuit" }];
  const goal = wires[0];
  const generic = checkCircuit(wires, goalSchemaChecked, {
    order: true,
    unknownKey: (key) => isLinkingWord(key) ? "linking-word-key" : "unknown-key",
    atoms: atomsOf,
    value: (wire, key, raw, slot, push) => {
      if (valueKind(raw) !== "string") return;
      let text;
      try {
        text = JSON.parse(raw);
      } catch {
        push({ code: "bad-quote", wire: wire.id, key });
        return;
      }
      if (key !== "text" && /\s/u.test(text.trim())) push({ code: "several-words", wire: wire.id, key, value: text });
      if (!text.trim()) push({ code: "empty-value", wire: wire.id, key });
    },
    wire: (wire, { seen }, push) => {
      if (wire.type === "semantic-goal.attachment" && !seen.has("text")) push({ code: "attachment-without-text", wire: wire.id });
      if (wire.type !== "semantic-goal.attachment" && seen.has("text")) push({ code: "text-outside-attachment", wire: wire.id });
      if (!wire.slots.length) push({ code: "empty-wire", wire: wire.id });
      if (wire !== goal && wire.slots.some(([key]) => LINK_KEYS.has(key))) push({ code: "links-on-a-copy", wire: wire.id });
      for (const [key, raw] of wire.slots) if (key === "inferred" && (!seen.has(raw) || raw === "inferred" || LINK_KEYS.has(raw))) push({ code: "inferred-key-absent", wire: wire.id, key, value: raw });
    }
  });
  for (const finding of generic) {
    if (finding.code === "wrong-namespace") findings.push({ ...finding, code: "unknown-type" });
    else if (finding.code === "wrong-wire-type" && goalSchema.slots[finding.key].targets.includes("semantic-goal.wire")) continue;
    else findings.push(finding);
  }
  const own = reachable(wires, goal.id, { links: false });
  const clause2 = /* @__PURE__ */ new Set();
  for (const start2 of refsOf(goal, "property")) for (const id of reachable(wires, start2, { links: false })) if (id !== goal.id) clause2.add(id);
  if (wires.some((w) => own.has(w.id) && !clause2.has(w.id) && refsOf(w).includes(goal.id))) findings.push({ code: "goal-referred", wire: goal.id });
  const reached = reachable(wires, goal.id);
  for (const wire of wires) if (!reached.has(wire.id)) findings.push({ code: "loose-wire", wire: wire.id });
  return findings;
}
var OBJECT_FREE_FRAMES = /* @__PURE__ */ new Set(["intransitive", "oblique", "predicative"]);
var VERBAL_KEYS = ["tense", "aspect", "modality", "mood"];
var THING_KEYS = ["quantity", "minimum", "maximum", "possessor", "property", "most", "more", "less", "least", "whole", "unit", "rate", "name"];
var NO_VERB_KINDS = /* @__PURE__ */ new Set(["expressive", "acknowledgement", "agreement", "disagreement", "answer", "topic", "attachment"]);
var ROLE_KEYS = [
  "agent",
  "theme",
  "recipient",
  "possessor",
  "whole",
  "location",
  "time",
  "source",
  "destination",
  "beneficiary",
  "instrument",
  "manner",
  "cause",
  "concession",
  "purpose",
  "condition",
  "topic",
  "duration",
  "frequency",
  "accompanier",
  "standard",
  "exception"
];
var lemmaOf = (head) => {
  const w = head.toLowerCase();
  return isVerbLemma(w) ? w : isVerbLemma(w.replace(/-/gu, " ")) ? w.replace(/-/gu, " ") : w.split("-")[0];
};
function headKind(wire, head, seen) {
  if (!head) return null;
  const has2 = (key) => seen.has(key), lemma = lemmaOf(head), usage = usageOf(lemma);
  if (THING_KEYS.some(has2)) return null;
  const adjective = (usage.adjective ?? 0) > (usage.noun ?? 0) + (usage.verb ?? 0);
  if (adjective && !has2("agent") && VERBAL_KEYS.some(has2)) return "state";
  const verbUse = (usage.verb ?? 0) > (usage.noun ?? 0) + (usage.adjective ?? 0) && ROLE_KEYS.some(has2);
  if (isVerbLemma(lemma) && (VERBAL_KEYS.some(has2) || has2("agent") || verbUse)) return "action";
  return null;
}
function argumentsNeeded(wire, { seen, referrers, head }) {
  if (NO_VERB_KINDS.has(kindOfType(wire.type))) return [];
  if ((referrers.get(wire.id) ?? []).some(([, key]) => key === "property")) return [];
  const kind = headKind(wire, head, seen);
  if (kind === "state") return ["holder"];
  if (kind !== "action") return [];
  const needs = [seen.has("tense") && !seen.has("agent") && seen.has("theme") ? "holder" : "subject"];
  const frames = framesOf(lemmaOf(head));
  if (frames.size && [...frames].every((f) => !OBJECT_FREE_FRAMES.has(f))) needs.push("object");
  return needs;
}
function gapOf(finding, byId) {
  if (finding.code === "missing-argument") return finding.key === "object" ? "missing-object" : "missing-doer";
  if (finding.code === "missing-wire") return "dangling-reference";
  if (finding.code === "undecided-reference") return "undecided-reference";
  const wire = byId.get(finding.wire), keys2 = new Set(wire?.slots.map(([k]) => k) ?? []);
  if (["tense", "aspect", "modality"].some((k) => keys2.has(k)) || wire?.slots.some(([k, v]) => k === "polarity" && v === "asked")) return "no-verb";
  return ROLE_KEYS.some((k) => keys2.has(k)) ? "no-content" : "fragment";
}
var NOT_CRITERIA = /* @__PURE__ */ new Set([
  "tense",
  "aspect",
  "modality",
  "polarity",
  "mood",
  "speaker",
  "focus",
  "certainty",
  "emphasis",
  "attitude",
  "degree",
  "inferred",
  "given",
  "depends"
]);
var STANDARD_HEADS = /* @__PURE__ */ new Set(["be", "amount"]);
function unresolvedThing(wire) {
  if (kindOfType(wire.type) !== "query") return false;
  if (wire.slots.some(([k]) => VERBAL_KEYS.includes(k) || k === "polarity")) return false;
  return wire.slots.some(([k, v]) => !NOT_CRITERIA.has(k) && v !== "asked");
}
var pointsAway = (word) => grammarWord(word)?.outcomes.includes("reference") || isClass(word, "pronoun") || isClass(word, "demonstrative");
function checkComplete(sop) {
  let wires;
  try {
    wires = parseGoalCircuit(sop);
  } catch (error) {
    return [{ code: "not-a-circuit", gap: "form", message: error.message }];
  }
  const byId = new Map(wires.map((w) => [w.id, w]));
  const findings = checkCircuit(wires, goalSchemaChecked, { complete: true, needs: argumentsNeeded, atoms: atomsOf }).filter((f) => ["missing-content", "missing-argument", "missing-wire"].includes(f.code)).filter((f) => !(f.code === "missing-content" && byId.has(f.wire) && unresolvedThing(byId.get(f.wire))));
  for (const wire of wires) for (const [key, raw] of wire.slots) {
    if (key === "concept" && valueKind(raw) === "string" && pointsAway(JSON.parse(raw))) findings.push({ code: "undecided-reference", wire: wire.id, key, value: JSON.parse(raw) });
  }
  return findings.map((f) => ({ ...f, gap: gapOf(f, byId) }));
}
var keyRank = (key) => {
  const i = goalSchema.order.indexOf(key);
  return i < 0 ? 1e6 : i;
};
function goalCore(sop) {
  const wires = parseGoalCircuit(sop), byId = new Map(wires.map((w) => [w.id, w]));
  const memo = /* @__PURE__ */ new Map();
  const signature2 = (id, path = []) => {
    if (path.includes(id)) return "^";
    if (memo.has(id) && !path.length) return memo.get(id);
    const wire = byId.get(id);
    if (!wire) return "?";
    const inner = [...path, id];
    const text = wire.type + "{" + sortedSlots(wire, path).map(([key, raw]) => key + "=" + (raw.startsWith("$") ? signature2(raw.slice(1), inner) : raw)).join(" ") + "}";
    if (!path.length) memo.set(id, text);
    return text;
  };
  const sortedSlots = (wire, path = []) => {
    const keys2 = [...new Set(wire.slots.map(([key]) => key))].sort((a, b) => keyRank(a) - keyRank(b) || a.localeCompare(b));
    return keys2.flatMap((key) => {
      const values = wire.slots.filter(([k]) => k === key);
      if (ORDERED_KEYS.has(key)) return values;
      if (values.length > 1 && orderedOperands(wire, key)) return values.map(([k, raw], i) => [`${k}#${i + 1}`, raw]);
      const label2 = (raw) => raw.startsWith("$") ? signature2(raw.slice(1), [...path, wire.id]) : raw;
      return values.sort((a, b) => label2(a[1]) < label2(b[1]) ? -1 : label2(a[1]) > label2(b[1]) ? 1 : 0);
    });
  };
  const order2 = [], seen = /* @__PURE__ */ new Set(), queue = wires.length ? [wires[0].id] : [];
  while (queue.length) {
    const id = queue.shift();
    if (seen.has(id) || !byId.has(id)) continue;
    seen.add(id);
    order2.push(id);
    for (const [, raw] of sortedSlots(byId.get(id))) if (raw.startsWith("$")) queue.push(raw.slice(1));
  }
  const rest = wires.filter((w) => !seen.has(w.id)).sort((a, b) => signature2(a.id) < signature2(b.id) ? -1 : 1);
  const name = new Map([...order2, ...rest.map((w) => w.id)].map((id, i) => [id, "w" + (i + 1)]));
  return [...name.keys()].map((id) => {
    const wire = byId.get(id);
    return ["@" + name.get(id) + " " + wire.type, ...sortedSlots(wire).map(([key, raw]) => key + "=" + (raw.startsWith("$") ? "$" + (name.get(raw.slice(1)) ?? "?") : raw))].join(" ");
  }).join("\n");
}
function ownCore(sop) {
  const wires = parseGoalCircuit(sop);
  if (!wires.length) return "";
  const keep = reachable(wires, wires[0].id, { links: false });
  return goalCore(wires.filter((w) => keep.has(w.id)).map((w) => [
    "@" + w.id + " " + w.type,
    ...w.slots.filter(([key]) => !LINK_KEYS.has(key)).map(([k, raw]) => k + "=" + raw)
  ].join(" ")).join("\n"));
}
function linkedGoals(sop) {
  const wires = parseGoalCircuit(sop), byId = new Map(wires.map((w) => [w.id, w]));
  if (!wires.length) return [];
  return wires[0].slots.filter(([key, raw]) => LINK_KEYS.has(key) && raw.startsWith("$") && byId.has(raw.slice(1))).map(([key, raw]) => {
    const keep = reachable(wires, raw.slice(1), { links: false });
    return { key, sop: [raw.slice(1), ...[...keep].filter((id) => id !== raw.slice(1))].map((id) => byId.get(id)).map((w) => ["@" + w.id + " " + w.type, ...w.slots.map(([k, r]) => k + "=" + r)].join(" ")).join("\n") };
  });
}
function attachmentCover(inputWords, texts) {
  const covered = new Array(inputWords.length).fill(false);
  for (const text of texts) {
    const wanted = wordsOf(text).map((w) => w.text);
    if (!wanted.length) continue;
    for (let start2 = 0; start2 + wanted.length <= inputWords.length; start2++) {
      if (wanted.every((w, k) => inputWords[start2 + k].text === w)) {
        for (let k = 0; k < wanted.length; k++) covered[start2 + k] = true;
        break;
      }
    }
  }
  return covered;
}
var REPLY_STANDIN = { reply: /\brepl(?:y|ies|ied)\b/iu, response: /\brespon(?:se|ses)\b/iu, answer: /\banswer(?:s|ed)?\b/iu };
function shownReplyStandIns(context2, input, sop) {
  if (messagesOf(context2 ?? "").at(-1)?.role !== "response") return [];
  let wires;
  try {
    wires = parseGoalCircuit(sop);
  } catch {
    return [];
  }
  return wires.filter((w) => {
    if (!w.slots.some(([k, v]) => k === "possessor" && v === "assistant")) return false;
    const concept = w.slots.find(([k]) => k === "concept")?.[1]?.replace(/^"|"$/gu, "");
    return concept in REPLY_STANDIN && !REPLY_STANDIN[concept].test(input ?? "");
  }).map((w) => w.id);
}
function outcomesPresent(parsed, hasContext) {
  const present = /* @__PURE__ */ new Set(["nothing"]);
  for (const wires of parsed) {
    if (wires.length) present.add("type");
    for (const wire of wires) present.add("type:" + kindOfType(wire.type));
    for (const wire of wires) for (const [key, raw] of wire.slots) {
      present.add("key:" + key);
      const kind = valueKind(raw);
      if (kind === "atom") {
        present.add("atom:" + raw);
        present.add(`value:${key}=${raw}`);
      }
      if (kind === "string") present.add(`value:${key}=${valuesOf({ slots: [[key, raw]] })[0][1]}`);
      if (kind === "ref" && !LINK_KEYS.has(key)) present.add("reference");
      if (key === "concept" && wire.type === "semantic-goal.query" && kind === "string" && vagueWord(JSON.parse(raw))) present.add("reference");
    }
  }
  if (hasContext === true) present.add("reference");
  else if (hasContext instanceof Set && parsed.some((wires) => wires.some((w) => valuesOf(w).some(([key, v]) => key !== "text" && hasContext.has(v.toLowerCase()))))) present.add("reference");
  return present;
}
function validateGoals({ context: context2 = "", input, goals, syntax }) {
  const findings = [];
  const add2 = (check, finding) => findings.push({ check, ...finding });
  const parsed = goals.map((sop, goal) => {
    for (const f of checkForm(sop)) add2("form", { goal, ...f });
    try {
      return parseGoalCircuit(sop);
    } catch {
      return [];
    }
  });
  const allWires = parsed.flat();
  const strings = allWires.flatMap((w) => valuesOf(w).filter(([key]) => key !== "text").map(([key, v]) => ({ wire: w, key, value: v })));
  const valueSet = /* @__PURE__ */ new Set([
    ...strings.map((s) => s.value.toLowerCase()),
    ...allWires.flatMap((w) => w.slots.filter(([, raw2]) => ["integer", "decimal"].includes(valueKind(raw2))).map(([, raw2]) => raw2)),
    ...strings.flatMap((s) => s.value.match(/\d+/gu) ?? []),
    // the numbers inside a written value ("1/4")
    ...strings.flatMap((s) => s.value.includes("-") ? s.value.toLowerCase().split("-") : []),
    // a phrasal verb or idiom joined by hyphens ("find-out")
    // 2026-12-09 (coordinator, owner delegated): a head word that is an inflected or derived form of a said word
    // ("thanks" for "thank you") accounts for that word
    ...strings.filter((s) => s.key === "concept").flatMap((s) => [...baseForms2(s.value)].map((f) => f.toLowerCase()))
  ]);
  const texts = allWires.flatMap((w) => valuesOf(w).filter(([key]) => key === "text").map(([, v]) => v));
  const inputWords = wordsOf(input), covered = attachmentCover(inputWords, texts);
  const contextForms = context2.trim() ? new Set(wordsOf(context2).flatMap((w) => [...baseForms2(w.text)].map((f) => f.toLowerCase()))) : false;
  const present = outcomesPresent(parsed, contextForms);
  const presentOf = parsed.map((wires) => outcomesPresent([wires], contextForms));
  const goalValues = parsed.map((wires) => new Set(wires.flatMap((w) => valuesOf(w).filter(([key]) => key !== "text").map(([, v]) => v.toLowerCase()))));
  const ownerAt = (at2) => {
    if (at2 < 0 || at2 >= inputWords.length || grammarWord(inputWords[at2].text)) return null;
    const forms2 = [...baseForms2(inputWords[at2].text)].map((f) => f.toLowerCase());
    const owners = goalValues.map((vs, i) => forms2.some((f) => vs.has(f)) ? i : -1).filter((i) => i >= 0);
    return owners.length === 1 ? owners[0] : null;
  };
  const ownerNear = (at2) => {
    for (const d of [1, -1, 2, -2, 3, -3]) {
      const o = ownerAt(at2 + d);
      if (o !== null) return o;
    }
    return null;
  };
  const lower6 = inputWords.map((w) => w.text.toLowerCase()), inRun = new Array(lower6.length).fill(false);
  const runValues = /* @__PURE__ */ new Set();
  for (const { row, at: at2 } of sequencesIn(lower6)) {
    const key = one(row, "key"), mark = one(row, "mark"), role = one(row, "role");
    if (role && one(row, "value") && present.has("key:" + role)) runValues.add(one(row, "value").toLowerCase());
    if (key && present.has("key:" + key) || (mark === "scope" || mark === "limit") && present.has("type:constraint") || role && present.has("key:" + role)) {
      for (let k = 0; k < row.words.length; k++) inRun[at2 + k] = true;
    }
  }
  const nuanceWords = /* @__PURE__ */ new Map();
  for (const row of tables.wrappers) for (const key of ["certainty", "emphasis", "attitude", "focus"]) {
    if (one(row, key) && present.has(`value:${key}=${one(row, key)}`)) {
      for (const w of [one(row, "verb"), one(row, "modifier")]) if (w) nuanceWords.set(w, one(row, "speaker"));
    }
  }
  const nuanceWord = (at2) => at2 >= 0 && at2 < inputWords.length && [...baseForms2(inputWords[at2].text)].some((f) => nuanceWords.has(f.toLowerCase()));
  let contentWords = 0;
  inputWords.forEach((word, at2) => {
    if (nuanceWord(at2)) return;
    if (nuanceWord(at2 + 1) && [...nuanceWords.values()].includes(word.text.toLowerCase())) return;
    if (covered[at2] || inRun[at2] || !/[\p{L}\p{N}]/u.test(word.text)) return;
    const number = numberOf2(word.text), grammar = grammarWord(word.text);
    const isNumber2 = number && (number.kind === "numeral" || number.kind === "cardinal");
    const numberFound = isNumber2 && (valueSet.has(String(number.value)) || valueSet.has(word.text.toLowerCase()) || number.kind === "numeral" && [...valueSet].some((v) => /^\d+$/u.test(v) && v.includes(word.text)));
    if (grammar) {
      const owner = goals.length > 1 ? ownerNear(at2) : null;
      if (!numberFound && !grammar.outcomes.some((o) => present.has(o))) add2("grammar", { code: "grammar-word-unaccounted", word: word.text, at: at2, may: grammar.outcomes });
      else if (!numberFound && owner !== null && !grammar.outcomes.some((o) => presentOf[owner].has(o))) add2("grammar", { code: "grammar-word-unaccounted-in-goal", word: word.text, at: at2, goal: owner, may: grammar.outcomes });
      return;
    }
    contentWords++;
    if (isNumber2) {
      if (!numberFound) add2("content", { code: "content-word-missing", word: word.text, at: at2 });
      return;
    }
    const token = input.slice(input.lastIndexOf(" ", word.start) + 1).split(/\s/u)[0].replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
    const forms2 = [...baseForms2(word.text), ...token !== word.text ? baseForms2(token) : []].map((f) => f.toLowerCase());
    if (forms2.some((f) => valueSet.has(f) || goalSchema.slots[f] && present.has(`atom:asked`) && present.has("key:" + f))) return;
    add2("content", { code: "content-word-missing", word: word.text, at: at2 });
  });
  const raw = (context2 + "\n" + input).split(/\s+/u).map((t) => t.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}%+]+$/gu, "")).filter(Boolean);
  const session = new Set([...wordsOf(context2 + "\n" + input).map((w) => w.text), ...raw].flatMap((w) => [...baseForms2(w)].map((f) => f.toLowerCase())));
  for (const { wire, key, value } of strings) {
    if (wire.slots.some(([k, v]) => k === "inferred" && v === key) || key === "concept" && STANDARD_HEADS.has(value) || runValues.has(value.toLowerCase())) continue;
    const parts2 = value.toLowerCase().split("-").filter(Boolean);
    if (key === "concept" && [...baseForms2(value)].some((f) => session.has(f.toLowerCase()))) continue;
    if (!session.has(value.toLowerCase()) && !(parts2.length > 1 && parts2.every((p) => session.has(p)))) add2("invented", { code: "invented-word", goal: parsed.findIndex((ws) => ws.includes(wire)), wire: wire.id, key, value });
  }
  for (const { wire, key, value } of strings) {
    if (!vagueWord(value)) continue;
    if (key === "concept" && wire.type === "semantic-goal.query" && grammarWord(value)?.outcomes.includes("reference")) continue;
    add2("vague", { code: "vague-word", goal: parsed.findIndex((ws) => ws.includes(wire)), wire: wire.id, key, value });
  }
  const own = goals.map((sop) => {
    try {
      return ownCore(sop);
    } catch {
      return null;
    }
  });
  parsed.forEach((wires, i) => {
    if (!wires.length) return;
    const kind = kindOfType(wires[0].type);
    const linked = (() => {
      try {
        return linkedGoals(goals[i]).map((l) => ({ ...l, core: ownCore(l.sop) }));
      } catch {
        return [];
      }
    })();
    for (const link2 of linked) {
      const index = own.indexOf(link2.core);
      if (index > i && link2.key === "depends") add2("order", { code: "depends-on-a-later-goal", goal: i, on: index });
    }
    if (kind !== "query" && kind !== "task") return;
    parsed.forEach((other, j) => {
      if (j >= i || !other.length || other[0].type !== "semantic-goal.constraint") return;
      if (!linked.some((l) => l.key === "given" && l.core === own[j])) add2("order", { code: "standing-constraint-missing", goal: i, constraint: j });
    });
  });
  goals.forEach((sop, goal) => {
    for (const wire of shownReplyStandIns(context2, input, sop)) add2("form", { goal, code: "shown-reply-stand-in", wire });
  });
  if (syntax) for (const sop of syntax.filter(Boolean)) {
    let syntaxWires;
    try {
      syntaxWires = parseGoalCircuit(sop);
    } catch {
      continue;
    }
    for (const sw of syntaxWires) {
      if (sw.type === "syntax.relation" || sw.type === "syntax.coordination") continue;
      const words = valuesOf(sw).filter(([key]) => key !== "discourse").flatMap(([, v]) => v.split(/\s+/u)).filter((w) => !grammarWord(w) && !numberOf2(w) && [...baseForms2(w)].some((f) => valueSet.has(f.toLowerCase())));
      if (words.length < 2) continue;
      const holds3 = allWires.some((gw) => {
        const own2 = new Set(valuesOf(gw).map(([, v]) => v.toLowerCase()));
        return words.every((w) => [...baseForms2(w)].some((f) => own2.has(f.toLowerCase())));
      });
      if (!holds3) add2("syntax", { code: "split-from-syntax", words });
    }
  }
  const missing = findings.filter((f) => f.code === "content-word-missing").length;
  return { valid: !findings.length, findings, coverage: { contentWords, missing, covered: contentWords - missing } };
}

// lib/goal-session.mjs
var ROLES = ["request", "response", "system"];
function createEntityRegistry() {
  const entities = [], byNode = /* @__PURE__ */ new Map();
  const registry = {
    entities,
    /** The entity of a node (the node of a thing, a clause, an attachment or a reference), or null. */
    entityOf: (node3) => byNode.get(node3) ?? null,
    /** A thing said for the first time: a new entity; a node already known returns its entity. */
    add(node3, { kind = "thing", number = null, person = null, turn, sentence, word = null, evidence = [] } = {}) {
      if (byNode.has(node3)) return byNode.get(node3);
      const e = {
        id: "e" + (entities.length + 1),
        kind,
        number,
        person,
        gender: null,
        turn,
        sentence,
        words: word ? [word] : [],
        evidence: [...evidence],
        mentions: [{ turn, sentence, word }]
      };
      entities.push(e);
      byNode.set(node3, e);
      return e;
    },
    /** A later mention of an entity: a pronoun, "the X", a name said again. */
    mention(e, node3, { turn, sentence, word = null } = {}) {
      if (node3 && !byNode.has(node3)) byNode.set(node3, e);
      e.mentions.push({ turn, sentence, word });
      if (word && !e.words.includes(word)) e.words.push(word);
      return e;
    },
    /** What a mention teaches about an entity: a person, a group, a gender (only the first evidence of a gender holds). */
    learn(e, { person, gender, number, evidence } = {}) {
      if (person && (!e.person || e.person === "person" && person === "group" && e.number !== "singular")) e.person = person;
      if (gender && !e.gender) e.gender = gender;
      if (number && !e.number) e.number = number;
      if (evidence && !e.evidence.includes(evidence)) e.evidence.push(evidence);
      return e;
    },
    /** A plain view, for the caller and the tests. */
    list: () => entities.map((e) => ({ ...e, mentions: e.mentions.map((m) => ({ ...m })) }))
  };
  return registry;
}
async function createGoalSession({ strategy, reader, annotatePieces, goalModelURL }) {
  const memory = {}, said = [];
  let turn = 0, open = true;
  return {
    memory,
    /** The entities mentioned so far (createEntityRegistry), with their ids, number, person and mentions. */
    entities: () => memory.registry?.list() ?? [],
    /** send({role, text}) -> {goals: [{kind, sop}], error}. A plain string is sent as a request. */
    async send(message) {
      const { role = "request", text } = typeof message === "string" ? { text: message } : message ?? {};
      if (!open) return { goals: [], error: "The session is closed." };
      if (!ROLES.includes(role)) return { goals: [], error: `Unknown role "${role}"; expected ${ROLES.join(", ")}.` };
      if (typeof text !== "string" || !text.trim()) return { goals: [], error: "Expected a nonempty text string." };
      const pieces = [], errors = [];
      for (const piece of strategy.piecesOf(text)) {
        if (piece.attachment) {
          pieces.push({ ...piece, sop: null });
          continue;
        }
        const { candidates = [], error: error2, hints } = await reader.propose(piece.text);
        if (!candidates.length) errors.push(`"${piece.text.slice(0, 40)}": ${error2 ?? "no circuit"}`);
        pieces.push({ ...piece, sop: candidates[0]?.sop ?? null, ...hints ? { hints } : {} });
      }
      if (annotatePieces !== false) {
        annotatePieces ??= await createGoalAnnotator({ goalModelURL }) ?? false;
        if (annotatePieces) await annotatePieces(pieces);
      }
      const goals = strategy.read(memory, { role, turn: turn++, pieces });
      const before4 = said.map((m) => (m.role === "request" ? "" : m.role + ": ") + m.text).join("\n\n");
      said.push({ role, text });
      const error = errors.length ? "Unread parts: " + errors.join("; ") : null;
      if (role !== "request") return { goals: [], error };
      return { ...diagnose(goals, before4, text), error };
    },
    async close() {
      open = false;
    }
  };
}
function diagnose(goals, context2, input) {
  let result;
  try {
    result = validateGoals({ context: context2, input, goals: goals.map((g) => g.sop) });
  } catch (e) {
    return { goals: goals.map((g) => ({ ...g, status: "unknown", issues: [{ check: "validate", code: "validation-failed", message: e.message }] })), unresolved: [], coverage: null };
  }
  const out = goals.map((g, i) => {
    const issues = result.findings.filter((f) => f.goal === i);
    let gaps = [];
    try {
      gaps = checkComplete(g.sop);
    } catch {
    }
    let undecidedRole = [];
    try {
      undecidedRole = parseGoalCircuit(g.sop).flatMap((w) => w.slots.filter(([k]) => isLinkingWord(k)).map(([key]) => ({ check: "ambiguous", code: "undecided-role", wire: w.id, key })));
    } catch {
    }
    const all = [...issues, ...gaps.map((x) => ({ check: "complete", ...x })), ...undecidedRole];
    const status = issues.some((f) => f.check === "form" && !["shown-reply-stand-in", "linking-word-key"].includes(f.code)) ? "invalid" : gaps.some((x) => x.gap === "undecided-reference" || x.code === "undecided-reference") || undecidedRole.length ? "ambiguous" : all.length ? "partial" : "complete";
    return { ...g, status, issues: all };
  });
  const unresolved = result.findings.filter((f) => f.code === "content-word-missing" || f.code === "grammar-word-unaccounted").map((f) => ({ word: f.word, at: f.at, kind: f.check === "content" ? "content" : "grammar", ...f.may ? { may: f.may } : {} }));
  return { goals: out, unresolved, coverage: result.coverage };
}
function messagesOf(context2) {
  const list = structuredMessages(context2);
  if (list) return list;
  if (!context2?.trim()) return [];
  return context2.split(/\n[ \t]*\n/u).map((text) => text.trim()).filter(Boolean).map((text) => {
    const role = /^(system|response):\s*/iu.exec(text);
    return role ? { role: role[1].toLowerCase(), text: text.slice(role[0].length) } : { role: "request", text };
  });
}
var ROLE_ALIASES = { user: "request", assistant: "response", request: "request", response: "response", system: "system" };
function structuredMessages(context2) {
  let list = context2;
  if (typeof context2 === "string") {
    if (!/^\s*\[\s*\{/u.test(context2)) return null;
    try {
      list = JSON.parse(context2);
    } catch {
      return null;
    }
  }
  if (!Array.isArray(list)) return null;
  return list.map((m) => {
    const role = ROLE_ALIASES[String(m?.role ?? "").toLowerCase()], text = m?.text ?? m?.content;
    if (!role || typeof text !== "string") throw Error(`A context message needs a role (${Object.keys(ROLE_ALIASES).join(", ")}) and a text: ${JSON.stringify(m).slice(0, 80)}`);
    return { role, text };
  }).filter((m) => m.text.trim());
}
function contextMessages(context2, { merge = false } = {}) {
  return structuredMessages(context2) ?? readerMessagesOf(context2, merge);
}
function readerMessagesOf(context2, merge) {
  const list = structuredMessages(context2);
  if (list) return list;
  const out = [];
  for (const m of messagesOf(context2)) {
    const last = out.at(-1);
    if (merge && last && last.role !== "request" && m.role === "request" && (/^\s*(?:[-*•]|\d+[.)])\s+/u.test(m.text) || /:\s*$/u.test(last.text))) {
      last.text += "\n\n" + m.text;
      continue;
    }
    out.push({ ...m });
  }
  return out;
}
async function goalsOf({ context: context2, input, strategy, reader, annotatePieces, goalModelURL }) {
  const session = await createGoalSession({ strategy, reader, annotatePieces, goalModelURL });
  try {
    const errors = [];
    const merge = (await Promise.resolve().then(() => (init_switches(), switches_exports))).stackOn("contextmerge");
    for (const message of contextMessages(context2, { merge })) {
      const { error } = await session.send(message);
      if (error) errors.push(error);
    }
    const result = await session.send({ role: "request", text: input });
    return { goals: result.goals, error: [...errors, result.error].filter(Boolean).join("; ") || null, unresolved: result.unresolved, coverage: result.coverage };
  } finally {
    await session.close();
  }
}

// strategies/goal-rules/index.mjs
init_define_process_env();

// strategies/goal-rules/pieces.mjs
init_define_process_env();
await init_syntax();
init_switches();
var POINTING = /* @__PURE__ */ new Set(["following", "below", "above", "this", "these", "it", "them", "that", "those"]);
var FORWARD = /* @__PURE__ */ new Set(["following", "below", "this", "these"]);
var LONG = 40;
var SHORT = 30;
var lower = (text) => text.toLowerCase();
var wordsIn = (text) => wordsOf(text).map((w) => lower(w.text));
var sentencesOf = (text) => readerInput(text, { segments: true }).segments.map(({ start: start2, end }) => text.slice(start2, end).trim()).filter(Boolean);
function blocksOf(text) {
  const blocks = [];
  const fence = /```[^\n]*\n[\s\S]*?(?:\n```|$)/gu;
  let at2 = 0;
  for (const m of text.matchAll(fence)) {
    blocks.push(...plainBlocks(text.slice(at2, m.index)));
    blocks.push({ text: m[0].replace(/^```[^\n]*\n/u, "").replace(/\n?```$/u, ""), fenced: true });
    at2 = m.index + m[0].length;
  }
  blocks.push(...plainBlocks(text.slice(at2)));
  return blocks;
}
var plainBlocks = (text) => text.split(/\n[ \t]*\n/u).map((b) => b.replace(/^\s*\n|\s+$/gu, "")).filter((b) => b.trim()).map((b) => ({ text: b }));
var codeMarks = (text) => ((stackOn("blank") ? text.replace(/(^|\s)_{2,}(?=\s|[.?!]?$)/gu, "$1") : text).match(/[{}()[\];=<>_#$\\|]/gu) ?? []).length;
function looksLikeCode(text) {
  const lines = text.split("\n");
  if (lines.length > 1 && lines.slice(1).some((line) => /^(?: {2,}|\t)\S/u.test(line))) return true;
  const letters = (text.match(/\p{L}/gu) ?? []).length;
  return codeMarks(text) >= 4 && codeMarks(text) > letters * 0.12;
}
var CODE_LINE = [
  /[;{}]\s*$/u,
  /^\s*(?:#|\/\/|%|\/\*|\*\/)/u,
  /^\s*[\p{L}_][\w.[\]'"]*\s*[-+*/%]?=(?!=)\s*\S/u,
  /^\s*import\s+[\w.]+(?:\s+as\s+\w+)?\s*;?\s*$/u,
  /^\s*from\s+[\w.]+\s+import\s/u,
  /\)\s*:?\s*$/u,
  /^\s*(?:def|class|function|return|var|let|const|public|private|elif|else)\b.*[(){}:;=]/u
];
var codeLine = (text) => text.trim() !== "" && !/^\s*[-*•]\s/u.test(text) && CODE_LINE.some((r) => r.test(text)) && !(/\)\s*$/u.test(text) && /[.!?]\s/u.test(text) && !/[=;{]/u.test(text));
function codeBlock(text) {
  const lines = text.split("\n").filter((l) => l.trim());
  return lines.length >= 2 && lines.filter(codeLine).length >= 0.6 * lines.length;
}
function splitCode(block2) {
  if (block2.fenced || !codeBlock(block2.text) && !looksLikeCode(block2.text)) return [block2];
  const marked = (l) => {
    const m = codeMarks(l);
    return m >= 2 && m > (l.match(/\p{L}/gu) ?? []).length * 0.12;
  };
  const lines = block2.text.split("\n"), code = lines.map((l) => !l.trim() || codeLine(l) || marked(l) || /^\s*[{}()[\]]/u.test(l) || /^\s{2,}\S/u.test(l));
  const first2 = code.indexOf(true), last = code.lastIndexOf(true);
  const head = lines.slice(0, first2).join("\n"), tail = lines.slice(last + 1).join("\n");
  return [head.trim() && { text: head }, { text: lines.slice(first2, last + 1).join("\n") }, tail.trim() && { text: tail }].filter(Boolean);
}
function joinCode(blocks) {
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i], prev = blocks[i - 1];
    if (!b.cue && prev && /^code/u.test(prev.cue ?? "") && b.text.split("\n").filter((l) => l.trim()).every(codeLine)) b.cue = "code";
    else if (!b.cue && prev?.cue === "code" && blocks[i + 1] && (blocks[i + 1].cue === "code" || codeBlock(blocks[i + 1].text)) && wordsIn(b.text).length <= 6 && !/[.!?]\s*$/u.test(b.text)) b.cue = "code";
  }
  for (let i = blocks.length - 1; i > 0; i--) {
    const b = blocks[i], prev = blocks[i - 1];
    if (b.cue === "code" && prev.cue === "code" && !b.fenced && !prev.fenced) {
      prev.text += "\n\n" + b.text;
      blocks.splice(i, 1);
    }
  }
}
function colonIn(text, atEnd = false) {
  const spaced = (atEnd ? /:(?=\s|$)/u : /:(?=\s)/u).exec(text);
  if (!stackOn("segmaterial")) return spaced;
  const tight = /(?<=\p{L}{2}\s?):(?=\p{L})|(?<=\p{L}\s?)：/u.exec(text);
  return tight && (!spaced || tight.index < spaced.index) ? tight : spaced;
}
var EDIT = /* @__PURE__ */ new Set([
  "rewrite",
  "paraphrase",
  "rephrase",
  "reword",
  "summarize",
  "summarise",
  "translate",
  "correct",
  "check",
  "proofread",
  "polish",
  "improve",
  "edit",
  "revise",
  "shorten",
  "perfect",
  "fix",
  "simplify",
  "expand",
  "continue",
  "analyze",
  "analyse",
  "explain"
]);
var OPENERS = /* @__PURE__ */ new Set(["please", "now", "can", "could", "would", "will", "you", "kindly", "pls", "plz", "and", "then"]);
function closingMaterial(text) {
  const t = text.trimEnd(), lineAt = t.lastIndexOf("\n") + 1;
  let at2 = lineAt, instruction = t.slice(lineAt);
  if (!lineAt || wordsIn(instruction).length > 15) {
    const sentences = sentencesOf(instruction), last = sentences.at(-1) ?? "";
    if (sentences.length < 2) return null;
    at2 = lineAt + instruction.lastIndexOf(last);
    instruction = last;
  }
  const words = wordsIn(instruction), verb = words.find((w) => !OPENERS.has(w));
  if (!words.length || words.length > 15 || /\?\s*$/u.test(instruction) || !EDIT.has(verb)) return null;
  const before4 = t.slice(0, at2);
  if (wordsIn(before4).length < 60 || sentencesOf(before4).length < 3 || /\?/u.test(before4)) return null;
  return at2;
}
var isList = (text) => {
  const lines = text.split("\n").filter((l) => l.trim());
  if (lines.length >= 2 && lines.every((l) => /^\s*(?:[-*•]|\d+[.)])\s+/u.test(l))) return true;
  if (!stackOn("segoptions") || lines.length < 2) return false;
  const labels2 = lines.map((l) => /^\s*\(?([A-Za-z])[.)]\s+\S/u.exec(l)?.[1]?.toLowerCase());
  return labels2.every((c, i) => c && c.charCodeAt(0) === labels2[0].charCodeAt(0) + i);
};
var quotedWhole = (text) => /^\s*(?:"[^"]+"|“[^”]+”|'[^']+')\s*$/u.test(text);
var unquote = (text) => text.trim().replace(/^(?:"([\s\S]*)"|“([\s\S]*)”|'([\s\S]*)')$/u, (m, a, b, c) => a ?? b ?? c);
function piecesOf(text) {
  if (stackOn("segmaterial")) text = dedent(text);
  if (stackOn("typemarker")) text = isolateMarkers(text);
  afterMaterial = false;
  roleGiven = stackOn("ownlists") && ROLE.test(sentencesOf(text)[0] ?? "");
  return markHeadings(text, examples(labels(cutPieces(text)), text));
}
var MARKER_MARK = "(?:[-\u2014\u2013=*#~_]+|\\[)";
var MARKER_END = "(?:[-\u2014\u2013=*#~_]+|\\])";
var MARKER_WORDS = "\\p{Lu}[\\p{Lu}\\d'\u2019]*(?:[ \\t_]+[\\p{Lu}\\d][\\p{Lu}\\d'\u2019]*)*";
var MARKER = new RegExp(`(^|\\n|(?<=[.!?])[ \\t]+)[ \\t]*${MARKER_MARK}[ \\t]*(${MARKER_WORDS})[ \\t]*${MARKER_END}[ \\t]*`, "gu");
var MARKER_WHOLE = new RegExp(`^\\s*${MARKER_MARK}[ \\t]*(${MARKER_WORDS})[ \\t]*${MARKER_END}\\s*$`, "u");
var isMarker = (text) => {
  const m = MARKER_WHOLE.exec(text);
  return !!m && /\p{Lu}{3}/u.test(m[1]);
};
function isolateMarkers(text) {
  const before4 = text;
  for (let i = 0; i < 8; i++) {
    const next = text.replace(MARKER, (all, lead, words) => /\p{Lu}{3}/u.test(words) && !/^\n\n/u.test(all) ? `

${all.slice(lead.length).trim()}

` : all);
    if (next === text) break;
    text = next;
  }
  return text === before4 ? text : text.trim();
}
function dedent(text) {
  const lines = text.split("\n"), filled = lines.filter((l) => l.trim());
  if (filled.length < 2) return text;
  const common = Math.min(...filled.map((l) => /^[ \t]*/u.exec(l)[0].length));
  return common ? lines.map((l) => l.trim() ? l.slice(common) : "").join("\n") : text;
}
var LABEL = /^\s*(\(?(?:\p{L}|\d{1,2})\))\s+(?=\S)/u;
function labels(pieces) {
  return pieces.flatMap((p) => {
    const m = !p.attachment && LABEL.exec(p.text);
    return m ? [{ text: m[1] }, { ...p, text: p.text.slice(m[0].length) }] : [p];
  });
}
var EXAMPLE_LEAD = /(?:\bsuch as|\be\.g\.|\bi\.e\.|\bfor example|\bfor instance|\blike)\s*[:,]?\s*$/iu;
var LOOSE_LEAD = /(?:\bsuch as|\blike)\s*[:,]?\s*$/iu;
var LIST_ITEM = /^\s*(?:[-*•]|\d+[.)])\s+/u;
function examples(pieces, text = "") {
  let from = 0;
  return pieces.map((p, i) => {
    const at2 = text.indexOf(p.text, from);
    if (at2 >= 0) from = at2 + p.text.length;
    const before4 = pieces[i - 1];
    const apart = () => /^\s*["“'‘]/u.test(p.text) || LIST_ITEM.test(p.text) || at2 > 0 && /\n[ \t]*$/u.test(text.slice(0, at2));
    return !p.attachment && before4 && !before4.attachment && EXAMPLE_LEAD.test(before4.text) && wordsIn(p.text).length < LONG && (!stackOn("examplelayout") || !LOOSE_LEAD.test(before4.text) || apart()) ? { text: p.text, attachment: true, cue: "example" } : p;
  });
}
function cutPieces(text) {
  const material = materialOf(text);
  if (!material && stackOn("segmaterial")) {
    const closing = closingMaterial(text);
    if (closing) return [{ text: text.slice(0, closing).trim(), attachment: true, cue: "before an instruction" }, ...blockPieces(text.slice(closing))];
  }
  if (!material) return blockPieces(text);
  const { cut, start: start2, end, cue, lead } = material;
  const before4 = blockPieces(text.slice(0, cut));
  if (cue === "lead" && ownContent(lead, text.slice(start2, end))) return [...before4, ...ownPieces(text.slice(start2, end)), ...cutPieces(text.slice(end))];
  if (cue === "lead" && stackOn("ownlists") && editLead(lead)) afterMaterial = true;
  return [...before4, { text: text.slice(start2, end).trim(), attachment: true, cue }, ...cutPieces(text.slice(end))];
}
var HEADING = 5;
function markHeadings(text, pieces) {
  let from = 0;
  return pieces.map((piece) => {
    if (piece.attachment || piece.own) return piece;
    if (stackOn("typemarker") && isMarker(piece.text)) return { ...piece, heading: true, marker: true };
    const at2 = text.indexOf(piece.text, from);
    if (at2 < 0) return piece;
    from = at2 + piece.text.length;
    const after = text.slice(from).match(/^[ \t]*(\S|\n|$)/u)?.[1] ?? "";
    const words = wordsIn(piece.text);
    const label2 = /^\s*\[[^\]]*\]\s*$/u.test(piece.text) || /^\s*\w{1,2}\)\s*$/u.test(piece.text) || words.length && words.length <= HEADING && !/[.!?]["”’)]*\s*$/u.test(piece.text) && (after === ":" || after === "\n" || after === "") && pieces.length > 1 && // Bug batch B8 (switch lastline): a short line with nothing after it ("No markdown", "JSON format", "5 bullet
    // points") is an instruction, not a heading: a heading needs content after it.
    !(stackOn("lastline") && after !== ":" && !text.slice(from).trim());
    return label2 ? { ...piece, heading: true } : piece;
  });
}
var LEAD_FORWARD = /* @__PURE__ */ new Set(["following", "below"]);
var LEAD_COLON = /* @__PURE__ */ new Set(["this", "these", "here", "following", "below"]);
var COMPLY = /* @__PURE__ */ new Set(["follow", "adhere", "obey", "observe", "comply", "respect"]);
var BACK_TO_ASSISTANT = /* @__PURE__ */ new Set(["you", "your", "please", "above"]);
var SEPARATOR = /^\s*([-=*_~#])\1{2,}\s*$/u;
var OPENS_LINE = /^\s*["“”'‘(\[]/u;
var SPEAKER_LINE = /^\s*[^\s:]+(?:\s[^\s:]+){0,2}\s*:\s*\S/u;
var linesOf = (text) => {
  const lines = [];
  let at2 = 0;
  for (const line of text.split("\n")) {
    lines.push({ text: line, start: at2, end: at2 + line.length });
    at2 += line.length + 1;
  }
  return lines;
};
var isLong = (text) => text.includes("\n") && text.trim().split("\n").filter((l) => l.trim()).length >= 3 || sentencesOf(text).length >= 2 || wordsIn(text).length >= LONG;
function materialOf(text) {
  if (/```/u.test(text)) return null;
  const lines = linesOf(text), filled = lines.filter((l) => l.text.trim());
  const scriptLine = (l) => OPENS_LINE.test(l.text) || SPEAKER_LINE.test(l.text);
  if (filled.length >= 6 && filled.filter(scriptLine).length >= filled.length * 0.6) {
    const first2 = stackOn("segmaterial") ? filled.findIndex(scriptLine) : 0;
    if (first2 > 0 && first2 <= 3) return { cut: filled[first2].start, start: filled[first2].start, end: text.length, cue: "script layout" };
    return { cut: 0, start: 0, end: text.length, cue: "script layout" };
  }
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i], words = wordsIn(line.text);
    if (!words.length && !SEPARATOR.test(line.text)) continue;
    if (words.some((w) => COMPLY.has(w))) continue;
    const rank2 = filled.indexOf(line), blockEnd = !lines[i + 1]?.text.trim();
    const colonAtEnd = /:\s*$/u.test(line.text);
    const lastSentence = (t) => wordsIn(sentencesOf(t).at(-1) ?? "");
    const colon = colonIn(line.text);
    const inLine = colon && wordsIn(line.text.slice(colon.index)).length ? lastSentence(line.text.slice(0, colon.index)) : null;
    let start2 = null;
    if (SEPARATOR.test(line.text)) start2 = line.end;
    else if (inLine && inLine.length <= SHORT && inLine.some((w) => LEAD_COLON.has(w))) start2 = line.start + colon.index + 1;
    else if (inLine && rank2 === 0 && inLine.length <= SHORT && text.slice(line.start + colon.index + 1).trim().split("\n").filter((l) => l.trim()).length >= 4) start2 = line.start + colon.index + 1;
    else if (colonAtEnd && lastSentence(line.text).some((w) => LEAD_COLON.has(w))) start2 = line.end;
    else if (words.some((w) => LEAD_FORWARD.has(w)) && (rank2 < 3 || blockEnd)) start2 = line.end;
    if (start2 === null) continue;
    let j = i + 1;
    if (!colonAtEnd && start2 === line.end) while (j < lines.length && lines[j].text.trim() && !(stackOn("segmaterial") && codeLine(lines[j].text)) && wordsIn(lines[j].text).length <= 12 && sentencesOf(lines[j].text).length === 1 && !OPENS_LINE.test(lines[j].text) && !/^\s*(?:[-*•]|\w[.)])\s/u.test(lines[j].text)) {
      start2 = lines[j].end;
      j++;
    }
    let end = text.length;
    for (let k = j; k < lines.length; k++) {
      const w = wordsIn(lines[k].text);
      if (lines[k].start > start2 && !lines[k - 1]?.text.trim() && /:\s*$/u.test(lines[k].text) && w.length && w.length <= SHORT && w.some((x) => BACK_TO_ASSISTANT.has(x) || LEAD_COLON.has(x)) && wordsIn(text.slice(start2, lines[k].start)).length) {
        end = lines[k].start;
        break;
      }
    }
    const blocks = [...text.slice(start2, end).matchAll(/(?:^|\n[ \t]*\n)([\s\S]*?)(?=\n[ \t]*\n|$)/gu)].map((m) => ({ text: m[1], start: start2 + m.index + m[0].length - m[1].length })).filter((b) => b.text.trim());
    while (blocks.length > 1) {
      const last = blocks.at(-1), w = wordsIn(last.text);
      if (w.length > 40 || !(w.some((x) => BACK_TO_ASSISTANT.has(x)) || /\?\s*$/u.test(last.text))) break;
      end = last.start;
      blocks.pop();
    }
    const material = text.slice(start2, end);
    if (!wordsIn(material).length || !isLong(material)) continue;
    const lineColon = colonAtEnd ? line.start + line.text.lastIndexOf(":") : null;
    const cut = text[start2 - 1] === ":" ? start2 - 1 : start2 === line.end && lineColon !== null ? lineColon : start2;
    const lead = inLine && start2 === line.start + colon.index + 1 ? line.text.slice(0, colon.index) : line.text;
    return { cut, start: start2, end, cue: SEPARATOR.test(line.text) ? "separator" : "lead", lead };
  }
  return null;
}
function blockPieces(text) {
  if (!text.trim()) return [];
  const blocks = stackOn("segmaterial") ? blocksOf(text).flatMap(splitCode) : blocksOf(text);
  blocks.forEach((block2, i) => {
    if (block2.fenced) block2.cue = "code block";
    else if (looksLikeCode(block2.text)) block2.cue = "code";
    else if (stackOn("segmaterial") && codeBlock(block2.text)) block2.cue = "code";
    else if (quotedWhole(block2.text) && wordsIn(block2.text).length >= 6) block2.cue = "quotation";
    else if (isList(block2.text) && i > 0 && /:\s*$/u.test(blocks[i - 1].text)) {
      if (ownContent(blocks[i - 1].text, block2.text)) block2.own = true;
      else block2.cue = "list after a colon";
    }
  });
  blocks.forEach((block2, i) => {
    if (block2.cue || wordsIn(block2.text).length < LONG) return;
    if (stackOn("segmaterial") && (block2.text.match(/\?(?=\s|$)/gu) ?? []).length >= 2) return;
    const seg = stackOn("segmaterial"), pointsHere = (b, after) => !seg || !(after && /:\s*$/u.test(b.text)) && !wordsIn(b.text).some((w) => COMPLY.has(w));
    const near = [[blocks[i - 1], false], [blocks[i + 1], true]].filter(([b, after]) => b && !b.cue && pointsHere(b, after)).map(([b]) => b);
    const leads = near.filter((b) => wordsIn(b.text).length <= SHORT && wordsIn(b.text).some((w) => POINTING.has(w)));
    if (leads.length && ownContent(leads.map((b) => b.text).join("\n"), block2.text)) block2.own = true;
    else if (leads.length) block2.cue = "long block next to an instruction";
  });
  const pieces = [];
  if (stackOn("segmaterial")) joinCode(blocks);
  for (const block2 of blocks) {
    if (block2.cue) {
      pieces.push({ text: block2.cue === "quotation" ? unquote(block2.text) : block2.text, attachment: true, cue: block2.cue });
      continue;
    }
    if (block2.own) {
      pieces.push(...ownPieces(block2.text));
      continue;
    }
    const quote = /(?:"([^"]+)"|“([^”]+)”)/u.exec(block2.text);
    const inner = quote && (quote[1] ?? quote[2]);
    if (inner && wordsIn(inner).length >= QUOTED2 && wordsIn(block2.text.slice(0, quote.index)).length) {
      pieces.push(...colonPieces(block2.text.slice(0, quote.index)), { text: inner.trim(), attachment: true, cue: "quotation" }, ...blockPieces(block2.text.slice(quote.index + quote[0].length)));
      continue;
    }
    pieces.push(...colonPieces(block2.text));
  }
  return pieces;
}
var QUOTED2 = 20;
function colonPieces(text) {
  if (!text.trim()) return [];
  const out = [];
  for (const sentence of splitAtColon(text)) out.push(...sentence);
  return out;
}
function splitAtColon(text) {
  const masked = stackOn("ownlists") ? maskQuotes(text) : text;
  const colon = stackOn("segmaterial") ? colonIn(masked, true) : /:(?=\s|$)/u.exec(masked);
  if (!colon) return [sentencesOf(text).map((s) => ({ text: s }))];
  const before4 = text.slice(0, colon.index), after = text.slice(colon.index + 1).trim();
  const earlier = sentencesOf(before4), lead = earlier.at(-1) ?? "";
  const leadWords = wordsIn(lead), afterWords = wordsIn(after);
  const forward = leadWords.some((w) => FORWARD.has(w)) || EXAMPLE_LEAD.test(lead);
  if (stackOn("segmaterial") && leadWords.some((w) => COMPLY.has(w))) return [sentencesOf(text).map((s) => ({ text: s }))];
  const long = after.includes("\n") || sentencesOf(after).length > 1 || quotedWhole(after) || afterWords.length >= LONG;
  if (!after || !leadWords.length || !afterWords.length || !(forward || long) || leadWords.length > SHORT && !forward) {
    return [sentencesOf(text).map((s) => ({ text: s }))];
  }
  if (ownContent(earlier.slice(-3).join(" "), after)) return [earlier.map((s) => ({ text: s })), ownPieces(after)];
  return [earlier.map((s) => ({ text: s })), [{ text: quotedWhole(after) ? unquote(after) : after, attachment: true, cue: "colon" }]];
}
var PROCESS = /* @__PURE__ */ new Set([
  ...EDIT,
  "clean",
  "tidy",
  "choose",
  "pick",
  "select",
  "review",
  "evaluate",
  "assess",
  "grade",
  "classify",
  "categorize",
  "categorise",
  "extract",
  "convert",
  "reformat",
  "interpret",
  "mean",
  "critique",
  "debug",
  "refactor",
  "optimize",
  "optimise",
  "respond",
  "reply",
  "compare",
  "parse",
  "transcribe",
  "transform",
  "restate",
  "grammar-check"
]);
var WH = /* @__PURE__ */ new Set(["what", "which", "who", "whom", "whose", "why", "how", "where", "when", "whether"]);
var ITEM_OPENERS = /* @__PURE__ */ new Set([
  "please",
  "also",
  "then",
  "and",
  "now",
  "just",
  "kindly",
  "first",
  "next",
  "finally",
  "lastly",
  "additionally",
  "so",
  "but",
  "or",
  "pls",
  "plz",
  "firstly",
  "secondly",
  "thirdly"
]);
var RULE_OPENERS = /* @__PURE__ */ new Set(["always", "never", "only", "let"]);
var HEARER = /* @__PURE__ */ new Set(["you", "your", "yourself"]);
var NOW_VERBS = /* @__PURE__ */ new Set(["are", "is", "will", "'ll", "'re", "can", "need", "have", "should", "must", "shall", "may"]);
var PAST_VERBS = /* @__PURE__ */ new Set(["was", "were", "had", "did"]);
var TITLE_SMALL = /* @__PURE__ */ new Set(["and", "the", "for", "with", "from", "nor", "but", "into", "onto", "over", "than", "via"]);
var RULE_MODALS = /* @__PURE__ */ new Set(["must", "should", "shall"]);
var AFTER_VERB = /* @__PURE__ */ new Set([
  "the",
  "a",
  "an",
  "this",
  "that",
  "these",
  "those",
  "my",
  "your",
  "his",
  "her",
  "its",
  "our",
  "their",
  "it",
  "them",
  "me",
  "us",
  "him",
  "all",
  "every",
  "each",
  "some",
  "any",
  "no",
  "more",
  "less",
  "up",
  "out",
  "down",
  "off",
  "in",
  "on",
  "to",
  "with",
  "for",
  "about",
  "into",
  "over",
  "back",
  "away",
  "as",
  "at",
  "from",
  "what",
  "how",
  "why",
  "if",
  "whether",
  "only",
  "not"
]);
var LIST_MARK = /^\s*(?:[-*•–]|\(?\d{1,2}[.)]|\(?[a-zA-Z][)]|[a-z][.])\s+/u;
var POINTS_ON = /* @__PURE__ */ new Set(["following", "follows", "below", "this", "these", "here", "above"]);
var leadSentences = (lead) => {
  const ss = sentencesOf(lead);
  return ss.filter((x, i) => i === ss.length - 1 || wordsIn(x).some((w) => POINTS_ON.has(w)));
};
var materialLead = (lead) => leadSentences(lead).some(materialSentence);
function materialSentence(lead) {
  const words = wordsIn(lead);
  if (words.includes("follows") || words.some((w) => COMPLY.has(w))) return false;
  if (words.some((w) => PROCESS.has(w) || PROCESS.has(verbBase(w).lemma))) return true;
  if (words.some((w) => verbBase(w).lemma === "make") && words.some((w) => DEGREE.has(w))) return true;
  if (keepsAs(words)) return true;
  if (/\bbased?\s+(?:up)?on\s+(?:the\s+following|this|these|that|those)\b/iu.test(lead)) return true;
  if (foreign(lead)) return true;
  if (["of", "like", "as"].includes(words.at(-1))) return true;
  if (words.includes("here") || words.includes("re") || /\b(?:below|above)\s+(?:is|are)\b/iu.test(lead)) return true;
  const speaker = words.some((w) => w === "i" || w === "we");
  if (speaker && words.some((w) => POINTS_ON.has(w)) && words.some((w) => GOT.has(verbBase(w).lemma))) return true;
  if (speaker && words.some((w, k) => HAND.has(verbBase(w).lemma) && words[k + 1] === "you")) return true;
  const of = /([\p{L}\d]+)\s+of\s+(?:the\s+following|this|these|that|those)\b/iu.exec(lead);
  if (of && !QUANT.has(of[1].toLowerCase()) && !/^\d+$/u.test(of[1])) return true;
  const at2 = words.findIndex((w) => POINTS_ON.has(w) && w !== "follows" && w !== "here");
  if (at2 > 0 && !LINKING_BEFORE.has(words[at2 - 1]) && !(words[at2 - 1] === "the" && LINKING_BEFORE.has(words[at2 - 2])) && words.slice(0, at2).some((w) => CREATE.has(w) && w !== "make" && w !== "plan")) return true;
  const first2 = words.find((w) => !ITEM_OPENERS.has(w));
  return WH.has(first2);
}
var DEGREE = /* @__PURE__ */ new Set(["more", "less", "better", "worse"]);
var keepsAs = (words) => words.some((w, k) => ["make", "keep", "get", "turn"].includes(verbBase(w).lemma) && ["this", "these", "it", "that"].includes(words[k + 1]) && words[k + 2] && (usageOf(words[k + 2]).adjective ?? 0) > (usageOf(words[k + 2]).noun ?? 0));
function foreign(lead) {
  const last = sentencesOf(lead).at(-1) ?? lead;
  if (!/\S/u.test(last)) return false;
  const words = wordsOf(last).map((w) => w.text.toLowerCase()).filter((w) => /\p{L}/u.test(w));
  if (!words.length) return /[^\p{P}\p{S}\s\d]/u.test(last);
  const known = words.filter((w) => /^[a-z'’-]+$/u.test(w) && (knownLemma(w) || grammarWord(w) || verbBase(w).verified || nounBase(w).verified));
  return known.length < words.length * 0.5;
}
var QUANT = /* @__PURE__ */ new Set([
  "all",
  "one",
  "each",
  "any",
  "some",
  "none",
  "both",
  "either",
  "neither",
  "most",
  "many",
  "several",
  "few",
  "two",
  "three",
  "four",
  "five",
  "every",
  "much",
  "more",
  "less",
  "least"
]);
var editLead = (lead) => leadSentences(lead).some((x) => {
  const w = wordsIn(x);
  return !w.includes("follows") && (w.some((v) => EDIT.has(v) || EDIT.has(verbBase(v).lemma)) || w.some((v) => verbBase(v).lemma === "make") && w.some((v) => DEGREE.has(v)));
});
var ROLE = /^\s*(?:you\s+are|you're|act\s+as|act\s+like|pretend\s+(?:to\s+be|you\s+are)|i\s+want\s+you\s+to\s+(?:act|be|play|pretend)|you\s+will\s+(?:be|act|play))\b/iu;
var roleGiven = false;
var LINKING_BEFORE = /* @__PURE__ */ new Set(["with", "about", "on", "for", "using", "from", "by", "like", "in", "of", "to", "into"]);
var CREATE = /* @__PURE__ */ new Set([
  "write",
  "create",
  "generate",
  "design",
  "draw",
  "make",
  "compose",
  "build",
  "produce",
  "develop",
  "imagine",
  "paint",
  "render",
  "craft",
  "invent",
  "draft",
  "plan",
  "code",
  "program",
  "implement"
]);
var GOT = /* @__PURE__ */ new Set(["get", "receive", "see", "find", "read", "hear", "encounter", "copy", "paste"]);
var HAND = /* @__PURE__ */ new Set(["give", "send", "show", "paste", "share", "forward"]);
var maskQuotes = (text) => text.replace(/“[^”]*”|‘[^’\n]*’|"[^"\n]*"/gu, (m) => m[0] + m.slice(1, -1).replace(/[^\n]/gu, " ") + m.at(-1));
var afterMaterial = false;
function directive(item) {
  const t = item.trim();
  if (!/^\p{L}/u.test(t)) return false;
  if (/\?["”’)\]]*\s*$/u.test(t)) return true;
  const label2 = /^[^:\n]{1,30}:\s+(?=\S)/u.exec(t);
  if (label2 && wordsIn(label2[0]).length <= 3 && !/^\s*(?:always|never|only|please|do|don't)\b/iu.test(t)) return directive(t.slice(label2[0].length));
  const long = (t.match(/\p{L}[\p{L}'’-]{2,}/gu) ?? []).filter((w) => !TITLE_SMALL.has(w)), caps = (t.match(/\p{L}[\p{L}'’-]+/gu) ?? []).slice(1).filter((w) => /^\p{Lu}/u.test(w));
  if (long.length >= 2 && caps.length >= 2 && long.every((w) => /^\p{Lu}/u.test(w)) && !/[.!]\s*$/u.test(t)) return false;
  const all = wordsIn(maskQuotes(t).replace(/[“”"]/gu, " ")), at2 = all.findIndex((w) => !ITEM_OPENERS.has(w) && !(/ly$/u.test(w) && !isVerbLemma(w) && w.length > 4));
  if (at2 < 0) return false;
  const words = all.slice(at2), [w0, w1] = words;
  if (RULE_OPENERS.has(w0)) return true;
  if (HEARER.has(w0) && words.some((w) => NOW_VERBS.has(w)) && !words.some((w) => PAST_VERBS.has(w))) return true;
  if (w0 === "no" && words.length >= 2) return true;
  if (w0 === "do" && (w1 === "n't" || w1 === "not")) return true;
  if (words.some((w) => RULE_MODALS.has(w))) return true;
  if (isVerbLemma(w0)) {
    const u = usageOf(w0);
    if (!u.noun || (u.verb ?? 0) >= u.noun * 0.5) return true;
    if (AFTER_VERB.has(w1)) return true;
  }
  return false;
}
function itemsOf(text) {
  return text.split("\n").filter((l) => l.trim()).flatMap((line) => {
    const marks = [...line.matchAll(/(?:^|\s)(\d{1,2})[.)]\s+(?=\S)/gu)];
    if (!(marks.length >= 2 && Number(marks[1][1]) === Number(marks[0][1]) + 1)) {
      line = line.replace(LIST_MARK, "");
      marks.length = 0;
      marks.push(...line.matchAll(/(?:^|\s)(\d{1,2})[.)]\s+(?=\S)/gu));
    }
    const run = [];
    for (const m of marks) if (!run.length ? true : Number(m[1]) === Number(run.at(-1)[1]) + 1) run.push(m);
    const parts2 = run.length >= 2 ? [line.slice(0, run[0].index), ...run.map((m, k) => line.slice(m.index + m[0].length, run[k + 1]?.index ?? line.length))] : [line];
    return parts2.filter((p) => p.trim()).map((p) => p.trim());
  });
}
function ownContent(lead, block2) {
  const reason = ownReason(lead, block2);
  if (define_process_env_default.SOP_GOAL_OWNLISTS_TRACE && reason !== "off") console.error(`ownlists: ${reason} | ${JSON.stringify((lead ?? "").slice(-60))} | ${JSON.stringify(block2.slice(0, 60))}`);
  return reason === "own";
}
function ownReason(lead, block2) {
  if (!stackOn("ownlists") || !block2?.trim()) return "off";
  if (afterMaterial) return "after material";
  if (materialLead(lead ?? "")) return "material lead";
  if (/```/u.test(block2) || looksLikeCode(block2) || codeBlock(block2) || quotedWhole(block2)) return "code or quoted";
  const q = /^\s*(["“‘])/u.exec(block2);
  if (q) {
    const close = block2.indexOf({ '"': '"', "\u201C": "\u201D", "\u2018": "\u2019" }[q[1]], q[0].length);
    if (close < 0 || sentencesOf(block2.slice(q[0].length, close)).length > 1 || block2.slice(q[0].length, close).includes("\n")) return "opens quoted";
  }
  const lastLine = (lead ?? "").split("\n").at(-1);
  if ((lastLine.match(/“/gu) ?? []).length > (lastLine.match(/”/gu) ?? []).length || (lastLine.match(/"/gu) ?? []).length % 2) return "open quotation";
  const own = ownPart(block2).own;
  const speakers = own.split("\n").map((l) => /^\s*([^\s:]+(?:\s[^\s:]+){0,2})\s*:\s*\S/u.exec(l)?.[1]).filter(Boolean);
  if (speakers.length >= 2 && new Set(speakers).size < speakers.length) return "script";
  const items = itemsOf(own).flatMap(sentencesOf);
  if (!items.length || items.every((i) => /^\s*["“'‘]/u.test(i))) return "quoted items";
  if (items.length < 2) return "one item";
  if (items.filter((i) => wordsIn(i).some((w) => PAST_VERBS.has(w))).length >= items.length / 3) return "past narrative";
  const strong = items.filter((i) => directive(i) || firstPerson(i)).length;
  if (strong >= 1 && strong >= items.length * 0.5) return "own";
  const create = leadSentences(lead ?? "").some((x) => {
    const w = wordsIn(x).filter((v) => !ITEM_OPENERS.has(v)), at2 = w.findIndex((v) => POINTS_ON.has(v) && v !== "follows");
    const pointsThrough = at2 < 0 || LINKING_BEFORE.has(w[at2 - 1]) || w[at2 - 1] === "the" && LINKING_BEFORE.has(w[at2 - 2]);
    return pointsThrough && (CREATE.has(w[0]) || w.some((v, k) => CREATE.has(v) && ["you", "to", "can", "could", "would", "will", "please"].includes(w[k - 1])));
  });
  const weak = items.filter(clause).length;
  if ((roleGiven || create) && (strong >= 1 || create) && weak >= items.length * 0.5) return "own";
  return `directive ${strong} of ${items.length}${roleGiven ? ", role" : ""}${create ? ", create" : ""}`;
}
function ownPart(block2) {
  let depth = 0;
  for (let i = 0; i < block2.length; i++) {
    if (block2[i] === "[") depth++;
    else if (block2[i] === "]" && --depth < 0) return { own: block2.slice(0, i), rest: block2.slice(i + 1) };
  }
  return { own: block2, rest: "" };
}
var FINITE = /* @__PURE__ */ new Set([
  "is",
  "are",
  "was",
  "were",
  "am",
  "has",
  "have",
  "had",
  "will",
  "would",
  "can",
  "could",
  "may",
  "might",
  "must",
  "should",
  "shall",
  "does",
  "did",
  "do",
  "n't",
  "cannot",
  "'re",
  "'m",
  "'ll",
  "'ve"
]);
var clause = (item) => directive(item) || wordsIn(maskQuotes(item)).some((w) => FINITE.has(w));
var FIRST = /* @__PURE__ */ new Set(["i", "my", "me", "we", "our", "us", "mine", "myself"]);
var firstPerson = (item) => /^\p{L}/u.test(item.trim()) && wordsIn(maskQuotes(item)).some((w) => FIRST.has(w));
function ownPieces(block2) {
  const { own, rest } = ownPart(block2);
  const out = [];
  let things = [];
  const flush = () => {
    if (things.length) out.push({ text: things.join("\n"), attachment: true, cue: "list" });
    things = [];
  };
  for (const item of itemsOf(own).flatMap(sentencesOf)) {
    if (!clause(item)) {
      things.push(item);
      continue;
    }
    flush();
    out.push(...colonPieces(item).map((p) => p.attachment ? p : { ...p, own: true }));
  }
  flush();
  const after = blockPieces(rest).map((p, k) => k === 0 && !p.attachment && /^[ \t]*\S/u.test(rest) ? { ...p, own: true } : p);
  return [...out, ...after];
}

// strategies/goal-rules/clauses.mjs
init_define_process_env();
await init_syntax();

// strategies/goal-rules/decisions.mjs
init_define_process_env();
var nextId = 1;
function node(kind, fields = {}) {
  return { uid: nextId++, kind, concept: null, names: [], slots: [], ...fields };
}
var put = (n, key, value) => {
  if (value !== void 0 && value !== null) n.slots.push([key, value]);
  return n;
};
var has = (n, key) => n.slots.some(([k]) => k === key);
var get2 = (n, key) => n.slots.find(([k]) => k === key)?.[1];
var drop = (n, key) => {
  n.slots = n.slots.filter(([k]) => k !== key);
};
function resolved(value) {
  let v = value, guard2 = 0;
  while (v?.node?.target && guard2++ < 20) v = v.node.target;
  return v;
}
function decide(memory, kind, candidates, { rule = "heaviest", chosen: forced, part, word, upTo = Infinity } = {}) {
  let choice = null;
  const open = candidates.filter((c) => (c.level ?? 0) !== Infinity);
  const low = Math.min(...open.map((c) => c.level ?? 0));
  const pool = low <= upTo ? open.filter((c) => (c.level ?? 0) === low) : [];
  if (forced !== void 0) choice = forced;
  else if (pool.length) {
    if (rule === "latest") choice = pool.at(-1);
    else if (rule === "first") choice = pool[0];
    else choice = pool.reduce((best, c) => (c.weight ?? 0) >= (best.weight ?? 0) ? c : best, pool[0]);
  }
  const demoted = open.filter((c) => c.level), excluded = candidates.filter((c) => c.level === Infinity);
  memory.decisions.push({
    kind,
    count: open.length,
    labels: open.slice(-8).map((c) => c.label),
    chosen: choice?.label ?? null,
    part: part?.index ?? null,
    // for measurement only: the word deciding (a pronoun, "the X") and the part (piece) the chosen thing was said in
    ...word ? { word } : {},
    at: choice?.value?.part ?? choice?.value?.node?.part ?? null,
    // why a candidate weighs less or is no candidate (the latest 8 of each)
    ...demoted.length ? { demoted: demoted.slice(-8).map((c) => c.label + " (" + c.reasons.join("; ") + ")") } : {},
    ...excluded.length ? { excluded: excluded.slice(-8).map((c) => c.label + " (" + c.reasons.join("; ") + ")") } : {},
    // the noun kind head's sign of the candidates that have one (nounkind.mjs; only with SOP_GOAL_NOUNKIND=on)
    ...open.some((c) => c.sign) ? { signs: open.filter((c) => c.sign).slice(-8).map((c) => c.label + " (noun kind: " + c.sign + ")") } : {}
  });
  return choice;
}
var count = (memory, name, by = 1) => {
  memory.stats[name] = (memory.stats[name] ?? 0) + by;
};

// strategies/goal-rules/clauses.mjs
init_switches();

// strategies/goal-rules/goalscore.mjs
init_define_process_env();
await init_portable_assets();
init_switches();
var lower2 = (t) => (t ?? "").toLowerCase();
var ACT_WORDS = (() => {
  const s = /* @__PURE__ */ new Set();
  for (const r of tables.sequences) if (!one(r, "switch") || stackOn(one(r, "switch"))) for (const w of r.words) s.add(w);
  return s;
})();
function fw(word) {
  const w = lower2(word).replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}']+$/gu, "");
  if (!w) return null;
  if (/^\d/u.test(w)) return "#num";
  if (wordRows(w).length || tables.auxiliaries.has(w) || tables.linking.has(w) || ACT_WORDS.has(w) || tables.verbs.has(w)) return w;
  const use = usageOf(w), top = Object.entries(use).sort((a, b) => b[1] - a[1])[0];
  return "#" + (top?.[0] ?? "unknown");
}
var wordsIn2 = (text) => text.match(/[\p{L}\p{N}'’]+/gu) ?? [];
var bucket = (n, cuts) => {
  let k = 0;
  while (k < cuts.length && n > cuts[k]) k++;
  return k;
};
function pieceFeatures(text, { part, turnRole } = {}) {
  const t = text ?? "", words = wordsIn2(t), f = [];
  const add2 = (k, v) => {
    if (v !== void 0 && v !== null && v !== "" && v !== false) f.push(k + "=" + v);
  };
  add2("w1", fw(words[0] ?? "") ?? "<none>");
  add2("w2", fw(words[1] ?? "") ?? "<none>");
  add2("w12", (fw(words[0] ?? "") ?? "") + "_" + (fw(words[1] ?? "") ?? ""));
  add2("wl", fw(words.at(-1) ?? ""));
  add2("len", bucket(words.length, [1, 2, 4, 8, 15, 30, 60]));
  add2("end", /\?\s*["'”)]*\s*$/u.test(t) ? "?" : /!\s*$/u.test(t) ? "!" : /:\s*$/u.test(t) ? ":" : /\.\s*$/u.test(t) ? "." : "none");
  add2("q", /\?/u.test(t));
  add2("colon", /:/u.test(t));
  add2("nl", /\n/u.test(t.trim()));
  add2("quote", /["“”]/u.test(t));
  add2("list", /^\s*(?:[-*•]|\d+[.)]|\(?[a-zA-Z][.)])\s/u.test(t));
  add2("caps", words.length > 1 && words.every((w) => w === w.toUpperCase() && /\p{L}/u.test(w)));
  add2("comma", /,/u.test(t));
  if (part) {
    add2("heading", !!part.heading);
    add2("pidx", bucket(part.indexInTurn ?? 0, [0, 1, 3]));
  }
  if (turnRole) add2("role", turnRole);
  for (const w of new Set(words.map(fw).filter((x) => x && !x.startsWith("#")))) f.push("fw=" + w);
  return f;
}
function nodeFeatures(n) {
  if (!n) return ["node=none"];
  const f = ["nk=" + n.kind];
  const add2 = (k, v) => {
    if (v !== void 0 && v !== null && v !== "" && v !== false) f.push(k + "=" + v);
  };
  add2("tense", n.tense);
  add2("aspect", n.aspect);
  add2("modality", n.modality);
  add2("polarity", n.polarity);
  add2("copula", !!n.copula);
  add2("hyp", !!n.hypothetical);
  add2("finite", !!n.finite);
  add2("sign", n.sign);
  for (const [k, v] of n.slots) {
    if (v.atom) add2("atom", k + ":" + v.atom);
    else if (v.node) add2("slot", k + ":" + v.node.kind);
    else if (v.word) add2("slot", k + ":word");
  }
  const concept = lower2(n.concept);
  if (concept) {
    const verb = tables.verbs.get(concept);
    if (verb) {
      add2("cverb", concept);
      for (const k of ["rule", "request", "type", "wish", "speaker"]) add2("v" + k, one(verb, k));
    } else add2("cpos", fw(concept));
  } else if (n.names?.length) add2("cpos", "name");
  return f;
}
var model;
function loadModel() {
  if (model !== void 0) return model;
  const file = "bundled model/goalscore";
  const text = asset("model/goalscore");
  model = text === void 0 ? null : JSON.parse(text);
  if (!model && (stackOn("goalsplit") || stackOn("goaltype"))) console.error("goalscore: no model at " + file + "; the rules choose");
  return model;
}
var flipAt = null;
var logging = () => define_process_env_default.SOP_GOAL_GOALSCORE_LOG === "on";
var segFeatureList = (point, feats, ruleCut) => {
  const base = [...feats, "rule=" + ruleCut];
  return ["p=" + point, "bias", ...base.map((f) => point + "|" + f), ...base];
};
function segProb(features, weights = loadModel()?.seg) {
  if (!weights) return null;
  let s = 0;
  for (const x of features) s += weights[x] ?? 0;
  return 1 / (1 + Math.exp(-s));
}
function segDecide(memory, point, feats, ruleCut) {
  memory.segCount ??= 0;
  const i = memory.segCount++;
  let cut = ruleCut, p = null;
  const features = segFeatureList(point, feats, ruleCut);
  if (flipAt === i) cut = !ruleCut;
  else if (stackOn("goalsplit")) {
    p = segProb(features);
    const min = Number(define_process_env_default.SOP_GOAL_SEGMIN ?? loadModel()?.margins?.seg ?? 0.5);
    if (p !== null) cut = ruleCut ? !(1 - p >= min) : p >= min;
    memory.stats.goalsplit ??= { kept: 0, changed: 0 };
    memory.stats.goalsplit[cut === ruleCut ? "kept" : "changed"]++;
  }
  if (logging()) (memory.segLog ??= []).push({ i, point, features, rule: ruleCut, cut, p, turn: (memory.turns?.length ?? 1) - 1 });
  return cut;
}
var typeMargin = () => Number(define_process_env_default.SOP_GOAL_TYPEMARGIN ?? loadModel()?.margins?.type ?? 0);
var innerMargin = () => Number(define_process_env_default.SOP_GOAL_INNERMARGIN ?? loadModel()?.margins?.inner ?? 0);
var ALLOWED = {
  request: ["task", "query", "constraint"],
  question: ["query", "task"],
  statement: ["info", "profile", "opinion", "intention", "constraint"],
  fragment: ["query", "info"]
};
function allowedTypes(mood, kind) {
  if (kind === "suggestion") return ["suggestion", "query", "task"];
  const list = ALLOWED[mood];
  return list && list.includes(kind) ? list : null;
}
var typeFeatureList = (feats, kind) => {
  const base = [...feats, "rule=" + kind];
  return ["bias", ...base, ...base.map((f) => "r:" + kind + "|" + f)];
};
function scoreTypes(features, types2, weights = loadModel()?.type) {
  if (!weights) return null;
  const s = types2.map((t) => features.reduce((sum, x) => sum + (weights[x]?.[t] ?? 0), 0));
  const top = Math.max(...s), e = s.map((x) => Math.exp(x - top)), z = e.reduce((a, b) => a + b, 0);
  return types2.map((type, k) => ({ type, p: e[k] / z }));
}
function typeDecide(memory, { unit: unit2, root, kind, feats, head }) {
  const types2 = allowedTypes(unit2.mood === "fragment" || unit2.kind === "thing" ? "fragment" : unit2.mood, kind);
  if (!types2) return kind;
  const features = typeFeatureList(feats, kind);
  let chosen2 = kind, scores2 = null;
  if (stackOn("goaltype")) {
    scores2 = scoreTypes(features, types2);
    if (scores2) {
      const best = scores2.reduce((a, b) => b.p > a.p ? b : a), pRule = scores2.find((x) => x.type === kind)?.p ?? 0;
      if (best.p - pRule >= typeMargin()) chosen2 = best.type;
      memory.stats.goaltype ??= { kept: 0, changed: 0 };
      memory.stats.goaltype[chosen2 === kind ? "kept" : "changed"]++;
    }
  }
  if (logging()) (memory.typeLog ??= []).push({ types: types2, features, rule: kind, chosen: chosen2, head, turn: (memory.turns?.length ?? 1) - 1 });
  return chosen2;
}
function innerAllowed(kind, rule) {
  if (kind === "thing") return rule === "task" ? ["task", "query", "info"] : ["query", "info"].includes(rule) ? ["query", "info"] : null;
  if (kind === "event") return ["task", "info", "query"].includes(rule) ? ["task", "info", "query"] : null;
  return null;
}
function innerTypeDecide(memory, { node: n, key, owner, goal, goalKind, rule }) {
  const types2 = innerAllowed(n.kind, rule);
  if (!types2) return rule;
  const feats = [
    "inner",
    "key=" + key,
    "owner=" + (owner?.kind ?? "none"),
    "ownerType=" + (owner?.type ?? "none"),
    "goal=" + goalKind,
    ...nodeFeatures(n),
    ...n.target || n.copiedFrom ? ["bound"] : [],
    ...n.kind === "ref" ? ["ref=" + (n.refKind ?? "")] : [],
    ...pieceFeatures(goal?.unit?.part?.text ?? "").filter((f) => !f.startsWith("fw="))
  ];
  const features = typeFeatureList(feats, rule).map((f) => "i:" + f);
  let chosen2 = rule;
  if (stackOn("goaltype")) {
    const scores2 = scoreTypes(features, types2);
    if (scores2) {
      const best = scores2.reduce((a, b) => b.p > a.p ? b : a), pRule = scores2.find((x) => x.type === rule)?.p ?? 0;
      if (best.p - pRule >= innerMargin()) chosen2 = best.type;
      memory.stats.goaltypeInner ??= { kept: 0, changed: 0 };
      memory.stats.goaltypeInner[chosen2 === rule ? "kept" : "changed"]++;
    }
  }
  if (logging()) (memory.typeLog ??= []).push({ inner: true, types: types2, features, rule, chosen: chosen2, head: lower2(n.concept ?? "") || (n.names ?? []).map((x) => lower2(String(x))).join("_"), turn: (memory.turns?.length ?? 1) - 1 });
  return chosen2;
}

// lib/reader-units.mjs
init_define_process_env();
await init_syntax();
var LETTER2 = /^\p{L}$/u;
var AFTER = /[\p{L}\p{N}]/u;
var LINKING = [["such", "as"]];
var UNIT_KINDS = ["abbr", "such"];
function unitGroups(text, kinds2 = UNIT_KINDS) {
  const ws = wordsOf(text), groups = [];
  for (let i = 0; i < ws.length; i++) {
    if (kinds2.includes("abbr") && LETTER2.test(ws[i].text) && text[ws[i].end] === "." && !(i > 0 && LETTER2.test(ws[i - 1].text) && text.slice(ws[i - 1].end, ws[i].start) === ".")) {
      let j = i;
      while (j + 1 < ws.length && LETTER2.test(ws[j + 1].text) && text.slice(ws[j].end, ws[j + 1].start) === "." && text[ws[j + 1].end] === ".") j++;
      if (j > i && !AFTER.test(text[ws[j].end + 1] ?? "")) {
        groups.push({ first: i, last: j, text: text.slice(ws[i].start, ws[j].end + 1) });
        i = j;
        continue;
      }
    }
    const pair = kinds2.includes("such") && LINKING.find((p) => i + p.length <= ws.length && p.every((w, k) => ws[i + k].text.toLowerCase() === w) && p.slice(1).every((_, k) => !text.slice(ws[i + k].end, ws[i + k + 1].start).trim()));
    if (pair) {
      groups.push({ first: i, last: i + pair.length - 1, text: ws.slice(i, i + pair.length).map((w) => w.text).join(" ") });
      i += pair.length - 1;
    }
  }
  return groups;
}
function joinInput({ words, gaps }, groups, stations = null) {
  const out = { words: [], gaps: [gaps[0]] };
  const post = stations ? [] : null;
  let g = 0;
  for (let i = 0; i < words.length; i++) {
    const unit2 = groups[g]?.first === i ? groups[g++] : null;
    const last = unit2 ? unit2.last : i;
    out.words.push(unit2 ? unit2.text : words[i]);
    out.gaps.push(gaps[last + 1]);
    if (post) post.push(stations[last]);
    i = last;
  }
  if (post) out.stations = post;
  return out;
}
function expandMoves(moves, groups) {
  const size2 = new Map(groups.map((u, k) => [u.first - groups.slice(0, k).reduce((s, v) => s + v.last - v.first, 0), u.last - u.first + 1]));
  const out = [];
  let p = 0;
  for (const m of moves) {
    if (m.op !== "place") {
      out.push(m);
      continue;
    }
    for (let r = 0; r < (size2.get(p) ?? 1); r++) out.push(m);
    p++;
  }
  return out;
}
function unitWorker(worker) {
  return { ...worker, ask(request) {
    const { units, ...rest } = request;
    if (!units?.length || !rest.words || rest.force) return worker.ask(rest);
    const joined = joinInput(rest, units, rest.stations ?? null);
    return worker.ask({ ...rest, ...joined }).then((res) => {
      const fix = (path) => path?.moves ? { ...path, moves: expandMoves(path.moves, units) } : path;
      return { ...res, greedy: fix(res.greedy), nbest: Array.isArray(res.nbest) ? res.nbest.map(fix) : res.nbest };
    });
  } };
}
function readerUnitKinds(fallback = []) {
  const env = define_process_env_default.SOP_NLU_READER_UNITS;
  if (env === "1") return UNIT_KINDS;
  if (env === "0") return [];
  if (env) return env.split(",").map((s) => s.trim()).filter((k) => UNIT_KINDS.includes(k));
  return fallback === true ? UNIT_KINDS : Array.isArray(fallback) ? fallback : [];
}

// strategies/goal-rules/linkscore.mjs
init_define_process_env();
await init_portable_assets();
init_switches();
var lower3 = (text) => (text ?? "").toLowerCase();
var vals = (wire, key) => wire.slots.filter(([k]) => k === key).map(([, raw]) => JSON.parse(raw));
var refs = (wire, key) => wire.slots.filter(([k, raw]) => (!key || k === key) && raw.startsWith("$")).map(([, raw]) => raw.slice(1));
var FACTS = [
  "person",
  "name",
  "living",
  "thing",
  "physical",
  "time_point",
  "time_value",
  "time_word",
  "quantity",
  "express_verb",
  "clause",
  "clause_theme",
  "after_verb",
  "passive",
  "thing_host",
  "event",
  "partitive",
  "thing_action"
];
function standFor(ctx, wire, depth = 0) {
  if (!wire || depth > 4) return null;
  if (wire.type === "syntax.coordination") return standFor(ctx, ctx.byId.get(refs(wire, "conjunct")[0]), depth + 1);
  const key = wire.type === "syntax.clause" ? "verb" : wire.type === "syntax.nominal" ? "head" : null;
  if (!key) return null;
  const text = vals(wire, key).at(-1);
  return text ? lower3(text.split(/\s+/u).at(-1)) : null;
}
var shape2 = (w) => !w ? "none" : /^\d/u.test(w) ? "num" : /^\p{Lu}/u.test(w) ? "cap" : /^\p{L}+$/u.test(w) ? "word" : "other";
function linkFeatures(ctx, w, site = {}, facts = {}) {
  const { rel, target, host } = site;
  const words = ctx.partWords ?? [];
  const at2 = rel ? ctx.first.get(rel.id) ?? -1 : -1;
  const markerText = rel?.repaired && stackOn("segcrash") ? rel.repaired.marker ?? "" : rel ? vals(rel, "marker").join(" ") : "";
  const markerLen = rel ? markerText.split(/\s+/u).filter(Boolean).length : 1;
  const tFirst = target ? ctx.first.get(target.id) ?? -1 : -1;
  const head = standFor(ctx, target);
  const rawHead = target ? (vals(target.type === "syntax.coordination" ? ctx.byId.get(refs(target, "conjunct")[0]) ?? target : target, target.type === "syntax.clause" ? "verb" : "head").at(-1) ?? "").split(/\s+/u).at(-1) : "";
  const f = [];
  const add2 = (name, value) => {
    if (value !== void 0 && value !== null && value !== "") f.push(name + "=" + value);
  };
  add2("type", target?.type?.replace("syntax.", "") ?? "none");
  add2("h", head);
  if (head && head.length > 4) add2("suf", head.slice(-3));
  add2("shape", shape2(rawHead));
  add2("first", tFirst >= 0 ? lower3(words[tFirst]) : null);
  add2("prev", at2 > 0 ? lower3(words[at2 - 1]) : "<s>");
  add2("next", at2 >= 0 ? lower3(words[at2 + markerLen]) ?? "</s>" : null);
  add2("hostkind", host?.kind);
  add2("host", host?.concept ? lower3(host.concept).split("-")[0] : host?.names?.length ? "name" : null);
  add2("deps", target?.type === "syntax.nominal" ? Math.min(vals(target, "dependent").length, 2) : null);
  for (const k of FACTS) if (facts[k]) f.push("fact=" + k);
  return ["w=" + w, "bias", ...f, ...f.map((x) => w + "|" + x)];
}
var model2;
function loadModel2() {
  if (model2 !== void 0) return model2;
  const file = "bundled model/linkscore";
  const text = asset("model/linkscore");
  model2 = text === void 0 ? null : JSON.parse(text);
  if (!model2) console.error("linkscore: no model at " + file + "; the first candidate is kept");
  return model2;
}
function scoreRoles(features, roles, weights = loadModel2()?.weights) {
  if (!weights) return null;
  const s = roles.map((r) => features.reduce((sum, x) => sum + (weights[x]?.[r] ?? 0), 0));
  const top = Math.max(...s), e = s.map((x) => Math.exp(x - top)), z = e.reduce((a, b) => a + b, 0);
  return roles.map((role, k) => ({ role, p: e[k] / z }));
}
function chooseRole(ctx, w, options, facts) {
  const roles = options.map((o) => o.label);
  if (roles.length < 2) return void 0;
  const features = linkFeatures(ctx, w, ctx.site, facts);
  const scores2 = scoreRoles(features, roles);
  if (!scores2) return void 0;
  const best = scores2.reduce((a, b) => b.p > a.p ? b : a);
  const min = Number(define_process_env_default.SOP_GOAL_LINKSCORE_MIN ?? 0);
  ctx.memory.stats.linkscore ??= { kept: 0, changed: 0, unsure: 0 };
  if (best.p < min) {
    ctx.memory.stats.linkscore.unsure++;
    return void 0;
  }
  ctx.memory.stats.linkscore[best.role === roles[0] ? "kept" : "changed"]++;
  return { choice: options[roles.indexOf(best.role)], scores: scores2 };
}
function logLinkDecision(ctx, w, roles, facts) {
  if (define_process_env_default.SOP_GOAL_LINKSCORE_LOG !== "on") return;
  (ctx.memory.linkExamples ??= []).push({ wire: ctx.site?.rel?.id ?? null, w, roles, features: linkFeatures(ctx, w, ctx.site, facts) });
}

// strategies/goal-rules/arith.mjs
init_define_process_env();
var OPERATORS = /* @__PURE__ */ new Map([
  ["plus", "add"],
  ["+", "add"],
  ["and", null],
  ["minus", "subtract"],
  ["-", "subtract"],
  ["\u2212", "subtract"],
  ["less", null],
  ["times", "multiply"],
  ["x", "multiply"],
  ["\xD7", "multiply"],
  ["*", "multiply"],
  ["multiplied by", "multiply"],
  ["divided by", "divide"],
  ["over", null],
  ["/", "divide"],
  ["\xF7", "divide"]
]);
var operationOf = (word) => OPERATORS.get((word ?? "").toLowerCase().trim().replace(/\s+/gu, " ")) ?? null;
var NUM = String.raw`\d+(?:\.\d+)?`;
function inlineExpression(text) {
  const t = (text ?? "").trim();
  if (/^\d{4}-\d{2}(?:-\d{2})?$/u.test(t)) return null;
  const m = new RegExp(String.raw`^(${NUM})\s*([+\-−*×x/÷])\s*(${NUM})((?:\s*[+\-−*×x/÷]\s*${NUM})*)$`, "u").exec(t);
  if (!m) return null;
  const signs = t.match(/[+\-−*×x/÷]/gu);
  if (signs.some((s) => s !== m[2])) return null;
  const operation = operationOf(m[2]);
  return operation ? { operation, operands: t.match(new RegExp(NUM, "gu")).map(Number) } : null;
}
var isOperand = (v) => v?.num !== void 0 || v?.word !== void 0 && !!numberOf2(v.word) && ["numeral", "cardinal"].includes(numberOf2(v.word).kind) || !!v?.node?.operation;

// strategies/goal-rules/dates.mjs
init_define_process_env();
var ISO = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/u;
function isoDate(text) {
  const m = ISO.exec(String(text ?? "").trim());
  return m ? { year: Number(m[1]), month: Number(m[2]), ...m[3] ? { day: Number(m[3]) } : {} } : null;
}
function dateExists({ year, month, day }) {
  if (month !== void 0 && (month < 1 || month > 12)) return false;
  if (day === void 0) return true;
  const d = new Date(Date.UTC(year ?? 2e3, (month ?? 1) - 1, day));
  return day >= 1 && d.getUTCMonth() === (month ?? 1) - 1 && d.getUTCDate() === day;
}
var MONTHS = /* @__PURE__ */ new Map();
for (let m = 0; m < 12; m++) for (const style of ["long", "short"]) {
  const name = new Intl.DateTimeFormat("en", { month: style, timeZone: "UTC" }).format(new Date(Date.UTC(2e3, m, 15))).toLowerCase();
  MONTHS.set(name, m + 1);
  MONTHS.set(name.replace(/\.$/u, ""), m + 1);
}
var monthOf = (word) => MONTHS.get(String(word ?? "").toLowerCase().replace(/\.$/u, "")) ?? null;
var yearLike = (v) => Number.isInteger(v) && v >= 1e3 && v <= 2099;
function dateNode(parts2, written, extra = {}) {
  if (!dateExists(parts2)) {
    const n2 = node("thing", { sign: "known", concept: "date", ...extra });
    n2.names.push(written);
    return n2;
  }
  const n = node("thing", { type: "info", sign: "new", concept: "date", ...extra });
  for (const key of ["year", "month", "day"]) if (parts2[key] !== void 0) put(n, key, { num: parts2[key] });
  return n;
}

// strategies/goal-rules/clauses.mjs
var segFeats = (ctx, info, word, n) => [
  ...pieceFeatures(ctx.pieceText, { part: ctx.part, turnRole: ctx.part.role }),
  "mood=" + (info?.mood ?? "none"),
  ...word ? ["link=" + (fw(word) ?? "")] : [],
  ...n ? nodeFeatures(n) : []
];
var lower4 = (text) => (text ?? "").toLowerCase();
var vals2 = (wire, key) => wire.slots.filter(([k]) => k === key).map(([, raw]) => JSON.parse(raw));
var val = (wire, key) => vals2(wire, key)[0];
var refs2 = (wire, key) => wire.slots.filter(([k, raw]) => (!key || k === key) && raw.startsWith("$")).map(([, raw]) => raw.slice(1));
var formOf = (wire) => wire.slots.find(([k]) => k === "form")?.[1];
var capitalised = (word) => /^\p{Lu}/u.test(word);
var grammarOn = () => define_process_env_default.SOP_GOAL_GRAMMAR !== "off";
var coordinationOn = () => define_process_env_default.SOP_GOAL_COORDINATION !== "off";
var LEAD = /* @__PURE__ */ new Set(["and", "so", "but", "ok", "okay", "oh", "well", "then", "also", "um", "uh", "hmm", "now"]);
function opensAsking(text) {
  const words = (text.match(/[\p{L}\p{N}'’]+/gu) ?? []).map(lower4);
  let i = 0;
  while (i < words.length - 1 && LEAD.has(words[i])) i++;
  return isClass(words[i] ?? "", "question") && !["a", "an"].includes(words[i + 1]) && !/!\s*$/u.test(text);
}
var asksPiece = (text) => /\?\s*$/u.test(text) || stackOn("typeasks") && opensAsking(text);
function convertPiece(memory, part, piece) {
  if (piece.attachment) {
    const n = node("attachment", { text: piece.text, cue: piece.cue, part: part.index, position: 0, sign: "new" });
    memory.mentions.push({ node: n, part: part.index, turn: part.turn, position: 0, role: "subject", number: "singular", personLike: false, attachment: true });
    return [{ kind: "attachment", node: n, mood: "attachment", part, position: 0, flags: {} }];
  }
  if (!piece.sop) {
    count(memory, "unreadPieces");
    return [];
  }
  let wires;
  try {
    wires = parseCircuit(piece.sop);
  } catch {
    count(memory, "unreadPieces");
    return [];
  }
  const ctx = {
    memory,
    part,
    wires,
    byId: new Map(wires.map((w) => [w.id, w])),
    pos: /* @__PURE__ */ new Map(),
    first: /* @__PURE__ */ new Map(),
    units: [],
    relsFrom: /* @__PURE__ */ new Map(),
    words: []
  };
  ctx.abbr = new Set(stackOn("dotted") ? unitGroups(piece.text, ["abbr"]).filter((g) => EXAMPLE_ABBR.has(g.text.toLowerCase())).flatMap((g) => Array.from({ length: g.last - g.first + 1 }, (_, k) => g.first + k)) : []);
  const check = validateSyntax(piece.text, piece.sop);
  ctx.last = /* @__PURE__ */ new Map();
  for (const { wire, key, first: first2, last } of check.placements) {
    ;
    (ctx.pos.get(wire) ?? ctx.pos.set(wire, []).get(wire)).push({ key, first: first2 });
    ctx.first.set(wire, Math.min(ctx.first.get(wire) ?? Infinity, first2));
    ctx.last.set(wire, Math.max(ctx.last.get(wire) ?? -1, last));
  }
  repairs(ctx);
  wires = ctx.wires;
  for (const w of wires) if (w.type === "syntax.relation") {
    const from = refs2(w, "from")[0];
    (ctx.relsFrom.get(from) ?? ctx.relsFrom.set(from, []).get(from)).push(w);
  }
  ctx.words = piece.text.split(/\s+/u);
  ctx.titleCase = !!part.shoutedText && grammarOn();
  ctx.spans = wordsOf(piece.text);
  ctx.pieceText = piece.text;
  const partWords2 = ctx.spans.map((w) => lower4(w.text));
  ctx.partWords = partWords2;
  ctx.scope = /* @__PURE__ */ new Set();
  for (const { row, at: at2 } of sequencesIn(partWords2)) if (one(row, "mark") === "scope") for (let k = 0; k < row.words.length; k++) ctx.scope.add(at2 + k);
  const tied = /* @__PURE__ */ new Set();
  for (const w of wires) {
    if (w.type === "syntax.relation") refs2(w, "to").forEach((id) => tied.add(id));
    else refs2(w).forEach((id) => tied.add(id));
  }
  let roots = wires.filter((w) => !tied.has(w.id) && (w.type === "syntax.clause" || w.type === "syntax.coordination"));
  if (!roots.length) roots = wires.filter((w) => !tied.has(w.id) && w.type === "syntax.nominal");
  for (const root of roots) {
    try {
      convertRoot(ctx, root);
    } catch (error) {
      count(memory, "pass1Errors");
      memory.lastError = error.stack;
    }
  }
  return ctx.units.sort((a, b) => a.position - b.position);
}
function repairs(ctx) {
  let wires = ctx.wires;
  const drop3 = (ids) => {
    wires = wires.filter((w) => !ids.has(w.id));
    for (const w of wires) w.slots = w.slots.filter(([, raw]) => !ids.has(raw.slice(1)));
  };
  const nominal2 = (id) => ctx.byId.get(id)?.type === "syntax.nominal";
  const unmarked = (w) => w.type === "syntax.relation" && !w.slots.some(([k]) => k === "marker");
  const replace = (x, y) => {
    const X = ctx.byId.get(x), Y = ctx.byId.get(y);
    const deps = vals2(X, "dependent"), yDeps = vals2(Y, "dependent"), base = (w) => nounBase(lower4(w)).lemma;
    const k = deps.findIndex((d) => base(d) === base(val(Y, "head") ?? ""));
    if (k >= yDeps.length && yDeps.length === Y.slots.filter(([key]) => key === "dependent").length && Y.slots.length === yDeps.length + 1) {
      const fixed2 = [...deps.slice(0, k - yDeps.length), ...yDeps, val(Y, "head"), ...deps.slice(k + 1)];
      let i = 0;
      X.slots = X.slots.map(([key, raw]) => key === "dependent" ? [key, JSON.stringify(fixed2[i++])] : [key, raw]);
      drop3(/* @__PURE__ */ new Set([y]));
      return;
    }
    const grammar = (w) => vals2(w, "dependent").filter((d) => grammarWord(d));
    if (!grammar(Y).length) {
      const places = (ctx.pos.get(x) ?? []).filter((p) => p.key === "dependent");
      const moved = vals2(X, "dependent").map((d, i) => [d, places[i]]).filter(([d]) => grammarWord(d));
      Y.slots.unshift(...moved.map(([d]) => ["dependent", JSON.stringify(d)]));
      ctx.pos.set(y, [...moved.map(([, p]) => p ?? { key: "dependent", first: -1 }), ...ctx.pos.get(y) ?? []]);
    }
    for (const w of wires) if (w.id !== y) w.slots = w.slots.map(([k2, raw]) => raw === "$" + x && !(w.type === "syntax.relation" && k2 === "from") ? [k2, "$" + y] : [k2, raw]);
    const gone = /* @__PURE__ */ new Set([x, ...wires.filter((w) => w.type === "syntax.relation" && (refs2(w, "from")[0] === x || refs2(w, "to")[0] === x)).map((w) => w.id)]);
    drop3(gone);
  };
  const repairWord = (w) => one(rowOf(lower4(w), "discourse") ?? { attrs: {} }, "repair") === "yes";
  for (const clause2 of wires.filter((w) => w.type === "syntax.clause" && vals2(w, "discourse").some(repairWord))) {
    const r = wires.find((w) => unmarked(w) && nominal2(refs2(w, "from")[0]) && nominal2(refs2(w, "to")[0]) && (ctx.first.get(refs2(w, "from")[0]) ?? Infinity) < (ctx.first.get(refs2(w, "to")[0]) ?? -1));
    if (!r) continue;
    const [x, y] = [refs2(r, "from")[0], refs2(r, "to")[0]];
    const i = clause2.slots.findIndex(([k, raw]) => k === "discourse" && repairWord(JSON.parse(raw)));
    clause2.slots.splice(i, 1);
    drop3(/* @__PURE__ */ new Set([r.id]));
    replace(x, y);
  }
  for (const m of wires.filter((w) => w.type === "syntax.clause" && one(tables.verbs.get(mainVerb(val(w, "verb") ?? "").lemma) ?? { attrs: {} }, "repair") === "yes")) {
    const subject = refs2(m, "subject")[0], [y, ...more] = refs2(m, "complement");
    if (!subject || !y || more.length || lower4(val(ctx.byId.get(subject), "head")) !== "i" || !nominal2(y)) continue;
    if (m.slots.some(([k]) => !["form", "verb", "subject", "complement"].includes(k))) continue;
    const at2 = ctx.first.get(subject);
    const linked = wires.find((w) => unmarked(w) && refs2(w, "to")[0] === y && nominal2(refs2(w, "from")[0]));
    const x = linked ? refs2(linked, "from")[0] : wires.find((w) => w.type === "syntax.nominal" && w.id !== subject && ctx.last.get(w.id) === at2 - 1)?.id;
    if (!x) continue;
    drop3(/* @__PURE__ */ new Set([m.id, subject, ...wires.filter((w) => w.type === "syntax.relation" && (refs2(w, "to")[0] === m.id || refs2(w, "from")[0] === m.id)).map((w) => w.id), ...linked ? [linked.id] : []]));
    replace(x, y);
  }
  for (const k of wires.filter((w) => w.type === "syntax.coordination" && !w.slots.some(([key]) => key === "conjunction"))) {
    const [a, b, ...rest] = refs2(k, "conjunct").map((id) => ctx.byId.get(id));
    if (rest.length || a?.type !== "syntax.clause" || b?.type !== "syntax.clause") continue;
    if (lower4(val(a, "verb")) !== lower4(val(b, "verb")) || refs2(a, "complement").length || refs2(b, "subject").length) continue;
    b.slots.unshift(...a.slots.filter(([key]) => key === "auxiliary" || key === "subject"));
    const form = a.slots.find(([key]) => key === "form");
    b.slots = b.slots.map(([key, raw]) => key === "form" ? form : [key, raw]);
    drop3(/* @__PURE__ */ new Set([a.id]));
    for (const w of wires) if (w.id !== k.id) w.slots = w.slots.map(([key, raw]) => raw === "$" + k.id ? [key, "$" + b.id] : [key, raw]);
    drop3(/* @__PURE__ */ new Set([k.id]));
  }
  for (const r of wires.filter((w) => w.type === "syntax.relation" && ["'s", "\u2019s"].includes(val(w, "marker")))) {
    const X = ctx.byId.get(refs2(r, "from")[0]), Y = ctx.byId.get(refs2(r, "to")[0]);
    if (X?.type !== "syntax.nominal" || Y?.type !== "syntax.nominal") continue;
    if (X.slots.length !== 1) {
      if (stackOn("titleowner")) titleOwner(ctx, wires, r, X, Y, drop3);
      continue;
    }
    const [xh, yh] = [val(X, "head") ?? "", val(Y, "head") ?? ""];
    if (!capitalised(xh) || !capitalised(yh) || /\s/u.test(xh + yh) || vals2(Y, "dependent").some((d) => !rowOf(lower4(d), "article"))) continue;
    if (wires.some((w) => w !== r && w.type === "syntax.relation" && refs2(w, "from")[0] === Y.id)) continue;
    X.slots = [...Y.slots.filter(([k]) => k === "dependent"), ["head", JSON.stringify(`${yh}${val(r, "marker")} ${xh}`)]];
    ctx.pos.set(X.id, [...ctx.pos.get(Y.id) ?? []]);
    for (const w of wires) w.slots = w.slots.map(([k, raw]) => raw === "$" + Y.id && w !== r ? [k, "$" + X.id] : [k, raw]);
    drop3(/* @__PURE__ */ new Set([r.id, Y.id]));
  }
  for (const X of wires.filter((w) => w.type === "syntax.nominal" && rowOf(lower4(val(w, "head") ?? ""), "clock"))) {
    const deps = vals2(X, "dependent"), last = deps[deps.length - 1];
    if (!/^\d{1,2}(?:[:.]\d\d)?$/u.test(last ?? "")) continue;
    let seen = 0;
    X.slots = X.slots.filter(([k]) => k !== "dependent" || ++seen < deps.length).map(([k, raw]) => k === "head" ? [k, JSON.stringify(last + lower4(JSON.parse(raw)).replaceAll(".", ""))] : [k, raw]);
    const places = ctx.pos.get(X.id) ?? [], dp = places.filter((p) => p.key === "dependent"), lastPlace = dp[dp.length - 1];
    ctx.pos.set(X.id, places.filter((p) => p !== lastPlace).map((p) => p.key === "head" && lastPlace ? { ...p, first: lastPlace.first } : p));
  }
  if (wires.length === ctx.wires.length) return;
  ctx.wires = wires;
  ctx.byId = new Map(wires.map((w) => [w.id, w]));
}
function convertRoot(ctx, root) {
  if (root.type === "syntax.coordination") {
    const conjuncts = refs2(root, "conjunct").map((id) => ctx.byId.get(id));
    if (conjuncts.every((c) => c?.type === "syntax.clause")) {
      let subject = null;
      const before4 = ctx.units.length;
      for (const c of conjuncts) {
        const unit2 = clauseUnit(ctx, c, { inheritedSubject: refs2(c, "subject").length || formOf(c) === "imperative" ? null : subject, extraRelations: ctx.relsFrom.get(root.id) ?? [] });
        subject = unit2?.subjectValues ?? subject;
      }
      if (stackOn("goalor") && lower4(vals2(root, "conjunction")[0] ?? "") === "or") alternativeGoals(ctx, before4);
      return;
    }
  }
  if (root.type === "syntax.clause") return clauseUnit(ctx, root, {});
  const values = convertArg(ctx, root.id, "subject", null, { mood: "fragment" });
  const all = values.filter((v) => v.node).map((v) => v.node);
  const cutThings = all.length > 1 ? segDecide(ctx.memory, "coord-things", segFeats(ctx, { mood: "fragment" }, "and", all[0]), coordinationOn()) : true;
  const things = all.slice(0, cutThings ? void 0 : 1), coordinated = things.length > 1 ? {} : void 0;
  things.forEach((n, i) => ctx.units.push({
    kind: "thing",
    node: n,
    mood: "fragment",
    form: "fragment",
    flags: {},
    part: ctx.part,
    position: (ctx.first.get(root.id) ?? 0) + i * 1e-3,
    question: asksPiece(ctx.part.text),
    coordinated
  }));
  if (things.length > 1) count(ctx.memory, "coordinatedThingsAsGoals", things.length - 1);
}
function alternativeGoals(ctx, before4) {
  const made = ctx.units.slice(before4);
  const clauses = made.filter((u) => u.kind === "clause" && u.node);
  if (clauses.length < 2) return;
  const first2 = clauses[0];
  const choice = node("event", { concept: null, mood: first2.mood, part: ctx.part.index, position: first2.position });
  for (const u of clauses) put(choice, "either", { node: u.node });
  ctx.units.splice(before4, made.length, ...made.filter((u) => !clauses.includes(u)), { ...first2, node: choice });
  count(ctx.memory, "alternativeGoals", clauses.length);
}
function holds(name, facts) {
  return !!facts[name];
}
function fromTable(rows2, facts, match) {
  return rows2.find((row) => Object.entries(match).every(([k, v]) => one(row, k) === v) && (row.attrs.when ?? []).every((c) => holds(c, facts)) && !(row.attrs.unless ?? []).some((c) => holds(c, facts)));
}
function clauseUnit(ctx, clause2, { inheritedSubject, extraRelations = [] }) {
  const discourse = vals2(clause2, "discourse");
  const position = ctx.first.get(clause2.id) ?? 0;
  const forRels = stackOn("thanksfor") && discourse.length && !val(clause2, "verb") && !refs2(clause2, "subject").length && !refs2(clause2, "complement").length ? (ctx.relsFrom.get(clause2.id) ?? []).filter((r) => lower4(vals2(r, "marker").join(" ")) === "for") : [];
  let result, made;
  if (forRels.length) {
    const before4 = ctx.units.length;
    made = discourseUnits(ctx, discourse, position);
    const unit2 = ctx.units.slice(before4).filter((u) => u.kind === "expressive").at(-1);
    if (unit2) ctx.relsFrom.set(clause2.id, (ctx.relsFrom.get(clause2.id) ?? []).filter((r) => !forRels.includes(r)));
    result = convertClause(ctx, clause2, { inheritedSubject, extraRelations });
    if (unit2) expressiveFor(ctx, forRels, unit2);
  } else {
    result = convertClause(ctx, clause2, { inheritedSubject, extraRelations });
    made = discourseUnits(ctx, discourse, position);
  }
  void made;
  if (ctx.insitu && result.mood === "statement" && result.node) {
    result = { ...result, mood: "question" };
    count(ctx.memory, "insituQuestions");
  }
  ctx.insitu = false;
  if (result.mood === "expressive" || !result.node) return result;
  for (const w of discourse.flatMap(splitWords).map(lower4)) {
    const row = nuanceRow(w);
    if (row && result.node.kind === "event") putNuance(result.node, row);
  }
  const split = result.node.splitThemes;
  if (split?.length > 1) {
    const moved = split.slice(1);
    moved.forEach((inner, i) => {
      const copy = node(result.node.kind), uid = copy.uid;
      Object.assign(copy, result.node, { uid, splitThemes: null, slots: result.node.slots.filter(([k]) => k !== "theme").concat([["theme", { node: inner }]]) });
      ctx.units.push({ kind: "clause", ...result, node: copy, part: ctx.part, position: position + (i + 1) * 1e-3 });
    });
    result.node.slots = result.node.slots.filter(([k, v]) => !(k === "theme" && moved.includes(v.node)));
    result.node.splitThemes = null;
    count(ctx.memory, "coordinatedClausesAsGoals", moved.length);
  }
  ctx.units.push({ kind: result.mood === "fragment" ? "fragment" : "clause", ...result, part: ctx.part, position });
  return result;
}
var FACT_LINKS = /* @__PURE__ */ new Set(["while", "whereas"]);
function askedClause(ctx, clause2) {
  const heads = ["subject", "complement"].flatMap((k) => refs2(clause2, k)).map((id) => ctx.byId.get(id)).filter((w) => w?.type === "syntax.nominal").flatMap((w) => [...vals2(w, "head"), ...vals2(w, "dependent")]);
  return [...vals2(clause2, "modifier"), ...heads].flatMap(splitWords).some((w) => isClass(lower4(w), "question"));
}
function factClause(ctx, info, target, marker) {
  const scored = stackOn("goalsplit");
  if (!(scored || stackOn("segfacts") || stackOn("segif")) || info.nested || !info.clause || target.type !== "syntax.clause" || formOf(target) !== "declarative") return false;
  if (!refs2(target, "subject").length) return false;
  const m = lower4(marker);
  const auxiliaries2 = vals2(target, "auxiliary").flatMap(splitWords).map(lower4);
  const whileOk = FACT_LINKS.has(m) && info.mood === "statement";
  const ifOk = m === "if" && info.mood === "question" && info.facts.quantity_asked && !auxiliaries2.some((a) => one(tables.auxiliaries.get(a) ?? { attrs: {} }, "chain") === "modal") && !["were", "had"].includes(lower4(val(target, "verb") ?? ""));
  if (!whileOk && !ifOk) return false;
  if (!segDecide(ctx.memory, whileOk ? "fact-while" : "fact-if", segFeats(ctx, info, m, null), stackOn(whileOk ? "segfacts" : "segif"))) return false;
  const joined = whileOk;
  clauseUnit(ctx, target, {});
  count(ctx.memory, joined ? "joinedFactsAsGoals" : "conditionFactsAsGoals");
  return true;
}
function commaRelative(ctx, info, n, r, target, marker) {
  if (!(stackOn("segfacts") || stackOn("goalsplit")) || info?.nested || !["statement", "question"].includes(info?.mood) || formOf(target) !== "declarative") return false;
  if (!/^(?:which|who)$/u.test(lower4(marker))) return false;
  const at2 = ctx.first.get(r.id), span = ctx.spans?.[at2];
  if (!span || !/,\s*$/u.test(ctx.pieceText.slice(0, span.start))) return false;
  if (!segDecide(ctx.memory, "comma-relative", segFeats(ctx, info, lower4(marker), n), stackOn("segfacts"))) return false;
  clauseUnit(ctx, target, { inheritedSubject: refs2(target, "subject").length ? null : [{ node: n }] });
  count(ctx.memory, "commaRelativesAsGoals");
  return true;
}
function expressiveFor(ctx, rels, unit2) {
  for (const r of rels) {
    const target = ctx.byId.get(refs2(r, "to")[0]);
    if (!target) continue;
    const info = { ctx, clause: null, mood: "statement", relations: [], repaired: [], complements: [], facts: {} };
    const values = target.type === "syntax.clause" ? [convertClause(ctx, target, { nested: { mood: "statement", controller: null, role: "topic" } })].filter((x) => x?.node).map((x) => ({ node: x.node })) : convertArg(ctx, target.id, "topic", unit2.node, info);
    for (const v of values) put(unit2.node, "topic", v);
    if (values.length) {
      unit2.node.ownTopic = true;
      count(ctx.memory, "expressiveTopicsSaid");
    }
  }
}
function discourseUnits(ctx, discourse, position) {
  let n = 0;
  for (const phrase of discourseGroups(discourse)) {
    const words = phrase.split(/\s+/u).map(lower4);
    if (words.every((w) => isClass(w, "discourse", "silent", "yes") || isClass(w, "adverb"))) continue;
    if (!segDecide(ctx.memory, "discourse", [...segFeats(ctx, {}, null, null), ...words.map((w) => "dw=" + (fw(w) ?? ""))], true)) continue;
    ctx.units.push({
      kind: "expressive",
      node: expressiveNode(phrase),
      mood: "expressive",
      form: "fragment",
      flags: {},
      part: ctx.part,
      position: position + ctx.units.length * 1e-3 - 0.5
    });
    n++;
  }
  return n;
}
function reactionClause(ctx, target, marker) {
  if (marker || !stackOn("segreaction") || target.type !== "syntax.clause" || formOf(target) !== "fragment") return false;
  if (target.slots.some(([k]) => k !== "form" && k !== "discourse")) return false;
  const discourse = vals2(target, "discourse");
  if (!discourse.length) return false;
  if (discourseUnits(ctx, discourse, ctx.first.get(target.id) ?? 0)) count(ctx.memory, "reactionClausesAsGoals");
  return true;
}
function discourseGroups(values) {
  const groups = [];
  for (const value of values) {
    const w = lower4(value.split(/\s+/u)[0]), last = groups.at(-1);
    const addressed = last && isClass(last[0].split(/\s+/u)[0], "greeting") && !wordRows(w).length && !isVerbLemma(w);
    const lone = last && last.length === 1 && one(rowOf(last[0], "pronoun") ?? { attrs: {} }, "case") === "possessive";
    if (last && (isClass(w, "pronoun") || isClass(w, "adverb") || addressed || lone)) last.push(value);
    else groups.push([value]);
  }
  return groups.map((g) => g.join(" "));
}
function expressiveNode(phrase) {
  const words = phrase.split(/\s+/u);
  const content = words.filter((w) => !isClass(w, "pronoun") && !isClass(w, "discourse", "silent", "yes") && !isClass(w, "adverb"));
  const toYou = words.some((w) => isClass(w, "pronoun", "person", "assistant"));
  const n = node("event", { concept: toYou ? verbBase(content[0] ?? words[0]).lemma : lower4(content[0] ?? words[0]) });
  if (toYou && n.concept === "thank" && stackOn("headthanks")) n.concept = "thanks";
  if (toYou) {
    put(n, "agent", { atom: "user" });
    put(n, "recipient", { atom: "assistant" });
  } else if (isClass(content[0] ?? "", "greeting")) for (const w of content.slice(1)) put(n, "recipient", { word: w });
  return n;
}
function convertClause(ctx, clause2, options) {
  return enterWire(ctx, clause2.id, { mood: "statement", node: null }, () => convertClauseOnce(ctx, clause2, options));
}
function enterWire(ctx, id, onCycle, convert) {
  ctx.activeWires ??= /* @__PURE__ */ new Set();
  ctx.convertedWires ??= /* @__PURE__ */ new Set();
  if (ctx.activeWires.has(id)) {
    count(ctx.memory, "syntaxCycles");
    return onCycle;
  }
  if (ctx.convertedWires.has(id)) count(ctx.memory, "syntaxShared");
  ctx.activeWires.add(id);
  try {
    return convert();
  } finally {
    ctx.activeWires.delete(id);
    ctx.convertedWires.add(id);
  }
}
function convertClauseOnce(ctx, clause2, { inheritedSubject = null, extraRelations = [], nested = null }) {
  const { memory } = ctx;
  let verbWords = splitWords(val(clause2, "verb") ?? ""), verbAux = [], verbRest = [];
  if (verbWords.length > 1 && stackOn("verbwords")) {
    const at2 = (ctx.pos.get(clause2.id) ?? []).find((p) => p.key === "verb")?.first;
    let j = 0;
    while (j < verbWords.length - 1 && tables.auxiliaries.has(lower4(verbWords[j]))) j++;
    verbAux = verbWords.slice(0, j).map(lower4);
    verbRest = verbWords.slice(j + 1).map((text, k) => ({ text, first: at2 === void 0 ? -1 : at2 + j + 1 + k }));
    verbWords = [verbWords[j]];
    count(ctx.memory, "verbWordsRouted");
  }
  if (verbWords.length > 1) count(ctx.memory, "verbWordsDropped", verbWords.length - 1);
  const form = formOf(clause2), verbWord = verbWords[0], auxes = [...vals2(clause2, "auxiliary").flatMap(splitWords).map(lower4), ...verbAux];
  const negations = vals2(clause2, "negation"), discourse = vals2(clause2, "discourse");
  let modifiers = positioned(ctx, clause2, "modifier");
  if (verbRest.length) modifiers = [...modifiers, ...verbRest].sort((a, b) => a.first - b.first);
  let complements = refs2(clause2, "complement").sort((a, b) => (ctx.first.get(a) ?? 0) - (ctx.first.get(b) ?? 0));
  const relations = [...ctx.relsFrom.get(clause2.id) ?? [], ...extraRelations];
  const subjectId = refs2(clause2, "subject")[0];
  const subjectWire = ctx.byId.get(subjectId);
  const subjectHead = lower4(subjectWire && val(subjectWire, "head"));
  const verbAt = (ctx.pos.get(clause2.id) ?? []).find((p) => p.key === "verb")?.first;
  let particle = null;
  if (verbWord && verbAt !== void 0 && !tables.auxiliaries.has(lower4(verbWord))) {
    const starts = [...complements.map((id) => ctx.first.get(id)), ...relations.map((r) => ctx.first.get(r.id) ?? ctx.first.get(refs2(r, "to")[0]))].filter((x) => x !== void 0);
    const firstComp = complements.length ? ctx.first.get(complements[0]) : void 0;
    particle = modifiers.find((m) => {
      const row = rowOf(m.text, "particle");
      if (!row || m.first <= verbAt) return false;
      const followed = complements.some((id) => ctx.first.get(id) === m.first + 1);
      if (one(row, "preposition") === "yes" && followed) return false;
      if (m.first === verbAt + 1) return true;
      return firstComp === verbAt + 1 && m.first > firstComp && !starts.some((x) => x > firstComp && x < m.first);
    }) ?? null;
    if (particle) {
      particle.used = true;
      modifiers = modifiers.filter((m) => m !== particle);
    }
  }
  const repaired = [];
  for (const m of modifiers) {
    if (!tables.linking.has(lower4(m.text))) continue;
    const next = complements.find((id) => ctx.first.get(id) === m.first + 1);
    if (next) {
      repaired.push({ marker: m.text, to: next });
      complements = complements.filter((id) => id !== next);
      m.used = true;
    }
  }
  modifiers = modifiers.filter((m) => !m.used);
  const subtree = clauseWords(ctx, clause2);
  const auxRows = auxes.map((a) => tables.auxiliaries.get(a)).filter(Boolean);
  const questionWords = subtree.filter((w) => isClass(w, "question"));
  const verbRow = (lemma) => tables.verbs.get(lemma) ?? { attrs: {} };
  const toClauses = relations.filter((r) => lower4(vals2(r, "marker").join(" ")) === "to" && ctx.byId.get(refs2(r, "to")[0])?.type === "syntax.clause");
  const wishRow = one(verbRow(mainVerb(verbWord).lemma), "wish");
  const wish2 = wishRow === "yes" || wishRow === "conditional" && auxRows.some((r) => one(r, "conditional") === "yes");
  const facts = {
    negation: negations.length > 0 || modifiers.some((m) => lower4(m.text) === "never"),
    limit: sequencesIn(subtree).some((s) => one(s.row, "mark") === "limit"),
    scope: sequencesIn(subtree).some((s) => one(s.row, "mark") === "scope"),
    show_verb: one(verbRow(mainVerb(verbWord).lemma), "request") === "query" || wish2 && toClauses.some((r) => one(verbRow(mainVerb(val(ctx.byId.get(refs2(r, "to")[0]), "verb") ?? "").lemma), "request") === "query"),
    request_aux: auxRows.length > 0 && one(auxRows[0], "request") === "yes",
    assistant_subject: isClass(subjectHead, "pronoun", "person", "assistant"),
    necessity: auxRows.some((r) => one(r, "modality") === "necessity"),
    discourse_only: !verbWord && !complements.length && !relations.length && !subjectId && discourse.length > 0,
    quantity_asked: hasSequence(subtree, ["how", "many"]) || hasSequence(subtree, ["how", "much"]),
    amount_asked: hasSequence(subtree, ["how", "much"]),
    user_subject: isClass(subjectHead, "pronoun", "person", "user") && one(rowOf(subjectHead, "pronoun"), "case") === "subject",
    wish_verb: wish2,
    receive_verb: one(verbRow(mainVerb(verbWord).lemma), "receive") === "yes",
    past: auxRows.length ? one(auxRows[0], "tense") === "past" : /past/u.test(mainVerb(verbWord).form) && mainVerb(verbWord).form !== "participle",
    future: auxRows.length > 0 && one(auxRows[0], "tense") === "future",
    be_verb: mainVerb(verbWord).lemma === "be"
  };
  const moodRow = fromTable(tables.moods, facts, { form }) ?? { attrs: { mood: ["statement"] } };
  let mood = nested?.mood ?? one(moodRow, "mood");
  if (!nested && mood === "statement" && form === "declarative" && stackOn("typeasks") && /\?\s*$/u.test(ctx.part.text) && opensAsking(ctx.part.text) && (ctx.first.get(clause2.id) ?? Infinity) <= Math.min(...[...ctx.first.values()])) {
    mood = "question";
    count(memory, "typeAsksByWord");
  }
  if (!nested && mood === "request" && form === "nonfinite" && subjectId && stackOn("typeabsolute")) {
    mood = "statement";
    count(memory, "typeAbsolute");
  }
  if (!nested && stackOn("whosubject") && (mood === "statement" || mood === "request" && form === "nonfinite") && subjectId && verbWord) {
    const sw = ctx.byId.get(subjectId);
    const asks = sw?.type === "syntax.nominal" && (isClass(lower4(val(sw, "head") ?? ""), "question") && !vals2(sw, "dependent").length || vals2(sw, "dependent").some((d) => isClass(lower4(d), "question")));
    if (asks && (ctx.first.get(subjectId) ?? Infinity) <= Math.min(...[...ctx.first.values()]) && opensAsking(ctx.part.text)) {
      mood = "question";
      count(memory, "subjectQuestions");
    }
  }
  if (mood === "expressive") return { mood, node: null };
  if (mood === "fragment" && !nested) return fragment(ctx, clause2, { relations, modifiers, complements, subjectId, facts });
  let verb = mainVerb(verbWord);
  if (verbWord && !verb.verified) count(memory, "unverifiedVerbForms");
  let tense = null, aspect = null, modality = null;
  for (const row of auxRows) {
    tense ??= one(row, "tense") ?? null;
    if (one(row, "modality") && !(mood === "request" && one(row, "request") === "yes")) modality ??= one(row, "modality");
  }
  const hasBe = auxRows.some((r) => one(r, "chain") === "be"), hasHave = auxRows.some((r) => one(r, "chain") === "have");
  const participle = /participle|past/u.test(verb.form);
  const passive = hasBe && participle && verb.lemma !== "be" && verb.form !== "ing";
  if (verb.form === "ing" && hasBe) aspect = "progressive";
  if (hasHave && (participle || auxRows.some((r) => one(r, "word") === "been"))) aspect = aspect === "progressive" && stackOn("aspects") ? "perfect progressive" : "perfect";
  if (verb.modal && verb.modality && mood !== "request") modality ??= verb.modality;
  tense ??= /past/u.test(verb.form) && !auxRows.length ? "past" : "present";
  if (nested && form === "nonfinite") tense = null;
  const polarity = facts.negation ? "negative" : form === "interrogative" && !questionWords.length && mood !== "request" ? "asked" : null;
  if (particle) verb = { ...verb, lemma: verb.lemma + "-" + lower4(particle.text) };
  if (particle && stackOn("headphrasal")) {
    let next = relations.find((r) => !r.repaired && ctx.first.get(r.id) === particle.first + 1 && splitWords(vals2(r, "marker").join(" ")).length === 1);
    if (next && stackOn("phrasaltime")) {
      const rows2 = (tables.linking.get(lower4(vals2(next, "marker").join(" "))) ?? []).filter((row) => !one(row, "switch") || stackOn(one(row, "switch")));
      const timeRow = (row) => ["sure", "role", "may"].some((k) => row.attrs[k]?.includes("time"));
      const opensClause = ctx.byId.get(refs2(next, "to")[0])?.type === "syntax.clause";
      if (rows2.length && (opensClause && rows2.some(timeRow) || rows2.every((row) => row.attrs.sure?.includes("time")))) {
        next = null;
        count(memory, "phrasalTimeKept");
      }
    }
    if (next) {
      verb = { ...verb, lemma: verb.lemma + "-" + lower4(vals2(next, "marker").join(" ")) };
      (ctx.absorbed ??= /* @__PURE__ */ new Set()).add(next.id);
      count(memory, "phrasalPrepositionsJoined");
    }
  }
  const info = {
    ctx,
    clause: clause2,
    mood,
    facts,
    tense,
    aspect,
    modality,
    polarity,
    passive,
    relations,
    repaired,
    modifiers,
    complements,
    subjectId,
    subjectHead,
    inheritedSubject,
    nested,
    verb
  };
  const wrap = wrapperOf(info, auxRows);
  if (wrap) return unwrap(info, wrap);
  const assigned = assignedTask(info);
  if (assigned) return assigned;
  if (verb.lemma === "be" && !auxRows.some((r) => one(r, "chain") !== "be" && one(r, "chain") !== "do" && one(r, "chain") !== "modal") && (complements.length || modifiers.length || repaired.length || subjectHead === "there")) {
    let emph = null;
    if (stackOn("fillerwords") && info.modifiers.length > 1) {
      const row = info.modifiers.map((m) => emphasisRow(lower4(m.text))).find(Boolean);
      if (row) {
        emph = row;
        info.modifiers = info.modifiers.filter((m) => !emphasisRow(lower4(m.text)));
      }
    }
    const collapsed = copula(info);
    if (collapsed) {
      if (emph && collapsed.node) putNuance(collapsed.node, emph);
      return collapsed;
    }
  }
  return event(info);
}
function assignedTask(info) {
  const { ctx, verb, mood, complements, relations, subjectId } = info;
  if (verb.lemma !== "be" || mood !== "statement" || complements.length || info.nested) return null;
  const subject = ctx.byId.get(subjectId);
  if (subject?.type !== "syntax.nominal" || !vals2(subject, "dependent").some((d) => isClass(d, "pronoun", "person", "assistant") && one(rowOf(lower4(d), "pronoun"), "case") === "possessive")) return null;
  const to = relations.find((r) => lower4(vals2(r, "marker").join(" ")) === "to" && ctx.byId.get(refs2(r, "to")[0])?.type === "syntax.clause");
  if (!to) return null;
  const target = ctx.byId.get(refs2(to, "to")[0]);
  const inner = convertClause(ctx, target, { nested: { mood: "request", controller: [{ atom: "assistant" }], role: null, wrapped: true } });
  if (!inner?.node) return null;
  count(ctx.memory, "wrappersRemoved");
  if (inner.node.kind === "event") inner.node.tense = null;
  const innerVerb = mainVerb(val(target, "verb") ?? "").lemma;
  return { node: inner.node, mood: "request", form: formOf(info.clause), flags: { ...info.facts, show_verb: one(tables.verbs.get(innerVerb) ?? { attrs: {} }, "request") === "query" } };
}
function mainVerb(word) {
  const row = tables.auxiliaries.get(lower4(word));
  const chain = row && one(row, "chain");
  if (chain === "modal") return { lemma: lower4(word), form: "base", verified: true, modal: true, modality: one(row, "modality") };
  if (chain === "be" || chain === "have" || chain === "do") {
    return { lemma: chain, form: one(row, "tense") === "past" ? "past" : lower4(word) === "been" ? "participle" : lower4(word) === "being" ? "ing" : "third", verified: true };
  }
  return verbBase(word ?? "");
}
var hasSequence = (words, seq) => words.some((_, i) => seq.every((w, k) => words[i + k] === w));
function wrapperOf(info, auxRows) {
  const { ctx, verb, mood, modifiers, relations } = info;
  for (const row of tables.wrappers) {
    if (one(row, "verb") !== verb.lemma) continue;
    if (one(row, "switch") && !stackOn(one(row, "switch"))) continue;
    if (one(row, "bare") === "yes" && info.complements.length) continue;
    if (one(row, "form") === "ing" && verb.form !== "ing") continue;
    if (one(row, "form") === "participle" && !(/participle|past/u.test(verb.form) && auxRows.some((r) => one(r, "chain") === "be"))) continue;
    if (one(row, "mood") && one(row, "mood") !== mood) continue;
    if (one(row, "negation") === "yes" !== (info.polarity === "negative") && (one(row, "negation") === "yes" || one(row, "certainty") || one(row, "emphasis"))) continue;
    if (one(row, "speaker") && lower4(val(ctx.byId.get(info.subjectId) ?? { slots: [] }, "head") ?? "") !== one(row, "speaker")) continue;
    if (one(row, "nonspeaker") === "yes" && (!info.subjectId || info.passive || isClass(info.subjectHead ?? "", "pronoun", "person", "user"))) continue;
    if (one(row, "person") === "yes" && !isClass(info.subjectHead ?? "", "pronoun", "case", "subject")) continue;
    const modifier = one(row, "modifier") ? modifiers.find((m) => lower4(m.text) === one(row, "modifier")) : null;
    if (one(row, "modifier") && !modifier) continue;
    const object = row.attrs.object ? info.complements.find((id) => row.attrs.object.includes(lower4(val(ctx.byId.get(id), "head") ?? ""))) : null;
    if (row.attrs.object && !object) continue;
    const marker = one(row, "marker");
    const verbAt = (ctx.pos.get(info.clause.id) ?? []).find((p) => p.key === "verb")?.first ?? -1;
    const relation3 = relations.find((r) => {
      const target = ctx.byId.get(refs2(r, "to")[0]), words = splitWords(vals2(r, "marker").join(" ")).map(lower4);
      if (target?.type !== "syntax.clause" || one(row, "place") !== "any" && (ctx.first.get(target.id) ?? Infinity) < verbAt) return false;
      if (one(row, "inner") === "subject" && !refs2(target, "subject").length) return false;
      return marker === "none" ? words.every((w) => isClass(w, "relative")) : words.join(" ") === marker;
    });
    if (relation3) return { row, relation: relation3, modifier, object, target: ctx.byId.get(refs2(relation3, "to")[0]) };
  }
  return null;
}
function unwrap(info, { row, relation: wrapping, modifier, object, target }) {
  const { ctx, mood } = info;
  count(ctx.memory, "wrappersRemoved");
  if (object) info.complements = info.complements.filter((id) => id !== object);
  let subject = one(row, "subject") === "we" ? [{ atom: "user" }, { atom: "assistant" }] : one(row, "subject") === "none" ? [] : info.inheritedSubject;
  if (!subject?.length && info.subjectId && one(row, "subject") !== "none") subject = info.facts.assistant_subject && mood === "request" ? [{ atom: "assistant" }] : convertArg(ctx, info.subjectId, "subject", null, info);
  if (!subject?.length && mood === "request") subject = [{ atom: "assistant" }];
  const inner = convertClause(ctx, target, { nested: { mood: info.nested?.mood ?? mood, controller: subject ?? [], role: null, wrapped: true } });
  if (!inner?.node) return { mood, node: null };
  const n = inner.node;
  if (n.kind === "event") {
    n.tense = one(row, "tense") ?? (n.tense && formOf(target) === "declarative" ? n.tense : info.tense);
    if (one(row, "modality") && mood !== "request") n.modality ??= one(row, "modality");
    if (one(row, "negation") !== "yes") n.polarity ??= info.polarity;
    n.form = info.clause && formOf(info.clause);
  }
  putNuance(n, row);
  const host = n.kind === "event" ? n : null;
  if (host) {
    modifiersOf({ ...info, modifiers: info.modifiers.filter((m) => m !== modifier) }, host);
    for (const r of [...info.relations.filter((r2) => r2 !== wrapping), ...info.repaired.map((x) => ({ repaired: x }))]) relation2(info, host, r);
  }
  const innerVerb = mainVerb(val(target, "verb") ?? "").lemma;
  const innerSubject = refs2(target, "subject")[0], innerHead = lower4(val(ctx.byId.get(innerSubject) ?? { slots: [] }, "head") ?? "");
  const flags = {
    ...info.facts,
    show_verb: info.facts.show_verb || one(tables.verbs.get(innerVerb) ?? { attrs: {} }, "request") === "query",
    wrapped_statement: !!one(row, "emphasis") && !!innerSubject && !isClass(innerHead, "pronoun", "person", "assistant")
  };
  return { node: n, mood, form: formOf(info.clause), flags, subjectValues: subject };
}
var EXAMPLE_ABBR = /* @__PURE__ */ new Set(["i.e.", "e.g."]);
function positioned(ctx, wire, key) {
  const places = (ctx.pos.get(wire.id) ?? []).filter((p) => p.key === key);
  const out = vals2(wire, key).flatMap((text, i) => splitWords(text).map((word, k) => ({ text: word, first: (places[i]?.first ?? -1) + (places[i] ? k : 0) })));
  return ctx.abbr?.size ? out.filter((w) => !ctx.abbr.has(w.first) && !EXAMPLE_ABBR.has(w.text.toLowerCase() + ".")) : out;
}
function headWordIndex(ctx, wire) {
  if (wire?.type === "syntax.coordination") wire = ctx.byId.get(refs2(wire, "conjunct")[0]);
  if (wire?.type !== "syntax.nominal") return null;
  return positioned(ctx, wire, "head").at(-1)?.first ?? null;
}
var timeLoose = (ctx, wire) => (ctx.part?.timekind?.[headWordIndex(ctx, wire) ?? -1] ?? 0) >= 0.2;
var timeKind = (ctx, wire) => timeAt(ctx.part, headWordIndex(ctx, wire)) === "time";
var timeRead = (ctx, wire) => stackOn("timekind") && typeof ctx.part?.timekind?.[headWordIndex(ctx, wire) ?? -1] === "number";
var splitWords = (text) => text.split(/\s+/u).map((w) => w.replace(/^[^\p{L}\p{N}'’]+|[^\p{L}\p{N}'’%+]+$/gu, "")).filter(Boolean);
function clauseWords(ctx, clause2) {
  const ids = /* @__PURE__ */ new Set([clause2.id]), queue = [clause2.id];
  while (queue.length) {
    const id = queue.pop(), wire = ctx.byId.get(id);
    if (!wire) continue;
    const next = [...refs2(wire), ...(ctx.relsFrom.get(id) ?? []).flatMap((r) => [r.id, ...refs2(r, "to")])];
    for (const n of next) if (!ids.has(n) && ctx.byId.get(n)?.type !== "syntax.clause") {
      ids.add(n);
      queue.push(n);
    }
  }
  const positions = [];
  for (const id of ids) {
    const wire = ctx.byId.get(id), places = ctx.pos.get(id) ?? [];
    const counters = {};
    for (const [k, raw] of wire.slots) if (raw.startsWith('"')) {
      const list = places.filter((p) => p.key === k), i = counters[k] = (counters[k] ?? -1) + 1;
      const at2 = list[i]?.first ?? 1e6;
      JSON.parse(raw).split(/\s+/u).forEach((w, j) => positions.push({ w: lower4(w), at: at2 + j / 100 }));
    }
  }
  return positions.sort((a, b) => a.at - b.at).map((p) => p.w);
}
function event(info) {
  const { ctx, clause: clause2, mood, tense, aspect, modality, polarity, passive, verb, nested } = info;
  const bare = verb.lemma === "be" || verb.modal;
  if (bare) count(ctx.memory, "wiresWithoutConcept");
  const n = node("event", {
    concept: bare ? null : verb.lemma || null,
    copula: verb.lemma === "be",
    mood,
    form: formOf(clause2),
    part: ctx.part.index,
    position: ctx.first.get(clause2.id) ?? 0,
    tense,
    aspect,
    modality,
    polarity,
    flags: info.facts,
    uid0: clause2.id,
    finite: !!nested && /^(?:declarative|interrogative)$/u.test(formOf(clause2) ?? ""),
    head: (ctx.pos.get(clause2.id) ?? []).find((p) => p.key === "verb")?.first
  });
  ctx.memory.events.set(n.uid, n);
  let subjectValues = info.inheritedSubject;
  if (!subjectValues && info.subjectId) {
    const weatherIt = one(tables.verbs.get(verb.lemma) ?? { attrs: {} }, "subject") === "none" && info.subjectHead === "it";
    const expletive = info.subjectHead === "it" && info.relations.some((r) => ctx.byId.get(refs2(r, "to")[0])?.type === "syntax.clause" && /^(?:to|that)?$/u.test(lower4(vals2(r, "marker").join(" "))));
    subjectValues = weatherIt || expletive ? [] : convertArg(ctx, info.subjectId, "subject", n, info);
  }
  if (subjectValues?.length && one(tables.verbs.get(verb.lemma) ?? { attrs: {} }, "subject") === "none" && nested?.wrapped && subjectValues.every((v) => v.node?.kind === "ref" && v.node.word === "it")) subjectValues = [];
  if (!subjectValues?.length && !info.subjectId && mood === "request" && !nested) subjectValues = [{ atom: "assistant" }];
  if (!subjectValues?.length && !info.subjectId && nested?.controller) subjectValues = nested.controller;
  for (const v of subjectValues ?? []) put(n, passive ? "theme" : "agent", v);
  if (mood === "request" && !nested && !info.subjectId && !has(n, "agent") && !passive) put(n, "agent", { atom: "assistant" });
  if (mood === "request" && info.facts.assistant_subject) {
    drop2(n, "agent");
    put(n, "agent", { atom: "assistant" });
  }
  const nominal2 = info.complements.filter((id) => {
    const wire = ctx.byId.get(id), noun = wire?.type === "syntax.nominal" && vals2(wire, "dependent").some((d) => isClass(d, "question")) && nounBase(val(wire, "head") ?? "").lemma;
    if (noun && stackOn("askedtime") && !has(n, "time") && vals2(wire, "dependent").flatMap(splitWords).map(lower4).some((d) => d === "what" || d === "which") && !vals2(wire, "dependent").flatMap(splitWords).map(lower4).some((d) => d === "how") && (timeKind(ctx, wire) || passive && stackOn("askedwire") && timeLoose(ctx, wire)) && !/\bwhat\s+if\b/iu.test(ctx.part.text ?? "")) {
      put(n, "time", askedValue(ctx, wire, noun));
      ctx.insitu = true;
      count(ctx.memory, "askedTimeNoun");
      return false;
    }
    if (!noun || !goalSchema.slots[noun] || ["concept", "name", "text"].includes(noun) || !ROLES2.has(noun)) return true;
    put(n, noun, { atom: "asked" });
    return false;
  });
  const timeIds = new Set(nominal2.filter((id, i) => timeLike(ctx, id, i, info) || hintedTime(ctx, id, i) || i > 0 && timeKind(ctx, ctx.byId.get(id))));
  const clauseLike = (id) => {
    const w = ctx.byId.get(id);
    return w?.type === "syntax.clause" || w?.type === "syntax.coordination" && refs2(w, "conjunct").every((c) => ctx.byId.get(c)?.type === "syntax.clause");
  };
  const clauseThemes = info.relations.filter((r) => clauseLike(refs2(r, "to")[0]) && (!vals2(r, "marker").length || lower4(vals2(r, "marker")[0]) === "to"));
  for (const id of timeIds) for (const v of convertArg(ctx, id, "complement", n, info)) {
    if (v.node && info.ago && (ctx.first.get(id) ?? 0) < info.ago.first) {
      put(v.node, "property", { word: "ago" });
      info.ago.used = true;
    }
    put(n, "time", v);
  }
  let compValues = nominal2.filter((id) => !timeIds.has(id)).map((id) => ({ id, values: convertArg(ctx, id, "complement", n, info) }));
  compValues = compValues.filter(({ id, values }, i) => {
    const wire = ctx.byId.get(id), prev = compValues[i - 1]?.values.find((v) => v.node)?.node;
    const deps = wire?.type === "syntax.nominal" ? vals2(wire, "dependent").map(lower4) : [];
    const thing = values.find((v) => v.node)?.node;
    if (i > 0 && prev && prev.slots.some(([k, v]) => k === "quantity" && v.num !== void 0) && deps.length === 1 && rowOf(deps[0], "article")?.attrs.sign?.[0] === "new" && thing) {
      put(prev, "rate", thing.concept ? { word: thing.concept } : { node: thing });
      thing.discarded = true;
      return false;
    }
    return true;
  });
  const personComplement = compValues.length === 1 && compValues[0].values.every((v) => personLike(ctx, v));
  const objectControl = compValues.length === 1 && clauseThemes.length > 0 && frameOf(verb.lemma, "control") === "object";
  const predicative = compValues.length === 2 && frameOf(verb.lemma, "predicative") === "object";
  if (objectControl || predicative) count(ctx.memory, "verbFrames");
  compValues.forEach(({ values }, i) => {
    const hearer = stackOn("hearer") && compValues.length === 1 && personComplement && one(tables.verbs.get(verb.lemma) ?? { attrs: {} }, "hearer") === "yes";
    const role = predicative ? i === 0 ? "theme" : "result" : objectControl ? "recipient" : compValues.length >= 2 && i === 0 ? "recipient" : compValues.length === 1 && (clauseThemes.length || hearer) && personComplement ? "recipient" : "theme";
    for (const v of values) put(n, role, v);
  });
  const firstComp = info.complements.length ? Math.min(...info.complements.map((id) => ctx.first.get(id) ?? Infinity)) : Infinity;
  const result = verb.lemma !== "be" && info.modifiers.find((m) => m.first > firstComp && describingWord(m.text));
  const themes = n.slots.filter(([k]) => k === "theme");
  if (result && themes.length) {
    const state = node("event", { concept: degreeOf(result.text)?.lemma ?? lower4(result.text), part: ctx.part.index, position: result.first });
    for (const [, v] of themes) put(state, "theme", v);
    drop2(n, "theme");
    put(n, "theme", { node: state });
    info.modifiers = info.modifiers.filter((m) => m !== result);
    count(ctx.memory, "resultStates");
  }
  modifiersOf(info, n);
  if (stackOn("blank") && vals2(clause2, "modifier").some((m) => /^_{2,}$/u.test(m.trim()))) {
    put(n, "theme", { atom: "asked" });
    ctx.insitu = true;
    count(ctx.memory, "blankAsked");
  }
  const themeBefore = has(n, "theme");
  for (const r of [...info.relations, ...info.repaired.map((x) => ({ repaired: x }))]) relation2(info, n, r);
  if (info.facts.quantity_asked && !(stackOn("linkroles") ? themeBefore : has(n, "theme")) && !nominalHas(n, "quantity")) {
    put(n, "theme", { node: node("thing", { sign: "new", concept: info.facts.amount_asked ? AMOUNT : null, slots: [["quantity", { atom: "asked" }]], part: ctx.part.index, position: n.position }) });
  }
  const participle = stackOn("relgapfix") && formOf(clause2) === "nonfinite" && !info.subjectId && /participle|past/u.test(verb.form ?? "") && verb.form !== "ing";
  if (stackOn("relgap") && info.nested?.relative && !info.nested.gapFilled && verb.lemma !== "be" && n.kind === "event" && participle) {
    if (!has(n, "theme") && !has(n, "agent")) put(n, "theme", { node: info.nested.relative });
    count(ctx.memory, "participleGaps");
  } else if (stackOn("relgap") && info.nested?.relative && !info.nested.gapFilled && verb.lemma !== "be" && n.kind === "event") {
    if (!info.subjectId && !has(n, "agent") && !has(n, "theme")) put(n, passive ? "theme" : "agent", { node: info.nested.relative });
    else if (!info.subjectId && !has(n, "agent")) put(n, "agent", { node: info.nested.relative });
    else if (info.subjectId && !has(n, "theme")) put(n, "theme", { node: info.nested.relative });
  }
  const askedThing2 = n.slots.find(([k, v]) => (k === "theme" || k === "agent") && v.node?.kind === "thing" && v.node.asked);
  if (askedThing2 && verb.lemma !== "be") {
    const thing = askedThing2[1].node;
    thing.asked = null;
    n.slots = n.slots.filter((s) => s !== askedThing2);
    put(thing, "property", { node: n });
    if (stackOn("relgap")) put(n, askedThing2[0], { node: thing });
    thing.position = n.position;
    count(ctx.memory, "askedThingsAsGoal");
    return { node: thing, mood, form: formOf(clause2), flags: info.facts, subjectValues };
  }
  return { node: n, mood, form: formOf(clause2), flags: info.facts, subjectValues };
}
var ROLES2 = /* @__PURE__ */ new Set([
  "agent",
  "theme",
  "recipient",
  "possessor",
  "location",
  "time",
  "source",
  "destination",
  "beneficiary",
  "instrument",
  "manner",
  "cause",
  "purpose",
  "condition",
  "topic",
  "duration",
  "frequency",
  "accompanier"
]);
function describingWord(word) {
  const w = lower4(word), use = usageOf(degreeOf(w)?.lemma ?? w);
  return !wordRows(w).length && !tables.linking.has(w) && !/ly$/u.test(w) && (use.adjective ?? 0) > Math.max(use.adverb ?? 0, use.noun ?? 0, use.verb ?? 0);
}
function timeLike(ctx, id, index, info) {
  const wire = ctx.byId.get(id);
  if (wire?.type !== "syntax.nominal") return false;
  const deps = vals2(wire, "dependent").flatMap(splitWords).map(lower4);
  if (timeWords(wire)) return true;
  info.ago ??= info.modifiers.find((m) => lower4(m.text) === "ago") ?? null;
  const before4 = info.complements.filter((c) => (ctx.first.get(c) ?? Infinity) < (info.ago?.first ?? -1)).sort((a, b) => ctx.first.get(a) - ctx.first.get(b));
  if (info.ago && !info.ago.used && before4.at(-1) === id && deps.some((d) => numberOf2(d))) return true;
  if (index > 0 && deps.length && isClass(deps[0], "time_determiner")) return true;
  if (index > 0 && (ctx.relsFrom.get(id) ?? []).some((r) => !/['’]s$/u.test(vals2(r, "marker").join(" ")) && isClass(val(ctx.byId.get(refs2(r, "to")[0]) ?? { slots: [] }, "head") ?? "", "time_adverb"))) return true;
  return false;
}
function actionWord(ctx, wire) {
  if (wire?.type === "syntax.coordination") wire = ctx.byId.get(refs2(wire, "conjunct")[0]);
  if (wire?.type !== "syntax.nominal") return false;
  const h = lower4(splitWords(val(wire, "head") ?? "").at(-1) ?? "");
  if (!h) return false;
  const v = verbBase(h);
  if (v.verified && v.form === "ing") return true;
  const use = usageOf(h);
  return !vals2(wire, "dependent").length && (use.verb ?? 0) > Math.max(use.noun ?? 0, use.adjective ?? 0);
}
function timeWords(wire) {
  if (wire?.type !== "syntax.nominal") return false;
  const deps = vals2(wire, "dependent").flatMap(splitWords).map(lower4), head = splitWords(val(wire, "head") ?? "").map(lower4);
  if (deps.some((d) => d === "'s" || d === "\u2019s")) return false;
  if ([...deps, ...head].some((w) => isClass(w, "time_adverb"))) return true;
  if (!deps.length && head.length === 1 && /^(?:1\d|20)\d\d$/u.test(head[0])) return true;
  if ([...deps, ...head].some((w) => /^\d{1,2}:\d\d(?:[ap]\.?m\.?)?$|^\d{1,2}(?:[:.]\d\d)?[ap]\.?m\.?$|^['’]?(?:1\d|20)?\d0['’]?s$/u.test(w) || /^[ap]\.?m\.?$/u.test(w) && [...deps, ...head].some((x) => /^\d{1,2}(?:[:.]\d\d)?$/u.test(x)))) return true;
  return numberOf2(head.at(-1) ?? "")?.kind === "ordinal" && !deps.some((d) => isClass(d, "article"));
}
var nominalHas = (n, key) => n.slots.some(([, v]) => v.node && v.node.slots.some(([k, x]) => k === key && x.atom === "asked"));
var drop2 = (n, key) => {
  n.slots = n.slots.filter(([k]) => k !== key);
};
var NUANCE = ["focus", "certainty", "emphasis", "attitude"];
var degreeValue = (w) => wordRows(w).map((r) => one(r, "degree")).find(Boolean) ?? null;
var nuanceRow = (w) => wordRows(w).find((r) => NUANCE.some((k) => one(r, k)) && (one(r, "focus") !== "particular" || stackOn("particular")));
var emphasisRow = (w) => tables.sequences.find((r) => one(r, "switch") === "fillerwords" && one(r, "emphasis") && r.words.length === 1 && r.words[0] === w);
function putNuance(n, row) {
  for (const k of NUANCE) if (one(row, k) && !has(n, k)) put(n, k, { atom: one(row, k) });
}
function soFarIsTime(info, last) {
  if (info.verb?.lemma === "be") return false;
  const words = info.ctx.partWords ?? [], at2 = last?.first;
  const next = at2 === void 0 ? null : words[at2 + 1]?.replace(/[^\p{L}']/gu, "");
  return !next || !(tables.linking.has(next) || isClass(next, "particle"));
}
var trailerConjunct = (w) => !!w && w.type === "syntax.nominal" && stackOn("fillerwords") && !vals2(w, "dependent").length && tables.sequences.some((r) => one(r, "switch") === "fillerwords" && silentMark(r) && r.words.length === 1 && r.words[0] === lower4((val(w, "head") ?? "").replace(/\.$/u, "")));
function modifiersOf(info, n) {
  const { ctx, mood } = info;
  const mods = info.modifiers;
  for (let i = 0; i < mods.length; i++) {
    const m = mods[i], w = lower4(m.text);
    if (m.used) continue;
    const run = tables.sequences.find((r) => (one(r, "role") || silentMark(r) || NUANCE.some((k) => one(r, k))) && (!one(r, "switch") || stackOn(one(r, "switch"))) && r.words.every((x, k) => lower4(mods[i + k]?.text) === x) && !(one(r, "switch") === "sofar" && !soFarIsTime(info, mods[i + r.words.length - 1])));
    if (run) {
      if (one(run, "role")) for (const v of decorate([{ word: one(run, "value") }], { relation: one(run, "relation") })) put(n, one(run, "role"), v);
      putNuance(n, run);
      i += run.words.length - 1;
      continue;
    }
    if (ctx.scope.has(m.first) && mood === "request") continue;
    if (ctx.scope.has(m.first) && !tables.linking.has(w) && !isClass(w, "adverb") && !isClass(w, "negation")) {
      put(n, "frequency", { word: w });
      continue;
    }
    const question = rowOf(w, "question");
    if (question) {
      const next = lower4(mods[i + 1]?.text);
      if (w === "how" && (next === "much" || next === "many")) {
        i++;
        continue;
      }
      const run2 = askedRun(w, next);
      if (run2) {
        put(n, run2, { atom: "asked" });
        i++;
        continue;
      }
      if (w === "how" && next && !isClass(next, "question")) {
        put(n, "manner", { atom: "asked" });
        count(ctx.memory, "howWithDescription");
        i++;
        continue;
      }
      const role = one(question, "role");
      if (role !== "place") put(n, role, { atom: "asked" });
      continue;
    }
    if (isClass(w, "negation")) continue;
    const degreeRun = degreeRunAt(mods, i);
    if (degreeRun) {
      const target = mods[i + degreeRun.words.length], value = { atom: one(degreeRun, "degree") };
      if (target && target.first === mods[i + degreeRun.words.length - 1].first + 1 && describingWord(target.text)) {
        const lemma = degreeOf(lower4(target.text))?.lemma ?? lower4(target.text);
        if (n.concept === lemma) {
          if (!has(n, "degree")) put(n, "degree", value);
        } else {
          const p = node("thing", { concept: lemma, sign: "new", part: ctx.part.index, position: target.first });
          put(p, "degree", value);
          put(n, "manner", { node: p });
        }
        i += degreeRun.words.length;
      } else {
        if (!has(n, "degree")) put(n, "degree", value);
        i += degreeRun.words.length - 1;
      }
      continue;
    }
    if (grammarOn() && rowOf(w, "article")) {
      count(ctx.memory, "articlesDropped");
      continue;
    }
    const deg = degreeValue(w), nextMod = mods[i + 1];
    if (deg && nextMod && nextMod.first === m.first + 1 && n.concept && describingWord(nextMod.text) && [lower4(nextMod.text), degreeOf(lower4(nextMod.text))?.lemma].includes(n.concept)) {
      if (!has(n, "degree")) put(n, "degree", { atom: deg });
      continue;
    }
    const nuance = nuanceRow(w);
    if (nuance) {
      const next = mods[i + 1];
      if (!(one(nuance, "focus") === "addition" && next && next.first === m.first + 1 && describingWord(next.text))) putNuance(n, nuance);
      continue;
    }
    const adverb = rowOf(w, "adverb");
    const verbAt = info.clause ? (ctx.pos.get(info.clause.id) ?? []).find((p) => p.key === "verb")?.first ?? -1 : -1;
    if (adverb && one(adverb, "role") === "location" && m.first < verbAt) continue;
    if (adverb && one(adverb, "role") && !(w === "only" && mood === "request")) {
      put(n, one(adverb, "role"), { word: w });
      continue;
    }
    if (mood === "request" && isClass(w, "adverb", "silent", "yes")) continue;
    if (isClass(w, "time_adverb")) {
      put(n, "time", { word: w });
      continue;
    }
    if (isClass(w, "adverb", "silent", "yes") || isClass(w, "discourse", "silent", "yes")) continue;
    if (stackOn("strandedend") && tables.linking.has(w) && n.kind === "event" && !n.slots.some(([, v]) => v.atom === "asked") && opensAsking(ctx.part.text) && new RegExp(String.raw`(?:^|\s)${w.replace(/[^\p{L}]/gu, "")}\s*[?.!]*\s*$`, "iu").test(ctx.part.text)) {
      const role = linkRole(ctx, w, { event: true }, {});
      if (role && role !== "theme") {
        put(n, role, { atom: "asked" });
        count(ctx.memory, "strandedLinkingAsked");
        continue;
      }
    }
    if (tables.linking.has(w)) {
      count(ctx.memory, "particlesDropped");
      continue;
    }
    const degree = rowOf(w, "degree");
    if (degree && mods[i + 1]) {
      put(n, one(degree, "key"), { word: lower4(mods[i + 1].text) });
      i++;
      continue;
    }
    if (rowOf(w, "quantity")) {
      put(n, "quantity", { atom: one(rowOf(w, "quantity"), "value") });
      continue;
    }
    const number = numberOf2(w);
    if (number?.kind === "times") {
      put(n, "frequency", { num: number.value });
      continue;
    }
    if (isClass(w, "pointing")) continue;
    put(n, "manner", { word: w });
    count(ctx.memory, "adverbAsManner");
  }
}
function degreeRunAt(mods, i) {
  if (!grammarOn()) return null;
  return tables.sequences.find((r) => one(r, "degree") && r.words.every((x, k) => lower4(mods[i + k]?.text) === x && (k === 0 || mods[i + k].first === mods[i + k - 1].first + 1))) ?? null;
}
function askedRun(w, next) {
  const row = tables.sequences.find((r) => one(r, "asked") && r.words.length === 2 && r.words[0] === w && r.words[1] === next);
  return row ? one(row, "asked") : null;
}
function decimalOf(word) {
  const w = String(word ?? "").replace(/,/gu, "");
  return stackOn("measure") && /^\d*\.\d+$/u.test(w) ? { value: Number(w), kind: "decimal" } : null;
}
function isPerson(v) {
  if (v.atom === "user" || v.atom === "assistant") return true;
  const n = v.node;
  if (!n) return false;
  return n.kind === "ref" && n.referent === "person";
}
var isName = (v) => !!v.node && v.node.kind === "thing" && v.node.names.length > 0 && !v.node.concept;
var frameOf = (lemma, column) => stackOn("frames") && lemma ? one(tables.verbs.get(lemma.split("-")[0]) ?? { attrs: {} }, column) ?? null : null;
function personLike(ctx, v) {
  if (isPerson(v)) return true;
  if (!stackOn("frames")) return false;
  if (isName(v)) return true;
  const t = v.node;
  return !!t && t.kind === "thing" && t.head !== void 0 && kindAt(ctx.part, t.head) === "living";
}
function linkWordOf(marker) {
  const whole = lower4(marker).trim().replace(/\s+/gu, " ");
  if (whole.includes(" ") && tables.linking.has(whole)) return whole;
  const words = whole.split(/\s+/u);
  return tables.linking.has(words[0]) ? words[0] : [...words].reverse().find((x) => tables.linking.has(x)) ?? words.at(-1);
}
var RELATION_ROLES = /* @__PURE__ */ new Set(["time", "location", "destination"]);
function relationOf(w, role, row) {
  if (!RELATION_ROLES.has(role) && !(role === "instrument" && stackOn("linkroles"))) return null;
  return (row && one(row, "relation")) ?? (tables.linking.get(w) ?? []).map((r) => one(r, "relation")).find(Boolean) ?? null;
}
function verbFacts(n) {
  const lemma = n?.kind === "event" && n.concept ? n.concept.split("-")[0] : null;
  return { express_verb: !!lemma && one(tables.verbs.get(lemma) ?? { attrs: {} }, "express") === "yes" };
}
function kindFacts(ctx, target, values) {
  if (values.length && values.every((v) => v.atom === "user" || v.atom === "assistant")) return { living: true, thing: false };
  let wire = target;
  if (wire?.type === "syntax.coordination") wire = ctx.byId.get(refs2(wire, "conjunct")[0]);
  const t = values.find((v) => v.node)?.node;
  if (wire?.type !== "syntax.nominal" || !t || t.kind !== "thing" || t.names.length || !t.concept) return {};
  const kind = kindAt(ctx.part, positioned(ctx, wire, "head").at(-1)?.first);
  return kind ? { living: kind === "living", thing: kind === "thing" } : {};
}
function linkRole(ctx, marker, facts, out = {}, fallback = "theme") {
  const w = linkWordOf(marker);
  if (w === "'s" || w === "\u2019s") return "possessor";
  const rows2 = (tables.linking.get(w) ?? []).filter((row) => !one(row, "switch") || stackOn(one(row, "switch")));
  const finish2 = (row, role) => {
    if (one(row, "polarity")) out.polarity = one(row, "polarity");
    const relation3 = relationOf(w, role, row);
    if (relation3) out.relation = relation3;
    return role;
  };
  for (const row of rows2) {
    if (one(row, "sure")) return finish2(row, one(row, "sure"));
    if (row.attrs.when && row.attrs.when.every((c) => holds(c, facts))) {
      if (one(row, "role")) return finish2(row, one(row, "role"));
      const options = (row.attrs.may ?? []).map((role) => ({ label: role }));
      return finish2(row, scoredDecision(ctx, w, options, facts).label);
    }
  }
  const open = rows2.filter((row) => !row.attrs.when && (row.attrs.may ?? []).length);
  const may = open.flatMap((row) => row.attrs.may);
  if (may.length) return finish2(open[0], scoredDecision(ctx, w, may.map((role) => ({ label: role })), facts).label);
  ctx.memory.stats.droppedLinking ??= {};
  ctx.memory.stats.droppedLinking[w] = (ctx.memory.stats.droppedLinking[w] ?? 0) + 1;
  if (stackOn("keeplinking") && fallback) return decide(ctx.memory, "linking-role", [{ label: fallback }], { rule: "unknown linking word", part: ctx.part, word: w }).label;
  count(ctx.memory, "linkingWordsDropped");
  return null;
}
function scoredDecision(ctx, w, options, facts) {
  if (options.length > 1 && ctx.site?.host?.kind !== "thing") options = options.filter((o) => o.label !== "unit");
  logLinkDecision(ctx, w, options.map((o) => o.label), facts);
  const scored = stackOn("linkscore") ? chooseRole(ctx, w, options, facts) : void 0;
  const d = decide(ctx.memory, "linking-role", options, { rule: scored ? "linkscore" : "first", part: ctx.part, word: w, ...scored ? { chosen: scored.choice } : {} });
  if (scored) ctx.memory.decisions.at(-1).scores = scored.scores.map((x) => x.role + " " + x.p.toFixed(2));
  return d;
}
function decorate(values, { relation: relation3, polarity } = {}) {
  if (!relation3 && !polarity) return values;
  const holder = () => node("thing", { type: "info", sign: "new" });
  if (relation3 === "between") {
    const h = holder();
    for (const v of values) put(h, "theme", v);
    put(h, "relation", { atom: relation3 });
    if (polarity) h.polarity = polarity;
    return [{ node: h }];
  }
  return values.map((v) => {
    let t;
    if (v.node && !v.node.target && v.node.kind !== "ref" && !v.node.isGoal && !has(v.node, "relation")) t = v.node;
    else if (v.word) t = node("thing", { type: "info", sign: "new", concept: v.word });
    else {
      t = holder();
      put(t, "theme", v);
    }
    if (relation3) put(t, "relation", { atom: relation3 });
    if (polarity) t.polarity ??= polarity;
    return { node: t };
  });
}
var silentMark = (r) => one(r, "mark") === "silent" || one(r, "mark") === "discourse" && stackOn("discourse");
var silentRun = (words) => tables.sequences.some((r) => silentMark(r) && r.words.join(" ") === words);
function relation2(info, n, r) {
  const { ctx } = info;
  const marker = r.repaired ? r.repaired.marker : ctx.absorbed?.has(r.id) ? "" : vals2(r, "marker").join(" ");
  const targetId = r.repaired ? r.repaired.to : refs2(r, "to")[0];
  const target = ctx.byId.get(targetId);
  if (!target) return;
  if (!r.repaired && marker && stackOn("timespan") && target.type === "syntax.nominal" && !vals2(target, "dependent").length) {
    const ofRel = (ctx.relsFrom.get(target.id) ?? []).find((x) => lower4(vals2(x, "marker").join(" ")) === "of" && !ctx.absorbed?.has(x.id));
    const whole = lower4(`${marker} ${val(target, "head") ?? ""} of`);
    if (ofRel && tables.linking.has(whole)) {
      (ctx.absorbed ??= /* @__PURE__ */ new Set()).add(ofRel.id);
      count(ctx.memory, "fixedLinkingWords");
      return relation2(info, n, { repaired: { marker: whole, to: refs2(ofRel, "to")[0] } });
    }
  }
  if (!r.repaired && ctx.scope.has(ctx.first.get(r.id) ?? -1)) return;
  if (marker && target.type === "syntax.nominal" && !vals2(target, "dependent").length && silentRun(lower4(marker) + " " + lower4(val(target, "head") ?? ""))) return;
  if (marker && stackOn("discourse") && target.type === "syntax.nominal" && vals2(target, "dependent").length && !(ctx.relsFrom.get(target.id) ?? []).length && silentRun([marker, ...vals2(target, "dependent"), val(target, "head") ?? ""].flatMap(splitWords).map(lower4).join(" "))) {
    count(ctx.memory, "discourseRunsDropped");
    return;
  }
  const clauseTargets = target.type === "syntax.coordination" && refs2(target, "conjunct").every((id) => ctx.byId.get(id)?.type === "syntax.clause") ? refs2(target, "conjunct").map((id) => ctx.byId.get(id)) : target.type === "syntax.clause" ? [target] : null;
  if (clauseTargets?.length === 1 && reactionClause(ctx, target, marker)) return;
  if (clauseTargets?.length === 1 && factClause(ctx, info, target, marker)) return;
  if (clauseTargets) {
    const otherTheme = n.slots.some(([k, v]) => k === "theme" && !isPerson(v));
    const verbAt = info.clause ? (ctx.pos.get(info.clause.id) ?? []).find((p) => p.key === "verb")?.first ?? -1 : -1;
    const facts2 = { clause: true, clause_theme: !otherTheme, passive: info.passive, after_verb: verbAt >= 0 && (ctx.first.get(target.id) ?? -1) > verbAt, ...verbFacts(n) };
    const complementizer = !marker || splitWords(marker).every((w) => isClass(w, "relative") || isClass(w, "question") && !tables.linking.has(lower4(w)));
    const out2 = {};
    ctx.site = { rel: r, target, host: n };
    const control = n.kind === "event" ? frameOf(n.concept, "control") : null;
    const framed = control && lower4(marker) === "to" && clauseTargets.every((c) => formOf(c) === "nonfinite");
    const role2 = complementizer || framed ? "theme" : linkRole(ctx, marker, facts2, out2);
    if (!role2) return;
    if (vals2(r, "negation").length) count(ctx.memory, "linkNegationsOnClauses");
    const controller = control === "subject" && framed ? [] : n.slots.filter(([k]) => k === "recipient").map(([, v]) => v);
    const nestedMood = role2 === "condition" ? "condition" : info.mood;
    let splitAsked;
    const conj = target.type === "syntax.coordination" ? lower4(vals2(target, "conjunction")[0] ?? "") : "";
    const ownLater = stackOn("coordsplit") && !marker && !info.nested && clauseTargets.length > 1 && (conj === "and" || conj === "but") && clauseTargets.every((c) => /^(?:declarative|interrogative)$/u.test(formOf(c) ?? "") && refs2(c, "subject").length) && !clauseTargets.slice(1).some((c) => askedClause(ctx, c));
    if (ownLater) for (const t of clauseTargets.slice(1)) {
      clauseUnit(ctx, t, {});
      count(ctx.memory, "coordinatedClausesSplit");
    }
    for (const t of ownLater ? clauseTargets.slice(0, 1) : clauseTargets) {
      const inner = convertClause(ctx, t, { nested: { mood: nestedMood, controller: controller.length ? controller : n.slots.filter(([k]) => k === "agent").map(([, v]) => v), role: role2 } });
      if (inner?.node) {
        inner.node.nestedRole = role2;
        if (out2.polarity && inner.node.kind === "event") inner.node.polarity ??= out2.polarity;
        if (out2.relation) put(inner.node, "relation", { atom: out2.relation });
        put(n, role2, { node: inner.node });
      }
      if (inner?.node && clauseTargets.length > 1 && clauseTargets.every((c) => askedClause(ctx, c)) && role2 === "theme" && complementizer && !info.nested && n.kind === "event" && (info.mood === "request" || info.mood === "question") && (splitAsked ??= segDecide(ctx.memory, "coord-asked", segFeats(ctx, info, "and", n), stackOn("segcoord")))) {
        (n.splitThemes ??= []).push(inner.node);
      }
    }
    if (clauseTargets.length > 1) count(ctx.memory, "coordinatedClausesInOneRole");
    return;
  }
  let values = convertArg(ctx, targetId, "relation", n, info);
  if (!marker) {
    for (const v of values) put(n, "theme", v);
    return;
  }
  const facts = {
    event: n.kind === "event" && !!n.concept,
    passive: info.passive,
    person: values.length > 0 && values.every(isPerson),
    name: values.length > 0 && values.every(isName),
    time_word: values.some((v) => v.word && isClass(v.word, "time_adverb")),
    plain: !values.some((v) => v.node && has(v.node, "quantity")),
    quantity: values.some((v) => v.node && has(v.node, "quantity")),
    ...verbFacts(n),
    ...kindFacts(ctx, target, values)
  };
  const commonThing = values.some((v) => v.node && v.node.kind === "thing" && (v.node.concept || get2(v.node, "quantity")?.num !== void 0) || v.word && !isClass(v.word, "question") && !isClass(v.word, "pronoun"));
  const timeByKind = commonThing && !facts.person && !facts.name && timeKind(ctx, target);
  if (timeByKind) count(ctx.memory, "timeKindLinked");
  facts.physical = commonThing && !facts.person && !facts.living && !timeByKind && physicalAt(ctx.part, headWordIndex(ctx, target));
  facts.thing_action = !stackOn("forpurpose") || actionWord(ctx, target);
  facts.time_point = facts.time_word || timeWords(target) || timeByKind;
  facts.time_value = facts.time_point || !(stackOn("timevalue") && timeRead(ctx, target)) && values.some((v) => v.node && v.node.concept && get2(v.node, "quantity")?.num !== void 0);
  const out = {};
  const timeForced = values.some((v) => v.word && isClass(v.word, "time_adverb")) || timeWords(target) && !/^(?:from|to|until|till|since|before|after|by)$/u.test(lower4(marker));
  const decisionsBefore = ctx.memory.decisions.length;
  ctx.site = { rel: r, target, host: n };
  const role = hintedLinkRole(ctx, decisionsBefore, timeForced ? "time" : linkRole(ctx, marker, facts, out), target, out, (r2) => relationOf(linkWordOf(marker), r2));
  if (!role) return;
  if (timeForced) {
    const relation3 = relationOf(linkWordOf(marker), "time");
    if (relation3) out.relation = relation3;
  }
  negatedLink(ctx, r, out);
  if (stackOn("dates") && role === "time" && out.relation && values.length === 1 && yearLike(values[0].num)) {
    values = [{ node: dateNode({ year: values[0].num }, String(values[0].num), { part: ctx.part.index, position: ctx.first.get(targetId) ?? 0 }) }];
    count(ctx.memory, "datesRead");
  }
  for (const v of decorate(insituValues(ctx, values), out)) put(n, role, v);
}
function negatedLink(ctx, r, out) {
  if (!r?.slots || !vals2(r, "negation").length || !stackOn("linkneg")) return;
  if (out.polarity === "negative") delete out.polarity;
  else out.polarity = "negative";
  count(ctx.memory, "linkNegations");
}
var AMOUNT = "amount";
function operationNode(ctx, operation, operands, id) {
  const n = node("thing", { concept: operation, sign: "new", operation: true, part: ctx.part.index, position: ctx.first.get(id) ?? 0 });
  for (const v of operands) put(n, "theme", v.node ? v : { num: v.num ?? numberOf2(v.word).value });
  count(ctx.memory, "arithmeticOperations");
  return n;
}
var isNumberWord = (w) => {
  const n = numberOf2(w ?? "");
  return !!n && ["numeral", "cardinal"].includes(n.kind);
};
function looksOperation(ctx, id, depth = 0) {
  const w = ctx.byId.get(id);
  if (!w || depth > 6) return false;
  if (w.type === "syntax.coordination") return !!operationOf(lower4(vals2(w, "conjunction")[0])) && refs2(w, "conjunct").every((c) => looksOperand(ctx, c, depth + 1));
  if (w.type !== "syntax.nominal") return false;
  const head = val(w, "head") ?? "", deps = vals2(w, "dependent"), rels = ctx.relsFrom.get(w.id) ?? [];
  if (!deps.length && inlineExpression(head)) return true;
  if (operationOf(head) && deps.length === 1 && isNumberWord(deps[0])) return rels.some((r) => !vals2(r, "marker").length && looksOperand(ctx, refs2(r, "to")[0], depth + 1));
  if (!isNumberWord(head) || deps.length) return false;
  return rels.some((r) => {
    if (operationOf(vals2(r, "marker").join(" "))) return looksOperand(ctx, refs2(r, "to")[0], depth + 1);
    const c = !vals2(r, "marker").length && ctx.byId.get(refs2(r, "to")[0]);
    const by = c?.type === "syntax.clause" && (ctx.relsFrom.get(c.id) ?? []).find((x) => lower4(vals2(x, "marker").join(" ")) === "by");
    return !!by && !!operationOf(lower4(val(c, "verb") ?? "") + " by") && looksOperand(ctx, refs2(by, "to")[0], depth + 1);
  });
}
var looksOperand = (ctx, id, depth = 0) => {
  const w = ctx.byId.get(id);
  return !!w && (w.type === "syntax.nominal" && isNumberWord(val(w, "head")) && !vals2(w, "dependent").length || looksOperation(ctx, id, depth));
};
function nominalDate(ctx, wire, headWords, deps, position) {
  const part = { part: ctx.part.index, position };
  if (headWords.length === 1 && !deps.length) {
    const iso = isoDate(headWords[0]);
    if (iso) {
      count(ctx.memory, "datesRead");
      return dateNode(iso, headWords[0], part);
    }
  }
  const month = headWords.length === 1 && monthOf(headWords[0]);
  if (!month) return null;
  const dayDep = deps.length === 1 && /^\d{1,2}(?:st|nd|rd|th)?$/u.test(deps[0].text) ? Number(deps[0].text.replace(/\D/gu, "")) : null;
  if (deps.length && dayDep === null) return null;
  const rels = ctx.relsFrom.get(wire.id) ?? [];
  const yearRel = rels.length === 1 && !vals2(rels[0], "marker").length ? rels[0] : null;
  const yearWire = yearRel && ctx.byId.get(refs2(yearRel, "to")[0]);
  const year = yearWire?.type === "syntax.nominal" && !vals2(yearWire, "dependent").length && /^\d{4}$/u.test(val(yearWire, "head") ?? "") ? Number(val(yearWire, "head")) : null;
  if (rels.length && year === null) return null;
  if (dayDep === null && year === null) return null;
  if (yearRel) (ctx.absorbed ??= /* @__PURE__ */ new Set()).add(yearRel.id);
  const parts2 = { ...year !== null ? { year } : {}, month, ...dayDep !== null ? { day: dayDep } : {} };
  count(ctx.memory, "datesRead");
  return dateNode(parts2, [dayDep, headWords[0], year].filter((x) => x !== null).join(" "), part);
}
function nominalOperation(ctx, wire, headWords, deps, role, owner, info) {
  const head = val(wire, "head") ?? "", rels = ctx.relsFrom.get(wire.id) ?? [];
  const inline = !vals2(wire, "dependent").length && inlineExpression(head);
  if (inline) return operationNode(ctx, inline.operation, inline.operands.map((num2) => ({ num: num2 })), wire.id);
  const operandsOf = (r) => looksOperand(ctx, refs2(r, "to")[0]) ? convertArg(ctx, refs2(r, "to")[0], role, owner, info) : [];
  const number = headWords.length === 1 && numberOf2(head);
  if (number && ["numeral", "cardinal"].includes(number.kind) && !deps.length) {
    for (const r of rels) {
      const operation2 = operationOf(vals2(r, "marker").join(" "));
      if (!operation2) continue;
      const right = operandsOf(r);
      if (right.length && right.every(isOperand)) return operationNode(ctx, operation2, [{ num: number.value }, ...right], wire.id);
    }
    for (const r of rels.filter((x) => !vals2(x, "marker").length)) {
      const c = ctx.byId.get(refs2(r, "to")[0]);
      if (c?.type !== "syntax.clause") continue;
      const by = (ctx.relsFrom.get(c.id) ?? []).find((x) => lower4(vals2(x, "marker").join(" ")) === "by");
      const operation2 = by && operationOf(lower4(val(c, "verb") ?? "") + " by");
      const right = operation2 ? operandsOf(by) : [];
      if (right.length && right.every(isOperand)) return operationNode(ctx, operation2, [{ num: number.value }, ...right], wire.id);
    }
  }
  const operation = headWords.length === 1 && operationOf(head);
  const left = deps.length === 1 && numberOf2(deps[0].text);
  if (operation && left && ["numeral", "cardinal"].includes(left.kind)) {
    const r = rels.find((x) => !vals2(x, "marker").length);
    const right = r ? operandsOf(r) : [];
    if (right.length && right.every(isOperand)) return operationNode(ctx, operation, [{ num: left.value }, ...right], wire.id);
  }
  return null;
}
var OBJECT_AND_POSSESSIVE = /* @__PURE__ */ new Set(["her"]);
var notPossessive = (w) => {
  const rows2 = wordRows(w).filter((r) => one(r, "class") === "pronoun");
  return rows2.length > 0 && !OBJECT_AND_POSSESSIVE.has(lower4(w)) && rows2.every((r) => one(r, "case") === "object");
};
function copula(info) {
  const { ctx, clause: clause2, mood } = info;
  const subject = info.subjectId && ctx.byId.get(info.subjectId);
  const questionHead = (w) => w?.type === "syntax.nominal" && isClass(val(w, "head"), "question");
  if (stackOn("strandedask")) {
    const stranded = info.complements.filter((id) => questionHead(ctx.byId.get(id)) && info.complements.some((o) => o !== id && (ctx.relsFrom.get(o) ?? []).some((r) => refs2(r, "to")[0] === id)));
    if (stranded.length) {
      info.complements = info.complements.filter((id) => !stranded.includes(id));
      count(ctx.memory, "strandedQuestionWords");
    }
  }
  const comps = info.complements.map((id) => ctx.byId.get(id));
  const questionDependent = (w) => w?.type === "syntax.nominal" && vals2(w, "dependent").some((d) => isClass(d, "question"));
  let hostSlots = null;
  const moveOnto = (target) => {
    if (!hostSlots) {
      const host = node("event", { concept: null });
      modifiersOf({ ...info, mood: "question" }, host);
      for (const r of [...info.relations, ...info.repaired.map((x) => ({ repaired: x }))]) relation2(info, host, r);
      hostSlots = host.slots;
    }
    const bare = !target.slots.length;
    for (const [k, v] of hostSlots) if (k !== "manner" || bare) put(target, k, v);
    return target;
  };
  const asThing = (values) => values.find((v) => v.node)?.node ?? (values[0]?.word ? node("thing", { concept: values[0].word, sign: "known", part: ctx.part.index }) : null);
  const blank = stackOn("blank") && subject && !comps.length && vals2(clause2, "modifier").some((m) => /^_{2,}$/u.test(m.trim()));
  if (blank) {
    const t = asThing(convertArg(ctx, subject.id, "subject", null, info));
    if (t) {
      count(ctx.memory, "blankAsked");
      return { node: moveOnto(t), mood: "question", form: formOf(clause2), flags: info.facts, collapsed: true };
    }
  }
  const others = (values) => {
    const rest = info.nested ? [] : values.filter((v) => v.node).map((v) => v.node).slice(1);
    return rest.length && segDecide(ctx.memory, "coord-copula", segFeats(ctx, info, "and", null), coordinationOn()) ? rest : [];
  };
  const askEach = (things, result) => {
    if (!things.length) return result;
    const coordinated = {};
    things.forEach((t, i) => ctx.units.push({
      kind: "clause",
      node: moveOnto(t),
      mood,
      form: formOf(clause2),
      flags: info.facts,
      collapsed: true,
      part: ctx.part,
      position: (ctx.first.get(clause2.id) ?? 0) + (i + 1) * 1e-3,
      coordinated
    }));
    count(ctx.memory, "coordinatedThingsAsGoals", things.length);
    return { ...result, coordinated };
  };
  if (subject && !questionHead(subject) && info.modifiers.some((m, i) => askedRun(lower4(m.text), lower4(info.modifiers[i + 1]?.text)))) {
    const t = asThing(convertArg(ctx, subject.id, "subject", null, info));
    if (t) return { node: moveOnto(t), mood, form: formOf(clause2), flags: info.facts, collapsed: true };
  }
  const much = info.modifiers.findIndex((m, i) => lower4(m.text) === "how" && lower4(info.modifiers[i + 1]?.text) === "much");
  if (much >= 0 && subject && !questionHead(subject) && !comps.length) {
    const t = asThing(convertArg(ctx, subject.id, "subject", null, info));
    if (t?.operation) return { node: moveOnto(t), mood, form: formOf(clause2), flags: info.facts, collapsed: true };
    if (t) {
      const amount = node("thing", { sign: "new", concept: AMOUNT, part: ctx.part.index, position: ctx.first.get(clause2.id) ?? 0 });
      put(amount, "quantity", { atom: "asked" });
      put(amount, "possessor", { node: t });
      info.modifiers = info.modifiers.filter((m, i) => i !== much && i !== much + 1);
      return { node: moveOnto(amount), mood, form: formOf(clause2), flags: info.facts, collapsed: true };
    }
  }
  if (subject && questionDependent(subject) && !comps.some((c) => questionHead(c) || questionDependent(c))) {
    const t = asThing(convertArg(ctx, subject.id, "subject", null, info));
    if (t) {
      comps.forEach((c, i) => {
        for (const v of convertArg(ctx, c.id, "complement", null, info)) {
          const degree = v.node && !v.node.slots.length && v.node.concept && degreeOf(v.node.concept);
          if (degree) put(t, degree.degree, { word: degree.lemma });
          else put(t, timeLike(ctx, c.id, i + 1, info) ? "time" : "property", v);
        }
      });
      if (stackOn("copulamod")) {
        const said = info.modifiers.filter((m) => describingWord(m.text) && !ctx.scope.has(m.first));
        for (const m of said) {
          const d = degreeOf(m.text);
          if (d) put(t, d.degree, { word: d.lemma });
          else put(t, "property", { word: lower4(m.text) });
        }
        if (said.length) {
          info.modifiers = info.modifiers.filter((m) => !said.includes(m));
          count(ctx.memory, "copulaDescribingOnAsked");
        }
      }
      return { node: moveOnto(t), mood, form: formOf(clause2), flags: info.facts, collapsed: true };
    }
  }
  const thereValues = info.subjectHead === "there" && comps.length && stackOn("copulaall") ? comps.flatMap((w) => convertArg(ctx, w.id, "complement", null, info)) : null;
  if (stackOn("existbe") && info.subjectHead === "there" && comps.length && !info.facts.quantity_asked && !comps.some((c) => questionHead(c) || questionDependent(c))) {
    const e2 = node("event", {
      concept: null,
      copula: true,
      mood,
      form: formOf(clause2),
      part: ctx.part.index,
      position: ctx.first.get(clause2.id) ?? 0,
      finite: !!info.nested && /^(?:declarative|interrogative)$/u.test(formOf(clause2) ?? ""),
      tense: info.tense,
      aspect: info.aspect,
      modality: info.modality,
      polarity: info.polarity,
      flags: info.facts
    });
    ctx.memory.events.set(e2.uid, e2);
    for (const v of thereValues ?? convertArg(ctx, comps[0].id, "complement", null, info).slice(0, 1)) put(e2, "theme", v);
    modifiersOf(info, e2);
    for (const r of [...info.relations, ...info.repaired.map((x) => ({ repaired: x }))]) relation2(info, e2, r);
    count(ctx.memory, "existentialBe");
    return { node: e2, mood, form: formOf(clause2), flags: info.facts };
  }
  if (info.subjectHead === "there" && comps.length && !(thereValues?.length > 1)) {
    const t = asThing(convertArg(ctx, comps[0].id, "complement", null, info));
    if (t) return { node: moveOnto(t), mood, form: formOf(clause2), flags: info.facts, collapsed: true };
  }
  const q = comps.find((c) => questionHead(c) || questionDependent(c));
  if (q && subject && !questionHead(subject)) {
    const subjectValues = convertArg(ctx, subject.id, "subject", null, info);
    const t = asThing(subjectValues);
    if (t && stackOn("whatis") && definitionAsked(ctx, info, q, subject, t)) {
      const asking2 = (thing) => {
        const w = node("event", { concept: null, mood, form: formOf(clause2), part: ctx.part.index, position: thing.position ?? ctx.first.get(clause2.id) ?? 0, flags: info.facts });
        ctx.memory.events.set(w.uid, w);
        moveOnto(w);
        put(w, "topic", { node: thing });
        return w;
      };
      count(ctx.memory, "definitionQuestions");
      const rest = others(subjectValues), coordinated = rest.length ? {} : void 0;
      rest.forEach((o, i) => ctx.units.push({
        kind: "clause",
        node: asking2(o),
        mood,
        form: formOf(clause2),
        flags: info.facts,
        collapsed: true,
        part: ctx.part,
        position: (ctx.first.get(clause2.id) ?? 0) + (i + 1) * 1e-3,
        coordinated
      }));
      return { node: asking2(t), mood, form: formOf(clause2), flags: info.facts, collapsed: true, coordinated };
    }
    if (t) {
      if (questionDependent(q)) {
        const noun = nounBase(val(q, "head")).lemma;
        if (goalSchema.slots[noun] && !["concept", "name", "text"].includes(noun)) put(t, noun, { atom: "asked" });
        else {
          const what = asThing(convertArg(ctx, q.id, "complement", null, info));
          if (what) put(t, "property", { node: what });
          count(ctx.memory, "questionNounNotARole");
        }
      }
      const result = { node: moveOnto(t), mood, form: formOf(clause2), flags: info.facts, collapsed: true };
      return questionDependent(q) ? result : askEach(others(subjectValues), result);
    }
  }
  if (subject && questionHead(subject) && comps.length) {
    const compValues = convertArg(ctx, comps[0].id, "complement", null, info);
    const t = asThing(compValues);
    if (t) return askEach(others(compValues), { node: moveOnto(t), mood, form: formOf(clause2), flags: info.facts, collapsed: true });
  }
  const runWords = /* @__PURE__ */ new Set(), runBefore = /* @__PURE__ */ new Map();
  info.modifiers.forEach((m, i) => {
    const run = degreeRunAt(info.modifiers, i);
    if (!run) return;
    for (let k = 0; k < run.words.length; k++) runWords.add(info.modifiers[i + k]);
    const after = info.modifiers[i + run.words.length];
    if (after) runBefore.set(after, { run, words: info.modifiers.slice(i, i + run.words.length) });
  });
  const describing2 = info.modifiers.filter((m) => !isClass(m.text, "question") && !isClass(m.text, "negation") && !isClass(m.text, "adverb", "silent", "yes") && !isClass(m.text, "time_adverb") && !tables.linking.has(lower4(m.text)) && !ctx.scope.has(m.first) && !runWords.has(m) && !(grammarOn() && rowOf(lower4(m.text), "article")));
  if (!describing2.length && !comps.length && info.modifiers.length === 1 && isClass(info.modifiers[0].text, "adverb", "silent", "yes") && !nuanceRow(info.modifiers[0].text)) describing2.push(info.modifiers[0]);
  if (!describing2.length && !comps.length) return null;
  const e = node("event", {
    concept: null,
    copula: true,
    mood,
    form: formOf(clause2),
    part: ctx.part.index,
    position: ctx.first.get(clause2.id) ?? 0,
    finite: !!info.nested && /^(?:declarative|interrogative)$/u.test(formOf(clause2) ?? ""),
    tense: info.tense,
    aspect: info.aspect,
    modality: info.modality,
    polarity: info.polarity,
    flags: info.facts
  });
  ctx.memory.events.set(e.uid, e);
  if (describing2.length) {
    const degree = degreeOf(describing2[0].text);
    e.concept = degree ? degree.lemma : lower4(describing2[0].text);
    if (degree) put(e, degree.degree, { word: degree.lemma });
    const before4 = info.modifiers.find((m) => m.first === describing2[0].first - 1 && degreeValue(lower4(m.text)));
    if (before4) put(e, "degree", { atom: degreeValue(lower4(before4.text)) });
    const run = runBefore.get(describing2[0]);
    if (run && !before4) put(e, "degree", { atom: one(run.run, "degree") });
    info.modifiers = info.modifiers.filter((m) => m !== describing2[0] && m !== before4 && !run?.words.includes(m));
  } else if (timeWords(comps[0])) {
    for (const v of convertArg(ctx, comps[0].id, "complement", null, info)) put(e, "time", v);
  } else {
    const values = stackOn("copulaall") ? comps.flatMap((w) => convertArg(ctx, w.id, "complement", null, info)) : convertArg(ctx, comps[0].id, "complement", null, info);
    const c = values.find((v) => v.node)?.node;
    if (stackOn("copulaall") && values.length > 1) {
      e.several = true;
      for (const v of values) put(e, "theme", v);
      count(ctx.memory, "copulaSeveral");
    } else if (c && c.kind === "thing" && c.concept) {
      e.concept = c.concept;
      e.names = c.names;
      e.slots.push(...c.slots);
      if (stackOn("relgapfix")) c.target = { node: e };
    } else if (c && c.kind === "thing" && !c.names.length) e.slots.push(...c.slots);
    else if (values[0]?.word) e.concept = values[0].word;
    else if (values[0]) put(e, "theme", values[0]);
  }
  const clauseAfter = [...info.relations, ...info.complements.flatMap((id) => ctx.relsFrom.get(id) ?? [])].some((r) => ctx.byId.get(refs2(r, "to")[0])?.type === "syntax.clause");
  const expletive = info.subjectHead === "it" && clauseAfter;
  if (expletive) count(ctx.memory, "expletiveIt");
  for (const v of info.subjectId && !expletive ? convertArg(ctx, info.subjectId, "subject", e, info) : info.inheritedSubject ?? info.nested?.controller ?? []) put(e, e.several ? "agent" : "theme", v);
  modifiersOf(info, e);
  for (const r of [...info.relations, ...info.repaired.map((x) => ({ repaired: x }))]) relation2(info, e, r);
  return { node: e, mood, form: formOf(clause2), flags: info.facts };
}
function definitionAsked(ctx, info, q, subject, t) {
  if (info.nested || info.mood !== "question" || info.tense && info.tense !== "present" || info.modality) return false;
  if (q.type !== "syntax.nominal" || lower4(val(q, "head")) !== "what" || vals2(q, "dependent").length) return false;
  if ([...info.relations, ...ctx.relsFrom.get(q.id) ?? []].some((r) => refs2(r, "to")[0] === q.id || lower4(vals2(r, "marker").join(" ")) === "like")) return false;
  if (t.operation || t.asked) return false;
  const nominals = subject.type === "syntax.coordination" ? refs2(subject, "conjunct").map((id) => ctx.byId.get(id)) : [subject];
  return nominals.every((w) => {
    if (w?.type !== "syntax.nominal") return false;
    const head = lower4(val(w, "head") ?? ""), deps = vals2(w, "dependent").flatMap(splitWords).map(lower4);
    if (!head || isClass(head, "pronoun") || isClass(head, "demonstrative") || isClass(head, "question") || isClass(head, "quantity") || rowOf(head, "article")) return false;
    if (deps.some((d) => one(rowOf(d, "article") ?? { attrs: {} }, "sign") === "known" || isClass(d, "demonstrative") || isClass(d, "question") || isClass(d, "pronoun", "case", "possessive"))) return false;
    if (deps.some((d) => one(rowOf(d, "article") ?? { attrs: {} }, "value") || isClass(d, "quantity") || numberOf2(d) != null || /^\d/u.test(d) || degreeOf(d)?.degree === "most" || d === "most")) return false;
    if (deps.some((d) => describingWord(d))) return false;
    return !(ctx.relsFrom.get(w.id) ?? []).some((r) => ["'s", "\u2019s"].includes(lower4(vals2(r, "marker").join(" "))) || ctx.byId.get(refs2(r, "to")[0])?.type === "syntax.clause");
  });
}
function fragment(ctx, clause2, { relations, modifiers, complements, subjectId, facts }) {
  const host = node("event", { concept: null, fragment: true, part: ctx.part.index, position: ctx.first.get(clause2.id) ?? 0 });
  const info = { ctx, clause: clause2, mood: "fragment", facts, relations, repaired: [], modifiers, complements, subjectId, passive: false };
  if (stackOn("arithop") && !relations.length && [subjectId, ...complements].filter(Boolean).length === 1 && looksOperation(ctx, [subjectId, ...complements].find(Boolean))) {
    const values = convertArg(ctx, [subjectId, ...complements].find(Boolean), "complement", null, info);
    if (values.length === 1 && values[0].node?.operation) {
      count(ctx.memory, "operationFragments");
      return { node: values[0].node, mood: "question", form: "fragment", flags: facts, collapsed: true };
    }
  }
  modifiersOf(info, host);
  for (const r of relations) relation2(info, host, r);
  for (const id of [subjectId, ...complements].filter(Boolean)) for (const v of convertArg(ctx, id, "complement", host, info)) put(host, "theme", v);
  if (stackOn("fragsearch") && !vals2(clause2, "discourse").length && wholePiece(ctx, clause2)) {
    const found = searchFragment(ctx, host, modifiers, facts);
    if (found) return found;
  }
  return { node: host, mood: "fragment", form: "fragment", flags: facts, question: asksPiece(ctx.part.text) };
}
function wholePiece(ctx, clause2) {
  if (refs2(clause2, "ellipsis").length || ctx.wires.some((w) => w !== clause2 && w.slots.some(([k, raw]) => raw === "$" + clause2.id && !(w.type === "syntax.relation" && k === "from")))) return false;
  const seen = /* @__PURE__ */ new Set([clause2.id]);
  for (let grew = true; grew; ) {
    grew = false;
    for (const w of ctx.wires) {
      const from = w.type === "syntax.relation" ? refs2(w, "from")[0] : null;
      if (!seen.has(w.id) && from && seen.has(from)) {
        seen.add(w.id);
        grew = true;
      }
      if (!seen.has(w.id)) continue;
      for (const id of refs2(w)) if (!seen.has(id)) {
        seen.add(id);
        grew = true;
      }
    }
  }
  return ctx.wires.every((w) => w.type !== "syntax.clause" || seen.has(w.id));
}
function searchFragment(ctx, host, modifiers, facts) {
  if (host.slots.some(([k, v]) => (k === "theme" || k === "topic") && v.node) || !host.slots.length) return null;
  const { part, memory } = ctx;
  if (part.indexInTurn || /\bwhat\s+if\b/iu.test(part.text)) return null;
  const asks = asksPiece(part.text);
  const earlier = (memory.goals ?? []).filter((g) => g.node.kind !== "attachment" && g.kind !== "expressive" && g.kind !== "attachment" && (g.node.concept || g.node.names?.length) && (g.turn === part.turn || asks));
  if (earlier.length) return null;
  const done = (node3, mood, what) => {
    count(memory, what);
    delete node3.nestedRole;
    drop2(node3, "relation");
    return { node: node3, mood, form: "fragment", flags: facts, collapsed: true };
  };
  const held = host.slots.map(([, v]) => v.node).filter(Boolean);
  const clause2 = host.slots.find(([k, v]) => k !== "condition" && v.node?.kind === "event" && v.node.concept)?.[1].node;
  if (clause2) return done(clause2, asks ? "question" : "statement", "searchFragmentClauses");
  const innerThings = held.filter((n) => n.kind === "event" && !n.concept).flatMap((n) => n.slots.filter(([, v]) => v.node?.kind === "thing" && (v.node.concept || v.node.names?.length)).map(([, v]) => v.node));
  const innerThing = innerThings.find((n) => get2(n, "quantity")?.atom === "asked") ?? innerThings.sort((a, b) => (a.position ?? 0) - (b.position ?? 0))[0];
  if (innerThing && asks) return done(innerThing, "question", "searchFragmentInnerThings");
  const mods = modifiers.map((m) => lower4(m.text));
  if (mods.includes("how") && (mods.includes("much") || mods.includes("many"))) {
    const amount = node("thing", { sign: "new", concept: AMOUNT, part: part.index, position: host.position });
    put(amount, "quantity", { atom: "asked" });
    for (const [k, v] of host.slots) put(amount, k, v);
    return done(amount, "question", "searchFragmentAmounts");
  }
  const thing = asks && held.find((n) => n.kind === "thing" && (n.concept || n.names?.length));
  if (thing) return done(thing, "question", "searchFragmentThings");
  return null;
}
function convertArg(ctx, id, role, owner, info) {
  return enterWire(ctx, id, [], () => convertArgOnce(ctx, id, role, owner, info));
}
function convertArgOnce(ctx, id, role, owner, info) {
  const wire = ctx.byId.get(id);
  if (!wire) return [];
  if (wire.type === "syntax.coordination") {
    const conjunction = lower4(vals2(wire, "conjunction")[0]);
    const parts2 = refs2(wire, "conjunct").filter((c) => !trailerConjunct(ctx.byId.get(c))).flatMap((c) => convertArg(ctx, c, role, owner, info));
    const operation = stackOn("arithop") && operationOf(conjunction);
    if (operation && parts2.length >= 2 && parts2.every(isOperand)) return [{ node: operationNode(ctx, operation, parts2, id) }];
    if (stackOn("coordrel")) coordinationRelations(ctx, wire, parts2, info, conjunction === "or" || conjunction === "nor");
    if (conjunction === "or" || conjunction === "nor") {
      const choice = node("thing", { sign: "new", part: ctx.part.index, position: ctx.first.get(id) ?? 0 });
      for (const v of parts2) put(choice, "either", v);
      return [{ node: choice }];
    }
    if (parts2.length > 1) ctx.memory.mentions.push({
      group: parts2,
      part: ctx.part.index,
      turn: ctx.part.turn,
      position: ctx.first.get(id) ?? 0,
      role,
      number: "plural",
      personLike: parts2.every(isPerson),
      clause: owner?.uid
    });
    if (coordinationOn()) shareAcrossConjuncts(ctx, wire, parts2, info);
    return parts2;
  }
  if (wire.type === "syntax.clause") {
    const inner = convertClauseOnce(ctx, wire, { nested: { mood: info?.mood ?? "statement", controller: null } });
    return inner?.node ? [{ node: inner.node }] : [];
  }
  if (wire.type === "syntax.relation") return [];
  return nominal(ctx, wire, role, owner, info);
}
function thingRelation(ctx, n, marker, values, target, hosts = [n], rel = null) {
  const facts = {
    person: values.length > 0 && values.every(isPerson),
    name: values.length > 0 && values.every(isName),
    plain: !has(n, "quantity"),
    quantity: has(n, "quantity"),
    time_word: values.some((v) => v.word && isClass(v.word, "time_adverb")),
    thing_host: !n.names.length,
    partitive: !n.concept && !n.names.length && has(n, "quantity"),
    ...kindFacts(ctx, target, values)
  };
  const commonThing = values.some((v) => v.node && v.node.kind === "thing" && (v.node.concept || get2(v.node, "quantity")?.num !== void 0) || v.word && !isClass(v.word, "question") && !isClass(v.word, "pronoun"));
  const timeByKind = commonThing && !facts.person && !facts.name && timeKind(ctx, target);
  if (timeByKind) count(ctx.memory, "timeKindLinked");
  facts.physical = commonThing && !facts.person && !facts.living && !timeByKind && physicalAt(ctx.part, headWordIndex(ctx, target));
  facts.thing_action = !stackOn("forpurpose") || actionWord(ctx, target);
  facts.time_point = facts.time_word || timeWords(target) || timeByKind;
  facts.time_value = facts.time_point || !(stackOn("timevalue") && timeRead(ctx, target)) && values.some((v) => v.node && v.node.concept && get2(v.node, "quantity")?.num !== void 0);
  const out = {};
  ctx.site = { rel, target, host: n };
  let roleKey = n.refKind === "one" && lower4(marker) === "of" ? "whole" : linkRole(ctx, marker, facts, out, "topic");
  if (n.refKind === "one" && roleKey === "whole") n.partitive = values.find((v) => v.node)?.node;
  if (stackOn("numargs") && lower4(marker) === "of" && (values.length > 1 || values[0]?.node?.operation) && values.every(isOperand) && n.kind === "thing" && n.concept && !numberOf2(n.concept)) {
    roleKey = "theme";
    delete out.relation;
    count(ctx.memory, "numberArguments");
  }
  if (roleKey === "unit" && hosts.length === 1 && n.kind === "thing" && n.concept && !n.names.length) {
    const t = values.length === 1 ? values[0].node : null;
    if (t && t.kind === "thing" && t.concept && !t.target && !t.names.length) {
      const unitWord = n.concept;
      n.concept = t.concept;
      n.slots.push(...t.slots);
      t.target = { node: n };
      put(n, "unit", { word: unitWord });
      count(ctx.memory, "unitsTurned");
      return;
    }
  }
  if (values.some((v) => v.word && isClass(v.word, "time_adverb"))) {
    roleKey = "time";
    delete out.relation;
    const relation3 = relationOf(linkWordOf(marker), "time");
    if (relation3) out.relation = relation3;
  }
  if (!roleKey) return;
  negatedLink(ctx, rel, out);
  const decorated = decorate(insituValues(ctx, values), out);
  for (const h of hosts) for (const v of decorated) put(h, roleKey, v);
}
function insituValues(ctx, values) {
  if (!stackOn("insitu") || values.length !== 1 || values[0].node?.kind !== "thing" || !values[0].node.asked || !["which", "what"].includes(values[0].node.asked)) return values;
  if (/\bwhat\s+if\b/iu.test(ctx.part.text ?? "")) return values;
  ctx.insitu = true;
  count(ctx.memory, "insituAsked");
  const thing = values[0].node;
  if (stackOn("askedwire") && thing.concept && !NAMES_ROLE.has(thing.concept)) return [{ node: askedThing(thing) }];
  return [{ atom: "asked" }];
}
var NAMES_ROLE = /* @__PURE__ */ new Set([...ROLES2, "time", "place", "moment"]);
function askedThing(thing) {
  thing.asked = null;
  thing.type = "query";
  if (!thing.slots.some(([k]) => k === "identity")) put(thing, "identity", { atom: "asked" });
  return thing;
}
function askedValue(ctx, wire, noun) {
  if (!stackOn("askedwire") || NAMES_ROLE.has(noun)) return { atom: "asked" };
  const thing = node("thing", { sign: "new", concept: noun, part: ctx.part.index, position: ctx.first.get(wire) ?? 0 });
  return { node: askedThing(thing) };
}
function shareAcrossConjuncts(ctx, wire, parts2, info) {
  const things = parts2.filter((v) => v.node?.kind === "thing").map((v) => v.node);
  if (!things.length) return;
  const conjuncts = refs2(wire, "conjunct").map((id) => ctx.byId.get(id));
  const first2 = things[0];
  conjuncts.slice(1).forEach((c) => {
    if (c?.type !== "syntax.nominal" || vals2(c, "dependent").length || (ctx.relsFrom.get(c.id) ?? []).length) return;
    const t = things.find((x) => x !== first2 && x.position === (ctx.first.get(c.id) ?? -1));
    if (!t || t.names.length || !t.concept) return;
    const owners = first2.slots.filter(([k]) => k === "possessor");
    if (owners.length && !has(t, "possessor")) {
      t.slots.push(...owners);
      t.sign = "known";
      count(ctx.memory, "sharedPossessors");
    }
    if (first2.definite && !t.definite && t.sign !== "new") {
      t.definite = true;
      t.sign = "known";
    }
  });
  if (things.length < 2) return;
  for (const r of ctx.relsFrom.get(wire.id) ?? []) {
    const marker = vals2(r, "marker").join(" "), target = ctx.byId.get(refs2(r, "to")[0]);
    if (!marker || target?.type !== "syntax.nominal" || /^['’]s$/u.test(marker)) continue;
    const values = convertArg(ctx, target.id, "relation", first2, info);
    thingRelation(ctx, first2, marker, values, target, things, r);
    count(ctx.memory, "sharedRelations");
  }
}
function relativeHost(marker, thing) {
  if (!stackOn("relgapfix")) return thing;
  return !marker || splitWords(marker).every((w) => isClass(w, "relative") || isClass(w, "question")) ? thing : null;
}
function coordinationRelations(ctx, wire, parts2, info, either) {
  const things = parts2.filter((v) => v.node?.kind === "thing").map((v) => v.node);
  if (!things.length) return;
  for (const r of ctx.relsFrom.get(wire.id) ?? []) {
    const marker = vals2(r, "marker").join(" "), target = ctx.byId.get(refs2(r, "to")[0]);
    if (!target || /^['’]s$/u.test(marker)) continue;
    const clauses = target.type === "syntax.clause" ? [target] : target.type === "syntax.coordination" && refs2(target, "conjunct").every((id) => ctx.byId.get(id)?.type === "syntax.clause") ? refs2(target, "conjunct").map((id) => ctx.byId.get(id)) : null;
    if (clauses) {
      for (const clause2 of clauses) {
        const inner = convertClause(ctx, clause2, { nested: { mood: info?.mood ?? "statement", controller: null, relative: relativeHost(marker, things[0]) } });
        if (!inner?.node) continue;
        if (!marker || splitWords(marker).every((w) => isClass(w, "relative") || isClass(w, "question"))) for (const t of things) put(t, "property", { node: inner.node });
        else {
          ctx.site = { rel: r, target: clause2, host: things[0] };
          const out = {}, role = linkRole(ctx, marker, { clause: true, clause_theme: false, thing_host: true }, out);
          if (role) for (const v of decorate([{ node: inner.node }], out)) for (const t of things) put(t, role, v);
        }
      }
      count(ctx.memory, "coordinationClauseRelations");
      continue;
    }
    if (either && marker && target.type === "syntax.nominal") {
      const values = convertArg(ctx, target.id, "relation", things[0], info);
      thingRelation(ctx, things[0], marker, values, target, things, r);
      count(ctx.memory, "coordinationEitherRelations");
    }
  }
}
function titleOwner(ctx, wires, r, X, Y, drop3) {
  if (ctx.part.shoutedText) return;
  if (X.slots.some(([k]) => k !== "dependent" && k !== "head") || Y.slots.some(([k]) => k !== "dependent" && k !== "head")) return;
  const lead = (d) => rowOf(lower4(d), "article") || isClass(lower4(d), "question") || ["many", "much"].includes(lower4(d));
  const xDeps = positioned(ctx, X, "dependent");
  const xLead = xDeps.filter((d) => lead(d.text)), xRest = xDeps.filter((d) => !lead(d.text));
  const yh = val(Y, "head") ?? "", yd = vals2(Y, "dependent");
  const xWords = [...xRest.map((d) => d.text), val(X, "head") ?? ""].flatMap(splitWords);
  if (xWords.length < 2 || !xWords.every((w) => capitalised(w) && !wordRows(lower4(w)).length) || !capitalised(yh) || /\s/u.test(yh) || wordRows(lower4(yh)).length || !nounBase(lower4(yh)).verified || !yd.every(lead)) return;
  const yHead = (ctx.pos.get(Y.id) ?? []).find((p) => p.key === "head")?.first;
  const xFirst = Math.min(...[...xRest.map((d) => d.first), ...(ctx.pos.get(X.id) ?? []).filter((p) => p.key === "head").map((p) => p.first)]);
  if (yHead === void 0 || !Number.isFinite(xFirst) || xFirst - yHead > 2 || xFirst <= yHead || xLead.some((d) => d.first > yHead)) return;
  if (wires.some((w) => w !== r && w.type === "syntax.relation" && refs2(w, "from")[0] === Y.id)) return;
  X.slots = [...Y.slots.filter(([k]) => k === "dependent"), ...xLead.map((d) => ["dependent", JSON.stringify(d.text)]), ["head", JSON.stringify(`${yh}${val(r, "marker")} ${xWords.join(" ")}`)]];
  ctx.pos.set(X.id, [...(ctx.pos.get(Y.id) ?? []).filter((p) => p.key === "dependent"), ...xLead.map((d) => ({ key: "dependent", first: d.first })), { key: "head", first: yHead }]);
  for (const w of wires) w.slots = w.slots.map(([k, raw]) => raw === "$" + Y.id && w !== r ? [k, "$" + X.id] : [k, raw]);
  drop3(/* @__PURE__ */ new Set([r.id, Y.id]));
  count(ctx.memory, "titleOwnersJoined");
}
function titleSpan(ctx, from, to) {
  const words = (w) => [...vals2(w, "dependent"), val(w, "head") ?? ""].flatMap(splitWords);
  const content = [...words(from), ...words(to)].filter((x) => !wordRows(x).length && !/^['’]s$/u.test(x));
  return content.length > 0 && content.every(capitalised);
}
function quantityRun(words, relations) {
  for (const row of tables.sequences) {
    if (!one(row, "quantity")) continue;
    const last = row.words.at(-1), lead = row.words.slice(0, -1);
    if (lead.length !== words.length || !lead.every((w, k) => words[k] === w)) continue;
    const relation3 = relations.find((r) => lower4(vals2(r, "marker").join(" ")) === last);
    if (relation3) return { value: one(row, "quantity"), relation: relation3 };
  }
  return null;
}
function nominal(ctx, wire, role, owner, info) {
  const { memory, part } = ctx;
  const headWords = splitWords(val(wire, "head") ?? "");
  const position = ctx.first.get(wire.id) ?? 0;
  const deps = positioned(ctx, wire, "dependent");
  if (ctx.titleCase && headWords.length > 1 && rowOf(lower4(headWords[0]), "article")) {
    deps.push({ text: headWords.shift(), first: position });
  }
  let head = headWords.at(-1) ?? "";
  const multiName = headWords.length > 1 && headWords.every(capitalised);
  if (headWords.length > 1 && !multiName) {
    deps.push(...headWords.slice(0, -1).map((text, k) => ({ text, first: position + k })));
    count(memory, "headsOfSeveralWords");
  }
  const headAt = positioned(ctx, wire, "head").at(-1)?.first;
  if (grammarOn() && headWords.length === 1 && rowOf(lower4(head), "particle") && deps.length && headAt !== void 0 && deps.at(-1).first === headAt - 1 && !wordRows(deps.at(-1).text).length && isVerbLemma(verbBase(lower4(deps.at(-1).text)).lemma)) {
    head = verbBase(lower4(deps.pop().text)).lemma + "-" + lower4(head);
    count(memory, "particleNouns");
  }
  const h = lower4(head);
  const mention = (n2, extra = {}) => memory.mentions.push({
    node: n2,
    part: part.index,
    turn: part.turn,
    position,
    role,
    clause: owner?.uid,
    subjectOf: role === "subject" ? owner?.uid : null,
    ...extra
  });
  if (stackOn("blank") && /^_{2,}$/u.test(val(wire, "head") ?? "") && !deps.length) {
    ctx.insitu = true;
    count(memory, "blankAsked");
    return [{ atom: "asked" }];
  }
  if (stackOn("dates")) {
    const d = nominalDate(ctx, wire, headWords, deps, position);
    if (d) return [{ node: d }];
  }
  if (stackOn("arithop")) {
    const op = nominalOperation(ctx, wire, headWords, deps, role, owner, info);
    if (op) return [{ node: op }];
  }
  if (info?.nested?.relative && isClass(h, "relative") && !deps.length) {
    if (["who", "whom", "whose"].includes(h)) info.nested.relative.personEvidence ??= "who";
    count(memory, "relativeGaps");
    if (stackOn("relgap") && h !== "whose") {
      info.nested.gapFilled = true;
      return [{ node: info.nested.relative }];
    }
    return [];
  }
  const amount = !multiName && quantityRun([...deps.map((d) => lower4(d.text)), h], ctx.relsFrom.get(wire.id) ?? []);
  if (amount) {
    const values = convertArg(ctx, refs2(amount.relation, "to")[0], role, owner, info);
    for (const v of values) if (v.node) {
      drop2(v.node, "quantity");
      put(v.node, "quantity", { atom: amount.value });
    }
    return values;
  }
  const pronoun = rowOf(h, "pronoun");
  if (pronoun && !deps.length && stackOn("pronounword") && notPossessive(h) && ctx.wires.some((r) => r.type === "syntax.relation" && !vals2(r, "marker").length && refs2(r, "to")[0] === wire.id && ctx.byId.get(refs2(r, "from")[0])?.type === "syntax.nominal")) {
    count(memory, "pronounsAsWords");
    return [{ word: h }];
  }
  if (pronoun && !deps.length) {
    const person = one(pronoun, "person");
    if ((person === "user" || person === "assistant") && owner?.kind === "event" && info) for (const r of ctx.relsFrom.get(wire.id) ?? []) relation2(info, owner, r);
    if (person === "user") return [{ atom: "user" }];
    if (person === "assistant") return [{ atom: "assistant" }];
    const ref = node("ref", {
      refKind: one(pronoun, "case") === "reflexive" ? "reflexive" : "pronoun",
      word: h,
      number: one(pronoun, "number") ?? "plural",
      referent: one(pronoun, "referent"),
      gender: one(pronoun, "gender") ?? null,
      case: one(pronoun, "case"),
      part: part.index,
      turn: part.turn,
      position,
      clause: owner?.uid,
      role
    });
    mention(ref, { number: ref.number, personLike: ref.referent === "person" });
    for (const r of ctx.relsFrom.get(wire.id) ?? []) {
      const target = ctx.byId.get(refs2(r, "to")[0]);
      if (vals2(r, "marker").length || target?.type !== "syntax.nominal") continue;
      const t = convertArg(ctx, target.id, role, owner, info).find((v) => v.node?.kind === "thing")?.node;
      if (t) {
        ref.apposition = t;
        break;
      }
    }
    return [{ node: ref }];
  }
  if (isClass(h, "demonstrative") && !deps.length) {
    const row = rowOf(h, "demonstrative");
    const ref = node("ref", { refKind: "pronoun", word: h, number: one(row, "number"), referent: "thing", part: part.index, turn: part.turn, position, clause: owner?.uid, role });
    mention(ref, { number: ref.number, personLike: false });
    return [{ node: ref }];
  }
  if (isClass(h, "question") && !deps.length) return [{ atom: "asked" }];
  if (h === "there" || h === "here") return h === "here" ? [{ word: "here" }] : [];
  const indefinite = rowOf(h, "indefinite");
  const number = numberOf2(head);
  if (number && (number.kind === "cardinal" || number.kind === "numeral") && !deps.length && !(ctx.relsFrom.get(wire.id) ?? []).length) return [{ num: number.value }];
  const n = node("thing", {
    sign: null,
    part: part.index,
    position,
    role,
    plural: false,
    span: [position, ctx.last.get(wire.id) ?? position],
    head: (ctx.pos.get(wire.id) ?? []).find((p) => p.key === "head")?.first
  });
  const substitute = rowOf(h, "substitute");
  const quantityHead = rowOf(h, "quantity") ?? (rowOf(h, "article")?.attrs.value ? rowOf(h, "article") : null);
  if (substitute) {
    n.refKind = "one";
    n.number = one(substitute, "number");
  } else if (quantityHead && !multiName) {
    put(n, "quantity", { atom: one(quantityHead, "value") });
    n.sign = "new";
  } else if (indefinite) {
    put(n, "quantity", { atom: one(indefinite, "value") });
    if (stackOn("indefhead") && one(indefinite, "head")) n.concept = one(indefinite, "head");
  } else if (number && number.kind === "ordinal") n.concept = h;
  else {
    const atStart = position === 0;
    const shouted = headWords.length === 1 && ctx.titleCase;
    const common = shouted && (knownLemma(nounBase(h).lemma) || nounBase(h).verified) && (deps.some((d) => isClass(d.text, "article") || isClass(d.text, "pronoun") || isClass(d.text, "demonstrative")) || nounBase(h).plural);
    if (common) count(memory, "capitalisedCommonNouns");
    const nameLike = !common && (multiName || capitalised(head) && !rowOf(h, "article") && (!atStart || !knownLemma(h) || !deps.some((d) => isClass(d.text, "article") || isClass(d.text, "pronoun")) && !nounBase(head).plural));
    if (nameLike) {
      n.names.push(...multiName ? headWords : [head]);
      n.sign = "known";
    } else {
      let base = nounBase(common ? h : head);
      if (stackOn("singular") && base.plural && !base.verified && deps.length === 1 && ["a", "an"].includes(lower4(deps[0].text))) {
        base = { lemma: h, plural: false, verified: base.verified };
        count(memory, "singularByArticle");
      }
      let lemma = base.lemma;
      if (stackOn("dotted") && /[\p{L}\p{N}]\.[\p{L}\p{N}]/u.test(head)) {
        n.concept = h;
        n.plural = false;
        count(memory, "dottedWords");
      } else {
        if (/ing$/u.test(h) && !((usageOf(h).noun ?? 0) > 0)) {
          const v = verbBase(h);
          if (v.verified) lemma = v.lemma;
        }
        if (!base.verified && /s$/u.test(h)) count(memory, "unverifiedNounForms");
        n.concept = lemma;
        n.plural = base.plural;
      }
    }
  }
  let titleArticle = null;
  for (let i = 0; i < deps.length; i++) {
    const d = deps[i], w = lower4(d.text);
    const seq = sequencesIn(deps.slice(i).map((x) => lower4(x.text))).find((s) => s.at === 0);
    if (seq && one(seq.row, "key")) {
      const next = deps[i + seq.row.words.length], value2 = next && (numberOf2(next.text) ?? decimalOf(next.text));
      if (value2) {
        put(n, value2.kind === "decimal" && one(seq.row, "key") === "quantity" ? "measure" : one(seq.row, "key"), { num: value2.value });
        i += seq.row.words.length;
        n.sign ??= "new";
        continue;
      }
    }
    if (seq && one(seq.row, "mark")) {
      i += seq.row.words.length - 1;
      continue;
    }
    if (seq && one(seq.row, "switch") === "fillerwords" && one(seq.row, "emphasis") && stackOn("fillerwords")) {
      putNuance(n, seq.row);
      i += seq.row.words.length - 1;
      continue;
    }
    const article = rowOf(w, "article");
    if (article && capitalised(d.text) && d.first > 0 && i === 0 && (multiName || n.names.length || capitalised(head)) && deps.slice(1).every((x) => capitalised(x.text))) {
      titleArticle = d.text;
      continue;
    }
    if (article) {
      n.sign = one(article, "sign");
      if (n.sign === "known") n.definite = true;
      continue;
    }
    const demonstrative = rowOf(w, "demonstrative");
    if (demonstrative) {
      n.sign = "known";
      n.demonstrative = w;
      if (one(demonstrative, "number") === "plural") n.plural = true;
      continue;
    }
    const pronoun2 = rowOf(w, "pronoun");
    if (pronoun2 && stackOn("pronounword") && notPossessive(w) && d.first < (headAt ?? Infinity)) {
      put(n, "property", { word: w });
      count(memory, "pronounsAsWords");
      continue;
    }
    if (pronoun2) {
      n.sign = "known";
      const person = one(pronoun2, "person");
      if (person === "user" || person === "assistant") {
        put(n, "possessor", { atom: person });
        n.personLike ||= true;
        continue;
      }
      const ref = node("ref", {
        refKind: "possessive",
        word: w,
        number: one(pronoun2, "number") ?? "plural",
        referent: one(pronoun2, "referent"),
        gender: one(pronoun2, "gender") ?? null,
        case: "possessive",
        part: part.index,
        turn: part.turn,
        position: d.first,
        clause: owner?.uid,
        role: "possessor",
        host: n
      });
      memory.mentions.push({ node: ref, part: part.index, turn: part.turn, position: d.first, role: "other", number: ref.number, personLike: ref.referent === "person", clause: owner?.uid });
      put(n, "possessor", { node: ref });
      continue;
    }
    if (capitalised(d.text) && d.first > 0 && n.names.length && !n.concept && !isClass(w, "question")) {
      n.names.splice(n.names.length - 1, 0, d.text);
      continue;
    }
    if (isClass(w, "question")) {
      if (w === "how" && ["many", "much"].includes(lower4(deps[i + 1]?.text))) {
        put(n, "quantity", { atom: "asked" });
        i++;
        n.sign ??= "new";
        continue;
      }
      n.asked = w;
      continue;
    }
    if (isClass(w, "pointing")) {
      n.pointing = w;
      continue;
    }
    const nextWord = lower4(deps[i + 1]?.text ?? "");
    if (isClass(w, "negation") && stackOn("quantneg") && nextWord && (rowOf(nextWord, "quantity") || numberOf2(nextWord))) {
      n.polarity = "negative";
      count(memory, "negatedQuantifiers");
      continue;
    }
    if (isClass(w, "negation")) {
      put(n, "quantity", { atom: "none" });
      continue;
    }
    const quantity = rowOf(w, "quantity");
    if (quantity) {
      put(n, "quantity", { atom: one(quantity, "value") });
      continue;
    }
    const degree = rowOf(w, "degree");
    if (degree && deps[i + 1]) {
      put(n, one(degree, "key"), { word: lower4(deps[i + 1].text) });
      i++;
      continue;
    }
    const value = numberOf2(d.text);
    const nextUse = i < deps.length - 1 ? usageOf(lower4(deps[i + 1].text)) : null;
    if (value && (value.kind === "cardinal" || value.kind === "numeral") && n.concept && !n.plural && nextUse && (nextUse.noun ?? 0) > 0 && (nextUse.noun ?? 0) >= (nextUse.adjective ?? 0) && !numberOf2(deps[i + 1].text)) {
      put(n, "property", { word: w });
      continue;
    }
    if (value && (value.kind === "cardinal" || value.kind === "numeral")) {
      const nextValue = deps[i + 1] && numberOf2(deps[i + 1].text);
      if (["hundred", "thousand", "million", "billion"].includes(lower4(deps[i + 1]?.text))) {
        put(n, "quantity", { num: value.value * nextValue.value });
        i++;
      } else if (has(n, "quantity") && get2(n, "quantity").num !== void 0) {
        const low = get2(n, "quantity").num;
        n.slots = n.slots.filter(([k]) => k !== "quantity");
        put(n, "minimum", { num: low });
        put(n, "maximum", { num: value.value });
      } else if (!has(n, "quantity")) put(n, "quantity", { num: value.value });
      n.sign ??= "new";
      continue;
    }
    if (value?.kind === "group") {
      if (has(n, "quantity")) put(n, "property", { word: w });
      else put(n, "quantity", { num: value.value });
      n.sign ??= "new";
      continue;
    }
    if (value?.kind === "ordinal") {
      put(n, "property", { word: w });
      continue;
    }
    if ((w.match(/\p{L}/gu) ?? []).length >= 2 && /\d/u.test(w) && !/^\d+(?:st|nd|rd|th|am|pm|s)$/u.test(w) && n.concept) {
      n.names.push(d.text);
      continue;
    }
    const decimal = decimalOf(w);
    if (decimal && stackOn("measure")) {
      if (has(n, "measure")) {
        const low = get2(n, "measure").num;
        drop2(n, "measure");
        put(n, "minimum", { num: low });
        put(n, "maximum", { num: decimal.value });
      } else put(n, "measure", { num: decimal.value });
      n.sign ??= "new";
      count(memory, "measures");
      continue;
    }
    if (/^\d/u.test(w)) {
      put(n, "property", { word: w });
      count(memory, "numbersNotWhole");
      continue;
    }
    if (capitalised(d.text) && n.names.length && !n.concept) {
      n.names.splice(n.names.length - 1, 0, d.text);
      continue;
    }
    if (capitalised(d.text) && d.first > 0 && n.concept && !wordRows(w).length) {
      let j = i;
      while (j + 1 < deps.length && capitalised(deps[j + 1].text) && !wordRows(deps[j + 1].text).length) j++;
      if (j > i) {
        const name = node("thing", { sign: "known", part: part.index, position: d.first, names: deps.slice(i, j + 1).map((x) => x.text) });
        put(n, "property", { node: name });
        i = j;
        continue;
      }
      const use = usageOf(w);
      if (!(use.adjective > 0) && !degreeOf(w) && !numberOf2(w) && d.text !== d.text.toUpperCase()) {
        n.names.push(d.text);
        n.sign ??= "known";
        continue;
      }
    }
    if (w === "'s" || w === "\u2019s") {
      n.possessed = true;
      continue;
    }
    const degreeWord = degreeOf(w);
    if (degreeWord) {
      put(n, degreeWord.degree, { word: degreeWord.lemma });
      continue;
    }
    const deg = degreeValue(w), nextDep = deps[i + 1];
    if (deg && nextDep && nextDep.text !== head && rowOf(lower4(nextDep.text), "quantity")) {
      if (!has(n, "degree")) put(n, "degree", { atom: deg });
      continue;
    }
    if (deg && nextDep && describingWord(nextDep.text)) {
      const p = node("thing", { concept: lower4(nextDep.text), sign: "new", part: part.index, position: nextDep.first });
      put(p, "degree", { atom: deg });
      put(n, "property", { node: p });
      i++;
      continue;
    }
    const nuance = nuanceRow(w);
    if (nuance && !(one(nuance, "focus") === "addition" && deps[i + 1] && describingWord(deps[i + 1].text))) {
      putNuance(n, nuance);
      continue;
    }
    if (isClass(w, "adverb", "silent", "yes") || isClass(w, "conjunction") || isClass(w, "auxiliary") || isClass(w, "relative") || tables.linking.has(w)) {
      count(memory, "grammarWordsInNominalDropped");
      continue;
    }
    put(n, "property", { word: capitalised(d.text) && d.first > 0 ? d.text : w });
  }
  if (titleArticle && n.names.length) {
    n.names.unshift(titleArticle);
    n.sign = "known";
  }
  for (const r of ctx.relsFrom.get(wire.id) ?? []) {
    const marker = vals2(r, "marker").join(" ");
    const target = ctx.byId.get(refs2(r, "to")[0]);
    if (!target) continue;
    if (n.names.length && !n.concept && target.type === "syntax.nominal" && /^(?:of|and|&|for|in|on|the|to)$/iu.test(marker) && titleSpan(ctx, wire, target)) {
      const inner = convertArg(ctx, target.id, "relation", n, info).find((v) => v.node)?.node;
      if (inner && inner.names.length && !inner.concept && !inner.slots.length) {
        n.names.push(marker, ...inner.names);
        inner.target = { node: n };
        count(memory, "titlesJoined");
        continue;
      }
    }
    const clauseList = target.type === "syntax.clause" ? [target] : stackOn("relcoord") && target.type === "syntax.coordination" && refs2(target, "conjunct").length && refs2(target, "conjunct").every((id) => ctx.byId.get(id)?.type === "syntax.clause") ? refs2(target, "conjunct").map((id) => ctx.byId.get(id)) : null;
    if (clauseList) {
      if (clauseList.length === 1 && commaRelative(ctx, info, n, r, target, marker)) continue;
      if (clauseList.length > 1) count(memory, "coordinatedClausesOnThing");
      for (const clause2 of clauseList) {
        const inner = convertClause(ctx, clause2, { nested: { mood: info?.mood ?? "statement", controller: null, relative: relativeHost(marker, n) } });
        if (!inner?.node) continue;
        if (!marker || splitWords(marker).every((w) => isClass(w, "relative") || isClass(w, "question"))) {
          put(n, "property", { node: inner.node });
          count(memory, "relativeClauses");
        } else {
          ctx.site = { rel: r, target: clause2, host: n };
          const out = {}, role2 = linkRole(ctx, marker, { clause: true, clause_theme: false, thing_host: true }, out);
          if (role2) for (const v of decorate([{ node: inner.node }], out)) put(n, role2, v);
        }
      }
      continue;
    }
    const values = convertArg(ctx, target.id, "relation", n, info);
    if (/^['’]s$/u.test(marker)) n.possessed = true;
    if (!marker) {
      for (const v of values) {
        if (v.node && v.node.names.length && !v.node.concept && !v.node.slots.length) {
          n.names.push(...v.node.names);
          v.node.target = { node: n };
        } else put(n, "property", v);
      }
      continue;
    }
    thingRelation(ctx, n, marker, values, target, [n], r);
  }
  if (!n.sign && (has(n, "possessor") || n.possessed)) n.sign = "known";
  n.sign ??= has(n, "quantity") || n.plural ? "new" : "bare";
  if (n.plural && !has(n, "quantity") && !has(n, "minimum") && !has(n, "maximum") && !has(n, "measure")) n.pluralOnly = true;
  const personLike2 = n.names.length > 0;
  n.personLike = personLike2;
  const personHint = !personLike2 && n.slots.some(([k, v]) => k === "possessor" && v.atom);
  const counted = !(n.names.length && !n.concept && deps.length && !numberOf2(deps.at(-1).text));
  mention(n, {
    number: n.plural || counted && (get2(n, "quantity")?.num ?? 1) > 1 ? "plural" : "singular",
    personLike: personLike2,
    personHint,
    headAt: positioned(ctx, wire, "head").at(-1)?.first ?? null
  });
  if (!n.names.length && n.concept && isClass(n.concept, "time_adverb") && !n.slots.length) return [{ word: n.concept, node: n, timeWord: true }].map((v) => ({ word: v.word }));
  return [{ node: n }];
}

// strategies/goal-rules/references.mjs
init_define_process_env();

// strategies/goal-rules/hints.mjs
init_define_process_env();
await init_syntax();
var ACT_MIN = 0.6;
var REF_MIN = 0.5;
var OUTSIDE_MIN = 0.6;
var NONE_MIN = 0.8;
var PERSON_MIN2 = 0.6;
var DEFAULT_KINDS = /* @__PURE__ */ new Set(["info", "query", "task"]);
var REQUEST_KINDS = /* @__PURE__ */ new Set(["query", "task"]);
var HINT_TYPES = new Map(tables.hints.map((row) => [one(row, "act"), new Set(row.attrs.from ?? [])]));
var hintMode = () => ["with", "alone"].includes(define_process_env_default.SOP_GOAL_HINTS) ? define_process_env_default.SOP_GOAL_HINTS : null;
var partOn2 = (part) => (define_process_env_default.SOP_GOAL_HINT_PARTS ?? "act,ref").split(",").includes(part);
function alignHints(text, records) {
  const words = wordsOf(text).map((w) => w.text), out = new Array(words.length).fill(null);
  if (!records?.length) return out;
  const used = new Array(words.length).fill(false);
  for (const r of records) {
    const map = new Array(r.words.length).fill(-1);
    let at2 = 0;
    r.words.forEach((w, k) => {
      for (let i = at2; i < words.length; i++) if (!used[i] && words[i] === w) {
        map[k] = i;
        used[i] = true;
        at2 = i + 1;
        return;
      }
    });
    r.words.forEach((w, k) => {
      const i = map[k];
      if (i < 0) return;
      const [t, p] = r.ref[k] ?? [];
      out[i] = { act: r.act[k] ?? null, person: r.person[k] ?? null, ref: r.ref[k] ? [typeof t === "number" ? map[t] ?? -1 : t, p] : null };
    });
  }
  return out;
}
var hintAt = (memory, part, i) => i === void 0 || i === null ? null : memory.parts[part]?.hints?.[Math.round(i)] ?? null;
var tally2 = (memory, name) => {
  const s = memory.stats.hints ??= {};
  s[name] = (s[name] ?? 0) + 1;
};
function actHint(memory, unit2, root, kind, otherRequest = true) {
  const mode = partOn2("act") ? hintMode() : null;
  if (!mode || unit2.kind === "attachment" || kind === "attachment" || !root) return kind;
  const h = hintAt(memory, root.part, root.head ?? root.span?.[0] ?? root.position)?.act;
  if (!h) {
    tally2(memory, "act: no hint");
    return kind;
  }
  const [type, p] = h;
  if (type === "attachment") return kind;
  if (mode === "alone") {
    tally2(memory, type === kind ? "act: same" : "act: changed");
    return type;
  }
  if (DEFAULT_KINDS.has(kind) && !DEFAULT_KINDS.has(type) && p >= ACT_MIN) {
    if (!HINT_TYPES.get(type)?.has(kind)) {
      tally2(memory, "act: type not taken");
      return kind;
    }
    if (REQUEST_KINDS.has(kind) && !otherRequest) {
      tally2(memory, "act: only request kept");
      return kind;
    }
    tally2(memory, "act: changed");
    return type;
  }
  tally2(memory, "act: kept");
  return kind;
}
var covers = (c, part, j) => {
  const n = c.value.node;
  if (!n || c.value.part !== part) return false;
  const t = n.target?.node ?? n;
  const span = t.span ?? n.span;
  return span ? span[0] <= j && j <= span[1] : n.position === j || t.position === j;
};
var plural = (c) => c.value.group || c.value.number === "plural";
var agrees = (c, ref) => !c.value.clause && (!ref.number || ref.number === "plural" === !!plural(c)) && (ref.referent === "person" ? !!c.person : ref.referent === "thing" ? !c.person : true);
function refHint(memory, ref, candidates) {
  const mode = partOn2("ref") ? hintMode() : null;
  if (!mode) return null;
  const h = hintAt(memory, ref.part, ref.position);
  if (!h?.ref) {
    tally2(memory, "ref: no hint");
    return null;
  }
  const [target, p] = h.ref, person = h.person;
  if (mode === "alone") {
    if (target === "none") {
      tally2(memory, "ref: none");
      return { none: true };
    }
    if (typeof target === "number" && target >= 0) {
      const c2 = candidates.filter((c3) => covers(c3, ref.part, target)).at(-1);
      tally2(memory, c2 ? "ref: word" : "ref: word not a candidate");
      return c2 ? { chosen: c2 } : { outside: true };
    }
    const earlier = candidates.filter((c2) => c2.value.part < ref.part);
    const fit = person?.[0] === "group" ? earlier.filter(plural) : person?.[0] === "third" ? earlier.filter((c2) => !plural(c2)) : earlier;
    const c = (fit.length ? fit : earlier).at(-1);
    tally2(memory, c ? "ref: earlier" : "ref: outside");
    return c ? { chosen: c } : { outside: true };
  }
  if (target === "none" && p >= NONE_MIN && ref.word === "it") {
    tally2(memory, "ref: none");
    return { none: true };
  }
  if (typeof target === "number" && target >= 0 && p >= REF_MIN) {
    const hit = candidates.filter((c) => covers(c, ref.part, target));
    for (const c of hit) c.weight = (c.weight ?? 0) + 1e3;
    tally2(memory, hit.length ? "ref: word preferred" : "ref: word not a candidate");
  } else if (target === "outside" && p >= OUTSIDE_MIN && candidates.some((c) => c.value.part !== ref.part)) {
    let less = 0;
    for (const c of candidates) if (c.value.part === ref.part && !agrees(c, ref)) {
      c.weight = (c.weight ?? 0) * 0.1;
      less++;
    }
    tally2(memory, less ? "ref: same sentence weighed less" : "ref: outside, same-sentence candidates agree");
  }
  if (person && person[1] >= PERSON_MIN2 && person[0] === "third") {
    for (const c of candidates) if (!plural(c)) c.weight = (c.weight ?? 0) + 15;
  }
  return null;
}

// strategies/goal-rules/references.mjs
init_switches();

// strategies/goal-rules/refscore.mjs
init_define_process_env();
await init_portable_assets();
await init_syntax();
var DEMOTED = 1;
var FUNCTION = /* @__PURE__ */ new Set([
  "and",
  "but",
  "or",
  "so",
  "because",
  "when",
  "if",
  "that",
  "which",
  "who",
  "then",
  "while",
  "as",
  "is",
  "was",
  "are",
  "were",
  "be",
  "been",
  "do",
  "does",
  "did",
  "can",
  "could",
  "will",
  "would",
  "should",
  "may",
  "might",
  "must",
  "has",
  "have",
  "had",
  "to",
  "not",
  "the",
  "a",
  "an"
]);
var fw2 = (w) => {
  const x = (w ?? "").toLowerCase();
  return !x ? "<s>" : FUNCTION.has(x) || isLinkingWord(x) ? x : /^\p{P}+$/u.test(x) ? "punct" : "other";
};
var bucket2 = (x, cuts) => {
  for (let i = 0; i < cuts.length; i++) if (x <= cuts[i]) return String(cuts[i]);
  return ">" + cuts.at(-1);
};
function rulesPick(candidates) {
  const open = candidates.filter((c) => (c.level ?? 0) !== Infinity);
  if (!open.length) return null;
  const low = Math.min(...open.map((c) => c.level ?? 0));
  if (low > DEMOTED) return null;
  const pool = open.filter((c) => (c.level ?? 0) === low);
  return pool.reduce((best, c) => (c.weight ?? 0) >= (best.weight ?? 0) ? c : best, pool[0]);
}
var wordsCache = /* @__PURE__ */ new WeakMap();
function partWords(memory, index) {
  const p = memory.parts?.[index];
  if (!p) return [];
  if (!wordsCache.has(p)) wordsCache.set(p, wordsOf(p.text ?? ""));
  return wordsCache.get(p);
}
function refOptions(memory, ref, candidates) {
  const open = candidates.filter((c) => (c.level ?? 0) !== Infinity);
  const pick = rulesPick(candidates);
  const P = "p=" + (ref.word ?? "?").toLowerCase();
  const byWeight = [...open].sort((a, b) => (b.weight ?? 0) - (a.weight ?? 0));
  const words = partWords(memory, ref.part);
  const at2 = ref.position ?? -1;
  const events = memory.events ?? /* @__PURE__ */ new Map();
  const refNested = !!events.get(ref.clause)?.nestedRole;
  const shared = [
    P,
    "rn=" + (ref.number ?? "?"),
    "rr=" + (ref.referent ?? "?"),
    "rk=" + (ref.refKind ?? "?"),
    "rrole=" + (ref.role ?? "?"),
    "rprev=" + fw2(words[at2 - 1]?.text),
    "rnext=" + fw2(words[at2 + 1]?.text),
    "rfirst=" + (at2 === 0),
    "rnested=" + refNested,
    "rrole2=" + (memory.parts?.[ref.part]?.role ?? "?"),
    "afterreply=" + !!memory.currentText?.afterUnseenReply,
    "rpart=" + bucket2(ref.part - (memory.parts?.findIndex((p) => p?.turn === ref.turn) ?? ref.part), [0, 1, 3])
  ];
  const options = [];
  const latestOrder = [...open].sort((a, b) => b.value.part - a.value.part || (b.value.position ?? 0) - (a.value.position ?? 0));
  for (const c of open) {
    const m = c.value, n = m.node;
    const f = ["cand"];
    const add2 = (k, v) => f.push(k + "=" + v);
    add2("role", m.clause === true ? "clause" : m.group ? "group" : m.attachment ? "attachment" : m.role ?? "?");
    add2("lvl", c.level ?? 0);
    for (const r of c.reasons ?? []) add2("why", r.split(/[:(]/u)[0].trim().split(/\s+/u).slice(0, 5).join("_"));
    const far = (ref.part ?? 0) - (m.part ?? 0);
    add2("dist", bucket2(far, [0, 1, 2, 3]));
    add2("turns", bucket2((ref.turn ?? 0) - (m.turn ?? ref.turn ?? 0), [0, 1]));
    if (far === 0) add2("wgap", bucket2(at2 - (m.position ?? 0), [1, 3, 6, 12, 25]));
    add2("sameclause", m.clause !== void 0 && m.clause === ref.clause);
    add2("rank", bucket2(byWeight.indexOf(c), [0, 1, 2]));
    add2("recent", bucket2(latestOrder.indexOf(c), [0, 1, 2, 4]));
    add2("rules", c === pick);
    add2("w", bucket2(Math.round(c.weight ?? 0), [0, 5, 15, 30, 60, 100]));
    const num2 = m.group ? "plural" : n?.kind === "ref" ? n.target?.group ? "plural" : m.number : m.number;
    add2("num", !num2 || !ref.number ? "unknown" : num2 === ref.number ? "agree" : "disagree");
    add2("person", !!c.person);
    if (c.sign) add2("sign", c.sign);
    add2("chain", !!c.chain);
    add2("kind", n?.kind ?? (m.group ? "group" : "?"));
    if (m.group) add2("gsource", m.pair ? "pair" : "coord");
    if (m.group) add2("gmembers", m.group.every((v) => v.node?.names?.length || v.atom === "user" || v.atom === "assistant") ? "names" : m.group.every((v) => v.node?.personEvidence || v.node?.personLike) ? "persons" : "mixed");
    if (n?.kind === "ref") add2("cword", (n.word ?? "?").toLowerCase());
    if (n?.kind === "thing") {
      add2("name", n.names.length > 0);
      add2("def", !!(n.definite || n.demonstrative));
      add2("poss", n.slots.some(([k]) => k === "possessor"));
      add2("plural", !!n.plural);
    }
    add2("cfirst", (m.position ?? 0) === 0);
    const crole = memory.parts?.[m.part]?.role ?? "?";
    add2("crole", crole);
    add2("samespeaker", crole === (memory.parts?.[ref.part]?.role ?? "?"));
    const poss = n?.kind === "thing" ? n.slots.find(([k]) => k === "possessor")?.[1]?.atom : null;
    if (poss) add2("possatom", poss);
    add2("cnested", !!events.get(m.clause)?.nestedRole);
    options.push({ c, features: [...f, "rrole|role=" + (ref.role ?? "?") + "|" + f[1]], cross: P });
  }
  const out = [
    "out",
    ...shared.map((x) => "out|" + x),
    "out|nopen=" + bucket2(open.length, [0, 1, 2, 4, 8]),
    "out|rules=" + !pick,
    "out|maxw=" + bucket2(Math.round(byWeight[0]?.weight ?? 0), [0, 5, 15, 30, 60, 100]),
    "out|samepart=" + open.some((c) => c.value.part === ref.part),
    "out|fits=" + open.some((c) => !c.level),
    "out|person=" + open.some((c) => c.person),
    "out|" + P + "|nopen=" + bucket2(open.length, [0, 1, 2, 4]),
    "out|" + P + "|rules=" + !pick,
    "out|" + P + "|fits=" + open.some((c) => !c.level)
  ];
  options.push({ c: null, features: out });
  return { options, pick };
}
var model3;
function loadModel3() {
  if (model3 !== void 0) return model3;
  const file = "bundled model/refscore";
  const text = asset("model/refscore");
  model3 = text === void 0 ? null : JSON.parse(text);
  if (!model3) console.error("refscore: no model at " + file + "; the rules decide");
  return model3;
}
var expand = (o) => o.cross ? [...o.features, ...o.features.map((x) => o.cross + "|" + x)] : o.features;
function scoreOptions(options, weights) {
  const s = options.map((o) => expand(o).reduce((sum, x) => sum + (weights[x] ?? 0), 0));
  const top = Math.max(...s), e = s.map((x) => Math.exp(x - top)), z = e.reduce((a, b) => a + b, 0);
  return e.map((x) => x / z);
}
function allowedOptions(options, rulesAt, scope = define_process_env_default.SOP_GOAL_REFSCORE_SCOPE ?? "level") {
  const n = options.length, out = n - 1;
  if (scope === "all") return options.map((_, i) => i);
  const lvl = (o) => Number((o.features.find((f) => f.startsWith("lvl=")) ?? "lvl=0").slice(4));
  const fits = options.slice(0, out).some((o) => lvl(o) === 0);
  if (rulesAt === out) return fits ? [out] : options.map((_, i) => i);
  const at2 = lvl(options[rulesAt]);
  return options.map((o, i) => i).filter((i) => i === out ? !fits : lvl(options[i]) === at2);
}
function chooseReference(memory, ref, candidates, tie = false) {
  const weights = loadModel3()?.weights;
  if (!weights) return void 0;
  const { options, pick } = refOptions(memory, ref, candidates);
  const p = scoreOptions(options, weights);
  const rulesAt = pick ? options.findIndex((o) => o.c === pick) : options.length - 1;
  let allowed = allowedOptions(options, rulesAt);
  if (tie) {
    if (!options[rulesAt]?.c) return void 0;
    const top = options[rulesAt].c, w = (c) => c.weight ?? 0;
    allowed = options.map((o, i) => i).filter((i) => options[i].c && (options[i].c.level ?? 0) === (top.level ?? 0) && w(options[i].c) === w(top) && !options[i].c.value.group === !top.value.group && !options[i].c.person === !top.person);
    const stats2 = memory.stats.refscore ??= { kept: 0, changed: 0, unsure: 0 };
    stats2.tied = (stats2.tied ?? 0) + (allowed.length > 1 ? 1 : 0);
    if (allowed.length < 2) return void 0;
  }
  const best = allowed.reduce((b, i) => p[i] > p[b] ? i : b, allowed[0]);
  const stats = memory.stats.refscore ??= { kept: 0, changed: 0, unsure: 0 };
  if (best === rulesAt) {
    stats.kept++;
    return void 0;
  }
  if (p[best] - p[rulesAt] < Number(define_process_env_default.SOP_GOAL_REFSCORE_MIN ?? 0)) {
    stats.unsure++;
    return void 0;
  }
  stats.changed++;
  return options[best].c ? { c: options[best].c, p: p[best] } : { out: true, p: p[best] };
}
function logReference(memory, ref, candidates) {
  if (define_process_env_default.SOP_GOAL_REFSCORE_LOG !== "on") return;
  const { options, pick } = refOptions(memory, ref, candidates);
  const part = memory.parts?.[ref.part];
  (memory.refExamples ??= []).push({
    part: ref.part,
    turn: ref.turn,
    piece: part?.text ?? null,
    position: ref.position,
    word: ref.word,
    rules: pick ? options.findIndex((o) => o.c === pick) : options.length - 1,
    options: options.map((o) => o.c ? {
      label: o.c.label,
      part: o.c.value.part,
      position: o.c.value.position ?? null,
      group: !!o.c.value.group,
      clause: o.c.value.clause === true,
      groupAt: o.c.value.group ? o.c.value.group.map((v) => [v.node?.part ?? null, v.node?.position ?? null]) : void 0,
      nodeAt: o.c.value.node && !o.c.value.group ? [o.c.value.node.part ?? null, o.c.value.node.position ?? null] : void 0,
      // where the thing the option binds to was said (an earlier pronoun's own binding followed), for the corpus labels
      at: (() => {
        const t = !o.c.value.group && o.c.value.node ? resolved({ node: o.c.value.node })?.node : null;
        return t && !t.target && t.part !== void 0 ? [t.part, t.position ?? null] : null;
      })(),
      features: o.features,
      cross: o.cross
    } : { out: true, features: o.features })
  });
}

// strategies/goal-rules/references.mjs
var ROLE2 = { subject: 80, attachment: 80, complement: 50, relation: 40, other: 30 };
var PERSON_CUE = 30;
var PARALLEL = 60;
var DESCRIPTIVE = /* @__PURE__ */ new Set(["property", "most", "more", "less", "least"]);
function nodesOf(root) {
  const out = [], seen = /* @__PURE__ */ new Set(), queue = [root];
  while (queue.length) {
    const n = queue.shift();
    if (!n || seen.has(n)) continue;
    seen.add(n);
    out.push(n);
    for (const [, v] of n.slots) if (v.node) queue.push(v.node);
  }
  return out;
}
var describe = (n) => {
  const r = resolved({ node: n })?.node ?? n;
  return r.kind === "attachment" ? "attachment:" + (r.concept ?? r.cue) : r.kind === "ref" ? r.word : r.concept ?? r.names.join(" ") ?? "?";
};
var before = (m, ref) => m.part < ref.part || m.part === ref.part && m.position < ref.position;
var POINTING_ALONE = /* @__PURE__ */ new Set(["this", "that", "these", "those"]);
var TIME_KEYS = /* @__PURE__ */ new Set(["time", "duration", "frequency"]);
var CLAUSE = 100;
var SINGULAR_THEY = 40;
var CHAIN = 60;
var APPOSITION = 1e3;
var FITS = 0;
var DEMOTED2 = 1;
var WEAK = 2;
var EXCLUDED = Infinity;
var NO_PERSON = 30;
var sameKind = (a, b) => !!a.case && !!b.case && a.number === b.number && (a.gender ?? null) === (b.gender ?? null) && (a.referent ?? null) === (b.referent ?? null);
var nameOf = (n) => n?.kind === "thing" && n.names.length > 0;
var personValue = (v) => v.atom === "user" || v.atom === "assistant" || nameOf(v.node) || v.node?.kind === "ref" && v.node.referent === "person";
function bindReferences(memory, text) {
  memory.currentText = text;
  memory.registry ??= createEntityRegistry();
  personEvidence(text);
  for (const unit2 of text.units.filter((u) => u.kind === "attachment")) bindAttachment(memory, text, unit2);
  for (const unit2 of text.units) {
    if (unit2.kind === "fragment") continueFragment(memory, unit2, text);
    const nodes = nodesOf(unit2.node).sort((a, b) => a.part - b.part || (a.position ?? 0) - (b.position ?? 0));
    for (const n of nodes) {
      if (!n.target) {
        if (n.kind === "ref") bindPronoun(memory, n);
        else if (n.kind === "thing" && n.refKind === "one") bindOne(memory, n);
        else if (n.kind === "thing" && n.names.length && !n.concept) bindName(memory, n);
        else if (n.kind === "thing" && n.sign === "known" && n.concept && !n.slots.some(([k]) => k === "possessor")) bindDefinite(memory, n);
        else if (n.kind === "thing" && n.concept && stackOn("possessordef") && n.slots.some(([k]) => k === "possessor")) bindDefinite(memory, n, true);
      }
      register(memory, n);
    }
  }
}
function personEvidence(text) {
  for (const unit2 of text.units) for (const n of nodesOf(unit2.node)) {
    if (n.kind !== "event" || !n.concept) continue;
    const row = tables.verbs.get(n.concept);
    if (!row || one(row, "agent") !== "person") continue;
    for (const [k, v] of n.slots) if (k === "agent") {
      const t = resolved(v)?.node ?? v.node;
      if (t?.kind === "thing") t.personEvidence ??= "agent of " + n.concept;
    }
  }
}
function register(memory, n) {
  const reg = memory.registry;
  if (reg.entityOf(n) || !["thing", "ref", "attachment"].includes(n.kind) || n.none) return;
  const at2 = { turn: memory.parts[n.part]?.turn ?? null, sentence: n.part ?? null };
  const word = n.kind === "ref" ? n.word : n.concept ?? n.names.join(" ") ?? null;
  if (n.target) {
    const t = resolved({ node: n });
    if (t?.group) {
      const e2 = reg.add(t.group, { kind: "group", number: "plural", person: t.group.every(personValue) ? "group" : null, ...at2, word });
      return reg.mention(e2, n, { ...at2, word });
    }
    const target = t?.node;
    if (!target || target === n) return;
    const e = reg.entityOf(target) ?? reg.add(target, entityFields(memory, target));
    return reg.mention(e, n, { ...at2, word });
  }
  if (n.kind === "ref") {
    if (!n.undecided) return;
    return reg.add(n, {
      kind: "outside",
      number: n.number ?? null,
      person: n.referent === "person" ? "person" : null,
      ...at2,
      word,
      evidence: [n.outsideOf === "reply" ? "the unseen reply" : "nothing in the text fits"]
    });
  }
  reg.add(n, entityFields(memory, n));
}
function entityFields(memory, n) {
  const evidence = [n.names.length ? "a name" : null, n.personEvidence ?? null].filter(Boolean);
  return {
    kind: n.kind === "attachment" ? "attachment" : n.kind === "event" ? "clause" : "thing",
    number: n.kind === "thing" ? n.plural || (get2(n, "quantity")?.num ?? 1) > 1 ? "plural" : "singular" : "singular",
    person: n.personEvidence ? n.plural ? "group" : "person" : null,
    turn: memory.parts[n.part]?.turn ?? null,
    sentence: n.part ?? null,
    word: n.concept ?? (n.names.join(" ") || null),
    evidence
  };
}
function bindAttachment(memory, text, unit2) {
  const a = unit2.node, partIndex = unit2.part.index;
  const candidates = memory.mentions.filter((m) => m.node?.kind === "thing" && m.turn === text.turn && (m.node.pointing || m.node.demonstrative) && Math.abs(m.part - partIndex) <= 1 && m.node.concept).map((m) => ({ label: m.node.concept, weight: -Math.abs(m.part - partIndex) + (m.node.pointing ? 0.5 : 0), value: m.node }));
  const choice = decide(memory, "attachment-target", candidates, { part: unit2.part });
  if (choice) {
    a.concept = choice.value.concept;
    choice.value.target = { node: a };
  } else count(memory, "attachmentsWithoutName");
}
var nameNumbers = (n) => n.slots.filter(([k]) => k === "property").map(([, v]) => v.num != null ? String(v.num) : typeof v.word === "string" ? v.word : v.node && !v.node.slots.length && !v.node.names.length ? v.node.concept : null).filter((w) => typeof w === "string" && /\d/u.test(w)).map((w) => w.toLowerCase());
var namesAgree = (later, earlier) => !stackOn("namevalues") || nameNumbers(later).every((w) => nameNumbers(earlier).includes(w));
function bindName(memory, n) {
  const key = n.names.join(" ");
  const on = stackOn("namesubset");
  if (memory.names.has(key) && memory.names.get(key) !== n && (n.slots.length === 0 || on)) {
    const earlier = memory.names.get(key);
    if (namesAgree(n, earlier)) {
      n.target = { node: earlier };
      return;
    }
    const same = (memory.namesAll?.get(key) ?? []).filter((t) => t !== n && namesAgree(n, t)).at(-1);
    if (same) {
      n.target = { node: same };
      return;
    }
    ;
    (memory.namesAll ??= /* @__PURE__ */ new Map()).set(key, [...memory.namesAll.get(key) ?? [], n]);
    count(memory, "nameValuesKeptApart");
    return;
  }
  if (on && !memory.names.has(key)) {
    const words = key.split(/\s+/u);
    const fits = [...new Set([...memory.names].filter(([k, t]) => t !== n && k !== key && words.every((w) => k.split(/\s+/u).includes(w))).map(([, t]) => t))];
    if (fits.length === 1) {
      n.target = { node: fits[0] };
      count(memory, "nameSubsetBound");
      return;
    }
  }
  if (!memory.names.has(key)) memory.names.set(key, n);
}
function distanceOf(memory, ref, m) {
  if (!stackOn("turndecay") || m.turn == null || ref.turn == null || m.turn === ref.turn) return ref.part - m.part;
  const parts2 = memory.parts ?? [];
  const first2 = parts2.findIndex((p) => p?.turn === ref.turn);
  let last = m.part;
  while (parts2[last + 1]?.turn === m.turn) last++;
  return (first2 >= 0 ? Math.max(0, ref.part - first2) : 0) + (ref.turn - m.turn) + (last - m.part) / 4;
}
function bindPronoun(memory, ref) {
  const candidates = [];
  const doers = /* @__PURE__ */ new Set();
  for (const e of memory.events.values()) for (const [k, v] of e.slots) if (k === "agent" && v.node) {
    doers.add(v.node);
    const t = resolved(v)?.node;
    if (t) doers.add(t);
  }
  const actor = (n) => !!n && (doers.has(n) || n.kind === "thing" && n.slots.some(([k, v]) => k === "property" && v.node?.kind === "event"));
  const doer = (m2) => m2.role === "subject" || actor(m2.node) || actor(resolved({ node: m2.node })?.node);
  const timeNodes = /* @__PURE__ */ new Set();
  const addTime = (n) => {
    if (n?.kind !== "thing" || timeNodes.has(n)) return;
    timeNodes.add(n);
    for (const [, v] of n.slots) addTime(v.node);
  };
  for (const e of memory.events.values()) for (const [k, v] of e.slots) if (TIME_KEYS.has(k)) addTime(v.node);
  for (const m2 of memory.mentions) if (m2.node?.kind === "thing" && !m2.node.names.length && /^\d/u.test(m2.node.concept ?? "")) addTime(m2.node);
  for (const m2 of memory.mentions) {
    if (m2.node === ref || !before(m2, ref)) continue;
    const target = m2.group ? null : resolved({ node: m2.node });
    const label2 = m2.group ? m2.group.map((v) => v.word ?? (v.node ? describe(v.node) : v.atom)).join("+") : describe(m2.node);
    const exclude = (why) => {
      candidates.push({ label: label2, weight: 0, value: m2, level: EXCLUDED, reasons: [why] });
    };
    if (m2.node && m2.node.kind === "ref" && !m2.node.target && !m2.node.outside) {
      exclude("an undecided reference");
      continue;
    }
    if (target?.node?.kind === "ref" && !target.node.target && !(target.node.outside && sameKind(target.node, ref))) {
      exclude("an undecided reference");
      continue;
    }
    if (ref.apposition && (m2.node === ref.apposition || target?.node === ref.apposition)) {
      candidates.push({ label: label2, weight: APPOSITION, value: m2, person: !!(m2.personLike || target?.node?.personEvidence), chain: 0, level: FITS, reasons: ["said with the pronoun (apposition)"] });
      continue;
    }
    if (ref.refKind === "pronoun" && ref.clause && m2.clause === ref.clause && m2.node?.kind === "ref" && m2.node.refKind === "pronoun") {
      exclude("binding: a pronoun of the same clause");
      continue;
    }
    if (target?.node === ref) {
      exclude("the pronoun itself");
      continue;
    }
    if (ref.refKind === "pronoun" && m2.subjectOf && m2.subjectOf === ref.clause) {
      exclude("binding: the subject of its own clause");
      continue;
    }
    if (ref.refKind === "pronoun" && m2.node && memory.events.get(ref.clause)?.slots.some(([k, v]) => k === "agent" && v.node && (v.node === m2.node || resolved(v)?.node === (target?.node ?? m2.node)))) {
      exclude("binding: the doer of its own clause");
      continue;
    }
    if (m2.node && m2.node.uid === ref.clause) {
      exclude("the thing the pronoun hangs on");
      continue;
    }
    if (ref.host && (m2.node === ref.host || target?.node === ref.host)) {
      exclude("the noun of the possessive");
      continue;
    }
    if (ref.refKind === "reflexive" && m2.subjectOf !== ref.clause) {
      exclude("a reflexive takes the subject of its clause");
      continue;
    }
    if (m2.node?.kind === "thing" && timeNodes.has(m2.node)) {
      exclude("a time");
      continue;
    }
    if (ref.refKind === "pronoun" && ref.clause && m2.node?.kind === "thing" && m2.node.slots.some(([, v]) => v.node?.kind === "event" && v.node.uid === ref.clause)) {
      exclude("binding: the head of its own relative clause");
      continue;
    }
    const reasons = [];
    let level = FITS;
    const demote = (why, to = DEMOTED2) => {
      reasons.push(why);
      level = Math.max(level, to);
    };
    if (ref.refKind === "pronoun" && ref.clause && m2.clause === ref.clause && m2.node?.kind === "thing") demote("binding: a thing of its own clause", WEAK);
    const number = m2.group ? "plural" : m2.node?.kind === "ref" ? m2.node.target?.group ? "plural" : m2.number : m2.number;
    const singularThey = ref.number === "plural" && !ref.referent && number === "singular" && nameOf(target?.node ?? m2.node);
    const kindThey = ref.number === "plural" && !ref.referent && number === "singular" && !singularThey && !m2.group && m2.node?.kind === "thing" && !!(target?.node ?? m2.node)?.concept;
    if (ref.number && number && ref.number !== number && !singularThey) {
      if (kindThey && doer(m2)) demote("number: a singular noun for they (a kind or a group)");
      else {
        exclude("number: " + number + " for " + ref.number);
        continue;
      }
    }
    const entity = memory.registry.entityOf(m2.group ? m2.group : target?.node ?? m2.node);
    if (entity?.gender && ref.gender && ref.gender !== entity.gender) demote("gender: taken up before by a pronoun of the other gender");
    if (entity?.gender && ref.referent === "thing") demote("taken up before by he or she, not a thing", WEAK);
    if (entity?.thingBy && !entity.person && ref.referent === "person") demote('taken up before by "' + entity.thingBy + '", a thing', WEAK);
    let weight = ROLE2[m2.role] ?? ROLE2.other;
    if (singularThey || kindThey) weight -= SINGULAR_THEY;
    let person = m2.personLike || m2.personHint || m2.group && m2.group.every(personValue) || !!entity?.person || !!(target?.node ?? m2.node)?.personEvidence;
    const sign = ref.referent ? nounSign(memory, m2) : null;
    if (sign && nounPart("add") && sign === "person" && !person) {
      person = true;
      reasons.push("noun kind: a person");
    }
    if (sign && nounPart("drop") && sign === "thing" && person && m2.personHint && !m2.personLike && !entity?.person && !(target?.node ?? m2.node)?.personEvidence) {
      person = false;
      reasons.push("noun kind: a thing");
    }
    if (ref.referent === "person" && person) weight += PERSON_CUE;
    if (ref.referent === "thing" && m2.personLike) weight -= PERSON_CUE;
    if (ref.referent === "thing" && sign === "person" && nounPart("it")) {
      weight -= PERSON_CUE;
      reasons.push("noun kind: a person, for it");
    }
    if (ref.referent === "thing" && sign === "person" && nounPart("itdemote")) demote("noun kind: a person, for it");
    const theirs = memory.events.get(m2.clause), ours = memory.events.get(ref.clause);
    if (theirs && ours && theirs !== ours && theirs.concept && theirs.concept === ours.concept && m2.role === ref.role) weight += PARALLEL;
    const far = distanceOf(memory, ref, m2);
    const chain = m2.node?.kind === "ref" && sameKind(m2.node, ref) && !m2.node.weakBinding ? CHAIN / 2 ** far : 0;
    weight /= 2 ** far;
    weight += chain;
    candidates.push({ label: label2, weight, value: m2, person: !!person, chain, level, reasons, ...sign ? { sign } : {} });
  }
  const fits = () => candidates.filter((c) => !c.level);
  if (ref.referent === "thing" && fits().some((c) => c.value.part === ref.part && !c.value.group && c.value.node?.kind === "thing" && !c.person && c.value.number === ref.number && !c.value.node.names.length && (c.value.role === "subject" || c.value.role === "complement"))) {
    for (const c of fits()) if (c.chain && c.value.part < ref.part) {
      c.weight -= c.chain;
      c.chain = 0;
    }
  }
  const text0 = memory.currentText;
  if (POINTING_ALONE.has(ref.word) && ref.number === "singular" && text0 && ref.turn === text0.turn) {
    const own = memory.events.get(ref.clause);
    const clause2 = text0.units.filter((u) => u.kind === "clause" && u.node?.kind === "event" && u.node !== own && u.node.uid !== ref.clause && (u.part.index < ref.part || u.part.index === ref.part && u.position < ref.position) && !holds2(u.node, ref)).at(-1);
    if (clause2) candidates.push({
      label: "clause:" + (clause2.node.concept ?? "?"),
      weight: CLAUSE / 2 ** (ref.part - clause2.part.index),
      value: { node: clause2.node, part: clause2.part.index, turn: clause2.part.turn, clause: true }
    });
  }
  const prevStated = statedTurnBefore(memory, ref);
  if (prevStated && POINTING_ALONE.has(ref.word) && ref.number === "singular") {
    const unit2 = prevStated.units.filter((u) => u.kind === "clause" && u.node?.kind === "event" && u.node.concept).at(-1);
    if (unit2 && !candidates.some((c) => c.value.node === unit2.node)) candidates.push({
      label: "clause:" + unit2.node.concept,
      weight: CLAUSE / 2,
      value: { node: unit2.node, part: unit2.part.index, turn: unit2.part.turn, clause: true },
      reasons: ["the clause of the stated turn before"],
      level: FITS
    });
  }
  if (ref.number === "plural" && !ref.referent && ref.refKind !== "reflexive" && !fits().some((c) => c.person && (c.value.group || c.value.number === "plural"))) {
    const persons = [], seen = /* @__PURE__ */ new Set();
    for (const c of [...fits()].reverse()) {
      const t = c.value.group ? null : resolved({ node: c.value.node })?.node;
      if (!t || !c.person || c.value.number !== "singular" || seen.has(t) || ref.part - c.value.part > 2) continue;
      if (stackOn("pairdoers") && !doer(c.value)) continue;
      seen.add(t);
      persons.push({ node: t });
      if (persons.length === 2) break;
    }
    if (persons.length === 2) candidates.push({
      label: persons.map((v) => describe(v.node)).reverse().join("+"),
      weight: ROLE2.subject,
      value: { group: persons.reverse(), part: ref.part, turn: ref.turn, number: "plural", pair: true },
      person: true
    });
  }
  if (ref.referent === "person" && ref.refKind !== "reflexive") {
    const persons = candidates.some((c) => !c.level && c.person);
    for (const c of candidates) {
      if (c.level === EXCLUDED || c.person) continue;
      const isDoer = doer(c.value);
      (c.reasons ??= []).push(isDoer ? "no sign of a person (a doer)" : "no sign of a person, not a doer");
      if (isDoer && persons && !(c.sign === "thing" && nounPart("thingdemote"))) c.weight -= NO_PERSON;
      else c.level = Math.max(c.level ?? 0, isDoer ? DEMOTED2 : WEAK);
    }
  }
  const open = candidates.filter((c) => c.level !== EXCLUDED);
  const hinted = refHint(memory, ref, open);
  if (hinted?.none) {
    decide(memory, "reference", candidates, { chosen: { label: "no referent (hint)" }, part: { index: ref.part }, word: ref.word });
    ref.undecided = true;
    ref.none = true;
    return;
  }
  if (hinted?.outside) {
    decide(memory, "reference", candidates, { chosen: { label: "outside the text (hint)" }, part: { index: ref.part }, word: ref.word });
    memory.decisions.at(-1).outside = true;
    ref.undecided = true;
    ref.outside = true;
    return;
  }
  if (hinted?.chosen) candidates.splice(0, candidates.length, hinted.chosen);
  const text = memory.currentText;
  const firstPiece = text && memory.parts.find((p) => p.turn === text.turn)?.index === ref.part;
  if (text?.afterUnseenReply && !prevStated && ref.turn === text.turn && POINTING_ALONE.has(ref.word) && (!open.some((c) => c.value.turn === text.turn) || firstPiece && !open.some((c) => c.value.turn === text.turn && (c.value.clause || c.value.attachment || c.value.part !== ref.part)))) {
    decide(memory, "reference", candidates, { chosen: { label: "the unseen reply" }, part: { index: ref.part }, word: ref.word });
    memory.decisions.at(-1).outside = true;
    ref.undecided = true;
    ref.outside = true;
    ref.outsideOf = "reply";
    count(memory, "outsideReferences");
    return;
  }
  for (const c of candidates) if (c.level !== EXCLUDED && (c.value.group ?? [c.value]).some((v) => reaches(v.node, ref))) {
    c.level = EXCLUDED;
    (c.reasons ??= []).push("holds the reference (a cycle)");
    count(memory, "cycleCandidatesExcluded");
  }
  if (!hinted?.chosen) logReference(memory, ref, candidates);
  const scored = !hinted?.chosen && (stackOn("refscore") || stackOn("refscoretie")) ? chooseReference(memory, ref, candidates, !stackOn("refscore")) : void 0;
  if (scored?.out) {
    decide(memory, "reference", candidates, { chosen: { label: "outside the text (scorer)" }, part: { index: ref.part }, word: ref.word });
    memory.decisions.at(-1).outside = true;
    ref.undecided = true;
    ref.outside = true;
    count(memory, "undecidedReferences");
    return;
  }
  const choice = decide(memory, "reference", candidates, { part: { index: ref.part }, word: ref.word, upTo: DEMOTED2, ...scored ? { chosen: scored.c } : {} });
  if (!choice) {
    ref.undecided = true;
    ref.outside = true;
    count(memory, "undecidedReferences");
    (memory.stats.undecidedWords ??= {})[ref.word] = (memory.stats.undecidedWords[ref.word] ?? 0) + 1;
    return;
  }
  const m = choice.value;
  if (ref.referent === "person" && !choice.person && !m.group || choice.level && !(choice.reasons ?? []).every((r) => r.startsWith("number:"))) ref.weakBinding = true;
  if (!ref.weakBinding) {
    const t = m.group ? m.group : resolved({ node: m.node })?.group ?? resolved({ node: m.node })?.node;
    const e = t && (memory.registry.entityOf(t) ?? (m.group ? memory.registry.add(m.group, {
      kind: "group",
      number: "plural",
      person: m.group.every(personValue) ? "group" : null,
      turn: m.turn,
      sentence: m.part
    }) : null));
    if (e && ref.referent === "thing" && ref.number === "singular" && !e.person && !choice.person) e.thingBy ??= ref.word;
    if (e && ref.gender) memory.registry.learn(e, { person: "person", gender: ref.gender, evidence: ref.word });
    else if (e && ref.referent === "person") memory.registry.learn(e, { person: "person", evidence: ref.word });
  }
  memory.decisions.at(-1).at = m.group ? m.part : resolved({ node: m.node })?.node?.part ?? m.part;
  ref.target = m.group ? { group: m.group } : resolved({ node: m.node }).group ? { group: resolved({ node: m.node }).group } : { node: resolved({ node: m.node }).node };
}
function statedTurnBefore(memory, ref) {
  const text = memory.currentText;
  if (!stackOn("afterstatement") || !text?.afterUnseenReply || ref.turn !== text.turn) return null;
  const prev = (memory.turns ?? []).filter((t) => t !== text && t.turn < text.turn).at(-1);
  if (!prev || prev.role !== "request") return null;
  const goals = (memory.goals ?? []).filter((g) => g.turn === prev.turn);
  return goals.length && goals.every((g) => g.mood === "statement") ? prev : null;
}
function reaches(root, target) {
  const seen = /* @__PURE__ */ new Set(), queue = [root];
  while (queue.length) {
    const n = queue.shift();
    if (!n || seen.has(n)) continue;
    if (n === target) return true;
    seen.add(n);
    if (n.target?.node) queue.push(n.target.node);
    for (const g of n.target?.group ?? []) queue.push(g.node);
    for (const [, v] of n.slots) {
      if (v.node) queue.push(v.node);
      for (const g of v.group ?? []) queue.push(g.node);
    }
  }
  return false;
}
function holds2(root, ref) {
  return nodesOf(root).includes(ref);
}
var descriptions = (n) => n.slots.filter(([k]) => DESCRIPTIVE.has(k)).map(([k, v]) => k + "=" + (v.word ?? ""));
var possessorOf = (n) => {
  const v = get2(n, "possessor");
  return !v ? null : v.atom ? "atom:" + v.atom : resolved(v)?.node ?? v.node ?? null;
};
function bindDefinite(memory, n, possessed = false) {
  if (!possessed && !n.definite && !n.demonstrative) return;
  const own = descriptions(n), whose = possessed ? possessorOf(n) : null;
  if (possessed && !whose) return;
  const candidates = memory.mentions.filter((m) => m.node && m.node !== n && before(m, n)).map((m) => resolved({ node: m.node })?.node).filter((t) => t && t !== n && t.kind === "thing" && t.concept === n.concept && own.every((d) => descriptions(t).includes(d)) && (!possessed || possessorOf(t) === whose) && !(possessed && t.plural !== n.plural) && !reaches(t, n));
  const unique = [...new Set(candidates)];
  if (!unique.length) return;
  const choice = decide(memory, "definite", unique.map((t) => ({ label: t.concept + (descriptions(t).length ? "[" + descriptions(t).join(",") + "]" : ""), value: t })), { rule: "latest", part: { index: n.part }, word: n.concept });
  if (choice) n.target = { node: choice.value };
}
function bindOne(memory, n) {
  if (n.partitive) {
    const source2 = resolved({ node: n.partitive })?.node;
    n.concept = source2?.concept ?? null;
    if (!n.slots.some(([k]) => k === "quantity") && n.number !== "plural") n.slots.unshift(["quantity", { num: 1 }]);
    return;
  }
  const candidates = memory.mentions.filter((m) => m.node && m.node !== n && before(m, n)).map((m) => resolved({ node: m.node })?.node).filter((t) => t && t !== n && t.kind === "thing" && t.concept && !t.refKind);
  const unique = [...new Set(candidates)];
  const choice = decide(memory, "one-anaphora", unique.map((t) => ({ label: t.concept, value: t })), { rule: "latest", part: { index: n.part } });
  if (!choice) {
    n.undecided = true;
    count(memory, "undecidedReferences");
    return;
  }
  const source = choice.value;
  n.concept = source.concept;
  n.copiedFrom = source;
  n.slots = [...source.slots.filter(([k]) => k !== "quantity" && !(DESCRIPTIVE.has(k) && n.slots.some(([own]) => own === k))), ...n.slots];
}
function continueFragment(memory, unit2, text) {
  const earlier = memory.goals.filter((g2) => g2.node.kind !== "attachment" && g2.kind !== "expressive" && g2.kind !== "attachment" && (g2.node.concept || g2.node.names.length) && (g2.turn === unit2.part.turn || unit2.question));
  const choice = decide(memory, "fragment", earlier.map((g2) => ({ label: g2.node.concept ?? g2.node.names.join(" "), value: g2 })), { rule: "latest", part: unit2.part });
  const host = unit2.node;
  if (!choice) {
    const themes = host.slots.filter(([k, v]) => k === "theme" && v.node?.kind === "thing").map(([, v]) => v.node);
    const thing = themes[0] ?? host.slots.find(([k, v]) => (k === "theme" || k === "topic") && v.node)?.[1].node;
    if (!thing && stackOn("segfragment") && fragmentGoal(memory, unit2, host)) return;
    if (!thing) {
      unit2.kind = "dropped";
      count(memory, "fragmentsWithoutGoal");
      return;
    }
    unit2.kind = "thing";
    unit2.node = thing;
    unit2.mood = "fragment";
    const nuance = host.slots.filter(([k]) => ["focus", "certainty", "emphasis", "attitude"].includes(k));
    for (const t of themes.length ? themes : [thing]) for (const [k, v] of nuance) if (!t.slots.some(([own]) => own === k)) put(t, k, v);
    if (themes.length > 1 && text && define_process_env_default.SOP_GOAL_COORDINATION !== "off") {
      unit2.coordinated = {};
      const more = themes.slice(1).map((t, i) => ({ ...unit2, node: t, position: unit2.position + (i + 1) * 1e-3 }));
      text.units.splice(text.units.indexOf(unit2) + 1, 0, ...more);
      count(memory, "coordinatedThingsAsGoals", more.length);
    }
    return;
  }
  const g = choice.value, source = g.node;
  const copy = node(source.kind, {
    concept: source.concept,
    names: [...source.names],
    part: unit2.part.index,
    position: unit2.position,
    tense: source.tense,
    aspect: source.aspect,
    modality: source.modality,
    polarity: source.polarity,
    sign: source.sign,
    flags: source.flags
  });
  const given = new Set(host.slots.map(([k]) => k));
  copy.slots = [...source.slots.filter(([k]) => !given.has(k)), ...host.slots];
  unit2.node = copy;
  unit2.kind = "clause";
  unit2.mood = g.mood;
  unit2.flags = g.flags ?? {};
  unit2.continues = g;
  if (unit2.question && g.mood === "statement") unit2.mood = "question";
}
function fragmentGoal(memory, unit2, host) {
  const inner = host.slots.find(([, v]) => v.node?.kind === "event" && v.node.concept)?.[1].node;
  const words = (unit2.part.text.match(/[\p{L}\p{N}'’-]+/gu) ?? []).map((w) => w.toLowerCase());
  if (inner) {
    const asks = unit2.question || isClass(words[0] ?? "", "question");
    delete inner.nestedRole;
    unit2.kind = "clause";
    unit2.node = inner;
    unit2.mood = asks ? "question" : "statement";
    unit2.flags = {};
    count(memory, "fragmentClausesAsGoals");
    return true;
  }
  if (words.length === 1 && !host.slots.some(([, v]) => v.node) && /\p{L}/u.test(words[0])) {
    unit2.kind = "expressive";
    unit2.mood = "expressive";
    unit2.flags = {};
    unit2.node = node("event", { concept: words[0], part: unit2.part.index, position: unit2.position });
    count(memory, "oneWordReactions");
    return true;
  }
  return false;
}

// strategies/goal-rules/links.mjs
init_define_process_env();

// strategies/goal-rules/acts.mjs
init_define_process_env();
await init_syntax();

// strategies/goal-rules/session-rules.mjs
init_define_process_env();
var ROLE_KEYS2 = ["time", "quantity", "location", "destination", "source", "theme", "recipient", "beneficiary", "agent", "manner", "duration", "frequency"];
var YES = /* @__PURE__ */ new Set(["yes", "yeah", "yep", "sure", "correct", "right", "exactly", "ok", "okay"]);
var NO = /* @__PURE__ */ new Set(["no", "nope", "nah"]);
function valueKind2(v) {
  const r = resolved(v) ?? v;
  if (r.num !== void 0) return "number";
  if (r.word) return isClass(r.word, "time_adverb") ? "time" : "word";
  const n = r.node;
  if (!n) return null;
  if (n.kind === "thing" && n.names.length && !n.concept) return "name";
  if (n.kind === "thing" && n.concept) return "thing:" + n.concept;
  if (n.kind === "thing" && n.slots.some(([, x]) => x.num !== void 0)) return "number";
  return null;
}
function slotsOf(root) {
  const out = [];
  const visit = (n, depth) => {
    n.slots.forEach(([key, value], index) => {
      if (!ROLE_KEYS2.includes(key) && key !== "property") return;
      out.push({ owner: n, index, key, value });
      const r = resolved(value);
      if (depth === 0 && r?.node && r.node.kind === "thing") visit(r.node, 1);
    });
  };
  visit(root, 0);
  return out;
}
var askedNoun = (value) => !!value?.node?.slots?.some(([k, v]) => k === "identity" && v.atom === "asked");
function askedSlot(root) {
  const queue = [root], seen = /* @__PURE__ */ new Set();
  while (queue.length) {
    const n = queue.shift();
    if (!n || seen.has(n)) continue;
    seen.add(n);
    for (const [index, [key, value]] of n.slots.entries()) {
      if (value.atom === "asked" || askedNoun(value)) return { owner: n, index, key };
      const r = resolved(value);
      if (r?.node) queue.push(r.node);
    }
    if (n.polarity === "asked") return { owner: n, key: "polarity" };
  }
  return null;
}
function valueWire(goal, key, value) {
  const w = node("event", { concept: null, part: goal.unit.part.index, position: goal.unit.position, isGoal: goal, type: goal.kind });
  if (key && key !== "polarity") put(w, key, value);
  return w;
}
var CONTINUING = /* @__PURE__ */ new Set(["and", "also", "same", "plus", "now", "again"]);
var firstWord = (text) => (text.toLowerCase().match(/[\p{L}']+/u) ?? [""])[0];
function applySessionRules(memory, text, goal) {
  if (goal.unit.kind === "thing" && CONTINUING.has(firstWord(goal.unit.part.text)) && text.role === "request") return continueRequest(memory, text, goal);
  if (goal.kind === "answer" && goal.back?.node) return fillAnswer(memory, goal);
  if (goal.kind === "correction") return replaceValue(memory, text, goal);
}
function fillAnswer(memory, goal) {
  const question = goal.back.node, slot = askedSlot(question);
  const word = (goal.node.concept ?? "").toLowerCase();
  decide(memory, "answer-slot", slot ? [{ label: slot.key, value: slot }] : [], { rule: "first", part: goal.unit.part });
  if (!slot) return;
  if (slot.key === "polarity") {
    if (!YES.has(word) && !NO.has(word)) return;
    const w = valueWire(goal, null);
    if (NO.has(word)) w.polarity = "negative";
    goal.node = w;
    count(memory, "answersFilled");
    return;
  }
  if (YES.has(word) || NO.has(word) || goal.node.kind === "event") return;
  const value = { node: goal.node };
  goal.node.type = null;
  goal.node.isGoal = null;
  goal.node = valueWire(goal, slot.key, value);
  if (slot.index !== void 0) (memory.updates ??= []).push(() => {
    slot.owner.slots[slot.index] = [slot.key, value];
  });
  count(memory, "answersFilled");
}
function replaceValue(memory, text, goal) {
  const root = goal.node;
  const value = root.kind === "thing" ? { node: root } : root.kind === "event" && root.concept === "mean" ? root.slots.find(([k]) => k === "theme")?.[1] : null;
  const kind = value && valueKind2(value);
  if (!kind) return;
  const earlier = memory.goals.filter((g) => g.turn < text.turn && g.kind !== "expressive" && g.kind !== "attachment" && g.node.kind === "event").reverse();
  const candidates = [];
  for (const g of earlier) for (const s of slotsOf(g.node)) if (valueKind2(s.value) === kind) candidates.push({ label: `${g.node.concept ?? "?"}.${s.key}`, value: { goal: g, slot: s } });
  const choice = decide(memory, "correction-slot", candidates, { rule: "first", part: goal.unit.part });
  if (!choice) return;
  const { goal: corrected, slot } = choice.value;
  if (root.kind === "thing") {
    root.type = null;
    root.isGoal = null;
  }
  goal.node = valueWire(goal, slot.key, value);
  goal.back = corrected;
  (memory.updates ??= []).push(() => {
    slot.owner.slots[slot.index] = [slot.key, value];
  });
  count(memory, "valuesCorrected");
}
function continueRequest(memory, text, goal) {
  const earlier = memory.goals.filter((g) => g.turn < text.turn && g.role === "request" && (g.kind === "query" || g.kind === "task") && g.node.kind === "event");
  const choice = decide(memory, "continuation", earlier.map((g) => ({ label: g.node.concept ?? "?", value: g })), { rule: "latest", part: goal.unit.part });
  if (!choice) return;
  const source = choice.value.node, thing = goal.node;
  const copy = node("event", {
    concept: source.concept,
    names: [...source.names],
    part: goal.unit.part.index,
    position: goal.unit.position,
    tense: source.tense,
    aspect: source.aspect,
    modality: source.modality,
    polarity: source.polarity,
    sign: source.sign,
    flags: source.flags
  });
  copy.slots = source.slots.map(([k, v]) => [k, k === "theme" ? { node: thing } : v]);
  if (!copy.slots.some(([k]) => k === "theme")) put(copy, "theme", { node: thing });
  thing.type = null;
  thing.isGoal = null;
  copy.isGoal = goal;
  copy.type = choice.value.kind;
  goal.node = copy;
  goal.kind = choice.value.kind;
  goal.mood = choice.value.mood;
  goal.back = null;
  goal.continues = choice.value;
  count(memory, "continuations");
}

// strategies/goal-rules/acts.mjs
init_switches();
var rows = readTable(readLexicon("en.goal", "acts.sop"));
var byWord3 = new Map(rows.filter((r) => one(r, "word")).map((r) => [one(r, "word"), r]));
var byVerb = new Map(rows.filter((r) => one(r, "verb")).map((r) => [one(r, "verb"), r]));
var opening = rows.filter((r) => one(r, "opens")).map((r) => ({ row: r, words: one(r, "opens").split(" ") })).sort((a, b) => b.words.length - a.words.length);
var TRUE = /* @__PURE__ */ new Set(["correct", "right", "true"]);
var FALSE = /* @__PURE__ */ new Set(["wrong", "incorrect", "false"]);
var STATEMENT_KINDS = /* @__PURE__ */ new Set([
  "profile",
  "preference",
  "desire",
  "intention",
  "opinion",
  "commitment",
  "declaration",
  "answer",
  "correction",
  "agreement",
  "disagreement",
  "acknowledgement",
  "topic",
  "suggestion"
]);
var BACKWARD = /* @__PURE__ */ new Set(["answer", "correction", "agreement", "disagreement", "acknowledgement"]);
var ASKING_LEAD = /* @__PURE__ */ new Set(["and", "so", "oh", "well", "but", "ok", "okay", "hmm", "um", "uh"]);
var lowerWords = (text) => wordsOf(text).map((w) => w.text.toLowerCase()).filter((w) => /[\p{L}\p{N}]/u.test(w));
var atom = (n, key, value) => n.slots.some(([k, v]) => k === key && v.atom === value);
var userSubject = (n) => atom(n, "agent", "user") || n.copula && atom(n, "theme", "user");
var valuesOf2 = (n, key) => n.slots.filter(([k]) => k === key).map(([, v]) => v);
var eventOf = (v) => {
  const r = resolved(v);
  return r?.node?.kind === "event" ? r.node : null;
};
function opensWith(text) {
  const words = lowerWords(text);
  for (let skip = 0; skip <= 1; skip++) {
    if (skip && !ASKING_LEAD.has(words[0])) break;
    const rest = words.slice(skip);
    const hit = opening.find((o) => o.words.every((w, k) => rest[k] === w));
    if (hit) return hit;
  }
  return null;
}
function before2(memory, text) {
  const previous = memory.turns[memory.turns.indexOf(text) - 1];
  const reply = previous?.role === "response" ? memory.goals.filter((g) => g.turn === previous.turn && g.kind !== "expressive") : null;
  return { previous, reply, asked: reply?.some((g) => g.kind === "query") ?? false };
}
function dropCueWords(n, words) {
  const cue = new Set(words);
  n.slots = n.slots.filter(([, v]) => !(v.word && cue.has(v.word.toLowerCase()) || v.node && !v.node.isGoal && cue.has((v.node.concept ?? "").toLowerCase()) && !v.node.slots.length));
}
function actOf(memory, text, unit2, kind, firstOfTurn) {
  let n = unit2.node;
  const out = { kind, node: n, desire: null, topicWire: false, back: null };
  if (text.role !== "request" || !n) return out;
  const { reply, asked, previous } = before2(memory, text);
  const opens = unit2.firstInPiece ? opensWith(unit2.part.text) : null;
  if (opens && one(opens.row, "mood") === "hypothetical" && n.kind === "event") {
    n.hypothetical = true;
    dropCueWords(n, opens.words);
    count(memory, "hypothetical");
  }
  if (kind === "expressive") {
    const row = byWord3.get((n.concept ?? "").toLowerCase());
    if (row) out.kind = asked && ["agreement", "disagreement"].includes(one(row, "type")) ? "answer" : one(row, "type");
    if (opens && one(opens.row, "type") && ["acknowledgement", "agreement", "disagreement"].includes(one(opens.row, "type"))) out.kind = one(opens.row, "type");
    return finish(memory, text, unit2, out, reply, previous);
  }
  if (firstOfTurn && asked && !text.afterUnseenReply && unit2.mood === "statement" && kind === "info" && unit2.kind === "clause" && !opens) {
    out.kind = "answer";
    return finish(memory, text, unit2, out, reply, previous);
  }
  if (opens && one(opens.row, "type")) {
    const type = one(opens.row, "type");
    if (type === "topic") {
      out.topicWire = true;
      dropCueWords(n, opens.words);
    } else if (type === "correction" && previous) {
      out.kind = "correction";
      dropCueWords(n, opens.words);
    } else if (type === "suggestion" && (unit2.mood !== "statement" || atom(n, "agent", "assistant"))) {
      out.kind = "suggestion";
      dropCueWords(n, opens.words);
    } else if ((type === "acknowledgement" || type === "agreement") && (kind === "task" || kind === "query") && unit2.mood !== "statement") {
      out.reaction = finish(memory, text, unit2, { kind: type, back: null }, reply, previous);
      dropCueWords(n, opens.words);
    } else if (["commitment", "agreement", "acknowledgement", "disagreement"].includes(type)) out.kind = type;
    if (out.kind !== kind) return finish(memory, text, unit2, out, reply, previous);
  }
  if (n.kind === "event" && n.concept) {
    const verb = byVerb.get(n.concept);
    if (verb && one(verb, "speaker") === "yes" && unit2.mood === "statement" && !userSubject(n)) {
      const said = valuesOf2(n, "theme").map(eventOf).find((e) => e?.finite);
      const who = valuesOf2(n, "agent")[0];
      if (said && who && (who.atom === "assistant" || resolved(who)?.node)) {
        said.speakerValue = who.atom ? { atom: who.atom } : { node: resolved(who).node };
        said.tense ??= n.tense;
        out.node = said;
        count(memory, "reportedSpeech");
        return finish(memory, text, unit2, out, reply, previous);
      }
    }
    if (verb && one(verb, "type") && userSubject(n)) {
      const type = n.polarity === "negative" && one(verb, "negated") ? one(verb, "negated") : one(verb, "type");
      if (type === "desire" || type === "preference" && unit2.flags?.wish_verb && unit2.mood === "request" && one(tables.verbs.get(n.concept) ?? { attrs: {} }, "wish") === "conditional" && stackOn("typewish")) wish(memory, unit2, n, kind, out);
      else if (type === "preference" && (n.concept === "prefer" || unit2.mood === "statement" && !n.modality)) out.kind = "preference";
      else if (type === "correction" && n.tense === "past" && previous) out.kind = "correction";
      else if (type === "declaration" && unit2.mood === "statement" && n.tense === "present" && !n.aspect && !n.modality && n.polarity !== "negative") out.kind = "declaration";
      else if (["intention", "commitment", "agreement", "disagreement", "suggestion", "opinion"].includes(type) && unit2.mood === "statement" && !(type === "opinion" && (n.tense === "past" || n.aspect === "progressive"))) out.kind = type;
      if (out.kind !== kind || out.desire) return finish(memory, text, unit2, out, reply, previous);
    }
    if (kind === "info" && atom(n, "agent", "user") && n.tense === "future" && !n.hypothetical && !has(n, "condition")) {
      out.kind = ["recipient", "beneficiary"].some((k) => atom(n, k, "assistant")) ? "commitment" : "intention";
      return finish(memory, text, unit2, out, reply, previous);
    }
  }
  if (kind === "info" && n.kind === "event") {
    const subject = [...valuesOf2(n, "theme"), ...valuesOf2(n, "agent")].find((v) => pointing(v));
    if (n.copula && subject) {
      const word = (n.concept ?? "").toLowerCase();
      out.kind = TRUE.has(word) ? n.polarity === "negative" ? "disagreement" : "agreement" : FALSE.has(word) ? "disagreement" : "opinion";
      if (subject.node?.outside || subject.node?.kind === "ref" && !subject.node.target) out.back = "theme";
      return finish(memory, text, unit2, out, reply, previous);
    }
    if (n.copula && has(n, "certainty") && describing(n.concept)) {
      out.kind = "opinion";
      return finish(memory, text, unit2, out, reply, previous);
    }
    const aboutUser = userSubject(n) || n.copula && valuesOf2(n, "theme").some((v) => resolved(v)?.node?.slots?.some(([k, x]) => k === "possessor" && x.atom === "user"));
    if (aboutUser && n.tense === "present" && !n.aspect && !n.modality && !n.hypothetical) {
      out.kind = "profile";
      return finish(memory, text, unit2, out, reply, previous);
    }
  }
  if (firstOfTurn && unit2.kind === "thing" && !unit2.question && (asked || text.afterUnseenReply) && lowerWords(unit2.part.text).length <= 4 && !CONTINUING.has(lowerWords(unit2.part.text)[0])) {
    out.kind = "answer";
    return finish(memory, text, unit2, out, reply, previous);
  }
  return out;
}
var describing = (word) => {
  const w = (word ?? "").toLowerCase(), use = usageOf(degreeOf(w)?.lemma ?? w);
  return (use.adjective ?? 0) > Math.max(use.noun ?? 0, use.verb ?? 0);
};
function pointing(v) {
  const n = v.node;
  if (!n) return false;
  if (n.kind === "ref" && n.refKind === "pronoun" && n.referent !== "person") return true;
  const r = resolved(v)?.node;
  return r?.kind === "attachment";
}
function wish(memory, unit2, n, kind, out) {
  const theme = valuesOf2(n, "theme").map((v) => resolved(v)).find((v) => v?.node);
  const inner = theme?.node;
  if (!inner || n.polarity === "negative" || n.tense === "past" || unit2.mood !== "request") {
    out.kind = "desire";
    return;
  }
  const innerAgentUser = inner.kind === "event" && atom(inner, "agent", "user");
  const asks = inner.kind === "event" && one(tables.verbs.get(inner.concept ?? "") ?? { attrs: {} }, "request") === "query";
  if (innerAgentUser && !asks) {
    out.kind = "desire";
    return;
  }
  out.node = inner;
  out.kind = asks || kind === "query" ? "query" : "task";
  if (stackOn("typewishrule") && inner.kind === "event" && !asks && valuesOf2(inner, "agent").length && valuesOf2(inner, "agent").every((v) => !v.atom && (v.node || v.word))) out.kind = "constraint";
  if (innerAgentUser && asks) {
    drop(inner, "agent");
    put(inner, "agent", { atom: "assistant" });
    put(inner, "recipient", { atom: "user" });
  }
  if (inner.kind === "event") inner.tense = null;
  n.type = "desire";
  out.desire = n;
  count(memory, "indirectRequests");
}
var asking = (g) => g.mood === "question" || g.kind === "query" && g.node.slots.some(([, v]) => v.atom === "asked" || v.node?.slots?.some(([k, x]) => k === "identity" && x.atom === "asked"));
function finish(memory, text, unit2, out, reply, previous) {
  if (!BACKWARD.has(out.kind) && !(out.kind === "opinion" && out.back)) return out;
  if (out.back === "theme") return out;
  if (text.afterUnseenReply) out.back = "unseen";
  else if (reply?.length) out.back = out.kind === "answer" ? reply.filter(asking).at(-1) ?? reply.at(-1) : out.kind === "agreement" || out.kind === "disagreement" ? reply.filter((g) => asking(g) || g.kind === "suggestion" || g.kind === "commitment").at(-1) ?? (reply.at(-1).kind !== "attachment" ? "unseen" : reply.at(-1)) : out.kind !== "correction" && out.kind !== "opinion" && reply.at(-1).kind !== "attachment" ? "unseen" : reply.at(-1);
  if (out.back === "unseen" && !text.afterUnseenReply && stackOn("shownreply")) out.back = "shown";
  else if (out.kind === "correction") out.back = memory.goals.filter((g) => g.role === "request" && g.turn < text.turn && g.kind !== "expressive" && g.kind !== "attachment").at(-1) ?? null;
  return out;
}

// strategies/goal-rules/links.mjs
init_switches();
function unitFeatures(text, unit2, goals, memory) {
  const f = [
    ...pieceFeatures(unit2.part.text, { part: unit2.part, turnRole: text.role }),
    "uk=" + unit2.kind,
    "mood=" + unit2.mood,
    "form=" + (unit2.form ?? "none"),
    ...nodeFeatures(unit2.node)
  ];
  const units = text.units.filter((u) => u.kind !== "dropped" && u.node);
  f.push("uidx=" + Math.min(units.indexOf(unit2), 3), "ulast=" + (units.at(-1) === unit2), "ucount=" + Math.min(units.length, 4));
  f.push("before=" + (goals.at(-1)?.kind ?? "none"), "requestBefore=" + goals.some((g) => g.kind === "task" || g.kind === "query"));
  f.push("otherRequest=" + text.units.some((u) => u !== unit2 && u.kind === "clause" && REQUEST_MOODS.has(u.mood)));
  f.push("samePiecePrev=" + (goals.at(-1)?.unit?.part === unit2.part));
  const previous = memory.turns[memory.turns.indexOf(text) - 1];
  f.push("prevTurn=" + (previous?.role ?? "none"), "unseen=" + !!text.afterUnseenReply, "coord=" + !!unit2.coordinated);
  return f;
}
var STATED = /* @__PURE__ */ new Set(["info", "profile", "preference", "desire", "intention", "opinion", "commitment", "declaration", "answer", "correction", "agreement", "disagreement"]);
var ROLE_KEYS3 = /* @__PURE__ */ new Set([
  "agent",
  "theme",
  "recipient",
  "possessor",
  "location",
  "time",
  "source",
  "destination",
  "beneficiary",
  "instrument",
  "manner",
  "cause",
  "purpose",
  "condition",
  "topic",
  "duration",
  "frequency",
  "accompanier"
]);
function heldNodes(root) {
  const out = [], seen = /* @__PURE__ */ new Set(), queue = [root];
  while (queue.length) {
    const n = queue.shift();
    if (!n || seen.has(n)) continue;
    seen.add(n);
    out.push(n);
    for (const [, v] of n.slots) for (const x of expand2(v)) if (x.node) queue.push(x.node);
  }
  return out;
}
function expand2(value) {
  const r = resolved(value);
  if (r?.group) return r.group.flatMap(expand2);
  if (r?.node?.target?.group) return r.node.target.group.flatMap(expand2);
  return r ? [r] : [];
}
function kindOf(unit2, sameTextStatements, earlierRequest = false, text = null) {
  if (unit2.kind === "attachment") return "attachment";
  if (unit2.kind === "expressive") return "expressive";
  if (unit2.kind === "thing") return unit2.question || unit2.node.sign === "known" && !sameTextStatements || stackOn("typething") && text && thingAlone(text, unit2) ? "query" : "info";
  const ruleVerb = one(tables.verbs.get(unit2.node?.concept ?? "") ?? { attrs: {} }, "rule") === "yes";
  const facts = { ...unit2.flags, same_text_statements: sameTextStatements, first_request: !earlierRequest && !ruleVerb };
  const row = tables.kinds.find((r) => one(r, "mood") === unit2.mood && (r.attrs.when ?? []).every((c) => facts[c]) && !(r.attrs.unless ?? []).some((c) => facts[c]));
  return row ? one(row, "kind") : "info";
}
function thingAlone(text, unit2) {
  if (text.role !== "request" || unit2.part.heading) return false;
  const others = text.units.filter((u) => u !== unit2 && u.kind !== "dropped" && u.node && u.kind !== "expressive" && !u.part.heading);
  return !others.length && !!(unit2.node.concept || unit2.node.names?.length);
}
var HESITATION = /^(?:h+m+|h+m+h*m*|m+h+m*h*|m{2,}|a+h+|u+h+m*|u+m+|e+r+m*|e+h+|o+h+|a+r+g+h*|p+h+e+w+)$/u;
function noGoalPiece(unit2) {
  const words = (unit2.part.text.match(/[\p{L}\p{N}'’]+/gu) ?? []).map((w) => w.toLowerCase());
  if (stackOn("typefiller") && (unit2.kind === "expressive" || unit2.kind === "thing") && words.length && words.length <= 2 && words.every((w) => HESITATION.test(w) || w.length === 1 && /\p{L}/u.test(w))) return "filler";
  if (stackOn("typemarker") && unit2.part.marker) return "marker";
  if (stackOn("typemarker") && unit2.part.heading && words.length === 1 && unit2.kind === "clause" && unit2.mood === "request") {
    const use = usageOf(words[0]);
    if ((use.verb ?? 0) <= Math.max(use.noun ?? 0, use.adjective ?? 0, use.adverb ?? 0)) return "marker";
  }
  return null;
}
function exclamation(unit2) {
  if (unit2.kind === "attachment" || !unit2.node || !/!\s*$/u.test(unit2.part.text)) return false;
  const words = unit2.part.text.match(/[\p{L}\p{N}']+/gu) ?? [];
  if (!words.length || words.length > 3) return false;
  const n = unit2.node, concept = (n.concept ?? "").toLowerCase();
  if (!concept || n.slots.some(([k, v]) => k !== "agent" && (v.node || v.word))) return false;
  const use = usageOf(concept);
  if ((use.verb ?? 0) > Math.max(use.noun ?? 0, use.adjective ?? 0, use.adverb ?? 0)) return false;
  n.slots = n.slots.filter(([k]) => k !== "agent");
  n.tense = null;
  n.modality = null;
  return true;
}
var DELIVERED = /* @__PURE__ */ new Set(["theme", "either"]);
var keepsTense = (mood) => tables.moods.some((r) => one(r, "mood") === mood && one(r, "tense") === "yes");
function typeNodes(goal, memory = null) {
  const { node: root, kind } = goal;
  root.type ??= kind;
  if (root.kind === "event" && !keepsTense(goal.mood)) root.tense = null;
  const visit = (n, ownerKind, inheritedTense) => {
    for (const [key, v] of n.slots) for (const x of expand2(v)) {
      const c = x.node;
      if (!c || c.home) continue;
      c.home = goal;
      const delivered = ownerKind !== "task" || DELIVERED.has(key) && (n.kind === "event" || key === "either");
      const partKind = delivered ? ownerKind : "info";
      if (c.kind === "attachment") c.type = "attachment";
      else if (c.kind === "ref") c.type = "query";
      else if (c.kind === "event") {
        if (!c.type && memory) {
          const rule = key === "condition" ? "query" : kind === "expressive" || STATEMENT_KINDS.has(kind) ? "info" : statedInside(c, kind) ?? (kind === "task" ? partKind : kind);
          c.type = innerTypeDecide(memory, { node: c, key, owner: n, goal, goalKind: kind, rule });
        }
        c.type ??= key === "condition" ? "query" : kind === "expressive" || STATEMENT_KINDS.has(kind) ? "info" : statedInside(c, kind) ?? (kind === "task" ? partKind : kind);
        if (key === "condition" || !inheritedTense && !c.finite) c.tense = null;
      } else {
        if (!c.type && memory) c.type = innerTypeDecide(memory, { node: c, key, owner: n, goal, goalKind: kind, rule: thingType(c, c.sign === "bare" ? ownerKind : partKind) });
        c.type ??= thingType(c, c.sign === "bare" ? ownerKind : partKind);
      }
      visit(c, c.kind !== "event" ? ownerKind : key === "condition" ? "info" : c.type, inheritedTense && key !== "condition");
    }
  };
  root.home ??= goal;
  visit(root, kind, keepsTense(goal.mood));
}
var ASKED_KEYS = (n) => n.polarity === "asked" || n.slots.some(([, v]) => v.atom === "asked" || v.node?.slots?.some(([k, x]) => k === "identity" && x.atom === "asked"));
function statedInside(c, kind) {
  if (!c.finite || !["task", "query", "constraint"].includes(kind)) return null;
  if (ASKED_KEYS(c)) return "query";
  if (c.tense === "past" || c.slots.some(([k, v]) => (k === "agent" || c.copula && k === "theme") && v.atom === "user")) return "info";
  return null;
}
function thingType(n, goalKind) {
  const sign = n.sign === "known" || n.sign === "bare" ? n.sign : "new";
  const row = tables.things.find((r) => one(r, "sign") === sign && (!one(r, "goal") || one(r, "goal") === goalKind));
  return row ? one(row, "kind") : "info";
}
var sameConstraint = (a, b) => a.node.concept === b.node.concept && (a.node.polarity ?? null) === (b.node.polarity ?? null) && [...new Set(a.node.slots.map(([k]) => k).filter((k) => ROLE_KEYS3.has(k)))].sort().join() === [...new Set(b.node.slots.map(([k]) => k).filter((k) => ROLE_KEYS3.has(k)))].sort().join();
function typeAndLink(memory, text) {
  const goals = [];
  for (const unit2 of text.units) {
    if (unit2.kind === "dropped" || !unit2.node) continue;
    if (unit2.kind === "thing" || unit2.kind === "fragment" || unit2.kind === "expressive") {
      if (!segDecide(memory, "piece-goal", unitFeatures(text, unit2, goals, memory), !unit2.part.heading)) {
        count(memory, unit2.part.heading ? "headingsDropped" : "piecesDropped");
        continue;
      }
    }
    const none = noGoalPiece(unit2);
    if (none) {
      count(memory, none === "filler" ? "typeFillersDropped" : "typeMarkersDropped");
      continue;
    }
    const sameText = goals.some((g) => STATED.has(g.kind));
    let kind = exclamation(unit2) ? "expressive" : kindOf(unit2, sameText, goals.some((g) => g.kind === "task" || g.kind === "query"), text);
    const firstInPiece = !goals.some((g) => g.unit.part === unit2.part && g.unit.kind !== "expressive");
    const firstOfTurn = !goals.some((g) => g.kind !== "expressive" && g.kind !== "acknowledgement" && g.kind !== "agreement");
    const act = actOf(memory, text, { ...unit2, firstInPiece }, kind, firstOfTurn);
    kind = act.kind;
    const root = act.node;
    if (ruleAsCommand(text, unit2, root, kind, goals, act)) {
      kind = "constraint";
      count(memory, "rulesAsCommands");
    }
    const later = text.units.slice(text.units.indexOf(unit2) + 1);
    const otherRequest = goals.some((g) => g.kind === "task" || g.kind === "query") || later.some((u) => u.kind === "clause" && REQUEST_MOODS.has(u.mood));
    kind = actHint(memory, unit2, root, kind, otherRequest);
    if (root === unit2.node && !act.desire && !act.topicWire && !act.reaction && !act.back && unit2.kind !== "attachment" && unit2.kind !== "expressive")
      kind = typeDecide(memory, { unit: unit2, root, kind, feats: unitFeatures(text, unit2, goals, memory), head: headWord(root) });
    if (act.topicWire) {
      const t = node("event", { concept: null, part: unit2.part.index, position: unit2.position - 0.1 });
      put(t, "topic", { node: root });
      const tg = { node: t, kind: "topic", mood: "statement", flags: {}, role: text.role, turn: text.turn, index: memory.goals.length, given: [], depends: [], unit: unit2 };
      t.isGoal = tg;
      t.type = "topic";
      t.home = tg;
      memory.goals.push(tg);
      goals.push(tg);
    }
    const goal = {
      node: root,
      kind,
      mood: unit2.mood,
      flags: unit2.flags,
      role: text.role,
      turn: text.turn,
      index: memory.goals.length,
      given: [],
      depends: [],
      unit: unit2,
      desire: act.desire,
      back: act.back
    };
    root.isGoal = goal;
    if (root !== unit2.node) root.type = kind;
    applySessionRules(memory, text, goal);
    if (text.role !== "request") root.speaker = text.role === "response" ? "assistant" : "system";
    if (act.desire) {
      act.desire.home = goal;
      act.desire.isDesire = true;
    }
    typeNodes(goal, memory);
    const before4 = goals.at(-1);
    if ((goal.kind === "task" || goal.kind === "query") && before4 && (before4.kind === "acknowledgement" || before4.kind === "agreement") && before4.unit.part === unit2.part && (before4.unit.kind === "expressive" || before4.unit.kind === "thing") && !before4.reaction && !segDecide(memory, "reaction-attach", [...unitFeatures(text, before4.unit, goals.slice(0, -1), memory), "rk=" + before4.kind], false)) {
      goal.reaction = before4;
      before4.attachedTo = goal;
    }
    if (act.reaction) {
      const w = node("expressive", { concept: null, part: unit2.part.index, position: unit2.position - 0.1 });
      const rg = {
        node: w,
        kind: act.reaction.kind,
        mood: "statement",
        flags: {},
        role: text.role,
        turn: text.turn,
        index: memory.goals.length - 0.1,
        given: [],
        depends: [],
        unit: unit2,
        back: act.reaction.back,
        attachedTo: goal
      };
      w.type = rg.kind;
      w.home = rg;
      goal.reaction = rg;
      goals.push(rg);
    }
    memory.goals.push(goal);
    goals.push(goal);
  }
  for (const c of goals.filter((g) => (g.kind === "constraint" || g.kind === "profile" || g.kind === "preference") && !(stackOn("standing") && g.role === "response"))) {
    memory.standing = memory.standing.filter((s) => !sameConstraint(s, c));
    memory.standing.push(c);
  }
  for (const goal of goals) {
    if (goal.kind === "expressive") {
      if (!goal.node.ownTopic) topicOf(memory, goal, text);
      continue;
    }
    if (goal.back === "unseen") put(goal.node, "topic", { node: unseenReply(goal) });
    else if (goal.back === "shown") put(goal.node, "topic", { node: shownReply(memory, goal) });
    else if (goal.back?.node && goal.back.node !== goal.node) put(goal.node, "topic", { node: goal.back.node });
    if (goal.kind !== "query" && goal.kind !== "task") continue;
    link(memory, goal, goals);
    if (goal.desire) goal.given.unshift({ node: goal.desire, kind: "desire", index: goal.index - 0.5, turn: goal.turn, role: goal.role });
    if (goal.reaction) {
      const r = goal.reaction;
      r.node.isGoal = null;
      r.node.type = r.kind;
      r.node.home = goal;
      goal.given.unshift({ node: r.node, kind: r.kind, index: goal.index - 0.6, turn: goal.turn, role: goal.role });
      count(memory, "reactionsBeforeRequests");
    }
  }
  return goals.filter((g) => !g.attachedTo);
}
function topicOf(memory, goal, text) {
  const reply = memory.goals.filter((g) => g.turn === goal.turn - 1 && g.role === "response" && g.kind !== "expressive");
  if (text.afterUnseenReply || reply.length && reply.at(-1).kind !== "attachment") {
    const shown = !text.afterUnseenReply && stackOn("shownreply");
    decide(memory, "expressive-topic", [{ label: shown ? "shown reply" : "unseen reply", value: null }], { rule: "first", part: goal.unit.part });
    put(goal.node, "topic", { node: shown ? shownReply(memory, goal) : unseenReply(goal) });
    return;
  }
  const choice = decide(memory, "expressive-topic", reply.map((g) => ({ label: g.node.concept ?? g.kind, value: g })), { rule: "latest", part: goal.unit.part });
  if (choice) put(goal.node, "topic", { node: choice.value.node });
}
function unseenReply(goal) {
  const n = node("thing", {
    sign: "known",
    type: "query",
    part: goal.unit.part.index,
    position: -1,
    home: goal,
    concept: "reply",
    inferred: /* @__PURE__ */ new Set(["concept", "possessor"])
  });
  put(n, "possessor", { atom: "assistant" });
  return n;
}
function shownReply(memory, goal) {
  const reply = memory.goals.filter((g) => g.turn === goal.turn - 1 && g.role === "response" && g.kind !== "expressive" && g.kind !== "attachment");
  if (reply.length === 1) for (const r of reply) {
    const main = r.node.slots.filter(([k, v]) => (k === "theme" || k === "topic") && v.node?.kind === "thing" && (v.node.concept || v.node.names.length)).sort(([a], [b]) => (a === "theme" ? 0 : 1) - (b === "theme" ? 0 : 1))[0];
    if (main) {
      count(memory, "shownReplyThing");
      return main[1].node;
    }
  }
  count(memory, "shownReplyWhole");
  const n = node("thing", { sign: "known", type: "query", part: goal.unit.part.index, position: -1, home: goal, concept: "reply" });
  put(n, "possessor", { atom: "assistant" });
  return n;
}
var ORDER_WORDS = /* @__PURE__ */ new Set(["first", "last", "earlier", "later", "earliest", "latest", "sooner", "before", "after"]);
var ORDER_EDGES = /* @__PURE__ */ new Set(["before", "after"]);
var orderAsked = (root) => heldNodes(root).some((n) => n.kind === "event" && n.slots.some(([k, v]) => (k === "manner" || k === "time") && ORDER_WORDS.has(String(v?.word ?? "").toLowerCase())));
function link(memory, goal, textGoals) {
  const held = new Set(heldNodes(goal.node));
  const given = /* @__PURE__ */ new Set(), depends = /* @__PURE__ */ new Set();
  for (const n of held) {
    const sources = [n.home, n.copiedFrom?.home].filter((h) => h && h !== goal && h.index < goal.index);
    for (const home of sources) {
      if (home.role === "response") continue;
      if (home.unit?.coordinated && home.unit.coordinated === goal.unit?.coordinated) continue;
      if (home.turn < goal.turn && (home.kind === "query" || home.kind === "task")) continue;
      if (STATED.has(home.kind) || home.kind === "constraint") given.add(home);
      else if (home.kind === "query" || home.kind === "task") depends.add(home);
    }
  }
  const statements = memory.goals.filter((g) => g.index < goal.index && STATED.has(g.kind) && g.role === "request" && !given.has(g));
  const shared = /* @__PURE__ */ new Set([...held, ...[...given].flatMap((g) => heldNodes(g.node))]);
  const bearing = [];
  for (let grown = true; grown; ) {
    grown = false;
    for (const s of statements) {
      if (given.has(s)) continue;
      const nodes = heldNodes(s.node).filter((n) => n !== s.node);
      if (nodes.some((n) => shared.has(n))) {
        given.add(s);
        bearing.push(s);
        nodes.forEach((n) => shared.add(n));
        grown = true;
      }
    }
  }
  const ordered = stackOn("ordergiven") && (goal.kind === "query" || goal.kind === "task") && orderAsked(goal.node) && statements.filter((s) => s.turn < goal.turn && !given.has(s) && heldNodes(s.node).some((n) => n.slots.some(([k, v]) => k === "relation" && ORDER_EDGES.has(v.atom)))).at(-1);
  if (ordered) {
    given.add(ordered);
    count(memory, "orderGiven");
  }
  for (const g of textGoals) if (g.index < goal.index && STATED.has(g.kind)) given.add(g);
  decide(memory, "bearing", statements.map((s) => ({ label: s.node.concept ?? "?", value: s })), { chosen: { label: [...given].filter((g) => STATED.has(g.kind)).map((g) => g.node.concept).join("+") || "none" }, part: goal.unit.part });
  for (const g of textGoals) if (g.kind === "constraint" && g !== goal) given.add(g);
  for (const s of memory.standing) if (s.index < goal.index || s.turn === goal.turn) given.add(s);
  for (const d of depends) given.delete(d);
  goal.given = [...given].filter((g) => g !== goal).sort((a, b) => a.index - b.index);
  goal.depends = [...depends].sort((a, b) => a.index - b.index);
  if (goal.given.length > 5) count(memory, "goalsWithMoreThan5Givens");
}
var REQUEST_MOODS = /* @__PURE__ */ new Set(["request", "question"]);
var describingWord2 = (word) => {
  const use = usageOf((word ?? "").toLowerCase());
  return (use.adjective ?? 0) > Math.max(use.noun ?? 0, use.verb ?? 0);
};
var beManner = (n) => !!n && n.kind === "event" && n.copula && describingWord2(n.concept) && !n.slots.some(([k, v]) => (k === "agent" || k === "theme") && v.atom && v.atom !== "assistant");
var ruleLike = (n) => !!n && n.kind === "event" && (one(tables.verbs.get(n.concept ?? "") ?? { attrs: {} }, "rule") === "yes" || stackOn("typebe") && beManner(n));
function ruleAsCommand(text, unit2, root, kind, goals, act) {
  if (text.role === "response" || root.kind !== "event" || act.desire || unit2.kind !== "clause") return false;
  if (kind === "info" && unit2.mood === "statement" && root.modality === "necessity" && root.tense !== "past" && !root.slots.some(([k, v]) => (k === "agent" || k === "theme" && root.copula) && v.atom === "user")) return true;
  if (kind !== "task" && kind !== "query" || unit2.mood !== "request") return false;
  if (!text.units.some((u) => u !== unit2 && u.kind === "clause" && REQUEST_MOODS.has(u.mood))) return false;
  if (stackOn("typerulemain") && !text.units.some((u) => u !== unit2 && u.kind === "clause" && REQUEST_MOODS.has(u.mood) && !ruleLike(u.node))) return false;
  if (one(tables.verbs.get(root.concept ?? "") ?? { attrs: {} }, "rule") === "yes") return true;
  if (stackOn("typerole") && root.hypothetical && root.slots.some(([k, v]) => k === "theme" && (v.node?.copula || v.node?.kind === "thing") && v.node.slots?.some(([q, x]) => (q === "agent" || q === "theme") && x.atom === "assistant"))) return true;
  if (stackOn("typebe") && beManner(root)) return true;
  const earlier = new Set(goals.filter((g) => g.kind === "task" || g.kind === "query").flatMap((g) => heldNodes(g.node)).map((n) => n.concept).filter(Boolean));
  return root.slots.some(([k, v]) => k === "theme" && v.node?.kind === "thing" && earlier.has(v.node.concept) && v.node.slots.some(([q, x]) => q === "quantity" && x.atom === "all"));
}
function headWord(n) {
  if (n.concept) return n.concept.toLowerCase();
  if (n.names?.length) return n.names.map((x) => String(x).toLowerCase()).join("_");
  return "";
}

// strategies/goal-rules/write.mjs
init_define_process_env();
init_switches();
var LETTER3 = {
  info: "i",
  query: "q",
  task: "t",
  constraint: "c",
  expressive: "e",
  attachment: "a",
  profile: "p",
  preference: "f",
  desire: "w",
  intention: "n",
  opinion: "o",
  suggestion: "s",
  commitment: "m",
  declaration: "d",
  answer: "r",
  correction: "x",
  agreement: "y",
  disagreement: "z",
  acknowledgement: "k",
  topic: "h"
};
var rank = (key) => {
  const i = goalSchema.order.indexOf(key);
  return i < 0 ? 1e6 : i;
};
var REPLY_SLOTS = [["concept", JSON.stringify("reply")], ["possessor", "assistant"], ["inferred", "concept"], ["inferred", "possessor"]];
function criteriaOf(n) {
  const out = [];
  if (n.number === "singular") out.push(["quantity", "1"]);
  else if (n.number === "plural") out.push(["quantity", "several"]);
  if (n.referent === "person") out.push(["animacy", "human"]);
  else if (n.referent === "thing") out.push(["animacy", "nonhuman"]);
  if (n.gender) out.push(["gender", n.gender]);
  return out;
}
var needsBe = (n) => n.kind === "event" && (n.copula || n.be) && !n.names.length && !n.slots.some(([k]) => k === "topic" || k === "either" || k === "whole");
function oneWord(n) {
  if (n.isGoal || n.kind !== "thing" || n.slots.length) return null;
  if (n.undecided) return null;
  if (stackOn("linkneg") && (n.polarity || n.tense || n.aspect || n.modality || n.speaker || n.speakerValue || n.hypothetical)) return null;
  if (n.demonstrative || n.definite) return null;
  if (n.pluralOnly) return null;
  if (n.concept && !n.names.length) return n.concept;
  if (!n.concept && n.names.length === 1) return n.names[0];
  return null;
}
function writeGoal(memory, goal) {
  const ids = /* @__PURE__ */ new Map(), counters = {}, order2 = [];
  let goalNumber = 0;
  const name = (n) => {
    if (ids.has(n)) return ids.get(n);
    const t = n.kind === "ref" ? "query" : n.type;
    const id = n.isGoal ? "g" + ++goalNumber : (LETTER3[t] ?? "i") + (counters[t] = (counters[t] ?? 0) + 1);
    ids.set(n, id);
    order2.push(n);
    return id;
  };
  const uses = /* @__PURE__ */ new Map();
  if (stackOn("identity")) {
    const seen = /* @__PURE__ */ new Set();
    const walk = (n) => {
      if (!n || seen.has(n)) return;
      seen.add(n);
      const targets = [...n.slots.flatMap(([, value]) => expand2(value)), ...n.speakerValue?.node ? [n.speakerValue] : []];
      for (const v of targets) if (v.node && !(v.node.kind === "ref" && v.node.none) && v.node !== n) {
        uses.set(v.node, (uses.get(v.node) ?? 0) + 1);
        walk(v.node);
      }
    };
    walk(goal.node);
    for (const g of [...goal.given, ...goal.depends, ...goal.alternatives ?? []]) walk(g.node);
  }
  const render = (n, withLinks) => {
    const slots = [];
    if (n.kind === "ref") return n.outsideOf === "reply" ? REPLY_SLOTS : criteriaOf(n);
    if (n.concept) slots.push(["concept", JSON.stringify(n.concept)]);
    else if (needsBe(n)) slots.push(["concept", JSON.stringify("be")]);
    for (const w of n.names) slots.push(["name", JSON.stringify(w)]);
    if (n.kind === "attachment") slots.push(["text", JSON.stringify(n.text)]);
    if (n.tense) slots.push(["tense", n.tense]);
    if (n.aspect) for (const a of n.aspect.split(" ")) slots.push(["aspect", a]);
    if (n.modality) slots.push(["modality", n.modality]);
    if (n.polarity) slots.push(["polarity", n.polarity]);
    if (n.speaker) slots.push(["speaker", n.speaker]);
    if (n.speakerValue) slots.push(["speaker", n.speakerValue.atom ?? "$" + name(n.speakerValue.node)]);
    if (n.hypothetical) slots.push(["mood", "hypothetical"]);
    if (n.pluralOnly && n.kind === "thing" && !n.slots.some(([k]) => k === "quantity")) slots.push(["quantity", "several"]);
    else if (n.undecided && n.kind === "thing" && !n.concept && !n.slots.some(([k]) => k === "quantity")) slots.push(...criteriaOf(n).filter(([k]) => k === "quantity"));
    for (const [key, value] of n.slots) for (const v of expand2(value)) {
      const kinds2 = goalSchema.slots[key]?.kinds ?? [];
      if (v.atom && key === "property" && stackOn("validwires") && ["user", "assistant", "asked"].includes(v.atom)) {
        count(memory, "atomPropertiesRepaired");
        if (v.atom !== "asked") slots.push(["possessor", v.atom]);
        continue;
      }
      if (v.atom) slots.push([key, v.atom]);
      else if (v.num !== void 0) slots.push([key, kinds2.includes(Number.isInteger(v.num) ? "integer" : "decimal") ? String(v.num) : JSON.stringify(String(v.num))]);
      else if (v.word) slots.push([key, JSON.stringify(v.word)]);
      else if (v.node) {
        if (v.node.kind === "ref" && v.node.none) continue;
        const self = v.node === n;
        const word = !self && (uses.get(v.node) ?? 0) > 1 ? null : oneWord(v.node) ?? (self ? value.node && oneWord({ ...value.node, target: void 0, slots: [] }) : null);
        if (self && !word) {
          count(memory, "selfReferencesDropped");
          continue;
        }
        slots.push([key, word ? JSON.stringify(word) : "$" + name(v.node)]);
      }
    }
    const inferredKeys = [...n.inferred ?? []].filter((key) => slots.some(([k]) => k === key));
    if (withLinks) {
      for (const g of goal.given) slots.push(["given", "$" + name(g.node)]);
      for (const g of goal.depends) slots.push(["depends", "$" + name(g.node)]);
    }
    const seen = /* @__PURE__ */ new Map();
    const kept = slots.filter(([key, v]) => {
      if (goalSchema.slots[key]?.many) return true;
      if (!seen.has(key)) {
        seen.set(key, v);
        return true;
      }
      if (seen.get(key) === v) {
        count(memory, "repeatedValuesSame");
        return false;
      }
      if (stackOn("quantneg")) {
        count(memory, "valueConflicts");
        return true;
      }
      count(memory, "repeatedValuesDropped");
      return false;
    });
    return [
      ...kept.map((s, i) => [...s, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[2] - b[2]).map(([k, v]) => [k, v]),
      ...inferredKeys.map((key) => ["inferred", key])
    ];
  };
  const lines = /* @__PURE__ */ new Map();
  const emit = (n, withLinks, own = true) => {
    const id = name(n);
    if (lines.has(id)) return;
    lines.set(id, null);
    const slots = render(n, withLinks);
    const type = own && n.kind !== "attachment" && n.home && n.home !== goal && n.home.turn < goal.turn || n.kind === "ref" ? "query" : n.type ?? "info";
    lines.set(id, ["@" + id + " semantic-goal." + type, ...slots.map(([k, v]) => k + "=" + v)].join(" "));
    for (const [, v] of slots) if (v.startsWith("$")) {
      const target = [...ids].find(([, i]) => i === v.slice(1))?.[0];
      if (target && !(target.isGoal && (goal.given.includes(target.isGoal) || goal.depends.includes(target.isGoal)))) emit(target, false, own);
    }
  };
  emit(goal.node, true);
  const ownIds = new Set(lines.keys());
  for (const g of [...goal.given, ...goal.depends].sort((a, b) => a.index - b.index)) emit(g.node, false, false);
  if (stackOn("validwires")) repairWires(memory, lines, ownIds, name(goal.node));
  return [...lines.values()].filter(Boolean).join("\n");
}
function repairWires(memory, lines, ownIds, goalId) {
  const own = /* @__PURE__ */ new Set([goalId]);
  for (const queue = [goalId]; queue.length; ) {
    for (const m of (lines.get(queue.pop()) ?? "").matchAll(/ (\w+)=\$(\w+)/gu)) {
      if (["given", "depends"].includes(m[1]) || own.has(m[2]) || !ownIds.has(m[2])) continue;
      own.add(m[2]);
      queue.push(m[2]);
    }
  }
  const clause2 = /* @__PURE__ */ new Set();
  if (stackOn("relgap")) for (const queue = [...(lines.get(goalId) ?? "").matchAll(/ property=\$(\w+)/gu)].map((m) => m[1]); queue.length; ) {
    const id = queue.pop();
    if (clause2.has(id) || id === goalId || !ownIds.has(id)) continue;
    clause2.add(id);
    for (const m of (lines.get(id) ?? "").matchAll(/ (\w+)=\$(\w+)/gu)) if (!["given", "depends"].includes(m[1])) queue.push(m[2]);
  }
  for (const [id, line] of lines) {
    if (id === goalId || !own.has(id) || !line || clause2.has(id)) continue;
    const back = new RegExp(String.raw` (\w+)=\$${goalId}(?=\s|$)`, "gu"), keys2 = [...line.matchAll(back)].map((m) => m[1]);
    if (!keys2.length) continue;
    let out = line.replace(back, "");
    for (const k of keys2) if (!new RegExp(String.raw` ${k}=`, "u").test(out)) out = out.replace(new RegExp(String.raw` inferred=${k}(?=\s|$)`, "u"), "");
    lines.set(id, out);
    count(memory, "backReferencesDropped");
    const g = lines.get(goalId);
    if (g) lines.set(goalId, g.replace(new RegExp(String.raw` purpose=\$${id}(?=\s|$)`, "u"), ` property=$${id}`));
  }
  for (let changed = true; changed; ) {
    changed = false;
    for (const [id, line] of [...lines]) {
      if (id === goalId || !line || / \S+=/u.test(line)) continue;
      lines.set(id, null);
      changed = true;
      count(memory, "emptyWiresDropped");
      for (const [other, l] of lines) if (l) lines.set(other, l.replace(new RegExp(String.raw` (\w+)=\$${id}(?=\s|$)`, "gu"), ""));
    }
  }
}

// strategies/goal-rules/fill.mjs
init_define_process_env();
init_switches();
var infer = (n, key, value) => {
  put(n, key, value);
  (n.inferred ??= /* @__PURE__ */ new Set()).add(key);
};
var LINKS = /* @__PURE__ */ new Set(["given", "depends"]);
var STEPS = new Set((define_process_env_default.SOP_GOAL_FILL_STEPS ?? "1,3,4").split(",").map(Number));
var before3 = (a, b) => a.part < b.part || a.part === b.part && a.position < b.position;
var contentless = (n) => n.kind === "thing" && !n.concept && !n.names.length && !n.undecided && n.slots.length > 0 && n.slots.every(([k]) => k === "quantity" || k === "property") && n.slots.some(([k]) => k === "quantity");
var quantityOf = (n) => n.slots.find(([k]) => k === "quantity")?.[1];
var DOER = /* @__PURE__ */ new Set(["agent"]);
function seenOf(n) {
  const seen = /* @__PURE__ */ new Map();
  const add2 = (key) => seen.set(key, (seen.get(key) ?? 0) + 1);
  if (n.concept) add2("concept");
  for (const _ of n.names ?? []) add2("name");
  for (const key of ["tense", "aspect", "modality", "polarity"]) if (n[key]) add2(key);
  if (n.hypothetical) add2("mood");
  if (n.pluralOnly && n.kind === "thing" && !has(n, "quantity")) add2("quantity");
  for (const [key] of n.slots) add2(key);
  return seen;
}
function missingArguments(n, parents) {
  if (n.kind !== "event" || !n.concept) return [];
  const seen = seenOf(n);
  const referrers = /* @__PURE__ */ new Map([[n.uid, (parents.get(n) ?? []).map(([p, key]) => [p, key])]]);
  const needs = argumentsNeeded({ id: n.uid, type: "semantic-goal." + (n.type ?? "info") }, { seen, referrers, head: n.concept });
  return needs.filter((a) => a === "subject" ? !has(n, "agent") : a === "object" ? !has(n, "theme") && !has(n, "topic") : false);
}
function fillRoles(memory, text) {
  const parents = /* @__PURE__ */ new Map();
  const walk = (n, seen = /* @__PURE__ */ new Set()) => {
    if (!n || seen.has(n)) return;
    seen.add(n);
    for (const [key, v] of n.slots) if (v.node && !LINKS.has(key)) {
      const list = parents.get(v.node) ?? parents.set(v.node, []).get(v.node);
      if (!list.some(([p, k]) => p === n && k === key)) list.push([n, key]);
      walk(v.node, seen);
    }
  };
  for (const unit2 of text.units) walk(unit2.node);
  for (const unit2 of text.units) {
    if (unit2.kind === "expressive" || unit2.kind === "attachment") continue;
    const nodes = [], seen = /* @__PURE__ */ new Set(), queue = [unit2.node];
    while (queue.length) {
      const n = queue.shift();
      if (!n || seen.has(n)) continue;
      seen.add(n);
      nodes.push(n);
      for (const [key, v] of n.slots) if (v.node && !LINKS.has(key)) queue.push(v.node);
    }
    for (const n of nodes) {
      const missing = missingArguments(n, parents);
      if (!missing.length) continue;
      if (STEPS.has(1) && missing.includes("subject") && !n.tense) {
        const doer = nearestDoer(n, parents);
        if (doer) {
          for (const v of doer) infer(n, "agent", v);
          count(memory, "filled: doer from the clause above");
        }
      }
      if (STEPS.has(1) && missing.includes("object") && !n.tense) {
        const host = (parents.get(n) ?? []).find(([p, key]) => p.kind === "thing" && key !== "property")?.[0];
        if (host && stackOn("rootgap") && host === unit2.node) count(memory, "gap of the goal wire left open");
        else if (host) {
          infer(n, "theme", { node: host });
          count(memory, "filled: object from the thing it hangs on");
        }
      }
    }
  }
}
function fillOptional(memory, text) {
  const clauses = text.units.filter((u) => u.kind === "clause" && u.node?.kind === "event" && u.node.concept);
  const doerOf = (n) => n.slots.filter(([k]) => k === "agent").map(([, v]) => {
    const r = resolved(v);
    return r?.atom ?? r?.node ?? r?.word ?? null;
  });
  if (STEPS.has(5)) for (let i = 1; i < clauses.length; i++) {
    const prev = clauses[i - 1], unit2 = clauses[i], n = unit2.node;
    if (prev.mood !== "statement" || unit2.mood !== "statement" || prev.part === unit2.part) continue;
    const a = doerOf(prev.node), b = doerOf(n);
    if (!a.length || a.length !== b.length || !a.every((x) => x !== null && b.includes(x))) continue;
    if ((prev.node.tense ?? null) !== (n.tense ?? null)) continue;
    for (const key of ["time", "location"]) {
      if (has(n, key) || !has(prev.node, key)) continue;
      for (const [, v] of prev.node.slots.filter(([k]) => k === key)) infer(n, key, v);
      count(memory, "filled: " + key + " carried over");
    }
  }
  if (STEPS.has(6)) for (const unit2 of text.units) {
    const n = unit2.node;
    if (unit2.mood !== "request" || n?.kind !== "event" || !n.concept || has(n, "recipient") || has(n, "beneficiary")) continue;
    if (!n.slots.some(([k, v]) => k === "agent" && v.atom === "assistant") || !has(n, "theme")) continue;
    if (!framesOf(n.concept).has("double_object")) continue;
    infer(n, "recipient", { atom: "user" });
    count(memory, "filled: the implied addressee");
  }
}
function fillThings(memory, text) {
  const all = [];
  for (const unit2 of text.units) {
    const seen = /* @__PURE__ */ new Set(), queue = [unit2.node];
    while (queue.length) {
      const n = queue.shift();
      if (!n || seen.has(n)) continue;
      seen.add(n);
      all.push(n);
      for (const [key, v] of n.slots) if (v.node && !LINKS.has(key)) queue.push(v.node);
    }
  }
  const events = all.filter((n) => n.kind === "event");
  if (STEPS.has(3)) for (const t of all) {
    if (t.kind !== "thing" || quantityOf(t)?.num === void 0) continue;
    for (const slot of [...t.slots]) {
      const q = slot[0] === "property" && slot[1].node;
      if (!q || !contentless(q) || q.slots.length !== 1 || quantityOf(q)?.atom !== "all") continue;
      const holder = events.find((e) => e.slots.some(([, v]) => v.node === t));
      const doer = holder?.slots.find(([k, v]) => k === "agent" && (v.node || v.word))?.[1];
      if (!doer) continue;
      t.slots = t.slots.filter((x) => x !== slot);
      infer(t, "rate", doer);
      count(memory, "filled: per doer (rate)");
    }
  }
  if (STEPS.has(4)) {
    const counted = memory.mentions.filter((m) => m.node?.kind === "thing" && m.node.concept && m.turn === text.turn && quantityOf(m.node));
    for (const n of all) {
      const q = quantityOf(n);
      if (!contentless(n) || !q || q.atom === "asked") continue;
      const at2 = { part: n.part ?? Infinity, position: n.position ?? Infinity };
      const earlier = counted.filter((m) => m.node !== n && before3(m, at2));
      const plural2 = earlier.filter((m) => m.part === at2.part && (quantityOf(m.node).atom === "several" || quantityOf(m.node).num > 1));
      const source = q.atom === "all" ? plural2.filter((m) => m.role === "subject").at(-1) ?? plural2.at(-1) : earlier.at(-1);
      if (!source) continue;
      n.concept = source.node.concept;
      (n.inferred ??= /* @__PURE__ */ new Set()).add("concept");
      count(memory, "filled: noun left out (ellipsis)");
    }
  }
}
function nearestDoer(n, parents, guard2 = /* @__PURE__ */ new Set()) {
  for (const [p, key] of parents.get(n) ?? []) {
    if (guard2.has(p) || key === "topic") continue;
    guard2.add(p);
    if (p.kind === "event") {
      const doer = p.slots.filter(([k]) => DOER.has(k)).map(([, v]) => v);
      if (doer.length) return doer;
      const holder = p.slots.filter(([k]) => k === "theme").map(([, v]) => v);
      if (p.tense && holder.length === 1 && holder[0].node !== n) return holder;
    }
    const up = nearestDoer(p, parents, guard2);
    if (up) return up;
  }
  return null;
}

// strategies/goal-rules/implicit.mjs
init_define_process_env();
await init_syntax();
init_switches();
var implicitOn = () => stackOn("implicit");
var guard = () => define_process_env_default.SOP_GOAL_IMPLICIT_GUARD ?? "same";
var parts = () => (define_process_env_default.SOP_GOAL_IMPLICIT_PARTS ?? "doer,obj").split(",");
var MIN = () => Number(define_process_env_default.SOP_GOAL_IMPLICIT_MIN ?? 0.9);
var lower5 = (s) => (s ?? "").toLowerCase();
var says = (word, value) => {
  const w = lower5(word), v = lower5(value);
  return !!v && (w === v || baseForms2(w).has(v));
};
var LINKS2 = /* @__PURE__ */ new Set(["given", "depends"]);
var infer2 = (n, key, value) => {
  n.slots.push([key, value]);
  (n.inferred ??= /* @__PURE__ */ new Set()).add(key);
};
function wordOf(words, n) {
  const value = n.concept ?? n.names?.at(-1) ?? (n.kind === "ref" ? n.word : null);
  if (!value) return -1;
  const last = lower5(String(value)).split(/[\s-]+/u).at(-1);
  const hits = words.map((w, i) => says(w, last) ? i : -1).filter((i) => i >= 0);
  return hits.find((i) => i >= (n.position ?? 0)) ?? hits[0] ?? -1;
}
var personOf = (word) => {
  const p = rowOf(lower5(word), "pronoun")?.attrs?.person;
  return Array.isArray(p) ? p[0] : p ?? null;
};
function valueAt(words, j, nodes, self) {
  const p = personOf(words[j]);
  if (p === "user") return { atom: "user" };
  if (p === "assistant") return { atom: "assistant" };
  const hit = nodes.find((m) => m !== self && (m.kind === "thing" || m.kind === "ref") && wordOf(words, m) === j);
  return hit ? { node: hit } : null;
}
function fillImplicit(memory, text) {
  if (!implicitOn()) return;
  const all = [];
  for (const unit2 of text.units) {
    if (unit2.kind === "expressive" || unit2.kind === "attachment") continue;
    const seen = /* @__PURE__ */ new Set(), queue = [unit2.node];
    while (queue.length) {
      const n = queue.shift();
      if (!n || seen.has(n)) continue;
      seen.add(n);
      all.push(n);
      for (const [key, v] of n.slots) if (v.node && !LINKS2.has(key)) queue.push(v.node);
    }
  }
  const parents = /* @__PURE__ */ new Map();
  for (const n of all) for (const [key, v] of n.slots) if (v.node && !LINKS2.has(key)) (parents.get(v.node) ?? parents.set(v.node, []).get(v.node)).push([n, key]);
  const scope = define_process_env_default.SOP_GOAL_IMPLICIT_SCOPE ?? "needed";
  for (const n of all) {
    if (n.kind !== "event" || !n.concept) continue;
    const part = memory.parts[n.part];
    const reading = part?.implicitHint;
    if (!reading?.doer?.length) continue;
    const i = wordOf(reading.words, n);
    if (i < 0) continue;
    const missing = missingArguments(n, parents);
    const nodes = all.filter((m) => m.part === n.part);
    const want = [
      ["doer", "agent", reading.doer[i], missing.includes("subject") || scope === "any" && !has(n, "agent")],
      ["obj", "theme", reading.obj[i], missing.includes("object") || scope === "any" && !has(n, "topic")]
    ];
    for (const [name, key, [target, p] = [], needed] of want) {
      if (!needed || !parts().includes(name) || has(n, key)) continue;
      if (target === void 0 || p < MIN()) {
        count(memory, `implicit ${name}: head not sure`);
        continue;
      }
      if (target === "absent" || target === "outside") {
        count(memory, `implicit ${name}: ${target} (left open)`);
        continue;
      }
      const value = target === "user" || target === "assistant" ? { atom: target } : valueAt(reading.words, target, nodes, n);
      if (!value) {
        count(memory, `implicit ${name}: no node at the word`);
        continue;
      }
      const same = (v) => n.slots.some(([, w]) => v.atom ? w.atom === v.atom : w.node === v.node || w.node?.target === v.node);
      if (guard() !== "off" && same(value)) {
        count(memory, `implicit ${name}: guard (value already on the wire)`);
        continue;
      }
      if (define_process_env_default.SOP_GOAL_IMPLICIT_FIT !== "off" && value.node && typeof target === "number") {
        const lemma = n.concept.split("-")[0], personVerb = (tables.verbs.get(lemma)?.attrs?.agent ?? []).includes("person");
        if (name === "doer" && personVerb && kindAt(part, target) === "thing") {
          count(memory, `implicit ${name}: fit (a thing as the doer of a person's verb)`);
          continue;
        }
        if (name === "obj" && timeAt(part, target) === "time") {
          count(memory, `implicit ${name}: fit (a time as the object)`);
          continue;
        }
      }
      if (guard() === "person" && value.atom && !reading.words.some((w) => personOf(w) === value.atom)) {
        count(memory, `implicit ${name}: guard (no ${value.atom} word in the piece)`);
        continue;
      }
      infer2(n, key, value);
      count(memory, `implicit ${name}: filled (${value.atom ?? "word"})`);
    }
  }
}

// strategies/goal-rules/index.mjs
var goalRules = {
  name: "goal-rules",
  schema: "semantic-goal",
  piecesOf,
  /** read(memory, {role, turn, pieces: [{text, attachment?, sop}]}) -> the goals of this text: [{kind, sop}] */
  read(memory, { role = "request", turn, pieces }) {
    memory.parts ??= [];
    memory.goals ??= [];
    memory.mentions ??= [];
    memory.decisions ??= [];
    memory.stats ??= {};
    memory.names ??= /* @__PURE__ */ new Map();
    memory.events ??= /* @__PURE__ */ new Map();
    memory.standing ??= [];
    memory.turns ??= [];
    const previous = memory.turns.at(-1);
    const text = { role, turn, units: [], afterUnseenReply: role === "request" && previous?.role === "request" };
    memory.turns.push(text);
    const shoutedText = writtenInCapitals(pieces.map((p) => p.text).join(" "));
    for (let piece of pieces) {
      if (shoutedText === "capitals" && piece.sop) piece = { ...piece, text: smallLetters(piece.text), sop: piece.sop.replace(/"([^"]*)"/gu, (_, v) => `"${smallLetters(v)}"`) };
      const part = {
        index: memory.parts.length,
        indexInTurn: memory.parts.filter((p) => p.turn === turn).length,
        turn,
        role,
        text: piece.text,
        heading: !!piece.heading,
        shoutedText,
        ...piece.hints?.length ? { hints: alignHints(piece.text, piece.hints) } : {},
        // p(person) per word from the noun kind head (nounkind.mjs; SOP_GOAL_NOUNKIND=on), the words of wordsOf
        ...piece.nounkind ? { nounkind: piece.nounkind } : {},
        // the kind the head gives each word ([person|animal|group|thing, p]): whether a thing after "for" or "with" is
        // a living being or a group (beneficiary, accompanier) or a thing (purpose, instrument); clauses.mjs kindAt
        ...piece.nounkindKind ? { nounkindKind: piece.nounkindKind } : {},
        // p(time), p(physical) per word (nounkind.mjs timeAt, physicalAt; rules stack switch timekind)
        ...piece.timekind ? { timekind: piece.timekind, physical: piece.physical } : {},
        roleHint: piece.roleHint,
        implicitHint: piece.implicitHint
      };
      memory.parts.push(part);
      text.units.push(...convertPiece(memory, part, piece));
    }
    if (role === "response") for (const unit2 of text.units) for (const n of nodesOf(unit2.node)) for (const slot of n.slots) {
      const v = slot[1];
      if (v.atom === "user" || v.atom === "assistant") slot[1] = { ...v, atom: v.atom === "user" ? "assistant" : "user" };
    }
    bindReferences(memory, text);
    if (define_process_env_default.SOP_GOAL_FILL !== "off") {
      fillThings(memory, text);
      fillRoles(memory, text);
      fillOptional(memory, text);
    }
    fillImplicit(memory, text);
    const goals = typeAndLink(memory, text);
    const written = goals.map((goal) => {
      try {
        return { kind: goal.kind, sop: writeGoal(memory, goal) };
      } catch (error) {
        memory.stats.writeErrors = (memory.stats.writeErrors ?? 0) + 1;
        return { kind: goal.kind, sop: `@g1 semantic-goal.${goal.kind}`, error: error.message };
      }
    });
    for (const update of memory.updates ?? []) update();
    memory.updates = [];
    return written;
  }
};
function writtenInCapitals(text) {
  if (define_process_env_default.SOP_GOAL_CAPS === "off" || define_process_env_default.SOP_GOAL_GRAMMAR === "off") return false;
  const words = text.split(/\s+/u).slice(1).map((w) => w.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, "")).filter((t) => /^\p{L}[\p{L}'’-]{3,}$/u.test(t));
  if (words.length < 3) return false;
  if (words.filter((t) => /^\p{Lu}/u.test(t)).length < 0.8 * words.length) return false;
  return /\p{Ll}/u.test(text) ? "title" : "capitals";
}
function smallLetters(text) {
  return text.toLowerCase().replace(/(?<![\p{L}'’])i(?![\p{L}])/gu, "I");
}

// strategies/brainvss/index.mjs
init_define_process_env();
await init_portable_assets();

// portableLib/brainvss/worker.mjs
init_define_process_env();

// portableLib/brainvss/model/index.mjs
init_define_process_env();
init_stars();
init_segment();

// portableLib/brainvss/model/kinds.mjs
init_define_process_env();
init_math();
init_stars();
function attend(pi, t, cfg, pass) {
  const H = cfg.kind_attn, dk = cfg.kind_attn_dk, q = pi.map((row) => mix(row, t.KAq[pass])), k = pi.map((row) => mix(row, t.KAk[pass]));
  return q.map((qi, i) => {
    const parts2 = [];
    for (let h = 0; h < H; h++) {
      const logits = vector(k.length, (j) => {
        const d = j - i, abs = Math.abs(d);
        const bucket3 = abs <= 8 ? abs : Math.min(15, 9 + Math.floor(Math.log2(abs / 8) * 2));
        return dot(qi.subarray(h * dk, (h + 1) * dk), k[j].subarray(h * dk, (h + 1) * dk)) / Math.sqrt(dk) + t.KAr[pass][h][15 + Math.sign(d) * bucket3];
      });
      parts2.push(mix(softmax(logits), pi));
    }
    return mix(concat(...parts2), t.KAo[pass]);
  });
}
async function kinds(words, gaps, post, crole, t, cfg, wi, getStar) {
  const tokens = [...words, "</s>"], d = cfg.D;
  const W = await Promise.all(tokens.map((w) => wordStar(w, d, getStar)));
  const gapStars = await Promise.all(gaps.map((s) => s ? getStar("e1:gap:" + s, d) : zeros(2 * d)));
  const hv = tokens.map((_, i) => {
    const weights = zeros(t.Hs.length);
    for (const [id, v] of post?.[i] ?? []) weights[id] = halfRound(v);
    return mix(weights, t.Hs);
  });
  function window(i, term2, initial = zeros(2 * d)) {
    for (let j = 0; j < 7; j++) {
      const at2 = i + j - 3;
      if (at2 >= 0 && at2 < tokens.length) plusInto(initial, permute(term2(at2, j), t.rho[j]));
    }
    return unit(initial);
  }
  const lexr = tokens.map((w) => t.lexrow[wi.get(w)] ?? cfg.lex_rows);
  const logits = tokens.map((w, i) => {
    const x = permute(gapStars[i], t.rho[2]).map((v) => v * t.lamg[0]);
    if (i + 1 < gapStars.length) plusInto(x, permute(gapStars[i + 1], t.rho[4]), t.lamg[1]);
    const ctx = window(i, (p, j) => W[p].map((v, k) => v * t.lam[j] + hv[p][k] * t.lamh[j]), x);
    return add(add(scores(ctx, t.K, t.beta_k / d), mix(crole[i], t.TRC)), t.TK[t.kindrow[wi.get(w)] ?? cfg.kind_rows]);
  });
  let pi = logits.map((v) => softmax(v));
  for (let pass = 0; pass < cfg.kind_attn_passes; pass++) {
    const extra = attend(pi, t, cfg, pass);
    pi = logits.map((v, i) => softmax(plusInto(v, extra[i])));
  }
  const raw = pi.map((row) => mix(row, t.K));
  const kap = raw.map((row, i) => {
    const ctx = window(i, (p, j) => raw[p].map((v) => v * t.lam2[j]));
    return plusInto(row.slice(), mix(softmax(scores(ctx, t.K2, t.beta_k2 / d)), t.K2), t.g2);
  });
  return { pi, kap, W, lexr, ksw: kap.map((row) => product(t.T[4], row)), stepw: pi.map((row) => mix(row, t.thP)) };
}

// portableLib/brainvss/model/route.mjs
init_define_process_env();
init_math();
init_matrix();
var modelKernels = /* @__PURE__ */ new WeakMap();
function compileMemories(t) {
  const compile = matrixKernel(), ops = {};
  for (const name of ["A", "B", "Lm", "G1", "G2", "G3", "G4", "G5", "G6"]) ops[name] = { keys: compile(t[name + ".Q"]), values: compile(t[name + ".V"], true) };
  return ops;
}
function createScorer(t, cfg, z) {
  if (!modelKernels.has(t)) modelKernels.set(t, compileMemories(t));
  const kernels = modelKernels.get(t);
  const sqrt = Math.sqrt(cfg.D), zero2 = zeros(2 * cfg.D), zeroPi = zeros(t.KC.length), twConj = conjugate(t.T[4]);
  const bind2 = (...values) => values.reduce(product);
  const cache = /* @__PURE__ */ new Map();
  function memory(name, q, gate = false) {
    const bits = new Uint32Array(q.buffer, q.byteOffset, q.length);
    let hash = 0;
    for (let i = 0; i < bits.length; i += 61) hash = Math.imul(hash ^ bits[i], 16777619);
    const key = name + hash, hit = cache.get(key);
    if (hit) {
      let same = true;
      for (let i = 0; i < bits.length; i++) if (bits[i] !== hit.bits[i]) {
        same = false;
        break;
      }
      if (same) return hit.result;
    }
    const weights = softmax(kernels[name].keys(q).map((v2) => v2 * t[name + ".beta"] / sqrt));
    const v = kernels[name].values(weights);
    const result = gate ? v : unit(v);
    if (cache.size >= 2048) cache.delete(cache.keys().next().value);
    cache.set(key, { bits, result });
    return result;
  }
  function route(c) {
    const type = t.TX[c.xt], q = permute(c.ks, t.qperm), pos = z(c.dpos);
    const q1 = bind2(type, c.ko, q, pos), q2 = bind2(type, c.kprev, q, z(c.dprev));
    const beacon = add(t.b[c.xt], mix(softmax(scores(product(type, pos), t.QB, t.beta_b / sqrt)), t.VB));
    const drawings = [
      memory("A", q1),
      product(memory("B", q2), c.Rprev),
      polar(add(add(c.pathpre, mix(c.pis, t.thP)), mix(c.piYs, t.thPC))),
      c.claimed ? memory("Lm", q1) : zero2,
      mix(beacon.map((v, i) => v * Number(c.empty[i])), t.R)
    ];
    if (cfg.beacon_phase) drawings[4] = unit(drawings[4]);
    const weights = softmax(linear(concat(c.pis, c.piYs, oneHot(5, c.xt), oneHot(5, c.st)), t, "g"));
    const addr = mix(weights, drawings);
    if (c.wl0) {
      plusInto(addr, product(t.UL[0][c.xt], c.wl0));
      plusInto(addr, product(t.UL[1][c.xt], permute(c.wl1, t.rho[5])));
    }
    const logits = scores(unit(addr), t.R, t.beta / sqrt);
    if (c.lw0 !== void 0) {
      for (let i = 0; i < 9; i++) logits[i] += (c.lw0 <= cfg.lex_rows ? t.TL[0][c.lw0][i] : 0) + t.TL[1][c.lw1][i];
    }
    if (c.cr0) {
      const ev = add(mix(c.cr0, t.TRK[0]), mix(c.cr1, t.TRK[1]));
      for (let i = 0; i < 9; i++) logits[i] += ev[i];
    }
    return { drawings, lp: softmax(logits.map((v, i) => c.allowed[i] ? v : -1e9), true), q1, q2, q, type };
  }
  function summary(xt, op, last, child, empty, depth) {
    if (xt === 5) return zero2;
    const parts2 = [t.TX6[xt], op, last, child, unit(mix(empty, t.R))];
    let sum = zeros(zero2.length);
    for (let i = 0; i < parts2.length; i++) plusInto(sum, product(parts2[i], t.ROLE[i]));
    return product(unit(sum), t.DEPTH[depth]);
  }
  function votes(c, raw) {
    const features = [];
    for (const suffix of ["", "_H"]) {
      const xt = c["xt" + suffix];
      for (const st of [4, 0, 1, 3]) {
        const mask2 = xt === 5 ? [] : t.dom[xt].map((v, i) => v * (st === 4 ? t.wkey : t.comp[st])[i]);
        if (!mask2.some(Boolean)) {
          features.push(0, 0, 0, 0, 0, 0, 0);
          continue;
        }
        const record = { xt, st, allowed: mask2, claimed: 0, ks: product(t.T[st], raw), pis: c.pis, piYs: zeroPi };
        for (const k of ["ko", "kprev", "Rprev", "dpos", "dprev", "pathpre", "empty"]) record[k] = c[k + suffix];
        const { drawings, lp } = route(record), top = lp.slice().sort().reverse();
        features.push(top[0] / 5, Math.min(10, top[0] - top[1]) / 5);
        for (const drawing of drawings) {
          let max = -1;
          for (let j = 0; j < mask2.length; j++) if (mask2[j]) max = Math.max(max, dot(drawing, t.R[j]) / sqrt);
          features.push(max);
        }
      }
    }
    return linear(Float32Array.from(features), t, "gs");
  }
  function evaluate(c) {
    const { lp, q1, q2, q, type } = route(c);
    const clip = (v) => Math.min(12, Math.max(-12, v)) / 12;
    const input = concat(
      c.pis,
      c.piYs,
      c.picur,
      oneHot(5, c.xt),
      oneHot(5, c.st),
      c.empty,
      oneHot(4, Math.min(3, c.nheld)),
      oneHot(8, Math.min(7, c.rank)),
      [clip(c.dpos), clip(c.dprev)]
    );
    const gates = add(memory("G1", q1, true), memory("G2", q2, true));
    plusInto(gates, linear(input, t, "gl"));
    const raw = product(c.ks, twConj);
    if (c.gate) {
      const wire = summary(c.xt, c.ko, c.kprev, c.child_X, c.empty, 0);
      plusInto(wire, summary(c.xt_H, c.ko_H, c.kprev_H, c.child_H, c.empty_H, 1));
      plusInto(wire, summary(c.xt_A, c.ko_A, c.last_A, c.child_A, c.empty_A, 2));
      plusInto(gates, memory("G3", product(unit(wire), q), true));
      plusInto(gates, memory("G4", bind2(type, q, permute(c.kn1, t.rho[5])), true));
      plusInto(gates, memory("G5", bind2(type, q, permute(c.kn2, t.rho[6])), true));
      plusInto(gates, votes(c, raw));
      const sx = product(c.star_X, type);
      const stars2 = [sx, product(sx, q), bind2(c.star_H, t.TX6[c.xt_H], q), product(c.child_X, q)];
      plusInto(gates, vector(gates.length, (i) => stars2.reduce((s, v, j) => s + dot(v, t.SW[i][j]), 0) / sqrt));
    }
    if (c.coordrec) {
      const pair = bind2(c.isgather ? c.ks : c.lcks_X, permute(c.isgather ? c.kcur : raw, t.qperm), permute(c.kn1, t.rho[5]));
      plusInto(gates, memory("G6", pair, true));
    }
    return [lp, gates];
  }
  return (contexts) => {
    const rows2 = contexts.map(evaluate);
    return [rows2.map((x) => x[0]), rows2.map((x) => x[1])];
  };
}

// portableLib/brainvss/model/index.mjs
init_math();
async function openModel({ modelURL = new URL("./brainvss.zip", import.meta.url) } = {}) {
  const { meta, tables: t } = await loadTables(modelURL);
  registerMatrices(t);
  const cfg = meta.args, d = cfg.D, wi = new Map(meta.words.map((w, i) => [w, i]));
  return { name: "brainVSS c24", async prepare(words, gaps, post) {
    const atoms = gaps.map((g) => Array.from(g ?? "").slice(0, 3).join(""));
    const { heads, crole, hidden } = segmentChannel(words, atoms, t, meta.segment);
    const seeds = /* @__PURE__ */ new Map(), positions = /* @__PURE__ */ new Map();
    const getStar = (name, dim) => {
      if (!seeds.has(name)) seeds.set(name, seeded(name, dim));
      return seeds.get(name);
    };
    const token = await kinds(words, atoms, post, crole, t, cfg, wi, getStar);
    const z = (offset2) => {
      if (!positions.has(offset2)) positions.set(offset2, polar(t.phi_s.map((v) => v * offset2)));
      return positions.get(offset2);
    };
    function terms(members, offset2, fromOrigin) {
      const sum = zeros(2 * d);
      for (const [p, , key, star] of members)
        plusInto(sum, product(product(t.R[key], z(fromOrigin ? p - offset2 : offset2 - p)), star));
      return sum;
    }
    return {
      ...token,
      D: d,
      R: t.R,
      thT: t.thT,
      ones: vector(2 * d, (i) => 1 - i % 2),
      segmentHeads: heads,
      crole,
      hints: meta.hints && decodeHints(hidden, t, meta.hints),
      mwire: cfg.mwire,
      rp: cfg.rp,
      parity2: cfg.parity2,
      starread: true,
      lexRows: cfg.lex_rows,
      constKinds: t.KC.length,
      score: createScorer(t, cfg, z),
      star: (members, pos, count2) => product(z(pos), terms(members, 0, false)).map((v) => v / Math.sqrt(Math.max(1, count2))),
      wireKind({ members, origin: origin2, type }) {
        const rep = permute(unit(terms(members, origin2, true)), t.cperm);
        const pi = softmax(scores(rep, t.KC, t.beta_c / d));
        return [pi, product(t.T[type], mix(pi, t.KC)), mix(pi, t.thPC)];
      },
      form({ piY, cur, op, empty, type, holder }) {
        const x = concat(piY, token.pi[cur], token.pi[op], empty, oneHot(5, type), oneHot(30, holder));
        return softmax(linear(x, t, "fl").map((v, i) => t.fmask[type][i] ? v : -1e9), true);
      }
    };
  } };
}

// portableLib/brainvss/decode.mjs
init_define_process_env();
init_state();

// portableLib/brainvss/context.mjs
init_define_process_env();
var TYPES2 = ["nominal", "relation", "coordination", "clause", "M"];
var KEYS = [
  "head",
  "dependent",
  "marker",
  "negation",
  "conjunction",
  "verb",
  "auxiliary",
  "modifier",
  "discourse",
  "rel",
  "to",
  "conjunct",
  "subject",
  "complement",
  "ellipsis",
  "top",
  "aside"
];
var KI = Object.fromEntries(KEYS.map((key, index) => [key, index]));
var OPEN_TYPES = ["none", "nominal", "relation", "clause", "coordination"];
var FORMS = ["none", "ambiguous", "imperative", "declarative", "interrogative", "fragment", "nonfinite"];
var DOM = {
  nominal: ["head", "dependent", "rel"],
  relation: ["marker", "negation", "to"],
  coordination: ["conjunction", "conjunct", "rel"],
  clause: ["verb", "auxiliary", "negation", "modifier", "discourse", "subject", "complement", "rel", "ellipsis", "conjunct", "to"],
  M: ["top"]
};
var REF_TYPES = {
  subject: ["nominal", "coordination"],
  complement: ["nominal", "coordination"],
  to: ["clause", "nominal", "coordination"],
  conjunct: ["clause", "nominal", "relation"],
  ellipsis: ["clause"],
  rel: ["relation", "coordination"],
  top: TYPES2.slice(0, 4)
};
var POINT_KEYS = ["ellipsis", "conjunct", "subject", "to"];
var SINGLE_REFS = /* @__PURE__ */ new Set(["subject", "ellipsis", "to"]);
function subtreeStart(state, h) {
  const value = state.node(h);
  return Math.min(1e9, ...value.words.map(([position]) => position), ...value.children.map((child) => subtreeStart(state, child)));
}
function structuralMembers(state, h) {
  const value = state.node(h);
  return [
    ...value.words.map(([p, key]) => [p, 0, KI[key], p]),
    ...value.children.map((child) => [subtreeStart(state, child), 1, KI[state.node(child).key], child])
  ].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}
function holderCode(state, h) {
  const value = state.node(h);
  let last = Math.max(-1, ...value.words.map(([position]) => position));
  let type = last === -1 ? 5 : 4;
  for (const child of value.children) {
    const item = state.node(child);
    const position = Math.min(Infinity, ...item.words.map(([p]) => p));
    if (position >= last && position !== Infinity) {
      last = position;
      type = TYPES2.indexOf(item.t);
    }
  }
  return TYPES2.indexOf(value.t) * 6 + type;
}
function filledRefs(state, h) {
  return state.node(h).children.map((child) => state.node(child).key);
}
function conjunctOK(state, h, candidate) {
  const value = state.node(h);
  if (value.t !== "coordination") return true;
  const first2 = value.children.find((child) => state.node(child).key === "conjunct") ?? value.refs.find(([key]) => key === "conjunct")?.[1];
  return first2 === void 0 || state.node(first2).t === state.node(candidate).t;
}
function gatherCandidates(state) {
  return state.gatherCands().filter(([, depth]) => depth === 0).map(([h]) => h).sort((a, b) => subtreeStart(state, b) - subtreeStart(state, a));
}
function reopenCandidates(state) {
  return state.closedReachable().filter(([, depth]) => depth === 0).map(([h]) => h).sort((a, b) => b - a).slice(0, 12);
}
function pointCandidates(state, key) {
  return state.pointCands().map(([h]) => h).filter((h) => {
    const value = state.node(h);
    return REF_TYPES[key].includes(value.t) && (key !== "ellipsis" || value.words.some(([, slot]) => slot === "verb"));
  }).sort((a, b) => b - a).slice(0, 12);
}
function closeGate(state, openCount, parity2) {
  const { h, held } = state.top(), value = state.node(h);
  if (h === "M" || held.length || !(value.words.length || value.children.length)) return null;
  const keys2 = [...filledRefs(state, h), ...value.refs.map(([key]) => key)].filter((key) => SINGLE_REFS.has(key));
  const duplicates = keys2.filter((key, index) => keys2.indexOf(key) !== index);
  const atEnd = state.p >= state.n;
  if (duplicates.length && (atEnd || value.t !== "relation" || duplicates.some((key) => key !== "to"))) return null;
  let canClose;
  if (value.t === "nominal") canClose = value.words.some(([, key]) => key === "head");
  else if (value.t === "relation") canClose = keys2.includes("to") && filledRefs(state, h).includes("to");
  else if (value.t === "coordination") {
    const conjuncts = value.children.map((child) => state.node(child)).filter((child) => child.key === "conjunct");
    canClose = conjuncts.length >= 2 && conjuncts.every((child) => child.t === conjuncts[0].t);
  } else canClose = true;
  if (!atEnd) return canClose ? "gate" : null;
  if (parity2 && openCount < 3 && gatherCandidates(state).length && canClose) return "gate";
  return "forced";
}
function endAsksOpen(state, openCount) {
  const { h, held } = state.top();
  return h !== "M" || held.length > 0 || openCount < 3 && state.M.children.length > 0;
}
function legalOpen(state, openCount, rp, canReopen, parity2) {
  const { h, held } = state.top(), atEnd = state.p >= state.n;
  let allowed = [true, true, true, true, true];
  if (h === "M" && !atEnd || atEnd && held.length) allowed[0] = false;
  if (atEnd && !held.length) {
    if (h === "M") allowed = [allowed[0], false, false, false, allowed[4]];
    else allowed = [!parity2 && allowed[0], false, false, false, parity2];
  }
  if (!gatherCandidates(state).length) allowed[4] = false;
  if (rp) allowed.push(canReopen && !atEnd);
  if (openCount >= 3) allowed.fill(false, 1);
  if (!allowed.some(Boolean)) allowed[0] = true;
  return allowed;
}
function placeOK(state, h, key) {
  const words = state.node(h).words;
  const last = words.findLast(([, slot]) => slot === key);
  return !last || last[0] === state.p - 1 && words.at(-1)[0] === state.p - 1;
}
function mask(keys2, predicate = () => true) {
  return KEYS.map((key, i) => keys2.includes(key) && predicate(key, i));
}
var multiply = (a, b) => {
  const out = new Float32Array(a.length);
  for (let i = 0; i < a.length; i += 2) {
    out[i] = a[i] * b[i] - a[i + 1] * b[i + 1];
    out[i + 1] = a[i] * b[i + 1] + a[i + 1] * b[i];
  }
  return out;
};
function origin(state, h) {
  if (h === "M") return 0;
  const first2 = subtreeStart(state, h);
  return first2 === 1e9 ? state.p : first2;
}
var starIds = /* @__PURE__ */ new WeakMap();
var nextStarId = 1;
function starId(star) {
  if (!starIds.has(star)) starIds.set(star, nextStarId++);
  return starIds.get(star);
}
var membersKey = (members) => members.map(([position, , key, star]) => [position, key, starId(star)]);
function viewKey(message, hyp, h, members) {
  if (h === null) return null;
  const { state } = hyp, value = state.node(h);
  return [
    value.t,
    h === "M" ? null : state.opener(value),
    origin(state, h),
    membersKey(members ?? (h !== "M" || message.mwire ? modelMembers(message, hyp, h) : []))
  ];
}
function modelMembers(message, hyp, h) {
  return structuralMembers(hyp.state, h).map(([p, child, key, value]) => child ? [p, child, key, hyp.kinds.get(value)[1], hyp.kinds.get(value)[2]] : [p, child, key, message.ksw[value], message.stepw[value]]);
}
function view(message, hyp, h, position, givenMembers) {
  const { state } = hyp;
  const { ones, thT, R, kap, mwire } = message;
  const type = h === null ? "M" : state.node(h).t;
  const xt = h === null ? 5 : TYPES2.indexOf(type);
  const members = givenMembers ?? (h !== null && (h !== "M" || mwire) ? modelMembers(message, hyp, h) : []);
  const last = members.at(-1);
  const lastChild = members.findLast((row) => row[1]);
  const path = Float32Array.from(thT[Math.min(4, xt)], (phase, i) => {
    let sum = 0;
    for (const row of members) sum += row[4][i];
    return phase + Math.fround(sum);
  });
  return {
    ...message.starread && { star: message.star(members.filter((row) => DOM[type].includes(KEYS[row[2]])), position, members.length) },
    xt,
    ko: h === null || h === "M" ? ones : kap[state.opener(state.node(h))],
    last: last?.[3] ?? ones,
    Rprev: last ? R[last[2]] : ones,
    dprev: last ? position - last[0] : 0,
    dpos: h === null ? 0 : position - origin(state, h),
    pathpre: path,
    empty: mask(h === null ? [] : DOM[type], (_, i) => !members.some((row) => row[2] === i)),
    child: lastChild ? multiply(lastChild[3], R[lastChild[2]]) : ones,
    lcks: lastChild?.[3] ?? ones
  };
}
function context(message, hyp, h, token, kind, rank2 = 0) {
  const { state } = hyp;
  const { W, pi, kap, ksw, lexr, crole, ones, mwire } = message;
  const [source, index] = token, word = source === "w";
  const position = word ? index : subtreeStart(state, index);
  const cur = Math.min(state.p, state.n), next = word ? Math.min(index + 1, state.n) : cur;
  const type = state.node(h).t, st = word ? 4 : TYPES2.indexOf(state.node(index).t);
  const members = h !== "M" || mwire ? modelMembers(message, hyp, h) : [];
  const x = view(message, hyp, h, position, members);
  const where = state.stack.findIndex((item) => item.h === h);
  const holderId = state.stack[where - 1]?.h ?? null, ancestorId = state.stack[where - 2]?.h ?? null;
  const holderMembers = holderId === null || holderId === "M" && !mwire ? [] : modelMembers(message, hyp, holderId);
  const ancestorMembers = ancestorId === null || ancestorId === "M" && !mwire ? [] : modelMembers(message, hyp, ancestorId);
  const holder = view(message, hyp, holderId, position, holderMembers);
  const ancestor = view(message, hyp, ancestorId, position, ancestorMembers);
  const childRecord = ["CHILD", "CLAIM", "CONJ"].includes(kind);
  const allowed = mask(DOM[type], (key, i) => childRecord ? REF_TYPES[key]?.includes(TYPES2[Math.min(st, 3)]) : i < 9);
  allowed[KI.aside] = kind === "CHILD" || kind === "CLAIM";
  const gate = ["PLACE", "REOPEN", "POINT", "POINTC"].includes(kind);
  const nheld = Math.min(3, state.heldItems().length);
  return {
    memoKey: JSON.stringify([
      kind,
      rank2,
      st,
      position,
      cur,
      nheld,
      word ? index : starId(hyp.kinds.get(index)[1]),
      viewKey(message, hyp, h, members),
      viewKey(message, hyp, holderId, holderMembers),
      viewKey(message, hyp, ancestorId, ancestorMembers)
    ]),
    ks: word ? ksw[index] : hyp.kinds.get(index)[1],
    pis: word ? pi[index] : new Float32Array(pi[0].length),
    piYs: word ? new Float32Array(message.constKinds) : hyp.kinds.get(index)[0],
    st,
    xt: x.xt,
    ko: x.ko,
    kprev: x.last,
    Rprev: x.Rprev,
    dpos: kind === "CLAIM" ? position - state.p : x.dpos,
    dprev: x.dprev,
    pathpre: x.pathpre,
    empty: x.empty,
    claimed: Number(kind === "CLAIM"),
    picur: pi[cur],
    nheld,
    rank: rank2,
    allowed,
    ...W && { wl0: word ? W[index] : new Float32Array(ones.length), wl1: W[next] },
    ...lexr && { lw0: word ? lexr[index] : message.lexRows + 1, lw1: lexr[next] },
    ...crole && { cr0: word ? crole[index] : new Float32Array(crole[0].length), cr1: crole[next] },
    ...message.starread && { star_X: x.star, star_H: holder.star },
    child_X: x.child,
    xt_H: holder.xt,
    ko_H: holder.ko,
    empty_H: holder.empty,
    child_H: holder.child,
    kprev_H: holder.last,
    Rprev_H: holder.Rprev,
    dprev_H: holder.dprev,
    dpos_H: holder.dpos,
    pathpre_H: holder.pathpre,
    xt_A: ancestor.xt,
    ko_A: ancestor.ko,
    empty_A: ancestor.empty,
    child_A: ancestor.child,
    last_A: ancestor.last,
    kn1: kap[Math.min(cur + 1, state.n)],
    kn2: kap[Math.min(cur + 2, state.n)],
    gate,
    lcks_X: x.lcks,
    kcur: kap[cur],
    isgather: kind === "GATHER",
    coordrec: gate || kind === "GATHER"
  };
}

// portableLib/brainvss/decode.mjs
var MASKED = -1e9;
var valid = (score) => score > -1e8;
var logSigmoid = (x) => -Math.max(0, -x) - Math.log1p(Math.exp(-Math.abs(x)));
var order = (values) => Array.from(values, (_, i) => i).sort((a, b) => values[b] - values[a]);
function logSoftmax(values) {
  const max = Math.max(...values);
  const norm = Math.log(values.reduce((sum, value) => sum + Math.exp(value - max), 0));
  return values.map((value) => value - max - norm);
}
function start(words, gaps) {
  return {
    state: new State(words, gaps),
    logp: 0,
    openCount: 0,
    moves: [],
    openIndices: /* @__PURE__ */ new Map(),
    kinds: /* @__PURE__ */ new Map(),
    reopened: /* @__PURE__ */ new Set(),
    done: false
  };
}
function clone(hyp) {
  return {
    ...hyp,
    state: hyp.state.clone(),
    moves: [...hyp.moves],
    openIndices: new Map(hyp.openIndices),
    kinds: new Map(hyp.kinds),
    reopened: new Set(hyp.reopened)
  };
}
function apply(hyp, move) {
  hyp.state.apply(move);
  hyp.moves.push(move);
}
function normalize2(moves) {
  const result = moves.map((move) => {
    const { op, t, h, gather, key, atoms, item, chain, target } = move;
    switch (op) {
      case "open":
        return [op, t, h];
      case "coord":
        return [op, h, [...gather].sort((a, b) => a - b)];
      case "place":
        return [op, key];
      case "close":
        return [op, [...atoms].sort()];
      case "claim":
        return [op, item, key];
      case "reopen":
        return [op, chain];
      case "point":
        return [op, key, target];
      default:
        return [op];
    }
  });
  for (let i = 0; i < result.length; ) {
    let end = i;
    while (result[end]?.[0] === "claim") end++;
    if (end > i + 1) result.splice(i, end - i, ...result.slice(i, end).sort((a, b) => a[1] - b[1] || a[2].localeCompare(b[2])));
    i = Math.max(i + 1, end);
  }
  return JSON.stringify(result);
}
function signature(state) {
  const spans = /* @__PURE__ */ new Map();
  function span(h) {
    if (!spans.has(h)) {
      const value = state.node(h);
      spans.set(h, [.../* @__PURE__ */ new Set([...value.words.map(([p]) => p), ...value.children.flatMap(span)])].sort((a, b) => a - b));
    }
    return spans.get(h);
  }
  const rows2 = [...state.nodes].map(([h, value]) => JSON.stringify([
    value.t,
    value.words,
    value.key,
    value.atoms,
    span(h),
    value.parent === "M" || value.parent === null ? null : span(value.parent)
  ]));
  return [...new Set(rows2)].sort().join("\n");
}
var messageCaches = /* @__PURE__ */ new WeakMap();
var Decoder = class {
  constructor(message, { branch, beam, oracle, branchAtoms = false, endGather = false }) {
    this.message = message;
    this.beam = beam;
    this.branch = branch;
    this.branchAtoms = branchAtoms;
    this.endGather = endGather;
    this.oracle = oracle;
    if (!messageCaches.has(message)) messageCaches.set(message, { scores: /* @__PURE__ */ new Map(), kinds: /* @__PURE__ */ new Map() });
    this.cache = messageCaches.get(message);
  }
  oracleNext(hyp) {
    return this.oracle?.[hyp.moves.length];
  }
  followsOracle(hyp) {
    return !this.oracle || normalize2(hyp.moves) === normalize2(this.oracle.slice(0, hyp.moves.length));
  }
  *close(hyp, branchKeys) {
    const { message, branch, branchAtoms } = this;
    const { state } = hyp, h = state.top().h, value = state.node(h), type = TYPES2.indexOf(value.t);
    const members = modelMembers(message, hyp, h);
    const origin2 = subtreeStart(state, h);
    const key = JSON.stringify([type, membersKey(members)]);
    if (!this.cache.kinds.has(key)) this.cache.kinds.set(key, message.wireKind({ members, origin: origin2, type }));
    const kind = this.cache.kinds.get(key);
    hyp.kinds.set(h, kind);
    const below = state.stack.at(-2).h, next = this.oracleNext(hyp);
    let atomsOptions = [[[], 0]];
    if (value.t === "clause" || value.t === "relation") {
      const empty = KEYS.map((key2, i) => DOM[value.t].includes(key2) && !members.some((row2) => row2[2] === i));
      const scores3 = message.form({
        piY: kind[0],
        cur: Math.min(state.p, state.n),
        op: state.opener(value),
        empty,
        type,
        holder: holderCode(state, below)
      });
      const verb = value.words.some(([, key2]) => key2 === "verb");
      const forms2 = value.t === "clause" ? [2, 3, 4, 5, 6].filter((i) => FORMS[i] === "fragment" !== verb) : [0, 1];
      forms2.sort((a, b) => scores3[b] - scores3[a]);
      const requested = next?.op === "close" ? value.t === "clause" ? FORMS.indexOf(next.atoms.find(([k]) => k === "form")?.[1]) : Number(next.atoms.some(([k]) => k === "attachment")) : -1;
      const selected = forms2.includes(requested) ? [requested] : forms2.slice(0, branchAtoms ? 2 : 1).filter((i, j) => !j || scores3[i] > scores3[forms2[0]] - branch);
      atomsOptions = selected.map((i) => [value.t === "clause" ? [["form", FORMS[i]]] : i === 1 ? [["attachment", "ambiguous"]] : [], scores3[i]]);
    }
    if (hyp.reopened.has(h)) {
      return atomsOptions.map(([atoms, score]) => {
        const successor = clone(hyp);
        apply(successor, { op: "close", atoms });
        successor.logp += score;
        return successor;
      });
    }
    const [[row]] = yield [context(message, hyp, below, ["c", h], "CHILD")];
    const scores2 = [...row];
    if (below !== "M") {
      if (!message.parity2) {
        for (const key2 of filledRefs(state, below)) if (SINGLE_REFS.has(key2)) scores2[KI[key2]] = MASKED;
      }
      if (!conjunctOK(state, below, h)) scores2[KI.conjunct] = MASKED;
    }
    let choices = order(scores2).slice(0, branchKeys ? 2 : 1);
    if (this.oracle) {
      const expected = this.oracle[hyp.openIndices.get(h)]?.at;
      choices = [expected === "held" ? KI.aside : KI[expected]].filter((i) => valid(scores2[i]));
      if (next?.op === "close") {
        const exactly = atomsOptions.filter(([atoms]) => JSON.stringify([...atoms].sort()) === JSON.stringify([...next.atoms].sort()));
        if (exactly.length) atomsOptions = exactly;
      }
    }
    function closeAt(key2, atoms, score) {
      const successor = clone(hyp);
      const at2 = key2 === KI.aside ? "held" : KEYS[key2], index = successor.openIndices.get(h);
      successor.state.top().at = at2;
      successor.moves[index] = { ...successor.moves[index], at: at2 };
      apply(successor, { op: "close", atoms });
      successor.logp += score;
      return successor;
    }
    const result = choices.filter((i, j) => valid(scores2[i]) && (!j || scores2[i] >= scores2[choices[0]] - branch)).flatMap((i) => atomsOptions.map(([atoms, score]) => closeAt(i, atoms, score + scores2[i])));
    return result.length ? result : [closeAt(KI.aside, atomsOptions[0][0], 0)];
  }
  *open(hyp, type, forceClaim, alternate) {
    const { message, branchAtoms, branch } = this;
    const successor = clone(hyp), { state } = successor, top = state.top().h;
    const h = state.nodes.size;
    const second = [];
    let move = { op: "open", t: type, h, at: "top" };
    if (type === "coordination") {
      const candidates = gatherCandidates(state);
      const [, gates] = yield candidates.map((id, i) => context(message, successor, top, ["c", id], "GATHER", Math.min(i, 7)));
      const scores2 = gates.map((row) => row[6]);
      let picks = candidates.filter((_, i) => scores2[i] > 0);
      if (!picks.length) picks = [candidates[order(scores2)[0]]];
      const best = picks.reduce((a, b) => scores2[candidates.indexOf(a)] >= scores2[candidates.indexOf(b)] ? a : b);
      picks = picks.filter((id) => state.node(id).t === state.node(best).t);
      if (this.endGather && state.p >= state.n) {
        const children = state.node(top).children;
        for (const key of filledRefs(state, top)) {
          if (!SINGLE_REFS.has(key)) continue;
          const repeat = children.filter((id) => state.node(id).key === key);
          if (repeat.length > 1 && repeat.every((id) => candidates.includes(id) && state.node(id).t === state.node(repeat[0]).t)) {
            picks = candidates.filter((id) => repeat.includes(id) || picks.includes(id) && state.node(id).t === state.node(repeat[0]).t);
            break;
          }
        }
      }
      const next = this.oracleNext(successor);
      if (next) {
        if (next.op !== "coord" || next.gather.some((id) => !candidates.includes(id))) return [];
        picks = [...next.gather];
      }
      if (alternate?.[0] === "gather") {
        const id = candidates[alternate[1]];
        picks = picks.includes(id) ? picks.filter((candidate) => candidate !== id) : [...picks, id];
        if (!picks.length) return [];
      } else if (!alternate && branchAtoms && candidates.length > 1) {
        const i = order(scores2.map((value) => -Math.abs(value)))[0];
        second.push([Math.abs(scores2[i]), "gather", i]);
      }
      successor.logp += scores2.reduce((sum, score, i) => sum + logSigmoid(picks.includes(candidates[i]) ? score : -score), 0);
      move = { op: "coord", h, at: "top", gather: picks.sort((a, b) => subtreeStart(state, a) - subtreeStart(state, b)) };
    }
    successor.openIndices.set(h, successor.moves.length);
    apply(successor, move);
    const held = state.heldItems().filter(([, depth]) => depth > 0).map(([id]) => id);
    if (held.length) {
      const [rows2] = yield held.map((id) => context(message, successor, h, ["c", id], "CLAIM"));
      const selected = /* @__PURE__ */ new Map(), used = /* @__PURE__ */ new Set();
      for (const i of order(rows2.map((row) => Math.max(...row)))) {
        const scores2 = [...rows2[i]];
        if (!conjunctOK(state, h, held[i])) scores2[KI.conjunct] = MASKED;
        if (!message.parity2) {
          for (const key2 of used) if (SINGLE_REFS.has(key2)) scores2[KI[key2]] = MASKED;
        }
        const [best, rival] = order(scores2);
        let key = best;
        if (this.oracle) {
          let requested;
          for (const claim of this.oracle.slice(successor.moves.length)) {
            if (claim.op !== "claim") break;
            if (claim.item === held[i]) requested = claim.key;
          }
          key = KI[requested] ?? KI.aside;
          if (!valid(scores2[key])) return [];
        }
        if (alternate?.[0] === "claim" && alternate[1] === i) key = alternate[2];
        else if (!alternate && branchAtoms && valid(scores2[rival])) second.push([scores2[best] - scores2[rival], "claim", i, rival]);
        selected.set(i, key);
        used.add(KEYS[key]);
        successor.logp += scores2[key];
      }
      if (forceClaim && [...selected.values()].every((key) => key === KI.aside)) {
        const i = order(held.map((id) => subtreeStart(state, id)))[0];
        const scores2 = [...rows2[i]];
        scores2[KI.aside] = MASKED;
        const key = order(scores2)[0];
        if (valid(scores2[key])) selected.set(i, key);
      }
      for (const [i, key] of [...selected].sort((a, b) => subtreeStart(state, held[a[0]]) - subtreeStart(state, held[b[0]]))) {
        if (key !== KI.aside) apply(successor, { op: "claim", item: held[i], key: KEYS[key] });
      }
    }
    if (message.rp) yield* this.point(successor, h);
    successor.openCount++;
    const result = [successor];
    second.sort((a, b) => a[0] - b[0]);
    if (second[0]?.[0] < branch) {
      try {
        result.push(...yield* this.open(hyp, type, forceClaim, second[0].slice(1)));
      } catch {
      }
    }
    return result;
  }
  *point(hyp, h) {
    const { message } = this, { state } = hyp, value = state.node(h);
    const token = ["w", Math.min(state.p, state.n)];
    const [, [gates]] = yield [context(message, hyp, h, token, "POINT")];
    const filled = /* @__PURE__ */ new Set([...filledRefs(state, h), ...value.refs.map(([key]) => key)]);
    const candidates = POINT_KEYS.map((key) => DOM[value.t].includes(key) && !(SINGLE_REFS.has(key) && filled.has(key)) ? pointCandidates(state, key).filter((id) => key !== "conjunct" || conjunctOK(state, h, id)) : []);
    const scores2 = logSoftmax([0, ...candidates.map((list2, i2) => list2.length ? gates[9 + i2] : MASKED)]);
    const next = this.oracleNext(hyp);
    const requested = next?.op === "point" ? 1 + POINT_KEYS.indexOf(next.key) : 0;
    const i = this.oracle && valid(scores2[requested]) ? requested : order(scores2)[0];
    hyp.logp += scores2[i];
    if (i === 0) return;
    const list = candidates[i - 1];
    const [, rows2] = yield list.map((id, rank2) => context(message, hyp, id, token, "POINTC", Math.min(rank2, 7)));
    const choices = logSoftmax(rows2.map((row) => row[13]));
    const expected = next?.op === "point" ? list.indexOf(next.target) : -1;
    const selected = expected >= 0 ? expected : order(choices)[0];
    apply(hyp, { op: "point", key: POINT_KEYS[i - 1], target: list[selected] });
    hyp.logp += choices[selected];
  }
  *reopen(hyp) {
    const { message, branch } = this, { state } = hyp;
    const candidates = reopenCandidates(state);
    const [, rows2] = yield candidates.map((h, rank2) => context(message, hyp, h, ["w", state.p], "REOPEN", Math.min(rank2, 7)));
    const scores2 = logSoftmax(rows2.map((row) => row[8])), next = this.oracleNext(hyp);
    const choices = this.oracle ? [next?.op === "reopen" ? candidates.indexOf(next.chain.at(-1)) : -1].filter((i) => i >= 0) : order(scores2).slice(0, 2);
    const result = [];
    for (const [j, i] of choices.entries()) {
      if (j && scores2[i] < scores2[choices[0]] - branch) break;
      const successor = clone(hyp), chain = successor.state.chainTo(candidates[i]);
      if (!chain) continue;
      apply(successor, { op: "reopen", chain });
      for (const id of chain) successor.reopened.add(id);
      successor.logp += scores2[i];
      successor.openCount++;
      result.push(successor);
    }
    return result;
  }
  *step(initial) {
    const { message, beam, branch } = this;
    const result = [], todo = [[initial, true]];
    for (let count2 = 0; todo.length && count2 < 200; count2++) {
      const [hyp, canAskClose] = todo.pop();
      if (!this.followsOracle(hyp)) continue;
      const { state } = hyp, { h, held } = state.top(), atEnd = state.p >= state.n;
      const token = ["w", Math.min(state.p, state.n)];
      if (canAskClose) {
        const close = closeGate(state, hyp.openCount, message.parity2);
        if (close === "forced") {
          const successors = yield* this.close(hyp, false);
          todo.push(...successors.map((value) => [value, true]));
          continue;
        }
        if (atEnd && close === null) {
          if (endAsksOpen(state, hyp.openCount)) todo.push([hyp, false]);
          else {
            hyp.done = true;
            result.push(hyp);
          }
          continue;
        }
        if (close === "gate") {
          const [, [gates2]] = yield [context(message, hyp, h, token, "PLACE")];
          const closeScore = logSigmoid(gates2[0]), stayScore = logSigmoid(-gates2[0]);
          if (closeScore > stayScore - branch) {
            const closed = clone(hyp);
            closed.logp += closeScore;
            const successors = yield* this.close(closed, true);
            todo.push(...successors.map((value) => [value, true]));
          }
          if (stayScore > closeScore - branch) {
            const stay = clone(hyp);
            stay.logp += stayScore;
            todo.push([stay, false]);
          }
          continue;
        }
        todo.push([hyp, false]);
        continue;
      }
      const [[keys2], [gates]] = yield [context(message, hyp, h, token, "PLACE")];
      const legal = legalOpen(
        state,
        hyp.openCount,
        message.rp,
        hyp.moves.at(-1)?.op !== "reopen" && reopenCandidates(state).length > 0,
        message.parity2
      );
      const scores2 = logSoftmax([gates[1], gates[2], gates[3], gates[4], gates[5], gates[7]].slice(0, legal.length).map((score, i) => legal[i] ? score : MASKED));
      const next = this.oracleNext(hyp);
      const forced = this.oracle ? next ? next.op === "open" ? OPEN_TYPES.indexOf(next.t) : { place: 0, coord: 4, reopen: 5 }[next.op] ?? -1 : atEnd ? 0 : null : null;
      const choices = order(scores2);
      for (const i of choices) {
        if (forced !== null && i !== forced) continue;
        if (!valid(scores2[i]) || forced === null && scores2[i] < scores2[choices[0]] - branch) break;
        if (i === 0) {
          if (atEnd) {
            if (h === "M" && !held.length) {
              const done = clone(hyp);
              done.logp += scores2[i];
              done.done = true;
              result.push(done);
            }
            continue;
          }
          const placement = [...keys2];
          for (const key of ["verb", "head"]) if (!placeOK(state, h, key)) placement[KI[key]] = MASKED;
          const picks = this.oracle ? next?.op === "place" ? [KI[next.key]] : [] : order(placement).slice(0, 2);
          for (const [j, key] of picks.entries()) {
            if (!valid(placement[key]) || j && placement[key] < placement[picks[0]] - branch) continue;
            const successor = clone(hyp);
            successor.logp += scores2[i] + placement[key];
            apply(successor, { op: "place", key: KEYS[key] });
            successor.openCount = 0;
            result.push(successor);
          }
        } else {
          const successor = clone(hyp);
          successor.logp += scores2[i];
          const alternatives = i === 5 ? yield* this.reopen(successor) : yield* this.open(successor, OPEN_TYPES[i], atEnd);
          todo.push(...alternatives.map((value) => [value, i !== 5]));
        }
      }
      if (todo.length > 4 * beam) {
        todo.sort((a, b) => a[0].logp - b[0].logp);
        todo.splice(0, todo.length - 4 * beam);
      }
    }
    return this.oracle ? result.filter((hyp) => this.followsOracle(hyp)) : result;
  }
  async read(words, gaps) {
    let beam = [start(words, gaps)];
    for (let i = 0; i <= words.length; i++) {
      const work = beam.map((hyp) => hyp.done ? null : this.step(hyp));
      let tasks = work.map((generator, j) => generator ? generator.next() : { done: true, value: [beam[j]] });
      while (tasks.some((task) => !task.done)) {
        const inputs = tasks.flatMap((task) => task.done ? [] : task.value);
        const fresh = /* @__PURE__ */ new Map();
        for (const input of inputs) if (!this.cache.scores.has(input.memoKey)) fresh.set(input.memoKey, input);
        if (fresh.size) {
          const [keys2, gates] = this.message.score([...fresh.values()]);
          let index = 0;
          for (const key of fresh.keys()) {
            this.cache.scores.set(key, [keys2[index], gates[index]]);
            index++;
          }
        }
        const scores2 = inputs.map((input) => this.cache.scores.get(input.memoKey));
        let offset2 = 0;
        tasks = tasks.map((task, j) => {
          if (task.done) return task;
          const end = offset2 + task.value.length;
          const part = scores2.slice(offset2, end);
          const result = work[j].next([part.map((pair) => pair[0]), part.map((pair) => pair[1])]);
          offset2 = end;
          return result;
        });
      }
      const next = tasks.flatMap((task) => task.value);
      if (!next.length) break;
      beam = next.sort((a, b) => b.logp - a.logp).slice(0, this.beam);
      if (beam.every((hyp) => hyp.done)) break;
    }
    const finished = beam.filter((hyp) => hyp.done && hyp.state.done() && (!this.oracle || hyp.moves.length === this.oracle.length && this.followsOracle(hyp)));
    if (!finished.length) throw Error("no finished reading");
    const seen = /* @__PURE__ */ new Set();
    return finished.flatMap((hyp) => {
      const id = signature(hyp.state);
      if (seen.has(id)) return [];
      seen.add(id);
      return [{ moves: hyp.moves, logp: Math.round(hyp.logp * 1e3) / 1e3 }];
    });
  }
};

// portableLib/brainvss/selector.mjs
init_define_process_env();
init_stars();
await init_portable_assets();
var permutation = JSON.parse(asset("brainvss/selector-permutation"));
var TAGS = [
  "clause.verb.declarative",
  "clause.verb.imperative",
  "clause.verb.interrogative",
  "clause.verb.nonfinite",
  "clause.verb.fragment",
  "clause.auxiliary",
  "clause.negation",
  "clause.modifier",
  "clause.discourse",
  "nominal.head",
  "nominal.dependent",
  "relation.marker",
  "relation.negation",
  "coordination.conjunction"
];
var tagIndex = new Map(TAGS.map((tag, index) => [tag, index]));
function normalized(rows2) {
  return rows2.map((row) => {
    const max = Math.max(...row);
    const norm = Math.log(row.reduce((sum, x) => sum + Math.exp(x - max), 0));
    return Float32Array.from(row, (x) => x - max - norm);
  });
}
function segmentScores(heads, labels2) {
  const headsByName = heads && Object.fromEntries(["tag", "start", "np", "slot", "tf", "tt"].map((name) => [name, normalized(heads[name])]));
  return labels2.map((labels3) => {
    const scores2 = { segTag: 0, segStart: 0, segNp: 0, segSlot: 0, segTie: 0, segOk: 0 };
    if (!headsByName || !labels3) return scores2;
    const { tag, start: start2, np, slot, tf, tt } = headsByName;
    const n = tag.length;
    scores2.segOk = 1;
    for (let i = 0; i < Math.min(n, labels3.tags.length); i++) {
      scores2.segTag += tag[i][tagIndex.get(labels3.tags[i])];
      scores2.segStart += start2[i][labels3.starts[i]];
      scores2.segNp += np[i][labels3.np[i]];
      if (labels3.slot[i] >= 0) scores2.segSlot += slot[i][labels3.slot[i]];
      if (labels3.tf[i] >= 0 && labels3.tf[i] < n) scores2.segTie += tf[i][labels3.tf[i]];
      if (labels3.tt[i] >= 0 && labels3.tt[i] < n) scores2.segTie += tt[i][labels3.tt[i]];
    }
    return scores2;
  });
}
var D = permutation.length;
var size = D * 2;
var keys = [
  "head",
  "dependent",
  "marker",
  "negation",
  "conjunction",
  "verb",
  "auxiliary",
  "modifier",
  "discourse",
  "rel",
  "to",
  "conjunct",
  "subject",
  "complement",
  "ellipsis",
  "top",
  "att"
];
var types = [
  "nominal",
  "relation",
  "coordination",
  "clause.imperative",
  "clause.declarative",
  "clause.interrogative",
  "clause.fragment",
  "clause.nonfinite",
  "word"
];
var fixed;
async function stars() {
  const values = await Promise.all([
    ...keys.map((key) => seeded("sop-stars-v1:key:" + key, D)),
    ...types.map((type) => seeded("sop-stars-v1:type:" + type, D)),
    seeded("sop-stars-v1:value:ambiguous", D),
    seeded("sop-stars-v1:position", D)
  ]);
  const positions = values.at(-1);
  const phase = Float32Array.from(permutation, (_, i) => Math.atan2(positions[i * 2 + 1], positions[i * 2]));
  return {
    keys: Object.fromEntries(keys.map((key, i) => [key, values[i]])),
    types: Object.fromEntries(types.map((type, i) => [type, values[keys.length + i]])),
    ambiguous: values.at(-2),
    phase
  };
}
function condense(vector2) {
  const result = new Float32Array(size);
  for (let i = 0; i < D; i++) {
    const source = 2 * permutation[i];
    const re = vector2[source], im = vector2[source + 1], mag = Math.hypot(re, im);
    result[2 * i] = mag > 1e-9 ? re / mag : 1;
    result[2 * i + 1] = mag > 1e-9 ? im / mag : 0;
  }
  return result;
}
function addProduct(target, vectors) {
  for (let i = 0; i < size; i += 2) {
    let real = vectors[0][i], imag = vectors[0][i + 1];
    for (let j = 1; j < vectors.length; j++) {
      const x = vectors[j][i], y = vectors[j][i + 1];
      const next = Math.fround(real * x - imag * y);
      imag = Math.fround(real * y + imag * x);
      real = next;
    }
    target[i] += real;
    target[i + 1] += imag;
  }
}
async function starScores(items) {
  if (items.length <= 1) return items.map(() => 1);
  fixed ??= stars();
  const table2 = await fixed, positions = /* @__PURE__ */ new Map(), seededCache = /* @__PURE__ */ new Map(), words = /* @__PURE__ */ new Map();
  const typeOf = (name) => table2.types[name] ?? (name.startsWith("clause") ? table2.types["clause.fragment"] : table2.types[name.split(".")[0]]);
  function position(distance) {
    if (!positions.has(distance)) {
      const vector2 = new Float32Array(size);
      for (let i = 0; i < D; i++) {
        const phase = Math.fround(distance * table2.phase[i]);
        vector2[2 * i] = Math.cos(phase);
        vector2[2 * i + 1] = Math.sin(phase);
      }
      positions.set(distance, vector2);
    }
    return positions.get(distance);
  }
  const cachedSeed = (name, dimension) => {
    if (!seededCache.has(name)) seededCache.set(name, seeded(name, dimension));
    return seededCache.get(name);
  };
  const allWords = new Set(items.flatMap((item) => item.tree?.words ?? []));
  await Promise.all([...allWords].map(async (word) => words.set(word, await wordStar(word, D, cachedSeed))));
  function compile(tree) {
    if (!tree) return new Float32Array(size);
    const cache = [], busy = /* @__PURE__ */ new Set();
    function compileWire(i, depth = 0) {
      if (cache[i]) return cache[i];
      if (depth > 60) throw new RangeError("Circuit too deep");
      busy.add(i);
      const wire = tree.wires[i], v2 = new Float32Array(size);
      for (const [p, key] of wire.w) addProduct(v2, [table2.keys[key], table2.types.word, position(p - wire.a), words.get(tree.words[p])]);
      for (const [key, child] of [...wire.c, ...wire.p]) {
        if (!busy.has(child)) addProduct(v2, [
          table2.keys[key],
          typeOf(tree.wires[child].t),
          position(tree.wires[child].a - wire.a),
          compileWire(child, depth + 1)
        ]);
      }
      busy.delete(i);
      if (wire.amb) addProduct(v2, [table2.keys.att, table2.ambiguous]);
      cache[i] = condense(v2);
      return cache[i];
    }
    const v = new Float32Array(size);
    try {
      tree.wires.forEach((_, i) => compileWire(i));
      for (const i of tree.top) addProduct(v, [table2.keys.top, typeOf(tree.wires[i].t), position(tree.wires[i].a), cache[i]]);
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      return new Float32Array(size);
    }
    return condense(v);
  }
  const vectors = items.map((item) => compile(item.tree));
  const beamScores = items.flatMap((item) => item.beamScores);
  const best = beamScores.length ? Math.max(...beamScores) : 0;
  const weights = items.map(({ beamScores: beamScores2 }) => beamScores2.reduce((sum, score) => sum + Math.exp(score - best), 0));
  const mixture = Float64Array.from(vectors[0], (_, i) => vectors.reduce((sum, v, j) => sum + weights[j] * v[i], 0));
  const norm = Math.sqrt(mixture.reduce((sum, x) => sum + x * x, 0) * D);
  return vectors.map((v) => norm ? v.reduce((sum, x, i) => sum + x * mixture[i], 0) / norm : 0);
}

// portableLib/brainvss/worker.mjs
var wordKey = (words, gaps) => JSON.stringify([words, gaps.map((gap2) => Array.from(gap2 ?? "").slice(0, 3).join(""))]);
var elapsed = (start2) => Math.round((performance.now() - start2) * 10) / 10;
var errorText = (error) => error instanceof Error ? error.message : String(error);
function workerError(error) {
  const message = errorText(error);
  return message === "no finished reading" ? "RuntimeError: " + message : message;
}
async function openWorker(options = {}) {
  const model4 = await openModel(options);
  let prepared = null;
  let pending = Promise.resolve(), closed = false;
  async function run(request) {
    try {
      if (request.seg) {
        const { words: words2, gaps: gaps2, labels: labels2 } = request.seg;
        let heads;
        if (words2.length) {
          const key2 = wordKey(words2, gaps2);
          const current = prepared?.wordKey === key2 ? prepared.message : await model4.prepare(words2, gaps2, []);
          heads = current.segmentHeads;
        }
        return { segScores: segmentScores(heads, labels2) };
      }
      if (request.stars) return { cosines: await starScores(request.stars) };
      const { words, gaps, stations, greedy = true, beam = 0, nbest = 8, branch = 4, greedyBranch = 3 } = request;
      const key = JSON.stringify([words, gaps, stations]);
      if (!request.reuse || prepared?.key !== key) prepared = {
        key,
        wordKey: wordKey(words, gaps),
        message: await model4.prepare(words, gaps, stations)
      };
      const { message } = prepared;
      async function decode(beamWidth, branchLimit, oracle) {
        const decoder = new Decoder(message, { beam: beamWidth, branch: branchLimit, oracle, branchAtoms: options.branchAtoms });
        try {
          return { paths: await decoder.read(words, gaps), endGather: false };
        } catch (error) {
          if (errorText(error) !== "no finished reading") throw error;
          decoder.endGather = true;
          return { paths: await decoder.read(words, gaps), endGather: true };
        }
      }
      if (request.force) {
        const started = performance.now(), forced = [];
        for (const moves of request.force) {
          try {
            const { paths } = moves ? await decode(beam, 1e9, moves) : { paths: [] };
            forced.push(paths[0]?.logp ?? null);
          } catch {
            forced.push(null);
          }
        }
        return { forced, ms_force: elapsed(started) };
      }
      const result = {};
      if (beam > 1) {
        const started = performance.now();
        try {
          const { paths, endGather } = await decode(beam, branch);
          result.nbest = paths.slice(0, nbest);
          if (endGather) result.nbestEndGather = true;
        } catch (error) {
          result.nbest = null;
          result.nbestError = workerError(error);
        }
        result.ms_beam = elapsed(started);
      }
      if (greedy) {
        const started = performance.now();
        try {
          const { paths, endGather } = await decode(1, greedyBranch);
          result.greedy = { ...paths[0], ...endGather && { endGather } };
        } catch (error) {
          result.greedy = { error: workerError(error) };
        }
        result.ms_greedy = elapsed(started);
      }
      if (request.hints && message.hints) result.hints = { words, ...message.hints };
      return result;
    } catch (error) {
      return { error: workerError(error) };
    }
  }
  return {
    ready: { ready: true, device: "cpu", model: model4.name ?? "brainvss" },
    ask(request) {
      if (closed) throw Error("The brainVSS reader is closed.");
      const next = pending.then(() => run(request));
      pending = next.catch(() => {
      });
      return next;
    },
    async close() {
      closed = true;
      await pending;
      prepared = null;
      await model4.close?.();
    }
  };
}

// strategies/brainvss/index.mjs
await init_syntax();
await init_stations();

// strategies/brainvss/readings.mjs
init_define_process_env();
await init_syntax();

// tests/benchmark/syntax/lib.mjs
init_define_process_env();
await init_syntax();
var PER_WORD = /* @__PURE__ */ new Set(["dependent", "modifier", "auxiliary", "negation", "discourse"]);
var JOINED = /* @__PURE__ */ new Set(["marker", "conjunction"]);
var LETTER4 = { "syntax.clause": "c", "syntax.nominal": "n", "syntax.relation": "r", "syntax.coordination": "k" };
var REFERENCE_ORDER = ["subject", "complement", "ellipsis", "from", "to", "conjunct"];
function normalForm(text, sop) {
  if (typeof text !== "string" || typeof sop !== "string") return null;
  const check = validateSyntax(text, sop);
  if (!check.valid) return null;
  let place = 0;
  const wires = parseCircuit(sop).map((wire) => {
    const words = /* @__PURE__ */ new Map(), kept = [], references = [], atoms = [];
    for (const [key, raw] of wire.slots) {
      const kind = schema[wire.type][key].kind;
      if (kind === "ref") references.push({ key, ref: raw.slice(1) });
      else if (kind !== "string") atoms.push({ key, value: raw });
      else {
        const { first: first3, last } = check.placements[place++];
        if (!PER_WORD.has(key) && !JOINED.has(key)) {
          kept.push({ key, span: [first3, last] });
          continue;
        }
        const list = words.get(key) ?? words.set(key, []).get(key);
        for (let word = first3; word <= last; word++) list.push(word);
      }
    }
    for (const [key, list] of words) {
      list.sort((a, b) => a - b);
      for (const word of list) {
        const previous = kept.at(-1);
        if (JOINED.has(key) && previous?.key === key && previous.span[1] === word - 1) previous.span[1] = word;
        else kept.push({ key, span: [word, word] });
      }
    }
    const first2 = Math.min(Infinity, ...kept.map((slot) => slot.span[0]));
    return { id: wire.id, type: wire.type, atoms, kept, references, first: first2 };
  });
  const byId = new Map(wires.map((wire) => [wire.id, wire]));
  const anchor = (wire, depth = 0) => wire.first < Infinity || depth > 6 ? wire.first : Math.min(Infinity, ...wire.references.map((slot) => anchor(byId.get(slot.ref), depth + 1)));
  for (const wire of wires) {
    wire.anchor = anchor(wire);
    wire.references = wire.references.map((slot, index) => ({ ...slot, index })).sort((a, b) => REFERENCE_ORDER.indexOf(a.key) - REFERENCE_ORDER.indexOf(b.key) || anchor(byId.get(a.ref)) - anchor(byId.get(b.ref)) || a.index - b.index);
  }
  const signature2 = (wire) => wire.type + " " + wire.references.map((slot) => slot.key + anchor(byId.get(slot.ref))).join(" ");
  const ordered = [...wires].sort((a, b) => (a.first === Infinity) - (b.first === Infinity) || a.anchor - b.anchor || (signature2(a) < signature2(b) ? -1 : signature2(a) > signature2(b) ? 1 : 0));
  const count2 = {}, name = /* @__PURE__ */ new Map();
  for (const wire of ordered) name.set(wire.id, LETTER4[wire.type] + (count2[wire.type] = (count2[wire.type] ?? 0) + 1));
  let normal;
  try {
    normal = writeCircuit(text, ordered.map((wire) => ({
      id: name.get(wire.id),
      type: wire.type,
      slots: [...wire.atoms, ...wire.kept, ...wire.references.map((slot) => ({ key: slot.key, ref: name.get(slot.ref) }))]
    })));
  } catch {
    normal = null;
  }
  const core2 = normal === null ? null : coreOf(text, normal);
  return core2 === null ? { sop, core: coreOf(text, sop), kept: "as written" } : { sop: normal, core: core2 };
}

// strategies/rvss/hierarchy-checks/v2/oracle2.mjs
init_define_process_env();
await init_syntax();
var Fail = class extends Error {
};
var NOJOIN = ["dependent", "modifier", "auxiliary", "negation", "discourse"];
function derive(text, sop, { late = true } = {}) {
  const claimStack = late;
  const check = validateSyntax(text, sop);
  if (!check.valid) throw new Fail("invalid");
  const n = wordsOf(text).length;
  const wires = parseCircuit(sop), byId = new Map(wires.map((w) => [w.id, w]));
  const refsOf3 = (w) => w.slots.filter((s) => s[1].startsWith("$")).map(([key, v]) => ({ key, id: v.slice(1) }));
  const owner = new Array(n).fill(null), ownFirst = /* @__PURE__ */ new Map();
  for (const { wire, key, first: first2, last } of check.placements) {
    for (let i = first2; i <= last; i++) owner[i] = { wire, key };
    ownFirst.set(wire, Math.min(ownFirst.get(wire) ?? Infinity, first2));
  }
  const relCoord = /* @__PURE__ */ new Map();
  for (const w of wires) if (w.type === "syntax.coordination") {
    for (const r of refsOf3(w)) if (byId.get(r.id)?.type === "syntax.relation") relCoord.set(r.id, w.id);
  }
  const cands = new Map(wires.map((w) => [w.id, []])), pointers2 = [];
  for (const w of wires) for (const r of refsOf3(w)) {
    if (w.type === "syntax.relation" && r.key === "from") {
      const k = relCoord.get(w.id);
      if (k) {
        if (!cands.get(k).some((c) => c.parent === r.id)) cands.get(k).push({ parent: r.id, key: "rel" });
        cands.get(w.id).push({ parent: k, key: "conjunct" });
      } else cands.get(w.id).push({ parent: r.id, key: "rel" });
      continue;
    }
    if (r.key === "ellipsis") {
      pointers2.push({ from: w.id, key: "ellipsis", to: r.id });
      continue;
    }
    if (w.type === "syntax.coordination" && byId.get(r.id)?.type === "syntax.relation") continue;
    cands.get(r.id).push({ parent: w.id, key: r.key });
  }
  for (const w of wires) if (w.type === "syntax.coordination") {
    const froms = new Set(refsOf3(w).filter((r) => byId.get(r.id)?.type === "syntax.relation").map((r) => byId.get(r.id).slots.find((s) => s[0] === "from")[1]));
    if (froms.size > 1) throw new Fail("coordinated relations with different from");
  }
  const holder = /* @__PURE__ */ new Map(), hkey = /* @__PURE__ */ new Map();
  for (const w of wires) {
    const c = cands.get(w.id);
    if (!c.length) {
      holder.set(w.id, "M");
      hkey.set(w.id, "top");
      continue;
    }
    const sorted = [...c].sort((a, b) => (ownFirst.get(a.parent) ?? 1e9) - (ownFirst.get(b.parent) ?? 1e9));
    holder.set(w.id, sorted[0].parent);
    hkey.set(w.id, sorted[0].key);
    for (const extra of sorted.slice(1)) pointers2.push({ from: extra.parent, key: extra.key, to: w.id });
  }
  const children = new Map([["M", []], ...wires.map((w) => [w.id, []])]);
  for (const w of wires) children.get(holder.get(w.id)).push(w.id);
  for (const w of wires) {
    let x = w.id, steps = 0;
    while (x !== "M") {
      x = holder.get(x);
      if (++steps > 200) throw new Fail("holding cycle");
    }
  }
  const memo = /* @__PURE__ */ new Map();
  const span = (id) => {
    if (memo.has(id)) return memo.get(id);
    let a = ownFirst.get(id) ?? Infinity, z = -Infinity;
    for (const p of check.placements) if (p.wire === id) z = Math.max(z, p.last);
    for (const c of children.get(id)) {
      const [ca, cz] = span(c);
      a = Math.min(a, ca);
      z = Math.max(z, cz);
    }
    memo.set(id, [a, z]);
    return [a, z];
  };
  const depth = (id) => {
    let d = 0, x = id;
    while (x !== "M") {
      x = holder.get(x);
      d++;
    }
    return d;
  };
  const type = (id) => byId.get(id).type.slice(7);
  const firstConjunct = (k) => [...children.get(k)].sort((a, b) => span(a)[0] - span(b)[0])[0];
  const conjunctsOf = (k) => children.get(k).filter((c) => hkey.get(c) === "conjunct").sort((a, b) => span(a)[0] - span(b)[0]);
  const lateOpen = (id) => {
    const t = type(id), own = ownFirst.get(id) ?? Infinity;
    if (t === "nominal") return own;
    if (t === "clause") return own < Infinity ? own : span(id)[1] + 1;
    if (t === "relation") {
      if (own < Infinity) return own;
      const to = children.get(id).find((c) => hkey.get(c) === "to");
      return to ? firstEvidence(to) : Infinity;
    }
    return own < Infinity ? own : span(id)[1] + 1;
  };
  const firstEvidence = (id) => {
    const t = type(id);
    if ((t === "nominal" || t === "clause") && ownFirst.has(id)) return ownFirst.get(id);
    const cs = [...children.get(id)].sort((a, b) => span(a)[0] - span(b)[0]);
    return cs.length ? firstEvidence(cs[0]) : lateOpen(id);
  };
  const baseOpen = (id) => {
    const t = type(id), own = ownFirst.get(id) ?? Infinity;
    if (t === "nominal") return own;
    if (t === "clause") return own < Infinity ? own : span(id)[1] + 1;
    if (t === "relation") {
      const to = children.get(id).find((c) => hkey.get(c) === "to");
      return Math.min(own, to ? span(to)[0] : Infinity);
    }
    const cs = [...children.get(id)].sort((a, b) => span(a)[0] - span(b)[0]);
    return Math.min(own, cs[1] ? span(cs[1])[0] : Infinity);
  };
  const open = new Map(wires.map((w) => [w.id, late ? lateOpen(w.id) : baseOpen(w.id)]));
  const isWrap = (id) => !ownFirst.has(id) && (type(id) === "clause" || late && type(id) === "coordination");
  const moves = [], handle = /* @__PURE__ */ new Map([["M", "M"]]), openAt = /* @__PURE__ */ new Map(), claimedAt = /* @__PURE__ */ new Map(), heldWithAlt = /* @__PURE__ */ new Map();
  const stack = [{ id: "M", held: [], last: null }];
  const where = /* @__PURE__ */ new Map(), state = /* @__PURE__ */ new Map();
  let curP = -1;
  const entry2 = (id) => stack.find((e) => e.id === id);
  const top = () => stack[stack.length - 1];
  const onStack = (id) => stack.some((e) => e.id === id);
  const atomsOf2 = (id) => byId.get(id).slots.filter(([, v]) => !v.startsWith('"') && !v.startsWith("$"));
  const close = () => {
    const e = stack.pop(), below = top();
    state.set(e.id, "closed");
    if (e.held.length) throw new Fail("closed with held items (" + type(e.id) + ")");
    if (e.link.kind === "child") {
      where.set(e.id, { parent: below.id, key: e.link.key });
      below.last = e.id;
    } else below.held.push(e.id);
    moves.push({ op: "close", atoms: atomsOf2(e.id) });
  };
  const closeTo = (id) => {
    while (top().id !== id) {
      if (top().id === "M") throw new Fail("close past M");
      close();
    }
  };
  const ancestors = (id) => {
    const a = [];
    let x = holder.get(id);
    while (true) {
      a.push(x);
      if (x === "M") break;
      x = holder.get(x);
    }
    return a;
  };
  const opening3 = (p) => wires.filter((w) => open.get(w.id) === p).map((w) => w.id).sort((a, b) => {
    const wa = isWrap(a) ? 0 : 1, wb = isWrap(b) ? 0 : 1;
    if (wa !== wb) return wa - wb;
    if (wa === 0) return depth(b) - depth(a) || span(a)[0] - span(b)[0];
    return depth(a) - depth(b) || span(a)[0] - span(b)[0];
  });
  const reenter = (target) => {
    const chain = [];
    let x = target;
    while (!onStack(x)) {
      const w = where.get(x);
      if (!w) throw new Fail("re-entry: a held or unplaced wire");
      chain.unshift(x);
      x = w.parent;
    }
    closeTo(x);
    for (const c of chain) {
      const w = where.get(c);
      const parent = entry2(w.parent);
      if (parent.last === c) parent.last = null;
      where.delete(c);
      stack.push({ id: c, held: [], last: null, link: { kind: "child", key: w.key } });
      state.set(c, "open");
    }
    moves.push({ op: "reopen", chain: chain.map((c) => handle.get(c)) });
  };
  const provisional = (X) => {
    let eff = holder.get(X), key = hkey.get(X), cur = X;
    while (eff !== top().id && !onStack(eff) && !state.has(eff) && type(eff) === "coordination" && (late ? hkey.get(cur) === "conjunct" : firstConjunct(eff) === cur)) {
      key = hkey.get(eff);
      cur = eff;
      eff = holder.get(eff);
    }
    return eff === top().id ? { kind: "child", key } : { kind: "held" };
  };
  const effHolder = (X) => {
    let eff = holder.get(X), cur = X;
    while (eff !== "M" && !onStack(eff) && !state.has(eff) && type(eff) === "coordination" && hkey.get(cur) === "conjunct") {
      cur = eff;
      eff = holder.get(eff);
    }
    return eff;
  };
  const homeOf = (C) => state.get(C) === "open" ? stack[stack.findIndex((e) => e.id === C) - 1].id : where.get(C)?.parent ?? stack.find((E) => E.held.includes(C))?.id;
  for (let p = 0; p <= n; p++) {
    curP = p;
    for (const X of opening3(p)) {
      if (state.has(X)) continue;
      const h = late ? effHolder(X) : holder.get(X);
      if (h !== "M" && state.get(h) === "closed") reenter(h);
      let gathered = [];
      if (type(X) === "coordination" && late) {
        const built = conjunctsOf(X).filter((c) => state.has(c));
        const A = ancestors(X).find((a) => onStack(a));
        if (!A) throw new Fail("no open ancestor");
        closeTo(A);
        for (const C of built) {
          if (state.get(C) !== "closed") throw new Fail("coordination: conjunct still open");
          const w2 = where.get(C);
          if (w2) {
            const P = entry2(w2.parent);
            if (!P) throw new Fail("coordination: conjunct buried");
            if (P.last === C) P.last = null;
          } else {
            const E = stack.find((E2) => E2.held.includes(C));
            if (!E) throw new Fail("coordination: conjunct not found");
            E.held.splice(E.held.indexOf(C), 1);
          }
          where.set(C, { parent: X, key: "conjunct" });
          gathered.push(C);
        }
      } else if (type(X) === "coordination") {
        const F = firstConjunct(X);
        if (state.get(F) === "closed" && where.get(F) && state.get(where.get(F).parent) === "closed") reenter(where.get(F).parent);
        const A = ancestors(X).find((a) => onStack(a));
        if (!A) throw new Fail("no open ancestor");
        const wf = where.get(F);
        if (wf && onStack(wf.parent) && ancestors(X).includes(wf.parent)) closeTo(wf.parent);
        else closeTo(A);
      } else {
        const A = ancestors(X).find((a) => onStack(a));
        if (!A) throw new Fail("no open ancestor");
        closeTo(A);
      }
      let link2 = provisional(X);
      if (type(X) === "coordination" && !late) {
        const F = firstConjunct(X), Ae = top();
        if (where.get(F)?.parent === Ae.id && state.get(F) === "closed") {
          link2 = { kind: "child", key: where.get(F).key };
          if (Ae.last === F) Ae.last = null;
          where.set(F, { parent: X, key: "conjunct" });
          gathered = [F];
        } else if (Ae.held.includes(F)) {
          Ae.held.splice(Ae.held.indexOf(F), 1);
          link2 = { kind: "held" };
          where.set(F, { parent: X, key: "conjunct" });
          gathered = [F];
        } else throw new Fail("coordination: first conjunct not found");
        if (link2.kind === "child" && holder.get(X) !== Ae.id) link2 = { kind: "held" };
      }
      const below = top();
      if (link2.kind === "held" && stack.some((E) => E.id !== "M")) heldWithAlt.set(X, p);
      handle.set(X, handle.size - 1);
      openAt.set(X, p);
      const e = { id: X, held: [], last: null, link: link2 };
      stack.push(e);
      state.set(X, "open");
      if (type(X) === "coordination") moves.push({ op: "coord", h: handle.get(X), at: link2.kind === "child" ? link2.key : "held", gather: gathered.map((c) => handle.get(c)) });
      else moves.push({ op: "open", t: type(X), at: link2.kind === "child" ? link2.key : "held", h: handle.get(X) });
      for (const E of claimStack ? [...stack].reverse() : [below]) for (const item of [...E.held]) if (holder.get(item) === X) {
        E.held.splice(E.held.indexOf(item), 1);
        where.set(item, { parent: X, key: hkey.get(item) });
        claimedAt.set(item, p);
        moves.push({ op: "claim", item: handle.get(item), key: hkey.get(item) });
      }
      for (const ptr of pointers2.filter((q) => q.from === X)) {
        if (!state.has(ptr.to) && ptr.to !== X) throw new Fail("pointer to a later wire (" + ptr.key + ")");
        moves.push({ op: "point", key: ptr.key, target: handle.get(ptr.to) });
      }
    }
    if (p === n) break;
    const { wire: w, key } = owner[p];
    if (!onStack(w)) {
      if (state.get(w) === "closed") reenter(w);
      else throw new Fail("owner not open");
    }
    closeTo(w);
    moves.push({ op: "place", key });
  }
  while (top().id !== "M") close();
  if (top().held.length) throw new Fail("held items never claimed");
  for (const ptr of pointers2) if (!state.has(ptr.to)) throw new Fail("pointer target missing");
  for (const w of wires) {
    const b = where.get(w.id);
    if (!b) throw new Fail("wire not placed");
    if (b.parent !== holder.get(w.id) || b.key !== hkey.get(w.id)) throw new Fail("built elsewhere (" + type(w.id) + " " + hkey.get(w.id) + " -> " + b.key + ")");
  }
  const evid = (id) => {
    const t = type(id);
    if (ownFirst.has(id)) return ownFirst.get(id);
    if (t === "clause") return span(id)[1] + 1;
    if (t === "relation") {
      const to = children.get(id).find((c) => hkey.get(c) === "to");
      return to ? firstEvidence(to) : openAt.get(id);
    }
    const cs = conjunctsOf(id);
    return cs[1] ? evid(cs[1]) : openAt.get(id);
  };
  const look = [];
  for (const w of wires) {
    const t = type(w.id), L = Math.max(0, evid(w.id) - openAt.get(w.id));
    let label2 = t;
    if (t === "relation") label2 += ownFirst.has(w.id) ? " with marker" : " without marker";
    if (t === "coordination") label2 += ownFirst.has(w.id) ? " with conjunction" : " without conjunction";
    if (t === "clause" && !ownFirst.has(w.id)) label2 += " (wraps)";
    look.push({ label: label2, L });
  }
  const aside = [...heldWithAlt].map(([id, p]) => ({ type: type(id), L: (claimedAt.get(id) ?? openAt.get(where.get(id)?.parent) ?? p) - p }));
  return { moves, n, look, aside };
}
function replay(text, moves) {
  const n = wordsOf(text).length;
  const nodes = /* @__PURE__ */ new Map(), children = /* @__PURE__ */ new Map([["M", []]]), stack = [{ h: "M", held: [] }];
  let p = 0;
  const top = () => stack[stack.length - 1];
  const detach = (h) => {
    const nd = nodes.get(h);
    if (nd.parent !== null) {
      const a = children.get(nd.parent);
      a.splice(a.indexOf(h), 1);
      nd.parent = null;
      nd.key = null;
      return;
    }
    for (const E of stack) {
      const i = E.held.indexOf(h);
      if (i >= 0) {
        E.held.splice(i, 1);
        return;
      }
    }
    throw new Error("replay: star " + h + " not found");
  };
  const attach = (h, parent, key) => {
    const nd = nodes.get(h);
    nd.parent = parent;
    nd.key = key;
    children.get(parent).push(h);
  };
  const newNode = (h, t, at2) => {
    nodes.set(h, { type: t, words: [], atoms: [], refs: [], parent: null, key: null });
    children.set(h, []);
    stack.push({ h, held: [], at: at2 });
  };
  for (const m of moves) {
    if (m.op === "open") newNode(m.h, m.t, m.at);
    else if (m.op === "coord") {
      newNode(m.h, "coordination", m.at);
      for (const g of m.gather) {
        detach(g);
        attach(g, m.h, "conjunct");
      }
    } else if (m.op === "claim") {
      detach(m.item);
      attach(m.item, top().h, m.key);
    } else if (m.op === "place") nodes.get(top().h).words.push([p++, m.key]);
    else if (m.op === "close") {
      const e = stack.pop();
      if (e.held.length) throw new Error("replay: closed with held items");
      nodes.get(e.h).atoms = m.atoms;
      if (e.at === "held") top().held.push(e.h);
      else attach(e.h, top().h, e.at);
    } else if (m.op === "reopen") for (const h of m.chain) {
      const key = nodes.get(h).key;
      detach(h);
      stack.push({ h, held: [], at: key });
    }
    else if (m.op === "point") nodes.get(top().h).refs.push([m.key, m.target]);
  }
  if (stack.length !== 1 || top().held.length || p !== n) throw new Error("replay: unfinished");
  const id = (h) => "x" + h;
  const built = [...nodes].map(([h, nd]) => ({ id: id(h), type: "syntax." + nd.type, slots: [] }));
  const B = new Map(built.map((b) => [b.id, b]));
  for (const [h, nd] of nodes) {
    const slots = B.get(id(h)).slots;
    for (const [i, key] of nd.words) {
      const last = slots.at(-1);
      if (last?.span && last.key === key && last.span[1] === i - 1 && !NOJOIN.includes(key)) last.span[1] = i;
      else slots.push({ key, span: [i, i] });
    }
    for (const [k, v] of nd.atoms) slots.push({ key: k, value: v });
  }
  for (const [h, nd] of nodes) {
    if (nd.parent === "M") continue;
    if (nd.type === "relation" && nd.key === "rel") B.get(id(h)).slots.unshift({ key: "from", ref: id(nd.parent) });
    else if (nd.type === "relation" && nd.key === "conjunct") {
      B.get(id(nd.parent)).slots.push({ key: "conjunct", ref: id(h) });
      B.get(id(h)).slots.unshift({ key: "from", ref: id(nodes.get(nd.parent).parent) });
    } else if (nd.key === "rel") {
    } else B.get(id(nd.parent)).slots.push({ key: nd.key, ref: id(h) });
  }
  for (const [h, nd] of nodes) for (const [k, t] of nd.refs) B.get(id(h)).slots.push({ key: k, ref: id(t) });
  return writeCircuit(text, built);
}

// strategies/brainvss/e7/tree.mjs
init_define_process_env();
await init_syntax();
function treeOf(text, sop) {
  let check;
  try {
    check = validateSyntax(text, sop);
  } catch {
    return null;
  }
  if (!check.valid) return null;
  const n = wordsOf(text).length;
  const wires = parseCircuit(sop), byId = new Map(wires.map((w) => [w.id, w]));
  const refsOf3 = (w) => w.slots.filter((s) => s[1].startsWith("$")).map(([key, v]) => ({ key, id: v.slice(1) }));
  const ownFirst = /* @__PURE__ */ new Map(), own = new Map(wires.map((w) => [w.id, []]));
  for (const { wire, key, first: first2, last } of check.placements) {
    for (let i = first2; i <= last; i++) own.get(wire).push([i, key]);
    ownFirst.set(wire, Math.min(ownFirst.get(wire) ?? Infinity, first2));
  }
  const relCoord = /* @__PURE__ */ new Map();
  for (const w of wires) if (w.type === "syntax.coordination") {
    for (const r of refsOf3(w)) if (byId.get(r.id)?.type === "syntax.relation") relCoord.set(r.id, w.id);
  }
  const cands = new Map(wires.map((w) => [w.id, []])), pointers2 = [];
  for (const w of wires) for (const r of refsOf3(w)) {
    if (w.type === "syntax.relation" && r.key === "from") {
      const k = relCoord.get(w.id);
      if (k) {
        if (!cands.get(k).some((c) => c.parent === r.id)) cands.get(k).push({ parent: r.id, key: "rel" });
        cands.get(w.id).push({ parent: k, key: "conjunct" });
      } else cands.get(w.id).push({ parent: r.id, key: "rel" });
      continue;
    }
    if (r.key === "ellipsis") {
      pointers2.push({ from: w.id, key: "ellipsis", to: r.id });
      continue;
    }
    if (w.type === "syntax.coordination" && byId.get(r.id)?.type === "syntax.relation") continue;
    if (!cands.has(r.id)) return null;
    cands.get(r.id).push({ parent: w.id, key: r.key });
  }
  const holder = /* @__PURE__ */ new Map(), hkey = /* @__PURE__ */ new Map();
  for (const w of wires) {
    const c = cands.get(w.id);
    if (!c.length) {
      holder.set(w.id, "M");
      continue;
    }
    const s = [...c].sort((a, b) => (ownFirst.get(a.parent) ?? 1e9) - (ownFirst.get(b.parent) ?? 1e9));
    holder.set(w.id, s[0].parent);
    hkey.set(w.id, s[0].key);
    for (const e of s.slice(1)) pointers2.push({ from: e.parent, key: e.key, to: w.id });
  }
  for (const w of wires) {
    let x = w.id, k = 0;
    while (x !== "M") {
      x = holder.get(x);
      if (x === void 0 || ++k > 200) return null;
    }
  }
  const kids = new Map(wires.map((w) => [w.id, []]));
  const top = [];
  for (const w of wires) holder.get(w.id) === "M" ? top.push(w.id) : kids.get(holder.get(w.id)).push(w.id);
  const memo = /* @__PURE__ */ new Map();
  const start2 = (id) => {
    if (memo.has(id)) return memo.get(id);
    let a = ownFirst.get(id) ?? Infinity;
    for (const c of kids.get(id)) a = Math.min(a, start2(c));
    memo.set(id, a);
    return a;
  };
  const idx = new Map(wires.map((w, i) => [w.id, i]));
  for (const w of wires) if (start2(w.id) === Infinity) {
    const t = Math.min(...pointers2.filter((q) => q.from === w.id).map((q) => start2(q.to)));
    memo.set(w.id, Number.isFinite(t) ? t : 0);
  }
  return {
    n,
    words: wordsOf(text).map((x) => x.text.toLowerCase()),
    top: top.map((id) => idx.get(id)),
    wires: wires.map((w) => {
      const form = w.slots.find((s) => s[0] === "form")?.[1];
      return {
        t: w.type.slice(7) + (form ? "." + form : ""),
        amb: w.slots.some((s) => s[0] === "attachment") ? 1 : 0,
        a: start2(w.id),
        w: own.get(w.id),
        c: kids.get(w.id).map((c) => [hkey.get(c), idx.get(c)]),
        p: pointers2.filter((q) => q.from === w.id).map((q) => [q.key, idx.get(q.to)])
      };
    })
  };
}

// strategies/brainvss/readings.mjs
function circuitOf(text, moves) {
  try {
    const sop = replay(text, moves), v = validateSyntax(text, sop);
    return v.valid ? { sop } : { error: "invalid circuit: " + (v.findings?.[0]?.code ?? "invalid") };
  } catch (e) {
    return { error: "replay: " + e.message };
  }
}
function candidatePool(text, greedy, nbest) {
  const byCore = /* @__PURE__ */ new Map();
  let greedyError = greedy?.error ?? null;
  function add2(path, isGreedy) {
    if (!path?.moves) return;
    const { sop, error } = circuitOf(text, path.moves);
    if (isGreedy && error) greedyError = error;
    if (!sop) return;
    let form;
    try {
      form = normalForm(text, sop);
    } catch {
      return;
    }
    if (!form?.core) return;
    let c = byCore.get(form.core);
    if (!c) {
      c = { core: form.core, canonical: form.sop, sop, logp: path.logp, greedy: isGreedy, beamScores: [] };
      byCore.set(form.core, c);
    }
    c.logp = Math.max(c.logp, path.logp);
    if (!isGreedy) c.beamScores.push(path.logp);
  }
  add2(greedy, true);
  for (const path of [...nbest ?? []].sort((a, b) => b.logp - a.logp)) add2(path, false);
  return { candidates: [...byCore.values()], greedyError };
}
function starInputs(text, pool) {
  return pool.map((c) => ({ tree: treeOf(text, c.canonical), beamScores: c.beamScores }));
}
function readingIndices(pool, first2, max = 3, delta = 1) {
  if (!pool.length) return [];
  const best = Math.max(...pool.flatMap((c) => c.beamScores));
  const indices2 = [first2];
  for (const [i, c] of pool.entries()) {
    if (i !== first2 && (c.greedy || c.beamScores.some((score) => score >= best - delta))) indices2.push(i);
  }
  return indices2.slice(0, max);
}
function shapeOf2(sop) {
  const wires = parseCircuit(sop), up = new Map(wires.map((w) => [w.id, w.id]));
  const find = (x) => {
    while (up.get(x) !== x) x = up.get(x);
    return x;
  };
  for (const w of wires) for (const [, raw] of w.slots) if (raw.startsWith("$") && up.has(raw.slice(1))) up.set(find(raw.slice(1)), find(w.id));
  const type = (t) => wires.filter((w) => w.type === t);
  return {
    wires: wires.length,
    clauses: type("syntax.clause").length,
    coordinations: type("syntax.coordination").length,
    relations: type("syntax.relation").length,
    fragments: type("syntax.clause").filter((w) => w.slots.some(([k, v]) => k === "form" && v === "fragment")).length,
    parts: new Set(wires.map((w) => find(w.id))).size
  };
}
function featuresOf(pool, peerCore) {
  const best = Math.max(...pool.map((c) => c.logp));
  return pool.map((c) => ({
    margin: c.logp - best,
    greedy: Number(c.greedy),
    ...shapeOf2(c.sop),
    agreement: Number(c.core === peerCore)
  }));
}
function bestIndex(candidates, cosines, weights, window = Infinity) {
  let best = -1, bestScore = -Infinity;
  for (const [i, candidate] of candidates.entries()) {
    if (!candidate.greedy && candidate.margin < -window) continue;
    const score = Object.entries(weights).reduce((sum, [name, weight]) => sum + weight * (name === "cosine" ? cosines[i] : candidate[name]), 0);
    if (score > bestScore) {
      bestScore = score;
      best = i;
    }
  }
  return best;
}

// strategies/syntactic-segmenter/labels.mjs
init_define_process_env();
await init_syntax();

// strategies/cutter/cut-from-circuit.mjs
init_define_process_env();
await init_syntax();

// strategies/cut-then-read/core.mjs
init_define_process_env();
await init_syntax();

// strategies/cut-then-read/examples.mjs
init_define_process_env();

// strategies/cut-then-read/core.mjs
var ranges = (ns) => {
  const out = [];
  for (const n of [...ns].sort((a, b) => a - b)) {
    const last = out.at(-1);
    if (last && n === last[1] + 1) last[1] = n;
    else out.push([n, n]);
  }
  return out.map(([a, b]) => a === b ? `${a}` : `${a}-${b}`).join(",");
};
function checkCut(text, pieces) {
  const n = wordsOf(text).length, owner = new Array(n + 1).fill(null), problems = [];
  if (!pieces.length) return ["no piece"];
  for (const p of pieces) {
    if (!p.words.length) problems.push(`${p.id}: no words`);
    for (const i of [...p.joint, ...p.words]) {
      if (i < 1 || i > n) {
        problems.push(`${p.id}: word ${i} outside the text`);
        continue;
      }
      if (owner[i]) problems.push(`word ${i} in ${owner[i]} and ${p.id}`);
      owner[i] = p.id;
    }
    const j = [...p.joint].sort((a, b) => a - b), first2 = Math.min(...p.words);
    if (j.length && (!(j.at(-1) === first2 - 1 || j[0] === first2 + 1 && p.words.includes(j.at(-1) + 1)) || j.some((x, k) => k && x !== j[k - 1] + 1))) problems.push(`${p.id}: the joint is not the run right before the piece`);
    if (p.kind === "literal" && (p.joint.length || ranges(p.words).includes(","))) problems.push(`${p.id}: a literal must be one run with no joint`);
  }
  for (let i = 1; i <= n; i++) if (!owner[i]) problems.push(`word ${i} in no piece`);
  if (problems.length) return problems;
  for (const p of pieces) {
    const w = [...p.words].sort((a, b) => a - b);
    for (let k = 1; k < w.length; k++) if (w[k] !== w[k - 1] + 1) {
      const lo = w[k - 1] + 1, hi = w[k] - 1;
      for (const q of pieces) if (q !== p) {
        const all = [...q.joint, ...q.words], inside = all.filter((i) => i >= lo && i <= hi).length;
        if (inside && inside !== all.length) problems.push(`${q.id} crosses the gap ${lo}-${hi} of ${p.id}`);
      }
    }
  }
  return problems;
}

// strategies/cutter/cut-from-circuit.mjs
var stripFlag = (sop) => sop.replace(/"(?:[^"\\]|\\.)*"|[ \t]+attachment=ambiguous(?=\s|$)/gu, (t) => t.startsWith('"') ? t : "");
function wiresOf2(text, sop) {
  const check = validateSyntax(text, sop);
  if (!check.valid) return null;
  const parsed = parseCircuit(sop), byId = /* @__PURE__ */ new Map();
  const wires = parsed.map((x) => {
    const w = { id: x.id, type: x.type, slots: [], words: /* @__PURE__ */ new Set() };
    for (const [key, raw] of x.slots) if (!raw.startsWith('"')) w.slots.push(raw.startsWith("$") ? { key, ref: raw.slice(1) } : { key, value: raw });
    byId.set(x.id, w);
    return w;
  });
  for (const { wire, key, first: first2, last } of check.placements) {
    const w = byId.get(wire);
    w.slots.push({ key, span: [first2, last] });
    for (let k = first2; k <= last; k++) w.words.add(k);
  }
  return { wires, byId };
}
var refsOf2 = (w) => w.slots.filter((s) => s.ref !== void 0);
function cutFromCircuit(text, sop) {
  const whole = wiresOf2(text, stripFlag(sop));
  if (!whole) return null;
  const { wires, byId } = whole, n = wordsOf(text).length;
  const type = (id) => byId.get(id)?.type;
  const conjuncts = (w) => refsOf2(w).filter((s) => s.key === "conjunct").map((s) => s.ref);
  const clauseCoord = (id) => type(id) === "syntax.coordination" && conjuncts(byId.get(id)).every((c) => type(c) === "syntax.clause");
  const clauseLike = (id) => type(id) === "syntax.clause" || clauseCoord(id);
  const inCoord = new Set(wires.filter((w) => w.type === "syntax.coordination").flatMap(conjuncts));
  const slotRef = new Set(wires.filter((w) => w.type === "syntax.clause").flatMap((w) => refsOf2(w).filter((s) => s.key !== "ellipsis").map((s) => s.ref)));
  const tieRel = (w) => w.type === "syntax.relation" && !inCoord.has(w.id) && clauseLike(refsOf2(w).find((s) => s.key === "to")?.ref);
  const tieCoord = (w) => clauseCoord(w.id) && !slotRef.has(w.id);
  const parent = new Map(wires.map((w) => [w.id, w.id]));
  const find = (id) => {
    let r = id;
    while (parent.get(r) !== r) r = parent.get(r);
    while (parent.get(id) !== r) {
      const nx = parent.get(id);
      parent.set(id, r);
      id = nx;
    }
    return r;
  };
  const union = (a, b) => {
    if (a === "none" || b === "none") return;
    const x = find(a), y = find(b);
    if (x !== y) parent.set(y, x);
  };
  const near = (k, w) => {
    const at2 = Math.min(...[...w.words, ...refsOf2(w).filter((s) => s.ref !== k).flatMap((s) => [...byId.get(s.ref)?.words ?? []])], Infinity);
    const cs = conjuncts(byId.get(k)), pos = (c) => Math.min(...byId.get(c).words, Infinity);
    return [...cs].sort((a, b) => Math.abs(pos(a) - at2) - Math.abs(pos(b) - at2))[0];
  };
  for (const w of wires) {
    if (tieRel(w) || tieCoord(w)) continue;
    for (const s of refsOf2(w)) if (byId.has(s.ref)) union(w.id, tieCoord(byId.get(s.ref)) ? near(s.ref, w) : s.ref);
  }
  const groupMin = () => {
    const m = /* @__PURE__ */ new Map();
    for (const w of wires) for (const k of w.words) {
      const g = find(w.id);
      if (!(m.get(g) <= k)) m.set(g, k);
    }
    return m;
  };
  let gmin = groupMin();
  const firstClause = (id) => {
    if (type(id) === "syntax.clause") return id;
    const cs = conjuncts(byId.get(id));
    return cs.sort((a, b) => (gmin.get(find(a)) ?? 1e9) - (gmin.get(find(b)) ?? 1e9))[0];
  };
  const ties = [];
  for (const w of wires) {
    if (tieRel(w)) {
      const to = refsOf2(w).find((s) => s.key === "to").ref, from = refsOf2(w).find((s) => s.key === "from")?.ref;
      const anchor = from && clauseCoord(from) ? firstClause(from) : from;
      ties.push({ wire: w.id, child: firstClause(to), anchor, words: [...w.words].sort((a, b) => a - b), kind: "rel" });
    } else if (tieCoord(w)) {
      const cs = [...conjuncts(w)].sort((a, b) => (gmin.get(find(a)) ?? 1e9) - (gmin.get(find(b)) ?? 1e9));
      const spans = w.slots.filter((s) => s.key === "conjunction").map((s) => s.span);
      const own = cs.map(() => []);
      for (const [a, b] of spans) {
        let k = cs.findIndex((c) => (gmin.get(find(c)) ?? -1) > b);
        if (k < 1) k = cs.length - 1;
        for (let x = a; x <= b; x++) own[k].push(x);
      }
      for (let k = 1; k < cs.length; k++) ties.push({ wire: w.id, child: cs[k], anchor: cs[k - 1], words: own[k], kind: "coord" });
    }
  }
  const tieWords = new Set(ties.flatMap((t) => t.words));
  const tieWire = new Set(ties.map((t) => t.wire));
  const merges = {};
  const note = (why) => {
    merges[why] = (merges[why] ?? 0) + 1;
  };
  const wireOfWord = new Array(n).fill(null);
  for (const w of wires) for (const k of w.words) wireOfWord[k] = w.id;
  const hasClause = (g) => wires.some((w) => w.type === "syntax.clause" && find(w.id) === g);
  for (let changed = true; changed; ) {
    changed = false;
    for (const w of wires) {
      if (tieWire.has(w.id) || !w.words.size || hasClause(find(w.id))) continue;
      const ks = [...w.words].sort((a, b) => a - b);
      let other = null;
      for (let k = ks[0] - 1; k >= 0 && !other; k--) {
        const v = wireOfWord[k];
        if (v && !tieWire.has(v) && find(v) !== find(w.id)) other = v;
      }
      for (let k = ks.at(-1) + 1; k < n && !other; k++) {
        const v = wireOfWord[k];
        if (v && !tieWire.has(v) && find(v) !== find(w.id)) other = v;
      }
      if (other) {
        union(other, w.id);
        note("a group with no clause joins its neighbour");
        changed = true;
      }
    }
  }
  for (let round3 = 0; round3 < 500; round3++) {
    gmin = groupMin();
    const groups = /* @__PURE__ */ new Map();
    for (const w of wires) {
      if (tieWire.has(w.id)) continue;
      const g = find(w.id);
      if (!groups.has(g)) groups.set(g, { words: /* @__PURE__ */ new Set(), ties: [] });
      for (const k of w.words) groups.get(g).words.add(k);
    }
    for (const [g, x] of groups) if (!x.words.size) groups.delete(g);
    const live = [];
    for (const t of ties) {
      const c = find(t.child);
      let p = t.anchor ? find(t.anchor) : null;
      if (p !== null && !groups.has(p)) p = "none";
      if (!groups.has(c)) {
        if (p !== "none" && p !== null) for (const k of t.words) groups.get(p).words.add(k);
        continue;
      }
      if (!p || p === c) {
        for (const k of t.words) groups.get(c).words.add(k);
        continue;
      }
      live.push({ ...t, c, p });
    }
    for (const t of live) groups.get(t.c)?.ties.push(t);
    for (const x of groups.values()) if (x.ties.length > 1) x.ties = x.ties.filter((t) => t.p !== "none");
    let fixed2 = false;
    for (const [g, x] of groups) if (x.ties.length > 1) {
      const t = x.ties.find((y) => y.kind === "rel") ?? x.ties[0];
      const extra = x.ties.find((y) => y !== t);
      union(extra.p, g);
      note("two ties into one piece");
      fixed2 = true;
      break;
    }
    if (fixed2) continue;
    const up = new Map([...groups].filter(([, x]) => x.ties.length && x.ties[0].p !== "none").map(([g, x]) => [g, x.ties[0].p]));
    for (const g of up.keys()) {
      let a = up.get(g), steps = 0;
      while (a && a !== g && steps++ < 100) a = up.get(a);
      if (a === g) {
        union(up.get(g), g);
        note("a cycle of ties");
        fixed2 = true;
        break;
      }
    }
    if (fixed2) continue;
    for (const [g, x] of groups) {
      const t = x.ties[0];
      if (!t || !t.words.length) continue;
      const first2 = Math.min(...x.words), w = t.words;
      if (w.some((k, i) => i && k !== w[i - 1] + 1) || w.at(-1) !== first2 - 1) {
        note("the tie words are not a run right before the piece");
        fixed2 = true;
        if (t.p === "none") {
          const k = ties.find((y) => y.wire === t.wire && y.child === t.child);
          k.anchor = t.child;
          break;
        }
        union(t.p, g);
        break;
      }
    }
    if (fixed2) continue;
    const order2 = [...groups.keys()].sort((a, b) => Math.min(...groups.get(a).words, ...groups.get(a).ties[0]?.words ?? []) - Math.min(...groups.get(b).words, ...groups.get(b).ties[0]?.words ?? []));
    const pieces = order2.map((g, i) => ({ id: "P" + (i + 1), g, joint: (groups.get(g).ties[0]?.words ?? []).map((k) => k + 1), words: [...groups.get(g).words].sort((a, b) => a - b).map((k) => k + 1) }));
    const problems = checkCut(text, pieces.map((p) => ({ ...p, kind: "main" })));
    const cross = problems.map((s) => /^(P\d+) crosses the gap .* of (P\d+)$/u.exec(s)).find(Boolean);
    if (cross) {
      const q = pieces.find((p2) => p2.id === cross[1]), p = pieces.find((p2) => p2.id === cross[2]);
      const depth = (g) => {
        let d = 0, a = g;
        while (up.has(a) && d < 100) {
          a = up.get(a);
          d++;
        }
        return d;
      };
      const [deep, other] = depth(q.g) >= depth(p.g) ? [q, p] : [p, q];
      union(up.get(deep.g) ?? other.g, deep.g);
      note("a piece crosses the gap of another");
      continue;
    }
    if (problems.length) {
      note("other: " + problems[0].replace(/\d+/gu, "#"));
      for (const w of wires) union(wires[0].id, w.id);
      continue;
    }
    const pieceOfWord = /* @__PURE__ */ new Map();
    for (const p of pieces) for (const k of [...p.words, ...p.joint]) pieceOfWord.set(k, p);
    const wordOf2 = (id, depth = 0) => {
      const w = byId.get(id);
      if (!w || depth > 8) return null;
      if (w.type === "syntax.clause") {
        const own = w.slots.filter((s) => s.span), verb = own.find((s) => s.key === "verb");
        if (verb) return verb.span[0];
        if (own.length) return Math.min(...own.map((s) => s.span[0]));
        for (const s of refsOf2(w)) if (s.key === "subject" || s.key === "complement") {
          const k = wordOf2(s.ref, depth + 1);
          if (k !== null) return k;
        }
        return null;
      }
      if (w.type === "syntax.nominal") return w.slots.find((s) => s.key === "head")?.span[0] ?? null;
      const conjunction = w.slots.find((s) => s.key === "conjunction");
      if (conjunction) return conjunction.span[0];
      for (const c of conjuncts(w)) {
        const k = wordOf2(c, depth + 1);
        if (k !== null) return k;
      }
      return null;
    };
    const attach = /* @__PURE__ */ new Map(), out = [];
    for (const p of pieces) {
      const t = groups.get(p.g).ties[0];
      let kind = "main";
      if (t) {
        if (t.kind === "rel") {
          const childForm = byId.get(t.child)?.slots.find((s) => s.key === "form")?.value;
          kind = childForm === "nonfinite" ? "nonfinite" : type(t.anchor) === "syntax.clause" ? "sub" : "rel";
          const all = [...p.joint, ...p.words], ws = wordsOf(text);
          const before4 = text.slice(0, ws[Math.min(...all) - 1].start).trimEnd().slice(-1), after = text.slice(ws[Math.max(...all) - 1].end).trimStart()[0];
          if (before4 === "(" && after === ")" || before4 === "[" && after === "]") kind = "paren";
        }
        if (t.p === "none") {
          attach.set(p.id, "none");
          out.push({ id: p.id, kind, joint: p.joint, words: p.words });
          continue;
        }
        let k = wordOf2(t.anchor);
        const parentPiece = pieces.find((x) => x.g === t.p);
        if (k === null || pieceOfWord.get(k + 1) !== parentPiece) {
          const w = byId.get(t.anchor), inParent = [...w?.words ?? []].filter((x) => pieceOfWord.get(x + 1) === parentPiece);
          k = inParent.length ? Math.min(...inParent) : Math.min(...parentPiece.words) - 1;
        }
        attach.set(p.id, k + 1);
      }
      out.push({ id: p.id, kind, joint: p.joint, words: p.words });
    }
    return { pieces: out, attach, merges, clauses: wires.filter((w) => w.type === "syntax.clause").length };
  }
  return null;
}

// strategies/syntactic-segmenter/labels.mjs
var SLOTS = ["none", "subject", "complement", "to", "conjunct", "other"];
function roleTags(text, sop, check = validateSyntax(text, sop)) {
  const n = check.words;
  if (!check.valid) return null;
  const wires = new Map(parseCircuit(sop).map((x) => [x.id, x]));
  const tags = new Array(n).fill(null), starts = new Array(n).fill(0);
  for (const p of check.placements) {
    const w = wires.get(p.wire), type = w.type.replace("syntax.", "");
    let tag = `${type}.${p.key}`;
    if (type === "clause" && p.key === "verb") tag += "." + (w.slots.find((s) => s[0] === "form")?.[1] ?? "declarative");
    for (let i = p.first; i <= p.last; i++) tags[i] = tag;
    starts[p.first] = 1;
  }
  if (tags.some((t) => t === null)) return null;
  return { tags, starts };
}
function wordLabels(text, sop) {
  sop = stripFlag(sop);
  const check = validateSyntax(text, sop);
  if (!check.valid) return null;
  const inp = readerInput(text), n = inp.words.length;
  if (check.words !== n) return null;
  const rt = roleTags(text, sop, check);
  if (!rt) return null;
  const parsed = parseCircuit(sop), byId = new Map(parsed.map((x) => [x.id, { id: x.id, type: x.type, refs: [], vals: [], spans: [] }]));
  for (const x of parsed) for (const [key, raw] of x.slots) if (raw.startsWith("$")) byId.get(x.id).refs.push({ key, ref: raw.slice(1) });
  else if (!raw.startsWith('"')) byId.get(x.id).vals.push({ key, value: raw });
  for (const { wire, key, first: first2, last } of check.placements) byId.get(wire).spans.push({ key, first: first2, last });
  const own = (w) => w.spans.flatMap((s) => Array.from({ length: s.last - s.first + 1 }, (_, k) => s.first + k));
  const np = new Array(n).fill(0);
  for (const w of byId.values()) if (w.type === "syntax.nominal") {
    const ks = new Set(own(w));
    for (const k of ks) np[k] = ks.has(k - 1) ? 2 : 1;
  }
  const rep = (id, depth = 0) => {
    const w = byId.get(id);
    if (!w || depth > 8) return -2;
    if (w.type === "syntax.clause") {
      const v = w.spans.find((s) => s.key === "verb");
      if (v) return v.first;
      if (w.spans.length) return Math.min(...w.spans.map((s) => s.first));
      for (const s of w.refs) if (s.key === "subject" || s.key === "complement") {
        const k = rep(s.ref, depth + 1);
        if (k >= 0) return k;
      }
      return -2;
    }
    if (w.type === "syntax.nominal") return w.spans.find((s) => s.key === "head")?.first ?? -2;
    if (w.type === "syntax.coordination") {
      const c2 = w.spans.find((s) => s.key === "conjunction");
      if (c2) return c2.first;
      for (const s of w.refs) if (s.key === "conjunct") {
        const k = rep(s.ref, depth + 1);
        if (k >= 0) return k;
      }
      return -2;
    }
    return -2;
  };
  const pos = (id) => {
    const w = byId.get(id);
    const o = w ? own(w) : [];
    return o.length ? Math.min(...o) : rep(id);
  };
  const tf = new Array(n).fill(-2), tt = new Array(n).fill(-2);
  for (const w of byId.values()) {
    if (w.type === "syntax.relation") {
      const from = w.refs.find((s) => s.key === "from")?.ref, to = w.refs.find((s) => s.key === "to")?.ref;
      for (const s of w.spans) if (s.key === "marker") {
        tf[s.first] = from ? rep(from) : -2;
        tt[s.first] = to ? rep(to) : -2;
      }
    } else if (w.type === "syntax.coordination") {
      const cs = w.refs.filter((s) => s.key === "conjunct").map((s) => s.ref).sort((a, b) => pos(a) - pos(b));
      for (const s of w.spans) if (s.key === "conjunction") {
        const next = cs.find((c2) => pos(c2) > s.last) ?? cs.at(-1);
        tf[s.first] = cs.length ? rep(cs[0]) : -2;
        tt[s.first] = next ? rep(next) : -2;
      }
    }
  }
  for (const w of byId.values()) if (w.type === "syntax.relation" && !w.spans.some((s) => s.key === "marker")) {
    const from = w.refs.find((s) => s.key === "from")?.ref, to = w.refs.find((s) => s.key === "to")?.ref;
    const k = to ? rep(to) : -2;
    if (k >= 0 && tf[k] === -2 && rt.tags[k] !== "coordination.conjunction" && from) tf[k] = rep(from);
  }
  const slot = new Array(n).fill(-2), keyOf = /* @__PURE__ */ new Map();
  const rank2 = { subject: 1, complement: 2, conjunct: 4, to: 3 };
  for (const w of byId.values()) for (const s of w.refs) {
    const k = w.type === "syntax.clause" && (s.key === "subject" || s.key === "complement") ? s.key : w.type === "syntax.coordination" && s.key === "conjunct" ? "conjunct" : w.type === "syntax.relation" && s.key === "to" ? "to" : "other";
    const old = keyOf.get(s.ref);
    if (!old || old === "other" && k !== "other" || rank2[k] && rank2[old] && rank2[k] < rank2[old]) keyOf.set(s.ref, k);
  }
  for (const w of byId.values()) if (w.type !== "syntax.relation") {
    const k = rep(w.id);
    if (k >= 0 && slot[k] === -2) slot[k] = SLOTS.indexOf(keyOf.get(w.id) ?? "none");
  }
  const c = cutFromCircuit(text, sop);
  const cut = c && c.pieces.map((p) => ({ k: p.kind, j: p.joint, w: p.words, ...c.attach.has(p.id) ? { a: c.attach.get(p.id) } : {} }));
  return { words: inp.words, gaps: inp.gaps.map((g) => g.slice(0, 3)), tags: rt.tags, starts: rt.starts, np, tf, tt, slot, cut };
}

// strategies/brainvss/ensemble.mjs
init_define_process_env();
await init_syntax();
await init_writer();
var MISS_MARGIN = -20;
var GAP_FLOOR = -10;
var ENSEMBLE_FEATURES = [
  "margin",
  "greedy",
  "wires",
  "clauses",
  "cosine",
  "coordinations",
  "relations",
  "fragments",
  "parts",
  "segTag",
  "segStart",
  "segNp",
  "segSlot",
  "segTie",
  "rvssPick",
  "rvssAlt",
  "rvssGap",
  "rvssOverlap",
  "outside",
  "forcedMiss",
  "greedyAgree"
];
function rvssCandidates(text, alts) {
  const byCore = /* @__PURE__ */ new Map();
  for (const a of alts ?? []) {
    let sop, form;
    try {
      sop = writeNodes(text, a.nodes);
    } catch {
      continue;
    }
    if (!validateSyntax(text, sop).valid) continue;
    try {
      form = normalForm(text, sop);
    } catch {
      continue;
    }
    if (!form?.core) continue;
    const c = byCore.get(form.core);
    if (!c || c.score < a.score) byCore.set(form.core, { core: form.core, sop, score: a.score });
  }
  return [...byCore.values()].sort((a, b) => b.score - a.score);
}
function overlap(a, b) {
  const A = new Set(a.split("\n")), B = new Set(b.split("\n"));
  let k = 0;
  for (const x of A) if (B.has(x)) k++;
  return k / (A.size + B.size - k || 1);
}
function ensembleCandidates(pool, cosines, rc, window = 3) {
  const best = pool.length ? Math.max(...pool.map((c) => c.logp)) : 0;
  const pick = rc[0]?.core ?? null;
  const byCore = new Map(rc.map((x) => [x.core, x]));
  const inPool = new Set(pool.map((c) => c.core));
  const list = [
    ...pool.map((c, i) => ({ core: c.core, sop: c.sop, greedy: Number(!!c.greedy), logp: c.logp, cosine: cosines[i] ?? 1, outside: 0 })),
    ...rc.filter((x) => !inPool.has(x.core)).map((x) => ({ core: x.core, sop: x.sop, greedy: 0, logp: x.forced ?? null, cosine: 0, outside: 1 }))
  ];
  const features = list.map((c) => {
    const x = byCore.get(c.core);
    const margin = c.logp === null ? MISS_MARGIN : Math.max(MISS_MARGIN, c.logp - best);
    return {
      margin,
      greedy: c.greedy,
      ...shapeOf2(c.sop),
      cosine: c.cosine,
      rvssPick: Number(!!pick && c.core === pick),
      rvssAlt: Number(!!x && c.core !== pick),
      rvssGap: x ? Math.max(GAP_FLOOR, x.score - rc[0].score) : GAP_FLOOR,
      rvssOverlap: pick ? overlap(c.core, pick) : 0,
      outside: c.outside,
      forcedMiss: Number(c.outside === 1 && c.logp === null),
      greedyAgree: Number(c.greedy === 1 && !!pick && c.core === pick)
    };
  });
  const compete = list.map((c, i) => c.greedy === 1 || byCore.has(c.core) || c.outside === 0 && features[i].margin >= -window);
  return { candidates: list.map(({ core: core2, sop, outside }) => ({ core: core2, sop, outside })), features, compete };
}
function chooseIndex(features, compete, weights) {
  let best = -1, bestScore = -Infinity;
  for (const [i, f] of features.entries()) {
    if (!compete[i]) continue;
    let s = 0;
    for (const [name, w] of Object.entries(weights)) s += w * (f[name] ?? 0);
    if (s > bestScore) {
      bestScore = s;
      best = i;
    }
  }
  return best;
}

// strategies/brainvss/index.mjs
var inputOf = readerInput;
var SELECTOR_FEATURES = [
  "margin",
  "greedy",
  "wires",
  "clauses",
  "cosine",
  "coordinations",
  "relations",
  "fragments",
  "parts",
  "segTag",
  "segStart",
  "segNp",
  "segSlot",
  "segTie"
];
function loadSelector(modelPath) {
  const file = "brainvss/first-reading.json";
  const source = asset(file);
  if (!source) return null;
  const json = JSON.parse(source);
  const old = ["margin", "greedy", "wires", "clauses", "cosine"];
  const flat = json && !json.weights;
  const weights = flat ? json : json?.weights;
  const names = Object.keys(weights ?? {});
  if (!weights || (flat ? names.length !== old.length || !old.every((k) => k in weights) : !names.every((k) => SELECTOR_FEATURES.includes(k))) || !names.every((k) => Number.isFinite(weights[k]))) throw Error("brainvss: invalid selector coefficients in " + file);
  const segmenter = !flat && json.segmenter ? json.segmenter : null;
  if (names.some((k) => k.startsWith("seg")) && segmenter !== ".") throw Error("brainvss: selector needs a segmenter checkpoint: " + file);
  return { weights, window: flat ? Infinity : Number(json.window ?? Infinity), segmenter, star: "cosine" in weights };
}
function loadEnsemble(modelPath) {
  const file = "brainvss/first-reading-ens.json";
  const source = asset(file);
  if (!source) throw Error("brainvss: the ensemble needs " + file);
  const json = JSON.parse(source);
  const names = Object.keys(json.weights ?? {});
  if (!names.length || !names.every((k) => ENSEMBLE_FEATURES.includes(k) && Number.isFinite(json.weights[k]))) throw Error("brainvss: invalid ensemble weights in " + file);
  const segmenter = json.segmenter ? json.segmenter : null;
  if (!segmenter) throw Error("brainvss: the ensemble needs a segmenter: " + file);
  const mode = ["pick", "all", "all-noforce"].includes(json.mode) ? json.mode : "all";
  return { weights: json.weights, window: Number(json.window ?? 3), mode, segmenter };
}
var brainvss = {
  name: "brainvss",
  schema: "syntax",
  get defaultReadings() {
    return Number(define_process_env_default.SOP_NLU_BRAINVSS_READINGS ?? 1);
  },
  async open(options = {}) {
    const env = define_process_env_default;
    const max = Number(options.readings ?? brainvss.defaultReadings);
    if (!(Number.isInteger(max) && max >= 1 && max <= 3)) throw RangeError("brainvss: readings must be 1, 2 or 3");
    const delta = Number(options.delta ?? env.SOP_NLU_BRAINVSS_DELTA ?? 1);
    const beam = Number(options.beam ?? env.SOP_NLU_BRAINVSS_BEAM ?? 8);
    const modelPath = options.modelURL ?? options.modelPath;
    const selector = beam > 1 ? loadSelector(modelPath) : null;
    const ens = beam > 1 && String(options.ensemble ?? env.SOP_NLU_BRAINVSS_ENSEMBLE ?? "0") === "1" ? loadEnsemble(modelPath) : null;
    const lazy = ens !== null && String(options.lazyBeam ?? env.SOP_NLU_BRAINVSS_LAZY_BEAM ?? "0") === "1";
    const preload = [...new Set([selector?.segmenter, ens?.segmenter].filter(Boolean).map((d) => "seg=" + d))];
    if (selector?.star || ens && "cosine" in ens.weights) preload.push("stars");
    const units = readerUnitKinds(options.units ?? []), worker = unitWorker(await openWorker({ ...options, modelURL: modelPath, branchAtoms: options.branchAtoms ?? env.SOP_NLU_BRAINVSS_BRANCH_ATOMS === "1" }));
    let rvssWorker = null;
    if (ens) {
      const { openWorker: openRvss } = await init_rvss().then(() => rvss_exports);
      rvssWorker = await openRvss({ modelUrl: options.rvssModel });
    }
    const hintsOn = !!(options.hints ?? env.SOP_NLU_SEGMENTER_HINTS), hintLog = [];
    const diagnostics = { projector: options.projector ?? "brainvss", device: "cpu", model: worker.ready.model, readings: max, delta, beam, ...ens ? { ensemble: rvssWorker.ready.model } : {} };
    async function segScores(text, list, segmenter) {
      const labels2 = list.map((c) => {
        try {
          const L = wordLabels(text, c.sop);
          return L && { tags: L.tags, starts: L.starts, np: L.np, slot: L.slot, tf: L.tf, tt: L.tt };
        } catch {
          return null;
        }
      });
      const plain = inputOf(text);
      const r = await worker.ask({ seg: { words: plain.words, gaps: plain.gaps.map((g) => g.slice(0, 3)), labels: labels2 }, segmenter });
      if (r.error) throw Error(r.error);
      return r.segScores;
    }
    async function analyse(text) {
      try {
        const input = inputOf(text), groups = units.length ? unitGroups(text, units) : [];
        if (groups.length) input.units = groups;
        if (!input.words.length) throw Object.assign(Error("The message has no words."), { status: "no-graph" });
        const stations = stationPosteriors(text).post;
        const rvssRead = ens ? rvssWorker.ask({ ...input, stations, alts: true }).then((r) => r.error ? [] : rvssCandidates(text, r.alts)).catch(() => []) : null;
        let ensInfo = null;
        async function decode(input2) {
          const request = { ...input2, stations, greedyBranch: 3, nbest: beam, branch: 4, ...hintsOn ? { hints: true } : {} };
          const useBeam = beam > 1 && (selector !== null || max > 1 || ens !== null);
          let res2;
          if (lazy && useBeam) {
            res2 = await worker.ask({ ...request, greedy: true, beam: 0 });
            if (res2.error) throw Error(res2.error);
            const g = candidatePool(text, res2.greedy, null).candidates[0];
            const r0 = g && (await rvssRead)[0];
            if (g && r0 && r0.core === g.core) {
              ensInfo = { lazy: "agree" };
              return { res: res2, readings: [g.sop], greedyError: null };
            }
            const b = await worker.ask({ ...request, greedy: false, beam, reuse: true });
            if (b.error) throw Error(b.error);
            Object.assign(res2, { nbest: b.nbest, nbestError: b.nbestError, ms_beam: b.ms_beam });
          } else res2 = await worker.ask({ ...request, greedy: true, beam: useBeam ? beam : 0 });
          if (res2.error) throw Error(res2.error);
          let { candidates, greedyError: greedyError2 } = candidatePool(text, res2.greedy, res2.nbest);
          if (!useBeam && beam > 1 && !candidates.length) {
            const fallback = await worker.ask({ ...request, greedy: false, beam });
            if (fallback.error) throw Error(fallback.error);
            Object.assign(res2, { nbest: fallback.nbest, nbestError: fallback.nbestError, ms_beam: fallback.ms_beam });
            candidates = candidatePool(text, null, res2.nbest).candidates;
          }
          const rvssAll = ens ? await rvssRead : [];
          if (ens && rvssAll.length) {
            const rc = (ens.mode === "pick" ? rvssAll.slice(0, 1) : rvssAll).map((x) => ({ ...x }));
            const inPool = new Set(candidates.map((c) => c.core));
            const add2 = rc.filter((x) => !inPool.has(x.core));
            if (add2.length && ens.mode !== "all-noforce") {
              const moves = add2.map((c) => {
                try {
                  return derive(text, c.sop, { late: true }).moves;
                } catch {
                  return null;
                }
              });
              const f = await worker.ask({ ...input2, stations, force: moves, beam: 4 });
              if (f.error) throw Error(f.error);
              add2.forEach((x, k) => {
                x.forced = f.forced?.[k] ?? null;
              });
            }
            let cosines = candidates.map(() => 1);
            if (candidates.length > 1 && "cosine" in ens.weights) {
              const r = await worker.ask({ stars: starInputs(text, candidates) });
              if (r.error) throw Error(r.error);
              cosines = r.cosines;
            }
            const E = ensembleCandidates(candidates, cosines, rc, ens.window);
            (await segScores(text, E.candidates, ens.segmenter)).forEach((sc, i) => Object.assign(E.features[i], sc));
            const firstE = chooseIndex(E.features, E.compete, ens.weights);
            const n = candidates.length;
            const poolFirst = selector && n > 1 ? bestIndex(E.features.slice(0, n), cosines, selector.weights, selector.window) : 0;
            ensInfo = { changed: n ? firstE !== poolFirst : true, outside: E.candidates[firstE].outside === 1, rvssAgrees: n > 0 && rvssAll[0].core === candidates[poolFirst].core };
            const rest = n ? readingIndices(candidates, Math.max(poolFirst, 0), max, delta).map((i) => candidates[i].sop) : [];
            const readings3 = [E.candidates[firstE].sop, ...rest.filter((sop) => sop !== E.candidates[firstE].sop)].slice(0, max);
            return { res: res2, readings: readings3, greedyError: greedyError2 };
          }
          let first2 = 0;
          if (selector && candidates.length > 1) {
            let cosines = candidates.map(() => 1);
            if (selector.star) {
              const r = await worker.ask({ stars: starInputs(text, candidates) });
              if (r.error) throw Error(r.error);
              cosines = r.cosines;
            }
            const features = featuresOf(candidates);
            if (selector.segmenter) {
              const labels2 = candidates.map((c) => {
                try {
                  const L = wordLabels(text, c.sop);
                  return L && { tags: L.tags, starts: L.starts, np: L.np, slot: L.slot, tf: L.tf, tt: L.tt };
                } catch {
                  return null;
                }
              });
              const plain = inputOf(text);
              const r = await worker.ask({ seg: { words: plain.words, gaps: plain.gaps.map((g) => g.slice(0, 3)), labels: labels2 }, segmenter: selector.segmenter });
              if (r.error) throw Error(r.error);
              r.segScores.forEach((s, i) => Object.assign(features[i], s));
            }
            first2 = bestIndex(features, cosines, selector.weights, selector.window);
          }
          const readings2 = readingIndices(candidates, first2, max, delta).map((i) => candidates[i].sop);
          return { res: res2, readings: readings2, greedyError: greedyError2 };
        }
        let result = await decode(input);
        let usedOriginalListGaps = false;
        let msGreedy = result.res.ms_greedy, msBeam = result.res.ms_beam ?? null;
        if (!result.readings.length && text.includes("\n")) {
          const original = inputOf(text, { listBoundaries: false });
          if (original.gaps.some((gap2, i) => gap2 !== input.gaps[i])) {
            const retry = await decode(original);
            msGreedy += retry.res.ms_greedy;
            if (msBeam !== null) msBeam += retry.res.ms_beam;
            if (retry.readings.length) {
              result = retry;
              usedOriginalListGaps = true;
            }
          }
        }
        const { res, readings, greedyError } = result;
        if (hintsOn && res.hints) hintLog.push({ text, ...res.hints });
        const info = {
          ...diagnostics,
          ...usedOriginalListGaps ? { usedOriginalListGaps: true } : {},
          ...ensInfo ? { ensembleChoice: ensInfo } : {},
          status: "ok",
          msGreedy,
          msBeam,
          greedyLogp: res.greedy?.logp ?? null,
          nbest: res.nbest?.length ?? null,
          greedyError,
          nbestError: res.nbestError ?? null
        };
        if (!readings.length) throw Object.assign(Error(greedyError ?? res.nbestError ?? "no valid circuit"), { info });
        return { analyses: readings.map((sop) => ({ sop })), analysisDiagnostics: info };
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        return { analyses: [], error: message, analysisDiagnostics: { ...error?.info ?? diagnostics, status: error?.status ?? "error", error: message } };
      }
    }
    const close = async () => {
      await worker.close();
      await rvssWorker?.close();
    };
    const takeHints = () => hintLog.splice(0);
    return { analyse, propose: analyse, close, takeHints, maxReadings: max, cutLongPieces: true, cutShortPieces: ["paren", "line"] };
  }
};

// portableLib/index.mjs
await init_rvss();
await init_stations();
export {
  brainvss,
  checkCircuit,
  checkForm,
  checkSchema,
  compareAlternatives,
  coreOf,
  createGoalSession,
  createReader,
  goalCore,
  goalRules,
  goalSchema,
  goalsOf,
  loadSchema,
  messagesOf,
  parseCircuit,
  parseGoalCircuit,
  rvss,
  stationPosteriors,
  schema as syntaxSchema,
  validateGoals,
  validateSyntax,
  words_exports as words,
  wordsOf,
  writeCircuit
};
