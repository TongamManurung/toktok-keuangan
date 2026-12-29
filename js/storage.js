import { emptyDocument, validateDocument, LIMITS } from './state.js';
const KEY = 'arus-keuangan-v2';
const LEGACY_DATA = 'arus-keuangan-v1';
const LEGACY_PROFILE = 'arus-profil-v1';
let protectExisting = false;
const errorMessage = error => error?.name === 'QuotaExceededError'
  ? 'Browser storage is full. Changes are in memory only; download a JSON backup before closing.'
  : 'Browser storage is unavailable. Changes are in memory only; download a JSON backup before closing.';
function parse(text) {
  if (new Blob([text]).size > LIMITS.bytes) throw new Error('Stored data exceeds the 5 MB limit.');
  return JSON.parse(text);
}
export function load() {
  try {
    const current = localStorage.getItem(KEY);
    if (current !== null) return { document: validateDocument(parse(current)), status: 'saved', message: 'Saved locally. Export regular backups.' };
    const legacy = localStorage.getItem(LEGACY_DATA);
    const profileText = localStorage.getItem(LEGACY_PROFILE);
    if (legacy !== null || profileText !== null) {
      const old = legacy === null ? { data: [], demo: false } : parse(legacy);
      const profile = profileText === null ? emptyDocument().profile : parse(profileText);
      const document = validateDocument({ app: 'arus', version: 1, data: old.data, demo: old.demo, profile });
      return { document, ...save(document), migrated: true };
    }
    return { document: emptyDocument(), status: 'pending', message: 'No saved records yet. Data is stored locally when you make a change.' };
  } catch (error) {
    protectExisting = true;
    return { document: emptyDocument(), status: 'blocked', message: 'Existing browser data could not be read. It has not been overwritten. Recover or export it before explicitly retrying a save. New changes are memory-only.' };
  }
}
export function save(document, { force = false } = {}) {
  if (protectExisting && !force) return { status: 'blocked', message: 'Unreadable existing data is protected. New changes are memory-only. Export a backup before closing.' };
  try {
    const serialized = JSON.stringify(validateDocument(document));
    if (new Blob([serialized]).size > LIMITS.bytes) return { status: 'memory', message: 'Data exceeds the 5 MB storage limit. Changes are memory-only; export a backup.' };
    localStorage.setItem(KEY, serialized);
    protectExisting = false;
    // Remove legacy copies only after the replacement has been saved successfully.
    try { localStorage.removeItem(LEGACY_DATA); localStorage.removeItem(LEGACY_PROFILE); }
    catch { return { status: 'warning', message: 'Current data saved, but old browser copies could not be removed. Clear site data to remove those copies.' }; }
    return { status: 'saved', message: 'Saved locally. Export regular backups.' };
  } catch (error) { return { status: 'memory', message: errorMessage(error) }; }
}
export function erase(document) {
  // Store the empty document first: if writing fails, retain old data for recovery.
  return save(document, { force: true });
}
export function parseBackup(text) {
  return validateDocument(parse(text));
}
export { KEY };
