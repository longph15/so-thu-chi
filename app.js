const STORAGE_KEY = 'quick_expense_tx_v1';
const SOURCES_KEY = 'quick_expense_sources_v1';
const LAST_SOURCE_KEY = 'quick_expense_last_source_v1';

const DEFAULT_SOURCES = [
  { id: 'cash', name: 'Cash' },
  { id: 'vcb', name: 'VCB' },
  { id: 'bidv', name: 'BIDV' },
  { id: 'sacombank', name: 'Sacombank' },
  { id: 'tcb', name: 'Techcombank' },
  { id: 'momo', name: 'MoMo' },
  { id: 'zalopay', name: 'ZaloPay' }
];

const CATEGORIES = {
  expense: [
    { id: 'food', name: 'Food', icon: '🍜' },
    { id: 'coffee', name: 'Coffee', icon: '☕' },
    { id: 'transport', name: 'Transport', icon: '🛵' },
    { id: 'shopping', name: 'Shopping', icon: '🛒' },
    { id: 'bills', name: 'Bills', icon: '🧾' },
    { id: 'fun', name: 'Fun', icon: '🎮' },
    { id: 'health', name: 'Health', icon: '💊' },
    { id: 'other', name: 'Other', icon: '📦' }
  ],
  income: [
    { id: 'salary', name: 'Salary', icon: '💰' },
    { id: 'bonus', name: 'Bonus', icon: '🎁' },
    { id: 'freelance', name: 'Freelance', icon: '💼' },
    { id: 'invest', name: 'Invest', icon: '📈' },
    { id: 'gift', name: 'Gift', icon: '🧧' },
    { id: 'refund', name: 'Refund', icon: '↩️' },
    { id: 'sale', name: 'Sale', icon: '🏷️' },
    { id: 'other_in', name: 'Other', icon: '📦' }
  ]
};

function getTodayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function normalizeTxDate(tx) {
  if (tx.date && /^\d{4}-\d{2}-\d{2}$/.test(tx.date)) return tx.date;
  if (tx.createdAt) {
    const d = new Date(tx.createdAt);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
  return getTodayISO();
}

function loadSources() {
  try {
    const raw = localStorage.getItem(SOURCES_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (Array.isArray(parsed) && parsed.length >= 2) {
      return parsed.map(s => (s.id === 'cash' && s.name === 'Tiền mặt' ? { ...s, name: 'Cash' } : s));
    }
    return [...DEFAULT_SOURCES];
  } catch {
    return [...DEFAULT_SOURCES];
  }
}

function loadTransactions() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.map(tx => ({ ...tx, date: normalizeTxDate(tx) }));
  } catch {
    return [];
  }
}

const sourcesList = loadSources();
const savedLastSource = localStorage.getItem(LAST_SOURCE_KEY);
const initialSourceId = sourcesList.some(s => s.id === savedLastSource)
  ? savedLastSource
  : sourcesList[0].id;

const state = {
  type: 'expense',
  amountStr: '',
  categoryId: 'food',
  sources: sourcesList,
  sourceId: initialSourceId,
  fromSourceId: initialSourceId,
  toSourceId: sourcesList.find(s => s.id !== initialSourceId)?.id || sourcesList[0].id,
  transactions: loadTransactions(),
  historyFilter: 'all',
  historySourceFilter: 'all',
  searchQuery: '',
  statDate: new Date(),
  undoAction: null,
  toastTimer: null
};

