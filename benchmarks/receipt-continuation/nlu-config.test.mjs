import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createReadStream} from 'node:fs';
import {mkdir,mkdtemp,readFile,rm,symlink,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {promisify} from 'node:util';
import test from 'node:test';
import {offlineNluFetch,readNluConfig} from './nlu-config.mjs';

const files=['brainvss.zip','goal-heads.zip','rvss.zip','soplang-nlu-assets.zip'];
const revision='ac5d9a231e86da225275a809ad7701a501ff2dec';
const run=promisify(execFile);
async function hash(path){
    const digest=createHash('sha256');
    for await(const bytes of createReadStream(path))digest.update(bytes);
    return digest.digest('hex');
}
async function descriptor(directory){
    const modulePath=join(directory,'soplang-nlu.mjs');
    return {modulePath,assetDirectory:directory,moduleSha256:await hash(modulePath),
        assetSha256:Object.fromEntries(await Promise.all(files.map(async name=>[name,await hash(join(directory,name))]))),
        revision,defaults:{refscore:false},provenance:{fixture:'independent replay smoke'}};
}
test('descriptor pins local bundle bytes and fetch serves only verified asset paths',async t=>{
    const scratch=await mkdtemp(join(tmpdir(),'replay-nlu-'));
    t.after(()=>rm(scratch,{recursive:true,force:true}));
    const dir=join(scratch,'assets');
    await mkdir(dir);
    for(const name of [...files,'soplang-nlu.mjs','unlisted.zip'])await writeFile(join(dir,name),name);
    const config=await descriptor(dir), path=join(scratch,'config.json');
    const write=value=>writeFile(path,JSON.stringify(value));
    assert.equal(await readNluConfig(undefined),undefined);
    await write({...config,moduleSha256:'0'.repeat(64)});
    await assert.rejects(readNluConfig(path),/module digest mismatch/);
    await write({...config,assetSha256:{...config.assetSha256,'rvss.zip':'0'.repeat(64)}});
    await assert.rejects(readNluConfig(path),/asset digest mismatch/);
    const escape=join(scratch,'escape.mjs');
    await symlink(config.modulePath,escape);
    await write({...config,modulePath:escape});
    await assert.rejects(readNluConfig(path),/local file beside its assets/);
    await write(config);
    const checked=await readNluConfig(path),fetch=offlineNluFetch(checked);
    assert.equal(await (await fetch(pathToFileURL(join(dir,'rvss.zip')))).text(),'rvss.zip');
    for(const url of ['https://example.test/rvss.zip',pathToFileURL(escape),pathToFileURL(join(dir,'unlisted.zip')),
        pathToFileURL(join(dir,'rvss.zip')).href+'?unchecked=true']){
        await assert.rejects(fetch(url),/Network access is disabled/);
    }
    await assert.rejects(offlineNluFetch()(pathToFileURL(join(dir,'rvss.zip'))),/Network access is disabled/);
    const asset=join(dir,'rvss.zip');
    await rm(asset);
    await symlink(join(dir,'unlisted.zip'),asset);
    await assert.rejects(fetch(pathToFileURL(asset)),/Network access is disabled/);
    await assert.rejects(readNluConfig(path),/Invalid portable NLU asset path/);
});

const portableDirectory=process.env.SOP_TEST_ASKED_WIRE_NLU_DIRECTORY;
test('ordinary replay runs the packaged and pinned readers without public input',{skip:!portableDirectory},async t=>{
    const scratch=await mkdtemp(join(tmpdir(),'replay-nlu-smoke-'));
    t.after(()=>rm(scratch,{recursive:true,force:true}));
    const host=fileURLToPath(new URL('../../',import.meta.url));
    const toolkit=resolve(host,'../goal-to-tool');
    const runner=fileURLToPath(new URL('./run.mjs',import.meta.url));
    const panel=join(scratch,'authored.json');
    await writeFile(panel,JSON.stringify({partition:'authored',cases:[{id:'year',domain:'control',
        turns:[{question:'In which year did Nola Mercer die?'}]}]}));
    const config=await descriptor(resolve(portableDirectory)), path=join(scratch,'nlu.json');
    await writeFile(path,JSON.stringify(config));
    const toolEnv={...process.env};
    for(const key of Object.keys(toolEnv).filter(key=>key.startsWith('SOP_')))delete toolEnv[key];
    async function replay(selected){
        const output=join(scratch,selected?'optional.json':'default.json');
        await run(process.execPath,[runner,panel,host,toolkit,output,'1','strict'],{
            env:{...toolEnv,...(selected&&{SOP_NLU_CONFIG:path})}
        });
        return JSON.parse(await readFile(output));
    }
    const packaged=await replay(false);
    const pinned=await replay(true);
    assert.equal(packaged.nlu.mode,'packaged');
    assert.equal(packaged.nlu.manifestMatches,true);
    assert.equal(pinned.nlu.moduleSha256,config.moduleSha256);
    assert.deepEqual(pinned.nlu.assetSha256,config.assetSha256);
    const circuit=out=>out.outcomes[0].interpretation.description.circuits[0];
    assert.match(circuit(packaged),/time="year"/u);
    assert.match(circuit(pinned),/concept="year" identity=asked/u);
});
