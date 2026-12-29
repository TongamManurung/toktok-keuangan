export const LIMITS = Object.freeze({ amount: 999999999999, records: 20000, bytes: 5000000, page: 50, note: 150 });
// Keep original category values so legacy transactions and backups remain compatible.
export const CATEGORIES = Object.freeze({
  expense: Object.freeze(['Makanan & minuman', 'Belanja', 'Transportasi', 'Tagihan', 'Hiburan', 'Kesehatan', 'Lainnya']),
  income: Object.freeze(['Gaji', 'Freelance', 'Investasi', 'Lainnya'])
});
const ALL_CATEGORIES = new Set([...CATEGORIES.expense, ...CATEGORIES.income]);
const ALLOWED_APPS = new Set(['arus', 'toktok']);
const PERIOD_MODES = new Set(['daily', 'weekly', 'monthly']);

export const localDate = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
export const parseLocalDate = value => {
  const [year, month, day] = String(value).split('-').map(Number);
  return new Date(year, month - 1, day, 12, 0, 0, 0);
};
export function getWeekRange(anchorDate = localDate()) {
  const base = parseLocalDate(anchorDate);
  // JS getDay(): 0 = Sun, 1 = Mon, ..., 6 = Sat. Shift so Monday = 0, Sunday = 6.
  const dayOffset = (base.getDay() + 6) % 7;
  const start = new Date(base.getFullYear(), base.getMonth(), base.getDate() - dayOffset, 12, 0, 0, 0);
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6, 12, 0, 0, 0);
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i, 12, 0, 0, 0);
    return localDate(d);
  });
  return { start: localDate(start), end: localDate(end), days };
}
export function shiftPeriodDate(anchorDate, mode, step) {
  const base = parseLocalDate(anchorDate);
  if (mode === 'daily') {
    base.setDate(base.getDate() + step);
  } else if (mode === 'weekly') {
    base.setDate(base.getDate() + step * 7);
  } else {
    const targetMonth = base.getMonth() + step;
    const firstOfTarget = new Date(base.getFullYear(), targetMonth, 1, 12, 0, 0, 0);
    const maxDay = new Date(firstOfTarget.getFullYear(), firstOfTarget.getMonth() + 1, 0).getDate();
    firstOfTarget.setDate(Math.min(base.getDate(), maxDay));
    return localDate(firstOfTarget);
  }
  return localDate(base);
}