const els = {
  todayNet: document.getElementById('todayNet'),
  tabBtns: document.querySelectorAll('.tab-btn'),
  views: {
    quick: document.getElementById('view-quick'),
    history: document.getElementById('view-history'),
    stats: document.getElementById('view-stats')
  },
  btnTypeExpense: document.getElementById('btnTypeExpense'),
  btnTypeIncome: document.getElementById('btnTypeIncome'),
  btnTypeTransfer: document.getElementById('btnTypeTransfer'),
  txDateInput: document.getElementById('txDateInput'),
  amountSign: document.getElementById('amountSign'),
  amountDisplay: document.getElementById('amountDisplay'),
  quickAmounts: document.getElementById('quickAmounts'),
  sourceStripWrap: document.getElementById('sourceStripWrap'),
  sourceStrip: document.getElementById('sourceStrip'),
  categoryStrip: document.getElementById('categoryStrip'),
  transferPanel: document.getElementById('transferPanel'),
  fromSourceSelect: document.getElementById('fromSourceSelect'),
  toSourceSelect: document.getElementById('toSourceSelect'),
  swapSourceBtn: document.getElementById('swapSourceBtn'),
  noteInput: document.getElementById('noteInput'),
  clearNoteBtn: document.getElementById('clearNoteBtn'),
  numpad: document.getElementById('numpad'),
  saveBtn: document.getElementById('saveBtn'),
  searchInput: document.getElementById('searchInput'),
  historySourceFilter: document.getElementById('historySourceFilter'),
  filterPills: document.querySelectorAll('.filter-pill'),
  historyList: document.getElementById('historyList'),
  monthTitle: document.getElementById('monthTitle'),
  prevMonthBtn: document.getElementById('prevMonthBtn'),
  nextMonthBtn: document.getElementById('nextMonthBtn'),
  statIncome: document.getElementById('statIncome'),
  statExpense: document.getElementById('statExpense'),
  statBalance: document.getElementById('statBalance'),
  totalAssetsLabel: document.getElementById('totalAssetsLabel'),
  sourceBalancesList: document.getElementById('sourceBalancesList'),
  addSourceForm: document.getElementById('addSourceForm'),
  newSourceInput: document.getElementById('newSourceInput'),
  categoryBreakdown: document.getElementById('categoryBreakdown'),
  exportCsvBtn: document.getElementById('exportCsvBtn'),
  exportJsonBtn: document.getElementById('exportJsonBtn'),
  importJsonInput: document.getElementById('importJsonInput'),
  toast: document.getElementById('toast'),
  toastMsg: document.getElementById('toastMsg'),
  toastUndoBtn: document.getElementById('toastUndoBtn')
};

function saveTransactions() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.transactions));
}

function saveSources() {
  localStorage.setItem(SOURCES_KEY, JSON.stringify(state.sources));
}

function formatNumber(num) {
  return new Intl.NumberFormat('en-US').format(num);
}

