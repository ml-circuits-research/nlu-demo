// Tool Family 1: Session Facts (`src/tools/session-facts.mjs`) — vsaLLM-proposal.md §3.
// Remembers explicit conversation-local facts (visitor, assistant, third parties, events, quantities/stays),
// offers confirmation for ambiguous or reversed corrections ("Sorry, I got them backwards" -> "Do you mean...?"),
// applies or rejects confirmed offers ("Yes" / "No"), and recalls session facts.
// ZERO personality trait estimation, ZERO profiling scores, ZERO public KB mutation!

import {parseQuantityPhrase, humanizeQuantity, humanizeNumber, parseNumberToken} from '../kb/units.mjs'

const strip = (v, prefix) => {
  const s = String(v ?? '')
  return s.startsWith(prefix) ? s.slice(prefix.length) : s
}
const lower = s => String(s ?? '').trim().toLowerCase()

function isPlausibleAge(raw) {
  const n = parseNumberToken(raw)
  return n !== null && Number.isInteger(n) && n >= 1 && n <= 130
}

function isPureNumber(raw) {
  return parseNumberToken(raw) !== null
}

export function factSlotKey(subject, field, role = '') {
  return `${lower(subject)}|${lower(field)}|${lower(role)}`
}

export function activeSessionFacts(sessionState) {
  const map = new Map()
  for (const entry of sessionState?.facts ?? []) {
    if (!entry || entry.retracted) continue
    map.set(factSlotKey(entry.subject, entry.field, entry.role), entry)
  }
  return map
}

export function executeSessionRemember(call, {sessionState, resolveWireText, turnIndex = 0}) {
  const subject = strip(call.args?.subject ?? 'party.user', 'party.') || 'user'
  const field = strip(call.args?.field ?? '', 'field.')
  const rawValue = resolveWireText(call.args?.value)
  const role = call.args?.role && call.args.role !== 'arg.none' ? resolveWireText(call.args.role) : ''
  const explicitUnit = call.args?.unit && call.args.unit !== 'arg.none' ? resolveWireText(call.args.unit) : ''

  if (!field || !rawValue) {
    return {
      status: 'rejected',
      reason: 'missing-field-or-value',
      origin: 'tool.session-remember'
    }
  }
  if (field === 'age' && !isPlausibleAge(rawValue)) {
    return {
      status: 'rejected',
      reason: 'invalid-age-value',
      origin: 'tool.session-remember'
    }
  }
  if (field === 'name' && isPureNumber(rawValue)) {
    return {
      status: 'rejected',
      reason: 'numeric-name-rejected',
      origin: 'tool.session-remember'
    }
  }

  const parsedQty = parseQuantityPhrase(explicitUnit && isPureNumber(rawValue) ? `${rawValue} ${explicitUnit}` : rawValue)
  const currentMap = activeSessionFacts(sessionState)
  const slot = factSlotKey(subject, field, role)
  const previous = currentMap.get(slot) ?? null

  const factRecord = {
    id: `sf.${turnIndex}.${(sessionState?.facts?.length ?? 0) + 1}`,
    subject,
    field,
    role: role || '',
    value: rawValue,
    ...(parsedQty
      ? {
          numValue: parsedQty.value,
          unit: parsedQty.unit || explicitUnit || '',
          ...(parsedQty.countNoun ? {countNoun: parsedQty.countNoun} : {}),
          scale: parsedQty.scale,
          canonicalValue: parsedQty.canonicalValue
        }
      : explicitUnit
        ? {unit: explicitUnit}
        : {}),
    turn: turnIndex,
    origin: 'told',
    previousValue: previous ? previous.value : null
  }

  const updated = previous && lower(previous.value) !== lower(rawValue)
  return {
    status: 'found',
    count: 1,
    items: [factRecord],
    updated,
    previousValue: previous ? previous.value : null,
    committedFact: factRecord,
    origin: 'tool.session-remember',
    reply: formatRememberAcknowledgement(factRecord, updated)
  }
}

