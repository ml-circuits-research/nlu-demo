# Conditional direction probe

This is an offline diagnostic. It cannot contribute to any success count. Run only via pworker. Inputs are the 108 visible first replies and the 108 visible pairs of short and long replies. Keep the four unreadable inputs. No model selection on this panel.

1. Start with the corresponding question from the tool bank, then supply the correct close action as an experimental prefix. Do not execute any observation or commit a transaction.
2. Read the five score logits for each of the two observation operations for the given dimension. Neither operation is an oracle label. Report them separately. Check the traced scores against normal pointer selection whenever the model itself picks either operation.
3. Also read them with the preceding argument set to the next dimension in bank order, wrapping at the end. Everything else, including the live question, remains unchanged. This tests the influence of the preceding argument only. Do not grade this alternative as a reply about the other dimension.
4. Report correct, opposite, neutral, unavailable, higher pole chosen, and number of altered scores and altered signs. Compare with the counts reader on the same replies. Keep target, previous, and the constant projection for both models.

Even a correct sign after a supplied prefix and operation does not show that the model could select the operation or find the right dimension. A difference with the alternate axis need not be useful. In particular, a change in magnitude alone cannot repair an incorrect direction.
