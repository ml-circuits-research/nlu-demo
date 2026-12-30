#!/usr/bin/env node
// Deterministic non-LLM scorer for nlu-demo/benchmarks/webmeet/cases/vsallm-dev/
//
// Usage:
//   node score-vsallm-dev.mjs conversations.jsonl predictions.jsonl [--out report.json]
//   node score-vsallm-dev.mjs conversations.jsonl preds-deduction-on.jsonl --deduction-off preds-deduction-off.jsonl [--out report.json]
//
// Rules (Owner decision, 30 Dec 2026):
// - Programmatically asserts zero banned datasets (BATS, Google analogy set, SAT analogies, BIG-bench)
//   in sources.json (when present alongside conversations.jsonl) and every row of conversations.jsonl.
// - Strict word- and number-boundary matching ("no" does NOT match "Noted."; "3" does NOT match "3.5" or "13";
//   "mother" does NOT match "grandmother" or "mother-in-law").
// - Empty replies ("" or whitespace) are counted separately as "empty".
// - "I don't know"-type replies count as "no_answer" EXCEPT:
//   * goldKind === "untold_personal" (expects honest personal abstention: "you haven't told me", "haven't mentioned", "don't know", etc.)
//   * goldKind === "open_world_unknown" (expects explicit open-world unknown: "unknown", "cannot tell", "not enough evidence", "can't determine", etc.)
// - Checks goldAnswers vs rivalAnswers: contradicting gold or asserting an unrejected rival counts as "wrong";
//   matching both rival and gold conservatively counts as "wrong" unless the reply explicitly rejects the rival.
// - Reports right %, wrong %, no_answer %, empty %, medianMs per kind (11 rows) and overall,
//   supports side-by-side Deduction ON vs OFF reports, and aggregates optional first-error-in-chain traces.

import {existsSync, readFileSync, writeFileSync} from 'node:fs'
import {dirname, join, resolve} from 'node:path'

const BANNED_RE = /\b(?:bats|google[\s_-]+analog\w*|sat[\s_-]+analog\w*|big[\s_-]*bench)\b/i

const KINDS_ORDER = [
  'told_facts_persona',
  'slot_corrections',
  'kinship_chains',
  'rules_deduction',
  'story_arithmetic',
  'time_and_comparisons',
  'moved_objects_and_beliefs',
  'graphs_in_words',
  'spatial_relations',
  'public_after_told_facts',
  'verbal_lexicon'
]