function formatRememberAcknowledgement(fact, updated) {
  const prefix = updated ? 'Updated: ' : 'Noted: '
  if (fact.field === 'stay' && fact.role) {
    const qty =
      fact.numValue !== undefined && fact.unit
        ? humanizeQuantity(fact.numValue, fact.unit, {prose: true})
        : fact.value
    return `${prefix}${qty} in ${fact.role}.`
  }
  if (fact.field === 'name') {
    return fact.subject === 'assistant'
      ? `Got it — you can call me ${fact.value}.`
      : updated
        ? `Got it, I will call you ${fact.value}.`
        : `Nice to meet you, ${fact.value}.`
  }
  if (fact.role) {
    return `${prefix}your ${fact.role}'s ${fact.field} is ${fact.value}.`
  }
  if (fact.field === 'city') return `${prefix}you live in ${fact.value}.`
  if (fact.field === 'work') return `${prefix}you work as ${fact.value}.`
  if (fact.field === 'hobby') return `${prefix}your hobby is ${fact.value}.`
  if (fact.field === 'likes') return `${prefix}you like ${fact.value}.`
  if (fact.field === 'schedule') return `${prefix}${fact.role || 'your schedule'} is ${fact.value}.`
  return `${prefix}${fact.field} is ${fact.value}.`
}

export function executeSessionOfferCorrection(call, {sessionState, turnIndex = 0, resolveWireText}) {
  const kind = strip(call.args?.kind ?? 'corr.swap_recent', 'corr.')
  const fieldFilter =
    call.args?.field && call.args.field !== 'arg.none' ? strip(call.args.field, 'field.') : null
  const currentFacts = [...activeSessionFacts(sessionState).values()]

  if (kind === 'swap_recent') {
    // Find the two most recent comparable facts sharing a field or physical scale (e.g. Riga=2 nights, Oslo=5 nights).
    const candidates = fieldFilter
      ? currentFacts.filter(f => f.field === fieldFilter)
      : currentFacts
    let pair = null
    for (let i = candidates.length - 1; i >= 1 && !pair; i--) {
      const b = candidates[i]
      for (let j = i - 1; j >= 0; j--) {
        const a = candidates[j]
        if (
          a.subject === b.subject &&
          a.field === b.field &&
          a.role &&
          b.role &&
          lower(a.role) !== lower(b.role)
        ) {
          pair = [a, b]
          break
        }
      }
    }
    if (!pair) {
      return {
        status: 'miss',
        count: 0,
        items: [],
        reason: 'no-swappable-fact-pair',
        origin: 'tool.session-offer-correction',
        reply: 'Which two details would you like me to swap?'
      }
    }

    const [first, second] = pair
    const replacementA = {
      ...first,
      value: second.value,
      numValue: second.numValue,
      unit: second.unit,
      scale: second.scale,
      canonicalValue: second.canonicalValue,
      previousValue: first.value,
      turn: turnIndex
    }
    const replacementB = {
      ...second,
      value: first.value,
      numValue: first.numValue,
      unit: first.unit,
      scale: first.scale,
      canonicalValue: first.canonicalValue,
      previousValue: second.value,
      turn: turnIndex
    }

    const valAText =
      replacementA.numValue !== undefined && replacementA.unit
        ? humanizeQuantity(replacementA.numValue, replacementA.unit, {prose: true})
        : replacementA.value
    const valBText =
      replacementB.numValue !== undefined && replacementB.unit
        ? humanizeQuantity(replacementB.numValue, replacementB.unit, {prose: true})
        : replacementB.value

    const sameUnit = replacementA.unit && replacementA.unit === replacementB.unit && replacementB.numValue !== undefined
    const valBQuestionText = sameUnit ? humanizeNumber(replacementB.numValue, {prose: true}) : valBText

    const question =
      first.field === 'stay'
        ? `Do you mean ${valAText} in ${first.role} and ${valBQuestionText} in ${second.role}?`
        : `Do you mean ${first.role} is ${valAText} and ${second.role} is ${valBText}?`

    const existingOffers = Array.isArray(sessionState?.pendingOffers)
      ? sessionState.pendingOffers
      : sessionState?.pendingOffer
        ? [sessionState.pendingOffer]
        : []
    const offer = {
      id: `wm.offer${existingOffers.length + 1}`,
      kind: 'swap_recent',
      field: first.field,
      turn: turnIndex,
      question,
      summary: `${first.role}=${valAText}, ${second.role}=${valBText}`,
      replacements: [replacementA, replacementB]
    }
    return {
      status: 'pending',
      count: 2,
      items: [replacementA, replacementB],
      pendingOffer: offer,
      openQuestion: {
        id: `q.${turnIndex}`,
        kind: 'confirm-correction',
        text: question,
        offerId: offer.id,
        options: [`${first.role}: ${valAText}`, `${second.role}: ${valBText}`],
        turn: turnIndex
      },
      origin: 'tool.session-offer-correction',
      reply: question
    }
  }

  // Single-fact replacement offer ("Do you mean ...?")
  const newVal = call.args?.value && call.args.value !== 'arg.none' ? resolveWireText(call.args.value) : ''
  const role = call.args?.role && call.args.role !== 'arg.none' ? resolveWireText(call.args.role) : ''
  const field = fieldFilter || currentFacts.at(-1)?.field || ''
  if (!field || !newVal) {
    return {
      status: 'ambiguous',
      count: 0,
      items: [],
      reason: 'unspecified-correction-target',
      origin: 'tool.session-offer-correction',
      reply: 'What should I update it to?'
    }
  }
  const parsedQty = parseQuantityPhrase(newVal)
  const replacement = {
    id: `sf.offer.${turnIndex}`,
    subject: 'user',
    field,
    role,
    value: newVal,
    ...(parsedQty
      ? {
          numValue: parsedQty.value,
          unit: parsedQty.unit,
          ...(parsedQty.countNoun ? {countNoun: parsedQty.countNoun} : {}),
          scale: parsedQty.scale,
          canonicalValue: parsedQty.canonicalValue
        }
      : {}),
    turn: turnIndex,
    origin: 'told'
  }
  const label = role ? `${newVal} for ${role}` : `${field} as ${newVal}`
  const question = `Do you mean ${label}?`
  const existingOffers = Array.isArray(sessionState?.pendingOffers)
    ? sessionState.pendingOffers
    : sessionState?.pendingOffer
      ? [sessionState.pendingOffer]
      : []
  const offer = {
    id: `wm.offer${existingOffers.length + 1}`,
    kind: 'replace',
    field,
    turn: turnIndex,
    question,
    summary: label,
    replacements: [replacement]
  }
  return {
    status: 'pending',
    count: 1,
    items: [replacement],
    pendingOffer: offer,
    openQuestion: {
      id: `q.${turnIndex}`,
      kind: 'confirm-correction',
      text: question,
      offerId: offer.id,
      options: [label],
      turn: turnIndex
    },
    origin: 'tool.session-offer-correction',
    reply: question
  }
}

