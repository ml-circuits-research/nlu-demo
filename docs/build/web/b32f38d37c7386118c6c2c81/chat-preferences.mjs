export const chatPreferencesKey = 'circuit-chat.preferences';
const defaults = Object.freeze({reader: 'auto', spelling: 'browser'});
const readers = ['auto', 'rvss', 'brainvss'];
const spellingModes = ['off', 'browser', 'symbolic'];

function checked(preferences) {
  return {
    reader: readers.includes(preferences?.reader) ? preferences.reader : defaults.reader,
    spelling: spellingModes.includes(preferences?.spelling) ? preferences.spelling : defaults.spelling,
  };
}

export function readChatPreferences(storage) {
  try {
    return checked(JSON.parse((storage ?? globalThis.localStorage).getItem(chatPreferencesKey)));
  } catch {
    return {...defaults};
  }
}

export function saveChatPreferences(preferences, storage) {
  try {
    (storage ?? globalThis.localStorage).setItem(chatPreferencesKey, JSON.stringify(checked(preferences)));
    return true;
  } catch {
    return false;
  }
}