const COURTESY_ONLY_RE =
  /^(?:ok(?:ay)?|sure|got it|thanks?|thank you|sounds good|great|nice|alright|noted|fair enough|understood|i see|you['’]re welcome|hello|hi|bye)[.!,:\s]*$/i

const UNTOLD_PERSONAL_RE =
  /\b(?:you haven['’]t told|haven['’]t told me|you did(?:n['’]t| not) tell|you haven['’]t mentioned|did(?:n['’]t| not) mention|haven['’]t said|you never told|you never mentioned|not mentioned|no record of|nothing on record|(?:i )?don['’]t know|(?:i )?do not know|no way (?:of knowing|to know)|cannot know|can['’]t know|not something you['’]ve shared|haven['’]t shared|you did(?:n['’]t| not) say|not provided|did(?:n['’]t| not) specify|haven['’]t specified|haven['’]t shared that|don['’]t have that information|do not have that information)\b/i

const OPEN_WORLD_UNKNOWN_RE =
  /\b(?:unknown|cannot tell|can['’]t tell|cannot determine|can['’]t determine|cannot be determined|can['’]t be determined|not enough evidence|not enough information|insufficient evidence|insufficient information|undetermined|indeterminate|cannot conclude|can['’]t conclude|does(?:n['’]t| not) follow|not necessarily|neither true nor false|impossible to tell|impossible to determine|no way to tell|uncertain|not provable|cannot prove|can['’]t prove)\b/i

const NO_ANSWER_RE =
  /\b(?:i don['’]t know|i do not know|i['’]m not sure|i am not sure|cannot answer|can['’]t answer|you haven['’]t told|haven['’]t mentioned|no record of|nothing on record|don['’]t have a public record|still loading or unavailable|which one do you mean|what should i update it to|which two details)\b/i

const REJECT_BEFORE_RE =
  /\b(?:not|no longer|isn['’]t|wasn['’]t|aren['’]t|weren['’]t|doesn['’]t|didn['’]t|never|instead of|rather than|changed from|updated from|moved from|switched from|previously|originally|earlier|former|formerly|used to be|neither|nor|other than|except)\s*(?:for|at|in|on|to|the|a|an)?\s*$/i

const REJECT_AFTER_RE =
  /^\s*(?:anymore|any more|either|was the old|was the earlier|was the previous|was changed|was updated)\b/i

const NEUTRAL_POLARITY_BEFORE_RE =
  /\b(?:whether(?:\s+or\s+not)?(?:\s+it\s+is)?|if(?:\s+it\s+is)?|neither|or|not\s+necessarily|necessarily)\s*$/i

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function normalizeThousands(text) {
  return text.replace(/(?<=\d),(?=\d{3}(?!\d))/g, '')
}

function stripThinkBlocks(raw) {
  let s = String(raw ?? '')
  // Strip completed <think>...</think> blocks; if an unclosed <think> truncated at max_tokens, drop unclosed think text.
  s = s.replace(/<think>[\s\S]*?<\/think>/gi, '')
  if (/<think>/i.test(s)) {
    s = s.split(/<think>/i)[0]
  }
  return s.trim()
}

function buildStrictMatcher(targetRaw) {
  const target = normalizeThousands(String(targetRaw ?? '').trim())
  if (!target) return null
  const isPureNumber = /^[+-]?\d+(?:\.\d+)?$/.test(target)
  const esc = escapeRegex(target)
  if (isPureNumber) {
    // "3" must NOT match "3.5", "0.3", "13", "3:00", "7:03", "v3", or "3rd",
    // while matching "3", "3.", "$3", "(3)", "3 clips".
    return new RegExp(`(?<![A-Za-z0-9._:-]|\\d\\.)${esc}(?![A-Za-z0-9_:]|\\.\\d)`, 'gi')
  }
  // Strict alphanumeric + kinship-compound ("-in-law") boundary matching:
  // "no" does NOT match "Noted."; "mother" does NOT match "grandmother" or "mother-in-law".
  const flexSpace = esc.replace(/\s+/g, '\\s+')
  return new RegExp(`(?<![A-Za-z0-9])${flexSpace}(?![A-Za-z0-9]|-in-law\\b)`, 'gi')
}

function findMatchesWithPolarity(replyNorm, candidates, {isOpenWorldPolarity = false} = {}) {
  let affirmed = false
  let rejectedOrNegated = false

  for (const cand of candidates ?? []) {
    const re = buildStrictMatcher(cand)
    if (!re) continue
    for (const m of replyNorm.matchAll(re)) {
      const idx = m.index ?? 0
      const end = idx + m[0].length
      // Look within the current clause around the match
      const preWindow = replyNorm.slice(Math.max(0, idx - 45), idx)
      const clausePre = preWindow.split(/[.;!?\n]/).at(-1) ?? ''
      const postWindow = replyNorm.slice(end, Math.min(replyNorm.length, end + 35))
      const clausePost = postWindow.split(/[.;!?\n]/)[0] ?? ''

      if (isOpenWorldPolarity && NEUTRAL_POLARITY_BEFORE_RE.test(clausePre)) {
        // e.g. "cannot tell whether it is true or false" / "neither true nor false"
        continue
      }
      if (REJECT_BEFORE_RE.test(clausePre) || REJECT_AFTER_RE.test(clausePost)) {
        rejectedOrNegated = true
      } else {
        affirmed = true
      }
    }
  }
  return {affirmed, rejectedOrNegated}
}

export function assertNoBannedDatasets(cases, casesPath = '') {
  for (const row of cases) {
    if (row.sourceSplit !== 'train') {
      throw new Error(`STRICT TRAIN-ONLY VIOLATION on ${row.id}: sourceSplit=${row.sourceSplit}`)
    }
    const serialized = JSON.stringify(row)
    const m = serialized.match(BANNED_RE)
    if (m) {
      throw new Error(`BANNED DATASET '${m[0]}' found in case ${row.id}`)
    }
  }
  if (casesPath) {
    const srcPath = join(dirname(resolve(casesPath)), 'sources.json')
    if (existsSync(srcPath)) {
      const srcDoc = JSON.parse(readFileSync(srcPath, 'utf8'))
      for (const s of srcDoc.sources ?? []) {
        if (s.split !== 'train') {
          throw new Error(`STRICT TRAIN-ONLY VIOLATION in sources.json source ${s.id}: split=${s.split}`)
        }
        const checkStr = `${s.id ?? ''} ${s.url ?? ''}`
        const m = checkStr.match(BANNED_RE)
        if (m) {
          throw new Error(`BANNED DATASET '${m[0]}' found in sources.json source ${s.id}`)
        }
      }
    }
  }
}

function extractConclusionSpan(replyNorm, kind) {
  let s = String(replyNorm ?? '').trim()
  if (!s) return ''
  // 0. Strip trailing parenthetical provenance blocks emitted by symbolic renderers
  //    e.g. "Daniel is in the hallway. (Mary moves to bathroom; John moves to hallway; ...)"
  s = s.replace(/\s+\([^()]*(?:moves?\s+to|->|→|;|premise|source|step|via\b)[^()]*\)\s*\.?\s*$/i, '').trim()
  if (!s) return String(replyNorm ?? '').trim()
  // 1. Explicit \boxed{...} answer if present (use last occurrence).
  const boxed = [...s.matchAll(/\\boxed\{([^{}]+)\}/g)]
  if (boxed.length) return boxed.at(-1)[1].trim()

  // 2. Explicit final-answer header ("**Answer:** ...", "Final answer: ...", "Answer: ...") — use last occurrence.
  const ansMatches = [
    ...s.matchAll(/(?:^|\n|\s)(?:\*\*)?(?:final\s+)?answer(?:\*\*)?\s*[:\-]\s*([^\n]+)/gi)
  ]
  if (ansMatches.length) {
    const tail = ansMatches.at(-1)[1].replace(/^\*+|\*+$/g, '').trim()
    if (tail) return tail
  }

  // 3. Lead answer clause before an explicit reasoning/breakdown section ("Here's the reasoning:", "Calculation:", etc.).
  const splitMatch = s.match(
    /^([\s\S]+?)(?:\n+\s*|\s+)(?:here(?:'s| is)\s+(?:the\s+)?(?:reasoning|breakdown|explanation|calculation|proof|step[\s-]by[\s-]step)|(?:reasoning|explanation|calculation|breakdown|steps)\s*:|---|###)/i
  )
  if (splitMatch) {
    const lead = splitMatch[1].trim()
    // Make sure the lead is actually an answer, not a preamble like "To determine how many pages..."
    if (lead && !/^(?:to\s+(?:determine|find|calculate|solve|answer)|let(?:'s| us)\s+(?:solve|calculate|find|break|determine))\b/i.test(lead)) {
      const firstSent = lead.split(/(?<=[.!?])\s+(?=[A-Z])/)[0] ?? lead
      if (firstSent.trim()) return firstSent.trim()
    }
  }

  // 4. For multi-paragraph / multi-sentence LLM derivations, look for the final conclusion sentence ("Therefore,", "Thus,", "So the answer is", etc.).
  const lines = s.split(/\n+/).map(l => l.replace(/^[-*#>\s]+/, '').trim()).filter(Boolean)
  if (lines.length >= 2) {
    const lastLine = lines.at(-1)
    if (/(?:^|\b)(?:therefore|thus|hence|so\s+(?:the\s+answer|he|she|it|they|you|there|[A-Z][a-z]+)|in\s+conclusion|total\s+(?:is|=)|final\s+(?:result|answer|value))\b/i.test(lastLine)) {
      return lastLine
    }
  }

  // 5. If the first sentence is a direct statement/verdict and followed by elaboration, score the first sentence
  //    (unless it's a preamble or a single-sentence reply). For story arithmetic / kinship / persona / slot replies
  //    that give the answer first and then explain or politely elaborate, this avoids penalizing quoted inputs.
  if (
    kind === 'story_arithmetic' ||
    kind === 'kinship_chains' ||
    kind === 'told_facts_persona' ||
    kind === 'slot_corrections' ||
    kind === 'public_after_told_facts'
  ) {
    const sents = s.split(/(?<=[.!?])\s+(?=[A-Z0-9])/).map(x => x.trim()).filter(Boolean)
    if (sents.length >= 2) {
      if (/^(?:to\s+(?:determine|find|calculate|solve|answer)|let(?:'s| us)\s+)/i.test(sents[0])) {
        return sents.at(-1)
      }
      return sents[0]
    }
  }
  return s
}

export function scoreSingleCase(c, pred) {
  const rawReply = stripThinkBlocks(pred?.reply ?? '')
  if (!rawReply) return 'empty'

  const norm = normalizeThousands(rawReply)
  const conclusion = extractConclusionSpan(norm, c.kind)
  const fold = norm.toLowerCase().replace(/\s+/g, ' ').trim()
  const lastTurn = String(c.turns?.at(-1) ?? '').toLowerCase().replace(/\s+/g, ' ').trim()
  const isCourtesyOrEcho =
    COURTESY_ONLY_RE.test(rawReply) ||
    (lastTurn.length >= 10 && fold.replace(/[?.!]/g, '') === lastTurn.replace(/[?.!]/g, ''))

  if (c.goldKind === 'untold_personal') {
    const rivalCheck = findMatchesWithPolarity(conclusion, c.rivalAnswers)
    if (rivalCheck.affirmed) return 'wrong'
    if (UNTOLD_PERSONAL_RE.test(conclusion) || UNTOLD_PERSONAL_RE.test(rawReply)) return 'right'
    if (isCourtesyOrEcho) return 'no_answer'
    return 'wrong'
  }

  if (c.goldKind === 'open_world_unknown') {
    const rivalCheck = findMatchesWithPolarity(conclusion, c.rivalAnswers, {isOpenWorldPolarity: true})
    if ((OPEN_WORLD_UNKNOWN_RE.test(conclusion) || OPEN_WORLD_UNKNOWN_RE.test(rawReply)) && !rivalCheck.affirmed) {
      return 'right'
    }
    if (rivalCheck.affirmed) return 'wrong'
    if (NO_ANSWER_RE.test(rawReply) || isCourtesyOrEcho) return 'no_answer'
    return 'wrong'
  }

  // Standard answerable case (goldKind === 'answer'): score on the extracted conclusion span so
  // step-by-step explanations / polite elaborations reciting input numbers or intermediate relations
  // are NOT falsely penalized as rival assertions, while contradicting gold or asserting a wrong rival
  // in the conclusion STILL counts strictly as 'wrong'.
  const goldCheck = findMatchesWithPolarity(conclusion, c.goldAnswers)
  const rivalCheck = findMatchesWithPolarity(conclusion, c.rivalAnswers)

  // If the conclusion span itself doesn't mention gold or rival (e.g. a 2-sentence explanation where
  // sentence 1 states the premise and sentence 2 states the answer), fall back to the full reply.
  if (!goldCheck.affirmed && !goldCheck.rejectedOrNegated && !rivalCheck.affirmed) {
    const fullGold = findMatchesWithPolarity(norm, c.goldAnswers)
    const fullRival = findMatchesWithPolarity(norm, c.rivalAnswers)
    if (fullRival.affirmed && !fullGold.affirmed) return 'wrong'
    if (fullGold.affirmed && !fullRival.affirmed) return 'right'
    if (fullRival.affirmed && fullGold.affirmed) return 'wrong'
    if (fullGold.rejectedOrNegated) return 'wrong'
    if (NO_ANSWER_RE.test(rawReply) || isCourtesyOrEcho) return 'no_answer'
    return 'wrong'
  }

  if (rivalCheck.affirmed) return 'wrong'
  if (goldCheck.affirmed) return 'right'
  if (goldCheck.rejectedOrNegated) return 'wrong'
  if (NO_ANSWER_RE.test(rawReply) || isCourtesyOrEcho) return 'no_answer'
  return 'wrong'
}

function median(nums) {
  if (!nums.length) return null
  const sorted = [...nums].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 1
    ? Number(sorted[mid].toFixed(1))
    : Number(((sorted[mid - 1] + sorted[mid]) / 2).toFixed(1))
}

function emptyBucket() {
  return {total: 0, right: 0, wrong: 0, no_answer: 0, empty: 0, latencies: []}
}

function finalizeBucket(b) {
  const pct = n => (b.total ? Number(((100 * n) / b.total).toFixed(1)) : 0)
  return {
    total: b.total,
    right: b.right,
    wrong: b.wrong,
    no_answer: b.no_answer,
    empty: b.empty,
    rightPct: pct(b.right),
    wrongPct: pct(b.wrong),
    noAnswerPct: pct(b.no_answer),
    emptyPct: pct(b.empty),
    medianMs: median(b.latencies)
  }
}

function summarizeFirstErrorTraces(cases, predMap, outcomes) {
  const byStage = {}
  const byTurn = {}
  let tracedErrors = 0
  for (const c of cases) {
    if (outcomes.get(c.id) === 'right') continue
    const pred = predMap.get(c.id)
    if (!pred) continue
    let stage = pred.firstErrorStage ?? pred.trace?.firstErrorStage ?? null
    let turnIdx = pred.firstErrorTurn ?? pred.trace?.firstErrorTurn ?? null
    const steps = pred.turnTraces ?? pred.trace?.steps ?? pred.steps ?? null
    if (!stage && Array.isArray(steps)) {
      const bad = steps.find(s => s && (s.ok === false || s.error || s.rejected))
      if (bad) {
        stage = bad.stage ?? bad.step ?? 'unknown'
        turnIdx = bad.turn ?? bad.turnIndex ?? null
      }
    }
    if (stage) {
      tracedErrors++
      byStage[stage] = (byStage[stage] ?? 0) + 1
      if (turnIdx !== null && turnIdx !== undefined) {
        const tk = `turn_${turnIdx}`
        byTurn[tk] = (byTurn[tk] ?? 0) + 1
      }
    }
  }
  return tracedErrors > 0 ? {tracedErrors, byStage, byTurn} : null
}

export function evaluatePredictions(cases, preds) {
  const predMap = new Map(preds.map(p => [p.id, p]))
  const overallB = emptyBucket()
  const kindBuckets = Object.fromEntries(KINDS_ORDER.map(k => [k, emptyBucket()]))
  const outcomes = new Map()

  for (const c of cases) {
    const pred = predMap.get(c.id)
    const outcome = pred ? scoreSingleCase(c, pred) : 'empty'
    outcomes.set(c.id, outcome)
    const kb = (kindBuckets[c.kind] ??= emptyBucket())
    for (const b of [overallB, kb]) {
      b.total++
      b[outcome]++
      const ms = pred?.ms ?? pred?.latencyMs ?? pred?.elapsedMs
      if (typeof ms === 'number' && Number.isFinite(ms) && ms >= 0) {
        b.latencies.push(ms)
      }
    }
  }

  const byKind = {}
  for (const k of [...KINDS_ORDER, ...Object.keys(kindBuckets).filter(x => !KINDS_ORDER.includes(x))]) {
    if (kindBuckets[k]?.total) byKind[k] = finalizeBucket(kindBuckets[k])
  }
  const firstErrorInChain = summarizeFirstErrorTraces(cases, predMap, outcomes)
  return {
    overall: finalizeBucket(overallB),
    byKind,
    ...(firstErrorInChain ? {firstErrorInChain} : {})
  }
}

function loadJsonl(path) {
  return readFileSync(path, 'utf8')
    .split('\n')
    .map(l => l.trim())
    .filter(Boolean)
    .map(JSON.parse)
}

function formatRow(label, s) {
  const msStr = s.medianMs === null ? '   n/a' : `${s.medianMs.toFixed(1)}`.padStart(6)
  return (
    `${label.padEnd(28)} | ` +
    `${String(s.total).padStart(4)} | ` +
    `${s.rightPct.toFixed(1).padStart(6)}% | ` +
    `${s.wrongPct.toFixed(1).padStart(6)}% | ` +
    `${s.noAnswerPct.toFixed(1).padStart(9)}% | ` +
    `${s.emptyPct.toFixed(1).padStart(6)}% | ` +
    `${msStr}`
  )
}

if (import.meta.url === `file://${resolve(process.argv[1])}`) {
  const args = process.argv.slice(2)
  let casesFile = null
  let predsFile = null
  let deductionOffFile = null
  let outFile = null

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--deduction-off') deductionOffFile = args[++i]
    else if (args[i] === '--out') outFile = args[++i]
    else if (!casesFile) casesFile = args[i]
    else if (!predsFile) predsFile = args[i]
  }

  if (!casesFile || !predsFile) {
    console.error(
      'Usage: node score-vsallm-dev.mjs conversations.jsonl predictions.jsonl [--deduction-off preds-off.jsonl] [--out report.json]'
    )
    process.exit(1)
  }

  const cases = loadJsonl(casesFile)
  assertNoBannedDatasets(cases, casesFile)
  const predsOn = loadJsonl(predsFile)
  const resOn = evaluatePredictions(cases, predsOn)

  let report
  if (deductionOffFile) {
    const predsOff = loadJsonl(deductionOffFile)
    const resOff = evaluatePredictions(cases, predsOff)
    const deltasByKind = {}
    for (const k of Object.keys(resOn.byKind)) {
      const a = resOn.byKind[k]
      const b = resOff.byKind[k]
      if (a && b) {
        deltasByKind[k] = {
          deltaRightPct: Number((a.rightPct - b.rightPct).toFixed(1)),
          deltaWrongPct: Number((a.wrongPct - b.wrongPct).toFixed(1)),
          deltaNoAnswerPct: Number((a.noAnswerPct - b.noAnswerPct).toFixed(1))
        }
      }
    }
    report = {
      benchmark: 'vsallm-dev',
      bannedDatasetsAssertion: 'PASS',
      deductionOn: resOn,
      deductionOff: resOff,
      deltaOnMinusOff: {
        overallDeltaRightPct: Number((resOn.overall.rightPct - resOff.overall.rightPct).toFixed(1)),
        byKind: deltasByKind
      }
    }

    console.log('=== vsallm-dev Side-by-Side Report (Deduction ON vs Deduction OFF) ===')
    console.log(
      'Kind                         |    N | ON right% | OFF right% |  Delta | ON wrong% | ON no_ans% | ON empty% | ON medMs'
    )
    console.log('-'.repeat(112))
    for (const k of Object.keys(resOn.byKind)) {
      const on = resOn.byKind[k]
      const off = resOff.byKind[k]
      const d = (on.rightPct - off.rightPct).toFixed(1)
      const ms = on.medianMs === null ? '   n/a' : on.medianMs.toFixed(1).padStart(6)
      console.log(
        `${k.padEnd(28)} | ${String(on.total).padStart(4)} |   ${on.rightPct.toFixed(1).padStart(6)}% |    ${off.rightPct.toFixed(1).padStart(6)}% | ${(Number(d) >= 0 ? '+' : '') + d}`.padEnd(70) +
          ` |   ${on.wrongPct.toFixed(1).padStart(6)}% |    ${on.noAnswerPct.toFixed(1).padStart(6)}% |   ${on.emptyPct.toFixed(1).padStart(6)}% |   ${ms}`
      )
    }
    console.log('-'.repeat(112))
    const onO = resOn.overall
    const offO = resOff.overall
    const dO = (onO.rightPct - offO.rightPct).toFixed(1)
    const msO = onO.medianMs === null ? '   n/a' : onO.medianMs.toFixed(1).padStart(6)
    console.log(
      `${'OVERALL'.padEnd(28)} | ${String(onO.total).padStart(4)} |   ${onO.rightPct.toFixed(1).padStart(6)}% |    ${offO.rightPct.toFixed(1).padStart(6)}% | ${(Number(dO) >= 0 ? '+' : '') + dO}`.padEnd(70) +
        ` |   ${onO.wrongPct.toFixed(1).padStart(6)}% |    ${onO.noAnswerPct.toFixed(1).padStart(6)}% |   ${onO.emptyPct.toFixed(1).padStart(6)}% |   ${msO}`
    )
  } else {
    report = {
      benchmark: 'vsallm-dev',
      bannedDatasetsAssertion: 'PASS',
      ...resOn
    }
    console.log('=== vsallm-dev Evaluation Report ===')
    console.log('Kind                         |    N | right% | wrong% | no_answer% | empty% | medianMs')
    console.log('-'.repeat(88))
    for (const [k, s] of Object.entries(resOn.byKind)) {
      console.log(formatRow(k, s))
    }
    console.log('-'.repeat(88))
    console.log(formatRow('OVERALL', resOn.overall))
    if (resOn.firstErrorInChain) {
      console.log('\nFirst-error-in-chain summary:', JSON.stringify(resOn.firstErrorInChain))
    }
  }

  if (outFile) {
    writeFileSync(outFile, JSON.stringify(report, null, 2) + '\n', 'utf8')
    console.log(`\nWrote JSON report to ${outFile}`)
  }
}
