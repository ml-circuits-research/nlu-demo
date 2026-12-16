import {readChatPreferences, saveChatPreferences} from './chat-preferences.mjs?v=board1';

const mode = document.getElementById('mode');
const reader = document.getElementById('reader');
const spelling = document.getElementById('spell');
const status = document.getElementById('settings-status');
const preferences = readChatPreferences();
reader.value = preferences.reader;
mode.value = preferences.mode;
spelling.value = preferences.spelling;
function save() {
  status.textContent = saveChatPreferences({mode: mode.value, reader: reader.value, spelling: spelling.value})
    ? 'Saved for this browser.'
    : 'This browser could not save your settings.';
}
mode.addEventListener('change', save);
reader.addEventListener('change', save);
spelling.addEventListener('change', save);
