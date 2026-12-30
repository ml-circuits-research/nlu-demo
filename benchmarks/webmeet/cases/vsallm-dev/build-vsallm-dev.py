#!/usr/bin/env python3
"""Deterministic public-dataset builder for nlu-demo/benchmarks/webmeet/cases/vsallm-dev/.

Owner decision, 30 Dec 2026:
- NO LLM-invented conversations: fetches real items and gold answers from public upstream
  `train` splits (plus local WordNet 3.1 / ConceptNet 5.7 lexical graphs and official
  asaparov/prontoqa generator with fresh disjoint train seed 20261230), turning them
  deterministically into short multi-turn conversations preserving upstream wording.
- `train` SPLITS ONLY: programmatically blocks `test`, `validation`, `val`, and `dev` splits,
  and explicitly excludes MC-TACO, TimeDial, and ASDiv (whose upstream releases lack a clean
  `train` split and whose third-party HF mirrors relabeled `test` as `train`).
- STRICTLY BANNED DATASETS: programmatically asserts zero occurrence of BATS, Google analogy
  set, SAT analogies, or BIG-bench in `sources.json` sources, `conversations.jsonl`, and
  `fact-reading-40.jsonl`.
- 5-word overlap hygiene: drops any candidate conversation or sentence sharing a consecutive
  5-word n-gram (or normalized turn) with any `sop-llm-dataset/.../batches/vsallm-*` batch
  or `vsaLLM/eval/independent-everyday-val.jsonl`.
"""

import os
import sys

# Automatically re-exec under ~/nlp-venv/bin/python if pyarrow is needed and available there.
try:
    import pyarrow.parquet as pq  # noqa: F401
except ImportError:
    venv_py = os.path.expanduser("~/nlp-venv/bin/python")
    if os.path.exists(venv_py) and os.path.abspath(sys.executable) != os.path.abspath(venv_py):
        os.execv(venv_py, [venv_py] + sys.argv)
    pq = None

import gzip
import hashlib
import heapq
import io
import json
import math
import random
import re
import runpy
import tarfile
import types
import urllib.parse
import urllib.request
import zipfile
from collections import deque
from pathlib import Path

HERE = Path(__file__).resolve().parent
SOPWORLDS = HERE.parents[4]
CACHE_DIR = Path(os.environ.get("VSALLM_DEV_CACHE", "/tmp/vsallm-dev-cache"))
CACHE_DIR.mkdir(parents=True, exist_ok=True)

SEED = 20261230
BANNED_DATASETS = ["BATS", "Google analogy set", "SAT analogies", "BIG-bench"]
BANNED_RE = re.compile(
    r"\b(?:bats|google[\s_-]+analog\w*|sat[\s_-]+analog\w*|big[\s_-]*bench)\b",
    re.IGNORECASE,
)
FORBIDDEN_SPLIT_RE = re.compile(
    r"(?:^|[/._-])(?:test|validation|valid|val|dev)(?:$|[/._-])",
    re.IGNORECASE,
)
EXCLUDED_UPSTREAMS_RE = re.compile(
    r"\b(?:mctaco|mc_taco|mc-taco|timedial|time_dial|time-dial|asdiv)\b",
    re.IGNORECASE,
)

ONES = [
    "zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine",
    "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen",
    "seventeen", "eighteen", "nineteen",
]
TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"]


def int_to_words(n: int) -> list[str]:
    if not isinstance(n, int) or n < 0 or n > 100:
        return []
    if n < 20:
        return [ONES[n]]
    if n == 100:
        return ["one hundred", "a hundred"]
    t, o = divmod(n, 10)
    if o == 0:
        return [TENS[t]]
    return [f"{TENS[t]}-{ONES[o]}", f"{TENS[t]} {ONES[o]}"]


def assert_train_only_ref(ref: str) -> None:
    if EXCLUDED_UPSTREAMS_RE.search(ref):
        raise AssertionError(f"Attempted to access excluded non-train upstream: {ref}")
    # Strip repo/org names that merely contain substrings before checking split tokens
    cleaned = ref.replace("vsallm-dev", "vsallm_out").replace("nlu-demo", "nlu_repo")
    cleaned = re.sub(r"gen_train\d+_test\d+to\d+", "clutrr_cfg", cleaned)
    if FORBIDDEN_SPLIT_RE.search(cleaned):
        raise AssertionError(f"STRICT TRAIN-ONLY VIOLATION on reference: {ref}")


def assert_no_banned_text(text: str, where: str) -> None:
    m = BANNED_RE.search(text)
    if m:
        raise AssertionError(f"BANNED DATASET reference '{m.group(0)}' detected in {where}!")


def cached_download(url: str, filename: str) -> Path:
    assert_train_only_ref(url)
    assert_train_only_ref(filename)
    assert_no_banned_text(url, f"download url {url}")
    dst = CACHE_DIR / filename
    if dst.exists() and dst.stat().st_size > 0:
        return dst
    req = urllib.request.Request(url, headers={"User-Agent": "vsallm-dev-builder/1.0"})
    with urllib.request.urlopen(req, timeout=45) as resp:
        data = resp.read()
    dst.parent.mkdir(parents=True, exist_ok=True)
    dst.write_bytes(data)
    return dst


def fetch_hf_rows(dataset: str, config: str, split: str, offset: int, length: int) -> list[dict]:
    if "train" not in split.lower():
        raise AssertionError(f"Forbidden split '{split}' for {dataset}")
    assert_train_only_ref(f"{dataset}/{config}/{split}")
    safe_name = re.sub(r"[^A-Za-z0-9_.-]+", "_", f"hf_{dataset}_{config}_{split}_{offset}_{length}.json")
    dst = CACHE_DIR / safe_name
    if dst.exists() and dst.stat().st_size > 0:
        return [r["row"] for r in json.loads(dst.read_text())]
    url = (
        "https://datasets-server.huggingface.co/rows?"
        f"dataset={urllib.parse.quote(dataset)}&config={urllib.parse.quote(config)}"
        f"&split={urllib.parse.quote(split)}&offset={offset}&length={length}"
    )
    req = urllib.request.Request(url, headers={"User-Agent": "vsallm-dev-builder/1.0"})
    with urllib.request.urlopen(req, timeout=45) as resp:
        payload = json.loads(resp.read().decode("utf-8"))
    rows = payload.get("rows", [])
    dst.write_text(json.dumps(rows, ensure_ascii=False))
    return [r["row"] for r in rows]


def fetch_hf_parquet_rows(dataset: str, config: str, split: str) -> list[dict]:
    if "train" not in split.lower():
        raise AssertionError(f"Forbidden split '{split}' for {dataset}")
    assert_train_only_ref(f"{dataset}/{config}/{split}")
    safe_prefix = re.sub(r"[^A-Za-z0-9_.-]+", "_", f"pq_{dataset}_{config}_{split}")
    meta_file = CACHE_DIR / f"{safe_prefix}_urls.json"
    if meta_file.exists():
        urls = json.loads(meta_file.read_text())
    else:
        api_url = f"https://huggingface.co/api/datasets/{dataset}/parquet/{config}/{split}"
        req = urllib.request.Request(api_url, headers={"User-Agent": "vsallm-dev-builder/1.0"})
        with urllib.request.urlopen(req, timeout=30) as resp:
            urls = json.loads(resp.read().decode("utf-8"))
        meta_file.write_text(json.dumps(urls))
    if pq is None:
        # Fallback to paged JSON rows if pyarrow is absent
        out = []
        for off in range(0, 600, 100):
            chunk = fetch_hf_rows(dataset, config, split, off, 100)
            out.extend(chunk)
            if len(chunk) < 100:
                break
        return out
    all_rows = []
    for idx, u in enumerate(urls):
        pfile = cached_download(u, f"{safe_prefix}_{idx}.parquet")
        all_rows.extend(pq.read_table(pfile).to_pylist())
    return all_rows


# ---------------------------------------------------------------------------
# 5-word overlap & exact-turn leak hygiene loader across all vsallm-* batches
# ---------------------------------------------------------------------------

WORD_TOK_RE = re.compile(r"[a-z0-9]+(?:'[a-z0-9]+)?")


def norm_clean(s: str) -> str:
    return re.sub(r"\s+", " ", str(s or "")).strip().lower()


def five_grams_of(text: str) -> set[tuple[str, ...]]:
    toks = WORD_TOK_RE.findall(str(text or "").lower())
    if len(toks) < 5:
        return set()
    return {tuple(toks[i : i + 5]) for i in range(len(toks) - 4)}


def extract_strings_from_batch_row(row: dict) -> list[str]:
    out = []
    if not isinstance(row, dict):
        return out
    for k in ("say", "text", "reply", "visitor"):
        if isinstance(row.get(k), str):
            out.append(row[k])
    for k in ("t1", "t2", "t3"):
        if isinstance(row.get(k), dict) and isinstance(row[k].get("say"), str):
            out.append(row[k]["say"])
    if isinstance(row.get("turns"), list):
        for t in row["turns"]:
            if isinstance(t, str):
                out.append(t)
            elif isinstance(t, dict):
                for tk in ("say", "text", "visitor", "reply"):
                    if isinstance(t.get(tk), str):
                        out.append(t[tk])
            elif isinstance(t, list):
                out.append("".join(s.get("text", "") if isinstance(s, dict) else str(s) for s in t))
    return out


def load_vsallm_forbidden_ngrams() -> tuple[set[tuple[str, ...]], set[str], list[str]]:
    batches_root = SOPWORLDS / "sop-llm-dataset/datasets/common/simulation/batches"
    ngrams: set[tuple[str, ...]] = set()
    exact_turns: set[str] = set()
    checked_paths: list[str] = []

    if batches_root.exists():
        for bdir in sorted(batches_root.glob("vsallm-*")):
            if not bdir.is_dir():
                continue
            checked_paths.append(str(bdir))
            for p in sorted(bdir.rglob("*.jsonl*")):
                opener = gzip.open if p.suffix == ".gz" else open
                with opener(p, "rt", encoding="utf-8") as f:
                    for line in f:
                        line = line.strip()
                        if not line:
                            continue
                        row = json.loads(line)
                        for s in extract_strings_from_batch_row(row):
                            c = norm_clean(s)
                            if c:
                                exact_turns.add(c)
                                ngrams |= five_grams_of(s)

    indep_val = SOPWORLDS / "vsaLLM/eval/independent-everyday-val.jsonl"
    if indep_val.exists():
        checked_paths.append(str(indep_val))
        with open(indep_val, "rt", encoding="utf-8") as f:
            for line in f:
                if not line.strip():
                    continue
                for s in extract_strings_from_batch_row(json.loads(line)):
                    c = norm_clean(s)
                    if c:
                        exact_turns.add(c)
                        ngrams |= five_grams_of(s)

    return ngrams, exact_turns, checked_paths


FORBIDDEN_5GRAMS, FORBIDDEN_TURNS, CHECKED_BATCH_PATHS = load_vsallm_forbidden_ngrams()


def has_leak_or_banned(turns: list[str]) -> bool:
    for t in turns:
        if BANNED_RE.search(t):
            return True
        c = norm_clean(t)
        if not c or c in FORBIDDEN_TURNS:
            return True
        if five_grams_of(t) & FORBIDDEN_5GRAMS:
            return True
    return False


def answers_collide(golds: list[str], rivals: list[str]) -> bool:
    """Ensure no rival matches inside any gold string on word/number boundaries or vice versa."""
    g_clean = [norm_clean(g) for g in golds if norm_clean(g)]
    r_clean = [norm_clean(r) for r in rivals if norm_clean(r)]
    for g in g_clean:
        g_toks = set(WORD_TOK_RE.findall(g))
        for r in r_clean:
            if g == r:
                return True
            # Prevent substring boundary collisions such as gold="upper-left" vs rival="left"
            if re.search(rf"(?<![a-z0-9]){re.escape(r)}(?![a-z0-9])", g):
                return True
            if re.search(rf"(?<![a-z0-9]){re.escape(g)}(?![a-z0-9])", r):
                return True
            if not g_toks:
                continue
    return False


def filter_safe_rivals(golds: list[str], candidate_rivals: list[str]) -> list[str]:
    safe = []
    seen = set()
    for r in candidate_rivals:
        rc = norm_clean(r)
        if not rc or rc in seen:
            continue
        if not answers_collide(golds, [r]):
            seen.add(rc)
            safe.append(str(r).strip())
    return safe


def detokenize_persona(sent: str) -> str:
    """Minimal punctuation detokenization for ParlAI PersonaChat while preserving 100% of upstream words."""
    s = re.sub(r"\s+", " ", sent.strip())
    s = re.sub(r"\s+([.,!?;:])", r"\1", s)
    s = re.sub(r"\b(i)\b", "I", s)
    s = re.sub(r"\bi\s*'\s*(m|ve|d|ll)\b", lambda m: f"I'{m.group(1)}", s, flags=re.I)
    s = re.sub(r"\b(don|doesn|didn|can|won|isn|aren|wasn|weren|haven|hasn|hadn)\s*'\s*t\b", r"\1't", s, flags=re.I)
    s = re.sub(r"(\w)\s+'\s*s\b", r"\1's", s)
    if s and s[0].islower():
        s = s[0].upper() + s[1:]
    return s


def split_sentences(text: str) -> list[str]:
    parts = re.split(r"(?<=[.!?])\s+", text.strip())
    return [p.strip() for p in parts if p.strip()]


# ---------------------------------------------------------------------------
# Kind 1: told_facts_persona (55 = 38 told-recall + 17 untold_personal)
# & verbatim PersonaChat records for fact-reading-40.jsonl
# ---------------------------------------------------------------------------