export function executeSessionApplyCorrection(call, {sessionState, workingMemory, turnIndex = 0}) {
  const decision = strip(call.args?.decision ?? 'confirm.accept', 'confirm.')
  const offerId = call.args?.offer
  const sessionOffers = Array.isArray(sessionState?.pendingOffers)
    ? sessionState.pendingOffers
    : sessionState?.pendingOffer
      ? [sessionState.pendingOffer]
      : []
  const activeOffer =
    (workingMemory?.offers ?? []).find(o => o.id === offerId) ??
    sessionOffers.find(o => !offerId || o.id === offerId) ??
    null

  if (!activeOffer) {
    return {
      status: 'rejected',
      reason: 'no-open-offer',
      origin: 'tool.session-apply-correction'
    }
  }

  if (decision === 'reject') {
    return {
      status: 'found',
      count: 0,
      items: [],
      selectedRef: activeOffer.id,
      appliedOffer: null,
      closedOfferSummary: activeOffer.summary,
      closeOffer: true,
      origin: 'tool.session-apply-correction',
      reply: 'Okay, I kept the original details as they were.'
    }
  }

  const committedFacts = (activeOffer.replacements ?? []).map((r, idx) => ({
    ...r,
    id: `sf.${turnIndex}.corr.${idx + 1}`,
    turn: turnIndex,
    confirmedFromOffer: activeOffer.id
  }))

  return {
    status: 'found',
    count: committedFacts.length,
    items: committedFacts,
    selectedRef: activeOffer.id,
    committedFacts,
    appliedOffer: activeOffer,
    closedOfferSummary: activeOffer.summary,
    closeOffer: true,
    origin: 'tool.session-apply-correction',
    reply: `Updated to ${activeOffer.summary}.`
  }
}

