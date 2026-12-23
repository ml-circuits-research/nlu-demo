# Replaying diagrams from a blank board in the chat session

This is a development check. Stories35, their proof, the owner's ten
drawing controls and their earlier results are public and have been seen.
All messages go to the shipped session intact, with the native rVSS
reader. Start one session per strategy, reset at the start of a story,
keep everything the model has done through the next five turns, including
mistakes. Explicitly decline proposed deletions. A refusal counts as a
failure even when a later step succeeds. There is no state restoration.
Save messages and snapshots before grading in a separate process.

Use the frozen stories35 functions for semantic equality and individual
changes. Report board equality per turn and for all six turns, without
crediting an already present effect. The original study additionally
compared internal memory. Here the primary measure is the drawing visible
after a real chat answer. Check non-drawing effects separately through
the recorded tools. An exact drawing in a later turn does not erase an
earlier mistake. Report first turns and all turns independently.

The ten additional controls are selected by index from the existing
model-only controls. The visitor supplied those words before the new
training. Inspect exact spelling, connectivity and node counts on the
actual board. The ambiguous connection in case 5 has no requested
direction, so either direction is valid. A random or unnamed node does
not require a particular name. The ten controls are separate from all
other totals. They are not an estimate for new visitors.