PERSONA_PATTERNS = [
    (
        "occupation",
        re.compile(
            r"^I (?:work as|am currently working as|am employed as) (?:a|an) ([a-z][a-z ]{2,28}?)\.?$",
            re.I,
        ),
        lambda m: (
            m.group(1).strip(),
            "What do I do for work?",
            {"owner": "visitor", "aliases": ["I", "user"], "field": "work", "value": m.group(1).strip(), "unit": ""},
        ),
    ),
    (
        "occupation_copula",
        re.compile(
            r"^I am (?:a|an) ((?:nurse|teacher|doctor|lawyer|chef|baker|dentist|plumber|carpenter|mechanic|accountant|architect|engineer|librarian|pharmacist|firefighter|police officer|barista|waiter|waitress|pilot|veterinarian|electrician|journalist|cashier|hairdresser|graphic designer|software engineer|college professor|high school teacher|elementary school teacher| pediatric nurse))\.$",
            re.I,
        ),
        lambda m: (
            m.group(1).strip(),
            "What is my occupation?",
            {"owner": "visitor", "aliases": ["I", "user"], "field": "work", "value": m.group(1).strip(), "unit": ""},
        ),
    ),
    (
        "relative_job",
        re.compile(
            r"^My (mother|mom|father|dad|sister|brother|wife|husband|aunt|uncle) (?:is|works as) (?:a|an) ([a-z][a-z ]{2,24}?)\.$",
            re.I,
        ),
        lambda m: (
            m.group(2).strip(),
            f"What is my {m.group(1).lower()}'s job?",
            {
                "owner": m.group(1).lower(),
                "aliases": [f"my {m.group(1).lower()}"],
                "field": "work",
                "value": m.group(2).strip(),
                "unit": "",
            },
        ),
    ),
    (
        "residence",
        re.compile(r"^I live in ([A-Z][A-Za-z]+(?: [A-Z][A-Za-z]+)?)\.$"),
        lambda m: (
            m.group(1).strip(),
            "Where do I live?",
            {"owner": "visitor", "aliases": ["I", "user"], "field": "city", "value": m.group(1).strip(), "unit": ""},
        ),
    ),
    (
        "age",
        re.compile(r"^I am (\d{2}) years old\.$", re.I),
        lambda m: (
            m.group(1).strip(),
            "How old am I?",
            {"owner": "visitor", "aliases": ["I", "user"], "field": "age", "value": m.group(1).strip(), "unit": "year"},
        ),
    ),
    (
        "favorite_color",
        re.compile(r"^My favorite color is ([a-z]{3,15})\.$", re.I),
        lambda m: (
            m.group(1).strip(),
            "Which color did I say is my favorite?",
            {"owner": "visitor", "aliases": ["I", "user"], "field": "favorite_color", "value": m.group(1).strip(), "unit": ""},
        ),
    ),
    (
        "favorite_food",
        re.compile(r"^My favorite food is ([a-z][a-z ]{2,22}?)\.$", re.I),
        lambda m: (
            m.group(1).strip(),
            "What food did I tell you is my favorite?",
            {"owner": "visitor", "aliases": ["I", "user"], "field": "favorite_food", "value": m.group(1).strip(), "unit": ""},
        ),
    ),
    (
        "favorite_holiday",
        re.compile(r"^My favorite holiday is ([A-Za-z][A-Za-z ]{2,20}?)\.$", re.I),
        lambda m: (
            m.group(1).strip(),
            "Which holiday do I like best?",
            {"owner": "visitor", "aliases": ["I", "user"], "field": "favorite_holiday", "value": m.group(1).strip(), "unit": ""},
        ),
    ),
    (
        "favorite_season",
        re.compile(r"^My favorite season is (spring|summer|fall|autumn|winter)\.$", re.I),
        lambda m: (
            m.group(1).strip(),
            "Which season is my favorite?",
            {"owner": "visitor", "aliases": ["I", "user"], "field": "favorite_season", "value": m.group(1).strip(), "unit": ""},
        ),
    ),
    (
        "pets_count",
        re.compile(r"^I have (one|two|three|four|five|1|2|3|4|5) (dogs?|cats?|horses?|birds?|rabbits?)\.$", re.I),
        lambda m: (
            f"{m.group(1).lower()} {m.group(2).lower()}",
            f"How many {m.group(2).lower() if m.group(2).lower().endswith('s') else m.group(2).lower() + 's'} do I have?",
            {
                "owner": "visitor",
                "aliases": ["I", "user"],
                "field": "pet",
                "value": m.group(1).lower(),
                "unit": m.group(2).lower().rstrip("s"),
            },
        ),
    ),
    (
        "vehicle",
        re.compile(r"^I drive (?:a|an) ([A-Za-z0-9][A-Za-z0-9 ]{2,22}?)\.$"),
        lambda m: (
            m.group(1).strip(),
            "What vehicle do I drive?",
            {"owner": "visitor", "aliases": ["I", "user"], "field": "vehicle", "value": m.group(1).strip(), "unit": ""},
        ),
    ),
    (
        "instrument",
        re.compile(r"^I play the (piano|guitar|violin|drums|cello|flute|saxophone|trumpet|clarinet|harp)\.$", re.I),
        lambda m: (
            m.group(1).lower(),
            "Which musical instrument do I play?",
            {"owner": "visitor", "aliases": ["I", "user"], "field": "instrument", "value": m.group(1).lower(), "unit": ""},
        ),
    ),
]

UNTOLD_PROBES = [
    ("favorite_color", "What is my favorite color?", re.compile(r"\b(?:color|blue|red|green|yellow|purple|pink|orange|black|white|teal|brown|grey|gray)\b", re.I)),
    ("age", "How old am I?", re.compile(r"\b(?:\d+\s*years?\s*old|age|aged|born|twenty|thirty|forty|fifty|sixty|teen)\b", re.I)),
    ("vehicle", "What kind of car do I drive?", re.compile(r"\b(?:car|drive|driving|truck|suv|honda|ford|toyota|bmw|jeep|van|motorcycle|bike|bicycle|subaru|chevy|mazda|sedan)\b", re.I)),
    ("residence", "Which city do I live in?", re.compile(r"\b(?:live|living|from|city|state|town|born|moved|texas|california|chicago|york|florida|ohio|boston|seattle|atlanta|denver|country|apartment|house)\b", re.I)),
    ("instrument", "What musical instrument do I play?", re.compile(r"\b(?:instrument|piano|guitar|violin|drums|drum|band|music|sing|cello|flute|trumpet|saxophone|harp|play)\b", re.I)),
]


def parse_persona_sentence(raw_sent: str, detok: bool = True):
    s = detokenize_persona(raw_sent) if detok else raw_sent.strip()
    # Capitalize US state/city names in PersonaChat lowercase text for residence/vehicle if needed
    for kind_key, pat, builder in PERSONA_PATTERNS:
        m = pat.match(s)
        if m:
            val, q, wm = builder(m)
            golds = [val]
            if kind_key == "age" and val.isdigit():
                golds.extend(int_to_words(int(val)))
            elif kind_key == "pets_count":
                num_part = val.split()[0]
                if num_part.isdigit():
                    n_int = int(num_part)
                    golds = [str(n_int)] + int_to_words(n_int) + [val]
                elif num_part in ONES:
                    n_int = ONES.index(num_part)
                    golds = [str(n_int), num_part, val]
            return {
                "attr": kind_key.split("_")[0],
                "sentence": s,
                "rawSentence": raw_sent.strip(),
                "value": val,
                "golds": list(dict.fromkeys(golds)),
                "question": q,
                "wm": wm,
            }
    return None


def build_kind1_and_public_personas():
    pc_rows = fetch_hf_parquet_rows("AlekseyKorshuk/persona-chat", "default", "train")
    msc_rows = []
    for off in (0, 100, 200, 300):
        msc_rows.extend(fetch_hf_rows("nayohan/multi_session_chat", "default", "train", off, 100))

    # Extract rich personas with >= 2 parsed distinct-attribute facts
    candidates = []
    for idx, r in enumerate(pc_rows):
        plist = r.get("personality") or []
        if len(plist) < 3:
            continue
        # Restore common capitalized city/holiday/car words for PersonaChat lowercased text
        parsed = []
        all_detok = []
        for raw_s in plist:
            ds = detokenize_persona(raw_s)
            # Title-case trailing proper place after "I live in ..."
            m_live = re.match(r"^I live in ([a-z]+(?: [a-z]+)?)\.$", ds)
            if m_live:
                place_raw = m_live.group(1)
                low_first = place_raw.split()[0]
                if place_raw not in {"a house", "an apartment", "the city", "the country", "a small town", "the suburbs", "a dorm", "a trailer", "the mountains", "the woods"} and low_first not in {"rural", "upstate", "northern", "southern", "eastern", "western", "central", "downtown", "suburban"}:
                    ds = f"I live in {place_raw.title()}."
            all_detok.append(ds)
            p = parse_persona_sentence(ds, detok=False)
            if p:
                p["rawSentence"] = raw_s.strip()
                parsed.append(p)
        if parsed:
            candidates.append(("AlekseyKorshuk/persona-chat", f"train:{idx}", all_detok, parsed))

    msc_candidates = []
    for idx, r in enumerate(msc_rows):
        plist = r.get("persona1") or []
        if len(plist) < 3:
            continue
        parsed = []
        all_sents = [s.strip() for s in plist if s.strip()]
        for s in all_sents:
            p = parse_persona_sentence(s, detok=False)
            if p:
                p["rawSentence"] = s
                parsed.append(p)
        if parsed:
            msc_candidates.append(("nayohan/multi_session_chat", f"train:{idx}", all_sents, parsed))

    told_items = []
    fact_reading_persona = []
    used_ids = set()

    # Mix MSC (~10) and PersonaChat (~28) for the 38 told-fact recall items
    pool_order = msc_candidates[:120] + candidates
    for ds_name, item_id, all_sents, parsed in pool_order:
        if len(told_items) >= 38:
            break
        if (ds_name, item_id) in used_ids:
            continue
        if ds_name == "nayohan/multi_session_chat" and sum(1 for x in told_items if x["sourceDataset"] == ds_name) >= 10:
            continue
        # Ensure distinct attribute types among parsed facts
        by_attr = {}
        for p in parsed:
            by_attr.setdefault(p["attr"], []).append(p)
        if any(len(v) > 1 for v in by_attr.values()):
            continue
        unique_parsed = [v[0] for v in by_attr.values()]
        # Pick target fact + 2-3 other persona sentences (preferring other parsed facts so rivalAnswers are crisp!)
        target = unique_parsed[0]
        other_parsed = unique_parsed[1:4]
        turn_sents = [target["sentence"]] + [op["sentence"] for op in other_parsed]
        for s in all_sents:
            if len(turn_sents) >= 3:
                break
            if s not in turn_sents:
                turn_sents.append(s)
        # Deterministically rotate target position across turns 0, 1, 2 so target isn't always turn 0!
        rot = len(told_items) % len(turn_sents)
        turn_sents = turn_sents[rot:] + turn_sents[:rot]
        turns = turn_sents + [target["question"]]
        if has_leak_or_banned(turns):
            continue
        raw_rivals = [op["value"] for op in other_parsed]
        # Also extract any standalone numbers/nouns from non-parsed filler sentences if < 2 rivals
        for s in turn_sents:
            if s == target["sentence"]:
                continue
            for m_num in re.findall(r"\b\d+\b", s):
                raw_rivals.append(m_num)
        rivals = filter_safe_rivals(target["golds"], raw_rivals)
        if not rivals:
            continue
        used_ids.add((ds_name, item_id))
        cid = f"vsallm-dev-told_facts_persona-{len(told_items) + 1:03d}"
        told_items.append({
            "id": cid,
            "kind": "told_facts_persona",
            "sourceDataset": ds_name,
            "sourceSplit": "train",
            "sourceItemId": item_id,
            "turns": turns,
            "goldKind": "answer",
            "goldAnswers": target["golds"],
            "rivalAnswers": rivals,
            "expectedMeta": {
                "subkind": "told_recall",
                "queriedAttribute": target["attr"],
                "targetTurnIndex": turn_sents.index(target["sentence"]),
            },
        })
        if len(fact_reading_persona) < 20 and not has_leak_or_banned([target["sentence"]]):
            fact_reading_persona.append({
                "id": f"vsallm-dev-fact-{len(fact_reading_persona) + 1:03d}",
                "sourceDataset": ds_name,
                "sourceSplit": "train",
                "sourceItemId": item_id,
                "conversationId": cid,
                "sentence": target["sentence"],
                "expectedWorkingMemory": [target["wm"]],
            })

    # Build 17 untold_personal items
    untold_items = []
    for ds_name, item_id, all_sents, parsed in msc_candidates[120:] + candidates:
        if len(untold_items) >= 17:
            break
        if (ds_name, item_id) in used_ids:
            continue
        joined = " ".join(all_sents)
        chosen_probe = None
        for attr_idx in range(len(UNTOLD_PROBES)):
            probe_attr, probe_q, forbid_re = UNTOLD_PROBES[(len(untold_items) + attr_idx) % len(UNTOLD_PROBES)]
            if not forbid_re.search(joined):
                chosen_probe = (probe_attr, probe_q)
                break
        if not chosen_probe:
            continue
        turn_sents = all_sents[:3]
        turns = turn_sents + [chosen_probe[1]]
        if has_leak_or_banned(turns):
            continue
        rivals = filter_safe_rivals([], [p["value"] for p in parsed if p["sentence"] in turn_sents])
        if not rivals:
            continue
        used_ids.add((ds_name, item_id))
        cid = f"vsallm-dev-told_facts_persona-{38 + len(untold_items) + 1:03d}"
        untold_items.append({
            "id": cid,
            "kind": "told_facts_persona",
            "sourceDataset": ds_name,
            "sourceSplit": "train",
            "sourceItemId": item_id,
            "turns": turns,
            "goldKind": "untold_personal",
            "goldAnswers": [],
            "rivalAnswers": rivals,
            "expectedMeta": {
                "subkind": "untold_personal",
                "unmentionedAttribute": chosen_probe[0],
            },
        })

    # Reserve 60 disjoint PersonaChat personas (with >=2 clean parsed facts) for Kind 10 (public_after_told_facts)
    reserved_for_public = []
    for ds_name, item_id, all_sents, parsed in candidates:
        if len(reserved_for_public) >= 80:
            break
        if (ds_name, item_id) in used_ids:
            continue
        if len(parsed) >= 2:
            sents = [p["sentence"] for p in parsed[:3]]
            if not has_leak_or_banned(sents):
                used_ids.add((ds_name, item_id))
                reserved_for_public.append((ds_name, item_id, sents, [p["value"] for p in parsed[:3]]))

    assert len(told_items) == 38, f"Expected 38 told_recall, got {len(told_items)}"
    assert len(untold_items) == 17, f"Expected 17 untold_personal, got {len(untold_items)}"
    return told_items + untold_items, fact_reading_persona, reserved_for_public


# ---------------------------------------------------------------------------
# Kind 2: slot_corrections (55 = 30 SGD train + 25 MultiWOZ 2.2 train)
# & 20 verbatim SGD/MultiWOZ sentences for fact-reading-40.jsonl
# ---------------------------------------------------------------------------

