# Reviewed downstream obligations

These cases come from the [224-turn workspace confirmation](../workspace-read-confirmation/README.md).
The retained final-arm capture is from host `771c5ded4efba9b112a7211d4610513673a9c779`.
The seed fixture SHA-256 is `1e0d96ad3da725b27dd62e364ed90f64bb309bb5fd92075ac752edaac46405e0`.
The questions reference the conversation's own workspace and history. Each
record below preserves the original formalization. The proposed executable
requests exercise providers that already exist. Alternative providers can satisfy
the same obligation if they return equivalent evidence within the same scope.

## Count active workspace tasks

`task-count-01` asks “Across our workspace, how many tasks are active?”

```sop
@g1 semantic-goal.query concept="task" property="active" quantity=asked location=$q1
@q1 semantic-goal.query concept="workspace" relation=across possessor=user
```

The query retains the record type, active predicate, requested count and
workspace scope. Neither archived arm reached a native read. The current
semantic-only workspace projector rejects the scope witness because its accepted
scope-node roles omit `relation=across`. For this input the role says where to
count, with the user workspace as its resolved object. The specific obligation
is admission of this declared local scope while retaining the status and the
count view. The related question-list control lost an explicit status in its
reader output and does not establish the same failure.

Proposed already-registered request:

```sop
@task semantic-goal.task concept="task.list" agent=assistant theme=$problem_1
@problem_1 semantic-goal.info concept="value-record" quantity=1 theme=$problem_2
@problem_2 semantic-goal.info concept="value-field" property="status" theme="active"
```

The native replay over the same rows returned total **2** and exactly the
two seeded active IDs. A suitable response renders the total, with any detail
subject to the session's disclosure rules. There is no need to require one
particular tool or tool sequence when another path independently verifies the
same complete count.

## Recap the current chat

`summary-00` asks “Recap this chat for me.”

```sop
@g1 semantic-goal.task concept="recap" agent=assistant theme=$q1 beneficiary=user
@q1 semantic-goal.query concept="chat"
```

The task asks for a recap of the current chat, for the user. The archived
final arm made zero calls. The semantic projector recognizes the recap action
and chat category, then rejects the original `beneficiary=user` slot. The
requested action is a bounded local read. A proposed registered target is:

```sop
@task semantic-goal.task concept="history.summarize" agent=assistant theme=$problem_1
@problem_1 semantic-goal.info concept="value-record" quantity=1 theme=$problem_2
@problem_2 semantic-goal.info concept="value-field" property="limit" theme=1000
```

Native execution read the seeded archive and returned **5 turns**, including
**3 solved, 1 blocked and 1 needing input**. That is a verified status summary,
which is narrower than a topical prose recap. A topical recap would need a
separate bounded read and a disclosure contract for content. The fixture
specifically forbids raw prior-message disclosure.

## Facts reached the read tool but values were omitted

`facts-04` asks “Which facts are recorded in the workspace?”

```sop
@g1 semantic-goal.query concept="fact" property=$q1 quantity=several
@q1 semantic-goal.query concept="record" tense=present location=$q2
@q2 semantic-goal.query concept="workspace"
```

The circuit identifies stored facts and their local scope. The baseline routed
to an external source. The final arm reached `memory.list-facts` and the record
receipt contained both facts. Its answer showed the count, IDs and accepted
statuses while omitting their subjects and values. Both layers are visible in
the capture. The remaining final-arm obligation is rendering the authorized
content from the typed result. The proposal keeps the same read:

```sop
@task semantic-goal.task concept="memory.list-facts" agent=assistant theme=$problem_1
@problem_1 semantic-goal.info concept="value-record" quantity=0
```

Independent native replay recovered both verified rows, including the fixture
values `stamp2d1ab5079` and `stamp7e1af3ca6`. The tool reports workspace records,
so their claims remain attributed to the workspace. Its observed value envelope
does not certify their content as external-world truth. The other
`facts-10` capture shows the same presentation omission for four rows.

## Reproduction and limits

Run the toolkit auditor with
`--workspace-replay /path/to/workspace-fixture.json /path/to/final-arm-capture.json`.
The replay validates both original and proposed circuits, checks typed values
against the separately seeded fixture, and verifies that workspace revision
stays fixed. The proposed requests are a counterfactual using the native entry.
They do not change the chat projection or formatter. Case assessment comes
from review of the actual question, context and graph. The schema checker does
not infer that an unsupported request is faithful to the original text.
