"""Run the unmodified question control against its archived cache metadata."""
from pathlib import Path
import os, hashlib, shutil, subprocess, sys, tempfile
workspace = Path(__file__).resolve().parents[6]
demo = Path('nlu-demo')
web = demo/'benchmarks/webmeet'
job = web/'scripts/context/parameters79/open-question.mjs'
release = 'bdda0842b0a8befbe4e4532df9840afec59132e6'
assert hashlib.sha256((workspace/job).read_bytes()).hexdigest()=='36d9705d5125df3f4aa1ef22beecc48c351801880f991e6b3997c7b551884f7f'
stage, = sys.argv[1:]
tmp=Path(tempfile.mkdtemp(dir='/dev/shm',prefix='question-'+stage+'-'))
shutil.copytree(workspace/web/'scripts',tmp/web/'scripts',ignore=shutil.ignore_patterns('__pycache__'))
for path in (Path('wireVM-webmeet'),web/'cases',web/'results'):
    (tmp/path).symlink_to(workspace/path)
archive = subprocess.check_output(['git','-C',workspace/demo,'archive',release,'docs/build/manifest.mjs'])
subprocess.run(['tar','-x','-C',tmp/demo],input=archive,check=True)
subprocess.run(['node',tmp/job,stage],cwd=workspace,check=True,
    env={**os.environ, 'WEBMEET_ARCHIVE_CONTROL':'1'})