function formatCompact(num) {
  const abs = Math.abs(num);
  const sign = num < 0 ? '−' : num > 0 ? '+' : '';
  if (abs >= 1_000_000) {
    return `${sign}${(abs / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (abs >= 1_000) {
    return `${sign}${formatNumber(Math.round(abs / 1_000))}k`;
  }
  return `${sign}${formatNumber(abs)} đ`;
}

function vibrate(ms = 10) {
  if (navigator.vibrate) navigator.vibrate(ms);
}

function getCategory(type, id) {
  const list = CATEGORIES[type] || CATEGORIES.expense;
  return list.find(c => c.id === id) || list[0];
}

function getSourceName(id) {
  return state.sources.find(s => s.id === id)?.name || 'Cash';
}

function escapeHtml(str) {
  return str.replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

// Type, Sources & Categories
function setType(type) {
  state.type = type;
  if (type !== 'transfer') {
    state.categoryId = CATEGORIES[type][0].id;
  }

  els.btnTypeExpense.classList.toggle('active', type === 'expense');
  els.btnTypeIncome.classList.toggle('active', type === 'income');
  els.btnTypeTransfer.classList.toggle('active', type === 'transfer');

  els.amountSign.textContent = type === 'expense' ? '−' : type === 'income' ? '+' : '⇄';

  const isTransfer = type === 'transfer';
  els.sourceStripWrap.classList.toggle('hidden', isTransfer);
  els.categoryStrip.classList.toggle('hidden', isTransfer);
  els.transferPanel.classList.toggle('hidden', !isTransfer);

  els.noteInput.placeholder = isTransfer
    ? 'Transfer details (e.g. Top up wallet, Withdraw...)'
    : 'Quick note (optional)...';

  if (!isTransfer) renderCategories();
  updateAmountUI();
}

function renderSourcesUI() {
  els.sourceStrip.innerHTML = state.sources
    .map(
      s => `<button class="source-chip ${s.id === state.sourceId ? 'active' : ''}" data-source="${s.id}" type="button">${escapeHtml(s.name)}</button>`
    )
    .join('');

  const optionsHtml = state.sources
    .map(s => `<option value="${s.id}">${escapeHtml(s.name)}</option>`)
    .join('');

  els.fromSourceSelect.innerHTML = optionsHtml;
  els.toSourceSelect.innerHTML = optionsHtml;
  els.fromSourceSelect.value = state.fromSourceId;
  els.toSourceSelect.value = state.toSourceId;

  els.historySourceFilter.innerHTML =
    '<option value="all">All sources</option>' + optionsHtml;
  els.historySourceFilter.value = state.historySourceFilter;
}

function renderCategories() {
  const list = CATEGORIES[state.type] || CATEGORIES.expense;
  els.categoryStrip.innerHTML = list
    .map(
      c => `
      <button class="cat-chip ${c.id === state.categoryId ? 'active' : ''}" data-cat="${c.id}" type="button">
        <span class="cat-icon">${c.icon}</span>
        <span>${c.name}</span>
      </button>`
    )
    .join('');
}

function updateAmountUI() {
  const val = Number(state.amountStr || '0');
  els.amountDisplay.textContent = formatNumber(val);
  const invalidTransfer = state.type === 'transfer' && state.fromSourceId === state.toSourceId;
  els.saveBtn.disabled = val <= 0 || invalidTransfer;
}

function appendDigit(key) {
  vibrate(8);
  if (key === 'del') {
    state.amountStr = state.amountStr.slice(0, -1);
  } else if (key === '000') {
    if (!state.amountStr) return;
    if (state.amountStr.length + 3 <= 11) {
      state.amountStr += '000';
    }
  } else {
    if (state.amountStr === '0') state.amountStr = '';
    if (state.amountStr.length < 11) {
      state.amountStr += key;
    }
  }
  updateAmountUI();
}

function saveCurrentTransaction() {
  const amount = Number(state.amountStr);
  if (!amount || amount <= 0) return;

  const date = els.txDateInput.value || getTodayISO();
  const note = els.noteInput.value.trim();
  const id = crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

  let tx;
  let toastLabel;

  if (state.type === 'transfer') {
    if (state.fromSourceId === state.toSourceId) {
      showToast('Select 2 different sources');
      return;
    }
    tx = {
      id,
      type: 'transfer',
      amount,
      fromSourceId: state.fromSourceId,
      toSourceId: state.toSourceId,
      note,
      date
    };
    toastLabel = `Transferred ${getSourceName(state.fromSourceId)} → ${getSourceName(state.toSourceId)} (${formatNumber(amount)} đ)`;
  } else {
    const cat = getCategory(state.type, state.categoryId);
    tx = {
      id,
      type: state.type,
      amount,
      categoryId: cat.id,
      sourceId: state.sourceId,
      note,
      date
    };
    localStorage.setItem(LAST_SOURCE_KEY, state.sourceId);
    toastLabel = `Saved ${getSourceName(state.sourceId)} · ${formatNumber(amount)} đ`;
  }

  state.transactions.unshift(tx);
  saveTransactions();
  vibrate(18);

  state.amountStr = '';
  els.noteInput.value = '';
  els.clearNoteBtn.classList.add('hidden');
  updateAmountUI();
  updateTodayPill();

  showToast(toastLabel, () => {
    state.transactions = state.transactions.filter(item => item.id !== tx.id);
    saveTransactions();
    updateTodayPill();
    renderHistory();
    renderStats();
  });
}

function updateTodayPill() {
  const today = getTodayISO();
  let net = 0;
  for (const tx of state.transactions) {
    if (tx.date === today) {
      if (tx.type === 'income') net += tx.amount;
      else if (tx.type === 'expense') net -= tx.amount;
    }
  }
  els.todayNet.textContent = formatCompact(net);
}

// History View
function formatDateLabel(dateStr) {
  const today = getTodayISO();
  const yd = new Date();
  yd.setDate(yd.getDate() - 1);
  const yesterday = `${yd.getFullYear()}-${String(yd.getMonth() + 1).padStart(2, '0')}-${String(yd.getDate()).padStart(2, '0')}`;

  if (dateStr === today) return 'Today';
  if (dateStr === yesterday) return 'Yesterday';

  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
}

function renderHistory() {
  const q = state.searchQuery.toLowerCase();
  const srcFilter = state.historySourceFilter;

  const filtered = state.transactions
    .filter(tx => {
      if (state.historyFilter !== 'all' && tx.type !== state.historyFilter) return false;
      if (srcFilter !== 'all') {
        if (tx.type === 'transfer') {
          if (tx.fromSourceId !== srcFilter && tx.toSourceId !== srcFilter) return false;
        } else if ((tx.sourceId || 'cash') !== srcFilter) {
          return false;
        }
      }
      if (!q) return true;
      const noteMatch = tx.note && tx.note.toLowerCase().includes(q);
      const amtMatch = String(tx.amount).includes(q);
      if (tx.type === 'transfer') {
        const fromName = getSourceName(tx.fromSourceId).toLowerCase();
        const toName = getSourceName(tx.toSourceId).toLowerCase();
        return noteMatch || amtMatch || fromName.includes(q) || toName.includes(q) || 'transfer'.includes(q);
      }
      const cat = getCategory(tx.type, tx.categoryId);
      const srcName = getSourceName(tx.sourceId || 'cash').toLowerCase();
      return cat.name.toLowerCase().includes(q) || srcName.includes(q) || noteMatch || amtMatch;
    })
    .sort((a, b) => b.date.localeCompare(a.date));

  if (filtered.length === 0) {
    els.historyList.innerHTML = '<div class="empty-state">No matching transactions.</div>';
    return;
  }

  const groups = new Map();
  for (const tx of filtered) {
    if (!groups.has(tx.date)) {
      groups.set(tx.date, { label: formatDateLabel(tx.date), items: [], net: 0 });
    }
    const g = groups.get(tx.date);
    g.items.push(tx);
    if (tx.type === 'income') g.net += tx.amount;
    else if (tx.type === 'expense') g.net -= tx.amount;
  }

  let html = '';
  for (const [, group] of groups) {
    html += `
      <div>
        <div class="day-group-header">
          <span>${group.label}</span>
          <span>${formatCompact(group.net)}</span>
        </div>
        <div style="display:flex;flex-direction:column;gap:7px;">
          ${group.items
            .map(tx => {
              if (tx.type === 'transfer') {
                const route = `${escapeHtml(getSourceName(tx.fromSourceId))} → ${escapeHtml(getSourceName(tx.toSourceId))}`;
                return `
                  <div class="tx-item">
                    <div class="tx-icon">⇄</div>
                    <div class="tx-info">
                      <div class="tx-cat">${route}</div>
                      <div class="tx-meta">Transfer${tx.note ? ' · ' + escapeHtml(tx.note) : ''}</div>
                    </div>
                    <div class="tx-right">
                      <span class="tx-amt transfer">${formatNumber(tx.amount)} đ</span>
                      <button class="tx-del" data-del-id="${tx.id}" title="Delete" type="button">✕</button>
                    </div>
                  </div>`;
              }

              const cat = getCategory(tx.type, tx.categoryId);
              const srcName = escapeHtml(getSourceName(tx.sourceId || 'cash'));
              const sign = tx.type === 'expense' ? '−' : '+';
              return `
                <div class="tx-item">
                  <div class="tx-icon">${cat.icon}</div>
                  <div class="tx-info">
                    <div class="tx-cat">${cat.name}</div>
                    <div class="tx-meta">${srcName}${tx.note ? ' · ' + escapeHtml(tx.note) : ''}</div>
                  </div>
                  <div class="tx-right">
                    <span class="tx-amt ${tx.type}">${sign}${formatNumber(tx.amount)} đ</span>
                    <button class="tx-del" data-del-id="${tx.id}" title="Delete" type="button">✕</button>
                  </div>
                </div>`;
            })
            .join('')}
        </div>
      </div>`;
  }
  els.historyList.innerHTML = html;
}

// Stats View
function renderStats() {
  const year = state.statDate.getFullYear();
  const month = state.statDate.getMonth();
  const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;
  els.monthTitle.textContent = state.statDate.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });

  let totalIn = 0;
  let totalOut = 0;
  const byCat = new Map();
  const balances = new Map(state.sources.map(s => [s.id, 0]));

  for (const tx of state.transactions) {
    if (tx.type === 'income') {
      const sid = tx.sourceId || 'cash';
      balances.set(sid, (balances.get(sid) || 0) + tx.amount);
    } else if (tx.type === 'expense') {
      const sid = tx.sourceId || 'cash';
      balances.set(sid, (balances.get(sid) || 0) - tx.amount);
    } else if (tx.type === 'transfer') {
      balances.set(tx.fromSourceId, (balances.get(tx.fromSourceId) || 0) - tx.amount);
      balances.set(tx.toSourceId, (balances.get(tx.toSourceId) || 0) + tx.amount);
    }

    if (!tx.date.startsWith(monthPrefix)) continue;
    if (tx.type === 'income') {
      totalIn += tx.amount;
    } else if (tx.type === 'expense') {
      totalOut += tx.amount;
      byCat.set(tx.categoryId, (byCat.get(tx.categoryId) || 0) + tx.amount);
    }
  }

  els.statIncome.textContent = `${formatNumber(totalIn)} đ`;
  els.statExpense.textContent = `${formatNumber(totalOut)} đ`;
  const balance = totalIn - totalOut;
  els.statBalance.textContent = `${balance < 0 ? '−' : ''}${formatNumber(Math.abs(balance))} đ`;

  let totalAssets = 0;
  els.sourceBalancesList.innerHTML = state.sources
    .map(s => {
      const bal = balances.get(s.id) || 0;
      totalAssets += bal;
      const formatted = `${bal < 0 ? '−' : ''}${formatNumber(Math.abs(bal))} đ`;
      return `
        <div class="source-bal-row">
          <span>${escapeHtml(s.name)}</span>
          <span class="source-bal-amt">${formatted}</span>
        </div>`;
    })
    .join('');
  els.totalAssetsLabel.textContent = `${totalAssets < 0 ? '−' : ''}${formatNumber(Math.abs(totalAssets))} đ`;

  if (byCat.size === 0) {
    els.categoryBreakdown.innerHTML = '<div class="empty-state" style="padding:14px 0;">No expenses this month.</div>';
    return;
  }

  const sorted = [...byCat.entries()].sort((a, b) => b[1] - a[1]);
  els.categoryBreakdown.innerHTML = sorted
    .map(([catId, amt]) => {
      const cat = getCategory('expense', catId);
      const pct = Math.round((amt / totalOut) * 100);
      return `
        <div class="bar-item">
          <div class="bar-top">
            <span>${cat.icon} ${cat.name}</span>
            <span>${formatNumber(amt)} đ (${pct}%)</span>
          </div>
          <div class="bar-track">
            <div class="bar-fill" style="width:${pct}%"></div>
          </div>
        </div>`;
    })
    .join('');
}

// Toast
function showToast(msg, undoFn = null) {
  clearTimeout(state.toastTimer);
  state.undoAction = undoFn;
  els.toastMsg.textContent = msg;
  els.toastUndoBtn.classList.toggle('hidden', !undoFn);
  els.toast.classList.remove('hidden');

  state.toastTimer = setTimeout(() => {
    els.toast.classList.add('hidden');
    state.undoAction = null;
  }, 4000);
}

// Export / Import
function downloadFile(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function exportCSV() {
  const header = 'Date,Type,Category,Source,Amount (VND),Note\n';
  const rows = state.transactions
    .map(tx => {
      const typeLabel = tx.type === 'expense' ? 'Expense' : tx.type === 'income' ? 'Income' : 'Transfer';
      const cat = tx.type === 'transfer' ? 'Transfer' : getCategory(tx.type, tx.categoryId).name;
      const src =
        tx.type === 'transfer'
          ? `${getSourceName(tx.fromSourceId)} -> ${getSourceName(tx.toSourceId)}`
          : getSourceName(tx.sourceId || 'cash');
      const note = `"${(tx.note || '').replace(/"/g, '""')}"`;
      return `"${tx.date}","${typeLabel}","${cat}","${src}",${tx.amount},${note}`;
    })
    .join('\n');
  downloadFile(`ledger-${getTodayISO()}.csv`, '\uFEFF' + header + rows, 'text/csv;charset=utf-8;');
  showToast('Exported CSV');
}

