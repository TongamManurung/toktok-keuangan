import { createStore, localDate, LIMITS, emptyDocument } from './state.js';
import { load, save, erase, parseBackup, KEY } from './storage.js';
import { createUI } from './ui.js';
const initial = load();
const store = createStore(initial.document);
store.storage(initial.status, initial.message);
const ui = createUI(store), { refs } = ui;
let skipPersistence = false, externalChange = false;
function report(result) { store.storage(result.status, result.message); }
function persist(force = false) {
  if (externalChange && !force) { report({ status: 'blocked', message: 'Another tab changed saved data. This tab is memory-only. Export it before choosing Retry saving to overwrite the other tab.' }); return; }
  report(save(store.getState().document, { force }));
  if (force && store.getState().storage === 'saved') externalChange = false;
}
store.subscribe((state, previous) => {
  if (state.document !== previous.document && !skipPersistence) persist();
});
function success(message) {
  ui.notify(store.getState().storage === 'saved' ? message : `${message} Changes are not fully persisted; read the storage warning and export a backup.`);
}
function download(content, mime, filename) {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const link = document.createElement('a'); link.href = url; link.download = filename;
  document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
function backup() {
  download(JSON.stringify({ ...store.getState().document, exportedAt: new Date().toISOString() }, null, 2), 'application/json', `arus-backup-${localDate()}.json`);
  ui.notify('JSON backup download requested. Keep it private.');
}
refs.add.addEventListener('click', event => ui.entry('expense', event.currentTarget));
refs.quickIncome.addEventListener('click', event => ui.entry('income', event.currentTarget));
refs.quickExpense.addEventListener('click', event => ui.entry('expense', event.currentTarget));
refs.type.addEventListener('change', () => ui.categories(refs.type.value));
refs.entryForm.addEventListener('submit', event => {
  event.preventDefault(); refs.entryError.textContent = '';
  try {
    const fields = Object.fromEntries(new FormData(refs.entryForm));
    if (!/^\d+$/.test(fields.amount)) throw new Error('Use whole rupiah digits without decimals or exponent notation.');
    store.add({ ...fields, amount: Number(fields.amount), id: crypto.randomUUID() });
    ui.close('entry'); success('Transaction added.');
  } catch (error) { refs.entryError.textContent = error.message; }
});
refs.entryForm.addEventListener('input', () => { refs.entryError.textContent = ''; });
refs.settingsOpen.addEventListener('click', ui.settings);
refs.profileForm.addEventListener('submit', event => {
  event.preventDefault(); refs.profileError.textContent = '';
  try { store.profile(Object.fromEntries(new FormData(refs.profileForm))); success('Profile updated.'); }
  catch (error) { refs.profileError.textContent = error.message; }
});
refs.profileForm.addEventListener('input', () => { refs.profileError.textContent = ''; });
let searchTimer;
refs.search.addEventListener('input', () => {
  clearTimeout(searchTimer); const query = refs.search.value;
  searchTimer = setTimeout(() => store.query(query), 180);
});
refs.filter.addEventListener('change', () => store.filter(refs.filter.value));
refs.previous.addEventListener('click', () => store.page(store.getState().page - 1));
refs.next.addEventListener('click', () => store.page(store.getState().page + 1));
for (const view of ['overview', 'transactions']) refs[`${view}Nav`].addEventListener('click', () => store.view(view));
refs.rows.addEventListener('click', async event => {
  const button = event.target.closest('button[data-id]');
  if (!button || !refs.rows.contains(button)) return;
  const item = store.getState().document.data.find(item => item.id === button.dataset.id);
  if (item && await ui.confirm(`Delete “${item.name}”? This cannot be undone.`)) {
    store.remove(item.id); refs.search.focus(); success('Transaction deleted.');
  }
});
refs.clearDemo.addEventListener('click', async () => {
  if (await ui.confirm('Remove all currently displayed transactions, including any personal records, and start from zero? Download a backup first.')) { store.clearDemo(); success('Ready for your first record.'); }
});
refs.backup.addEventListener('click', backup);
refs.export.addEventListener('click', () => {
  // Prefix formulas even when hidden behind leading whitespace/control characters.
  const cell = value => {
    let string = String(value);
    if (/^[\s\u0000-\u001f]*[=+@-]/u.test(string)) string = `'${string}`;
    return `"${string.replace(/"/g, '""')}"`;
  };
  const rows = [['Date', 'Name', 'Type', 'Category', 'Amount (IDR)'], ...store.getState().document.data.map(item => [item.date, item.name, item.type, item.category, item.amount])];
  download('\uFEFF' + rows.map(row => row.map(cell).join(',')).join('\r\n'), 'text/csv;charset=utf-8', `arus-transactions-${localDate()}.csv`);
  ui.notify('CSV download requested. Use JSON for a restorable backup.');
});
refs.restore.addEventListener('click', () => refs.backupInput.click());
refs.backupInput.addEventListener('change', async () => {
  const file = refs.backupInput.files[0]; if (!file) return;
  refs.restore.disabled = true;
  try {
    if (file.size > LIMITS.bytes) throw new Error('Backup size must not exceed 5 MB.');
    const document = parseBackup(await file.text());
    if (!await ui.confirm(`Replace all current transactions and profile with ${document.data.length} records from this backup? Export current data first.`)) return;
    clearTimeout(searchTimer); store.replace(document); store.query(''); store.filter('all');
    refs.profileName.value = document.profile.name; refs.profileEmail.value = document.profile.email;
    success('Backup restored.');
  } catch (error) { ui.notify(error instanceof SyntaxError ? 'Invalid JSON. No data was changed.' : error.message); }
  finally { refs.backupInput.value = ''; refs.restore.disabled = false; }
});
refs.retryStorage.addEventListener('click', async () => {
  if (!await ui.confirm('Save this tab’s current data over the stored copy? Export or recover existing data first, especially if a read failed or another tab changed it.')) return;
  persist(true); ui.notify(store.getState().storageMessage);
});
refs.clearAll.addEventListener('click', async () => {
  if (!await ui.confirm('Erase all transactions and profile data from this app? Download a backup first. Other open tabs may still retain copies.', true)) return;
  clearTimeout(searchTimer); skipPersistence = true;
  try { store.clear(); store.query(''); store.filter('all'); report(erase(emptyDocument())); }
  finally { skipPersistence = false; }
  ui.close('settings');
  ui.notify(store.getState().storage === 'saved' ? 'App data erased. Downloaded backups are unaffected.' : 'View cleared, but browser data may remain. Clear site data in browser settings to complete erasure.');
});
window.addEventListener('storage', event => {
  if (event.key !== KEY && event.key !== null) return;
  externalChange = true;
  report({ status: 'blocked', message: 'Saved data changed in another tab. Export this tab before reloading or explicitly retrying a save. Automatic saving is paused.' });
});
window.addEventListener('beforeunload', event => {
  if (['memory', 'blocked', 'warning'].includes(store.getState().storage)) { event.preventDefault(); event.returnValue = ''; }
});
// Refresh month-dependent totals after a tab resumes or the calendar rolls over.
document.addEventListener('visibilitychange', () => { if (!document.hidden) ui.refresh(); });
setInterval(() => ui.refresh(), 60000);
