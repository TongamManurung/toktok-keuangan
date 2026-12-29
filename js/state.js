export const LIMITS = Object.freeze({ amount: 999999999999, records: 20000, bytes: 5000000, page: 50, note: 150 });
// Keep original category values so legacy transactions and backups remain compatible.
export const CATEGORIES = Object.freeze({
  expense: Object.freeze(['Makanan & minuman', 'Belanja', 'Transportasi', 'Tagihan', 'Hiburan', 'Kesehatan', 'Lainnya']),
  income: Object.freeze(['Gaji', 'Freelance', 'Investasi', 'Lainnya'])
});
const ALL_CATEGORIES = new Set([...CATEGORIES.expense, ...CATEGORIES.income]);
const ALLOWED_APPS = new Set(['arus', 'toktok']);

export const localDate = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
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
    data: Object.freeze(data)
  });
}
export const emptyDocument = () => validateDocument({ app: 'toktok', version: 2, data: [], demo: false, budgets: {}, profile: { name: 'My account', email: '' } });
export function createStore(document) {
  let state = Object.freeze({
    document: validateDocument(document),
    query: '',
    filter: 'all',
    categoryFilter: 'all',
    monthFilter: 'all',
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
    profile(profile) { commit({ ...state.document, profile }); },
    replace: commit,
    clearDemo() { commit({ ...state.document, data: [], budgets: {}, demo: false }); },
    clear() { commit(emptyDocument()); },
    query(value) { emit({ query: String(value).slice(0, 80), page: 1 }); },
    filter(value) { if (['all', 'income', 'expense'].includes(value)) emit({ filter: value, page: 1 }); },
    categoryFilter(value) { if (value === 'all' || ALL_CATEGORIES.has(value)) emit({ categoryFilter: value, page: 1 }); },
    monthFilter(value) { if (value === 'all' || validMonth(value)) emit({ monthFilter: value, page: 1 }); },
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