function exportJSON() {
  downloadFile(
    `ledger-backup-${getTodayISO()}.json`,
    JSON.stringify({ transactions: state.transactions, sources: state.sources }, null, 2),
    'application/json'
  );
  showToast('Downloaded JSON backup');
}

// URL Shortcuts (?type=income|expense|transfer&amount=50000&note=...)
function applyUrlParams() {
  const params = new URLSearchParams(window.location.search);
  const type = params.get('type');
  if (type === 'income' || type === 'expense' || type === 'transfer') {
    setType(type);
  }
  const amt = params.get('amount');
  if (amt && /^\d+$/.test(amt)) {
    state.amountStr = amt.slice(0, 11);
    updateAmountUI();
  }
  const note = params.get('note');
  if (note) {
    els.noteInput.value = note.slice(0, 80);
    els.clearNoteBtn.classList.remove('hidden');
  }
}

// Event Listeners
els.tabBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    const target = btn.dataset.tab;
    els.tabBtns.forEach(b => {
      b.classList.toggle('active', b === btn);
      b.setAttribute('aria-selected', String(b === btn));
    });
    Object.entries(els.views).forEach(([k, el]) => {
      el.classList.toggle('active', k === target);
    });
    if (target === 'history') renderHistory();
    if (target === 'stats') renderStats();
  });
});