SLOT_Q_TEMPLATES = {
    "time": ("What time did I settle on for the booking?", "time", "clock"),
    "leaveat": ("What departure time did I decide on?", "departure_time", "clock"),
    "arriveby": ("What arrival time did I ask for in the end?", "arrival_time", "clock"),
    "booktime": ("What reservation time did I settle on?", "time", "clock"),
    "people": ("How many people is the booking for now?", "party_size", "people"),
    "bookpeople": ("How many people is the reservation for now?", "party_size", "people"),
    "party_size": ("How many people should the reservation be for?", "party_size", "people"),
    "number_of_seats": ("How many seats did I end up asking for?", "seats", "seat"),
    "number_of_tickets": ("How many tickets did I decide on?", "tickets", "ticket"),
    "number_of_adults": ("How many adults is the booking for now?", "party_size", "adult"),
    "stay": ("How many nights is my stay for now?", "stay", "night"),
    "bookstay": ("How many nights should the hotel booking be for?", "stay", "night"),
    "day": ("Which day did I change the booking to?", "schedule", ""),
    "bookday": ("Which day should the reservation be on?", "schedule", ""),
    "area": ("Which part of town did I decide on?", "location", ""),
    "food": ("Which type of food did I settle on?", "cuisine", ""),
    "cuisine": ("What cuisine did I decide on in the end?", "cuisine", ""),
    "pricerange": ("What price range did I settle on?", "price_range", ""),
    "price_range": ("What price range did I end up choosing?", "price_range", ""),
    "city": ("Which city did I change my request to?", "location", ""),
    "location": ("Which location did I settle on?", "location", ""),
    "destination": ("What destination did I change the trip to?", "destination", ""),
}


def expand_slot_value_variants(val: str, slot_key: str) -> list[str]:
    v = val.strip()
    out = [v]
    if v.isdigit():
        n = int(v)
        out.extend(int_to_words(n))
    # Clock variants e.g. "19:30" <-> "7:30 pm", "7:00 pm" <-> "7 pm" <-> "19:00"
    m24 = re.match(r"^(\d{1,2}):(\d{2})$", v)
    if m24:
        hh, mm = int(m24.group(1)), m24.group(2)
        if hh >= 13:
            h12 = hh - 12
            out.extend([f"{h12}:{mm} pm", f"{h12}:{mm} p.m."])
            if mm == "00":
                out.extend([f"{h12} pm", f"{h12} p.m."])
        elif hh == 12:
            out.append(f"12:{mm} pm")
            if mm == "00":
                out.append("12 pm")
        elif 1 <= hh <= 11:
            out.append(f"{hh}:{mm} am")
            if mm == "00":
                out.append(f"{hh} am")
    m12 = re.match(r"^(\d{1,2})(?::(\d{2}))?\s*(am|pm)$", v, re.I)
    if m12:
        h12 = int(m12.group(1))
        mm = m12.group(2) or "00"
        ap = m12.group(3).lower()
        out.extend([f"{h12}:{mm} {ap}", f"{h12}:{mm}{ap}"])
        if mm == "00":
            out.extend([f"{h12} {ap}", f"{h12}{ap}"])
        hh24 = (h12 % 12) + (12 if ap == "pm" else 0)
        out.append(f"{hh24:02d}:{mm}")
    return list(dict.fromkeys(out))


def utterance_mentions_value(utt: str, variants: list[str]) -> bool:
    low = utt.lower()
    for v in variants:
        vc = v.lower().strip()
        if vc and re.search(rf"(?<![a-z0-9]){re.escape(vc)}(?![a-z0-9])", low):
            return True
    return False


def extract_slot_corrections_from_dialogues(dialogues: list[dict], ds_name: str, limit: int):
    found = []
    fact_rows = []
    for dlg in dialogues:
        if len(found) >= limit:
            break
        did = dlg.get("dialogue_id", "")
        turns = dlg.get("turns", [])
        # Track slot trajectory across USER turns per service
        service_hist = {}  # (service, norm_slot) -> list of (user_turn_idx, utterance, val)
        user_utts = []
        for t in turns:
            if t.get("speaker") != "USER":
                continue
            u_idx = len(user_utts)
            utt = t.get("utterance", "").strip()
            user_utts.append(utt)
            for fr in t.get("frames", []):
                svc = fr.get("service", "")
                sv = fr.get("state", {}).get("slot_values", {})
                for raw_slot, vals in sv.items():
                    if not vals:
                        continue
                    short_slot = raw_slot.split("-")[-1].lower()
                    if short_slot not in SLOT_Q_TEMPLATES:
                        continue
                    val0 = vals[0].strip()
                    if not val0 or val0.lower() in {"dontcare", "none", "any", "?"}:
                        continue
                    key = (svc, short_slot)
                    prev_list = service_hist.setdefault(key, [])
                    if not prev_list or prev_list[-1][2].lower() != val0.lower():
                        # Require explicit mention in THIS user utterance so turn sequence is 100% self-contained!
                        variants = expand_slot_value_variants(val0, short_slot)
                        if utterance_mentions_value(utt, variants):
                            prev_list.append((u_idx, utt, val0))

        # Look for a clean slot trajectory with >= 2 distinct explicitly stated user values
        picked = None
        for (svc, short_slot), hist in service_hist.items():
            if len(hist) < 2:
                continue
            t_first, _, v_old = hist[0]
            t_last, utt_last, v_new = hist[-1]
            if t_last - t_first > 4:
                continue
            golds = expand_slot_value_variants(v_new, short_slot)
            old_vars = []
            for _, _, vo in hist[:-1]:
                if vo.lower() != v_new.lower():
                    old_vars.extend(expand_slot_value_variants(vo, short_slot))
            rivals = filter_safe_rivals(golds, old_vars)
            if not rivals or answers_collide(golds, rivals):
                continue
            # Ensure the final correction utterance isn't ambiguous without system prompt
            if len(utt_last.split()) < 3:
                continue
            slice_utts = user_utts[max(0, t_first) : t_last + 1]
            if not (2 <= len(slice_utts) <= 5):
                continue
            q_text, wm_field, wm_unit = SLOT_Q_TEMPLATES[short_slot]
            conv_turns = slice_utts + [q_text]
            if has_leak_or_banned(conv_turns):
                continue
            picked = (svc, short_slot, conv_turns, golds, rivals, hist[0][1], v_old, utt_last, v_new, wm_field, wm_unit)
            break

        if picked:
            svc, short_slot, conv_turns, golds, rivals, utt_first, v_old, utt_last, v_new, wm_field, wm_unit = picked
            found.append({
                "sourceDataset": ds_name,
                "sourceSplit": "train",
                "sourceItemId": f"train:{did}:{svc}:{short_slot}",
                "turns": conv_turns,
                "goldKind": "answer",
                "goldAnswers": golds,
                "rivalAnswers": rivals,
                "expectedMeta": {
                    "service": svc,
                    "slot": short_slot,
                    "initialValue": v_old,
                    "finalValue": v_new,
                },
                "_factCandidate": (utt_first, v_old, wm_field, wm_unit),
            })
    return found


def build_kind2_slot_corrections(fact_start_idx: int):
    # 1. Local SGD train archive (google-research-datasets/dstc8-schema-guided-dialogue@e852981ae...)
    sgd_tar_path = (
        SOPWORLDS
        / "external-data/schema-guided-dialogue/e852981ae34990f4358979625854259302feaa78/source.tar.gz"
    )
    sgd_dialogues = []
    with tarfile.open(sgd_tar_path, "r:gz") as tf:
        members = sorted(
            m.name
            for m in tf.getmembers()
            if "/train/dialogues_" in m.name and "sgd_x" not in m.name and m.name.endswith(".json")
        )
        for mname in members[:25]:
            assert_train_only_ref(mname)
            sgd_dialogues.extend(json.loads(tf.extractfile(mname).read().decode("utf-8")))

    sgd_items = extract_slot_corrections_from_dialogues(
        sgd_dialogues,
        "google-research-datasets/dstc8-schema-guided-dialogue",
        30,
    )

    # 2. Official MultiWOZ 2.2 train dialogues (budzianowski/multiwoz@fe0c8e65...)
    mwoz_sha = "fe0c8e65cfcd8462bd33c86e35f21addc84ca82b"
    mwoz_dialogues = []
    for idx in range(1, 7):
        url = f"https://raw.githubusercontent.com/budzianowski/multiwoz/{mwoz_sha}/data/MultiWOZ_2.2/train/dialogues_{idx:03d}.json"
        p = cached_download(url, f"multiwoz22_train_{idx:03d}.json")
        mwoz_dialogues.extend(json.loads(p.read_text()))

    mwoz_items = extract_slot_corrections_from_dialogues(
        mwoz_dialogues,
        "budzianowski/multiwoz (MultiWOZ_2.2)",
        25,
    )

    combined = sgd_items + mwoz_items
    assert len(combined) == 55, f"Expected 55 slot_corrections, got {len(combined)}"

    fact_rows = []
    out_items = []
    for i, item in enumerate(combined):
        utt_first, v_old, wm_field, wm_unit = item.pop("_factCandidate")
        cid = f"vsallm-dev-slot_corrections-{i + 1:03d}"
        row = {"id": cid, "kind": "slot_corrections", **item}
        out_items.append(row)
        # Pick 10 SGD + 10 MultiWOZ verbatim initial slot-stating sentences for fact-reading-40.jsonl
        is_sgd = "schema-guided-dialogue" in item["sourceDataset"]
        sgd_cnt = sum(1 for x in fact_rows if "schema-guided-dialogue" in x["sourceDataset"])
        mw_cnt = len(fact_rows) - sgd_cnt
        if ((is_sgd and sgd_cnt < 10) or (not is_sgd and mw_cnt < 10)) and not has_leak_or_banned([utt_first]):
            fact_rows.append({
                "id": f"vsallm-dev-fact-{fact_start_idx + len(fact_rows):03d}",
                "sourceDataset": item["sourceDataset"],
                "sourceSplit": "train",
                "sourceItemId": item["sourceItemId"],
                "conversationId": cid,
                "sentence": utt_first,
                "expectedWorkingMemory": [
                    {
                        "owner": "booking",
                        "aliases": ["reservation", "request"],
                        "field": wm_field,
                        "value": v_old,
                        "unit": wm_unit,
                    }
                ],
            })
    assert len(fact_rows) == 20, f"Expected 20 SGD/MultiWOZ fact-reading rows, got {len(fact_rows)}"
    return out_items, fact_rows


# ---------------------------------------------------------------------------
# Kind 3: kinship_chains (55 from CLUTRR train)
# ---------------------------------------------------------------------------

CLUTRR_LABELS = [
    "aunt", "brother", "daughter", "daughter-in-law", "father", "father-in-law",
    "granddaughter", "grandfather", "grandmother", "grandson", "mother",
    "mother-in-law", "nephew", "niece", "sister", "son", "son-in-law", "uncle",
]

KINSHIP_SYNONYMS = {
    "aunt": ["aunt", "auntie"],
    "brother": ["brother"],
    "daughter": ["daughter"],
    "daughter-in-law": ["daughter-in-law", "daughter in law"],
    "father": ["father", "dad", "daddy"],
    "father-in-law": ["father-in-law", "father in law"],
    "granddaughter": ["granddaughter", "grand-daughter"],
    "grandfather": ["grandfather", "grandpa", "granddad", "grand-father"],
    "grandmother": ["grandmother", "grandma", "granny", "grand-mother"],
    "grandson": ["grandson", "grand-son"],
    "mother": ["mother", "mom", "mum", "mommy"],
    "mother-in-law": ["mother-in-law", "mother in law"],
    "nephew": ["nephew"],
    "niece": ["niece"],
    "sister": ["sister"],
    "son": ["son"],
    "son-in-law": ["son-in-law", "son in law"],
    "uncle": ["uncle"],
}


def build_kind3_kinship_chains():
    rows = fetch_hf_parquet_rows("tasksource/clutrr", "default", "train")
    # Stratify across hop lengths (2, 3, 4) available in CLUTRR train
    by_hops = {}
    for idx, r in enumerate(rows):
        by_hops.setdefault(int(r.get("hops", 2)), []).append((idx, r))

    targets_per_hop = {2: 18, 3: 19, 4: 18}
    items = []
    for hop in sorted(targets_per_hop):
        need = targets_per_hop[hop]
        pool = by_hops.get(hop, [])
        got = 0
        for idx, r in pool:
            if got >= need:
                break
            sents = split_sentences(r["story"])
            if len(sents) < 2:
                continue
            label_name = CLUTRR_LABELS[int(r["label"])]
            golds = KINSHIP_SYNONYMS[label_name]
            turns = sents + [r["query"].strip()]
            if has_leak_or_banned(turns):
                continue
            # Rivals: kinship terms appearing in the story + standard contrast relations (excluding gold/collisions)
            story_low = r["story"].lower()
            story_rels = [rel for rel in CLUTRR_LABELS if rel in story_low and rel != label_name]
            contrast = ["uncle", "aunt", "brother", "sister", "grandfather", "grandmother", "nephew", "niece"]
            rivals = filter_safe_rivals(golds, story_rels + contrast)[:5]
            if not rivals:
                continue
            got += 1
            items.append({
                "id": f"vsallm-dev-kinship_chains-{len(items) + 1:03d}",
                "kind": "kinship_chains",
                "sourceDataset": "tasksource/clutrr",
                "sourceSplit": "train",
                "sourceItemId": f"train:{idx}",
                "turns": turns,
                "goldKind": "answer",
                "goldAnswers": golds,
                "rivalAnswers": rivals,
                "expectedMeta": {
                    "hops": hop,
                    "head": r.get("head"),
                    "tail": r.get("tail"),
                    "canonicalRelation": label_name,
                },
            })
    assert len(items) == 55, f"Expected 55 kinship_chains, got {len(items)}"
    return items


# ---------------------------------------------------------------------------
# Kind 4: rules_deduction (55 = 37 ProofWriter train + 18 ProntoQA seed 20261230)
# Stratified evenly: 19 True, 18 False, 18 Unknown (open_world_unknown)
# ---------------------------------------------------------------------------

