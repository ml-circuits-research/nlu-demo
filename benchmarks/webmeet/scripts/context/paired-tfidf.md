# Direction from word and word-pair frequencies on training visitors

Supplement to R22.5, outside both VSS models. This is an internal learning curve. The intended primary pole of the visitor sheet is the target. The author knew the sheet. Exclude axes with no assigned direction. No question, axis or visitor ID enters the classifier. No predictions are available to the demo or used as labels.

At stages 16, 36 and 100 draw ten shuffled orders of visitor pairs with Python Random(731). Hold out the last two complete pairs in each order. Use nested training samples of 4 and 8 visitors at the first stage, adding 16 and 32 at stage 36, and 64 at stage 100. Compare sizes on the same held-out replies within each repetition. Repeated predictions for one visitor are correlated. Report unique visitor and reply counts. Nothing here is a sealed test.

Use the existing lowercase word tokenizer and adjacent pairs. Keep every training term. Apply 1 + log(count), smoothed inverse document frequency and unit L2 row normalization. Fit logistic regression with balanced class weights, C = 10 and a free intercept. Run through pworker only. Keep the existing raw count comparison unchanged.
