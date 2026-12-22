# Complex drawing stories 35

This is a visible English development panel. A separate Codex author wrote all visitor messages and typed goals independently of the training author and before running either VSS policy. The author saw the review brief, editor contracts and previous development work. They did not inspect the new training stories. No external generation service, template generator or sealed judgments were used. This panel must remain outside training and runtime.

[Visitor messages](messages.jsonl) span 14 conversations of six turns each, all starting with a blank interactive board. The subjects range from moving artwork through a gallery to lighting a cabin. Each opening asks for 5 to 10 primitive operations. Subsequent turns ask for 2 to 5 each. Each story includes naming, drawing, editing, and adding a connection. Several rely on earlier discourse and several need only the present drawing. [Reference annotations](references.json) identify a descriptive subset of indirect requests. They identify examples for analysis and do not establish whether a model needs history to solve each case.

[Exclusion hashes](exclude.json) are sorted SHA-256 digests of UTF-8 requests after collapsing whitespace, trimming and lowercasing. They include the 84 scored requests and [one withdrawn draft](draft.jsonl) that would have required 11 operations. The training owner receives only these hashes for matching. A match forbids reuse. Literal inequality cannot establish semantic independence.

## What counts

The **own** trial starts from the empty board and executes the selected policy on all six messages, including turns following a rejected request. A failed transaction leaves the session as the executor returned it. The final board and conversations satisfying every turn are counted separately.

The **prepared** trial gives the same policy the certified board, selection and committed exchanges immediately before each message. Each observed result is scored independently. A perfect prepared run still tells us nothing about the ability to recover from an earlier mistake. The opening is repeated from the same blank session in both trials. Keep the denominators separate.

An exact turn requires a committed edit and the expected resulting board. Labels are case sensitive. All nodes, directed links, their multiplicities, styles, shapes, sizes, backgrounds, colours, drawing properties, bars and layout axis must match. Previous and current requested placements must hold, including through renames. Profile changes, active memory changes and a pending clarification count against success. Object serials, generated IDs, focus and revision numbers are implementation details. The primary comparison ignores incidental coordinates from creation order. A stricter result includes exact coordinates, layout order and manual layout status. Final state checks the resulting board and side effects regardless of whether the last edit went through. All six exact turns are required for a complete conversation.

For diagnosis, each requested effect has its own predicate on the observed before and after states. A rejected transaction gets zero effects. A requested rename must preserve the original object in this diagnostic. A connection matches by ordered endpoint labels. A requested property has to change to the expected value on the intended object. A changed placement must attain the requested direction relative to its anchor. These independent counts can look good on a board containing extra, unwanted objects. The exact comparison catches those errors.

An ordered call count is the length of the longest common subsequence of attempted calls and the authored reference. We report operation names and exact typed calls separately. A plan match also requires an explicit stop. The diagnostic includes attempts that later rolled back. A different valid ordering or different object numbering can reduce this count. Only scene comparisons establish successful execution. There is no composite score.

## Frozen evidence

- [goals.jsonl](goals.jsonl) contains the typed programs used for proof only. [proof.jsonl](proof.jsonl) records the two boards around each turn, committed replies and explicit effect checks.
- [readings.jsonl](readings.jsonl) contains visitor syntax from the pinned soplang-nlu rVSS reader. [input1.jsonl.gz](input1.jsonl.gz) and [input4.jsonl.gz](input4.jsonl.gz) contain the respective pre-turn snapshots. Each was restored through the SOP codec and checked against its live pre-decision representation. Input 1 shows current world and request. Input 4 adds committed request and reply syntax in order.
- [check.json](check.json) binds the hashes. Both input conditions replayed all 299 actions and stops through the actual typed editor including 158 pointers to in-turn creations. The maximum certified position counts were 165 and 221 respectively. This proves reachability only.
- [Preparation history](../../../results/context/stories35/preparation/README.md) retains draft mistakes. [Run instructions](../../../scripts/context/stories35/README.md) describe the frozen recorder and scorer.

## What could flatter this result

All conversations are visible. The author knew the supported editor vocabulary. Labels are short, distinct and usually stated directly. Each story starts empty and asks for drawing work throughout. The exact prepared state prevents previous errors from interfering. Later comparisons against this same panel are repeated development observations. They do not estimate independent performance on open conversations or other modules.
