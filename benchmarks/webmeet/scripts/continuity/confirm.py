"""Verify a new pinned continuity run without modifying previously published grades."""
import argparse
import json
import subprocess
from hashlib import file_digest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
BASE = ROOT / 'results/continuity'
RUNTIME = ROOT.parents[2] / 'wireVM-webmeet'


def digest(path):
    with path.open('rb') as source:
        return file_digest(source, 'sha256').hexdigest()


def confirm(run, log, revision):
    commit = subprocess.check_output(
        ['git', '-C', RUNTIME, 'rev-parse', '--verify', revision+'^{commit}'], text=True).strip()
    prior = json.loads((BASE / 'summary.json').read_text())
    evidence = dict(wireVMWebmeetCommit=commit, original=prior['wireVMWebmeetCommit'],
                    log=str(log.resolve().relative_to(BASE)), logSha256=digest(log))
    for mode in ('toolVSS', 'wireVSS'):
        panel = prior[mode]['restored']
        if set(panel) != {'generated', 'paired', 'sol', 'supplements'}:
            raise ValueError('Unexpected panel')
        for record in panel.values():
            trace = BASE / record['file']
            if not digest(run/trace.name) == digest(trace) == record['sha256']:
                raise ValueError('Changed trace. Keep and report both runs. '+trace.name)
            if record['sha256']+'  <replay>/'+trace.name not in log.read_text().splitlines():
                raise ValueError('Missing evidence in job log for '+trace.name)
        evidence[mode] = panel
    return evidence


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('run', type=Path)
    parser.add_argument('log', type=Path)
    parser.add_argument('revision')
    args = parser.parse_args()
    print(json.dumps(confirm(args.run, args.log, args.revision), indent=2))
