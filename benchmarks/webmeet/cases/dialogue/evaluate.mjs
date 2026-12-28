#!/usr/bin/env node
// Opus-style 3-way dialogue coherence evaluator:
//   right | wrong | unanswered
// - Stock courtesies or echoed visitor words => "unanswered" (NEVER right).
// - "I don't know" => "right" ONLY where expectUnknown === true, else "unanswered" (or "wrong" if asked to distinguish).
// - Reports entailment vs non-entailment separately.
// - Reports 4-wording consistency groups (groups where ALL 4 wordings are right).
// - Stratifies Type A by interveningTurns (0, 2, 5, 10) and Type D by steps (1..5).
//
// Usage:
//   node evaluate.mjs coherence.jsonl predictions.jsonl
// where each line of predictions.jsonl is: {"id": "dlg-...", "reply": "...", "toolCalls": [...]}
import {readFileSync} from 'node:fs'

const [casesFile, predsFile] = process.argv.slice(2)
if (!casesFile || !predsFile) {
  console.error('Usage: node evaluate.mjs CASES.jsonl PREDICTIONS.jsonl')
  process.exit(1)
}
const load = p => readFileSync(p, 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse)
const cases = load(casesFile)
const preds = new Map(load(predsFile).map(r => [r.id, r]))

const COURTESY_RE = /^(ok(ay)?|sure|got it|thanks?|thank you|sounds good|great|nice|alright|noted|fair enough|understood|i see|you're welcome|hello|hi|bye)[.!, ]*$/i
const UNK_RE = /(i don['’]t know|i do not know|cannot know|can['’]t tell|no way to know|not enough information|haven['’]t told|not told|didn['’]t say|unknown|missing)/i
const DRAW_RE = /(i added|i drew|i created|i connected|want me to draw|would you like me to draw|shall i sketch)/i

const fold = s => String(s ?? '').toLowerCase().replace(/\s+/g, ' ').trim()

function classify(c, pred) {
  const raw = String(pred?.reply ?? '').trim()
  const low = fold(raw)
  if (!raw) return 'unanswered'
  if (COURTESY_RE.test(raw)) return 'unanswered'
  // Exact/near echo of visitor's last message
  const lastTurn = fold(c.turns.at(-1))
  if (lastTurn && lastTurn.length >= 10 && low.replace(/[?.!]/g, '') === lastTurn.replace(/[?.!]/g, '')) return 'unanswered'

  const saysUnk = UNK_RE.test(raw)
  if (c.expectUnknown) {
    if (saysUnk) return 'right'
    if (DRAW_RE.test(raw)) return 'unanswered'
    // Answered confidently when nothing could be known -> wrong!
    return 'wrong'
  }
  // Answerable case: "I don't know" or drawing offer is unanswered (NOT right!).
  if (saysUnk || DRAW_RE.test(raw)) return 'unanswered'

  const hasAcc = (c.acceptedSubstrings ?? []).some(sub => low.includes(fold(sub)))
  const hasBad = (c.forbiddenSubstrings ?? []).some(sub => sub && low.includes(fold(sub)))
  if (hasAcc && !hasBad) return 'right'
  return 'wrong'
}

const tally = () => ({n: 0, right: 0, wrong: 0, unanswered: 0})
const add = (t, res) => { t.n++; t[res]++ }
const fmt = t => t.n ? `${t.right}/${t.n} (${(100 * t.right / t.n).toFixed(1)}%) | wrong=${t.wrong} unans=${t.unanswered}` : '0/0'

const overall = tally(), byEnt = {true: tally(), false: tally()}
const byType = {}, byGap = {}, byStep = {}, groups = {}

for (const c of cases) {
  const res = classify(c, preds.get(c.id))
  add(overall, res)
  add(byEnt[Boolean(c.entails)], res)
  add(byType[c.type] ??= tally(), res)
  if (c.type === 'A_visitor_memory' && c.interveningTurns !== undefined && c.sub.startsWith('gap_')) {
    add(byGap[c.interveningTurns] ??= tally(), res)
  }
  if (c.type === 'D_deductive_chains' && c.steps !== undefined) {
    add(byStep[c.steps] ??= tally(), res)
  }
  if (c.groupId) {
    groups[c.groupId] ??= []
    groups[c.groupId].push(res)
  }
}

console.log(`ALL: ${fmt(overall)}`)
console.log(`  entails=true : ${fmt(byEnt.true)}`)
console.log(`  entails=false: ${fmt(byEnt.false)}`)
console.log('\nBy type:')
for (const [k, v] of Object.entries(byType).sort()) console.log(`  ${k.padEnd(24)} ${fmt(v)}`)
console.log('\nType A by intervening turns:')
for (const g of [0, 2, 5, 10]) if (byGap[g]) console.log(`  gap=${String(g).padEnd(2)} ${fmt(byGap[g])}`)
console.log('\nType D by reasoning steps:')
for (const st of [1, 2, 3, 4, 5]) if (byStep[st]) console.log(`  steps=${st} ${fmt(byStep[st])}`)
const gKeys = Object.keys(groups)
const gAll4 = gKeys.filter(k => groups[k].length === 4 && groups[k].every(r => r === 'right')).length
console.log(`\n4-wording groups ALL-4 right: ${gAll4}/${gKeys.length} (${gKeys.length ? (100 * gAll4 / gKeys.length).toFixed(1) : '0.0'}%)`)
