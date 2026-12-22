// Produce numerical features for a freestanding representation check.
import {createInterface} from 'node:readline'
import {sentences} from '../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {inputValues} from '../../../../../wireVM-webmeet/models/common/encoder.mjs'
import {openModel} from '../../../../../wireVM-webmeet/models/common/release.mjs'

const {runtime}=await openModel('wireVSS',{weights:false,observer:'typed'})
try{
  const {bins}=runtime.lib.config
  console.log(JSON.stringify({bins}))
  for await(const line of createInterface({input:process.stdin})){
    const syntax=JSON.parse(line)
    console.log(JSON.stringify(syntax===null?null:inputValues(sentences(syntax),bins)))
  }
}finally{await runtime.lib.close()}
