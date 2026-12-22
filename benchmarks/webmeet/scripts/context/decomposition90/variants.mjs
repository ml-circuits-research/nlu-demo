// Each experiment receives just the portable SOP plus its source coordinates.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {syntaxCircuits} from '../../../../../../wireVM-webmeet/models/common/circuits.mjs'

export function probe(name,study,asRows){
  assert.equal(name,'circuits')
  const url=new URL('../../../../../../wireVM-webmeet/models/common/circuits.mjs',import.meta.url)
  study.projection=createHash('sha256').update(readFileSync(url)).digest('hex')
  return async ({whole})=>syntaxCircuits(asRows(whole)).parts
}
