// Copied to model-comparison/tools/simulation/quantity100 in count104 only.
import {parse,readValue} from '../../../wireVMTools/common/parser.mjs'
import {compileState,validateWire} from '../../../wireVMTools/common/sop-world-instance.mjs'
import {cardinalIndex,quantityContract,version} from './cardinals.mjs'
import {install,dataset,previous} from './runtime.mjs'
import {activate} from './portable.mjs'

export function installQuantity(active,review,load){
  return activate(active,review,load,
    {parse,readValue,compileState,validateWire,cardinalIndex,quantityContract,version,install,dataset,previous})
}
