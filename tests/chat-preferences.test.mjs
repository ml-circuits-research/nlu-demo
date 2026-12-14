import assert from 'node:assert/strict';
import {test} from 'node:test';
import {chatPreferencesKey, readChatPreferences, saveChatPreferences} from '../docs/chat-preferences.mjs';

test('browser settings persist allowed values and reject stale or unavailable storage', () => {
  const stored = new Map();
  const storage = {getItem: key => stored.get(key) ?? null, setItem: (key, value) => stored.set(key, value)};
  const defaults = {reader: 'rvss', spelling: 'browser', mode: 'wireVSS'};
  assert.deepEqual(readChatPreferences(storage), defaults);
  assert.equal(saveChatPreferences({reader: 'brainvss', spelling: 'symbolic', mode: 'searchVSS'}, storage), true);
  assert.deepEqual(readChatPreferences(storage), {reader: 'brainvss', spelling: 'symbolic', mode: 'searchVSS'});
  stored.set(chatPreferencesKey, '{"reader":"rvss","mode":"invalid","spelling":"unknown"}');
  assert.deepEqual(readChatPreferences(storage), {reader: 'rvss', spelling: 'browser', mode: 'wireVSS'});
  stored.set(chatPreferencesKey, '{');
  assert.deepEqual(readChatPreferences(storage), defaults);
  assert.deepEqual(readChatPreferences({getItem() { throw Error('denied'); }}), defaults);
  assert.equal(saveChatPreferences(defaults, {setItem() { throw Error('denied'); }}), false);
});
