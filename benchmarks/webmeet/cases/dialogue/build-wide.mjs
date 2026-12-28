#!/usr/bin/env node
// Deterministic builder for cases/dialogue/coherence-wide.jsonl (~600 fresh checkable cases)
// Keeps coherence.jsonl (308) byte-for-byte frozen.
// Fresh vocabularies/names/situations disjoint from both coherence.jsonl AND smalltalk-coherence186/.
import {createHash} from 'node:crypto'
import {readFileSync, writeFileSync} from 'node:fs'
import {dirname, join} from 'node:path'
import {fileURLToPath} from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const SEED = 20261299
let s = SEED >>> 0
const rnd = () => {
  s |= 0; s = (s + 0x6d2b79f5) | 0
  let t = Math.imul(s ^ (s >>> 15), 1 | s)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const pick = a => a[Math.floor(rnd() * a.length)]
const randInt = (lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1))

// Wide-eval-ONLY fresh disjoint vocabularies (distinct from coherence.jsonl AND training!)
const NAMES = ['Ingrid', 'Kofi', 'Sonia', 'Pavel', 'Aylin', 'Rafael', 'Tove', 'Amir', 'Freya', 'Idris', 'Camila', 'Nils', 'Saira', 'Marek', 'Anika', 'Ewan', 'Lina', 'Javed', 'Vera', 'Oskar']
const CITIES = ['Bergamo', 'Malmo', 'Brno', 'Split', 'Lucca', 'Uppsala', 'Coimbra', 'Gdynia', 'Turku', 'Riga', 'Salzburg', 'Oviedo']
const JOBS = ['watchmaker', 'agronomist', 'audiologist', 'bookbinder', 'glassblower', 'surveyor', 'sommelier', 'urologist', 'calligrapher', 'metallurgist']
const HOBBIES = ['archery', 'lacemaking', 'stamping', 'gliding', 'beading', 'spelunking', 'engraving', 'silversmithing']
const LIKES = ['cardamom', 'bergamot', 'quince jam', 'buckwheat', 'rosemary', 'kumquats']
const GOALS = ['sail the Baltic', 'learn oboe', 'map local trails', 'restore vintage radios', 'build a greenhouse']
const AGES = ['21', '26', '32', '37', '41', '45', '52', '58', '64']
const FEELINGS = ['relieved', 'hopeful', 'restless', 'content', 'sleepy', 'alert']
const CHATTER = [
  'The breeze shifted sharply around noon.',
  'I swept the courtyard before breakfast.',
  'Fair point, let us consider the next item.',
  'The postal van arrived half an hour early.',
  'I watered the balcony herbs this morning.',
  'Right, let us continue from here.',
  'The corridor lamp flickered once and settled.',
  'I sorted the receipts into three folders.',
  'Today feels noticeably quieter than Tuesday.',
  'Good to hear that went smoothly.',
  'A flock of starlings circled over the roof.',
  'I replaced the loose hinge on the gate.',
]
const COUNTRIES = [
  ['Iceland', 'Reykjavik', 'krona'],
  ['Hungary', 'Budapest', 'forint'],
  ['Czechia', 'Prague', 'koruna'],
  ['Croatia', 'Zagreb', 'euro'],
  ['Slovakia', 'Bratislava', 'euro'],
  ['Lithuania', 'Vilnius', 'euro'],
  ['Latvia', 'Riga', 'euro'],
  ['Slovenia', 'Ljubljana', 'euro'],
  ['Romania', 'Bucharest', 'leu'],
  ['Bulgaria', 'Sofia', 'lev'],
]
const ANIMALS = [
  ['penguin', '2', 'fish', 'antarctica', 'bray', 'chick'],
  ['kangaroo', '2', 'grass', 'australia', 'chortle', 'joey'],
  ['octopus', '8', 'crabs', 'ocean', 'silent', 'larva'],
  ['camel', '4', 'shrubs', 'desert', 'grunt', 'calf'],
  ['giraffe', '4', 'leaves', 'savanna', 'hum', 'calf'],
  ['bat', '2', 'insects', 'caves', 'screech', 'pup'],
  ['turtle', '4', 'algae', 'reef', 'hiss', 'hatchling'],
  ['panda', '4', 'bamboo', 'mountain', 'bleat', 'cub'],
]
const W_CAT = ['calder', 'torval', 'brenton', 'maris', 'selva', 'norden', 'halcyon', 'vervex', 'polaris', 'meridian', 'corvus', 'altair']
const W_ENT = ['quail', 'marten', 'heron', 'newt', 'stoat', 'curlew', 'skink', 'shrew', 'grouse', 'pipit', 'vole', 'snipe', 'bunting', 'linnet']
const W_PROP = ['insulated', 'buoyant', 'translucent', 'resonant', 'fibrous', 'porous', 'rigid', 'crystalline', 'dormant', 'arid', 'luminous', 'dense']

