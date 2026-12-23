// Review initialization only. No sentence, editor request or result enters here.
export const declaration=Object.freeze({
  version:'relation107.typed-ends.v1',
  menu:'c74f2ba783eda4123c279f1a2c19b0cbbf54afd8cb36dc4ad060b56d17d1e167',
  overlay:'9689e142f58500d4c967a71bc18f0b0858a9afb46eb5f56584c4ae5e0c070d36',
  publicMenu:'a7eb7a9a7207aa343512e31f610d139a73c268e6967978a71d1b85d183a50df2',
  previous:'3d28ebd6e653fa402a98ebd0df70f3391049d240884c293cdcb724beb066e043',
  dataset:'8c89bc2465f587168b7bfc7923eaf941ac365483740ae36c744d59f2fbfae208'
})
export const menuName='relation/menu.json'
const require=(ok,why)=>{if(!ok)throw Error(why)}

// The asset loader checks the public bytes before decoding. Only checks,
// catalog and the compiled menu are deployed, without packing metadata.
export async function activate(active,review,load,adapter){
  const {relation:r}=review
  require(r&&review.mode==='wireVSS'&&review.item.mode===review.mode&&
    review.arm==='frozen'&&review.inputCondition==='input4'&&review.coordinates&&
    review.sourceOrder&&review.nominalSpans&&!review.quantity&&!review.segmentValues&&
    !review.endpointHints&&!review.targetHints&&!review.connectHints,'Incompatible relation review')
  require(Object.keys(declaration).every(k=>r[k]===declaration[k])&&
    review.files[menuName]===declaration.publicMenu&&review.menu===declaration.dataset&&
    adapter.previous===declaration.previous&&adapter.dataset===declaration.dataset,
    'Wrong relation registration')
  const data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await load(menuName)))
  require(data.checks.version===declaration.version&&data.checks.previous===declaration.previous&&
    data.menu.dataset===declaration.dataset,'Incompatible endpoint declaration')
  const config=active.lib.config
  active.inputCondition=review.inputCondition
  await adapter.install(active,data)
  require(active.host.relation&&config===active.lib.config&&config.dataset===declaration.dataset&&
    config.currentSlots&&config.classes.at(-1)==='vm.new-end','Missing relation contract')
}
