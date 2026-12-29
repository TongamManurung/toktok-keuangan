const THEME_KEY = 'toktok-theme';

const CATEGORY_ICONS = {
  'Makanan & minuman': '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2M7 2v20M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>',
  'Belanja': '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18M16 10a4 4 0 0 1-8 0"/></svg>',
  'Transportasi': '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 17h2l.64-2.54a6 6 0 0 0-1.2-5.4L18.5 7H5.5L3.56 9.06a6 6 0 0 0-1.2 5.4L3 17h2"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/><path d="M9 17h6"/></svg>',
  'Tagihan': '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
  'Hiburan': '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M2 11h20M7 7l3 4M14 7l3 4"/></svg>',
  'Kesehatan': '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>',
  'Gaji': '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/></svg>',
  'Freelance': '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M2 20h20"/></svg>',
  'Investasi': '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 17l6-6 4 4 8-8"/><path d="M14 7h7v7"/></svg>',
  'Lainnya': '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/></svg>'
};

function applyTheme(theme) {
  const isDark = theme === 'dark';
  document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');

  const desktopBtn = document.getElementById('themeToggle');
  const mobileBtn = document.getElementById('mobileThemeToggle');
  const toggleText = document.getElementById('themeToggleText');

  if (desktopBtn) {
    desktopBtn.setAttribute('aria-pressed', String(isDark));
    desktopBtn.setAttribute('aria-label', isDark ? 'Aktifkan Mode Terang' : 'Aktifkan Mode Gelap');
  }
  if (mobileBtn) {
    mobileBtn.setAttribute('aria-pressed', String(isDark));
    mobileBtn.setAttribute('aria-label', isDark ? 'Aktifkan Mode Terang' : 'Aktifkan Mode Gelap');
  }
  if (toggleText) {
    toggleText.textContent = isDark ? 'Mode Terang' : 'Mode Gelap';
  }
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  const next = current === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    // Ignore storage errors for theme preference.
  }
}

function setupTheme() {
  const initial = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  applyTheme(initial);
  document.getElementById('themeToggle')?.addEventListener('click', toggleTheme);
  document.getElementById('mobileThemeToggle')?.addEventListener('click', toggleTheme);
}

function setupMonthBadge() {
  const badge = document.getElementById('overviewMonthBadge');
  if (!badge) return;
  try {
    badge.textContent = new Date().toLocaleDateString('id-ID', { month: 'short', year: 'numeric' });
  } catch {
    badge.textContent = 'Bulan ini';
  }
}

function syncCategoryGrid() {
  const categorySelect = document.getElementById('category');
  const categoryGrid = document.getElementById('categoryGrid');
  if (!categorySelect || !categoryGrid) return;

  const options = [...categorySelect.options];
  const currentValue = categorySelect.value;

  const buttons = options.map(option => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cat-option' + (option.value === currentValue ? ' is-selected' : '');
    btn.dataset.value = option.value;
    btn.setAttribute('aria-pressed', String(option.value === currentValue));

    const iconWrap = document.createElement('span');
    iconWrap.innerHTML = CATEGORY_ICONS[option.value] || CATEGORY_ICONS['Lainnya'];

    const label = document.createElement('span');
    label.textContent = option.textContent || option.value;

    btn.append(iconWrap, label);
    btn.addEventListener('click', () => {
      categorySelect.value = option.value;
      categorySelect.dispatchEvent(new Event('change', { bubbles: true }));
      categoryGrid.querySelectorAll('.cat-option').forEach(el => {
        const selected = el.dataset.value === option.value;
        el.classList.toggle('is-selected', selected);
        el.setAttribute('aria-pressed', String(selected));
      });
    });

    return btn;
  });

  categoryGrid.replaceChildren(...buttons);
}

function syncTypeToggle() {
  const typeSelect = document.getElementById('type');
  const currency = document.getElementById('nominalCurrency');
  if (!typeSelect) return;

  const currentType = typeSelect.value === 'income' ? 'income' : 'expense';
  document.querySelectorAll('.segmented-btn[data-type]').forEach(btn => {
    const active = btn.dataset.type === currentType;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });

  if (currency) {
    currency.classList.toggle('is-income', currentType === 'income');
  }
}