const fail = message => { throw new Error(message); };
const text = (value, max, label, optional = false) => {
  if (typeof value !== 'string' || value.length > max || /[\u0000-\u001f\u007f]/u.test(value)) fail(`Invalid ${label}.`);
  const clean = value.trim();
  if (!optional && !clean) fail(`${label} is required.`);
  return clean;
};
export function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value < '1900-01-01') return false;
  const date = new Date(`${value}T12:00:00`);
  return Number.isFinite(date.getTime()) && localDate(date) === value;
}
export function validMonth(value) {
  if (typeof value !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) return false;
  return value >= '1900-01';
}
export function validateProfile(profile) {
  if (!profile || typeof profile !== 'object') fail('Invalid profile.');
  const name = text(profile.name, 60, 'Profile name');
  const email = text(profile.email, 254, 'Email', true);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email)) fail('Invalid email address.');
  return Object.freeze({ name, email });
}
export function validateTransaction(input) {
  if (!input || typeof input !== 'object') fail('Invalid transaction.');
  if (!Object.hasOwn(CATEGORIES, input.type) || !CATEGORIES[input.type].includes(input.category)) fail('Invalid transaction type or category.');
  if (!Number.isSafeInteger(input.amount) || input.amount < 1 || input.amount > LIMITS.amount) fail('Amount must be a whole IDR value from 1 to 999999999999.');
  if (!validDate(input.date)) fail('Enter a valid date from 1900 onward.');
  const id = text(input.id, 100, 'Transaction ID');
  const rawNote = input.note === undefined || input.note === null ? '' : input.note;
  const note = text(rawNote, LIMITS.note, 'Transaction note', true);
  return Object.freeze({ id, name: text(input.name, 80, 'Transaction name'), type: input.type, category: input.category, amount: input.amount, date: input.date, note });
}
export function validateBudgets(input) {
  if (input === undefined || input === null) return Object.freeze({});
  if (typeof input !== 'object' || Array.isArray(input)) fail('Invalid budgets.');
  const clean = {};
  for (const [category, limit] of Object.entries(input)) {
    if (!CATEGORIES.expense.includes(category)) fail(`Invalid budget category: ${category}.`);
    if (limit === null || limit === undefined || limit === 0) continue;
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > LIMITS.amount) fail('Budget limit must be a whole IDR value from 1 to 999999999999.');
    clean[category] = limit;
  }
  return Object.freeze(clean);
}
export function validateWeeklyAllowance(value) {
  if (value === undefined || value === null || value === '' || value === 0) return 0;
  if (!Number.isSafeInteger(value) || value < 0 || value > LIMITS.amount) {
    fail('Jatah mingguan harus berupa angka Rupiah bulat.');
  }
  return value;
}
export function validateDailyAllowance(value) {
  if (value === undefined || value === null || value === '' || value === 0) return 0;
  if (!Number.isSafeInteger(value) || value < 0 || value > LIMITS.amount) {
    fail('Target harian harus berupa angka Rupiah bulat.');
  }
  return value;
}
export function validateDocument(input) {
  if (!input || !ALLOWED_APPS.has(input.app) || ![1, 2].includes(input.version) || !Array.isArray(input.data) || input.data.length > LIMITS.records) fail('Invalid toktok backup or record limit exceeded.');
  if (input.demo !== undefined && typeof input.demo !== 'boolean') fail('Invalid demo flag.');
  const ids = new Set(); let total = 0;
  const data = input.data.map(item => {
    const transaction = validateTransaction(item);
    if (ids.has(transaction.id)) fail('Duplicate transaction IDs.');
    ids.add(transaction.id); total += transaction.amount;
    if (!Number.isSafeInteger(total)) fail('Combined transaction amounts exceed the safe integer limit.');
    return transaction;
  });
  return Object.freeze({
    app: 'toktok',
    version: 2,
    demo: input.demo === true,
    profile: validateProfile(input.profile),
    budgets: validateBudgets(input.budgets),
    weeklyAllowance: validateWeeklyAllowance(input.weeklyAllowance),
    dailyAllowance: validateDailyAllowance(input.dailyAllowance),
    data: Object.freeze(data)
  });
}
export const emptyDocument = () => validateDocument({ app: 'toktok', version: 2, data: [], demo: false, budgets: {}, weeklyAllowance: 0, dailyAllowance: 0, profile: { name: 'My account', email: '' } });
export function createStore(document) {
  let state = Object.freeze({
    document: validateDocument(document),
    query: '',
    filter: 'all',
    categoryFilter: 'all',
    monthFilter: 'all',
    periodMode: 'monthly',
    anchorDate: localDate(),
    page: 1,
    view: 'overview',
    storage: 'pending',
    storageMessage: ''
  });
  const listeners = new Set();
  const emit = patch => {
    const previous = state;
    state = Object.freeze({ ...state, ...patch });
    listeners.forEach(listener => listener(state, previous));
  };
  const commit = next => emit({ document: validateDocument(next), page: 1 });
  return Object.freeze({
    getState: () => state,
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    add(input) {
      if (state.document.data.length >= LIMITS.records) fail('Maximum transaction count reached.');
      commit({ ...state.document, data: [...state.document.data, validateTransaction(input)] });
    },
    update(id, patch) {
      if (!patch || typeof patch !== 'object') fail('Invalid transaction update.');
      const index = state.document.data.findIndex(item => item.id === id);
      if (index === -1) fail('Transaction not found.');
      const current = state.document.data[index];
      const updated = validateTransaction({ ...current, ...patch, id: current.id });
      const data = [...state.document.data];
      data[index] = updated;
      commit({ ...state.document, data });
    },
    remove(id) { commit({ ...state.document, data: state.document.data.filter(item => item.id !== id) }); },
    setBudget(category, limit) {
      if (!CATEGORIES.expense.includes(category)) fail('Invalid budget category.');
      const nextBudgets = { ...state.document.budgets };
      if (limit === null || limit === undefined || limit === '' || limit === 0) {
        delete nextBudgets[category];
      } else {
        if (!Number.isSafeInteger(limit) || limit < 1 || limit > LIMITS.amount) fail('Budget limit must be a whole IDR value from 1 to 999999999999.');
        nextBudgets[category] = limit;
      }
      commit({ ...state.document, budgets: nextBudgets });
    },
    setWeeklyAllowance(amount) {
      const value = amount === null || amount === undefined || amount === '' ? 0 : amount;
      commit({ ...state.document, weeklyAllowance: validateWeeklyAllowance(value) });
    },
    setDailyAllowance(amount) {
      const value = amount === null || amount === undefined || amount === '' ? 0 : amount;
      commit({ ...state.document, dailyAllowance: validateDailyAllowance(value) });
    },
    profile(profile) { commit({ ...state.document, profile }); },
    replace: commit,
    clearDemo() { commit({ ...state.document, data: [], budgets: {}, weeklyAllowance: 0, dailyAllowance: 0, demo: false }); },
    clear() { commit(emptyDocument()); },
    query(value) { emit({ query: String(value).slice(0, 80), page: 1 }); },
    filter(value) { if (['all', 'income', 'expense'].includes(value)) emit({ filter: value, page: 1 }); },
    categoryFilter(value) { if (value === 'all' || ALL_CATEGORIES.has(value)) emit({ categoryFilter: value, page: 1 }); },
    monthFilter(value) { if (value === 'all' || validMonth(value)) emit({ monthFilter: value, page: 1 }); },
    periodMode(mode) { if (PERIOD_MODES.has(mode)) emit({ periodMode: mode, page: 1 }); },
    anchorDate(value) { if (validDate(value)) emit({ anchorDate: value, page: 1 }); },
    stepPeriod(step) {
      const next = shiftPeriodDate(state.anchorDate, state.periodMode, step);
      if (validDate(next)) emit({ anchorDate: next, page: 1 });
    },
    page(value) { if (Number.isSafeInteger(value) && value > 0) emit({ page: value }); },
    view(value) { if (['overview', 'transactions', 'budgets'].includes(value)) emit({ view: value }); },
    storage(status, message) { emit({ storage: status, storageMessage: message }); }
  });
}
export function summarize(data, now = new Date()) {
  const monthKey = localDate(now).slice(0, 7);
  const months = Array.from({ length: 6 }, (_, i) => {
    const date = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
    return { key: localDate(date).slice(0, 7), label: date.toLocaleDateString('en', { month: 'short', year: 'numeric' }), income: 0, expense: 0 };
  });
  const byMonth = new Map(months.map(month => [month.key, month]));
  const result = { balance: 0, income: 0, expense: 0, incomeCount: 0, expenseCount: 0, months, categories: new Map() };
  for (const item of data) {
    result.balance += item.type === 'income' ? item.amount : -item.amount;
    const key = item.date.slice(0, 7), month = byMonth.get(key);
    if (month) month[item.type] += item.amount;
    if (key !== monthKey) continue;
    result[item.type] += item.amount; result[`${item.type}Count`]++;
    if (item.type === 'expense') result.categories.set(item.category, (result.categories.get(item.category) || 0) + item.amount);
  }
  return result;
}
const DAY_SHORT = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
export function summarizeByPeriod(data, mode = 'monthly', anchorDate = localDate(), weeklyAllowance = 0, dailyAllowance = 0) {
  const anchor = validDate(anchorDate) ? anchorDate : localDate();
  const baseDate = parseLocalDate(anchor);
  const monthKey = anchor.slice(0, 7);
  const week = getWeekRange(anchor);
  const weekSet = new Set(week.days);

  // Always compute overall balance and 6-month trend anchored at the selected month
  const baseSummary = summarize(data, baseDate);
  const hasCustomDaily = dailyAllowance > 0;
  const dailyTarget = hasCustomDaily ? dailyAllowance : (weeklyAllowance > 0 ? Math.round(weeklyAllowance / 7) : 0);

  let income = 0, expense = 0, incomeCount = 0, expenseCount = 0;
  const periodCategories = new Map();
  const periodItems = [];

  // Weekly buckets (Mon..Sun)
  const dailyBuckets = week.days.map((dateStr, idx) => ({
    date: dateStr,
    label: DAY_SHORT[idx],
    income: 0,
    expense: 0,
    count: 0
  }));
  const bucketMap = new Map(dailyBuckets.map(b => [b.date, b]));

  let biggestExpense = null;
  let totalWeeklyExpense = 0;
  let totalWeeklyIncome = 0;

  for (const item of data) {
    // Weekly audit stats
    if (weekSet.has(item.date)) {
      const bucket = bucketMap.get(item.date);
      if (bucket) {
        bucket[item.type] += item.amount;
        bucket.count++;
      }
      if (item.type === 'expense') {
        totalWeeklyExpense += item.amount;
        if (!biggestExpense || item.amount > biggestExpense.amount) {
          biggestExpense = item;
        }
      } else {
        totalWeeklyIncome += item.amount;
      }
    }

    const inPeriod = mode === 'daily'
      ? item.date === anchor
      : mode === 'weekly'
        ? weekSet.has(item.date)
        : item.date.slice(0, 7) === monthKey;

    if (!inPeriod) continue;
    periodItems.push(item);
    if (item.type === 'income') { income += item.amount; incomeCount++; }
    else {
      expense += item.amount;
      expenseCount++;
      periodCategories.set(item.category, (periodCategories.get(item.category) || 0) + item.amount);
    }
  }

  // Average & worst day for weekly mode
  const avgDailyExpense = Math.round(totalWeeklyExpense / 7);
  let worstDay = null;
  for (const b of dailyBuckets) {
    if (b.expense > 0 && (!worstDay || b.expense > worstDay.expense)) {
      worstDay = b;
    }
  }

  // Top draining category in the period
  let topCategory = null;
  for (const [category, amount] of periodCategories.entries()) {
    if (!topCategory || amount > topCategory.amount) {
      topCategory = { category, amount };
    }
  }

  // Compute remaining based on allowance when available
  const weeklyBudgetBase = weeklyAllowance > 0 ? weeklyAllowance : totalWeeklyIncome;
  const weeklyRemaining = weeklyBudgetBase - totalWeeklyExpense;

  const dailyRemaining = dailyTarget > 0 ? dailyTarget - expense : income - expense;

  return {
    mode,
    anchor,
    monthKey,
    week,
    balance: baseSummary.balance,
    months: baseSummary.months,
    income,
    expense,
    incomeCount,
    expenseCount,
    categories: mode === 'monthly' ? baseSummary.categories : periodCategories,
    periodItems,
    weeklyAllowance,
    dailyAllowance,
    hasCustomDaily,
    dailyTarget,
    dailyRemaining,
    weekly: {
      start: week.start,
      end: week.end,
      days: dailyBuckets,
      income: totalWeeklyIncome,
      expense: totalWeeklyExpense,
      budgetBase: weeklyBudgetBase,
      remaining: weeklyRemaining,
      avgDailyExpense,
      biggestExpense,
      worstDay,
      topCategory
    }
  };
}
