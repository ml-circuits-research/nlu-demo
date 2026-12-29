// Canonical closed-class English grammar module for vsaLLM.
// Strictly closed-class function words only: ZERO open-class nouns, verbs, places, or entity lists.
// Browser-bundleable: zero node: imports.

import {classes, auxiliaries, modals} from '../vendor/nlu/english.mjs'
import {numbers} from '../vendor/nlu/english-forms.mjs'

const freezeSet = items => Object.freeze(new Set(items))

export const FIRST_PERSON_PRONOUNS = freezeSet(['i', 'me', 'myself', 'we', 'us', 'ourselves'])
export const FIRST_PERSON_POSSESSIVES = freezeSet(['my', 'our', 'mine', 'ours'])
export const FIRST_PERSON = freezeSet([
  ...FIRST_PERSON_PRONOUNS,
  ...FIRST_PERSON_POSSESSIVES,
  "i'm", "i've", "i'd", "i'll", "we're", "we've", "we'd", "we'll", 'im'
])
export const SECOND_PERSON = freezeSet([
  'you', 'your', 'yours', 'yourself', 'yourselves',
  "you're", "you've", "you'd", "you'll"
])
export const FEMALE_PRONOUNS = freezeSet(['she', 'her', 'hers', 'herself'])
export const MALE_PRONOUNS = freezeSet(['he', 'him', 'his', 'himself'])
export const PLURAL_PRONOUNS = freezeSet(['they', 'them', 'their', 'theirs', 'themselves'])
export const OBJ_PRONOUNS = freezeSet(['it', 'its', 'itself', 'this', 'that'])
export const LOC_PRONOUNS = freezeSet(['there', 'here'])
export const ALL_POSSESSIVES = freezeSet(classes.possessive)

export const THIRD_PERSON_ANAPHORS = freezeSet([
  ...FEMALE_PRONOUNS,
  ...MALE_PRONOUNS,
  ...PLURAL_PRONOUNS,
  'it', 'its', 'itself'
])
export const DEMONSTRATIVES = freezeSet(classes.demonstrative)
export const ANAPHOR_WORDS = freezeSet([
  'it', 'its', 'itself', 'this', 'that', 'these', 'those', 'there',
  'they', 'them', 'their', 'theirs', 'themselves', 'one', 'ones',
  'he', 'she', 'him', 'her', 'his', 'hers', 'himself', 'herself'
])
export const ANAPHOR_FORMS = freezeSet([
  ...THIRD_PERSON_ANAPHORS,
  ...DEMONSTRATIVES,
  'both', 'same', 'other', 'others', 'another', 'either', 'neither', 'rest', 'former', 'latter', 'everything', 'such'
])
export const SHELL_HEADS = freezeSet([
  'one', 'ones', 'item', 'items', 'thing', 'things', 'anything', 'everything', 'which', 'those', 'these', 'them'
])

export const ARTICLES = freezeSet(classes.article)
export const LEADING_ART = freezeSet(['the', 'a', 'an', 'only', 'just', 'all'])
export const QUANTIFIERS = freezeSet(classes.quantifier)
export const NON_UNIVERSAL_QUANTS = freezeSet([
  'some', 'most', 'many', 'few', 'several', 'partly', 'sometimes', 'occasionally', 'likely', 'rarely'
])
export const INDEFINITES = freezeSet(classes.indefinite)

export const COPULA_VERBS = freezeSet(auxiliaries.be)
export const AUXILIARIES = freezeSet([...auxiliaries.be, ...auxiliaries.have, ...auxiliaries.do])
export const MODALS = freezeSet(modals)
export const NEGATIONS = freezeSet([...classes.negation, 'cannot', "can't"])
export const NEG_WORDS = freezeSet(['not', "n't", 'no', 'none', 'neither', 'never'])
export const WH_WORDS = freezeSet(classes.interrogative)