export function executeSessionRecall(call, {sessionState, resolveWireText, turnIndex = 0}) {
  const subject = strip(call.args?.subject ?? 'party.user', 'party.') || 'user'
  const field = strip(call.args?.field ?? '', 'field.')
  const role = call.args?.role && call.args.role !== 'arg.none' ? resolveWireText(call.args.role) : ''
  const facts = [...activeSessionFacts(sessionState).values()].filter(
    f => f.subject === subject && f.field === field && (!role || lower(f.role) === lower(role))
  )

  if (!facts.length) {
    const relatedFacts = [...activeSessionFacts(sessionState).values()].filter(
      f => f.subject === subject && (!role || lower(f.role) === lower(role))
    )
    const knownFields = [...new Set(relatedFacts.map(f => f.field).filter(Boolean))]
    const targetDesc = role ? `${role}'s ${field}` : `your ${field}`
    const abstentionBody =
      subject === 'assistant' && field === 'name'
        ? "You haven't given me a personal name yet — I'm vsaLLM."
        : knownFields.length > 0 && role
          ? `You haven't told me ${targetDesc} yet (only ${knownFields.join(', ')}).`
          : `You haven't told me ${targetDesc} yet.`
    return {
      status: 'miss',
      count: 0,
      items: [],
      subject,
      field,
      role,
      origin: 'tool.session-recall',
      reply: abstentionBody
    }
  }

  if (facts.length > 1 && !role) {
    // Multiple distinct role facts (e.g., stays in two cities, or two relatives)
    if (field === 'stay' || field === 'duration') {
      const parts = facts.map(f => {
        const q = f.numValue !== undefined && f.unit ? humanizeQuantity(f.numValue, f.unit, {prose: true}) : f.value
        return f.role ? `${q} in ${f.role}` : q
      })
      return {
        status: 'found',
        count: facts.length,
        items: facts,
        origin: 'tool.session-recall',
        reply: `You stayed ${parts.join(' and ')}.`
      }
    }
    const candidates = facts.map(f => f.role || f.value)
    const reply = `Which one do you mean: ${candidates.join(' or ')}?`
    return {
      status: 'ambiguous',
      count: facts.length,
      items: facts,
      candidates,
      openQuestion: {
        id: `q.${turnIndex}`,
        kind: 'clarification',
        field,
        text: reply,
        options: candidates,
        turn: turnIndex
      },
      talkUpdate: {askedQuestion: true, lastQuestion: reply, field, askedTurn: turnIndex},
      origin: 'tool.session-recall',
      reply
    }
  }

  const hit = facts[0]
  let reply = `${hit.value}.`
  if (subject === 'assistant' && field === 'name') reply = `My name is ${hit.value}.`
  else if (hit.role && hit.field === 'stay') {
    const q = hit.numValue !== undefined && hit.unit ? humanizeQuantity(hit.numValue, hit.unit, {prose: true}) : hit.value
    reply = `You stayed ${q} in ${hit.role}.`
  } else if (hit.role) {
    reply = `Your ${hit.role}'s ${hit.field} is ${hit.value}.`
  } else if (field === 'name') reply = `Your name is ${hit.value}.`
  else if (field === 'city') reply = `You live in ${hit.value}.`
  else if (field === 'work') reply = `You work as ${hit.value}.`
  else if (field === 'hobby') reply = `Your hobby is ${hit.value}.`
  else if (field === 'likes') reply = `You like ${hit.value}.`

  return {
    status: 'found',
    count: 1,
    items: [hit],
    origin: 'tool.session-recall',
    reply
  }
}
