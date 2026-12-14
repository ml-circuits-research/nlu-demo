import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {asset} from '../docs/build-paths.mjs';

const pools=new WeakMap();

export function leasePropertyHypotheses(resources,root,config,{retain=false}={}){
    const mode=config.mode??'semantic';
    if(!['lexical','semantic'].includes(mode)||typeof config.vocabularyPath!=='string'||
        mode==='semantic'&&(![config.modelPath,config.vectorDirectory].every(value=>typeof value==='string')||
            !/^[a-f0-9]{64}$/u.test(config.manifestDigest??'')))
        throw new TypeError('Expected a pinned semantic or lexical property vocabulary installation');
    const vectorDirectory=config.vectorDirectory&&resolve(config.vectorDirectory);
    const modelPath=config.modelPath&&resolve(config.modelPath);
    const vocabularyPath=resolve(config.vocabularyPath);
    const qaAssets=config.qaAssetsPath?resolve(config.qaAssetsPath):asset('agent/passage-qa-assets.zip');
    const key=JSON.stringify([mode,vocabularyPath,modelPath,vectorDirectory,String(qaAssets),config.manifestDigest]);
    let pool=pools.get(resources);
    if(!pool){pool=new Map();pools.set(resources,pool);}
    let group,closed=false;
    async function make(){
        const [{openPropertyVocabulary},{createPropertyHypothesisIndex}]=await Promise.all([
            import(new URL('knowledge/wikidata-property/index.mjs',root)),
            import(new URL('skills/property-hypotheses/index.mjs',root)),
        ]);
        const vocabulary=openPropertyVocabulary(vocabularyPath);
        let assets;
        try{
            if(mode==='semantic'){
                const [{openPropertyHypothesisAssets},model,zip]=await Promise.all([
                    import(new URL('skills/property-hypotheses/assets.mjs',root)),readFile(modelPath),readFile(qaAssets),
                ]);
                assets=await openPropertyHypothesisAssets({model,qaRuntime:zip,manifestDigest:config.manifestDigest,
                    load:name=>readFile(resolve(vectorDirectory,name))});
            }
            const index=createPropertyHypothesisIndex({vocabulary,mode,encoder:assets?.encoder,vectors:assets?.vectors});
            return {index,async close(){try{await assets?.close();}finally{vocabulary.close();}}};
        }catch(error){try{await assets?.close();}finally{vocabulary.close();}throw error;}
    }
    return {
        async open({signal}={}){
            if(closed||pools.get(resources)!==pool)return undefined;
            signal?.throwIfAborted();
            if(!group){
                group=pool.get(key);
                if(!group){
                    group={users:0,promise:make().catch(()=>undefined)};
                    pool.set(key,group);
                }
                group.users++;
            }
            const loaded=await group.promise;
            signal?.throwIfAborted();
            return closed?undefined:loaded?.index;
        },
        async close(){
            if(closed)return;
            closed=true;
            if(group&&!--group.users&&!retain&&pool.get(key)===group){
                pool.delete(key);
                const value=await group.promise;
                await value?.close();
            }
        },
    };
}

/** Release caller-owned shared bundles after all pipelines using them close. */
export async function closePropertyHypothesisResources(resources){
    const pool=pools.get(resources);
    if(!pool)return;
    if([...pool.values()].some(group=>group.users))
        throw new Error('Close every active property hypothesis pipeline before disposing the shared resources');
    pools.delete(resources);
    await Promise.allSettled([...pool.values()].map(async group=>(await group.promise)?.close()));
    pool.clear();
}
