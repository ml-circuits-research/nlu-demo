import assert from 'node:assert/strict';
import {test} from 'node:test';
import {chatPreferencesKey, readChatPreferences, saveChatPreferences} from '../docs/chat-preferences.mjs';

test('browser settings persist allowed values and reject stale or unavailable storage', () => {
  const stored = new Map();
  const storage = {getItem: key => stored.get(key) ?? null, setItem: (key, value) => stored.set(key, value)};
  const defaults = {reader: 'rvss', spelling: 'browser', mode: 'toolVSS'};
  assert.deepEqual(readChatPreferences(storage), defaults);
  assert.equal(saveChatPreferences({reader: 'brainvss', spelling: 'symbolic', mode: 'pointVSA'}, storage), true);
  assert.deepEqual(readChatPreferences(storage), {reader: 'brainvss', spelling: 'symbolic', mode: 'pointVSA'});
  saveChatPreferences({...defaults,mode:'circuitVSS'},storage)
  assert.equal(readChatPreferences(storage).mode,'circuitVSS')
  saveChatPreferences({...defaults,mode:'wireVSS'},storage)
  assert.equal(readChatPreferences(storage).mode,'wireVSS')
  stored.set(chatPreferencesKey,'{"mode":"searchVSS"}')
  assert.equal(readChatPreferences(storage).mode,'toolVSS')
  stored.set(chatPreferencesKey, '{"reader":"rvss","mode":"invalid","spelling":"unknown"}');
  assert.deepEqual(readChatPreferences(storage), {reader: 'rvss', spelling: 'browser', mode: 'toolVSS'});
  stored.set(chatPreferencesKey, '{');
  assert.deepEqual(readChatPreferences(storage), defaults);
  assert.deepEqual(readChatPreferences({getItem() { throw Error('denied'); }}), defaults);
  assert.equal(saveChatPreferences(defaults, {setItem() { throw Error('denied'); }}), false);
});