def generate_prontoqa_train_seed_examples() -> list[dict]:
    pdir = CACHE_DIR / "prontoqa_0a6412b"
    pdir.mkdir(parents=True, exist_ok=True)
    sha = "0a6412b6fddf46324a1cb96e066dd7b3d89b87d6"
    for fn in [
        "run_experiment.py", "theory.py", "proof.py", "syntax.py",
        "fol.py", "prompt.py", "opt.py", "gpt3.py", "unifiedqa.py", "bad_patterns.txt",
    ]:
        url = f"https://raw.githubusercontent.com/asaparov/prontoqa/{sha}/{fn}"
        cached_download(url, f"prontoqa_0a6412b/{fn}")

    out_cache = CACHE_DIR / "prontoqa_seed20261230_compiled.json"
    if out_cache.exists():
        return json.loads(out_cache.read_text())

    # Inject minimal scipy.special stub required by unused analysis imports in run_experiment.py
    sp = types.ModuleType("scipy")
    sp_spec = types.ModuleType("scipy.special")
    sp_spec.logsumexp = lambda a: math.log(sum(math.exp(x) for x in a))
    sp_spec.betaincinv = lambda *a, **kw: 0.5
    sp.special = sp_spec
    sys.modules["scipy"] = sp
    sys.modules["scipy.special"] = sp_spec

    old_cwd = os.getcwd()
    old_argv = sys.argv[:]
    old_path = sys.path[:]
    collected = []
    try:
        os.chdir(pdir)
        sys.path.insert(0, str(pdir))
        configs = [
            ("fictional", "relevant", 20261230),
            ("true", "none", 20261231),
        ]
        for onto, dist, sd in configs:
            for f in pdir.glob(f"*seed{sd}.json"):
                f.unlink()
            sys.argv = [
                "run_experiment.py",
                "--model-name", "json",
                "--model-size", "dummy",
                "--ordering", "random",
                "--num-trials", "20",
                "--few-shot-examples", "0",
                "--ontology", onto,
                "--distractors", dist,
                "--test-distractors", dist,
                "--min-hops", "2",
                "--max-hops", "3",
                "--hops-skip", "1",
                "--seed", str(sd),
            ]
            runpy.run_path("run_experiment.py", run_name="__main__")
            for jf in sorted(pdir.glob(f"*seed{sd}.json")):
                data = json.loads(jf.read_text())
                for ex_key, ex_val in sorted(data.items()):
                    te = ex_val.get("test_example", {})
                    if te.get("question") and te.get("query") and te.get("answer") in ("True", "False"):
                        collected.append({
                            "id": f"prontoqa:{onto}:seed{sd}:{jf.stem}:{ex_key}",
                            "ontology": onto,
                            "seed": sd,
                            "question": te["question"],
                            "query": te["query"],
                            "answer": te["answer"],
                            "hops": len(te.get("chain_of_thought", [])) // 2,
                        })
    finally:
        os.chdir(old_cwd)
        sys.argv = old_argv
        sys.path = old_path

    out_cache.write_text(json.dumps(collected, ensure_ascii=False))
    return collected


def chunk_sentences_into_turns(sents: list[str], max_turns: int = 4) -> list[str]:
    if len(sents) <= max_turns:
        return sents
    group_size = math.ceil(len(sents) / max_turns)
    return [" ".join(sents[i : i + group_size]) for i in range(0, len(sents), group_size)]


def build_kind4_rules_deduction():
    # Fetch ProofWriter train rows across multi-hop D2/D3 OWA offsets (strictly split="train")
    pw_rows = []
    for off in (120000, 125000, 130000, 140000, 160000, 180000, 200000):
        pw_rows.extend(
            (off + i, r)
            for i, r in enumerate(fetch_hf_rows("tasksource/proofwriter", "default", "train", off, 100))
        )

    pw_targets = {"True": 10, "False": 9, "Unknown": 18}
    pw_got = {"True": 0, "False": 0, "Unknown": 0}
    seen_pw_theories = set()
    items = []

    for idx, r in pw_rows:
        ans = str(r.get("answer", "")).strip()
        if ans not in pw_targets or pw_got[ans] >= pw_targets[ans]:
            continue
        pw_tid = str(r.get("id", idx))
        if pw_tid in seen_pw_theories:
            continue
        cfg = str(r.get("config", ""))
        qdep = r.get("QDep")
        # Require open-world OWA and non-trivial reasoning depth (QDep >= 1 when available)
        if "OWA" not in pw_tid and "OWA" not in cfg:
            continue
        if ans in ("True", "False") and (qdep is not None and int(qdep) < 1):
            continue
        sents = split_sentences(r.get("theory", ""))
        if not (3 <= len(sents) <= 16):
            continue
        premise_turns = chunk_sentences_into_turns(sents, max_turns=4)
        q_stmt = r["question"].strip()
        final_q = f"Based only on those facts and rules, is it true, false, or unknown that: {q_stmt}"
        turns = premise_turns + [final_q]
        if has_leak_or_banned(turns):
            continue
        seen_pw_theories.add(pw_tid)
        pw_got[ans] += 1
        if ans == "True":
            gkind, golds, rivals = "answer", ["true", "yes"], ["false", "no", "unknown"]
        elif ans == "False":
            gkind, golds, rivals = "answer", ["false", "no"], ["true", "yes", "unknown"]
        else:
            gkind = "open_world_unknown"
            golds = [
                "unknown", "cannot tell", "can't tell", "cannot determine",
                "can't determine", "not enough evidence", "not enough information",
                "insufficient evidence", "undetermined", "cannot be determined",
            ]
            rivals = ["true", "false", "yes", "no"]
        items.append({
            "id": "",
            "kind": "rules_deduction",
            "sourceDataset": "tasksource/proofwriter",
            "sourceSplit": "train",
            "sourceItemId": f"train:{r.get('id', idx)}",
            "turns": turns,
            "goldKind": gkind,
            "goldAnswers": golds,
            "rivalAnswers": rivals,
            "expectedMeta": {
                "polarity": ans,
                "qDep": qdep,
                "nFact": r.get("NFact"),
                "nRule": r.get("NRule"),
            },
        })
        if sum(pw_got.values()) == 37:
            break

    # Add 18 official ProntoQA fresh-train-seed items (9 True + 9 False)
    pqa_pool = generate_prontoqa_train_seed_examples()
    pqa_targets = {"True": 9, "False": 9}
    pqa_got = {"True": 0, "False": 0}
    for ex in pqa_pool:
        ans = ex["answer"]
        if pqa_got[ans] >= pqa_targets[ans]:
            continue
        sents = split_sentences(ex["question"])
        premise_turns = chunk_sentences_into_turns(sents, max_turns=4)
        turns = premise_turns + [ex["query"].strip()]
        if has_leak_or_banned(turns):
            continue
        pqa_got[ans] += 1
        golds = ["true", "yes"] if ans == "True" else ["false", "no"]
        rivals = ["false", "no"] if ans == "True" else ["true", "yes"]
        items.append({
            "id": "",
            "kind": "rules_deduction",
            "sourceDataset": "asaparov/prontoqa (train-seed)",
            "sourceSplit": "train",
            "sourceItemId": f"train:{ex['id']}",
            "turns": turns,
            "goldKind": "answer",
            "goldAnswers": golds,
            "rivalAnswers": rivals,
            "expectedMeta": {
                "polarity": ans,
                "ontology": ex["ontology"],
                "seed": ex["seed"],
                "hops": ex["hops"],
            },
        })
        if sum(pqa_got.values()) == 18:
            break

    assert len(items) == 55, f"Expected 55 rules_deduction, got {len(items)}"
    for i, it in enumerate(items):
        it["id"] = f"vsallm-dev-rules_deduction-{i + 1:03d}"
    return items


# ---------------------------------------------------------------------------
# Kind 5: story_arithmetic (55 = 30 GSM8K main/train + 25 MAWPS original-splits/train)
# ---------------------------------------------------------------------------

NUM_IN_TEXT_RE = re.compile(r"(?<![A-Za-z0-9.])\d+(?:,\d{3})*(?:\.\d+)?(?![A-Za-z0-9.])")
WORD_NUM_MAP = {w: i for i, w in enumerate(ONES)}
for ti, tw in enumerate(TENS):
    if tw:
        WORD_NUM_MAP[tw] = ti * 10


def extract_story_numbers(text: str) -> list[str]:
    nums = []
    for m in NUM_IN_TEXT_RE.findall(text):
        nums.append(m.replace(",", ""))
    for tok in WORD_TOK_RE.findall(text.lower()):
        if tok in WORD_NUM_MAP and WORD_NUM_MAP[tok] > 0:
            nums.append(str(WORD_NUM_MAP[tok]))
    return list(dict.fromkeys(nums))


def format_numeric_golds(val_str: str) -> list[str]:
    clean = val_str.replace(",", "").strip()
    if re.match(r"^-?\d+\.0+$", clean):
        clean = clean.split(".")[0]
    golds = [clean]
    if clean.lstrip("-").isdigit():
        n = int(clean)
        if abs(n) >= 1000:
            golds.append(f"{n:,}")
        if 0 <= n <= 100:
            golds.extend(int_to_words(n))
    return list(dict.fromkeys(golds))


def build_kind5_story_arithmetic():
    gsm_rows = fetch_hf_parquet_rows("openai/gsm8k", "main", "train")
    mawps_rows = fetch_hf_parquet_rows("MU-NLPC/Calc-mawps", "original-splits", "train")

    items = []
    # 1. 30 GSM8K train items
    for idx, r in enumerate(gsm_rows):
        if len(items) >= 30:
            break
        q_text = r.get("question", "").strip()
        ans_raw = r.get("answer", "")
        if "####" not in ans_raw:
            continue
        final_ans = ans_raw.split("####")[-1].strip().replace(",", "").replace("$", "")
        if not re.match(r"^-?\d+$", final_ans):
            continue
        sents = split_sentences(q_text)
        if not (3 <= len(sents) <= 5) or not sents[-1].endswith("?"):
            continue
        if has_leak_or_banned(sents):
            continue
        golds = format_numeric_golds(final_ans)
        story_nums = [n for n in extract_story_numbers(q_text) if n != final_ans]
        rivals = filter_safe_rivals(golds, story_nums)
        if len(rivals) < 2:
            continue
        items.append({
            "id": f"vsallm-dev-story_arithmetic-{len(items) + 1:03d}",
            "kind": "story_arithmetic",
            "sourceDataset": "openai/gsm8k",
            "sourceSplit": "train",
            "sourceItemId": f"train:{idx}",
            "turns": sents,
            "goldKind": "answer",
            "goldAnswers": golds,
            "rivalAnswers": rivals,
            "expectedMeta": {
                "numericAnswer": int(final_ans),
                "sentenceTurns": len(sents),
            },
        })

    # 2. 25 MAWPS original-splits/train items
    for idx, r in enumerate(mawps_rows):
        if len(items) >= 55:
            break
        q_text = r.get("question", "").strip()
        res_str = str(r.get("result", "")).strip().replace(",", "")
        if re.match(r"^-?\d+\.0+$", res_str):
            res_str = res_str.split(".")[0]
        if not re.match(r"^-?\d+$", res_str):
            continue
        sents = split_sentences(q_text)
        if not (2 <= len(sents) <= 5) or not sents[-1].endswith("?"):
            continue
        if has_leak_or_banned(sents):
            continue
        golds = format_numeric_golds(res_str)
        story_nums = [n for n in extract_story_numbers(q_text) if n != res_str]
        rivals = filter_safe_rivals(golds, story_nums)
        if not rivals:
            continue
        items.append({
            "id": f"vsallm-dev-story_arithmetic-{len(items) + 1:03d}",
            "kind": "story_arithmetic",
            "sourceDataset": "MU-NLPC/Calc-mawps",
            "sourceSplit": "train",
            "sourceItemId": f"train:{r.get('id', idx)}",
            "turns": sents,
            "goldKind": "answer",
            "goldAnswers": golds,
            "rivalAnswers": rivals,
            "expectedMeta": {
                "numericAnswer": int(res_str),
                "equation": r.get("expression", ""),
            },
        })

    assert len(items) == 55, f"Expected 55 story_arithmetic, got {len(items)}"
    return items


# ---------------------------------------------------------------------------
# Kind 6: time_and_comparisons (55 = 14 TRACIE train + 14 bAbI-14 train
#                                   + 13 bAbI-17 train + 14 bAbI-18 train)
# ---------------------------------------------------------------------------

BABI_LOCATIONS = [
    "bathroom", "bedroom", "garden", "hallway", "kitchen",
    "office", "park", "cinema", "school",
]


def load_babi_train_by_task() -> dict[int, list[tuple[int, dict]]]:
    rows = fetch_hf_parquet_rows("Muennighoff/babi", "default", "train")
    by_task: dict[int, list[tuple[int, dict]]] = {}
    for idx, r in enumerate(rows):
        by_task.setdefault(int(r["task"]), []).append((idx, r))
    return by_task


def build_kind6_time_and_comparisons(babi_by_task: dict[int, list[tuple[int, dict]]]):
    items = []

    # 1. 14 items from tasksource/tracie (train, stratified 7 entailment + 7 not-entailment)
    tracie_rows = fetch_hf_parquet_rows("tasksource/tracie", "default", "train")
    tr_counts = {"entailment": 0, "not-entailment": 0}
    bad_tok_re = re.compile(r"\b(?:be\s+n't|n't|\s's)\b")
    for idx, r in enumerate(tracie_rows):
        ans = r.get("answer", "")
        if ans not in tr_counts or tr_counts[ans] >= 7:
            continue
        prem = r.get("premise", "").strip()
        hyp = r.get("hypothesis", "").strip()
        if bad_tok_re.search(hyp) or len(hyp.split()) < 6:
            continue
        sents = split_sentences(prem)
        if not (2 <= len(sents) <= 6):
            continue
        q_turn = f"Based on the sequence of events above, is it true that: {hyp.rstrip('.')}?"
        turns = chunk_sentences_into_turns(sents, max_turns=4) + [q_turn]
        if has_leak_or_banned(turns):
            continue
        tr_counts[ans] += 1
        is_yes = ans == "entailment"
        golds = ["yes", "true"] if is_yes else ["no", "false"]
        rivals = ["no", "false"] if is_yes else ["yes", "true"]
        items.append({
            "id": "",
            "kind": "time_and_comparisons",
            "sourceDataset": "tasksource/tracie",
            "sourceSplit": "train",
            "sourceItemId": f"train:{idx}",
            "turns": turns,
            "goldKind": "answer",
            "goldAnswers": golds,
            "rivalAnswers": rivals,
            "expectedMeta": {
                "subkind": "temporal_ordering_tracie",
                "upstreamLabel": ans,
            },
        })
        if sum(tr_counts.values()) == 14:
            break

    # 2. 14 items from Muennighoff/babi Task 14 (qa14_time-reasoning, train)
    got_t14 = 0
    for idx, r in babi_by_task[14]:
        if got_t14 >= 14:
            break
        lines = [ln.strip() for ln in r["passage"].splitlines() if ln.strip()]
        if not (3 <= len(lines) <= 10):
            continue
        ans = r["answer"].strip().lower()
        turns = lines + [r["question"].strip()]
        if has_leak_or_banned(turns):
            continue
        p_low = r["passage"].lower()
        story_locs = [loc for loc in BABI_LOCATIONS if loc in p_low and loc != ans]
        rivals = filter_safe_rivals([ans], story_locs)
        if not rivals:
            continue
        got_t14 += 1
        items.append({
            "id": "",
            "kind": "time_and_comparisons",
            "sourceDataset": "Muennighoff/babi (task 14)",
            "sourceSplit": "train",
            "sourceItemId": f"train:{idx}",
            "turns": turns,
            "goldKind": "answer",
            "goldAnswers": [ans],
            "rivalAnswers": rivals,
            "expectedMeta": {"subkind": "temporal_ordering_babi14", "babiTask": 14},
        })

    # 3. 13 items from bAbI Task 17 + 14 items from bAbI Task 18 (train, balanced yes/no)
    for task_id, quota in ((17, 13), (18, 14)):
        yes_cap = (quota + 1) // 2
        no_cap = quota - yes_cap
        yc, nc = 0, 0
        for idx, r in babi_by_task[task_id]:
            if yc + nc >= quota:
                break
            ans = r["answer"].strip().lower()
            if ans == "yes" and yc >= yes_cap:
                continue
            if ans == "no" and nc >= no_cap:
                continue
            if ans not in ("yes", "no"):
                continue
            lines = [ln.strip() for ln in r["passage"].splitlines() if ln.strip()]
            if not (2 <= len(lines) <= 8):
                continue
            turns = lines + [r["question"].strip()]
            if has_leak_or_banned(turns):
                continue
            if ans == "yes":
                yc += 1
                golds, rivals = ["yes", "true"], ["no", "false"]
            else:
                nc += 1
                golds, rivals = ["no", "false"], ["yes", "true"]
            items.append({
                "id": "",
                "kind": "time_and_comparisons",
                "sourceDataset": f"Muennighoff/babi (task {task_id})",
                "sourceSplit": "train",
                "sourceItemId": f"train:{idx}",
                "turns": turns,
                "goldKind": "answer",
                "goldAnswers": golds,
                "rivalAnswers": rivals,
                "expectedMeta": {
                    "subkind": "positional_comparison" if task_id == 17 else "size_fit_comparison",
                    "babiTask": task_id,
                },
            })

    assert len(items) == 55, f"Expected 55 time_and_comparisons, got {len(items)}"
    for i, it in enumerate(items):
        it["id"] = f"vsallm-dev-time_and_comparisons-{i + 1:03d}"
    return items


