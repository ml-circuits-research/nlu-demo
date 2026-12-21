// esbuild's banner comments may contain a relative dependency path. They also
// change the generated chunk names. Hash the same transitive code across roots.
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';

export async function moduleHash(entry,memo=new Map()) {
  const path=resolve(entry);
  if(memo.has(path)) return memo.get(path);
  const source=(await readFile(path,'utf8')).replace(/^\/\/ [^\n]*?node_modules\//gmu,'// node_modules/');
  const parts=[],imports=source.matchAll(/(["'])(\.\/(?:chunks\/)?chunk-[A-Z0-9]+\.mjs)\1/gu);
  let end=0;
  for(const match of imports) {
    parts.push(source.slice(end,match.index),'chunk-sha256:',await moduleHash(resolve(dirname(path),match[2]),memo));
    end=match.index+match[0].length;
  }
  parts.push(source.slice(end));
  const result=createHash('sha256').update(parts.join('')).digest('hex');
  memo.set(path,result);
  return result;
}
