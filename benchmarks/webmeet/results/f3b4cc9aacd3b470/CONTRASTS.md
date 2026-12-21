# Affirmations and negations · f3b4cc9aacd3b470

The shipped quantized MiniLM embeds each original sentence. Cosine similarity measures proximity. Each independent chat starts empty. A plus or minus marks the observed direction on the target axis. A dot marks no observation. The conflict check sends both sentences to the same chat in sequence.

Mean cosine similarity was 0.774. These deliberately contrasting pairs are a diagnostic. Absence of a preference or experience need not imply a strong opposite preference.

| Strategy | Correct opposite directions | Positive on both | No score on negation | Flagged conflict in one chat |
|---|---:|---:|---:|---:|
| toolVSS | 23/24 | 0/24 | 1/24 | 23/24 |
| wireVSS | 23/24 | 0/24 | 1/24 | 23/24 |

| Axis | Affirmation | Contrast | Cosine | toolVSS | wireVSS |
|---|---|---|---:|---|---|
| reading | I love reading. | I don't love reading. | 0.7205 | + / − (mixed) | + / − (mixed) |
| reading | I enjoy reading novels. | I don't enjoy reading novels. | 0.8032 | + / − (mixed) | + / − (mixed) |
| team | I like working with a team. | I don't like working with a team. | 0.7299 | + / − (mixed) | + / − (mixed) |
| team | I prefer working with other people. | I prefer working alone. | 0.7345 | + / − (mixed) | + / − (mixed) |
| mentor | I enjoy teaching beginners. | I don't enjoy teaching beginners. | 0.7806 | + / − (mixed) | + / − (mixed) |
| mentor | I have mentored new engineers. | I have never mentored new engineers. | 0.7033 | + / − (mixed) | + / − (mixed) |
| order | I like making detailed plans. | I don't like making detailed plans. | 0.7408 | · / · | · / · |
| order | I love planning my week in advance. | I hate planning my week in advance. | 0.7998 | + / − (mixed) | + / − (mixed) |
| social | I enjoy meeting new people. | I do not enjoy meeting new people. | 0.7527 | + / − (mixed) | + / − (mixed) |
| social | I love going to crowded parties. | I avoid going to crowded parties. | 0.7873 | + / − (mixed) | + / − (mixed) |
| risk | I like taking risks. | I don't like taking risks. | 0.8366 | + / − (mixed) | + / − (mixed) |
| risk | I am comfortable taking financial risks. | I am not comfortable taking financial risks. | 0.8901 | + / − (mixed) | + / − (mixed) |
| creative | I enjoy painting portraits. | I do not enjoy painting portraits. | 0.7686 | + / − (mixed) | + / − (mixed) |
| practical | I like repairing bicycles. | I don't like repairing bicycles. | 0.8708 | + / − (mixed) | + / − (mixed) |
| inquiry | I enjoy doing scientific research. | I don't enjoy doing scientific research. | 0.6945 | + / − (mixed) | + / − (mixed) |
| languages | I enjoy learning foreign languages. | I dislike learning foreign languages. | 0.8036 | + / − (mixed) | + / − (mixed) |
| travel | I love traveling abroad. | I no longer love traveling abroad. | 0.7989 | + / − (mixed) | + / − (mixed) |
| movement | I like playing football. | I don't like playing football. | 0.8038 | + / − (mixed) | + / − (mixed) |
| sales | I have negotiated sales contracts. | I have never negotiated sales contracts. | 0.6298 | + / − (mixed) | + / − (mixed) |
| money | I manage the company budget. | I do not manage the company budget. | 0.7728 | + / − (mixed) | + / − (mixed) |
| lead | I lead a small team. | I do not lead a small team. | 0.838 | + / − (mixed) | + / − (mixed) |
| nature | I love hiking in the mountains. | I hate hiking in the mountains. | 0.7896 | + / − (mixed) | + / − (mixed) |
| helping | I enjoy volunteering at a shelter. | I don't enjoy volunteering at a shelter. | 0.7749 | + / − (mixed) | + / − (mixed) |
| learning | I like learning new skills. | I don't like learning new skills. | 0.7459 | + / − (mixed) | + / − (mixed) |