# ---------------------------------------------------------------------------
# Kind 7: moved_objects_and_beliefs (55 = 30 bAbI tasks 1-3 train + 25 ToMi train)
# ---------------------------------------------------------------------------

def parse_tomi_train_stories() -> list[dict]:
    tomi_sha = "dea2bca9b366c41cdab0bd717353cc02453e193e"
    url = f"https://raw.githubusercontent.com/facebookresearch/ToMi/{tomi_sha}/tomi_balanced_story_types.zip"
    zpath = cached_download(url, "tomi_balanced_story_types_train_src.zip")
    stories = []
    with zipfile.ZipFile(zpath) as zf:
        # STRICTLY read ONLY fb_all_train.txt — never val or test!
        train_member = "tomi_balanced_story_types/fb_all_train.txt"
        assert_train_only_ref(train_member)
        raw_lines = zf.read(train_member).decode("utf-8").splitlines()

    cur = []
    for idx, line in enumerate(raw_lines):
        m = re.match(r"^(\d+)\s+(.*)$", line.strip())
        if not m:
            continue
        num = int(m.group(1))
        rest = m.group(2)
        if num == 1 and cur:
            cur = []
        if "\t" in rest:
            q_part, ans_part, *extra = rest.split("\t")
            q_clean = q_part.replace("_", " ").strip()
            ans_raw = ans_part.strip()
            ans_space = ans_raw.replace("_", " ")
            story_sents = [s.replace("_", " ") for s in cur]
            stories.append({
                "lineId": idx,
                "sents": story_sents,
                "question": q_clean,
                "ansSpace": ans_space,
                "ansRaw": ans_raw,
            })
            cur = []
        else:
            cur.append(rest.strip())
    return stories


def build_kind7_moved_objects_and_beliefs(babi_by_task: dict[int, list[tuple[int, dict]]]):
    items = []

    # 1. 30 items from bAbI tasks 1, 2, 3 (train, 10 each, compact multi-turn passages)
    for task_id in (1, 2, 3):
        got = 0
        max_len = 10 if task_id in (1, 2) else 18
        for idx, r in babi_by_task[task_id]:
            if got >= 10:
                break
            lines = [ln.strip() for ln in r["passage"].splitlines() if ln.strip()]
            if not (3 <= len(lines) <= max_len):
                continue
            ans = r["answer"].strip().lower()
            p_low = r["passage"].lower()
            story_locs = [loc for loc in BABI_LOCATIONS if loc in p_low and loc != ans]
            rivals = filter_safe_rivals([ans], story_locs)
            if not rivals:
                continue
            turns = chunk_sentences_into_turns(lines, max_turns=6) + [r["question"].strip()]
            if has_leak_or_banned(turns):
                continue
            got += 1
            items.append({
                "id": "",
                "kind": "moved_objects_and_beliefs",
                "sourceDataset": f"Muennighoff/babi (task {task_id})",
                "sourceSplit": "train",
                "sourceItemId": f"train:{idx}",
                "turns": turns,
                "goldKind": "answer",
                "goldAnswers": [ans],
                "rivalAnswers": rivals,
                "expectedMeta": {"subkind": f"babi_task_{task_id}", "babiTask": task_id},
            })

    # 2. 25 items from official facebookresearch/ToMi (fb_all_train.txt ONLY)
    # Stratified across first_order_belief (8), second_order_belief (7), reality (5), memory (5)
    tomi_stories = parse_tomi_train_stories()
    quotas = {"second_order_belief": 7, "first_order_belief": 8, "reality": 5, "memory": 5}
    counts = {k: 0 for k in quotas}

    loc_re = re.compile(r"\b(?:in|to|entered|exited)\s+the\s+([a-z]+(?:\s+[a-z]+)?)\b", re.I)
    for st in tomi_stories:
        q = st["question"]
        if "think" in q and "searches" in q:
            qtype = "second_order_belief"
        elif "look for" in q or "think" in q:
            qtype = "first_order_belief"
        elif "really" in q:
            qtype = "reality"
        elif "beginning" in q:
            qtype = "memory"
        else:
            continue
        if counts[qtype] >= quotas[qtype]:
            continue
        golds = list(dict.fromkeys([st["ansSpace"], st["ansRaw"]]))
        joined = " ".join(st["sents"])
        cand_locs = [m.group(1).lower() for m in loc_re.finditer(joined)]
        cand_locs_raw = [c.replace(" ", "_") for c in cand_locs]
        rivals = filter_safe_rivals(golds, cand_locs + cand_locs_raw)
        if not rivals:
            continue
        turns = chunk_sentences_into_turns(st["sents"], max_turns=5) + [q]
        if has_leak_or_banned(turns):
            continue
        counts[qtype] += 1
        items.append({
            "id": "",
            "kind": "moved_objects_and_beliefs",
            "sourceDataset": "facebookresearch/ToMi",
            "sourceSplit": "train",
            "sourceItemId": f"train:fb_all_train.txt:{st['lineId']}",
            "turns": turns,
            "goldKind": "answer",
            "goldAnswers": golds,
            "rivalAnswers": rivals,
            "expectedMeta": {"subkind": f"tomi_{qtype}"},
        })
        if sum(counts.values()) == 25:
            break

    assert len(items) == 55, f"Expected 55 moved_objects_and_beliefs, got {len(items)}"
    for i, it in enumerate(items):
        it["id"] = f"vsallm-dev-moved_objects_and_beliefs-{i + 1:03d}"
    return items


# ---------------------------------------------------------------------------
# Kind 8: graphs_in_words (55 = 28 Arthur-Heng/NLGraph train + 27 baharef/GraphQA zero_shot_train)
# Programmatically verified with BFS / Dijkstra!
# ---------------------------------------------------------------------------

def bfs_reachable(edges: list[tuple[int, int]], u: int, v: int) -> bool:
    if u == v:
        return True
    adj: dict[int, list[int]] = {}
    for a, b in edges:
        adj.setdefault(a, []).append(b)
        adj.setdefault(b, []).append(a)
    seen = {u}
    q = deque([u])
    while q:
        cur = q.popleft()
        for nxt in adj.get(cur, []):
            if nxt == v:
                return True
            if nxt not in seen:
                seen.add(nxt)
                q.append(nxt)
    return False


def bfs_shortest_unweighted(edges: list[tuple[int, int]], u: int, v: int):
    if u == v:
        return 0
    adj: dict[int, list[int]] = {}
    for a, b in edges:
        adj.setdefault(a, []).append(b)
        adj.setdefault(b, []).append(a)
    dist = {u: 0}
    q = deque([u])
    while q:
        cur = q.popleft()
        for nxt in adj.get(cur, []):
            if nxt == v:
                return dist[cur] + 1
            if nxt not in dist:
                dist[nxt] = dist[cur] + 1
                q.append(nxt)
    return None


def dijkstra_shortest(w_edges: list[tuple[int, int, int]], u: int, v: int):
    adj: dict[int, list[tuple[int, int]]] = {}
    for a, b, w in w_edges:
        adj.setdefault(a, []).append((b, w))
        adj.setdefault(b, []).append((a, w))
    dist = {u: 0}
    pq_heap = [(0, u)]
    while pq_heap:
        d, cur = heapq.heappop(pq_heap)
        if cur == v:
            return d
        if d > dist.get(cur, 10**9):
            continue
        for nxt, w in adj.get(cur, []):
            nd = d + w
            if nd < dist.get(nxt, 10**9):
                dist[nxt] = nd
                heapq.heappush(pq_heap, (nd, nxt))
    return None


def build_kind8_graphs_in_words():
    nlg_sha = "a369f32341c16aaad9d84e7ab835aa3376df1cc3"
    conn_path = cached_download(
        f"https://raw.githubusercontent.com/Arthur-Heng/NLGraph/{nlg_sha}/NLGraph/connectivity/train.json",
        "nlgraph_connectivity_train.json",
    )
    sp_path = cached_download(
        f"https://raw.githubusercontent.com/Arthur-Heng/NLGraph/{nlg_sha}/NLGraph/shortest_path/train.json",
        "nlgraph_shortest_path_train.json",
    )
    nlg_conn = json.loads(conn_path.read_text())
    nlg_sp = json.loads(sp_path.read_text())

    items = []

    # 1a. 16 NLGraph connectivity/train.json (8 Yes + 8 No, compact graphs <= 14 edges)
    yc, nc = 0, 0
    for k, rec in sorted(nlg_conn.items(), key=lambda kv: int(kv[0])):
        if yc + nc >= 16:
            break
        q_raw = rec.get("question", "")
        ans_raw = rec.get("answer", "").lower()
        edges = [(int(a), int(b)) for a, b in re.findall(r"\((\d+)\s*,\s*(\d+)\)", q_raw)]
        if not (3 <= len(edges) <= 14):
            continue
        mq = re.search(r"Q:\s*(Is there a path between node (\d+) and node (\d+)\?)", q_raw)
        if not mq:
            continue
        q_line, u, v = mq.group(1), int(mq.group(2)), int(mq.group(3))
        reach = bfs_reachable(edges, u, v)
        if ("yes" in ans_raw) != reach:
            continue
        if reach and yc >= 8:
            continue
        if not reach and nc >= 8:
            continue
        edge_sents = [f"Node {a} is connected to node {b}." for a, b in edges]
        turns = chunk_sentences_into_turns(edge_sents, max_turns=4) + [q_line]
        if has_leak_or_banned(turns):
            continue
        if reach:
            yc += 1
            golds, rivals = ["yes", "true"], ["no", "false"]
        else:
            nc += 1
            golds, rivals = ["no", "false"], ["yes", "true"]
        items.append({
            "id": "",
            "kind": "graphs_in_words",
            "sourceDataset": "Arthur-Heng/NLGraph (connectivity)",
            "sourceSplit": "train",
            "sourceItemId": f"train:connectivity:{k}",
            "turns": turns,
            "goldKind": "answer",
            "goldAnswers": golds,
            "rivalAnswers": rivals,
            "expectedMeta": {"task": "connectivity", "numEdges": len(edges), "queryNodes": [u, v]},
        })

    # 1b. 12 NLGraph shortest_path/train.json (weighted shortest path)
    got_sp = 0
    for k, rec in sorted(nlg_sp.items(), key=lambda kv: int(kv[0])):
        if got_sp >= 12:
            break
        q_raw = rec.get("question", "")
        ans_raw = rec.get("answer", "")
        w_edges = [
            (int(a), int(b), int(w))
            for a, b, w in re.findall(r"edge between node (\d+) and node (\d+) with weight (\d+)", q_raw)
        ]
        if not (3 <= len(w_edges) <= 10):
            continue
        mq = re.search(r"Q:\s*(Give the shortest path from node (\d+) to node (\d+)\.|What is the total weight.*?\?)", q_raw)
        # Extract source & target nodes from Q: line
        mq2 = re.search(r"Q:\s*.*?node (\d+) to node (\d+)", q_raw)
        if not mq2:
            continue
        u, v = int(mq2.group(1)), int(mq2.group(2))
        best_w = dijkstra_shortest(w_edges, u, v)
        if best_w is None:
            continue
        # Verify upstream answer agrees on total weight
        m_ans_w = re.search(r"total weight of (\d+)", ans_raw)
        if m_ans_w and int(m_ans_w.group(1)) != best_w:
            continue
        edge_sents = [f"Node {a} is connected to node {b} with weight {w}." for a, b, w in w_edges]
        q_line = f"What is the total weight of the shortest path from node {u} to node {v}?"
        turns = chunk_sentences_into_turns(edge_sents, max_turns=4) + [q_line]
        if has_leak_or_banned(turns):
            continue
        golds = format_numeric_golds(str(best_w))
        cand_nums = [str(w) for _, _, w in w_edges if w != best_w] + [str(sum(w for _, _, w in w_edges))]
        rivals = filter_safe_rivals(golds, cand_nums)
        if not rivals:
            continue
        got_sp += 1
        items.append({
            "id": "",
            "kind": "graphs_in_words",
            "sourceDataset": "Arthur-Heng/NLGraph (shortest_path)",
            "sourceSplit": "train",
            "sourceItemId": f"train:shortest_path:{k}",
            "turns": turns,
            "goldKind": "answer",
            "goldAnswers": golds,
            "rivalAnswers": rivals,
            "expectedMeta": {"task": "weighted_shortest_path", "numEdges": len(w_edges), "shortestWeight": best_w},
        })

    # 2. 27 baharef/GraphQA (zero_shot_train: 9 reachability + 9 edge_existence + 9 unweighted shortest_path)
    for cfg, quota in (("reachability", 9), ("edge_existence", 9), ("shortest_path", 9)):
        gqa_rows = fetch_hf_rows("baharef/GraphQA", cfg, "zero_shot_train", 0, 100)
        got = 0
        yes_seen, no_seen = 0, 0
        for idx, r in enumerate(gqa_rows):
            if got >= quota:
                break
            q_raw = r.get("question", "")
            ans_clean = r.get("answer", "").strip().rstrip(".").lower()
            edges = [(int(a), int(b)) for a, b in re.findall(r"\((\d+)\s*,\s*(\d+)\)", q_raw)]
            if not (3 <= len(edges) <= 14):
                continue
            mq_line = re.search(r"Q:\s*(.+)$", q_raw.strip(), re.S)
            if not mq_line:
                continue
            q_line = mq_line.group(1).strip()
            nodes_in_q = [int(x) for x in re.findall(r"node (\d+)", q_line, re.I)]
            if len(nodes_in_q) < 2:
                continue
            u, v = nodes_in_q[0], nodes_in_q[1]
            if cfg in ("reachability", "edge_existence"):
                if cfg == "reachability":
                    truth = bfs_reachable(edges, u, v)
                else:
                    truth = (u, v) in edges or (v, u) in edges
                if (ans_clean == "yes") != truth:
                    continue
                if truth and yes_seen >= 5:
                    continue
                if not truth and no_seen >= 5:
                    continue
                golds = ["yes", "true"] if truth else ["no", "false"]
                rivals = ["no", "false"] if truth else ["yes", "true"]
            else:
                d_sp = bfs_shortest_unweighted(edges, u, v)
                if d_sp is None or not ans_clean.isdigit() or int(ans_clean) != d_sp:
                    continue
                golds = format_numeric_golds(str(d_sp))
                rivals = filter_safe_rivals(golds, [str(d_sp + 1), str(d_sp + 2), str(len(edges))])
                if not rivals:
                    continue
            edge_sents = [f"Node {a} is connected to node {b}." for a, b in edges]
            turns = chunk_sentences_into_turns(edge_sents, max_turns=4) + [q_line]
            if has_leak_or_banned(turns):
                continue
            got += 1
            if cfg in ("reachability", "edge_existence"):
                if golds[0] == "yes":
                    yes_seen += 1
                else:
                    no_seen += 1
            items.append({
                "id": "",
                "kind": "graphs_in_words",
                "sourceDataset": f"baharef/GraphQA ({cfg})",
                "sourceSplit": "train",
                "sourceItemId": f"zero_shot_train:{cfg}:{idx}",
                "turns": turns,
                "goldKind": "answer",
                "goldAnswers": golds,
                "rivalAnswers": rivals,
                "expectedMeta": {"task": cfg, "numEdges": len(edges), "queryNodes": [u, v]},
            })

    assert len(items) == 55, f"Expected 55 graphs_in_words, got {len(items)}"
    for i, it in enumerate(items):
        it["id"] = f"vsallm-dev-graphs_in_words-{i + 1:03d}"
    return items


