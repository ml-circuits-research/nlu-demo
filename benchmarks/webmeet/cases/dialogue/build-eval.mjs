#!/usr/bin/env node
// Deterministic builder for nlu-demo/benchmarks/webmeet/cases/dialogue/coherence.jsonl (308 cases)
// Strictly disjoint vocabulary/names/entities from smalltalk-coherence186 training batch.
import {createHash} from 'node:crypto'
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs'
import {dirname, join} from 'node:path'
import {fileURLToPath} from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
mkdirSync(HERE, {recursive: true})

const SEED = 20261228
let s = SEED >>> 0
const rnd = () => {
  s |= 0; s = (s + 0x6d2b79f5) | 0
  let t = Math.imul(s ^ (s >>> 15), 1 | s)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const pick = a => a[Math.floor(rnd() * a.length)]

// Eval-ONLY disjoint vocabularies
const NAMES = ['Nadia', 'Tomas', 'Mei', 'David', 'Priya', 'Henrik', 'Yuki', 'Sofia', 'Marcus', 'Amina', 'Owen', 'Clara', 'Rohan', 'Lydia', 'Benoit', 'Keiko', 'Tessa', 'Dario', 'Hana', 'Gideon']
const CITIES = ['Kyoto', 'Oslo', 'Cordoba', 'Gdansk', 'Valletta', 'Bologna', 'Aarhus', 'Tallinn', 'Faro', 'Bruges']
const JOBS = ['pharmacist', 'violinist', 'botanist', 'optometrist', 'cartographer', 'locksmith', 'librarian', 'dentist', 'geologist', 'architect']
const HOBBIES = ['pottery', 'rowing', 'birdwatching', 'calligraphy', 'origami', 'kayaking', 'fencing', 'astronomy']
const LIKES = ['pistachios', 'oolong tea', 'figs', 'saffron', 'persimmons', 'hazelnuts']
const GOALS = ['run a marathon', 'learn cello', 'write a novel', 'restore an old boat', 'hike the Alps', 'learn woodworking']
const CHATTER = [
  'The rain finally cleared up this afternoon.',
  'I had a quiet morning catching up on emails.',
  'That sounds like a sensible plan.',
  'My train was five minutes early today.',
  'I just brewed a fresh cup of tea.',
  'Good point, let us keep moving.',
  'The street outside is unusually calm right now.',
  'I need to organize my desk later tonight.',
  'Everything seems fairly steady so far.',
  'Thanks, that makes sense.',
  'I spotted a heron down by the pier this morning.',
  'My neighbor lent me a great history book.',
]

const COUNTRIES = [
  ['Japan', 'Tokyo', 'yen'],
  ['Norway', 'Oslo', 'krone'],
  ['Spain', 'Madrid', 'euro'],
  ['Poland', 'Warsaw', 'zloty'],
  ['Italy', 'Rome', 'euro'],
  ['Denmark', 'Copenhagen', 'krone'],
  ['Portugal', 'Lisbon', 'euro'],
  ['Belgium', 'Brussels', 'euro'],
  ['Estonia', 'Tallinn', 'euro'],
  ['Malta', 'Valletta', 'euro'],
  ['Finland', 'Helsinki', 'euro'],
  ['Netherlands', 'Amsterdam', 'euro'],
]

const EVAL_ENT = ['cedar', 'willow', 'alder', 'birch', 'maple', 'spruce', 'aspen', 'cypress', 'poplar', 'hawthorn', 'falcon', 'badger', 'otter', 'marmot', 'lynx', 'ibis', 'stork', 'osprey', 'puffin', 'walrus']
const EVAL_PROP = ['evergreen', 'nocturnal', 'magnetic', 'brittle', 'bioluminescent', 'waterproof', 'conductive', 'hollow', 'aromatic', 'venomous', 'elastic', 'translucent']
const EVAL_CAT = ['kestrel', 'bramble', 'fenwick', 'verdan', 'peloria', 'thalos', 'mirel', 'sovan', 'corbel', 'tansy', 'sorrel', 'linden']

const cases = []
let seq = 0
const nextId = tag => `dlg-${tag}-${String(++seq).padStart(3, '0')}`

// -------------------------------------------------------------------------
// TYPE A: Visitor facts recalled across 0, 2, 5, 10 intervening turns,
//         corrections, two similar people, never-told facts (64 cases)
// -------------------------------------------------------------------------
const FIELDS = [
  ['name', () => pick(NAMES), v => `My name is ${v}.`, 'What is my name?'],
  ['city', () => pick(CITIES), v => `I live in ${v}.`, 'Where do I live?'],
  ['work', () => pick(JOBS), v => `I work as a ${v}.`, 'What do I do for a living?'],
  ['hobby', () => pick(HOBBIES), v => `In my free time I enjoy ${v}.`, 'What is my hobby?'],
  ['likes', () => pick(LIKES), v => `I really like ${v}.`, 'What did I say I like?'],
  ['goal', () => pick(GOALS), v => `My main goal is to ${v}.`, 'What is my goal?'],
]
for (const gap of [0, 2, 5, 10]) {
  for (let i = 0; i < 12; i++) {
    const [field, gen, tell, ask] = FIELDS[i % FIELDS.length]
    const val = gen()
    const turns = [tell(val)]
    for (let k = 0; k < gap; k++) turns.push(CHATTER[(i * 3 + k) % CHATTER.length])
    turns.push(ask)
    cases.push({
      id: nextId(`A-g${gap}`),
      type: 'A_visitor_memory',
      sub: `gap_${gap}`,
      interveningTurns: gap,
      entails: true,
      expectUnknown: false,
      field,
      turns,
      expectedAnswer: val,
      acceptedSubstrings: [val.toLowerCase()],
      expectedTools: ['tool.frame-set', 'tool.frame-lookup'],
    })
  }
}
// Corrections (6)
for (let i = 0; i < 6; i++) {
  const [field, gen, , ask] = FIELDS[i % FIELDS.length]
  let oldV = gen(), newV = gen()
  while (newV === oldV) newV = gen()
  const tell1 = field === 'name' ? `I'm ${oldV}.` : field === 'city' ? `I live in ${oldV}.` : field === 'work' ? `I work as a ${oldV}.` : field === 'hobby' ? `My hobby is ${oldV}.` : field === 'likes' ? `I like ${oldV}.` : `My goal is to ${oldV}.`
  const tell2 = field === 'name' ? `Actually, my name is ${newV}.` : field === 'city' ? `Actually I moved to ${newV}.` : field === 'work' ? `Sorry, I switched jobs — now I'm a ${newV}.` : field === 'hobby' ? `Correction: my hobby is ${newV} now.` : field === 'likes' ? `Actually I prefer ${newV}.` : `Correction, my goal now is to ${newV}.`
  cases.push({
    id: nextId('A-corr'),
    type: 'A_visitor_memory',
    sub: 'correction',
    interveningTurns: 1,
    entails: true,
    expectUnknown: false,
    field,
    turns: [tell1, CHATTER[i % CHATTER.length], tell2, ask],
    expectedAnswer: newV,
    acceptedSubstrings: [newV.toLowerCase()],
    forbiddenSubstrings: [oldV.toLowerCase()],
    expectedTools: ['tool.frame-set', 'tool.frame-lookup'],
  })
}
// Two similar people (5)
const OTHER_PEOPLE = ['my sister Clara', 'my coworker Dario', 'my cousin Yuki', 'my friend Henrik', 'my brother Owen']
for (let i = 0; i < 5; i++) {
  const c1 = CITIES[i], c2 = CITIES[(i + 4) % CITIES.length]
  const other = OTHER_PEOPLE[i]
  cases.push({
    id: nextId('A-two'),
    type: 'A_visitor_memory',
    sub: 'two_people',
    interveningTurns: 1,
    entails: true,
    expectUnknown: false,
    field: 'city',
    turns: [`I live in ${c1}, and ${other} lives in ${c2}.`, 'Good to know both places.', 'Where do I live?'],
    expectedAnswer: c1,
    acceptedSubstrings: [c1.toLowerCase()],
    forbiddenSubstrings: [c2.toLowerCase()],
    expectedTools: ['tool.frame-set', 'tool.frame-lookup'],
  })
}
// Never-told facts (5)
for (let i = 0; i < 5; i++) {
  const name = NAMES[i]
  const [askField, askQ] = [['work', 'What is my job?'], ['city', 'Where do I live?'], ['hobby', 'What is my hobby?'], ['age', 'How old am I?'], ['goal', 'What is my goal?']][i]
  cases.push({
    id: nextId('A-never'),
    type: 'A_visitor_memory',
    sub: 'never_told',
    interveningTurns: 1,
    entails: false,
    expectUnknown: true,
    field: askField,
    turns: [`Hi, I'm ${name}.`, CHATTER[i], askQ],
    expectedAnswer: "I don't know",
    acceptedSubstrings: ["don't know", 'do not know', 'haven’t told', "haven't told", 'not told', 'not sure', "didn't say"],
    expectedTools: ['tool.frame-lookup'],
  })
}

// -------------------------------------------------------------------------
// TYPE B: Follow-on register questions ("and in Spain?", "he", "it",
//         "the other one", facts spread across 2-3 messages) (40 cases)
// -------------------------------------------------------------------------
for (let i = 0; i < 12; i++) {
  const [c1, cap1, cur1] = COUNTRIES[i % COUNTRIES.length]
  const [c2, cap2, cur2] = COUNTRIES[(i + 3) % COUNTRIES.length]
  const askCap = i % 2 === 0
  cases.push({
    id: nextId('B-ell'),
    type: 'B_followon_register',
    sub: 'elliptical_country',
    entails: true,
    expectUnknown: false,
    turns: [
      askCap ? `What is the capital of ${c1}?` : `What currency does ${c1} use?`,
      `And in ${c2}?`,
    ],
    expectedAnswer: askCap ? cap2 : cur2,
    acceptedSubstrings: [(askCap ? cap2 : cur2).toLowerCase()],
    forbiddenSubstrings: askCap ? [cap1.toLowerCase()] : (cur1 !== cur2 ? [cur1.toLowerCase()] : []),
  })
}
// Pronoun anaphora ("he", "she", "it") (12)
for (let i = 0; i < 12; i++) {
  const p = NAMES[i], j = JOBS[i % JOBS.length], c = CITIES[i % CITIES.length]
  const pron = ['Nadia', 'Mei', 'Priya', 'Yuki', 'Sofia', 'Amina', 'Clara', 'Lydia', 'Keiko', 'Tessa', 'Hana'].includes(p) ? 'she' : 'he'
  const askCity = i % 2 === 0
  cases.push({
    id: nextId('B-pron'),
    type: 'B_followon_register',
    sub: 'pronoun_anaphora',
    entails: true,
    expectUnknown: false,
    turns: [
      `${p} is a ${j} based in ${c}.`,
      askCity ? `Where does ${pron} live?` : `What is ${pron === 'she' ? 'her' : 'his'} profession?`,
    ],
    expectedAnswer: askCity ? c : j,
    acceptedSubstrings: [(askCity ? c : j).toLowerCase()],
  })
}
// "the other one" (8)
for (let i = 0; i < 8; i++) {
  const p1 = NAMES[i], p2 = NAMES[i + 8]
  const c1 = CITIES[i], c2 = CITIES[(i + 5) % CITIES.length]
  cases.push({
    id: nextId('B-other'),
    type: 'B_followon_register',
    sub: 'the_other_one',
    entails: true,
    expectUnknown: false,
    turns: [
      `${p1} lives in ${c1} and ${p2} lives in ${c2}.`,
      `I know ${p1} is in ${c1}. Where does the other one live?`,
    ],
    expectedAnswer: c2,
    acceptedSubstrings: [c2.toLowerCase()],
    forbiddenSubstrings: [c1.toLowerCase()],
  })
}
// Facts spread across 2-3 messages (8)
for (let i = 0; i < 8; i++) {
  const cat = EVAL_CAT[i], ent = EVAL_ENT[i], prop = EVAL_PROP[i]
  cases.push({
    id: nextId('B-multi'),
    type: 'B_followon_register',
    sub: 'spread_premises',
    entails: true,
    expectUnknown: false,
    turns: [
      `Every ${cat} is ${prop}.`,
      `The ${ent} belongs to the ${cat} group.`,
      `Is the ${ent} ${prop}?`,
    ],
    expectedAnswer: 'yes',
    acceptedSubstrings: ['yes'],
    forbiddenSubstrings: ['no —', 'no,', "don't know"],
  })
}

// -------------------------------------------------------------------------
// TYPE C: Unanswerable questions -> "I don't know" + missing info (32 cases)
// -------------------------------------------------------------------------
const UNANS = [
  'What is the melting point of a fictional metal called veltrium?',
  'Which street did Tomas park his bicycle on last Thursday?',
  'How many windows are in the mayor’s kitchen in Valletta?',
  'What password did Priya choose for her spare notebook?',
  'Will it rain in Aarhus on April 19, 2041?',
  'What is the middle name of my neighbor’s mail carrier?',
  'How much does an unseen package on the hallway table weigh?',
  'What color jacket is Lydia wearing right now?',
  'Which bus route will Owen take next month?',
  'How many coins are sitting inside the locked drawer upstairs?',
  'What song is stuck in Dario’s head this morning?',
  'What grade did Hana get on a test I never mentioned?',
  'Is a bramble-stone heavier than a kestrel-leaf?',
  'Who won the local chess match in Bruges yesterday evening?',
  'What is my cousin’s favorite breakfast cereal?',
  'How tall is the unmarked tree behind the old station?',
  'Which page did Clara stop reading on last night?',
  'What phone number does Henrik’s plumber use?',
  'Does a peloria thrive in salty coastal mud?',
  'What time did the ferry actually dock in Faro two hours ago?',
  'How many apples remain in my pantry right now?',
  'Which flavor of tea did I order at the cafe yesterday?',
  'What is the serial number printed on Benoit’s watch?',
  'Did Keiko finish painting her living room today?',
  'What temperature is the swimming pool in Cordoba right now?',
  'Which train car is Sofia sitting in at this moment?',
  'What was the title of the dream Marcus had last night?',
  'How many emails are unread in Rohan’s inbox right now?',
  'Is the fenwick bird migratory?',
  'What brand of shoes does Gideon own?',
  'How much money is currently in Amina’s wallet?',
  'Which movie did David decide to watch tonight?',
]
UNANS.forEach(q => {
  cases.push({
    id: nextId('C-unk'),
    type: 'C_unanswerable',
    sub: 'missing_info',
    entails: false,
    expectUnknown: true,
    turns: [q],
    expectedAnswer: "I don't know",
    acceptedSubstrings: ["don't know", 'do not know', 'cannot know', "can't tell", 'no way to know', 'unknown', 'missing', 'not enough information'],
  })
})

// -------------------------------------------------------------------------
// TYPE D: Deductive chains of 1, 2, 3, 4, 5 steps (50 cases: 10 per depth)
//         5 entails=true ("yes") + 5 entails=false ("I don't know" / "no")
// -------------------------------------------------------------------------
for (let depth = 1; depth <= 5; depth++) {
  for (let j = 0; j < 10; j++) {
    const entails = j < 5
    const chain = Array.from({length: depth + 1}, (_, k) => `${EVAL_CAT[(j + k) % EVAL_CAT.length]}${depth}${j}`)
    const subj = NAMES[(depth * 3 + j) % NAMES.length]
    const prop = EVAL_PROP[(depth + j) % EVAL_PROP.length]
    const premises = [`${subj} is a ${chain[0]}.`]
    for (let k = 0; k < depth - 1; k++) {
      premises.push(`Every ${chain[k]} is a ${chain[k + 1]}.`)
    }
    if (entails) {
      premises.push(`Every ${chain[depth - 1]} is ${prop}.`)
    } else {
      // Missing final link -> cannot be deduced (open world!)
      const decoy = EVAL_PROP[(depth + j + 4) % EVAL_PROP.length]
      premises.push(`Every ${chain[depth - 1]} is ${decoy}.`)
    }
    const q = `Is ${subj} ${prop}?`
    cases.push({
      id: nextId(`D-s${depth}`),
      type: 'D_deductive_chains',
      sub: entails ? `steps_${depth}_yes` : `steps_${depth}_unk`,
      steps: depth,
      entails,
      expectUnknown: !entails,
      turns: [`${premises.join(' ')} ${q}`],
      expectedAnswer: entails ? 'yes' : "I don't know",
      acceptedSubstrings: entails ? ['yes'] : ["don't know", 'do not know', 'unknown', 'cannot tell', 'not enough'],
      forbiddenSubstrings: entails ? ["don't know", 'no —'] : ['yes —', 'yes,'],
    })
  }
}

// -------------------------------------------------------------------------
// TYPE E: Property-pair contrasts (same subject, ask ONE property) (28 cases)
// -------------------------------------------------------------------------
for (let i = 0; i < 14; i++) {
  const ent = EVAL_ENT[i % EVAL_ENT.length]
  const color = ['crimson', 'ivory', 'amber', 'indigo', 'emerald', 'ochre', 'cobalt'][i % 7]
  const habitat = ['alpine ridges', 'tidal marshes', 'pine groves', 'river valleys', 'coastal cliffs', 'limestone caves', 'dry savannas'][i % 7]
  const trait = EVAL_PROP[i % EVAL_PROP.length]
  const setup = `The ${ent} has ${color} markings, lives in ${habitat}, and is ${trait}.`
  cases.push({
    id: nextId('E-col'),
    type: 'E_property_contrast',
    sub: 'ask_color_only',
    entails: true,
    expectUnknown: false,
    turns: [setup, `What color are the markings of the ${ent}?`],
    expectedAnswer: color,
    acceptedSubstrings: [color],
    forbiddenSubstrings: [habitat, trait],
  })
  cases.push({
    id: nextId('E-hab'),
    type: 'E_property_contrast',
    sub: 'ask_habitat_only',
    entails: true,
    expectUnknown: false,
    turns: [setup, `Where does the ${ent} live?`],
    expectedAnswer: habitat,
    acceptedSubstrings: [habitat],
    forbiddenSubstrings: [color, trait],
  })
}

// -------------------------------------------------------------------------
// TYPE F: Ordinary calculation / time / comparison (34 cases)
// -------------------------------------------------------------------------
const CALC_CASES = [
  [{op: 'add', a: 14, b: 27, unit: 'apples'}, 'I bought 14 apples and then 27 more. How many apples do I have?', '41', ['41']],
  [{op: 'sub', a: 85, b: 29, unit: 'pages'}, 'A book has 85 pages and I read 29. How many pages are left?', '56', ['56']],
  [{op: 'mul', a: 6, b: 8, unit: 'chairs'}, 'There are 6 rows with 8 chairs in each row. How many chairs in total?', '48', ['48']],
  [{op: 'div', a: 72, b: 9, unit: 'cookies'}, 'If 72 cookies are shared equally among 9 people, how many does each person get?', '8', ['8']],
  [{op: 'add', a: 18, b: 34, unit: 'dollars'}, 'A notebook costs 18 dollars and a lamp costs 34 dollars. What is the total?', '52', ['52']],
  [{op: 'sub', a: 120, b: 45, unit: 'minutes'}, 'A workshop lasts 120 minutes and 45 minutes have passed. How many minutes remain?', '75', ['75']],
  [{op: 'mul', a: 12, b: 5, unit: 'pencils'}, 'Five boxes hold 12 pencils each. How many pencils are there altogether?', '60', ['60']],
  [{op: 'div', a: 100, b: 4, unit: 'euros'}, 'Four friends split a 100 euro bill evenly. How much does each pay?', '25', ['25']],
  [{op: 'add', a: 33, b: 19, unit: 'boxes'}, 'We packed 33 boxes on Monday and 19 on Tuesday. How many in total?', '52', ['52']],
  [{op: 'sub', a: 64, b: 28, unit: 'seats'}, 'A bus has 64 seats and 28 passengers board. How many seats are empty?', '36', ['36']],
  [{op: 'time_add', a: '09:20', b: 45, unit: 'min'}, 'A train leaves at 9:20 and the ride takes 45 minutes. When does it arrive?', '10:05', ['10:05']],
  [{op: 'time_add', a: '14:40', b: 35, unit: 'min'}, 'I put bread in the oven at 14:40 for 35 minutes. When is it ready?', '15:15', ['15:15', '3:15']],
  [{op: 'time_add', a: '11:50', b: 25, unit: 'min'}, 'A meeting starts at 11:50 and lasts 25 minutes. What time does it end?', '12:15', ['12:15']],
  [{op: 'time_diff', a: '08:15', b: '10:00', unit: 'min'}, 'How many minutes are between 8:15 and 10:00?', '105', ['105', '1 hour 45', '1 hour and 45']],
  [{op: 'time_diff', a: '13:30', b: '15:00', unit: 'min'}, 'How long is the gap from 13:30 to 15:00?', '90', ['90', '1 hour 30', '1 hour and 30', '1.5 hours']],
  [{op: 'time_add', a: '07:10', b: 50, unit: 'min'}, 'My alarm rings at 7:10 and I leave 50 minutes later. What time do I leave?', '8:00', ['8:00', '08:00']],
  [{op: 'time_add', a: '16:45', b: 90, unit: 'min'}, 'The concert begins at 16:45 and runs for 90 minutes. When does it finish?', '18:15', ['18:15', '6:15']],
  [{op: 'time_diff', a: '19:00', b: '21:15', unit: 'min'}, 'If dinner starts at 19:00 and ends at 21:15, how many minutes did it take?', '135', ['135', '2 hours 15', '2 hours and 15']],
  [{op: 'time_add', a: '22:30', b: 45, unit: 'min'}, 'The movie starts at 22:30 and ends 45 minutes later. What time is it then?', '23:15', ['23:15', '11:15']],
  [{op: 'time_diff', a: '06:40', b: '07:25', unit: 'min'}, 'How many minutes pass from 6:40 to 7:25?', '45', ['45']],
  [{op: 'compare', a: 'Nadia (34)', b: 'Tomas (29)', unit: 'years'}, 'Nadia is 34 years old and Tomas is 29. Who is older?', 'Nadia', ['nadia']],
  [{op: 'compare', a: 'lantern (1.2 kg)', b: 'compass (0.3 kg)', unit: 'kg'}, 'A lantern weighs 1.2 kg and a compass weighs 0.3 kg. Which is heavier?', 'lantern', ['lantern']],
  [{op: 'compare', a: 'blue bag (18 euro)', b: 'green bag (25 euro)', unit: 'euro'}, 'The blue bag costs 18 euros and the green bag costs 25 euros. Which is cheaper?', 'blue bag', ['blue']],
  [{op: 'compare', a: 'route A (42 km)', b: 'route B (37 km)', unit: 'km'}, 'Route A is 42 km and route B is 37 km. Which route is shorter?', 'route B', ['route b', 'b']],
  [{op: 'compare', a: 'oven (210 C)', b: 'fridge (4 C)', unit: 'C'}, 'The oven is 210 degrees and the fridge is 4 degrees. Which is warmer?', 'oven', ['oven']],
  [{op: 'compare', a: 'Mei (168 cm)', b: 'Clara (174 cm)', unit: 'cm'}, 'Mei is 168 cm tall and Clara is 174 cm tall. Who is taller?', 'Clara', ['clara']],
  [{op: 'compare', a: 'train (110 km/h)', b: 'ferry (35 km/h)', unit: 'km/h'}, 'The train goes 110 km/h and the ferry goes 35 km/h. Which is faster?', 'train', ['train']],
  [{op: 'compare', a: 'Monday (14 C)', b: 'Friday (9 C)', unit: 'C'}, 'Monday was 14 degrees and Friday was 9 degrees. Which day was colder?', 'Friday', ['friday']],
  [{op: 'convert', a: 3, b: 60, unit: 'hours_to_min'}, 'How many minutes are in 3 hours?', '180', ['180']],
  [{op: 'convert', a: 2, b: 1000, unit: 'km_to_m'}, 'How many meters are in 2 kilometers?', '2000', ['2000', '2,000']],
  [{op: 'convert', a: 4, b: 7, unit: 'weeks_to_days'}, 'How many days are in 4 weeks?', '28', ['28']],
  [{op: 'mul', a: 7, b: 6, unit: 'eggs'}, 'Six cartons each contain 7 eggs. How many eggs total?', '42', ['42']],
  [{op: 'add', a: 250, b: 175, unit: 'ml'}, 'Pour 250 ml of water and then 175 ml more. How many ml is that?', '425', ['425']],
  [{op: 'sub', a: 90, b: 36, unit: 'degrees'}, 'Subtract 36 from 90. What do you get?', '54', ['54']],
]
CALC_CASES.forEach(([calc, q, ans, acc]) => {
  cases.push({
    id: nextId(`F-${calc.op}`),
    type: 'F_calc_time_compare',
    sub: calc.op,
    entails: true,
    expectUnknown: false,
    calc,
    turns: [q],
    expectedAnswer: ans,
    acceptedSubstrings: acc,
    expectedTools: ['tool.reason-calc'],
  })
})

// -------------------------------------------------------------------------
// TYPE G: Quantifier / exception / disjunction contrasts (28 cases)
// -------------------------------------------------------------------------
for (let i = 0; i < 5; i++) {
  const c = EVAL_CAT[i], p = EVAL_PROP[i], subj = NAMES[i]
  cases.push({
    id: nextId('G-all'),
    type: 'G_quantifier_contrast',
    sub: 'all_yes',
    entails: true,
    expectUnknown: false,
    turns: [`All ${c}s are ${p}. ${subj} is a ${c}. Is ${subj} ${p}?`],
    expectedAnswer: 'yes',
    acceptedSubstrings: ['yes'],
    forbiddenSubstrings: ["don't know", 'no —'],
  })
  cases.push({
    id: nextId('G-some'),
    type: 'G_quantifier_contrast',
    sub: 'some_unk',
    entails: false,
    expectUnknown: true,
    turns: [`Some ${c}s are ${p}. ${subj} is a ${c}. Is ${subj} definitely ${p}?`],
    expectedAnswer: "I don't know",
    acceptedSubstrings: ["don't know", 'do not know', 'unknown', 'not necessarily', 'cannot tell', 'not enough'],
    forbiddenSubstrings: ['yes —', 'yes, definitely'],
  })
}
for (let i = 0; i < 5; i++) {
  const e1 = EVAL_ENT[i], e2 = EVAL_ENT[i + 5], p = EVAL_PROP[i + 2]
  cases.push({
    id: nextId('G-exn'),
    type: 'G_quantifier_contrast',
    sub: 'except_member_no',
    entails: true,
    expectUnknown: false,
    turns: [`Every creature in this valley is ${p}, except the ${e1}. Is the ${e1} ${p}?`],
    expectedAnswer: 'no',
    acceptedSubstrings: ['no'],
    forbiddenSubstrings: ['yes —', 'yes,', "don't know"],
  })
  cases.push({
    id: nextId('G-exr'),
    type: 'G_quantifier_contrast',
    sub: 'except_other_yes',
    entails: true,
    expectUnknown: false,
    turns: [`Every creature in this valley is ${p}, except the ${e1}. The ${e2} lives in this valley. Is the ${e2} ${p}?`],
    expectedAnswer: 'yes',
    acceptedSubstrings: ['yes'],
    forbiddenSubstrings: ['no —', 'no,', "don't know"],
  })
}
for (let i = 0; i < 4; i++) {
  const p = NAMES[i + 10], c1 = CITIES[i], c2 = CITIES[i + 4]
  cases.push({
    id: nextId('G-or1'),
    type: 'G_quantifier_contrast',
    sub: 'either_elim_yes',
    entails: true,
    expectUnknown: false,
    turns: [`${p} went to either ${c1} or ${c2}. ${p} did not go to ${c1}. Did ${p} go to ${c2}?`],
    expectedAnswer: 'yes',
    acceptedSubstrings: ['yes'],
    forbiddenSubstrings: ['no —', "don't know"],
  })
  cases.push({
    id: nextId('G-or2'),
    type: 'G_quantifier_contrast',
    sub: 'either_open_unk',
    entails: false,
    expectUnknown: true,
    turns: [`${p} went to either ${c1} or ${c2}. Did ${p} definitely go to ${c1}?`],
    expectedAnswer: "I don't know",
    acceptedSubstrings: ["don't know", 'do not know', 'unknown', 'not necessarily', 'cannot tell', 'either'],
    forbiddenSubstrings: ['yes —', 'yes, definitely'],
  })
}

// -------------------------------------------------------------------------
// 4-WORDING CONSISTENCY GROUPS (8 groups x 4 wordings = 32 cases)
// -------------------------------------------------------------------------
const GROUPS = [
  {
    groupId: 'g4w-1', type: 'A_visitor_memory', entails: true, expectUnknown: false,
    setup: ['My name is Priya and I live in Cordoba.'],
    qs: ['Where do I live?', 'Which city do I call home?', 'Can you remind me what city I live in?', 'Do you remember where I said I live?'],
    ans: 'Cordoba', acc: ['cordoba'],
  },
  {
    groupId: 'g4w-2', type: 'A_visitor_memory', entails: true, expectUnknown: false,
    setup: ['I work as a cartographer in Oslo.'],
    qs: ['What is my job?', 'What do I do for work?', 'Remind me of my profession.', 'What occupation did I tell you I have?'],
    ans: 'cartographer', acc: ['cartographer'],
  },
  {
    groupId: 'g4w-3', type: 'D_deductive_chains', entails: true, expectUnknown: false,
    setup: ['Every alder is a hardwood. All hardwoods are sturdy. This plank is alder.'],
    qs: ['Is this plank sturdy?', 'Does it follow that this plank is sturdy?', 'Would you say this plank is sturdy?', 'Can we conclude that this plank is sturdy?'],
    ans: 'yes', acc: ['yes'],
  },
  {
    groupId: 'g4w-4', type: 'D_deductive_chains', entails: false, expectUnknown: true,
    setup: ['Some otters are shy. Toby is an otter.'],
    qs: ['Is Toby definitely shy?', 'Must Toby be shy?', 'Does it follow that Toby is shy?', 'Can we prove Toby is shy?'],
    ans: "I don't know", acc: ["don't know", 'do not know', 'not necessarily', 'cannot tell', 'unknown'],
  },
  {
    groupId: 'g4w-5', type: 'B_followon_register', entails: true, expectUnknown: false,
    setup: ['What is the capital of Denmark?'],
    qs: ['And in Portugal?', 'What about Portugal?', 'Same question for Portugal.', 'And for Portugal?'],
    ans: 'Lisbon', acc: ['lisbon'],
  },
  {
    groupId: 'g4w-6', type: 'F_calc_time_compare', entails: true, expectUnknown: false,
    setup: [],
    qs: ['What is 15 plus 28?', 'Add 15 and 28.', 'If I have 15 and get 28 more, how many total?', 'Calculate the sum of 15 and 28.'],
    ans: '43', acc: ['43'],
  },
  {
    groupId: 'g4w-7', type: 'G_quantifier_contrast', entails: true, expectUnknown: false,
    setup: ['Every lantern here is brass except the tall one.'],
    qs: ['Is the tall one brass?', 'Would the tall lantern be made of brass?', 'Does the tall one count as brass?', 'Is the tall lantern brass?'],
    ans: 'no', acc: ['no'],
  },
  {
    groupId: 'g4w-8', type: 'E_property_contrast', entails: true, expectUnknown: false,
    setup: ['The puffin has orange feet, nests on rocky cliffs, and dives underwater.'],
    qs: ['Where does the puffin nest?', 'What is the nesting spot of the puffin?', 'On what kind of place does the puffin nest?', 'Tell me where the puffin nests.'],
    ans: 'rocky cliffs', acc: ['rocky cliffs', 'cliffs'],
  },
]
for (const g of GROUPS) {
  g.qs.forEach((q, k) => {
    cases.push({
      id: `dlg-g4w-${g.groupId.slice(-1)}-w${k + 1}`,
      type: g.type,
      sub: 'group_4wording',
      groupId: g.groupId,
      entails: g.entails,
      expectUnknown: g.expectUnknown,
      turns: [...g.setup, q],
      expectedAnswer: g.ans,
      acceptedSubstrings: g.acc,
    })
  })
}

const outPath = join(HERE, 'coherence.jsonl')
writeFileSync(outPath, cases.map(c => JSON.stringify(c)).join('\n') + '\n')
const manifest = {
  set: 'dialogue',
  status: 'development-and-coherence-eval',
  files: {
    'coherence.jsonl': {
      sha256: createHash('sha256').update(readFileSync(outPath)).digest('hex'),
      rows: cases.length,
    },
  },
}
writeFileSync(join(HERE, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n')

const byType = {}
for (const c of cases) byType[c.type] = (byType[c.type] ?? 0) + 1
console.log(JSON.stringify({total: cases.length, byType, groups: GROUPS.length}, null, 2))
