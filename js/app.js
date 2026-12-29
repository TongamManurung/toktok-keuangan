import { createStore, localDate, LIMITS, emptyDocument } from './state.js';
import { load, save, erase, parseBackup, KEY } from './storage.js';
import { createUI } from './ui.js';
const initial = load();
const store = createStore(initial.document);
store.storage(initial.status, initial.message);
const ui = createUI(store), { refs } = ui;
let skipPersistence = false, externalChange = false, editingId = null;
function report(result) { store.storage(result.status, result.message); }
function persist(force = false) {
  if (externalChange && !force) { report({ status: 'blocked', message: 'Tab lain telah mengubah data tersimpan. Tab ini hanya dalam memori. Ekspor sebelum mencoba simpan ulang.' }); return; }
  report(save(store.getState().document, { force }));
  if (force && store.getState().storage === 'saved') externalChange = false;
}
store.subscribe((state, previous) => {
  if (state.document !== previous.document && !skipPersistence) persist();
});
function success(message) {
  ui.notify(store.getState().storage === 'saved' ? message : `${message} Perubahan belum sepenuhnya tersimpan; periksa peringatan penyimpanan dan ekspor cadangan.`);
}
function download(content, mime, filename) {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const link = document.createElement('a'); link.href = url; link.download = filename;
  document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
function backup() {
  download(JSON.stringify({ ...store.getState().document, exportedAt: new Date().toISOString() }, null, 2), 'application/json', `toktok-backup-${localDate()}.json`);
  ui.notify('Permintaan unduh cadangan JSON dikirim. Simpan di tempat yang aman.');
}
function resetFilters() {
  store.query('');
  store.filter('all');
  store.categoryFilter('all');
  store.monthFilter('all');
}
refs.add.addEventListener('click', event => { editingId = null; ui.entry('expense', event.currentTarget); });
refs.quickIncome.addEventListener('click', event => { editingId = null; ui.entry('income', event.currentTarget); });
refs.quickExpense.addEventListener('click', event => { editingId = null; ui.entry('expense', event.currentTarget); });
refs.type.addEventListener('change', () => ui.categories(refs.type.value));
refs.entry.addEventListener('close', () => { editingId = null; });
refs.entryForm.addEventListener('submit', event => {
  event.preventDefault(); refs.entryError.textContent = '';
  try {
    const fields = Object.fromEntries(new FormData(refs.entryForm));
    if (!/^\d+$/.test(fields.amount)) throw new Error('Gunakan angka Rupiah bulat tanpa desimal.');
    const payload = {
      name: fields.name,
      type: fields.type,
      category: fields.category,
      date: fields.date,
      note: typeof fields.note === 'string' ? fields.note : '',
      amount: Number(fields.amount)
    };
    if (editingId) {
      store.update(editingId, payload);
      ui.close('entry'); success('Transaksi diperbarui.');
    } else {
      store.add({ ...payload, id: crypto.randomUUID() });
      ui.close('entry'); success('Transaksi ditambahkan.');
    }
  } catch (error) { refs.entryError.textContent = error.message; }
});
refs.entryForm.addEventListener('input', () => { refs.entryError.textContent = ''; });
refs.settingsOpen.addEventListener('click', ui.settings);
refs.profileForm.addEventListener('submit', event => {
  event.preventDefault(); refs.profileError.textContent = '';
  try { store.profile(Object.fromEntries(new FormData(refs.profileForm))); success('Profil diperbarui.'); }
  catch (error) { refs.profileError.textContent = error.message; }
});
refs.profileForm.addEventListener('input', () => { refs.profileError.textContent = ''; });
let searchTimer;
refs.search.addEventListener('input', () => {
  clearTimeout(searchTimer); const query = refs.search.value;
  searchTimer = setTimeout(() => store.query(query), 180);
});
refs.filter.addEventListener('change', () => store.filter(refs.filter.value));
refs.categoryFilter?.addEventListener('change', () => store.categoryFilter(refs.categoryFilter.value));
refs.monthFilter?.addEventListener('change', () => store.monthFilter(refs.monthFilter.value));
refs.previous.addEventListener('click', () => store.page(store.getState().page - 1));
refs.next.addEventListener('click', () => store.page(store.getState().page + 1));
for (const view of ['overview', 'transactions', 'budgets']) {
  refs[`${view}Nav`]?.addEventListener('click', () => store.view(view));
  refs[`mobile${view[0].toUpperCase()}${view.slice(1)}Nav`]?.addEventListener('click', () => store.view(view));
}
refs.mobileSettingsOpen?.addEventListener('click', ui.settings);
refs.rows.addEventListener('click', async event => {
  const button = event.target.closest('button[data-id]');
  if (!button || !refs.rows.contains(button)) return;
  const item = store.getState().document.data.find(entry => entry.id === button.dataset.id);
  if (!item) return;
  if (button.dataset.action === 'edit') {
    editingId = item.id;
    ui.entry(item.type, button, item);
    return;
  }
  if (await ui.confirm(`Hapus “${item.name}”? Tindakan ini tidak dapat dibatalkan.`)) {
    store.remove(item.id); refs.search.focus(); success('Transaksi dihapus.');
  }
});
// Period switcher handlers (Harian | Mingguan | Bulanan)
for (const [mode, btn] of [['daily', refs.periodDailyBtn], ['weekly', refs.periodWeeklyBtn], ['monthly', refs.periodMonthlyBtn]]) {
  btn?.addEventListener('click', () => store.periodMode(mode));
}
refs.periodPrevBtn?.addEventListener('click', () => store.stepPeriod(-1));
refs.periodNextBtn?.addEventListener('click', () => store.stepPeriod(1));
refs.periodLabelBtn?.addEventListener('click', () => store.anchorDate(localDate()));

// Weekly & daily allowance form handlers
refs.weeklyAllowanceForm?.addEventListener('submit', event => {
  event.preventDefault();
  try {
    const raw = refs.weeklyAllowanceInput.value.trim();
    if (raw !== '' && !/^\d+$/.test(raw)) throw new Error('Gunakan angka Rupiah bulat tanpa desimal.');
    const amount = raw === '' ? 0 : Number(raw);
    store.setWeeklyAllowance(amount);
    success(amount > 0 ? 'Jatah uang saku mingguan disimpan.' : 'Jatah uang saku mingguan dihapus.');
  } catch (error) {
    ui.notify(error.message);
  }
});
refs.dailyAllowanceForm?.addEventListener('submit', event => {
  event.preventDefault();
  try {
    const raw = refs.dailyAllowanceInput.value.trim();
    if (raw !== '' && !/^\d+$/.test(raw)) throw new Error('Gunakan angka Rupiah bulat tanpa desimal.');
    const amount = raw === '' ? 0 : Number(raw);
    store.setDailyAllowance(amount);
    success(amount > 0 ? 'Target harian disimpan.' : 'Target harian dikembalikan ke jatah mingguan ÷ 7.');
  } catch (error) {
    ui.notify(error.message);
  }
});
refs.editDailyTargetBtn?.addEventListener('click', event => ui.dailyTargetModal(event.currentTarget));
refs.dailyTargetForm?.addEventListener('submit', event => {
  event.preventDefault();
  refs.dailyTargetError.textContent = '';
  try {
    const raw = refs.dailyTargetModalInput.value.trim();
    if (raw !== '' && !/^\d+$/.test(raw)) throw new Error('Gunakan angka Rupiah bulat tanpa desimal.');
    const amount = raw === '' ? 0 : Number(raw);
    store.setDailyAllowance(amount);
    ui.close('dailyTargetDialog');
    success(amount > 0 ? 'Target harian diperbarui.' : 'Target harian dikembalikan ke jatah mingguan ÷ 7.');
  } catch (error) {
    refs.dailyTargetError.textContent = error.message;
  }
});
refs.dailyTargetForm?.addEventListener('input', () => { refs.dailyTargetError.textContent = ''; });

// Budget modal handlers
refs.addBudgetBtn?.addEventListener('click', event => ui.budgetModal(undefined, event.currentTarget));
refs.copyBudgetBtn?.addEventListener('click', () => ui.notify('Batas anggaran bersifat tetap tiap bulan hingga Anda mengubahnya.'));
refs.budgetGrid?.addEventListener('click', event => {
  const button = event.target.closest('button[data-budget-category]');
  if (!button || !refs.budgetGrid.contains(button)) return;
  ui.budgetModal(button.dataset.budgetCategory, button);
});
refs.budgetCategory?.addEventListener('change', () => {
  const currentLimit = store.getState().document.budgets[refs.budgetCategory.value] || 0;
  refs.budgetLimit.value = currentLimit ? String(currentLimit) : '';
  refs.budgetError.textContent = '';
});
refs.budgetForm?.addEventListener('submit', event => {
  event.preventDefault();
  refs.budgetError.textContent = '';
  try {
    const category = refs.budgetCategory.value;
    const rawLimit = refs.budgetLimit.value.trim();
    if (rawLimit !== '' && !/^\d+$/.test(rawLimit)) throw new Error('Gunakan angka Rupiah bulat tanpa desimal.');
    const limit = rawLimit === '' ? 0 : Number(rawLimit);
    store.setBudget(category, limit);
    ui.close('budgetDialog');
    success(limit > 0 ? `Anggaran ${category} disimpan.` : `Anggaran ${category} dihapus.`);
  } catch (error) {
    refs.budgetError.textContent = error.message;
  }
});
refs.budgetForm?.addEventListener('input', () => { refs.budgetError.textContent = ''; });

refs.clearDemo.addEventListener('click', async () => {
  if (await ui.confirm('Hapus semua transaksi yang tampil dan mulai dari nol? Unduh cadangan terlebih dahulu.')) { store.clearDemo(); success('Siap untuk catatan pertama Anda.'); }
});
refs.backup.addEventListener('click', backup);
refs.export.addEventListener('click', () => {
  // Prefix formulas even when hidden behind leading whitespace/control characters.
  const cell = value => {
    let string = String(value);
    if (/^[\s\u0000-\u001f]*[=+@-]/u.test(string)) string = `'${string}`;
    return `"${string.replace(/"/g, '""')}"`;
  };
  const rows = [
    ['Date', 'Name', 'Type', 'Category', 'Amount (IDR)', 'Note'],
    ...store.getState().document.data.map(item => [item.date, item.name, item.type, item.category, item.amount, item.note || ''])
  ];
  download('\uFEFF' + rows.map(row => row.map(cell).join(',')).join('\r\n'), 'text/csv;charset=utf-8', `toktok-transactions-${localDate()}.csv`);
  ui.notify('Unduhan CSV diminta. Gunakan JSON untuk cadangan yang dapat dipulihkan.');
});
refs.restore.addEventListener('click', () => refs.backupInput.click());
refs.backupInput.addEventListener('change', async () => {
  const file = refs.backupInput.files[0]; if (!file) return;
  refs.restore.disabled = true;
  try {
    if (file.size > LIMITS.bytes) throw new Error('Ukuran cadangan tidak boleh melebihi 5 MB.');
    const document = parseBackup(await file.text());
    if (!await ui.confirm(`Ganti seluruh transaksi, anggaran, dan profil saat ini dengan ${document.data.length} catatan dari cadangan ini?`)) return;
    clearTimeout(searchTimer); store.replace(document); resetFilters();
    refs.profileName.value = document.profile.name; refs.profileEmail.value = document.profile.email;
    success('Cadangan dipulihkan.');
  } catch (error) { ui.notify(error instanceof SyntaxError ? 'JSON tidak valid. Tidak ada data yang diubah.' : error.message); }
  finally { refs.backupInput.value = ''; refs.restore.disabled = false; }
});
refs.retryStorage.addEventListener('click', async () => {
  if (!await ui.confirm('Simpan data tab ini menimpa data tersimpan? Ekspor cadangan terlebih dahulu jika tab lain sempat mengubahnya.')) return;
  persist(true); ui.notify(store.getState().storageMessage);
});
refs.clearAll.addEventListener('click', async () => {
  if (!await ui.confirm('Hapus seluruh transaksi, anggaran, dan profil dari aplikasi ini? Unduh cadangan terlebih dahulu.', true)) return;
  clearTimeout(searchTimer); skipPersistence = true;
  try { store.clear(); resetFilters(); report(erase(emptyDocument())); }
  finally { skipPersistence = false; }
  ui.close('settings');
  ui.notify(store.getState().storage === 'saved' ? 'Data aplikasi dihapus. Cadangan yang sudah diunduh tidak terpengaruh.' : 'Tampilan dibersihkan, tetapi data browser mungkin masih tersisa.');
});
window.addEventListener('storage', event => {
  if (event.key !== KEY && event.key !== null) return;
  externalChange = true;
  report({ status: 'blocked', message: 'Data tersimpan berubah di tab lain. Ekspor tab ini sebelum memuat ulang atau mencoba simpan ulang.' });
});
window.addEventListener('beforeunload', event => {
  if (['memory', 'blocked', 'warning'].includes(store.getState().storage)) { event.preventDefault(); event.returnValue = ''; }
});
document.addEventListener('visibilitychange', () => { if (!document.hidden) ui.refresh(); });
setInterval(() => ui.refresh(), 60000);