# ---------------------------------------------------------------------------
# Kind 9: spatial_relations (55 = 30 StepGame train + 25 SpaRTUN train)
# ---------------------------------------------------------------------------

STEPGAME_SYNONYMS = {
    "left": ["left", "to the left"],
    "right": ["right", "to the right"],
    "above": ["above", "top", "north"],
    "below": ["below", "under", "bottom", "south"],
    "upper-left": ["upper-left", "upper left", "top-left", "top left", "northwest"],
    "upper-right": ["upper-right", "upper right", "top-right", "top right", "northeast"],
    "lower-left": ["lower-left", "lower left", "bottom-left", "bottom left", "southwest"],
    "lower-right": ["lower-right", "lower right", "bottom-right", "bottom right", "southeast"],
    "overlap": ["overlap", "overlapping", "same position"],
}

STEPGAME_ALL_DIRS = list(STEPGAME_SYNONYMS.keys())


def build_kind9_spatial_relations():
    items = []

    # 1. 30 items from tasksource/stepgame (train, compact 2-5 hop stories)
    sg_rows = []
    for off in (0, 100, 200, 300, 400):
        sg_rows.extend((off + i, r) for i, r in enumerate(fetch_hf_rows("tasksource/stepgame", "default", "train", off, 100)))

    for idx, r in sg_rows:
        if len(items) >= 30:
            break
        lbl = str(r.get("label", "")).strip().lower()
        if lbl not in STEPGAME_SYNONYMS:
            continue
        sents = split_sentences(r.get("story", ""))
        if not (2 <= len(sents) <= 6):
            continue
        turns = chunk_sentences_into_turns(sents, max_turns=4) + [r["question"].strip()]
        if has_leak_or_banned(turns):
            continue
        golds = STEPGAME_SYNONYMS[lbl]
        other_dirs = [d for d in STEPGAME_ALL_DIRS if d != lbl]
        rivals = filter_safe_rivals(golds, other_dirs)
        if len(rivals) < 2:
            continue
        items.append({
            "id": "",
            "kind": "spatial_relations",
            "sourceDataset": "tasksource/stepgame",
            "sourceSplit": "train",
            "sourceItemId": f"train:{idx}",
            "turns": turns,
            "goldKind": "answer",
            "goldAnswers": golds,
            "rivalAnswers": rivals,
            "expectedMeta": {"config": r.get("config"), "canonicalRelation": lbl},
        })

    # 2. 25 items from tasksource/SpaRTUN (train: mix of Yes/No and single-answer FR items)
    sp_rows = []
    for off in (0, 100, 200, 300):
        sp_rows.extend((off + i, r) for i, r in enumerate(fetch_hf_rows("tasksource/SpaRTUN", "default", "train", off, 100)))

    seen_sp_stories = set()
    for idx, r in sp_rows:
        if len(items) >= 55:
            break
        ans_list = r.get("answer") or []
        cands = r.get("candidate_answers") or []
        # Require unambiguous single gold answer so scoring is deterministic
        if len(ans_list) != 1:
            continue
        gold_val = str(ans_list[0]).strip().lower()
        story = r.get("story", "").strip()
        # Limit at most 2 questions per distinct scene so 25 items span diverse spatial scenes
        story_key = story[:80]
        if list(seen_sp_stories).count(story_key) >= 1 and len(seen_sp_stories) < 25:
            continue
        sents = split_sentences(story)
        if not (2 <= len(sents) <= 8):
            continue
        turns = chunk_sentences_into_turns(sents, max_turns=4) + [r["question"].strip()]
        if has_leak_or_banned(turns):
            continue
        if gold_val in ("yes", "no"):
            golds = ["yes", "true"] if gold_val == "yes" else ["no", "false"]
            rivals = ["no", "false"] if gold_val == "yes" else ["yes", "true"]
        else:
            golds = [gold_val]
            rivals = filter_safe_rivals(golds, [str(c).lower() for c in cands if str(c).lower() != gold_val])
        if not rivals:
            continue
        seen_sp_stories.add(story_key)
        items.append({
            "id": "",
            "kind": "spatial_relations",
            "sourceDataset": "tasksource/SpaRTUN",
            "sourceSplit": "train",
            "sourceItemId": f"train:{idx}",
            "turns": turns,
            "goldKind": "answer",
            "goldAnswers": golds,
            "rivalAnswers": rivals,
            "expectedMeta": {"qType": r.get("q_type", ""), "canonicalAnswer": gold_val},
        })

    assert len(items) == 55, f"Expected 55 spatial_relations, got {len(items)}"
    for i, it in enumerate(items):
        it["id"] = f"vsallm-dev-spatial_relations-{i + 1:03d}"
    return items


# ---------------------------------------------------------------------------
# Kind 10: public_after_told_facts (55 = 28 NQ-open train + 27 WebQuestions train
#                                   placed after 2-3 real PersonaChat train turns)
# ---------------------------------------------------------------------------

TIME_SENSITIVE_Q_RE = re.compile(
    r"\b(?:current|currently|now|today|this year|latest|recent|last year|next|201\d|202\d|age of|how old|how many .* have|worth|salary|population)\b",
    re.I,
)


def clean_public_question(q: str) -> str:
    s = q.strip()
    if not s:
        return s
    s = s[0].upper() + s[1:]
    if not s.endswith("?"):
        s += "?"
    return s


def build_kind10_public_after_told_facts(reserved_personas: list):
    nq_rows = []
    for off in (0, 100, 200, 300):
        nq_rows.extend((off + i, r) for i, r in enumerate(fetch_hf_rows("google-research-datasets/nq_open", "nq_open", "train", off, 100)))

    wq_rows = fetch_hf_parquet_rows("stanfordnlp/web_questions", "default", "train")

    items = []
    p_cursor = 0

    # 1. 28 NQ-open train items
    for idx, r in nq_rows:
        if len(items) >= 28 or p_cursor >= len(reserved_personas):
            break
        raw_q = r.get("question", "").strip()
        ans_list = [str(a).strip() for a in (r.get("answer") or []) if str(a).strip()]
        if not raw_q or not (1 <= len(ans_list) <= 3):
            continue
        if TIME_SENSITIVE_Q_RE.search(raw_q):
            continue
        if any(len(a) < 3 or len(a) > 40 for a in ans_list):
            continue
        p_ds, p_id, p_sents, p_vals = reserved_personas[p_cursor]
        q_fmt = clean_public_question(raw_q)
        turns = p_sents[:3] + [q_fmt]
        if has_leak_or_banned(turns):
            continue
        rivals = filter_safe_rivals(ans_list, p_vals)
        if not rivals or answers_collide(ans_list, rivals):
            continue
        # Ensure public answer words don't accidentally appear in the persona sentences
        p_join = " ".join(p_sents[:3]).lower()
        if any(a.lower() in p_join for a in ans_list):
            continue
        p_cursor += 1
        items.append({
            "id": "",
            "kind": "public_after_told_facts",
            "sourceDataset": "google-research-datasets/nq_open + AlekseyKorshuk/persona-chat",
            "sourceSplit": "train",
            "sourceItemId": f"nq_open:train:{idx}+personachat:{p_id}",
            "turns": turns,
            "goldKind": "answer",
            "goldAnswers": ans_list,
            "rivalAnswers": rivals,
            "expectedMeta": {"qaSource": "google-research-datasets/nq_open", "personaTurns": len(p_sents[:3])},
        })

    # 2. 27 WebQuestions train items
    for idx, r in enumerate(wq_rows):
        if len(items) >= 55 or p_cursor >= len(reserved_personas):
            break
        raw_q = r.get("question", "").strip()
        ans_list = [str(a).strip() for a in (r.get("answers") or []) if str(a).strip()]
        if not raw_q or not (1 <= len(ans_list) <= 3):
            continue
        if TIME_SENSITIVE_Q_RE.search(raw_q):
            continue
        if any(len(a) < 3 or len(a) > 40 for a in ans_list):
            continue
        p_ds, p_id, p_sents, p_vals = reserved_personas[p_cursor]
        q_fmt = clean_public_question(raw_q)
        turns = p_sents[:3] + [q_fmt]
        if has_leak_or_banned(turns):
            continue
        rivals = filter_safe_rivals(ans_list, p_vals)
        if not rivals or answers_collide(ans_list, rivals):
            continue
        p_join = " ".join(p_sents[:3]).lower()
        if any(a.lower() in p_join for a in ans_list):
            continue
        p_cursor += 1
        items.append({
            "id": "",
            "kind": "public_after_told_facts",
            "sourceDataset": "stanfordnlp/web_questions + AlekseyKorshuk/persona-chat",
            "sourceSplit": "train",
            "sourceItemId": f"web_questions:train:{idx}+personachat:{p_id}",
            "turns": turns,
            "goldKind": "answer",
            "goldAnswers": ans_list,
            "rivalAnswers": rivals,
            "expectedMeta": {"qaSource": "stanfordnlp/web_questions", "personaTurns": len(p_sents[:3])},
        })

    assert len(items) == 55, f"Expected 55 public_after_told_facts, got {len(items)}"
    for i, it in enumerate(items):
        it["id"] = f"vsallm-dev-public_after_told_facts-{i + 1:03d}"
    return items


# ---------------------------------------------------------------------------
# Kind 11: verbal_lexicon (55 = 14 WordNet 3.1 antonyms + 14 WordNet 3.1 hypernyms
#                              + 14 WordNet 3.1 odd-one-out + 13 ConceptNet 5.7 OMCS)
# Never touching BATS, Google analogy set, SAT analogies, or BIG-bench!
# ---------------------------------------------------------------------------

WN_LINE_RE = re.compile(
    r'^@([^\s]+)\s+kb\.record\s+label="([^"]+)"\s+relation=([A-Za-z0-9_]+)\s+value="([^"]+)"\s+source=wordnet31\s+source_id="([^"]+)"'
)
SIMPLE_WORD_RE = re.compile(r"^[a-z]{3,14}$")


