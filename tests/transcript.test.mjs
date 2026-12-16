import assert from 'node:assert/strict'
import {test} from 'node:test'
import {transcript} from '../docs/transcript.mjs'
test('save original and changed readings once and preserve compact ratings',()=>{
  const turns=[
    {user:'hello',clean:'hello',text:'Hi!',spellChecked:true,rating:'Natural'},
    {user:'a\nmesage',clean:'a\nmessage',text:'Okay',spellChecked:true,copyRetry:true}
  ]
  assert.equal(transcript('Model','symbolic',turns),
    'Model · spelling Hybrid checked 2/2 · changed 1\n\nYou: hello\nBot: Hi! [Natural]\n\nYou: a\n  mesage\nHybrid: a\n  message\nBot: Okay [copy retry]\n')
})
test('native and disabled spelling make no claim about Hybrid corrections',()=>{
  const rows=[{user:'Hi.',clean:'Hi.',text:'Hello!'}]
  assert.match(transcript('Model','browser',rows),/native edits unavailable/)
  assert.doesNotMatch(transcript('Model','off',rows),/Hybrid|native/)
})

test('a failed decode stays visible without attributing a reply to the model',()=>{
  const saved=transcript('test','off',[{user:'Hello',failure:'No complete response'}])
  assert.match(saved,/No decoded reply/)
  assert.doesNotMatch(saved,/Bot:/)
})

test('keep feedback with its reply and omit cleared notes',()=>{
  const t={user:'Move it.',text:'Done.',rating:'Dislike',feedback:'Wrong node.\nUse the other one.'}
  assert.match(transcript('Demo','browser',[t]),/Bot: Done\. \[Dislike\]\nFeedback: Wrong node\.\n  Use the other one\./)
  assert.doesNotMatch(transcript('Demo','off',[{...t,rating:'Like'}]),/Feedback|Wrong node/)
})