function setupEntryModalEnhancements() {
  const typeSelect = document.getElementById('type');
  const categorySelect = document.getElementById('category');
  const entryDialog = document.getElementById('entry');
  if (!typeSelect || !categorySelect || !entryDialog) return;

  document.querySelectorAll('.segmented-btn[data-type]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (typeSelect.value === btn.dataset.type) return;
      typeSelect.value = btn.dataset.type;
      typeSelect.dispatchEvent(new Event('change', { bubbles: true }));
      syncTypeToggle();
      // app.js listener repopulates #category synchronously on change.
      queueMicrotask(syncCategoryGrid);
    });
  });

  typeSelect.addEventListener('change', () => {
    syncTypeToggle();
    queueMicrotask(syncCategoryGrid);
  });

  // Re-sync whenever the dialog opens (e.g., via "Pemasukan" / "Pengeluaran" quick buttons).
  const observer = new MutationObserver(() => {
    if (entryDialog.open) {
      syncTypeToggle();
      syncCategoryGrid();
    }
  });
  observer.observe(entryDialog, { attributes: true, attributeFilter: ['open'] });

  // Also observe option list updates inside #category.
  const catObserver = new MutationObserver(syncCategoryGrid);
  catObserver.observe(categorySelect, { childList: true });

  syncTypeToggle();
  syncCategoryGrid();
}

function setupViewAndMobileNav() {
  const overviewNav = document.getElementById('overviewNav');
  const transactionsNav = document.getElementById('transactionsNav');
  const budgetsNav = document.getElementById('budgetsNav');
  const settingsOpen = document.getElementById('settingsOpen');

  const mobileOverviewNav = document.getElementById('mobileOverviewNav');
  const mobileTransactionsNav = document.getElementById('mobileTransactionsNav');
  const mobileBudgetsNav = document.getElementById('mobileBudgetsNav');
  const mobileSettingsOpen = document.getElementById('mobileSettingsOpen');

  const mainHeading = document.getElementById('mainHeading');
  const overviewSection = document.getElementById('overview');
  const budgetsSection = document.getElementById('budgets');
  const historySection = document.getElementById('historySection');
  const storageInfo = document.getElementById('storageInfo');
  const demoBanner = document.getElementById('demoBanner');

  let budgetMode = false;

  function setNavCurrent(activeKey) {
    const map = {
      overview: [overviewNav, mobileOverviewNav],
      transactions: [transactionsNav, mobileTransactionsNav],
      budgets: [budgetsNav, mobileBudgetsNav]
    };
    Object.entries(map).forEach(([key, buttons]) => {
      buttons.forEach(btn => {
        if (!btn) return;
        const isCurrent = btn.getAttribute('aria-current') === 'page';
        if (key === activeKey && !isCurrent) btn.setAttribute('aria-current', 'page');
        else if (key !== activeKey && isCurrent) btn.removeAttribute('aria-current');
      });
    });
  }

  function showBudgets() {
    budgetMode = true;
    if (mainHeading) mainHeading.hidden = true;
    if (overviewSection) overviewSection.hidden = true;
    if (historySection) historySection.hidden = true;
    if (storageInfo) storageInfo.hidden = true;
    if (demoBanner) demoBanner.hidden = true;
    if (budgetsSection) budgetsSection.hidden = false;
    setNavCurrent('budgets');
  }

  function leaveBudgets(targetView) {
    budgetMode = false;
    if (mainHeading) mainHeading.hidden = false;
    if (budgetsSection) budgetsSection.hidden = true;
    if (historySection) historySection.hidden = false;
    if (storageInfo) storageInfo.hidden = false;
    if (targetView === 'overview' && overviewSection) overviewSection.hidden = false;
    if (targetView === 'transactions' && overviewSection) overviewSection.hidden = true;
    setNavCurrent(targetView);
  }

  budgetsNav?.addEventListener('click', showBudgets);
  mobileBudgetsNav?.addEventListener('click', showBudgets);

  overviewNav?.addEventListener('click', () => leaveBudgets('overview'));
  transactionsNav?.addEventListener('click', () => leaveBudgets('transactions'));

  mobileOverviewNav?.addEventListener('click', () => {
    overviewNav?.click();
  });
  mobileTransactionsNav?.addEventListener('click', () => {
    transactionsNav?.click();
  });
  mobileSettingsOpen?.addEventListener('click', () => {
    settingsOpen?.click();
  });

  // Sync mobile nav highlight when existing ui.js toggles aria-current on desktop buttons.
  const navObserver = new MutationObserver(() => {
    if (budgetMode) return;
    if (transactionsNav?.getAttribute('aria-current') === 'page') setNavCurrent('transactions');
    else if (overviewNav?.getAttribute('aria-current') === 'page') setNavCurrent('overview');
  });
  if (overviewNav) navObserver.observe(overviewNav, { attributes: true, attributeFilter: ['aria-current'] });
  if (transactionsNav) navObserver.observe(transactionsNav, { attributes: true, attributeFilter: ['aria-current'] });
}

setupTheme();
setupMonthBadge();
setupEntryModalEnhancements();
setupViewAndMobileNav();
