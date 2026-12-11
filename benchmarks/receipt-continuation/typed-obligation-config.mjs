import {createHash} from 'node:crypto';
import {readFile,realpath,stat} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');
const keys=['directory','manifestSha256','profilePath','vocabularyPath'];
const pathText=value=>typeof value==='string'&&value.trim()===value&&value.length>0&&
    !/[\u0000-\u001f\u007f]/u.test(value)&&!/^[a-z][a-z0-9+.-]*:/iu.test(value);
const maxConfigBytes=262144;

async function readLocalFile(path){
    const info=await stat(path);
    if(!info.isFile()||info.size>maxConfigBytes)throw Error('Expected a bounded local configuration file: '+path);
    const bytes=await readFile(path);
    if(bytes.length>maxConfigBytes)throw Error('Local configuration file exceeds size limit: '+path);
    return bytes;
}

export async function readTypedObligationConfig(path,toolkit){
    if(path===undefined)return {};
    if(!pathText(path))throw Error('Expected a local typed obligation descriptor path');
    const descriptor=await realpath(path);
    const bytes=await readLocalFile(descriptor);
    const config=JSON.parse(bytes);
    if(!config||typeof config!=='object'||Array.isArray(config)||Object.keys(config).length!==keys.length||
        keys.some(key=>!Object.hasOwn(config,key))||!['directory','profilePath','vocabularyPath'].every(key=>pathText(config[key]))||
        typeof config.manifestSha256!=='string'||!/^[a-f0-9]{64}$/u.test(config.manifestSha256))
        throw Error('Invalid local typed obligation descriptor');

    const local=file=>realpath(resolve(dirname(descriptor),file));
    const [directory,profilePath,vocabularyPath]=await Promise.all([
        local(config.directory),local(config.profilePath),local(config.vocabularyPath)
    ]);
    const [profile,vocabulary,{openRdfObligationSource},{compileObligationVocabulary}]=await Promise.all([
        readLocalFile(profilePath),readLocalFile(vocabularyPath),
        import(pathToFileURL(resolve(toolkit,'skills/rdf-source/typed-obligations.mjs'))),
        import(pathToFileURL(resolve(toolkit,'skills/typed-obligations/projection.mjs')))
    ]);
    const vocabularyText=vocabulary.toString('utf8');
    compileObligationVocabulary(vocabularyText);
    const {manifestSha256}=config;
    const opened=openRdfObligationSource({directory,manifestSha256,profileText:profile.toString('utf8')});
    try{
        return {
            typedObligations:{rdfRelease:{directory,manifestSha256,profilePath},vocabularyText},
            typedObligationProvenance:{configSha256:sha256(bytes),manifestSha256,coverage:'complete',
                profileSha256:sha256(profile),vocabularySha256:sha256(vocabulary)}
        };
    }finally{
        opened.close();
    }
}

export async function checkTypedObligationProfile(typedObligations,provenance){
    if(typedObligations&&sha256(await readLocalFile(typedObligations.rdfRelease.profilePath))!==provenance.profileSha256)
        throw Error('Typed obligation source profile changed during replay');
}
