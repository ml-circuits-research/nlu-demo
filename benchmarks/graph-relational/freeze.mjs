// Derive a small direct-SOP test panel from raw indexed edges, without using
// the graph provider, planner, natural-language questions or answer references.
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

function freezeReviewPanel(path, excludedSeeds) {
    const db=new DatabaseSync(path,{readOnly:true});
    try {
        const readMeta=db.prepare('SELECT value FROM metadata WHERE key=?');
        const hashes=JSON.parse(readMeta.get('hashes').value);
        const total=JSON.parse(readMeta.get('counts').value).triples;
        const seedRow=db.prepare('SELECT subject FROM edge WHERE row=?');
        const outgoing=db.prepare('SELECT predicate,object,row FROM edge WHERE subject=? ORDER BY predicate,object,row LIMIT 80');
        const exact=db.prepare('SELECT object,row FROM edge WHERE subject=? AND predicate=? ORDER BY object,row LIMIT 17');
        const seeds=new Set(excludedSeeds), panel=[];
        for(const length of [2,3,4]){
            let count=0;
            for(let draw=0;draw<16000&&count<80;draw++){
                const hash=createHash('sha256').update('indexed-relation-independent-v2:'+length+':'+draw).digest();
                let {subject}=seedRow.get(1+hash.readUInt32BE()%total);
                if(seeds.has(subject))continue;
                const seed=subject, steps=[], visited=new Set([subject]);
                while(steps.length<length){
                    const predicates=[...new Set(outgoing.all(subject).map(row=>row.predicate))];
                    const offset=hash[steps.length+4];
                    const rotated=predicates.map((_,index)=>predicates[(index+offset)%predicates.length]);
                    const terminal=steps.length===length-1;
                    const step=rotated.map(predicate=>{
                        const edges=exact.all(subject,predicate);
                        const targets=[...new Set(edges.map(row=>row.object))];
                        return {predicate,edges,targets};
                    }).find(({edges,targets})=>edges.length<=16&&targets.length>0&&
                        (terminal||targets.length===1&&!visited.has(targets[0])&&outgoing.get(targets[0])));
                    if(!step)break;
                    steps.push({subject:'Q'+subject,field:'P'+step.predicate,targets:step.targets.map(id=>'Q'+id),
                        rows:step.edges.map(edge=>edge.row)});
                    subject=step.targets[0];
                    visited.add(subject);
                }
                if(steps.length!==length)continue;
                seeds.add(seed);
                panel.push({id:'h'+length+'-'+(++count),entity:'Q'+seed,steps});
            }
            if(count!==80)throw Error('Insufficient source-generated chains for length '+length);
        }
        return {hashes,panel};
    } finally {
        db.close();
    }
}

const [database,output,toolkitPath]=process.argv.slice(2);
if(!database||!output)throw Error('Usage: node freeze.mjs GRAPH_SQLITE OUTPUT_JSON [TOOLKIT_ROOT]');
const toolkit=toolkitPath?pathToFileURL(resolve(toolkitPath)+'/'):new URL('../../../goal-to-tool/',import.meta.url);
const frozen=(await import(new URL('skills/knowledge-graph/relational-panel.mjs',toolkit))).default;
const excludedSeeds=frozen.panel.map(row=>Number(row.entity.slice(1)));
const generated=freezeReviewPanel(database,excludedSeeds);
writeFileSync(output,JSON.stringify(generated,null,2)+'\n',{flag:'wx'});
console.log(generated.panel.length);
