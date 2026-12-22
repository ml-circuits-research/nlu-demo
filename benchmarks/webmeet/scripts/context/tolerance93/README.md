# Reviewer interpretation of the drawing, independent of execution success

This offline comparison accompanies the unchanged decomposition90 execution
grades and the independent visitor97 readings. No text, policy, or tool is
used to choose a result. It implements the broader definition proposed in
review 93 on the same developer-visible scenes, after those results were
already available.

* Exact means the frozen reference scene is equal to the final scene. Count
  clean execution separately. Do not drop a failed call because a later
  successful edit made it hard to see.
* A slip means a requested property on the right object changed, or a
  requested node or connection appeared, and no other property, object or
  connection changed without being requested. A wrong value, a partial
  drawing or a reversed arrow can qualify under this convention. A change
  to the fill when the fixture asks for the outline is an unrequested change
  in this view. The visitor's reading handles that ambiguity separately.
* Match new nodes by their final label first. Match remaining new nodes to
  free creation slots in creation order. Report all such matches, including
  severe spelling errors, as uncertain labels. Do not reuse a slot. For an
  arrow first require matching direction, then permit reversal only on the
  very same two objects. Use each expected arrow once.
* Count any visible unrequested change first. This includes a property on
  the wrong object, loss of an existing node or edge, an extra new object,
  and changing the board in response to a remark. Otherwise doing nothing
  on a request counts as ignored. An unchanged board on a remark is exact
  when the reference is exact. Deltas exclude incidental object identifiers,
  revision counters and the automatic placement of added nodes.
* Publish both exact and exact plus slips beside ignored and unsolicited
  changes. Always report reversals, uncertain names, partial slips with
  zero fulfilled effects, and deletions separately. None of these values
  replaces or adjusts the original scores.