els.btnTypeExpense.addEventListener('click', () => setType('expense'));
els.btnTypeIncome.addEventListener('click', () => setType('income'));
els.btnTypeTransfer.addEventListener('click', () => setType('transfer'));

els.quickAmounts.addEventListener('click', e => {
  const btn = e.target.closest('.chip-amt');
  if (!btn) return;
  vibrate(10);
  state.amountStr = btn.dataset.val;
  updateAmountUI();
});

els.sourceStrip.addEventListener('click', e => {
  const btn = e.target.closest('.source-chip');
  if (!btn) return;
  vibrate(8);
  state.sourceId = btn.dataset.source;
  renderSourcesUI();
});

els.fromSourceSelect.addEventListener('change', e => {
  state.fromSourceId = e.target.value;
  if (state.fromSourceId === state.toSourceId) {
    const other = state.sources.find(s => s.id !== state.fromSourceId);
    if (other) {
      state.toSourceId = other.id;
      els.toSourceSelect.value = other.id;
    }
  }
  updateAmountUI();
});

els.toSourceSelect.addEventListener('change', e => {
  state.toSourceId = e.target.value;
  updateAmountUI();
});

els.swapSourceBtn.addEventListener('click', () => {
  vibrate(8);
  const tmp = state.fromSourceId;
  state.fromSourceId = state.toSourceId;
  state.toSourceId = tmp;
  els.fromSourceSelect.value = state.fromSourceId;
  els.toSourceSelect.value = state.toSourceId;
  updateAmountUI();
});

