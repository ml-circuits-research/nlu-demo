// Visible development fixtures. Keep expected effects on the grading side.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {isDeepStrictEqual as equal} from 'node:util'
import {add,initial} from '../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {delta} from './boards.mjs'

const data=readFileSync(new URL('../../cases/context/clutter/requests.jsonl',import.meta.url))
export const casesSha256=createHash('sha256').update(data).digest('hex')
assert.equal(casesSha256,'9ca48d7ce1d48db94ae1842e7f5c8cf251303af142f4ee91dd75ec79e8b4be40')
export const cases=data.toString('utf8').trim().split('\n').map(JSON.parse)
const sizes=[128,500,2000,8000,32000]
const capacity=sizes.at(-1),core=6
export const conditions=[
  {level:'short',placement:'short',nodes:core,offset:0},
  ...sizes.flatMap(nodes=>['early','middle','late'].map((placement,i)=>({
    level:String(nodes*2),placement,nodes,offset:i*(nodes-core)/2
  })))
].map(c=>Object.freeze({...c,objectWires:c.nodes*2}))

// Two independent name parts for the unrelated objects. Both single and
// multiword names occur in every expanded board. The stream is nested.
const roots=`Abbot Acorn Alder Alpine Amber Amble Anchor Apple Apricot Arbor Arden Arctic
Aspen Atlantic Auburn Autumn Badger Barley Basin Bay Bramble Beech Belle Birch
Bison Bloom Blue Bluff Boulder Breeze Briar Brook Sable Cairn Canyon Cascade
Castle Hickory Chalk Oriole Chester Cinder Clay Clear Cloud Clover Coast Copper
Cottonwood Cotton Crane Creek Crest Crown Crystal Cypress Dale Dawn Deer Delta
Diamond Dove Dune Dust Eagle East Ebony Echo Eden Elder Elm Emerald
Evening Falcon Fawn Fern Walnutwood Finch Fir Flint Flora Fog Forest Fox
Frost Garnet Glen Golden Granite Grass Green Grove Gull Harbor Hawk Hazel
Heather Heron Hidden Highland Hill Holly Honey Horse Hound Indigo Ivy Jade
Juniper King Lagoon Laurel Lavender Leaf Lily Lime Linden Lion Little Lone
Lotus Low Maple Marble Meadow Mill Mist Moon Moss Mountain New Ochre
Oak Ocean Olive Orchard Otter Owl Palm Park Peach Pearl Pine Plum
Poplar Prairie Quartz Quiet Rain Raven Red Reed Reef Russet River Robin
Rock Rose Ruby Rush Sage Sand Sapphire Almond Shadow Silver Sky Snow
Polar Bell Spring Sycamore Summit Sun Swan Swift Tamarack Thorn Timber Topaz
Tower Trail Tulip Valley Vine Violet Walnut Water Heritage Wheat White Wild
Willow Wind Winter Wolf Wood Wren Yellow Zenith`.split(/\s+/)
const places=`Abbey Acre Annex Arbor Arch Arena Arm Atrium Avenue Bank Barn Basin
Bay Beach Bend Bench Bluff Boardwalk Bog Borough Bridge Brook Bungalow Cabin
Camp Canal Cape Castle Causeway Center Chapel Chase Circle Circus Clearing Cliff
Close Club Coast Commons Corner Cottage Court Cove Creek Crescent Cross Crossing
Dale Dam Depot Dock Dome Downs Drive Dune Edge End Estate Exchange
Farm Field Flats Floor Forest Forge Fork Fort Fountain Gardens Gate Glen
Green Grounds Grove Hall Harbor Haven Heights Hill Hollow House Inn Island
Junction Key Knoll Lake Landing Lane Lawn Lodge Loft Loop Manor Market
Marsh Meadow Mill Moor Mound Mount Museum Nest Orchard Outlet Palace Park
Pass Path Pavilion Peak Pier Pike Place Plain Plaza Point Pond Pool
Port Post Prairie Promenade Quay Ranch Range Reach Reef Reserve Residence Ridge
Rise River Road Rock Roof Row Run School Sea Shed Shore Slope
Spring Square Stairs Station Steps Stone Street Studio Summit Terrace Theater Tower
Track Trail Tree Tunnel Union Vale Valley View Village Walk Wall Way
Wharf Wind Wing Woods Yard Bankhead Copse Gully`.split(/\s+/)
const vocabulary=roots.length*places.length
function background(k){
  const i=k%places.length,root=roots[Math.floor(k/places.length)],place=places[i]
  return root+(i%2?' '+place:place.toLowerCase())
}

