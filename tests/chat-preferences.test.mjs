import assert from 'node:assert/strict';
import {test} from 'node:test';
import {chatPreferencesKey, readChatPreferences, saveChatPreferences} from '../docs/chat-preferences.mjs';
import initialMode from '../docs/model-comparison/initial-mode.mjs';

test('browser settings persist allowed values and reject stale or unavailable storage', () => {
  const stored = new Map();
  const storage = {getItem: key => stored.get(key) ?? null, setItem: (key, value) => stored.set(key, value)};
  const defaults = {reader: 'rvss', spelling: 'browser', mode: initialMode, language: 'en', profile: 'mini'};
  assert.deepEqual(readChatPreferences(storage), defaults);
  assert.equal(saveChatPreferences({reader: 'brainvss', spelling: 'symbolic', mode: 'toolLLM', language: 'ro', profile: 'wireVSS'}, storage), true);
  assert.deepEqual(readChatPreferences(storage), {reader: 'brainvss', spelling: 'symbolic', mode: 'toolLLM', language: 'ro', profile: 'wireVSS'});
  stored.set(chatPreferencesKey,'{"mode":"searchVSS"}')
  assert.equal(readChatPreferences(storage).mode,initialMode)
  stored.set(chatPreferencesKey, '{"reader":"rvss","mode":"invalid","spelling":"unknown","language":"zz","profile":"apiLLM"}');
  assert.deepEqual(readChatPreferences(storage), {reader: 'rvss', spelling: 'browser', mode: initialMode, language: 'en', profile: 'mini'});
  stored.set(chatPreferencesKey, '{');
  assert.deepEqual(readChatPreferences(storage), defaults);
  assert.deepEqual(readChatPreferences({getItem() { throw Error('denied'); }}), defaults);
  assert.equal(saveChatPreferences(defaults, {setItem() { throw Error('denied'); }}), false);
});