export const PREPOSITIONS = freezeSet([
  'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'from', 'as', 'into', 'about', 'over',
  'under', 'after', 'before', 'between', 'through', 'during', 'without', 'against',
  'within', 'along', 'around', 'than', 'near', 'nearby', 'close', 'onto', 'upon',
  'across', 'behind', 'beyond', 'beside', 'outside', 'inside', 'toward', 'towards'
])
export const PP_MARKERS = freezeSet([
  'of', 'in', 'on', 'at', 'from', 'to', 'with', 'without', 'for', 'by', 'about', 'under', 'over',
  'between', 'among', 'near', 'through', 'into', 'onto', 'before', 'after', 'during',
  'except', 'besides', 'beyond', 'like', 'around', 'across'
])
export const NOMINAL_PP_MARKERS = freezeSet(['of', 'without', 'besides', 'among'])
export const REL_MARKERS = freezeSet(['that', 'which', 'who', 'whom', 'whose'])
export const REL_ADVERB_MARKERS = freezeSet(['where', 'when', 'why'])

export const CONJUNCTIONS = freezeSet([
  'and', 'or', 'but', 'if', 'then', 'else', 'nor', 'so', 'yet', 'because', 'although',
  'though', 'while', 'unless', 'until', 'whether'
])
export const COORD_CONJUNCTIONS = freezeSet(['and', 'or', 'but', 'nor', 'plus', 'yet'])
export const SUBORDINATORS = freezeSet([
  'while', 'because', 'although', 'though', 'since', 'unless', 'until', 'if',
  'when', 'whenever', 'where', 'whereas', 'whether', 'after', 'before'
])
export const CONTINUATION_ADVERBS = freezeSet([
  'so', 'instead', 'also', 'too', 'otherwise', 'therefore', 'thus', 'hence', 'anyway', 'likewise', 'equally'
])

export const DISCOURSE_PARTICLES = freezeSet([
  'very', 'just', 'also', 'too', 'there', 'here', 'now', 'yes', 'no', 'ok', 'okay', 'please', 'sorry', 'actually', 'instead'
])
export const COURTESY_PARTICLES = freezeSet([
  'yes', 'no', 'ok', 'okay', 'yeah', 'yep', 'nope', 'nah', 'hmm', 'oops', 'hey', 'hello', 'hi',
  'please', 'sorry', 'thanks', 'thank', 'sure', 'well', 'maybe', 'really', 'actually'
])
export const AFFIRMATIVE_PARTICLES = freezeSet(['yes', 'yeah', 'yep', 'sure', 'correct', 'right', 'indeed'])
export const NEGATIVE_PARTICLES = freezeSet(['no', 'nope', 'nah', 'never'])
export const CORRECTION_CUES = freezeSet(['actually', 'instead', 'sorry', 'wait', 'oops', 'meant', 'correction'])
export const REVERSAL_CUES = freezeSet(['backwards', 'reversed', 'swapped', 'opposite', 'other way around'])

export const EXCLUSIVE_WORDS = freezeSet(['only', 'just', 'solely', 'merely', 'exclusively'])
export const LIGHT_VERBS = freezeSet([
  'say', 'said', 'says', 'saying', 'tell', 'told', 'take', 'took', 'taken',
  'get', 'got', 'go', 'went', 'come', 'came', 'make', 'made', 'know', 'knew'
])
export const REPORT_VERBS = freezeSet([
  'say', 'said', 'says', 'tell', 'told', 'think', 'thought', 'believe', 'know', 'knew',
  'mean', 'means', 'remember', 'recall', 'ask', 'asked'
])

export const CLOSED_CLASS_WORDS = freezeSet([
  ...ARTICLES,
  ...DEMONSTRATIVES,
  ...ALL_POSSESSIVES,
  ...QUANTIFIERS,
  ...classes.pronoun,
  ...INDEFINITES,
  ...NEGATIONS,
  ...WH_WORDS,
  ...AUXILIARIES,
  ...MODALS,
  ...PREPOSITIONS,
  ...CONJUNCTIONS,
  ...DISCOURSE_PARTICLES,
  ...LIGHT_VERBS
])

const buildNumberWords = () => {
  const out = {a: 1, an: 1}
  for (const [k, entries] of Object.entries(numbers)) {
    const first = entries?.[0]
    if (first && first[1] === 'cardinal' && Number.isFinite(first[0])) out[k] = first[0]
  }
  return Object.freeze(out)
}
export const NUMBER_WORDS = buildNumberWords()
