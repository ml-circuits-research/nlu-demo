import {createHash} from 'node:crypto';
import {createReadStream} from 'node:fs';
import {readFile,realpath,stat} from 'node:fs/promises';
import {dirname,resolve,sep} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const assets=['brainvss.zip','goal-heads.zip','rvss.zip','soplang-nlu-assets.zip'];
const digest=value=>typeof value==='string'&&/^[a-f0-9]{64}$/u.test(value);
const record=value=>value&&typeof value==='object'&&!Array.isArray(value);
const localPath=value=>typeof value==='string'&&value.trim().length>0&&!/^[a-z][a-z0-9+.-]*:/iu.test(value);
const contained=(directory,file)=>file.startsWith(directory.endsWith(sep)?directory:directory+sep);
async function hashFile(path){
    const hash=createHash('sha256');
    for await(const chunk of createReadStream(path))hash.update(chunk);
    return hash.digest('hex');
}

// Paths are resolved relative to this descriptor. The expected pin, defaults and provenance
// are operator-supplied build metadata. The hashes independently verify the bytes.
export async function readNluConfig(path){
    if(!path)return undefined;
    const bytes=await readFile(path);
    if(bytes.length>16_384)throw Error('NLU descriptor must contain only build metadata');
    const config=JSON.parse(bytes);
    const keys=['modulePath','assetDirectory','moduleSha256','assetSha256','revision','defaults','provenance'];
    if(!record(config)||Object.keys(config).some(key=>!keys.includes(key))||
        !localPath(config.modulePath)||!localPath(config.assetDirectory)||!digest(config.moduleSha256)||
        !record(config.assetSha256)||Object.keys(config.assetSha256).length!==assets.length||
        !assets.every(name=>digest(config.assetSha256[name]))||
        typeof config.revision!=='string'||!/^[a-f0-9]{40}$/u.test(config.revision)||
        !record(config.defaults)||!record(config.provenance)){
        throw Error('Invalid local NLU descriptor');
    }
    const local=file=>resolve(dirname(resolve(path)),file);
    const directory=await realpath(local(config.assetDirectory));
    const modulePath=local(config.modulePath);
    const canonicalModule=await realpath(modulePath);
    // The portable bundle resolves its assets beside import.meta.url. Disallow a module
    // symlink or a separate directory so its effective prefix is the verified directory.
    if(canonicalModule!==modulePath||dirname(canonicalModule)!==directory||
        !modulePath.endsWith('.mjs')||!(await stat(modulePath)).isFile()||!(await stat(directory)).isDirectory()){
        throw Error('Portable NLU module must be a local file beside its assets');
    }
    const files={};
    const assetSha256={};
    const moduleSha256=await hashFile(modulePath);
    if(moduleSha256!==config.moduleSha256)throw Error('NLU module digest mismatch');
    for(const name of assets){
        const file=resolve(directory,name);
        if(await realpath(file)!==file||!(await stat(file)).isFile())throw Error('Invalid portable NLU asset path: '+name);
        const actual=await hashFile(file);
        if(actual!==config.assetSha256[name])throw Error('NLU asset digest mismatch: '+name);
        files[name]=file;
        assetSha256[name]=actual;
    }
    return {modulePath,directory,files,provenance:{
        mode:'local-portable',
        configSha256:createHash('sha256').update(bytes).digest('hex'),
        moduleSha256,assetSha256,revision:config.revision,defaults:config.defaults,build:config.provenance
    }};
}

export function offlineNluFetch(config){
    return async(input,init)=>{
        let url;
        try{url=new URL(input instanceof Request?input.url:input);}
        catch{throw Error('Network access is disabled for dialogue replay');}
        const method=init?.method??(input instanceof Request?input.method:'GET');
        if(config&&url.protocol==='file:'&&!url.host&&!url.search&&!url.hash&&method==='GET'){
            const file=fileURLToPath(url);
            if(contained(config.directory,file)&&Object.values(config.files).includes(file)&&await realpath(file)===file){
                return new Response(await readFile(file));
            }
        }
        throw Error('Network access is disabled for dialogue replay');
    };
}

export async function importLocalNlu(config){
    if(config)return import(pathToFileURL(config.modulePath));
}

export async function describePackagedNlu(host){
    const build=resolve(host,'docs/build');
    const directory=resolve(build,'nlu');
    const moduleSha256=await hashFile(resolve(directory,'soplang-nlu.mjs'));
    const assetSha256=Object.fromEntries(await Promise.all(assets.map(async name=>
        [name,await hashFile(resolve(directory,name))])));
    const {default:{nlu}}=await import(pathToFileURL(resolve(build,'manifest.mjs')));
    const manifestMatches=nlu.files['soplang-nlu.mjs']===moduleSha256&&
        assets.every(name=>nlu.files[name]===assetSha256[name]);
    return {mode:'packaged',moduleSha256,assetSha256,revision:nlu.revision,manifestMatches};
}