els.categoryStrip.addEventListener('click', e => {
  const btn = e.target.closest('.cat-chip');
  if (!btn) return;
  vibrate(8);
  state.categoryId = btn.dataset.cat;
  renderCategories();
});

els.noteInput.addEventListener('input', () => {
  els.clearNoteBtn.classList.toggle('hidden', !els.noteInput.value);
});

els.clearNoteBtn.addEventListener('click', () => {
  els.noteInput.value = '';
  els.clearNoteBtn.classList.add('hidden');
  els.noteInput.focus();
});

els.numpad.addEventListener('click', e => {
  const btn = e.target.closest('.num-key');
  if (!btn) return;
  appendDigit(btn.dataset.key);
});

els.saveBtn.addEventListener('click', saveCurrentTransaction);

els.toastUndoBtn.addEventListener('click', () => {
  if (state.undoAction) {
    state.undoAction();
    state.undoAction = null;
  }
  els.toast.classList.add('hidden');
});

els.searchInput.addEventListener('input', e => {
  state.searchQuery = e.target.value;
  renderHistory();
});

els.historySourceFilter.addEventListener('change', e => {
  state.historySourceFilter = e.target.value;
  renderHistory();
});

els.filterPills.forEach(pill => {
  pill.addEventListener('click', () => {
    state.historyFilter = pill.dataset.filter;
    els.filterPills.forEach(p => p.classList.toggle('active', p === pill));
    renderHistory();
  });
});

