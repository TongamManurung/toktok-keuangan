import { CATEGORIES, LIMITS, localDate, summarize } from './state.js';
const formatter = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });
export const money = value => formatter.format(value);
const node = (tag, text = '', className = '') => {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) element.className = className;
  return element;
};
const replace = (element, children) => element.replaceChildren(...children);
function meter(value, max, label) {
  const element = document.createElement('meter');
  element.min = 0; element.max = Math.max(max, 1); element.value = value;
  element.setAttribute('aria-label', label);
  return element;
}
function formatMonthLabel(monthKey) {
  const [year, month] = monthKey.split('-').map(Number);
  const date = new Date(year, month - 1, 1);
  return date.toLocaleDateString('id-ID', { month: 'short', year: 'numeric' });
}
export function createUI(store) {
  const refs = Object.fromEntries([...document.querySelectorAll('[id]')].map(element => [element.id, element]));
  let toastTimer, cachedData, cachedMonth, cachedSummary, lastRowsKey, lastRowsData, filtered = [], lastMonthsKey = '';
  const openers = new WeakMap();
  function close(id) { refs[id].close(); }
  function open(id, opener = document.activeElement) {
    const dialog = refs[id];
    if (dialog.open) return;
    openers.set(dialog, opener);
    if (opener instanceof HTMLElement && opener.getAttribute('aria-controls') === id) opener.setAttribute('aria-expanded', 'true');
    dialog.showModal();
    (dialog.querySelector('[autofocus]') || dialog.querySelector('button, input, select'))?.focus();
  }
  for (const dialog of [refs.entry, refs.settings, refs.confirmation]) {
    dialog.addEventListener('close', () => {
      const opener = openers.get(dialog);
      if (opener?.getAttribute('aria-controls') === dialog.id) opener.setAttribute('aria-expanded', 'false');
      if (opener?.isConnected) opener.focus();
      else refs.add.focus();
    });
    dialog.addEventListener('keydown', event => {
      if (event.key !== 'Tab') return;
      const controls = [...dialog.querySelectorAll('button, input, select, textarea, a[href], [tabindex]')].filter(element => !element.disabled && element.tabIndex >= 0 && element.getClientRects().length);
      const first = controls[0], last = controls.at(-1);
      if (!first) { event.preventDefault(); return; }
      if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) { event.preventDefault(); first.focus(); }
    });
  }
  document.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => close(button.dataset.close)));
  function notify(message) {
    clearTimeout(toastTimer); refs.toast.textContent = message;
    toastTimer = setTimeout(() => { refs.toast.textContent = ''; }, 6000);
  }
  function categories(type) {
    replace(refs.category, CATEGORIES[type].map(value => { const option = node('option', value); option.value = value; return option; }));
  }
  function populateCategoryFilter() {
    if (!refs.categoryFilter) return;
    const all = [...new Set([...CATEGORIES.expense, ...CATEGORIES.income])];
    const allOpt = node('option', 'Semua kategori'); allOpt.value = 'all';
    replace(refs.categoryFilter, [allOpt, ...all.map(cat => { const opt = node('option', cat); opt.value = cat; return opt; })]);
  }
  function populateMonthFilter(data, currentFilter) {
    if (!refs.monthFilter) return;
    const set = new Set([localDate().slice(0, 7)]);
    for (const item of data) set.add(item.date.slice(0, 7));
    const months = [...set].sort((a, b) => b.localeCompare(a));
    const key = months.join(',');
    if (key !== lastMonthsKey) {
      lastMonthsKey = key;
      const allOpt = node('option', 'Semua bulan'); allOpt.value = 'all';
      replace(refs.monthFilter, [allOpt, ...months.map(m => { const opt = node('option', formatMonthLabel(m)); opt.value = m; return opt; })]);
    }
    refs.monthFilter.value = set.has(currentFilter) || currentFilter === 'all' ? currentFilter : 'all';
  }
  function entry(type = 'expense', opener, existingItem = null) {
    refs.entryForm.reset(); refs.entryError.textContent = '';
    const resolvedType = existingItem ? existingItem.type : type;
    refs.type.value = resolvedType;
    categories(resolvedType);
    if (existingItem) {
      refs.entryTitle.textContent = 'Edit transaksi';
      refs.name.value = existingItem.name;
      refs.amount.value = String(existingItem.amount);
      refs.category.value = existingItem.category;
      refs.date.value = existingItem.date;
      if (refs.notes) refs.notes.value = existingItem.note || '';
    } else {
      refs.entryTitle.textContent = 'Tambah transaksi';
      refs.date.value = localDate();
      if (refs.notes) refs.notes.value = '';
    }
    // Notify listeners (such as segmented toggle / SVG category grid) to sync immediately.
    refs.type.dispatchEvent(new Event('change', { bubbles: false }));
    open('entry', opener);
  }
  function settings() {
    const profile = store.getState().document.profile;
    refs.profileName.value = profile.name; refs.profileEmail.value = profile.email;
    refs.profileError.textContent = ''; open('settings');
  }
  function confirm(message, typed = false) {
    refs.confirmText.textContent = message; refs.confirmForm.reset();
    refs.eraseField.hidden = !typed; refs.eraseWord.required = typed;
    refs.eraseWord.setCustomValidity(''); open('confirmation');
    return new Promise(resolve => {
      let accepted = false;
      const submit = event => {
        event.preventDefault();
        if (typed && refs.eraseWord.value !== 'HAPUS') { refs.eraseWord.setCustomValidity('Ketik HAPUS dengan benar.'); refs.eraseWord.reportValidity(); return; }
        accepted = true; close('confirmation');
      };
      const finish = () => { refs.confirmForm.removeEventListener('submit', submit); resolve(accepted); };
      refs.confirmForm.addEventListener('submit', submit);
      refs.confirmation.addEventListener('close', finish, { once: true });
    });
  }
  refs.eraseWord.addEventListener('input', () => refs.eraseWord.setCustomValidity(''));
  function renderSummary(data) {
    const month = localDate().slice(0, 7);
    if (data === cachedData && month === cachedMonth) return;
    cachedData = data; cachedMonth = month; cachedSummary = summarize(data);
    const summary = cachedSummary;
    for (const key of ['balance', 'income', 'expense']) refs[key].textContent = money(summary[key]);
    for (const key of ['incomeCount', 'expenseCount']) refs[key].textContent = `${summary[key]} transaksi bulan ini`;
    const max = Math.max(1, ...summary.months.flatMap(item => [item.income, item.expense]));
    replace(refs.chart, summary.months.map(month => {
      const row = node('tr'), heading = node('th', month.label); heading.scope = 'row'; row.append(heading);
      for (const type of ['income', 'expense']) { const cell = node('td', money(month[type])); cell.append(meter(month[type], max, `${month.label} ${type}: ${money(month[type])}`)); row.append(cell); }
      return row;
    }));
    refs.categoryTotal.textContent = `Bulan ini: ${money(summary.expense)}`;
    const items = [...summary.categories].sort((a, b) => b[1] - a[1]).map(([category, amount]) => {
      const percent = Math.round(amount / summary.expense * 100), item = node('li', `${category} · ${money(amount)} · ${percent}%`);
      item.append(meter(amount, summary.expense, `${category}: ${percent}%`)); return item;
    });
    replace(refs.categories, items.length ? items : [node('li', 'Belum ada pengeluaran bulan ini.')]);
  }
  function renderRows(state) {
    const key = JSON.stringify([state.query, state.filter, state.categoryFilter, state.monthFilter]);
    if (state.document.data !== lastRowsData || key !== lastRowsKey) {
      const query = state.query.trim().toLocaleLowerCase();
      filtered = state.document.data
        .filter(item => {
          if (state.filter !== 'all' && item.type !== state.filter) return false;
          if (state.categoryFilter !== 'all' && item.category !== state.categoryFilter) return false;
          if (state.monthFilter !== 'all' && item.date.slice(0, 7) !== state.monthFilter) return false;
          if (!query) return true;
          return `${item.name} ${item.category} ${item.note || ''}`.toLocaleLowerCase().includes(query);
        })
        .sort((a, b) => b.date.localeCompare(a.date));
      lastRowsData = state.document.data; lastRowsKey = key;
    }
    const pages = Math.max(1, Math.ceil(filtered.length / LIMITS.page)), page = Math.min(state.page, pages);
    refs.resultCount.textContent = `${filtered.length} transaksi`;
    refs.pageInfo.textContent = `Halaman ${page} dari ${pages}`; refs.previous.disabled = page === 1; refs.next.disabled = page === pages;
    const rows = filtered.slice((page - 1) * LIMITS.page, page * LIMITS.page).map(item => {
      const row = node('tr');
      const nameCell = node('td');
      nameCell.append(node('div', item.name));
      if (item.note) nameCell.append(node('small', item.note));
      row.append(
        nameCell,
        node('td', item.category),
        node('td', item.date),
        node('td', `${item.type === 'income' ? '+' : '−'} ${money(item.amount)}`, item.type === 'income' ? 'positive' : 'negative')
      );
      const actions = node('td');
      const editBtn = node('button', 'Edit');
      editBtn.dataset.id = item.id; editBtn.dataset.action = 'edit';
      editBtn.setAttribute('aria-label', `Edit ${item.name}`); editBtn.setAttribute('aria-haspopup', 'dialog');
      const deleteBtn = node('button', 'Hapus', 'danger');
      deleteBtn.dataset.id = item.id; deleteBtn.dataset.action = 'delete';
      deleteBtn.setAttribute('aria-label', `Hapus ${item.name}`); deleteBtn.setAttribute('aria-haspopup', 'dialog');
      actions.append(editBtn, ' ', deleteBtn);
      row.append(actions);
      return row;
    });
    if (!rows.length) {
      const row = node('tr'), cell = node('td', 'Tidak ada transaksi yang cocok. Tambah catatan atau ubah filter.');
      cell.colSpan = 5; row.append(cell); rows.push(row);
    }
    replace(refs.rows, rows);
  }
  populateCategoryFilter();
  function render(state, previous) {
    refs.storageInfo.textContent = state.storageMessage;
    refs.storageInfo.classList.toggle('warning', ['memory', 'blocked', 'warning'].includes(state.storage));
    refs.profileLabel.textContent = state.document.profile.name;
    refs.demoBanner.hidden = !state.document.demo;
    if (state.view === 'overview' || state.view === 'transactions') {
      refs.overview.hidden = state.view !== 'overview';
      refs.pageTitle.textContent = state.view === 'overview' ? 'Keuangan yang lebih tenang.' : 'Semua arus kas tercatat rapi.';
    }
    for (const view of ['overview', 'transactions']) {
      if (view === state.view) refs[`${view}Nav`].setAttribute('aria-current', 'page');
      else refs[`${view}Nav`].removeAttribute('aria-current');
    }
    if (refs.search.value !== state.query) refs.search.value = state.query;
    refs.filter.value = state.filter;
    if (refs.categoryFilter) refs.categoryFilter.value = state.categoryFilter;
    populateMonthFilter(state.document.data, state.monthFilter);
    renderSummary(state.document.data);
    if (!previous || state.document.data !== previous.document.data || state.query !== previous.query || state.filter !== previous.filter || state.categoryFilter !== previous.categoryFilter || state.monthFilter !== previous.monthFilter || state.page !== previous.page) renderRows(state);
  }
  const unsubscribe = store.subscribe(render); render(store.getState());
  return { refs, open, close, entry, settings, categories, confirm, notify, refresh: () => render(store.getState(), store.getState()), destroy: unsubscribe };
}
