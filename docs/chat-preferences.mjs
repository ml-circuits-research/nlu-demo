import initialMode from './model-comparison/initial-mode.mjs?v=d43c8e20254c872b'
import {languageGroups} from './translation.mjs?v=55fc5ac1af6419f1';
export const chatPreferencesKey = 'circuit-chat.preferences';
const defaults = Object.freeze({reader: 'rvss', spelling: 'browser', mode: initialMode, language: 'en', profile: 'mini'});
export const localProfiles = ['mini', 'toolVSS', 'wireVSS'];
const languages = Object.values(languageGroups).flat();
const readers = ['rvss', 'brainvss'];
const spellingModes = ['off', 'browser', 'symbolic'];

function checked(preferences) {
  const budgets={}
  for(const k of ['contextSize','planSize']){
    const n=preferences?.[k]
    if(Number.isSafeInteger(n)&&n>0&&n<=4096)budgets[k]=n
  }
  return {
    ...budgets,
    ...(preferences?.citations===true?{citations:true}:{}),
    ...(preferences?.apiSyntax===true?{apiSyntax:true}:{}),
    language: languages.includes(preferences?.language) ? preferences.language : defaults.language,
    profile: localProfiles.includes(preferences?.profile) ? preferences.profile : defaults.profile,
    mode: ['toolVSS','wireVSS','textVSA','toolLLM','apiLLM'].includes(preferences?.mode) ? preferences.mode : defaults.mode,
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
