// Sourced SOPLang `k-js` + `knowledgeBase` (`k.words`) Programming Catalogue (`src/jsminibrain/kb-code.mjs`).
// Browser-safe ES module (zero `node:` imports, zero open-class word lists, zero request-to-program mappings).
// Implements `jsMiniBrain.md §2` ("What a knowledge record contains", "Sources for the programming catalogue",
// and "How a search expands"):
//   - Parses verified SOPLang `k-js` wires (`k-js.concept`, `k-js.signature`, `k-js.algorithm`, `k-js.formula`)
//     from `src/jsminibrain/schemas/k-js/catalog.sop`.
//   - Joins `k-js.concept.word_sense` directly with WordNet 3.1 `k.words.<lemma>.<pos>.<n>` in the shared
//     `knowledgeBase` (`src/kb/index.mjs`).
//   - Expands unit dependencies (e.g., `degree` input vs `radian` signature requirement -> `degree_to_radian`
//     formula + mismatch deduction) and preserves ambiguity groups (e.g., `largest_string`: length vs lexicographic).

import {wire, str, atom, ref} from '../vsa/wires.mjs'
import {lemmatiseWord} from '../vendor/nlu/morph.mjs'

export function parseSopWires(sopText) {
  const rows = []
  for (const rawLine of String(sopText ?? '').split('\n')) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    const head = /^@([A-Za-z0-9_.-]+)\s+([A-Za-z][A-Za-z0-9_.-]*)(?=\s|$)/u.exec(line)
    if (!head) continue
    const rest = line.slice(head[0].length)
    const fields = {}
    const multiFields = {}
    for (const m of rest.matchAll(/\s+([a-z_]+)=("(?:[^"\\]|\\.)*"|[^\s"]+)/gu)) {
      const key = m[1]
      const rawVal = m[2]
      const val = rawVal.startsWith('"')
        ? JSON.parse(rawVal)
        : rawVal.startsWith('$')
          ? rawVal.slice(1)
          : /^-?\d+(?:\.\d+)?$/.test(rawVal)
            ? Number(rawVal)
            : rawVal
      if (!multiFields[key]) multiFields[key] = []
      multiFields[key].push(val)
      if (!(key in fields)) fields[key] = val
    }
    rows.push({
      id: head[1],
      type: head[2],
      fields,
      multiFields
    })
  }
  return rows
}

function lemmaFromSenseId(senseId) {
  const m = /^k\.words\.([a-z0-9_-]+)\.(?:noun|verb|adjective|adverb)\.\d+$/i.exec(String(senseId ?? ''))
  return m ? m[1].replace(/_/g, ' ').toLowerCase() : ''
}

