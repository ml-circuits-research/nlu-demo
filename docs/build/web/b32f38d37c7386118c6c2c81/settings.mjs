import {readChatPreferences, saveChatPreferences} from './chat-preferences.mjs';

const reader = document.getElementById('reader');
const spelling = document.getElementById('spell');
const status = document.getElementById('settings-status');
const preferences = readChatPreferences();
reader.value = preferences.reader;
spelling.value = preferences.spelling;
function save() {
  status.textContent = saveChatPreferences({reader: reader.value, spelling: spelling.value})
    ? 'Saved for this browser.'
    : 'This browser could not save your settings.';
}
reader.addEventListener('change', save);
spelling.addEventListener('change', save);
