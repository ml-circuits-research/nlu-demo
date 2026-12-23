"""Local evidence registry and static SOP inspection. No inference or evaluation dispatch."""
import gzip
import hashlib
import json
from pathlib import Path
import subprocess

HERE = Path(__file__).resolve().parent
WEB = HERE.parents[2]
ROOT = WEB.parents[2]
WIRE = ROOT / 'wireVM-webmeet'
RUNS = WIRE / 'runs'
LINEAGE = WIRE / 'tests/lineage/simulation'
CORPUS = ROOT / 'sop-llm-dataset/datasets/common/simulation/batches'
SOURCES = {}


def sha(data):
    return hashlib.sha256(data).hexdigest()


def register(path, expected=None):
    name = path.relative_to(ROOT).as_posix()
    if name not in SOURCES:
        with path.open('rb') as stream:
            digest = hashlib.file_digest(stream, 'sha256').hexdigest()
        SOURCES[name] = dict(bytes=path.stat().st_size, sha256=digest)
    if expected:
        assert SOURCES[name]['sha256'] == expected, name
    return path


def source(path, expected=None):
    return json.loads(register(path, expected).read_bytes())


def rows(path, expected=None, raw=None):
    data = register(path, expected).read_bytes()
    if path.suffix == '.gz':
        data = gzip.decompress(data)
    if raw:
        assert sha(data) == raw, path
    return list(map(json.loads, data.splitlines()))


def compact(value):
    return json.dumps(value, separators=(',', ':'), ensure_ascii=False)


def jsonl(data):
    return ''.join(compact(r) + '\n' for r in data).encode()


def write(out, name, data):
    path = out / name
    if name.endswith('.gz'):
        data = gzip.compress(jsonl(data), compresslevel=8, mtime=0)
    else:
        data = (json.dumps(data, ensure_ascii=False, sort_keys=True, indent=2) + '\n').encode()
    if path.exists():
        assert path.read_bytes() == data, f'Different data at {path}. Choose a fresh directory.'
    else:
        with path.open('xb') as stream:
            stream.write(data)
    return sha(data)


def project(inputs):
    for path in ['soplang-nlu/lib/syntax.mjs', 'soplang-nlu/lib/source-order.mjs',
                 'soplang-nlu/lib/literal-spans.mjs', 'soplang-nlu/lib/schema.mjs',
                 'soplang-nlu/schemas/core/schema.sop', 'soplang-nlu/schemas/syntax/schema.sop',
                 'nlu-demo/docs/model-comparison/build/runtime.zip',
                 'wireVM-webmeet/models/common/archive.mjs', 'wireVM-webmeet/models/common/circuits.mjs',
                 'wireVM-webmeet/models/common/encoder.mjs', 'wireVM-webmeet/wireVMTools/common/parser.mjs',
                 'wireVM-webmeet/wireVMTools/common/wires.mjs', 'wireVM-webmeet/wireVMTools/common/source-order.mjs',
                 'wireVM-webmeet/wireVMTools/common/source-segments.mjs',
                 'wireVM-webmeet/wireVMTools/common/state-profile.mjs',
                 'wireVM-webmeet/wireVMTools/common/policy-contract.mjs']:
        register(ROOT / path)
    register(LINEAGE / 'product38/menu.json')
    cmd = ['node', str(register(HERE / 'project.mjs'))]
    output = subprocess.run(cmd, input=jsonl(inputs), stdout=subprocess.PIPE, check=True)
    results = list(map(json.loads, output.stdout.splitlines()))
    assert len(results) == len(inputs)
    return results
