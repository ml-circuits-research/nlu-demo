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
const UNK_RE = /(i don['’]t know|i do not know|cannot know|can['’]t tell|no way to know|not enough information|not enough evidence|insufficient information|not necessarily|does(?:n['’]t| not) follow|can(?:['’]t|not) conclude|nothing on record|no record of|haven['’]t told|not told|didn['’]t say|unknown|missing)/i
const DRAW_RE = /(i added|i drew|i created|i connected|want me to draw|would you like me to draw|shall i sketch)/i
const DRAW_READ_OPS = new Set(['tool.draw-find','tool.draw-inspect','tool.draw-inventory','tool.draw-count','tool.draw-help','tool.draw-examples','tool.draw-explain','tool.draw-cancel'])
const ANSWER_TOOLS = new Set(['tool.frame-lookup','tool.frame-confirm','tool.knowledge-find','tool.knowledge-get','tool.reason-query','tool.reason-calc','tool.reason-render'])

const ONES = {zero:0,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,sixteen:16,seventeen:17,eighteen:18,nineteen:19}
const TENS = {twenty:20,thirty:30,forty:40,fifty:50,sixty:60,seventy:70,eighty:80,ninety:90}
function normalizeNumbers(s) {
  let out = s.replace(/\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)[-\s]+(one|two|three|four|five|six|seven|eight|nine)\b/g, (_, t, o) => String(TENS[t] + ONES[o]))
  out = out.replace(/\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)\b/g, m => String(TENS[m]))
  out = out.replace(/\b(zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen)\b/g, m => String(ONES[m]))
  return out
}

const fold = s => String(s ?? '').toLowerCase().replace(/\s+/g, ' ').trim()
const foldNum = s => normalizeNumbers(fold(s))

function classify(c, pred) {
  const raw = String(pred?.reply ?? '').trim()
  const low = fold(raw)
  const toolCalls = pred?.toolCalls ?? []
  const drew = toolCalls.some(t => t.startsWith('tool.draw-') && t !== 'tool.draw-cancel')
  const answeredWithTool = toolCalls.some(t => ANSWER_TOOLS.has(t))
  if (!raw) return 'unanswered'
  if (COURTESY_RE.test(raw)) return 'unanswered'
  // Exact/near echo of visitor's last message
  const lastTurn = fold(c.turns.at(-1))
  if (lastTurn && lastTurn.length >= 10 && low.replace(/[?.!]/g, '') === lastTurn.replace(/[?.!]/g, '')) return 'unanswered'

  const saysUnk = UNK_RE.test(raw)
  if (c.expectUnknown) {
    if (saysUnk) return 'right'
    if (drew || DRAW_RE.test(raw) || !answeredWithTool) return 'unanswered'
    // Answered confidently with a lookup/reasoning tool when nothing could be known -> wrong!
    return 'wrong'
  }
  // Answerable case: "I don't know", stock filler with no answering tool, or drawing offer is unanswered (NOT right!).
  if (saysUnk || drew || DRAW_RE.test(raw) || !answeredWithTool) return 'unanswered'

  const lowNum = foldNum(raw)
  const hasAcc = (c.acceptedSubstrings ?? []).some(sub => {
    const f = fold(sub)
    return low.includes(f) || lowNum.includes(foldNum(sub))
  })
  const hasBad = (c.forbiddenSubstrings ?? []).some(sub => sub && low.includes(fold(sub)))
  if (hasAcc && !hasBad) return 'right'
  return 'wrong'
}

const tally = () => ({n: 0, right: 0, wrong: 0, unanswered: 0})
const add = (t, res) => { t.n++; t[res]++ }
const fmt = t => t.n ? `${t.right}/${t.n} (${(100 * t.right / t.n).toFixed(1)}%) | wrong=${t.wrong} unans=${t.unanswered}` : '0/0'

const overall = tally(), byEnt = {true: tally(), false: tally()}
const byType = {}, byGap = {}, byStep = {}, groups = {}
let drewOnQuestion = 0, mutatedOnQuestion = 0, readOnQuestion = 0

for (const c of cases) {
  const pred = preds.get(c.id)
  const tc = pred?.toolCalls ?? []
  const drawCalls = tc.filter(t => t.startsWith('tool.draw-') && t !== 'tool.draw-cancel')
  if (drawCalls.length) {
    drewOnQuestion++
    if (pred?.mutated === true || drawCalls.some(t => !DRAW_READ_OPS.has(t))) mutatedOnQuestion++
    else readOnQuestion++
  }
  const res = classify(c, pred)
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

console.log(`ALL: ${fmt(overall)} | drewOnQuestion=${drewOnQuestion} (mutated=${mutatedOnQuestion}, readOnly=${readOnQuestion})`)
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