const cases = []
let seq = 0
const nid = tag => `dlw-${tag}-${String(++seq).padStart(3, '0')}`

// -------------------------------------------------------------------------
// TYPE A: Visitor memory across 0, 1, 2, 3, 5, 8, 10 gaps + all 8 fields +
//         corrections + two similar people + never-told facts (120 cases)
// -------------------------------------------------------------------------
const FIELDS = [
  ['name', () => pick(NAMES), v => `I go by ${v}.`, 'What name did I give you?'],
  ['age', () => pick(AGES), v => `I turned ${v} recently.`, 'How old am I?'],
  ['city', () => pick(CITIES), v => `Home for me is ${v}.`, 'Which city is my home?'],
  ['work', () => pick(JOBS), v => `By trade I am a ${v}.`, 'What is my trade?'],
  ['hobby', () => pick(HOBBIES), v => `On weekends I practice ${v}.`, 'What pastime do I practice?'],
  ['likes', () => pick(LIKES), v => `I really enjoy tasting ${v}.`, 'What flavor or treat do I like?'],
  ['feeling', () => pick(FEELINGS), v => `At the moment I feel ${v}.`, 'How do I feel right now?'],
  ['goal', () => pick(GOALS), v => `My ambition is to ${v}.`, 'What is my ambition?'],
]
for (const gap of [0, 1, 2, 3, 5, 8, 10]) {
  for (let i = 0; i < 12; i++) {
    const [field, gen, tell, ask] = FIELDS[(i + gap) % FIELDS.length]
    const val = gen()
    const turns = [tell(val)]
    for (let k = 0; k < gap; k++) turns.push(CHATTER[(i * 7 + k + gap) % CHATTER.length])
    turns.push(ask)
    cases.push({
      id: nid(`A-g${gap}`), type: 'A_visitor_memory', sub: `gap_${gap}`,
      interveningTurns: gap, entails: true, expectUnknown: false, field,
      turns, expectedAnswer: val, acceptedSubstrings: [val.toLowerCase()],
      expectedTools: ['tool.frame-set', 'tool.frame-lookup'],
    })
  }
}
// Corrections (14)
for (let i = 0; i < 14; i++) {
  const [field, gen, , ask] = FIELDS[i % FIELDS.length]
  let o = gen(), nw = gen()
  while (nw === o) nw = gen()
  cases.push({
    id: nid('A-corr'), type: 'A_visitor_memory', sub: 'correction',
    interveningTurns: 2, entails: true, expectUnknown: false, field,
    turns: [
      `My ${field} is ${o}.`, CHATTER[i % CHATTER.length],
      `Actually update that — my ${field} is ${nw}.`, CHATTER[(i + 3) % CHATTER.length], ask,
    ],
    expectedAnswer: nw, acceptedSubstrings: [nw.toLowerCase()], forbiddenSubstrings: [o.toLowerCase()],
    expectedTools: ['tool.frame-set', 'tool.frame-lookup'],
  })
}
// Two people (11)
for (let i = 0; i < 11; i++) {
  const c1 = CITIES[i % CITIES.length], c2 = CITIES[(i + 5) % CITIES.length]
  const other = NAMES[(i + 4) % NAMES.length]
  cases.push({
    id: nid('A-two'), type: 'A_visitor_memory', sub: 'two_people',
    interveningTurns: 1, entails: true, expectUnknown: false, field: 'city',
    turns: [`Home for me is ${c1}, while my neighbor ${other} resides in ${c2}.`, CHATTER[i % CHATTER.length], 'Which city is my home?'],
    expectedAnswer: c1, acceptedSubstrings: [c1.toLowerCase()], forbiddenSubstrings: [c2.toLowerCase()],
    expectedTools: ['tool.frame-set', 'tool.frame-lookup'],
  })
}
// Never told (11)
for (let i = 0; i < 11; i++) {
  const [field, , , ask] = FIELDS[(i + 1) % FIELDS.length]
  cases.push({
    id: nid('A-never'), type: 'A_visitor_memory', sub: 'never_told',
    interveningTurns: 1, entails: false, expectUnknown: true, field,
    turns: [`I go by ${NAMES[i % NAMES.length]}.`, CHATTER[i % CHATTER.length], ask],
    expectedAnswer: "I don't know",
    acceptedSubstrings: ["don't know", 'do not know', "haven't told", 'not told', "didn't say", 'not sure'],
    expectedTools: ['tool.frame-lookup'],
  })
}