// The central six grid points are surrounded by progressively wider rings.
// At the maximum size all centres are well within +/-100,000. Fixed drawing
// coordinates need no automatic layout or extra list of ordered references.
export const pitch=520
const seats=[]
for(let r=0;seats.length<capacity;r++){
  // Keep zero positive so serialising the origin cannot change a coordinate.
  for(let y=0-r;y<=1+r;y++)for(let x=0-r;x<=2+r;x++){
    if(x===-r||x===2+r||y===-r||y===1+r)seats.push([x*pitch,y*pitch])
  }
}
const defaults=initial([['Anchor','grey']]).objects[0]

// The serial counter reserves sparse object IDs across every length, as on a
// canvas with removed objects. Both strides are coprime to their moduli.
// An ID, label and centre stay together even as more clutter is introduced.
export function board({id,labels},condition=conditions[0]){
  const {nodes,offset}=condition
  assert.equal(labels.length,core)
  assert(conditions.some(c=>c.nodes===nodes&&c.offset===offset))
  const seed=createHash('sha256').update(id).digest()
  const base=seed.readUInt32BE(0)%capacity
  const first=seed.readUInt32BE(4)%vocabulary
  const objects=Array.from({length:nodes},(_,j)=>{
    const i=j<offset?j+core:j<offset+core?j-offset:j
    const label=i<core?labels[i]:background((first+(i-core)*7907)%vocabulary)
    const [x,y]=seats[i]
    return {...defaults,members:[],id:'obj'+(1+(base+i*7919)%capacity),label,x,y}
  })
  return {objects,serial:capacity,revision:0,bars:[]}
}

// A goal specifies final fields and directed endpoints, never a policy trace.
// Compare the complete scene so an unintended second edit cannot earn credit.
export function grade(config,before,after,expected){
  const byName=new Map(before.objects.map(o=>[o.label,o]))
  const patches=new Map()
  let wanted=before
  for(const {op,target,value} of expected){
    const item=byName.get(target)
    assert(item&&!patches.has(item.id))
    switch(op){
      case 'connect': {
        const dest=byName.get(value)
        assert(dest&&dest!==item)
        wanted=add(wanted,'edge','',{start:item.id,end:dest.id})[0]
        break
      }
      case 'colour':
        assert(Object.hasOwn(config.ink,value)&&item.colour!==value)
        patches.set(item.id,{colour:value})
        break
      case 'shape':
        assert(config.book.shape[value]&&config.book.shape[value]!==item.shape)
        patches.set(item.id,{shape:config.book.shape[value]})
        break
      case 'rename':
        assert(value&&!byName.has(value))
        patches.set(item.id,{label:value})
        break
      case 'grow':
      case 'shrink': {
        const sizes=Object.keys(config.book.scale)
        const index=sizes.indexOf(item.size)
        const size=sizes[index+(op==='grow'?1:-1)]
        assert(index>=0&&size&&value===null)
        patches.set(item.id,{size})
        break
      }
      default:throw Error('Invalid effect '+op)
    }
  }
  const objects=wanted.objects.map(o=>patches.has(o.id)?{...o,...patches.get(o.id)}:o)
  const matches=equal(objects,after.objects)&&equal(wanted.layout,after.layout)&&
    equal(wanted.bars,after.bars)&&wanted.serial===after.serial
  return {matches,delta:delta(before,after)}
}
