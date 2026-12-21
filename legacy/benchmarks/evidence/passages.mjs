import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {join} from 'node:path';
import {containsAlias, createAliasMatcher, exactSpan, firstMatchingRank, sourceMatchesScope} from './metrics.mjs';

export function searchPassages(directory, createPassageSearch) {
  return createPassageSearch({loadShard: name => readFile(join(directory, name))});
}

export async function scanPassageAvailability(directory, cases, authored) {
  const manifest = JSON.parse(gunzipSync(await readFile(join(directory, 'manifest.json.gz'))));
  const isRecordShard = /^r\d{4}\.json\.gz$/u;
  const shards = Object.keys(manifest.shards).filter(name => isRecordShard.test(name)).sort();
  const aliases = createAliasMatcher(cases);
  const available = new Set(), scopedAvailable = new Set();
  const byTitle = new Map();
  for (const {id: group, turns} of authored) for (const turn of turns) {
    for (const title of turn.titles ?? []) {
      const key = title.toLowerCase();
      if (!byTitle.has(key)) byTitle.set(key, []);
      byTitle.get(key).push({...turn, id: group + '/' + turn.id});
    }
  }
  let count = 0;
  for (const file of shards) {
    const rows = JSON.parse(gunzipSync(await readFile(join(directory, file))));
    count += rows.length;
    for (const [, title, url, text] of rows) {
      for (const id of aliases(text)) available.add(id);
      for (const turn of byTitle.get(title.toLowerCase()) ?? []) {
        if (sourceMatchesScope(turn, {title, url, text})) scopedAvailable.add(turn.id);
      }
    }
  }
  if (count !== manifest.articles) throw Error('Passage availability scan count differs from the manifest');
  return {available, scopedAvailable, metadata: {
    rows: count, shards: shards.length, source: manifest.source, snapshot: manifest.snapshot,
    sourceRevision: manifest.sourceRevision, sourceSha256: manifest.sourceSha256,
  }};
}

export async function passageResult(engine, reader, spec, {limit = 10} = {}) {
  const found = await engine.search(spec.question ?? spec.text, {limit});
  const candidates = found.passages;
  const result = {
    complete: found.complete, candidates: candidates.length,
    aliasRank: firstMatchingRank(candidates, passage => containsAlias(passage.text, spec.aliases)),
    scopedRank: spec.titles?.length ? firstMatchingRank(candidates, passage => sourceMatchesScope(spec, passage)) : null,
  };
  if (!reader) return result;
  const extractorSearch = await engine.search(spec.question ?? spec.text, {limit:5});
  const input = extractorSearch.passages;
  result.extractorSearchComplete = extractorSearch.complete;
  if (!input.length) return {...result, outcome: {status:'no-answer'}};
  const parsed = await reader.answer({question: spec.question ?? spec.text, passages: input});
  const evidence = parsed.evidence;
  const selected = evidence && input.find(p => p.id === evidence.passageId);
  const citation = selected && {...selected, start: evidence.start, end: evidence.end};
  const verified = parsed.status === 'answered' && exactSpan(parsed.answer, citation) &&
    evidence.text === parsed.answer && evidence.source === selected.source &&
    (!evidence.url || evidence.url === selected.url) && (!evidence.title || evidence.title === selected.title);
  return {...result, extractorInputAlias: input.some(passage => containsAlias(passage.text, spec.aliases)),
    outcome: {status: parsed.status, reason: parsed.reason, answer: parsed.answer,
      receipt: verified ? {citation, answer: parsed.answer} : null}};
}
