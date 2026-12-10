# Reference and scope recovery for the semantic reader

The chat needs references resolved before a semantic circuit reaches planning.
The current failure captures include complete original dialogue, syntax and
semantic outputs. Their proposed circuits express reviewed intent. Alternative
encodings can be equally correct. The useful contract is preserved meaning,
explicit uncertainty and provenance.

## Start with the existing decision machinery

The current reader already has a persistent entity registry, candidate
generation, role and agreement scores, exclusions, a learned reference scorer,
and logged decisions. Inspect the candidate list and selected decision before
adding another resolution algorithm. The relevant source files in
`soplang-nlu` are `lib/goal-session.mjs`,
`strategies/goal-rules/references.mjs`, `links.mjs`, `write.mjs`,
`decisions.mjs` and `refscore.mjs`. These observations refer to source revision
`333e43e8251ab2071ff3f0fb335bdfe9b9aebce4` and the demo's portable snapshot
`ed585ec655994b6de4697c6f9b5e0e39ad1a9145`.

For each reported case, locate the first stage where the intended relationship
disappears. A missing antecedent candidate, an incorrect ranking decision, an
incorrect syntax attachment and an output writer that drops a correct internal
binding need different changes. Compare both syntactic readers with identical
context, and replay fixed syntax through the goal rules to isolate those causes.

## Carry event identities and their argument structure

After “The bridge collapsed”, “When did that happen?” currently queries an
assistant reply, although the transcript contains no response. Check whether
the collapse event reaches the clause candidate set, how a hypothetical unseen
reply competes, and whether the chosen clause survives output writing.
A prior event should remain addressable by a stable identity with its
participants and scope.

The before/after pair is especially diagnostic. Both readers preserve the order
in the initial statement. Their follow-up “Which event happened first?” emits
identical circuits without either event or the comparison set. Keep the
comparison linked to both prior events and their ordering relation. The planner
can then perform the comparison using generic tools. The reader need not
calculate the answer. Preserve causal, conditional and concessive edges in the
same way when a later turn refers to them.
[Captured event and connective examples](../fails/discourse-reference-and-scope.json)

## Keep entity descriptions distinct from event qualifiers

“What influenced John Hurt at school?” yields a school location on the named
person with rVSS. “When were they born?” then inherits it. brainVSS can place
the location on the influence event. First inspect the syntax attachment, then
check semantic role assignment, and finally check which modifiers are copied
when the later reference takes up the person.

A mention record can distinguish stable identifying descriptions from
qualifiers belonging to one assertion or event. Reusing the person should
preserve its identity. Carrying a location, time or condition requires evidence
that it qualifies the requested event or identifies that entity. Preserve the
original assertion and its scope in session memory so the planner can inspect
it without attaching every earlier qualifier to the new question.
[Inherited scope captures](../fails/inherited-scope-and-tentative-source.json)

## Preserve uncertainty when assigning references

After “Mira met Lena”, subject continuity makes Mira a reasonable candidate for
“she”. The transcript also permits Lena. Preserve candidate identities and the
basis for choosing one when the available evidence cannot settle the choice.
Agreement, semantic role, recency, predicate compatibility and an ordered group
are useful features. A small scorer can rank these structural features.

A selected candidate should carry its original mention, speaker, turn and
supporting role. A low-confidence selection should remain revisable. Inspect
the existing weak-binding guard before propagating a selected pronoun into
persistent gender/person evidence. A mistaken binding can otherwise make the
next selection look more certain.

For “former” and “latter”, retain the ordered coordination group. Resolving the
item by position and resolving the returner from the loan event are distinct
decisions. The loan example exposes both failures. Its proposed answer leaves
the date open. No reference date is needed to test the reading.
[Ordered items and ambiguous people](../fails/discourse-reference-and-scope.json)

## Keep tentative assistant mentions traceable

“I found a possible source” introduces an unverified candidate. In independent
reader probes, its title can replace the person originally named by the user.
Preserve that the mention came from an assistant proposal, which earlier
subject it was proposed for, and whether the user subsequently selected it.
The latest title alone does not establish an identity relation.

Compare the full visible transcript with the exact transcript the chat
controller replays to the reader. The inherited-scope fixture records those
paths independently. They produce different failures. Standardize the
semantic session input and expose selection provenance before attributing
all differences to reference ranking.
[Both replay paths](../fails/inherited-scope-and-tentative-source.json)

## Preserve complete names before resolving overlapping function words

A confirmed public turn names Amenhotep I. The selected reader emits only
Amenhotep, while the other reader turns the suffix into a user reference.
The downstream source can then answer a different person's parent correctly.
Name-span conservation should compare the syntax mention with the complete
semantic name before accepting a resolved lookup selector.

Use syntax attachment and entity-span boundaries to distinguish a name suffix
from an independent first-person clause. Measure this on fresh personal,
dynastic and titled-work names, including ordinary first-person controls.
A blanket conversion of every standalone I into a name suffix would create
the opposite failure.
[Both observed reader outputs](../fails/proper-name-numeral-loss.json)

## Expose a recoverable semantic result

A useful public result would carry the original goal, any selected or unresolved
reference, candidate identities, context origins and inference decisions.
The existing `inferred` key can identify inherited semantic roles. More detailed
candidate lists may need a structured diagnostic result or a schema extension.
Document that representation before consumers depend on it.

Keep unresolved requested values open, including time, source and agent.
A request for a country should not assert the literal source “country”.
Schema validation catches malformed wires. Separate conservation checks must
verify that requested roles, participants and question status survived.
[Actual dialogue role losses](../fails/convquestions-role-loss.json)

The demo's optional downstream recovery can propose a reading with provenance
and let source tools verify it. Its removal point is the semantic-reader handoff.
Each upstream improvement should first run with downstream recovery disabled
so a fallback cannot conceal an unchanged reading.

## Measure changes across families

Use the recorded failures for diagnosis, then test fresh combinations of
participants, order, tense, pronoun form, speaker role and intervening turns.
Include successful controls and ambiguous examples whose appropriate output
leaves alternatives open. Hold entire dialogues and entity sets out of scorer
training. Keep public confirmation questions out of runtime knowledge.

Report syntax failures, absent antecedent candidates, candidate ranking errors,
lost output links, scope contamination and unresolved ambiguity separately.
Measure preserved roles and meaning on several hundred dialogues at a time,
then assess the final chat answer with the same tool budget. A candidate
ranking gain can coexist with a lost scope edge, so the final semantic circuit
also needs inspection.
