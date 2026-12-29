import { CATEGORIES, LIMITS, localDate, parseLocalDate, summarizeByPeriod, getWeekRange } from './state.js';

const formatter = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });
export const money = value => formatter.format(value);

const DONUT_COLORS = ['#0d5c46', '#10b981', '#f59e0b', '#3b82f6', '#f43f5e', '#8b5cf6', '#64748b'];

const CATEGORY_ICONS = {
  'Makanan & minuman': '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2M7 2v20M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>',
  'Belanja': '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18M16 10a4 4 0 0 1-8 0"/></svg>',
  'Transportasi': '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 17h2l.64-2.54a6 6 0 0 0-1.2-5.4L18.5 7H5.5L3.56 9.06a6 6 0 0 0-1.2 5.4L3 17h2"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/><path d="M9 17h6"/></svg>',
  'Tagihan': '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
  'Hiburan': '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M2 11h20M7 7l3 4M14 7l3 4"/></svg>',
  'Kesehatan': '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>',
  'Lainnya': '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/></svg>'
};

const EDIT_ICON = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
const TRASH_ICON = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>';

const node = (tag, text = '', className = '') => {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  if (className) element.className = className;
  return element;
};

const replace = (element, children) => element.replaceChildren(...children);

function formatMonthLabel(monthKey) {
  const [year, month] = monthKey.split('-').map(Number);
  const date = new Date(year, month - 1, 1);
  return date.toLocaleDateString('id-ID', { month: 'short', year: 'numeric' });
}

function formatShortMonth(monthKey) {
  const [year, month] = monthKey.split('-').map(Number);
  const date = new Date(year, month - 1, 1);
  return date.toLocaleDateString('id-ID', { month: 'short' });
}

function formatDayFull(dateStr) {
  const date = parseLocalDate(dateStr);
  return date.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
}

function formatShortDay(dateStr) {
  const date = parseLocalDate(dateStr);
  return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
}

function formatCompactRp(value) {
  if (value === 0) return '0';
  if (value >= 1000000) return `${(value / 1000000).toFixed(value % 1000000 === 0 ? 0 : 1).replace('.', ',')}jt`;
  if (value >= 1000) return `${Math.round(value / 1000)}rb`;
  return String(value);
}

function formatPeriodRangeLabel(mode, anchorDate) {
  if (mode === 'daily') {
    return anchorDate === localDate() ? `Hari ini · ${formatShortDay(anchorDate)}` : formatDayFull(anchorDate);
  }
  if (mode === 'weekly') {
    const week = getWeekRange(anchorDate);
    return `${formatShortDay(week.start)} – ${formatShortDay(week.end)}`;
  }
  return formatMonthLabel(anchorDate.slice(0, 7));
}

function budgetStatus(percent) {
  if (percent >= 100) return { label: 'Melebihi batas', badge: 'badge-danger', bar: 'progress-danger' };
  if (percent >= 80) return { label: 'Hampir penuh', badge: 'badge-warning', bar: 'progress-warning' };
  return { label: 'Aman', badge: 'badge-safe', bar: 'progress-safe' };
}

function renderDonutSVG(container, sortedEntries, totalExpense) {
  if (!container) return;
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('viewBox', '0 0 160 160');
  svg.setAttribute('class', 'donut-svg');
  svg.setAttribute('aria-hidden', 'true');

  const track = document.createElementNS(svgNS, 'circle');
  track.setAttribute('cx', '80');
  track.setAttribute('cy', '80');
  track.setAttribute('r', String(radius));
  track.setAttribute('fill', 'none');
  track.setAttribute('stroke', 'var(--color-surface-inset)');
  track.setAttribute('stroke-width', '22');
  svg.append(track);

  if (totalExpense > 0) {
    let offset = 0;
    sortedEntries.forEach(([category, amount], index) => {
      const fraction = amount / totalExpense;
      const dashLength = Math.max(0, fraction * circumference - 2);
      const segment = document.createElementNS(svgNS, 'circle');
      segment.setAttribute('cx', '80');
      segment.setAttribute('cy', '80');
      segment.setAttribute('r', String(radius));
      segment.setAttribute('fill', 'none');
      segment.setAttribute('stroke', DONUT_COLORS[index % DONUT_COLORS.length]);
      segment.setAttribute('stroke-width', '22');
      segment.setAttribute('stroke-dasharray', `${dashLength} ${circumference}`);
      segment.setAttribute('stroke-dashoffset', String(-offset));
      const title = document.createElementNS(svgNS, 'title');
      title.textContent = `${category}: ${money(amount)} (${Math.round(fraction * 100)}%)`;
      segment.append(title);
      svg.append(segment);
      offset += fraction * circumference;
    });
  }

  const center = node('div', '', 'donut-center');
  center.append(
    node('span', 'Total keluar', 'donut-center-label'),
    node('strong', money(totalExpense), 'donut-center-value')
  );
  replace(container, [svg, center]);
}

