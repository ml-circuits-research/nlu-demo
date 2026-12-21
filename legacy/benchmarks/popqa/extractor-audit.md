# Evidence audit before changing extraction

The 240-question PopQA run ended with 92 turns whose last operation was
passage extraction, 64 whose last operation was ordinary passage search,
35 at the public-property source search, one at public-property verification
and three before tools. Other turns reached verification or direct lookup.
These are execution endpoints, rather than final-answer grades.
[Original panel and meaning scores](README.md)

| Evidence in the 92 extractor stops | Turns |
| --- | ---: |
| Retrieved subject-matching title and a reference alias in its lead | 13 |
| Retrieved subject-matching title without a reference alias | 40 |
| Other retrieved title with a reference alias in its lead | 10 |
| Other retrieved title without a reference alias | 29 |

The title comparison uses the dataset subject title and its aliases only in
this offline diagnosis. Reference aliases are used only by this audit.
An alias occurrence can describe another participant or relation. The absence
of a reference alias also permits an acceptable alternative or paraphrase.

Inspection across relation families found producer questions whose passage
named a director, disambiguation pages, an article about a different subject,
and requested roles lost by formalization. Among the 13 apparent
subject-and-answer overlaps, only a few had clear support for a scalar
requested relation. A color example requires a set of values. A capital
example also needs the direction preserved by the semantic circuit.

Scanning the complete installed lead collection added five lexical
opportunities outside the selected subject-matching leads. That count still
requires checking the relation and identity. Lowering extractor confidence
would expose the same sources to a weaker acceptance rule.

The next acquisition therefore targets a general relation graph with source
IDs, forward and reverse edge indexes, and explicit alias ambiguity. Its
import includes all released relations independently of the questions in this
panel. It complements passage evidence with mechanically imported structured
assertions. A later evaluation must measure final answers on new questions
and preserve the distinction between source support and real-world truth.
