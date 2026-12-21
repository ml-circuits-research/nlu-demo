import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {promisify} from 'node:util';
import test from 'node:test';

const exec=promisify(execFile);
const sha=text=>createHash('sha256').update(text).digest('hex');

test('replay selects and validates manifest coverage independently of the bridge',async t=>{
    const dir=await mkdtemp(join(tmpdir(),'replay-coverage-'));
    t.after(()=>rm(dir,{recursive:true,force:true}));
    const runner=fileURLToPath(new URL('./run.mjs',import.meta.url));
    const host=fileURLToPath(new URL('../../',import.meta.url));
    const toolkit=resolve(host,'../goal-to-tool');
    const descriptor=join(dir,'rdf.json');
    const profilePath='profile.sop', identityBridgePath='bridge.sop';
    const missing=join(dir,'authored-panel-not-created.json');
    await Promise.all([profilePath,identityBridgePath].map(file=>writeFile(join(dir,file),'')));
    const manifest=coverage=>'@r rdf-source.release name="Fixture" version="Fixture" coverage="'+coverage+'"\n';
    const complete=manifest('complete'), positive=manifest('positive-subset');
    await writeFile(join(dir,'release.sop'),complete);
    await writeFile(join(dir,'positive-scope.sop'),positive);
    async function check(config,error){
        await writeFile(descriptor,JSON.stringify({directory:dir,profilePath,...config}));
        const env={...process.env};
        for(const key of Object.keys(env).filter(key=>key.startsWith('SOP_')))delete env[key];
        await assert.rejects(exec(process.execPath,[runner,missing,host,toolkit,join(dir,'unused.json'),'1'],{
            env:{...env,SOP_RDF_PROPERTY_CONFIG:descriptor}
        }),failure=>{assert.match(failure.stderr,error);return true;});
    }
    // Reaching the deliberately absent panel demonstrates that descriptor validation passed.
    await check({identityBridgePath,coverage:'complete',manifestSha256:sha(complete)},/ENOENT.*authored-panel-not-created/u);
    await check({identityBridgePath,manifestSha256:sha(positive)},/ENOENT.*authored-panel-not-created/u);
    await check({manifestSha256:sha(complete)},/ENOENT.*authored-panel-not-created/u);
    await check({coverage:'positive-subset',manifestSha256:sha(positive)},/requires an explicit property profile and identity bridge/u);
    await check({identityBridgePath,coverage:'complete',manifestSha256:sha(positive)},/manifest digest mismatch/u);
    await writeFile(join(dir,'release.sop'),positive);
    await check({identityBridgePath,coverage:'complete',manifestSha256:sha(positive)},/manifest coverage mismatch/u);
});