export function createUI(store) {
  const refs = Object.fromEntries([...document.querySelectorAll('[id]')].map(element => [element.id, element]));
  let toastTimer, cachedKey = '', cachedSummary, lastRowsKey, lastRowsData, filtered = [], lastMonthsKey = '';
  const openers = new WeakMap();

  function close(id) { refs[id]?.close(); }
  function open(id, opener = document.activeElement) {
    const dialog = refs[id];
    if (!dialog || dialog.open) return;
    openers.set(dialog, opener);
    if (opener instanceof HTMLElement && opener.getAttribute('aria-controls') === id) opener.setAttribute('aria-expanded', 'true');
    dialog.showModal();
    (dialog.querySelector('[autofocus]') || dialog.querySelector('button, input, select'))?.focus();
  }

  const dialogs = [refs.entry, refs.settings, refs.confirmation, refs.budgetDialog, refs.dailyTargetDialog].filter(Boolean);
  for (const dialog of dialogs) {
    dialog.addEventListener('close', () => {
      const opener = openers.get(dialog);
      if (opener?.getAttribute('aria-controls') === dialog.id) opener.setAttribute('aria-expanded', 'false');
      if (opener?.isConnected) opener.focus();
      else refs.add?.focus();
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
    clearTimeout(toastTimer);
    refs.toast.textContent = message;
    toastTimer = setTimeout(() => { refs.toast.textContent = ''; }, 6000);
  }

  function categories(type) {
    replace(refs.category, CATEGORIES[type].map(value => {
      const option = node('option', value);
      option.value = value;
      return option;
    }));
  }

  function populateCategoryFilter() {
    if (!refs.categoryFilter) return;
    const all = [...new Set([...CATEGORIES.expense, ...CATEGORIES.income])];
    const allOpt = node('option', 'Semua kategori');
    allOpt.value = 'all';
    replace(refs.categoryFilter, [allOpt, ...all.map(cat => {
      const opt = node('option', cat);
      opt.value = cat;
      return opt;
    })]);
  }

  function populateBudgetCategories() {
    if (!refs.budgetCategory) return;
    replace(refs.budgetCategory, CATEGORIES.expense.map(cat => {
      const opt = node('option', cat);
      opt.value = cat;
      return opt;
    }));
  }

  function populateMonthFilter(data, currentFilter) {
    if (!refs.monthFilter) return;
    const set = new Set([localDate().slice(0, 7)]);
    for (const item of data) set.add(item.date.slice(0, 7));
    const months = [...set].sort((a, b) => b.localeCompare(a));
    const key = months.join(',');
    if (key !== lastMonthsKey) {
      lastMonthsKey = key;
      const allOpt = node('option', 'Semua bulan');
      allOpt.value = 'all';
      replace(refs.monthFilter, [allOpt, ...months.map(m => {
        const opt = node('option', formatMonthLabel(m));
        opt.value = m;
        return opt;
      })]);
    }
    refs.monthFilter.value = set.has(currentFilter) || currentFilter === 'all' ? currentFilter : 'all';
  }

  function entry(type = 'expense', opener, existingItem = null) {
    refs.entryForm.reset();
    refs.entryError.textContent = '';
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
    refs.type.dispatchEvent(new Event('change', { bubbles: false }));
    open('entry', opener);
  }

  function budgetModal(category = CATEGORIES.expense[0], opener = document.activeElement) {
    if (!refs.budgetDialog) return;
    refs.budgetError.textContent = '';
    refs.budgetCategory.value = CATEGORIES.expense.includes(category) ? category : CATEGORIES.expense[0];
    const currentLimit = store.getState().document.budgets[refs.budgetCategory.value] || 0;
    refs.budgetLimit.value = currentLimit ? String(currentLimit) : '';
    open('budgetDialog', opener);
  }

  function dailyTargetModal(opener = document.activeElement) {
    if (!refs.dailyTargetDialog) return;
    refs.dailyTargetError.textContent = '';
    const current = store.getState().document.dailyAllowance || 0;
    refs.dailyTargetModalInput.value = current > 0 ? String(current) : '';
    open('dailyTargetDialog', opener);
  }

  function settings() {
    const profile = store.getState().document.profile;
    refs.profileName.value = profile.name;
    refs.profileEmail.value = profile.email;
    refs.profileError.textContent = '';
    open('settings');
  }

  function confirm(message, typed = false) {
    refs.confirmText.textContent = message;
    refs.confirmForm.reset();
    refs.eraseField.hidden = !typed;
    refs.eraseWord.required = typed;
    refs.eraseWord.setCustomValidity('');
    open('confirmation');
    return new Promise(resolve => {
      let accepted = false;
      const submit = event => {
        event.preventDefault();
        if (typed && refs.eraseWord.value !== 'HAPUS') {
          refs.eraseWord.setCustomValidity('Ketik HAPUS dengan benar.');
          refs.eraseWord.reportValidity();
          return;
        }
        accepted = true;
        close('confirmation');
      };
      const finish = () => {
        refs.confirmForm.removeEventListener('submit', submit);
        resolve(accepted);
      };
      refs.confirmForm.addEventListener('submit', submit);
      refs.confirmation.addEventListener('close', finish, { once: true });
    });
  }

  refs.eraseWord.addEventListener('input', () => refs.eraseWord.setCustomValidity(''));

  function renderCashFlowChart(summary) {
    const max = Math.max(1, ...summary.months.flatMap(item => [item.income, item.expense]));
    const rows = summary.months.map(item => {
      const row = node('div', '', 'flow-month-row');
      row.append(node('span', formatShortMonth(item.key), 'flow-month-label'));

      const tracks = node('div', '', 'flow-month-tracks');
      for (const type of ['income', 'expense']) {
        const line = node('div', '', 'flow-bar-line');
        const track = node('div', '', 'flow-track');
        const fill = node('div', '', `flow-fill flow-fill-${type}`);
        const pct = item[type] > 0 ? Math.max(2, Math.round((item[type] / max) * 100)) : 0;
        fill.style.width = `${pct}%`;
        fill.setAttribute('title', `${item.label} ${type === 'income' ? 'Masuk' : 'Keluar'}: ${money(item[type])}`);
        track.append(fill);
        line.append(track, node('span', money(item[type]), 'flow-amount'));
        tracks.append(line);
      }
      row.append(tracks);
      return row;
    });
    replace(refs.chart, rows);
  }

  function renderCategoryOverview(summary) {
    const periodWord = summary.mode === 'daily' ? 'Hari ini' : summary.mode === 'weekly' ? 'Minggu ini' : 'Bulan ini';
    refs.categoryTotal.textContent = `${periodWord}: ${money(summary.expense)}`;
    const sorted = [...summary.categories].sort((a, b) => b[1] - a[1]);
    renderDonutSVG(refs.categoryDonut, sorted, summary.expense);

    const items = sorted.map(([category, amount], index) => {
      const percent = summary.expense > 0 ? Math.round((amount / summary.expense) * 100) : 0;
      const li = node('li');
      const left = node('span', '', 'cat-row-left');
      const swatch = node('span', '', 'cat-swatch');
      swatch.style.background = DONUT_COLORS[index % DONUT_COLORS.length];
      left.append(swatch, node('span', category));

      const right = node('span', '', 'cat-row-right');
      right.append(node('span', `${percent}%`, 'cat-row-pct'), node('span', money(amount)));
      li.append(left, right);
      return li;
    });

    if (!items.length) {
      const empty = node('li', `Belum ada pengeluaran ${periodWord.toLowerCase()}.`);
      empty.style.justifyContent = 'center';
      empty.style.color = 'var(--color-muted)';
      items.push(empty);
    }
    replace(refs.categories, items);
  }

  function renderBudgets(data, budgets, summary) {
    if (!refs.budgetGrid) return;
    const monthKey = localDate().slice(0, 7);
    const txCounts = new Map();
    for (const item of data) {
      if (item.type === 'expense' && item.date.slice(0, 7) === monthKey) {
        txCounts.set(item.category, (txCounts.get(item.category) || 0) + 1);
      }
    }

    let totalLimit = 0;
    let totalUsedBudgeted = 0;
    let activeCount = 0;
    let overCount = 0;
    let warningCount = 0;

    const cards = CATEGORIES.expense.map(category => {
      const limit = budgets[category] || 0;
      const spent = summary.categories.get(category) || 0;
      const count = txCounts.get(category) || 0;

      if (limit > 0) {
        activeCount++;
        totalLimit += limit;
        totalUsedBudgeted += spent;
        const pct = Math.round((spent / limit) * 100);
        if (pct >= 100) overCount++;
        else if (pct >= 80) warningCount++;
      }

      const card = node('article', '', 'card budget-card');
      const top = node('div', '', 'budget-card-top');
      const identity = node('div', '', 'budget-card-identity');

      const iconBox = node('span', '', 'budget-cat-icon');
      iconBox.innerHTML = CATEGORY_ICONS[category] || CATEGORY_ICONS['Lainnya'];

      const meta = node('div');
      const titleRow = node('div', '', 'budget-card-title');
      titleRow.append(node('h3', category));

      if (limit > 0) {
        const pct = Math.round((spent / limit) * 100);
        const status = budgetStatus(pct);
        titleRow.append(node('span', status.label, `badge ${status.badge}`));
      } else {
        titleRow.append(node('span', 'Belum diatur', 'badge'));
      }

      meta.append(titleRow, node('small', `${count} transaksi bulan ini`));
      identity.append(iconBox, meta);

      const editBtn = node('button', '', 'icon-btn-sm');
      editBtn.type = 'button';
      editBtn.dataset.budgetCategory = category;
      editBtn.setAttribute('aria-label', `Ubah anggaran ${category}`);
      editBtn.innerHTML = EDIT_ICON;

      top.append(identity, editBtn);

      const amounts = node('div', '', 'budget-card-amounts tabular');
      amounts.append(
        node('strong', money(spent)),
        node('span', limit > 0 ? `Batas ${money(limit)}` : 'Klik ubah untuk atur batas')
      );

      const track = node('div', '', 'progress-track');
      const fill = node('div', '', 'progress-fill');
      if (limit > 0) {
        const rawPct = (spent / limit) * 100;
        const status = budgetStatus(Math.round(rawPct));
        fill.classList.add(status.bar);
        fill.style.width = `${Math.min(100, Math.max(0, rawPct))}%`;
      } else {
        fill.style.width = '0%';
      }
      track.append(fill);

      let footText = 'Belum ada batas anggaran bulanan';
      if (limit > 0) {
        const pct = Math.round((spent / limit) * 100);
        const diff = limit - spent;
        footText = diff >= 0
          ? `Tersisa ${money(diff)} (${pct}% terpakai)`
          : `Lewat ${money(Math.abs(diff))} dari batas (${pct}%)`;
      }

      card.append(top, amounts, track, node('p', footText, 'budget-card-foot tabular'));
      return card;
    });

    replace(refs.budgetGrid, cards);

    const remaining = totalLimit - totalUsedBudgeted;
    const totalPct = totalLimit > 0 ? Math.round((totalUsedBudgeted / totalLimit) * 100) : 0;

    if (refs.budgetActiveCount) refs.budgetActiveCount.textContent = `${activeCount} kategori aktif`;
    if (refs.budgetTotalValue) refs.budgetTotalValue.textContent = money(totalLimit);
    if (refs.budgetUsedValue) refs.budgetUsedValue.textContent = money(totalUsedBudgeted);
    if (refs.budgetUsedPercent) refs.budgetUsedPercent.textContent = `${totalPct}% dari total batas`;
    if (refs.budgetRemainingValue) {
      refs.budgetRemainingValue.textContent = money(remaining);
      refs.budgetRemainingValue.classList.toggle('positive', remaining >= 0);
      refs.budgetRemainingValue.classList.toggle('negative', remaining < 0);
    }

    if (refs.budgetAlert) {
      const span = refs.budgetAlert.querySelector('span');
      if (span) {
        if (activeCount === 0) {
          span.textContent = 'Belum ada batas anggaran yang diatur. Klik "Atur anggaran baru" atau ikon pensil pada kategori.';
        } else if (overCount > 0 || warningCount > 0) {
          const parts = [];
          if (overCount > 0) parts.push(`${overCount} kategori melebihi batas`);
          if (warningCount > 0) parts.push(`${warningCount} kategori hampir penuh`);
          span.textContent = `${parts.join(' dan ')}. Pantau pengeluaranmu bulan ini.`;
        } else {
          span.textContent = `Semua ${activeCount} kategori anggaran masih dalam batas aman (<80%).`;
        }
      }
    }
  }

  function renderWeeklyAudit(summary) {
    if (!refs.weeklyAuditCard) return;
    const isWeekly = summary.mode === 'weekly';
    refs.weeklyAuditCard.hidden = !isWeekly;
    if (!isWeekly) return;

    const w = summary.weekly;
    const todayStr = localDate();
    if (refs.weeklyAuditRange) {
      refs.weeklyAuditRange.textContent = `${formatDayFull(w.start)} – ${formatDayFull(w.end)}`;
    }
    if (refs.weeklyAvgDaily) {
      refs.weeklyAvgDaily.textContent = money(w.avgDailyExpense);
    }
    if (refs.weeklyBiggestAmount) {
      refs.weeklyBiggestAmount.textContent = w.biggestExpense ? money(w.biggestExpense.amount) : 'Rp 0';
    }
    if (refs.weeklyBiggestDetail) {
      refs.weeklyBiggestDetail.textContent = w.biggestExpense
        ? `${w.biggestExpense.name} · ${w.biggestExpense.category}`
        : 'Belum ada pengeluaran';
    }
    if (refs.weeklyWorstDay) {
      refs.weeklyWorstDay.textContent = w.worstDay ? `${w.worstDay.label} (${formatShortDay(w.worstDay.date)})` : '—';
    }
    if (refs.weeklyWorstAmount) {
      refs.weeklyWorstAmount.textContent = w.worstDay ? money(w.worstDay.expense) : 'Belum ada pengeluaran';
    }
    if (refs.weeklyBaseLabel) {
      refs.weeklyBaseLabel.textContent = summary.weeklyAllowance > 0 ? 'Sisa jatah minggu ini' : 'Arus kas minggu ini';
    }
    if (refs.weeklyRemainingValue) {
      refs.weeklyRemainingValue.textContent = money(w.remaining);
      refs.weeklyRemainingValue.classList.toggle('positive', w.remaining >= 0);
      refs.weeklyRemainingValue.classList.toggle('negative', w.remaining < 0);
    }
    if (refs.weeklyBaseDetail) {
      refs.weeklyBaseDetail.textContent = summary.weeklyAllowance > 0
        ? `Dari jatah ${money(summary.weeklyAllowance)}`
        : `Dari masuk ${money(w.income)}`;
    }
    if (refs.weeklyStatusBadge) {
      const pct = w.budgetBase > 0 ? Math.round((w.expense / w.budgetBase) * 100) : 0;
      const status = w.budgetBase > 0 ? budgetStatus(pct) : { label: w.expense > 0 ? 'Belum ada jatah' : 'Aman', badge: 'badge-safe' };
      refs.weeklyStatusBadge.textContent = w.budgetBase > 0 ? `${status.label} (${pct}%)` : status.label;
      refs.weeklyStatusBadge.className = `badge ${status.badge}`;
    }

    if (refs.weeklyBarChart) {
      const maxDay = Math.max(1, ...w.days.map(d => d.expense));
      const worstDate = w.worstDay ? w.worstDay.date : null;
      const cols = w.days.map(day => {
        const col = node('div', '', `weekly-bar-col${day.date === todayStr ? ' is-today' : ''}`);
        const amt = node('span', formatCompactRp(day.expense), 'weekly-bar-amt');
        const track = node('div', '', 'weekly-bar-track');
        const fill = node('div', '', 'weekly-bar-fill');
        const pct = day.expense > 0 ? Math.max(8, Math.round((day.expense / maxDay) * 100)) : 0;
        fill.style.height = `${pct}%`;
        if (day.date === worstDate && day.expense > 0) fill.classList.add('is-worst');
        else if (day.date === todayStr) fill.classList.add('is-today');
        fill.setAttribute('title', `${day.label} (${formatShortDay(day.date)}): Keluar ${money(day.expense)} · Masuk ${money(day.income)}`);
        track.append(fill);
        col.append(amt, track, node('span', day.label, 'weekly-bar-day'));
        return col;
      });
      replace(refs.weeklyBarChart, cols);
    }
  }

  function renderPeriodKPIs(summary) {
    const { mode } = summary;
    if (refs.editDailyTargetBtn) refs.editDailyTargetBtn.hidden = mode !== 'daily';
    if (mode === 'daily') {
      if (refs.kpiPrimaryTitle) refs.kpiPrimaryTitle.textContent = summary.dailyTarget > 0 ? 'Sisa uang harian' : 'Arus kas hari ini';
      if (refs.kpiPrimarySub) {
        if (summary.hasCustomDaily) {
          refs.kpiPrimarySub.textContent = `Target harian: ${money(summary.dailyTarget)} / hari`;
        } else if (summary.dailyTarget > 0) {
          refs.kpiPrimarySub.textContent = `Target ${money(summary.dailyTarget)} / hari (jatah ÷ 7)`;
        } else {
          refs.kpiPrimarySub.textContent = 'Pemasukan dikurangi pengeluaran hari ini';
        }
      }
      refs.balance.textContent = money(summary.dailyRemaining);
      if (refs.kpiIncomeTitle) refs.kpiIncomeTitle.textContent = 'Masuk hari ini';
      if (refs.kpiExpenseTitle) refs.kpiExpenseTitle.textContent = 'Keluar hari ini';
      refs.income.textContent = money(summary.income);
      refs.expense.textContent = money(summary.expense);
      refs.incomeCount.textContent = `${summary.incomeCount} transaksi masuk`;
      refs.expenseCount.textContent = `${summary.expenseCount} transaksi keluar`;
      if (refs.dailyStatusBanner) {
        refs.dailyStatusBanner.hidden = false;
        if (summary.dailyTarget > 0) {
          const isOver = summary.expense > summary.dailyTarget;
          const diff = Math.abs(summary.dailyRemaining);
          refs.dailyStatusBanner.textContent = isOver
            ? `Hari ini melebihi batas harian sebesar ${money(diff)}. Yuk hemat di sisa minggu ini!`
            : `Hemat! Masih ada ruang aman ${money(diff)} dari target harianmu.`;
          refs.dailyStatusBanner.classList.toggle('warning', isOver);
          refs.dailyStatusBanner.classList.toggle('info-banner', !isOver);
        } else {
          refs.dailyStatusBanner.textContent = 'Tips: Klik ikon pensil di kartu Sisa uang harian untuk mengatur target harian (mis. Rp 80.000).';
          refs.dailyStatusBanner.classList.remove('warning');
          refs.dailyStatusBanner.classList.add('info-banner');
        }
      }
    } else if (mode === 'weekly') {
      if (refs.dailyStatusBanner) refs.dailyStatusBanner.hidden = true;
      if (refs.kpiPrimaryTitle) refs.kpiPrimaryTitle.textContent = summary.weeklyAllowance > 0 ? 'Sisa jatah minggu ini' : 'Saldo minggu ini';
      if (refs.kpiPrimarySub) {
        refs.kpiPrimarySub.textContent = summary.weeklyAllowance > 0
          ? `Jatah ${money(summary.weeklyAllowance)} (Sen – Min)`
          : 'Masuk dikurangi keluar minggu ini';
      }
      refs.balance.textContent = money(summary.weekly.remaining);
      if (refs.kpiIncomeTitle) refs.kpiIncomeTitle.textContent = 'Masuk minggu ini';
      if (refs.kpiExpenseTitle) refs.kpiExpenseTitle.textContent = 'Keluar minggu ini';
      refs.income.textContent = money(summary.income);
      refs.expense.textContent = money(summary.expense);
      refs.incomeCount.textContent = `${summary.incomeCount} transaksi masuk`;
      refs.expenseCount.textContent = `${summary.expenseCount} transaksi keluar`;
    } else {
      if (refs.dailyStatusBanner) refs.dailyStatusBanner.hidden = true;
      if (refs.kpiPrimaryTitle) refs.kpiPrimaryTitle.textContent = 'Total saldo';
      if (refs.kpiPrimarySub) refs.kpiPrimarySub.textContent = 'Saldo bersih saat ini';
      refs.balance.textContent = money(summary.balance);
      if (refs.kpiIncomeTitle) refs.kpiIncomeTitle.textContent = 'Pemasukan bulan ini';
      if (refs.kpiExpenseTitle) refs.kpiExpenseTitle.textContent = 'Pengeluaran bulan ini';
      refs.income.textContent = money(summary.income);
      refs.expense.textContent = money(summary.expense);
      refs.incomeCount.textContent = `${summary.incomeCount} transaksi bulan ini`;
      refs.expenseCount.textContent = `${summary.expenseCount} transaksi bulan ini`;
    }
  }

  function renderSummary(state) {
    const data = state.document.data;
    const budgets = state.document.budgets;
    const weeklyAllowance = state.document.weeklyAllowance || 0;
    const dailyAllowance = state.document.dailyAllowance || 0;
    const key = `${state.periodMode}|${state.anchorDate}|${weeklyAllowance}|${dailyAllowance}|${localDate()}`;
    if (key === cachedKey && data === lastRowsData && budgets === cachedSummary?.budgetsRef) return;
    cachedKey = key;
    const summary = summarizeByPeriod(data, state.periodMode, state.anchorDate, weeklyAllowance, dailyAllowance);
    summary.budgetsRef = budgets;
    cachedSummary = summary;

    renderPeriodKPIs(summary);
    renderWeeklyAudit(summary);
    renderCashFlowChart(summary);
    renderCategoryOverview(summary);
    renderBudgets(data, budgets, summarizeByPeriod(data, 'monthly', state.anchorDate, weeklyAllowance, dailyAllowance));

    if (refs.overviewMonthBadge) {
      refs.overviewMonthBadge.textContent = formatPeriodRangeLabel(state.periodMode, state.anchorDate);
    }
    if (refs.weeklyAllowanceInput && document.activeElement !== refs.weeklyAllowanceInput) {
      refs.weeklyAllowanceInput.value = weeklyAllowance > 0 ? String(weeklyAllowance) : '';
    }
    if (refs.weeklyAllowanceHint) {
      refs.weeklyAllowanceHint.textContent = weeklyAllowance > 0
        ? `Default harian dari jatah mingguan: ${money(Math.round(weeklyAllowance / 7))} / hari`
        : 'Belum diatur. Isi angka di atas untuk mengaktifkan audit jatah mingguan.';
    }
    if (refs.dailyAllowanceInput && document.activeElement !== refs.dailyAllowanceInput) {
      refs.dailyAllowanceInput.value = dailyAllowance > 0 ? String(dailyAllowance) : '';
    }
    if (refs.dailyAllowanceHint) {
      refs.dailyAllowanceHint.textContent = dailyAllowance > 0
        ? `Target harian aktif (kustom): ${money(dailyAllowance)} / hari`
        : 'Opsional. Kosongkan jika ingin mengikuti jatah mingguan ÷ 7.';
    }
  }

  function renderRows(state) {
    const key = JSON.stringify([state.query, state.filter, state.categoryFilter, state.monthFilter, state.periodMode, state.anchorDate]);
    const weekSet = state.periodMode === 'weekly' ? new Set(getWeekRange(state.anchorDate).days) : null;
    if (state.document.data !== lastRowsData || key !== lastRowsKey) {
      const query = state.query.trim().toLocaleLowerCase();
      filtered = state.document.data
        .filter(item => {
          if (state.periodMode === 'daily' && item.date !== state.anchorDate) return false;
          if (state.periodMode === 'weekly' && !weekSet.has(item.date)) return false;
          if (state.periodMode === 'monthly' && state.monthFilter !== 'all' && item.date.slice(0, 7) !== state.monthFilter) return false;
          if (state.filter !== 'all' && item.type !== state.filter) return false;
          if (state.categoryFilter !== 'all' && item.category !== state.categoryFilter) return false;
          if (!query) return true;
          return `${item.name} ${item.category} ${item.note || ''}`.toLocaleLowerCase().includes(query);
        })
        .sort((a, b) => b.date.localeCompare(a.date));
      lastRowsData = state.document.data;
      lastRowsKey = key;
    }

    const pages = Math.max(1, Math.ceil(filtered.length / LIMITS.page));
    const page = Math.min(state.page, pages);
    const periodSuffix = state.periodMode === 'daily'
      ? `pada ${formatShortDay(state.anchorDate)}`
      : state.periodMode === 'weekly'
        ? `minggu ${formatPeriodRangeLabel('weekly', state.anchorDate)}`
        : '';
    refs.resultCount.textContent = periodSuffix ? `${filtered.length} transaksi (${periodSuffix})` : `${filtered.length} transaksi`;
    refs.pageInfo.textContent = `Halaman ${page} dari ${pages}`;
    refs.previous.disabled = page === 1;
    refs.next.disabled = page === pages;

    const rows = filtered.slice((page - 1) * LIMITS.page, page * LIMITS.page).map(item => {
      const row = node('tr');
      const nameCell = node('td');
      nameCell.append(node('div', item.name));
      if (item.note) nameCell.append(node('small', item.note, 'tx-note'));

      const catCell = node('td');
      catCell.append(node('span', item.category, `tx-cat-pill${item.type === 'income' ? ' is-income' : ''}`));

      row.append(
        nameCell,
        catCell,
        node('td', item.date),
        node('td', `${item.type === 'income' ? '+' : '−'} ${money(item.amount)}`, item.type === 'income' ? 'positive' : 'negative')
      );

      const actions = node('td');
      const pair = node('div', '', 'action-pair');

      const editBtn = node('button', '', 'row-btn');
      editBtn.type = 'button';
      editBtn.dataset.id = item.id;
      editBtn.dataset.action = 'edit';
      editBtn.setAttribute('aria-label', `Edit ${item.name}`);
      editBtn.setAttribute('aria-haspopup', 'dialog');
      editBtn.title = 'Edit transaksi';
      editBtn.innerHTML = EDIT_ICON;

      const deleteBtn = node('button', '', 'row-btn danger');
      deleteBtn.type = 'button';
      deleteBtn.dataset.id = item.id;
      deleteBtn.dataset.action = 'delete';
      deleteBtn.setAttribute('aria-label', `Hapus ${item.name}`);
      deleteBtn.setAttribute('aria-haspopup', 'dialog');
      deleteBtn.title = 'Hapus transaksi';
      deleteBtn.innerHTML = TRASH_ICON;

      pair.append(editBtn, deleteBtn);
      actions.append(pair);
      row.append(actions);
      return row;
    });

    if (!rows.length) {
      const row = node('tr');
      const cell = node('td', 'Tidak ada transaksi yang cocok. Tambah catatan atau ubah filter.');
      cell.colSpan = 5;
      row.append(cell);
      rows.push(row);
    }
    replace(refs.rows, rows);
  }

  populateCategoryFilter();
  populateBudgetCategories();

  function render(state, previous) {
    refs.storageInfo.textContent = state.storageMessage;
    refs.storageInfo.classList.toggle('warning', ['memory', 'blocked', 'warning'].includes(state.storage));
    refs.profileLabel.textContent = state.document.profile.name;
    const isBudgets = state.view === 'budgets';
    if (refs.mainHeading) refs.mainHeading.hidden = isBudgets;
    if (refs.periodBar) refs.periodBar.hidden = isBudgets;
    if (refs.storageInfo) refs.storageInfo.hidden = isBudgets;
    if (refs.demoBanner) refs.demoBanner.hidden = isBudgets || !state.document.demo;
    if (refs.overview) refs.overview.hidden = state.view !== 'overview';
    if (refs.budgets) refs.budgets.hidden = !isBudgets;
    if (refs.historySection) refs.historySection.hidden = isBudgets;
    if (!isBudgets) {
      refs.pageTitle.textContent = state.view === 'overview' ? 'Keuangan yang lebih tenang.' : 'Semua arus kas tercatat rapi.';
    }
    for (const view of ['overview', 'transactions', 'budgets']) {
      const desktopBtn = refs[`${view}Nav`];
      const mobileBtn = refs[`mobile${view[0].toUpperCase()}${view.slice(1)}Nav`];
      for (const btn of [desktopBtn, mobileBtn]) {
        if (!btn) continue;
        if (view === state.view) btn.setAttribute('aria-current', 'page');
        else btn.removeAttribute('aria-current');
      }
    }
    // Sync period tabs & label
    for (const [mode, btn] of [['daily', refs.periodDailyBtn], ['weekly', refs.periodWeeklyBtn], ['monthly', refs.periodMonthlyBtn]]) {
      if (!btn) continue;
      const active = mode === state.periodMode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    }
    if (refs.periodLabelBtn) {
      refs.periodLabelBtn.textContent = formatPeriodRangeLabel(state.periodMode, state.anchorDate);
    }
    if (refs.overviewGrid) {
      refs.overviewGrid.hidden = state.periodMode === 'daily';
    }
    if (refs.search.value !== state.query) refs.search.value = state.query;
    refs.filter.value = state.filter;
    if (refs.categoryFilter) refs.categoryFilter.value = state.categoryFilter;
    populateMonthFilter(state.document.data, state.monthFilter);
    renderSummary(state);
    if (!previous || state.document.data !== previous.document.data || state.query !== previous.query || state.filter !== previous.filter || state.categoryFilter !== previous.categoryFilter || state.monthFilter !== previous.monthFilter || state.periodMode !== previous.periodMode || state.anchorDate !== previous.anchorDate || state.page !== previous.page) {
      renderRows(state);
    }
  }

  const unsubscribe = store.subscribe(render);
  render(store.getState());
  return { refs, open, close, entry, budgetModal, dailyTargetModal, settings, categories, confirm, notify, refresh: () => render(store.getState(), store.getState()), destroy: unsubscribe };
}