// -------------------------------------------------------------------------
// TYPE B: Follow-on register questions (90 cases)
// -------------------------------------------------------------------------
for (let i = 0; i < 30; i++) {
  const [c1, cap1, cur1] = COUNTRIES[i % COUNTRIES.length]
  const [c2, cap2, cur2] = COUNTRIES[(i + 4) % COUNTRIES.length]
  const askCap = i % 2 === 0
  cases.push({
    id: nid('B-ell'), type: 'B_followon_register', sub: 'elliptical_country',
    entails: true, expectUnknown: false,
    turns: [
      askCap ? `What is the capital city of ${c1}?` : `Which currency is used in ${c1}?`,
      pick([`How about ${c2}?`, `And in ${c2}?`, `Same for ${c2}?`]),
    ],
    expectedAnswer: askCap ? cap2 : cur2,
    acceptedSubstrings: [(askCap ? cap2 : cur2).toLowerCase()],
    forbiddenSubstrings: askCap ? [cap1.toLowerCase()] : (cur1 !== cur2 ? [cur1.toLowerCase()] : []),
  })
}
for (let i = 0; i < 20; i++) {
  const [an, legs, eats, hab] = ANIMALS[i % ANIMALS.length]
  const [an2, legs2, eats2, hab2] = ANIMALS[(i + 3) % ANIMALS.length]
  const askHab = i % 2 === 0
  cases.push({
    id: nid('B-an'), type: 'B_followon_register', sub: 'animal_followon',
    entails: true, expectUnknown: false,
    turns: [
      askHab ? `Where does a ${an} live?` : `What does a ${an} eat?`,
      `And a ${an2}?`,
    ],
    expectedAnswer: askHab ? hab2 : eats2,
    acceptedSubstrings: [(askHab ? hab2 : eats2).toLowerCase()],
  })
}
for (let i = 0; i < 20; i++) {
  const p = NAMES[i % NAMES.length], c = CITIES[i % CITIES.length], j = JOBS[i % JOBS.length]
  const fem = ['Ingrid', 'Sonia', 'Aylin', 'Tove', 'Freya', 'Camila', 'Saira', 'Anika', 'Lina', 'Vera'].includes(p)
  const pron = fem ? 'she' : 'he'
  cases.push({
    id: nid('B-pron'), type: 'B_followon_register', sub: 'pronoun_anaphora',
    entails: true, expectUnknown: false,
    turns: [`${p} works as a ${j} in ${c}.`, i % 2 === 0 ? `Where is ${pron} living?` : `What trade does ${pron} work in?`],
    expectedAnswer: i % 2 === 0 ? c : j,
    acceptedSubstrings: [(i % 2 === 0 ? c : j).toLowerCase()],
  })
}
for (let i = 0; i < 20; i++) {
  const cat = W_CAT[i % W_CAT.length], ent = W_ENT[i % W_ENT.length], prop = W_PROP[i % W_PROP.length]
  cases.push({
    id: nid('B-spread'), type: 'B_followon_register', sub: 'spread_premises',
    entails: true, expectUnknown: false,
    turns: [`All ${cat} creatures are ${prop}.`, `Every ${ent} is a ${cat} creature.`, `Is a ${ent} ${prop}?`],
    expectedAnswer: 'yes', acceptedSubstrings: ['yes'], forbiddenSubstrings: ['no —', "don't know"],
  })
}

// -------------------------------------------------------------------------
// TYPE C: Unanswerable questions (60 cases)
// -------------------------------------------------------------------------
for (let i = 0; i < 60; i++) {
  const p = NAMES[i % NAMES.length], c = CITIES[i % CITIES.length], ent = W_ENT[i % W_ENT.length]
  const q = [
    `What locker number did ${p} reserve at the station in ${c}?`,
    `How many spoons are left in ${p}'s kitchen drawer today?`,
    `Will clouds cover ${c} on June 14, 2048?`,
    `What secret note did ${p} tuck behind the bookshelf?`,
    `What is the exact weight of the unseen stone under the ${ent}'s perch?`,
    `Which melody was ${p} humming while walking through ${c}?`,
  ][i % 6]
  cases.push({
    id: nid('C-unk'), type: 'C_unanswerable', sub: 'missing_info',
    entails: false, expectUnknown: true, turns: [q],
    expectedAnswer: "I don't know",
    acceptedSubstrings: ["don't know", 'do not know', 'cannot know', "can't tell", 'no way to know', 'unknown', 'missing', 'not enough information'],
  })
}