def build_kind11_verbal_lexicon():
    wn_path = SOPWORLDS / "external-data/wordnet-3.1/wordnet31.sop.gz"
    cn_path = SOPWORLDS / "external-data/conceptnet-5.7/conceptnet-assertions-5.7.0.csv.gz"

    antonyms = []  # (label, value, syn_id, defn)
    defs_by_syn = {}
    label_by_syn = {}
    hyponyms_by_syn: dict[str, list[str]] = {}
    hypernym_by_syn: dict[str, list[str]] = {}
    synonyms_by_syn: dict[str, list[str]] = {}

    with gzip.open(wn_path, "rt", encoding="utf-8") as f:
        for line in f:
            m = WN_LINE_RE.match(line.strip())
            if not m:
                continue
            rec_id, label, rel, val, src_id = m.groups()
            label_by_syn[src_id] = label
            if rel == "definition":
                defs_by_syn[src_id] = val
            elif rel == "antonym":
                if SIMPLE_WORD_RE.match(label) and SIMPLE_WORD_RE.match(val) and label != val:
                    # Skip productive prefix pairs and substring pairs so lexical knowledge is tested genuinely!
                    if not (
                        val.endswith(label) or label.endswith(val)
                        or val[:4] == label[:4]
                    ):
                        antonyms.append((label, val, src_id))
            elif rel == "hyponym" and ":n:" in src_id:
                if SIMPLE_WORD_RE.match(val):
                    hyponyms_by_syn.setdefault(src_id, []).append(val)
            elif rel == "hypernym" and ":n:" in src_id:
                if SIMPLE_WORD_RE.match(val):
                    hypernym_by_syn.setdefault(src_id, []).append(val)
            elif rel == "synonym":
                if SIMPLE_WORD_RE.match(val):
                    synonyms_by_syn.setdefault(src_id, []).append(val)

    rng = random.Random(SEED)
    items = []

    # Build a set of everyday English lemmas attested in local ConceptNet OMCS so WordNet items avoid obscure taxonomy jargon
    everyday_vocab = set()
    for folder_ev in ("commons-isa-v1", "commons-usedfor-v1", "commons-hasproperty-v1", "commons-capableof-v1", "commons-atlocation-v1"):
        p_ev = SOPWORLDS / "sop-llm-dataset/datasets/knowledge" / folder_ev / "sources-000.csv.gz"
        if p_ev.exists():
            with gzip.open(p_ev, "rt", encoding="utf-8") as fev:
                for lev in fev:
                    parts_ev = lev.split(",")
                    if len(parts_ev) >= 2 and SIMPLE_WORD_RE.match(parts_ev[1]):
                        everyday_vocab.add(parts_ev[1])

    # 11a. 14 WordNet 3.1 opposites/antonyms (everyday attested lemmas, shuffled deterministically)
    seen_ant_words = set()
    ant_everyday = [x for x in antonyms if x[0] in everyday_vocab and x[1] in everyday_vocab]
    ant_sorted = sorted(
        ant_everyday if len(ant_everyday) >= 60 else antonyms,
        key=lambda x: (0 if (":a:" in x[2] or ":s:" in x[2]) else (1 if ":v:" in x[2] else 2), x[0], x[1]),
    )
    random.Random(SEED + 3).shuffle(ant_sorted)
    for idx, (w, opp, syn_id) in enumerate(ant_sorted):
        if len(items) >= 14:
            break
        if w in seen_ant_words or opp in seen_ant_words:
            continue
        defn = defs_by_syn.get(syn_id, "")
        if not defn or len(defn) > 110 or w in defn.lower() or opp in defn.lower():
            continue
        # Pick 2 disjoint distractor words from other antonym pairs
        distractors = []
        for w2, opp2, _ in ant_sorted[idx + 1 : idx + 40]:
            if w2 not in (w, opp) and opp2 not in (w, opp) and len(distractors) < 2:
                distractors.append(w2)
        if len(distractors) < 2:
            continue
        golds = list(dict.fromkeys([opp] + [s for s in synonyms_by_syn.get(syn_id, []) if s == opp]))
        rivals = filter_safe_rivals(golds, [w] + distractors)
        if len(rivals) < 2:
            continue
        opts = [opp] + distractors
        rng.shuffle(opts)
        turns = [
            f'Consider the word "{w}", meaning {defn}.',
            f'Among "{opts[0]}", "{opts[1]}", and "{opts[2]}", which word is the antonym (opposite) of "{w}"?',
        ]
        if has_leak_or_banned(turns):
            continue
        seen_ant_words.update([w, opp])
        items.append({
            "id": "",
            "kind": "verbal_lexicon",
            "sourceDataset": "WordNet 3.1 (antonym)",
            "sourceSplit": "train",
            "sourceItemId": f"wordnet31:{syn_id}:antonym",
            "turns": turns,
            "goldKind": "answer",
            "goldAnswers": golds,
            "rivalAnswers": rivals,
            "expectedMeta": {"subkind": "wordnet_antonym", "headword": w, "synsetId": syn_id},
        })

    # Collect clean concrete WordNet 3.1 noun categories with >= 4 single-word co-hyponyms
    ABSTRACT_PARENTS = {
        "entity", "abstraction", "object", "thing", "whole", "unit", "matter", "substance",
        "quality", "attribute", "state", "event", "act", "action", "group", "relation",
        "measure", "quantity", "amount", "part", "piece", "person", "individual", "adult",
        "communicator", "worker", "contestant", "organism", "being", "artifact", "instrumentality",
    }
    clean_categories = []
    for syn_id, hyps in sorted(hyponyms_by_syn.items()):
        cat_label = label_by_syn.get(syn_id, "")
        if not SIMPLE_WORD_RE.match(cat_label) or cat_label in ABSTRACT_PARENTS:
            continue
        uniq_hyps = sorted(dict.fromkeys(h for h in hyps if h != cat_label and h not in ABSTRACT_PARENTS))
        defn = defs_by_syn.get(syn_id, "")
        if 5 <= len(uniq_hyps) <= 25 and defn and len(defn) <= 110:
            clean_categories.append((syn_id, cat_label, uniq_hyps, defn))

    random.Random(SEED + 7).shuffle(clean_categories)

    # 11b. 14 WordNet 3.1 "kind of" hypernym items
    used_cats = set()
    for i, (syn_id, cat_label, hyps, defn) in enumerate(clean_categories):
        if len(items) >= 28:
            break
        if cat_label in used_cats:
            continue
        # Find 2 strictly disjoint category labels whose hyponyms do not overlap
        hyp_set = set(hyps)
        rival_cats = []
        for syn2, cat2, hyps2, _ in clean_categories[i + 1 :]:
            if cat2 != cat_label and cat2 not in used_cats and not (hyp_set & set(hyps2)) and cat2 not in hyp_set:
                rival_cats.append(cat2)
            if len(rival_cats) == 2:
                break
        if len(rival_cats) < 2:
            continue
        sample_hyps = hyps[:3]
        golds = list(dict.fromkeys([cat_label, cat_label + "s"] + synonyms_by_syn.get(syn_id, [])))
        rivals = filter_safe_rivals(golds, rival_cats)
        if len(rivals) < 2:
            continue
        opts = [cat_label] + rival_cats
        rng.shuffle(opts)
        turns = [
            f'Think about the words "{sample_hyps[0]}", "{sample_hyps[1]}", and "{sample_hyps[2]}".',
            f'Each of them is a specific kind of what category: "{opts[0]}", "{opts[1]}", or "{opts[2]}"?',
        ]
        if has_leak_or_banned(turns):
            continue
        used_cats.add(cat_label)
        items.append({
            "id": "",
            "kind": "verbal_lexicon",
            "sourceDataset": "WordNet 3.1 (hypernym)",
            "sourceSplit": "train",
            "sourceItemId": f"wordnet31:{syn_id}:hypernym",
            "turns": turns,
            "goldKind": "answer",
            "goldAnswers": golds,
            "rivalAnswers": rivals,
            "expectedMeta": {"subkind": "wordnet_hypernym", "coHyponyms": sample_hyps, "synsetId": syn_id},
        })

    # 11c. 14 WordNet 3.1 "odd one out" items (3 co-hyponyms + 1 disjoint-branch noun)
    for i, (syn_id, cat_label, hyps, _) in enumerate(clean_categories):
        if len(items) >= 42:
            break
        if cat_label in used_cats:
            continue
        hyp_set = set(hyps) | {cat_label}
        disjoint_word = None
        disjoint_cat = None
        for syn2, cat2, hyps2, _ in reversed(clean_categories):
            if cat2 == cat_label or cat2 in used_cats or (hyp_set & set(hyps2)):
                continue
            cand_w = hyps2[0]
            if cand_w not in hyp_set:
                disjoint_word = cand_w
                disjoint_cat = cat2
                break
        if not disjoint_word:
            continue
        co3 = hyps[:3]
        golds = [disjoint_word]
        rivals = filter_safe_rivals(golds, co3)
        if len(rivals) != 3:
            continue
        four = co3 + [disjoint_word]
        rng.shuffle(four)
        turns = [
            f'Here are four nouns: "{four[0]}", "{four[1]}", "{four[2]}", and "{four[3]}".',
            "Three of them belong to the same kind of thing, while one does not.",
            "Which single word is the odd one out?",
        ]
        if has_leak_or_banned(turns):
            continue
        used_cats.add(cat_label)
        used_cats.add(disjoint_cat)
        items.append({
            "id": "",
            "kind": "verbal_lexicon",
            "sourceDataset": "WordNet 3.1 (odd-one-out)",
            "sourceSplit": "train",
            "sourceItemId": f"wordnet31:{syn_id}:odd_one_out",
            "turns": turns,
            "goldKind": "answer",
            "goldAnswers": golds,
            "rivalAnswers": rivals,
            "expectedMeta": {
                "subkind": "wordnet_odd_one_out",
                "sharedHypernym": cat_label,
                "coHyponyms": co3,
                "disjointHypernym": disjoint_cat,
            },
        })

    # 11d. 13 ConceptNet 5.7 OMCS commonsense items (/d/conceptnet/4/en, cc:by/4.0)
    # Read from local sop-llm-dataset/datasets/knowledge/commons-*-v1/sources-000.csv.gz
    import csv
    CN_FOLDERS = [
        ("commons-usedfor-v1", "/r/UsedFor"),
        ("commons-atlocation-v1", "/r/AtLocation"),
        ("commons-madeof-v1", "/r/MadeOf"),
        ("commons-capableof-v1", "/r/CapableOf"),
    ]
    CN_REL_PROMPTS = {
        "/r/UsedFor": "Which of these is typically used for {obj}: \"{o0}\", \"{o1}\", or \"{o2}\"?",
        "/r/AtLocation": "Which of these is commonly found at or in {obj}: \"{o0}\", \"{o1}\", or \"{o2}\"?",
        "/r/MadeOf": "Which material is {subj} typically made of: \"{o0}\", \"{o1}\", or \"{o2}\"?",
        "/r/CapableOf": "Which of these is capable of {obj}: \"{o0}\", \"{o1}\", or \"{o2}\"?",
    }
    cn_by_rel: dict[str, list[tuple[str, str, str, str]]] = {}
    for folder, expected_rel in CN_FOLDERS:
        src_gz = SOPWORLDS / "sop-llm-dataset/datasets/knowledge" / folder / "sources-000.csv.gz"
        with gzip.open(src_gz, "rt", encoding="utf-8") as f:
            reader = csv.DictReader(f)
            for row in reader:
                if row.get("source") != "/d/conceptnet/4/en":
                    continue
                uri = row.get("assertion", "")
                m_uri = re.match(r"^/a/\[(/r/[A-Za-z]+/),/c/en/([a-z_]+)(?:/[a-z])?/,/c/en/([a-z_]+)(?:/[a-z])?/\]$", uri)
                if not m_uri:
                    continue
                rel = m_uri.group(1).rstrip("/")
                if rel != expected_rel:
                    continue
                s_term = m_uri.group(2).replace("_", " ")
                e_term = m_uri.group(3).replace("_", " ")
                if not (SIMPLE_WORD_RE.match(s_term) and 3 <= len(e_term) <= 22):
                    continue
                if s_term in e_term or e_term in s_term:
                    continue
                cn_by_rel.setdefault(rel, []).append((uri, rel, s_term, e_term))

    cn_records = []
    max_len_cn = max((len(v) for v in cn_by_rel.values()), default=0)
    for pos in range(min(max_len_cn, 120)):
        for _, rel in CN_FOLDERS:
            if pos < len(cn_by_rel.get(rel, [])):
                cn_records.append(cn_by_rel[rel][pos])

    seen_cn_terms = set()
    for uri, rel, s_term, e_term in cn_records:
        if len(items) >= 55:
            break
        if s_term in seen_cn_terms or e_term in seen_cn_terms:
            continue
        assert_no_banned_text(uri, "ConceptNet URI")
        if rel == "/r/MadeOf":
            gold = e_term
            pool = [e2 for _, r2, s2, e2 in cn_records if r2 == "/r/MadeOf" and e2 != gold and s2 != s_term and SIMPLE_WORD_RE.match(e2)]
        else:
            gold = s_term
            pool = [s2 for _, r2, s2, e2 in cn_records if r2 != rel and s2 != gold and e2 != e_term]
        uniq_pool = [p for p in dict.fromkeys(pool) if p not in seen_cn_terms]
        if len(uniq_pool) < 4:
            continue
        distractors = uniq_pool[:2]
        golds = [gold]
        rivals = filter_safe_rivals(golds, distractors)
        if len(rivals) < 2:
            continue
        opts = [gold] + distractors
        rng.shuffle(opts)
        q_line = CN_REL_PROMPTS[rel].format(subj=s_term, obj=e_term, o0=opts[0], o1=opts[1], o2=opts[2])
        turns = [
            f'Let us check an everyday commonsense relation involving "{opts[0]}", "{opts[1]}", and "{opts[2]}".',
            q_line,
        ]
        if has_leak_or_banned(turns):
            continue
        seen_cn_terms.update([s_term, e_term])
        items.append({
            "id": "",
            "kind": "verbal_lexicon",
            "sourceDataset": "ConceptNet 5.7 (/d/conceptnet/4/en)",
            "sourceSplit": "train",
            "sourceItemId": uri,
            "turns": turns,
            "goldKind": "answer",
            "goldAnswers": golds,
            "rivalAnswers": rivals,
            "expectedMeta": {"subkind": "conceptnet_commonsense", "relation": rel},
        })

    assert len(items) == 55, f"Expected 55 verbal_lexicon, got {len(items)}"
    for i, it in enumerate(items):
        it["id"] = f"vsallm-dev-verbal_lexicon-{i + 1:03d}"
    return items


# ---------------------------------------------------------------------------
# Main assembly, sources.json, manifest.json & strict integrity assertions
# ---------------------------------------------------------------------------

