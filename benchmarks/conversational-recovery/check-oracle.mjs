import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
const [dir,file]=process.argv.slice(2);
const checker=await import(pathToFileURL(dir+'/upstream/lib/semantic-goal.mjs'));
const {entries}=JSON.parse(await readFile(file,'utf8'));
for(const row of entries)for(const goal of row.goals){
    const findings=checker.checkForm(goal);
    if(findings.length){console.error(row.id,findings);process.exitCode=1;}
}
if(!process.exitCode) console.log(entries.length+' edited goals passed exact upstream ba24630 checkForm.');