els.historyList.addEventListener('click', e => {
  const delBtn = e.target.closest('[data-del-id]');
  if (!delBtn) return;
  const id = delBtn.dataset.delId;
  const idx = state.transactions.findIndex(tx => tx.id === id);
  if (idx === -1) return;
  const [removed] = state.transactions.splice(idx, 1);
  saveTransactions();
  updateTodayPill();
  renderHistory();
  showToast('Deleted transaction', () => {
    state.transactions.splice(idx, 0, removed);
    saveTransactions();
    updateTodayPill();
    renderHistory();
  });
});

els.prevMonthBtn.addEventListener('click', () => {
  state.statDate.setMonth(state.statDate.getMonth() - 1);
  renderStats();
});

els.nextMonthBtn.addEventListener('click', () => {
  state.statDate.setMonth(state.statDate.getMonth() + 1);
  renderStats();
});

els.addSourceForm.addEventListener('submit', e => {
  e.preventDefault();
  const name = els.newSourceInput.value.trim();
  if (!name) return;
  const id = 'src_' + Date.now().toString(36);
  state.sources.push({ id, name });
  saveSources();
  els.newSourceInput.value = '';
  renderSourcesUI();
  renderStats();
  showToast(`Added source "${name}"`);
});

els.exportCsvBtn.addEventListener('click', exportCSV);
els.exportJsonBtn.addEventListener('click', exportJSON);

els.importJsonInput.addEventListener('change', async e => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const text = await file.text();
    const data = JSON.parse(text);
    const txs = Array.isArray(data) ? data : data.transactions;
    if (!Array.isArray(txs)) throw new Error('Invalid format');
    if (Array.isArray(data.sources) && data.sources.length >= 2) {
      state.sources = data.sources;
      saveSources();
      renderSourcesUI();
    }
    state.transactions = txs.map(tx => ({ ...tx, date: normalizeTxDate(tx) }));
    saveTransactions();
    updateTodayPill();
    renderStats();
    showToast(`Restored ${txs.length} transactions`);
  } catch {
    showToast('Invalid JSON file');
  } finally {
    e.target.value = '';
  }
});

// Physical keyboard support
document.addEventListener('keydown', e => {
  const active = document.activeElement;
  if (active === els.noteInput || active === els.searchInput || active === els.newSourceInput) {
    if (e.key === 'Enter' && active === els.noteInput) {
      els.noteInput.blur();
      saveCurrentTransaction();
    }
    return;
  }
  if (/^[0-9]$/.test(e.key)) appendDigit(e.key);
  else if (e.key === 'Backspace') appendDigit('del');
  else if (e.key === 'Enter') saveCurrentTransaction();
});

// Service Worker
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

// Init
els.txDateInput.value = getTodayISO();
renderSourcesUI();
setType('expense');
updateAmountUI();
updateTodayPill();
applyUrlParams();