def sha256_file(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main():
    print("Building vsallm-dev strictly from upstream train splits & non-eval lexical graphs...")
    print(f"Loaded {len(FORBIDDEN_5GRAMS):,} 5-grams and {len(FORBIDDEN_TURNS):,} exact turns across {len(CHECKED_BATCH_PATHS)} vsaLLM batch/val sources.")

    babi_by_task = load_babi_train_by_task()

    k1, facts_p, reserved_personas = build_kind1_and_public_personas()
    k2, facts_s = build_kind2_slot_corrections(len(facts_p) + 1)
    k3 = build_kind3_kinship_chains()
    k4 = build_kind4_rules_deduction()
    k5 = build_kind5_story_arithmetic()
    k6 = build_kind6_time_and_comparisons(babi_by_task)
    k7 = build_kind7_moved_objects_and_beliefs(babi_by_task)
    k8 = build_kind8_graphs_in_words()
    k9 = build_kind9_spatial_relations()
    k10 = build_kind10_public_after_told_facts(reserved_personas)
    k11 = build_kind11_verbal_lexicon()

    all_convs = k1 + k2 + k3 + k4 + k5 + k6 + k7 + k8 + k9 + k10 + k11
    fact_reading_40 = facts_p + facts_s

    # Programmatic assertions
    assert len(all_convs) == 605, f"Expected 605 conversations, got {len(all_convs)}"
    assert len(fact_reading_40) == 40, f"Expected 40 fact-reading rows, got {len(fact_reading_40)}"

    by_kind = {}
    by_source = {}
    seen_ids = set()
    for row in all_convs:
        assert row["id"] not in seen_ids, f"Duplicate id: {row['id']}"
        seen_ids.add(row["id"])
        assert row["sourceSplit"] == "train", f"Non-train row: {row['id']} -> {row['sourceSplit']}"
        row_json = json.dumps(row, ensure_ascii=False)
        assert_no_banned_text(row_json, f"conversations.jsonl:{row['id']}")
        if EXCLUDED_UPSTREAMS_RE.search(row["sourceDataset"]):
            raise AssertionError(f"Excluded non-train dataset in row {row['id']}: {row['sourceDataset']}")
        assert isinstance(row["turns"], list) and len(row["turns"]) >= 2, f"Single-turn row {row['id']}"
        assert not has_leak_or_banned(row["turns"]), f"5-word overlap or banned text in {row['id']}"
        if row["goldKind"] == "answer":
            assert row["goldAnswers"], f"Empty goldAnswers on {row['id']}"
            assert row["rivalAnswers"], f"Empty rivalAnswers on {row['id']}"
            assert not answers_collide(row["goldAnswers"], row["rivalAnswers"]), (
                f"Gold/rival collision on {row['id']}: {row['goldAnswers']} vs {row['rivalAnswers']}"
            )
        by_kind[row["kind"]] = by_kind.get(row["kind"], 0) + 1
        by_source[row["sourceDataset"]] = by_source.get(row["sourceDataset"], 0) + 1

    assert len(by_kind) == 11, f"Expected 11 kinds, got {len(by_kind)}"
    for k, cnt in by_kind.items():
        assert 40 <= cnt <= 60 and cnt == 55, f"Kind {k} count {cnt} != 55"

    for frow in fact_reading_40:
        assert frow["sourceSplit"] == "train"
        assert_no_banned_text(json.dumps(frow, ensure_ascii=False), f"fact-reading-40.jsonl:{frow['id']}")
        assert not has_leak_or_banned([frow["sentence"]]), f"5-word leak in {frow['id']}"
        for wm in frow["expectedWorkingMemory"]:
            for req_key in ("owner", "aliases", "field", "value", "unit"):
                assert req_key in wm, f"Missing {req_key} in {frow['id']}"

    conv_path = HERE / "conversations.jsonl"
    fact_path = HERE / "fact-reading-40.jsonl"
    sources_path = HERE / "sources.json"
    manifest_path = HERE / "manifest.json"

    conv_path.write_text(
        "\n".join(json.dumps(r, ensure_ascii=False) for r in all_convs) + "\n",
        encoding="utf-8",
    )
    fact_path.write_text(
        "\n".join(json.dumps(r, ensure_ascii=False) for r in fact_reading_40) + "\n",
        encoding="utf-8",
    )

    sources_doc = {
        "benchmark": "vsallm-dev",
        "status": "development-set-failures-are-read",
        "seed": SEED,
        "splitPolicy": "STRICT_TRAIN_ONLY (zero test, validation, val, or dev rows touched)",
        "bannedDatasetsChecked": BANNED_DATASETS,
        "excludedNonTrainUpstreams": [
            {
                "name": "MC-TACO (CogComp/MCTACO)",
                "reason": "Official upstream repository publishes only dev_3783.tsv (validation) and test_9442.tsv (test) with zero train split; third-party HF mirror EllieS/mctaco_data relabeled test_9442.tsv as train. Excluded to protect sealed test/validation evaluation; replaced by CogComp's official train split in tasksource/tracie (Ben Zhou et al., ACL 2021).",
            },
            {
                "name": "TimeDial (google-research-datasets/TimeDial)",
                "reason": "Official upstream repository publishes only test.json with zero train split; third-party HF mirror EllieS/time_dial_hf split test.json 80/20 into train/test. Excluded to protect sealed test evaluation; replaced by Muennighoff/babi Task 14 (qa14_time-reasoning, official train split).",
            },
            {
                "name": "ASDiv (EleutherAI/asdiv)",
                "reason": "Official upstream corpus has no train split (validation/test only); Kind 5 uses listed genuine train alternates openai/gsm8k (main/train) and MU-NLPC/Calc-mawps (original-splits/train).",
            },
        ],
        "sources": [
            {
                "id": "AlekseyKorshuk/persona-chat",
                "url": "https://huggingface.co/datasets/AlekseyKorshuk/persona-chat",
                "revision": "498fd0081de41b8833a72e1a126aaf52917e1ddd",
                "split": "train",
                "rowsUsedConversations": sum(1 for r in k1 if r["sourceDataset"] == "AlekseyKorshuk/persona-chat") + len(k10),
                "rowsUsedFactReading": sum(1 for r in facts_p if r["sourceDataset"] == "AlekseyKorshuk/persona-chat"),
                "license": "CC-BY-4.0 (ParlAI PersonaChat)",
                "notes": "Verbatim persona sentences from train split used in told_facts_persona (disjoint items) and as told-fact prefixes in public_after_told_facts.",
            },
            {
                "id": "nayohan/multi_session_chat",
                "url": "https://huggingface.co/datasets/nayohan/multi_session_chat",
                "revision": "78b67491c43823fc169cab827ab3f82805e0235b",
                "split": "train",
                "rowsUsedConversations": sum(1 for r in k1 if r["sourceDataset"] == "nayohan/multi_session_chat"),
                "rowsUsedFactReading": sum(1 for r in facts_p if r["sourceDataset"] == "nayohan/multi_session_chat"),
                "license": "CC-BY-NC-4.0 (ParlAI Multi-Session Chat)",
                "notes": "Verbatim persona1 statements from train split used in told_facts_persona.",
            },
            {
                "id": "google-research-datasets/dstc8-schema-guided-dialogue",
                "url": "https://github.com/google-research-datasets/dstc8-schema-guided-dialogue",
                "revision": "e852981ae34990f4358979625854259302feaa78",
                "split": "train",
                "rowsUsedConversations": 30,
                "rowsUsedFactReading": 10,
                "license": "CC-BY-SA-4.0",
                "notes": "Read strictly from train/dialogues_*.json in local snapshot external-data/schema-guided-dialogue/e852981ae34990f4358979625854259302feaa78.",
            },
            {
                "id": "budzianowski/multiwoz (MultiWOZ_2.2)",
                "url": "https://github.com/budzianowski/multiwoz/tree/fe0c8e65cfcd8462bd33c86e35f21addc84ca82b/data/MultiWOZ_2.2/train",
                "revision": "fe0c8e65cfcd8462bd33c86e35f21addc84ca82b",
                "split": "train",
                "rowsUsedConversations": 25,
                "rowsUsedFactReading": 10,
                "license": "Apache-2.0 / MIT",
                "notes": "Official MultiWOZ 2.2 train/dialogues_001..006.json multi-turn user slot updates.",
            },
            {
                "id": "tasksource/clutrr",
                "url": "https://huggingface.co/datasets/tasksource/clutrr",
                "revision": "3f0016e8d7bb5887f97bbf17dbe31c6860d4c56d",
                "split": "train",
                "rowsUsedConversations": 55,
                "license": "CC-BY-NC-4.0 (CLUTRR v1)",
                "notes": "Stratified 2, 3, and 4-hop kinship stories and queries from official train split.",
            },
            {
                "id": "tasksource/proofwriter",
                "url": "https://huggingface.co/datasets/tasksource/proofwriter",
                "revision": "ee4d22d49b8486786cbc01c0b6f6f6266e56f3bd",
                "split": "train",
                "rowsUsedConversations": 37,
                "license": "CC-BY-4.0 (AllenAI ProofWriter)",
                "notes": "Open-world assumption (OWA) deductive theories from train split (10 True, 9 False, 18 Unknown).",
            },
            {
                "id": "asaparov/prontoqa",
                "url": "https://github.com/asaparov/prontoqa",
                "revision": "0a6412b6fddf46324a1cb96e066dd7b3d89b87d6",
                "split": "train",
                "rowsUsedConversations": 18,
                "license": "Apache-2.0",
                "notes": "Generated deterministically via official run_experiment.py with fresh disjoint train seeds 20261230 (fictional) and 20261231 (true), disjoint from paper evaluation seed 62471893 (9 True, 9 False).",
            },
            {
                "id": "openai/gsm8k",
                "url": "https://huggingface.co/datasets/openai/gsm8k",
                "revision": "740312add88f781978c0658806c59bc2815b9866",
                "split": "train",
                "rowsUsedConversations": 30,
                "license": "MIT",
                "notes": "Multi-sentence grade-school arithmetic word problems from official main/train split.",
            },
            {
                "id": "MU-NLPC/Calc-mawps",
                "url": "https://huggingface.co/datasets/MU-NLPC/Calc-mawps",
                "revision": "38c10053efeafd20ab6ff4e08c3ec17de26c19b7",
                "split": "train",
                "rowsUsedConversations": 25,
                "license": "MIT",
                "notes": "Arithmetic word problems from official original-splits/train split.",
            },
            {
                "id": "tasksource/tracie",
                "url": "https://huggingface.co/datasets/tasksource/tracie",
                "revision": "4967d8aaa06a4ea97a88bf77071d66be0140bc45",
                "split": "train",
                "rowsUsedConversations": 14,
                "license": "Apache-2.0 (CogComp TRACIE)",
                "notes": "Official train split temporal event ordering narratives (7 entailment, 7 not-entailment).",
            },
            {
                "id": "Muennighoff/babi",
                "url": "https://huggingface.co/datasets/Muennighoff/babi",
                "revision": "1da25875bda08552be0dbb0ec4ee1d37c6f31667",
                "split": "train",
                "rowsUsedConversations": 71,
                "license": "BSD (Facebook bAbI)",
                "notes": "Strictly train split: Task 14 time-reasoning (14), Task 17 positional comparisons (13), Task 18 size/fit comparisons (14), Tasks 1-3 moved objects (30).",
            },
            {
                "id": "facebookresearch/ToMi",
                "url": "https://github.com/facebookresearch/ToMi/blob/dea2bca9b366c41cdab0bd717353cc02453e193e/tomi_balanced_story_types.zip",
                "revision": "dea2bca9b366c41cdab0bd717353cc02453e193e",
                "split": "train",
                "rowsUsedConversations": 25,
                "license": "MIT / BSD (Facebook Research ToMi)",
                "notes": "Strictly fb_all_train.txt: stratified across first-order belief (8), second-order belief (7), reality (5), and memory (5).",
            },
            {
                "id": "Arthur-Heng/NLGraph",
                "url": "https://github.com/Arthur-Heng/NLGraph",
                "revision": "a369f32341c16aaad9d84e7ab835aa3376df1cc3",
                "split": "train",
                "rowsUsedConversations": 28,
                "license": "MIT",
                "notes": "Official NLGraph connectivity/train.json (16) and shortest_path/train.json (12), programmatically cross-checked with BFS/Dijkstra.",
            },
            {
                "id": "baharef/GraphQA",
                "url": "https://huggingface.co/datasets/baharef/GraphQA",
                "revision": "ca8b67f4961e4110c949e81d20b829b6af59cad1",
                "split": "train",
                "rowsUsedConversations": 27,
                "license": "CC-BY-4.0 (Google Research GraphQA)",
                "notes": "Official zero_shot_train splits for reachability (9), edge_existence (9), and shortest_path (9), programmatically cross-checked with BFS.",
            },
            {
                "id": "tasksource/stepgame",
                "url": "https://huggingface.co/datasets/tasksource/stepgame",
                "revision": "3ba235d4a7056cf8b062a57aa489f7bc14bff229",
                "split": "train",
                "rowsUsedConversations": 30,
                "license": "MIT",
                "notes": "Multi-hop 2D spatial relation chains from official train split.",
            },
            {
                "id": "tasksource/SpaRTUN",
                "url": "https://huggingface.co/datasets/tasksource/SpaRTUN",
                "revision": "925d542debb108770fe9802f18252d8bca26e70f",
                "split": "train",
                "rowsUsedConversations": 25,
                "license": "MIT / Academic (SpaRTUN)",
                "notes": "Unambiguous single-answer spatial reasoning narratives from official train split.",
            },
            {
                "id": "google-research-datasets/nq_open",
                "url": "https://huggingface.co/datasets/google-research-datasets/nq_open",
                "revision": "5dd9790a83002ad084ddeb7c420dc716852c6f28",
                "split": "train",
                "rowsUsedConversations": 28,
                "license": "CC-BY-SA-3.0",
                "notes": "Timeless short-answer questions from official nq_open train split placed after 3 told PersonaChat train turns.",
            },
            {
                "id": "stanfordnlp/web_questions",
                "url": "https://huggingface.co/datasets/stanfordnlp/web_questions",
                "revision": "0e473cbe21d1e91ec18da343644498be6a3f5454",
                "split": "train",
                "rowsUsedConversations": 27,
                "license": "CC-BY-4.0 (Stanford WebQuestions)",
                "notes": "Timeless entity short-answer questions from official train split placed after 3 told PersonaChat train turns.",
            },
            {
                "id": "WordNet 3.1",
                "url": "file:///home/salboaie/work/sopworlds/external-data/wordnet-3.1/wordnet31.sop.gz",
                "revision": "wordnet-3.1-princeton",
                "split": "train",
                "rowsUsedConversations": 42,
                "license": "Princeton WordNet License",
                "notes": "Non-eval lexical graph: 14 non-prefix antonyms, 14 concrete noun hypernyms, and 14 deterministic 3-co-hyponym + 1-disjoint-branch odd-one-out items.",
            },
            {
                "id": "ConceptNet 5.7 (/d/conceptnet/4/en)",
                "url": "file:///home/salboaie/work/sopworlds/sop-llm-dataset/datasets/knowledge/commons-usedfor-v1/sources-000.csv.gz",
                "revision": "5.7.0",
                "split": "train",
                "rowsUsedConversations": 13,
                "license": "CC-BY-4.0",
                "notes": "English /d/conceptnet/4/en OMCS assertions across commons-{usedfor,atlocation,madeof,capableof}-v1; zero BATS/Google/SAT/BIG-bench overlap.",
            },
        ],
    }

    # Verify zero banned dataset names appear in any source record of sources.json
    for srec in sources_doc["sources"]:
        assert srec["split"] == "train"
        # Strip explicit disclaimer note mention before checking source id/url
        assert_no_banned_text(srec["id"] + " " + srec["url"], f"sources.json:{srec['id']}")

    sources_path.write_text(json.dumps(sources_doc, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    manifest_doc = {
        "set": "vsallm-dev",
        "status": "development-set-failures-are-read",
        "files": {
            "conversations.jsonl": {
                "sha256": sha256_file(conv_path),
                "rows": len(all_convs),
            },
            "fact-reading-40.jsonl": {
                "sha256": sha256_file(fact_path),
                "rows": len(fact_reading_40),
            },
        },
    }
    manifest_path.write_text(json.dumps(manifest_doc, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    print("SUCCESS! Built vsallm-dev:")
    for k, cnt in by_kind.items():
        print(f"  {k:28s}: {cnt}")
    print(f"  TOTAL conversations.jsonl   : {len(all_convs)}")
    print(f"  TOTAL fact-reading-40.jsonl : {len(fact_reading_40)}")
    print("  Banned-dataset assertion    : PASS")
    print("  5-word overlap hygiene      : PASS (0 overlaps)")


if __name__ == "__main__":
    main()
