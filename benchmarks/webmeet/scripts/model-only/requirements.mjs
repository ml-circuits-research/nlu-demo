// Coverage analysis of the immutable visitor cases. No scoring decisions or policy calls.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import {caseDir} from '../paths.mjs'
const bytes=readFileSync(join(caseDir,'model-only/visitors.json'))
const sessions=JSON.parse(bytes)
const describe=turns=>({
  turns:turns.length,
  profileRequired:turns.filter(t=>t.signals?.length).length,
  mixed:turns.filter(t=>t.signals?.length&&t.expected).length,
  knowledgeRequired:turns.filter(t=>t.facts?.length).length,
  possibleWithoutProfileAtMost:turns.filter(t=>!t.signals?.length).length
})
const rows=sessions.map(({id,turns})=>({id,...describe(turns)}))
console.log(JSON.stringify({
  sha256:createHash('sha256').update(bytes).digest('hex'),
  ...describe(sessions.flatMap(s=>s.turns)),
  completeWithoutProfileAtMost:rows.filter(s=>!s.profileRequired).length,
  sessions:rows
},null,2))