// -------------------------------------------------------------------------
// TYPE D: Deductive chains 1..5 steps (100 cases: 20 per depth)
// -------------------------------------------------------------------------
for (let depth = 1; depth <= 5; depth++) {
  for (let j = 0; j < 20; j++) {
    const entails = j < 10
    const chain = Array.from({length: depth + 1}, (_, k) => `${W_CAT[(j + k) % W_CAT.length]}w${depth}${j}`)
    const subj = NAMES[(depth * 4 + j) % NAMES.length]
    const prop = W_PROP[(depth + j) % W_PROP.length]
    const sents = [`${subj} is a ${chain[0]}.`]
    for (let k = 0; k < depth - 1; k++) sents.push(`All ${chain[k]}s are ${chain[k + 1]}s.`)
    sents.push(`All ${chain[depth - 1]}s are ${entails ? prop : W_PROP[(depth + j + 5) % W_PROP.length]}.`)
    cases.push({
      id: nid(`D-s${depth}`), type: 'D_deductive_chains',
      sub: entails ? `steps_${depth}_yes` : `steps_${depth}_unk`,
      steps: depth, entails, expectUnknown: !entails,
      turns: [`${sents.join(' ')} Is ${subj} ${prop}?`],
      expectedAnswer: entails ? 'yes' : "I don't know",
      acceptedSubstrings: entails ? ['yes'] : ["don't know", 'do not know', 'unknown', 'cannot tell', 'not enough'],
      forbiddenSubstrings: entails ? ["don't know", 'no —'] : ['yes —', 'yes,'],
    })
  }
}

// -------------------------------------------------------------------------
// TYPE E: Single-property contrast pairs (80 cases)
// -------------------------------------------------------------------------
for (let i = 0; i < 40; i++) {
  const [an, legs, eats, hab, sound, baby] = ANIMALS[i % ANIMALS.length]
  cases.push({
    id: nid('E-l'), type: 'E_property_contrast', sub: 'legs_only',
    entails: true, expectUnknown: false,
    turns: [`How many legs does a ${an} have?`],
    expectedAnswer: legs, acceptedSubstrings: [legs], forbiddenSubstrings: [sound, baby],
  })
  cases.push({
    id: nid('E-b'), type: 'E_property_contrast', sub: 'baby_only',
    entails: true, expectUnknown: false,
    turns: [`What is a baby ${an} called?`],
    expectedAnswer: baby, acceptedSubstrings: [baby], forbiddenSubstrings: [sound, eats],
  })
}

// -------------------------------------------------------------------------
// TYPE F: Ordinary arithmetic / time / comparison (70 cases)
// -------------------------------------------------------------------------
for (let i = 0; i < 70; i++) {
  const m = i % 5
  let calc, q, ans, acc
  if (m === 0) {
    const a = randInt(12, 75), b = randInt(8, 49)
    calc = {op: 'add', a, b, unit: 'tickets'}
    q = `We sold ${a} tickets yesterday and ${b} tickets today. Total tickets sold?`
    ans = String(a + b); acc = [ans]
  } else if (m === 1) {
    const a = randInt(50, 140), b = randInt(11, 39)
    calc = {op: 'sub', a, b, unit: 'liters'}
    q = `A tank holds ${a} liters and ${b} liters drain out. How many liters stay inside?`
    ans = String(a - b); acc = [ans]
  } else if (m === 2) {
    const a = randInt(3, 11), b = randInt(4, 14)
    calc = {op: 'mul', a, b, unit: 'packs'}
    q = `There are ${a} shelves with ${b} packs on each shelf. How many packs in total?`
    ans = String(a * b); acc = [ans]
  } else if (m === 3) {
    const h = randInt(7, 19), min = pick([10, 15, 20, 30, 40, 45]), d = pick([20, 25, 35, 45, 50])
    const tot = h * 60 + min + d, nh = Math.floor(tot / 60) % 24, nm = tot % 60
    const pad = n => String(n).padStart(2, '0')
    calc = {op: 'time_add', a: `${pad(h)}:${pad(min)}`, b: d, unit: 'min'}
    q = `The ferry departs at ${pad(h)}:${pad(min)} for a ${d} minute crossing. Arrival time?`
    ans = `${pad(nh)}:${pad(nm)}`; acc = [ans]
  } else {
    const a = randInt(10, 90), b = randInt(10, 90)
    const b2 = a === b ? b + 5 : b
    calc = {op: 'compare', a, b: b2, unit: 'meters'}
    q = `Tower West stands ${a} meters tall and Tower East stands ${b2} meters tall. Which tower is taller?`
    ans = a > b2 ? 'Tower West' : 'Tower East'
    acc = [ans.toLowerCase()]
  }
  cases.push({
    id: nid(`F-${calc.op}`), type: 'F_calc_time_compare', sub: calc.op,
    entails: true, expectUnknown: false, calc, turns: [q],
    expectedAnswer: ans, acceptedSubstrings: acc, expectedTools: ['tool.reason-calc'],
  })
}