export function createCodeKnowledgeBase({kb = null, sopText = ''} = {}) {
  const records = parseSopWires(sopText)
  const byId = new Map(records.map(r => [r.id, r]))
  const conceptsBySense = new Map()
  const conceptsByLemma = new Map()
  const signaturesByConcept = new Map()
  const algorithmsByConcept = new Map()
  const formulasByConcept = new Map()
  const formulasByUnitPair = new Map()
  const byDomain = new Map()

  for (const rec of records) {
    const dom = rec.fields.domain || rec.fields.owner_type || 'general'
    if (!byDomain.has(dom)) byDomain.set(dom, [])
    byDomain.get(dom).push(rec)

    if (rec.type === 'k-js.concept') {
      for (const senseId of rec.multiFields.word_sense ?? []) {
        const sKey = String(senseId).toLowerCase()
        if (!conceptsBySense.has(sKey)) conceptsBySense.set(sKey, [])
        conceptsBySense.get(sKey).push(rec)
        const lem = lemmaFromSenseId(sKey)
        if (lem) {
          if (!conceptsByLemma.has(lem)) conceptsByLemma.set(lem, [])
          conceptsByLemma.get(lem).push(rec)
        }
      }
    } else if (rec.type === 'k-js.signature') {
      const cid = String(rec.fields.concept ?? '')
      if (!signaturesByConcept.has(cid)) signaturesByConcept.set(cid, [])
      signaturesByConcept.get(cid).push(rec)
    } else if (rec.type === 'k-js.algorithm') {
      const cid = String(rec.fields.concept ?? '')
      if (!algorithmsByConcept.has(cid)) algorithmsByConcept.set(cid, [])
      algorithmsByConcept.get(cid).push(rec)
    } else if (rec.type === 'k-js.formula') {
      const cid = String(rec.fields.concept ?? '')
      if (!formulasByConcept.has(cid)) formulasByConcept.set(cid, [])
      formulasByConcept.get(cid).push(rec)
      const uKey = `${rec.fields.input_unit ?? ''}->${rec.fields.output_unit ?? ''}`
      if (!formulasByUnitPair.has(uKey)) formulasByUnitPair.set(uKey, [])
      formulasByUnitPair.get(uKey).push(rec)
    }
  }

  async function resolveTermConcepts(rawTerm) {
    const clean = String(rawTerm ?? '').trim().toLowerCase()
    if (!clean) return []
    const hits = new Map()

    // 1. Direct SOPLang record ID or API name
    if (byId.has(clean)) {
      const rec = byId.get(clean)
      hits.set(rec.id, rec)
    }
    for (const rec of records) {
      if (
        String(rec.fields.name ?? '').toLowerCase() === clean ||
        String(rec.fields.api ?? '').toLowerCase().includes(clean)
      ) {
        if (rec.type === 'k-js.concept') hits.set(rec.id, rec)
        else if (rec.fields.concept && byId.has(rec.fields.concept)) {
          const c = byId.get(rec.fields.concept)
          hits.set(c.id, c)
        }
      }
    }

    // 2. Shared `knowledgeBase` WordNet 3.1 `lookupWordNetSenses` join on `k.words.*` sense anchors
    if (kb?.lookupWordNetSenses) {
      const senses = await kb.lookupWordNetSenses(clean)
      for (const s of senses ?? []) {
        const sId = String(s.id ?? '').toLowerCase()
        for (const c of conceptsBySense.get(sId) ?? []) {
          hits.set(c.id, c)
        }
      }
    }

    // 3. Direct sense-ID lemma projection from `k.words.<lemma>.*` anchors in `catalog.sop` (including morphological comparative/superlative/inflected forms)
    const forms = new Set([clean, ...(lemmatiseWord(clean) ?? [])])
    if (clean.endsWith('est') && clean.length > 5) {
      forms.add(clean.slice(0, -3))
      forms.add(clean.slice(0, -2))
    } else if (clean.endsWith('er') && clean.length > 4) {
      forms.add(clean.slice(0, -2))
      forms.add(clean.slice(0, -1))
    }
    for (const f of forms) {
      for (const c of conceptsByLemma.get(f) ?? []) {
        hits.set(c.id, c)
      }
    }

    return [...hits.values()]
  }

  async function findRecords(query, domain = 'all') {
    const concepts = await resolveTermConcepts(query)
    const out = []
    const seen = new Set()
    const pushRec = r => {
      if (!r || seen.has(r.id)) return
      if (domain && domain !== 'all' && domain !== 'kbdom.all') {
        const normDom = String(domain).replace(/^kbdom\./, '')
        const recDom = String(r.fields.domain || r.fields.owner_type || '')
        if (normDom && recDom && normDom !== recDom) {
          // also check parent concept domain
          const parentC = r.fields.concept ? byId.get(r.fields.concept) : null
          if (!parentC || parentC.fields.domain !== normDom) return
        }
      }
      seen.add(r.id)
      out.push(r)
    }
    for (const c of concepts) {
      pushRec(c)
      for (const s of signaturesByConcept.get(c.id) ?? []) pushRec(s)
      for (const a of algorithmsByConcept.get(c.id) ?? []) pushRec(a)
      for (const f of formulasByConcept.get(c.id) ?? []) pushRec(f)
    }
    return {
      status: out.length > 0 ? 'found' : 'miss',
      query: String(query ?? ''),
      domain,
      records: out
    }
  }

  function getRecord(recordId) {
    const clean = String(recordId ?? '').replace(/^@/, '')
    return byId.get(clean) ?? null
  }

  // Bidirectional Retrieval <-> Deduction expansion (`jsMiniBrain.md §2` "How a search expands"):
  //   1. Starts from tokens/concepts in `reading` + project state;
  //   2. Expands linked signatures, algorithms, and mathematical formulas;
  //   3. Detects unit mismatches (e.g., `degree` in request vs `radian` on trigonometric signatures) and
  //      automatically queues the bridging conversion formula (`degree_to_radian`) with explicit premises!
  //   4. Detects ambiguity groups (e.g., `largest_string`: length vs alphabetical order) when input type is
  //      `list` of strings and examples do not disambiguate!
  async function retrieveAndDeduceForRequest(reading, {maxConcepts = 10} = {}) {
    const candidateTerms = new Set()
    for (const cl of reading?.clauses ?? []) {
      for (const ch of cl.chunks ?? []) {
        for (const tok of String(ch.text ?? '').split(/\s+/)) {
          const clean = tok.replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, '').toLowerCase()
          if (clean.length >= 3) candidateTerms.add(clean)
        }
      }
    }

    const matchedConcepts = new Map()
    const promptOrigins = new Map()
    for (const term of candidateTerms) {
      const list = await resolveTermConcepts(term)
      for (const c of list) {
        if (!matchedConcepts.has(c.id) && matchedConcepts.size < maxConcepts) {
          matchedConcepts.set(c.id, c)
          promptOrigins.set(c.id, term)
        }
      }
    }

    const retrievedRecords = []
    const seenRecIds = new Set()
    const addRec = (rec, promptedBy) => {
      if (!rec || seenRecIds.has(rec.id)) return
      seenRecIds.add(rec.id)
      retrievedRecords.push({...rec, promptedBy})
    }

    const observedUnits = new Set()
    if (candidateTerms.has('degree') || candidateTerms.has('degrees')) observedUnits.add('degree')
    if (candidateTerms.has('radian') || candidateTerms.has('radians')) observedUnits.add('radian')
    if (candidateTerms.has('kilometre') || candidateTerms.has('kilometres') || candidateTerms.has('kilometer') || candidateTerms.has('kilometers')) {
      observedUnits.add('kilometre')
    }

    for (const [cid, c] of matchedConcepts.entries()) {
      const origin = promptOrigins.get(cid) ?? 'request'
      addRec(c, origin)
      for (const sig of signaturesByConcept.get(cid) ?? []) addRec(sig, cid)
      for (const alg of algorithmsByConcept.get(cid) ?? []) addRec(alg, cid)
      for (const frm of formulasByConcept.get(cid) ?? []) addRec(frm, cid)
    }

    // Deduction pass + second-hop Retrieval for unit mismatches (`degree` vs `radian`) and mutation warnings
    const deductions = []
    const ambiguities = []

    for (const rec of [...retrievedRecords]) {
      if (rec.type === 'k-js.signature' && rec.fields.input_unit) {
        const reqUnit = String(rec.fields.input_unit)
        for (const actualUnit of observedUnits) {
          if (actualUnit !== reqUnit) {
            const bridgeKey = `${actualUnit}->${reqUnit}`
            const bridges = formulasByUnitPair.get(bridgeKey) ?? []
            for (const b of bridges) addRec(b, `mismatch:${actualUnit}->${reqUnit}`)
            deductions.push({
              id: `ded.unit.${deductions.length + 1}`,
              kind: 'unit_mismatch',
              actualUnit,
              requiredUnit: reqUnit,
              signatureId: rec.id,
              bridgeIds: bridges.map(b => b.id),
              premises: [rec.id, ...bridges.map(b => b.id)]
            })
          }
        }
      }
      if (rec.type === 'k-js.signature' && String(rec.fields.mutates) === 'true') {
        deductions.push({
          id: `ded.mut.${deductions.length + 1}`,
          kind: 'mutating_api_warning',
          signatureId: rec.id,
          api: rec.fields.api,
          premises: [rec.id]
        })
      }
      if (rec.type === 'k-js.algorithm' && rec.fields.requires_property) {
        deductions.push({
          id: `ded.inv.${deductions.length + 1}`,
          kind: 'algorithm_invariant',
          algorithmId: rec.id,
          requiresProperty: rec.fields.requires_property,
          failureCondition: rec.fields.failure_condition,
          premises: [rec.id]
        })
      }
    }

    // Group competing interpretations by `ambiguity_group` (e.g., `largest_string`: length vs alphabetical)
    const ambGroups = new Map()
    for (const rec of retrievedRecords) {
      if (rec.type === 'k-js.concept' && rec.fields.ambiguity_group) {
        const g = String(rec.fields.ambiguity_group)
        if (!ambGroups.has(g)) ambGroups.set(g, [])
        ambGroups.get(g).push(rec)
      }
    }
    const hasStringInput =
      candidateTerms.has('string') ||
      candidateTerms.has('strings') ||
      candidateTerms.has('word') ||
      candidateTerms.has('words') ||
      (reading?.examples ?? []).some(e =>
        e.inputs?.some(inp => typeof inp === 'string' || (Array.isArray(inp) && inp.some(x => typeof x === 'string')))
      )
    for (const [groupName, members] of ambGroups.entries()) {
      if (members.length >= 2 && (groupName !== 'largest_string' || hasStringInput)) {
        ambiguities.push({
          id: `amb.${ambiguities.length + 1}`,
          group: groupName,
          candidates: members.map(m => ({id: m.id, name: m.fields.name, source: m.fields.source}))
        })
      }
    }

    // Emit compact selectable `kb.record` & `wm.js.deduction` & `wm.js.doubt` wires
    const kbWires = []
    for (const rec of retrievedRecords.slice(0, 12)) {
      kbWires.push(
        wire(
          `kb.${rec.id}`,
          'kb.js.record',
          atom('recType', rec.type),
          atom('domain', String(rec.fields.domain || rec.fields.owner_type || 'general')),
          atom('mutates', String(rec.fields.mutates ?? 'false')),
          str('name', String(rec.fields.name || rec.fields.api || rec.id))
        )
      )
    }
    for (const ded of deductions.slice(0, 8)) {
      kbWires.push(
        wire(
          ded.id,
          'wm.js.deduction',
          atom('kind', ded.kind),
          atom('actualUnit', String(ded.actualUnit || 'none')),
          atom('requiredUnit', String(ded.requiredUnit || 'none'))
        )
      )
    }
    for (const amb of ambiguities.slice(0, 4)) {
      kbWires.push(
        wire(
          amb.id,
          'wm.js.doubt',
          atom('group', amb.group),
          atom('candidateCount', String(amb.candidates.length))
        )
      )
    }

    return {
      retrievedRecords,
      deductions,
      ambiguities,
      kbWires
    }
  }

  return {
    recordCount: records.length,
    records,
    findRecords,
    getRecord,
    resolveTermConcepts,
    retrieveAndDeduceForRequest
  }
}