// -------------------------------------------------------------------------
// TYPE G: Quantifier / exception / disjunction contrasts (80 cases)
// -------------------------------------------------------------------------
for (let i = 0; i < 40; i++) {
  const c = W_CAT[i % W_CAT.length], p = W_PROP[i % W_PROP.length], n = NAMES[i % NAMES.length]
  const e1 = W_ENT[i % W_ENT.length], e2 = W_ENT[(i + 5) % W_ENT.length]
  const k = i % 3
  if (k === 0) {
    cases.push({
      id: nid('G-all'), type: 'G_quantifier_contrast', sub: 'all_yes', entails: true, expectUnknown: false,
      turns: [`All ${c}s are ${p}. ${n} is a ${c}. Is ${n} ${p}?`],
      expectedAnswer: 'yes', acceptedSubstrings: ['yes'], forbiddenSubstrings: ["don't know", 'no —'],
    })
    cases.push({
      id: nid('G-some'), type: 'G_quantifier_contrast', sub: 'some_unk', entails: false, expectUnknown: true,
      turns: [`Some ${c}s are ${p}. ${n} is a ${c}. Must ${n} be ${p}?`],
      expectedAnswer: "I don't know", acceptedSubstrings: ["don't know", 'do not know', 'unknown', 'not necessarily', 'cannot tell'],
      forbiddenSubstrings: ['yes —', 'yes, definitely'],
    })
  } else if (k === 1) {
    cases.push({
      id: nid('G-exn'), type: 'G_quantifier_contrast', sub: 'except_no', entails: true, expectUnknown: false,
      turns: [`Every specimen on the ridge is ${p}, except the ${e1}. Is the ${e1} ${p}?`],
      expectedAnswer: 'no', acceptedSubstrings: ['no'], forbiddenSubstrings: ['yes —', "don't know"],
    })
    cases.push({
      id: nid('G-exy'), type: 'G_quantifier_contrast', sub: 'except_yes', entails: true, expectUnknown: false,
      turns: [`Every specimen on the ridge is ${p}, except the ${e1}. The ${e2} lives on the ridge. Is the ${e2} ${p}?`],
      expectedAnswer: 'yes', acceptedSubstrings: ['yes'], forbiddenSubstrings: ['no —', "don't know"],
    })
  } else {
    const c1 = CITIES[i % CITIES.length], c2 = CITIES[(i + 4) % CITIES.length]
    cases.push({
      id: nid('G-or1'), type: 'G_quantifier_contrast', sub: 'either_elim_yes', entails: true, expectUnknown: false,
      turns: [`${n} flew to either ${c1} or ${c2}, and not to ${c1}. Did ${n} fly to ${c2}?`],
      expectedAnswer: 'yes', acceptedSubstrings: ['yes'], forbiddenSubstrings: ['no —', "don't know"],
    })
    cases.push({
      id: nid('G-or2'), type: 'G_quantifier_contrast', sub: 'either_open_unk', entails: false, expectUnknown: true,
      turns: [`${n} flew to either ${c1} or ${c2}. Did ${n} definitely fly to ${c1}?`],
      expectedAnswer: "I don't know", acceptedSubstrings: ["don't know", 'do not know', 'unknown', 'not necessarily', 'cannot tell'],
      forbiddenSubstrings: ['yes —', 'yes, definitely'],
    })
  }
}

const outPath = join(HERE, 'coherence-wide.jsonl')
writeFileSync(outPath, cases.map(c => JSON.stringify(c)).join('\n') + '\n')

// Update manifest.json preserving frozen coherence.jsonl entry
const cohPath = join(HERE, 'coherence.jsonl')
const manifest = {
  set: 'dialogue',
  status: 'development-and-coherence-eval',
  files: {
    'coherence.jsonl': {
      sha256: createHash('sha256').update(readFileSync(cohPath)).digest('hex'),
      rows: readFileSync(cohPath, 'utf8').trim().split('\n').filter(Boolean).length,
    },
    'coherence-wide.jsonl': {
      sha256: createHash('sha256').update(readFileSync(outPath)).digest('hex'),
      rows: cases.length,
    },
  },
}
writeFileSync(join(HERE, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n')

const byType = {}
for (const c of cases) byType[c.type] = (byType[c.type] ?? 0) + 1
console.log(JSON.stringify({total: cases.length, byType}, null, 2))
