// ========== Personal Finance Tracker — App Logic ==========

const DATA_KEY = 'finance_tracker_data';
const CATEGORIES = ['Groceries','Dining','Transport','Shopping','Entertainment','Utilities','Health','Housing','Other'];

let chartMode = 'daily';
let barChart = null;
let pieChart = null;
let deleteTargetId = null;

// ========== Data ==========
function loadData() {
  return cachedData || loadLocalData();
}

function saveData(data) {
  data.last_updated = new Date().toISOString();
  // Save to localStorage as fallback
  localStorage.setItem(DATA_KEY, JSON.stringify(data));
  // Update in-memory cache
  cachedData = data;
  document.getElementById('lastUpdated').textContent = 'Updated: ' + new Date().toLocaleString();
}

// ========== Render All ==========
function renderAll() {
  const data = loadData();
  renderSummary(data);
  renderCharts(data);
  renderFilters(data);
  renderTable(data);
}

function renderSummary(data) {
  const txns = data.transactions;
  const total = txns.reduce((s, t) => s + t.total, 0);
  document.getElementById('statTotal').textContent = 'HK$' + total.toLocaleString('en-HK', { minimumFractionDigits: 2 });
  document.getElementById('statCount').textContent = txns.length;

  if (txns.length === 0) {
    document.getElementById('statAvg').textContent = 'HK$0.00';
    document.getElementById('statTopCat').textContent = '—';
    return;
  }

  const dates = txns.map(t => t.date).sort();
  const first = new Date(dates[0]);
  const last = new Date(dates[dates.length - 1]);
  const days = Math.max(1, Math.ceil((last - first) / 86400000) + 1);
  document.getElementById('statAvg').textContent = 'HK$' + (total / days).toLocaleString('en-HK', { minimumFractionDigits: 2 });

  const byCat = {};
  txns.forEach(t => {
    t.items.forEach(item => {
      byCat[item.category] = (byCat[item.category] || 0) + item.amount;
    });
  });
  const top = Object.entries(byCat).sort((a, b) => b[1] - a[1])[0];
  document.getElementById('statTopCat').textContent = top ? `${top[0]} (${((top[1]/total)*100).toFixed(0)}%)` : '—';
}

// ========== Filters ==========
function getFilteredTransactions(data) {
  let txns = [...data.transactions];
  const from = document.getElementById('filterFrom').value;
  const to = document.getElementById('filterTo').value;
  const cat = document.getElementById('filterCategory').value;
  const search = document.getElementById('filterSearch').value.toLowerCase().trim();

  if (from) txns = txns.filter(t => t.date >= from);
  if (to) txns = txns.filter(t => t.date <= to);
  if (cat) txns = txns.filter(t => t.items.some(i => i.category === cat));
  if (search) {
    txns = txns.filter(t =>
      t.store.toLowerCase().includes(search) ||
      t.items.some(i => i.name.toLowerCase().includes(search))
    );
  }
  return txns.sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
}

function renderFilters(data) {
  const sel = document.getElementById('filterCategory');
  const currentVal = sel.value;
  sel.innerHTML = '<option value="">All Categories</option>' +
    CATEGORIES.map(c => `<option value="${c}">${c}</option>`).join('');
  sel.value = currentVal;
}

function applyFilters() {
  const data = loadData();
  const filtered = getFilteredTransactions(data);
  renderCharts(data);
  renderTableRows(filtered);
}

function clearFilters() {
  document.getElementById('filterFrom').value = '';
  document.getElementById('filterTo').value = '';
  document.getElementById('filterCategory').value = '';
  document.getElementById('filterSearch').value = '';
  renderAll();
}

// ========== Charts ==========
function renderCharts(data) {
  const txns = getFilteredTransactions(data);
  renderBarChart(txns);
  renderPieChart(txns);
}

function renderBarChart(txns) {
  const ctx = document.getElementById('barChart').getContext('2d');
  let labels = [], values = [];

  if (chartMode === 'daily') {
    const byDay = {};
    txns.forEach(t => { byDay[t.date] = (byDay[t.date] || 0) + t.total; });
    labels = Object.keys(byDay).sort();
    values = labels.map(d => byDay[d]);
  } else {
    const byWeek = {};
    txns.forEach(t => {
      const d = new Date(t.date + 'T00:00:00');
      const dayOfWeek = d.getUTCDay();
      const monday = new Date(d);
      monday.setUTCDate(d.getUTCDate() - ((dayOfWeek + 6) % 7));
      const wk = monday.toISOString().slice(0, 10);
      byWeek[wk] = (byWeek[wk] || 0) + t.total;
    });
    labels = Object.keys(byWeek).sort();
    values = labels.map(w => byWeek[w]);
  }

  if (barChart) barChart.destroy();

  const isDaily = chartMode === 'daily';
  barChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [{
        label: isDaily ? 'Daily Spending (HKD)' : 'Weekly Spending (HKD)',
        data: values,
        fill: true,
        backgroundColor: 'rgba(79, 70, 229, 0.08)',
        borderColor: 'rgba(79, 70, 229, 1)',
        borderWidth: 2.5,
        tension: 0.4,
        pointBackgroundColor: '#4f46e5',
        pointBorderColor: '#fff',
        pointBorderWidth: 2,
        pointRadius: isDaily ? 5 : 6,
        pointHoverRadius: 8,
        pointHoverBackgroundColor: '#fff',
        pointHoverBorderColor: '#4f46e5',
        pointHoverBorderWidth: 3,
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        intersect: false,
        mode: 'index',
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#1e293b',
          titleFont: { size: 13 },
          bodyFont: { size: 14, weight: 'bold' },
          padding: 12,
          cornerRadius: 8,
          displayColors: false,
          callbacks: {
            label: ctx => ' 💰 HK$' + ctx.raw.toLocaleString('en-HK', { minimumFractionDigits: 2 })
          }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { font: { size: 11 }, color: '#94a3b8' }
        },
        y: {
          beginAtZero: true,
          grid: { color: '#f1f5f9' },
          ticks: { callback: v => 'HK$' + v.toLocaleString(), font: { size: 11 }, color: '#94a3b8' }
        }
      }
    }
  });
}

function renderPieChart(txns) {
  const ctx = document.getElementById('pieChart').getContext('2d');
  const byCat = {};
  txns.forEach(t => {
    t.items.forEach(item => {
      byCat[item.category] = (byCat[item.category] || 0) + item.amount;
    });
  });

  const entries = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
  const labels = entries.map(e => e[0]);
  const values = entries.map(e => e[1]);
  const bgColors = ['#4f46e5','#f59e0b','#3b82f6','#a855f7','#ec4899','#06b6d4','#ef4444','#10b981','#94a3b8'];

  if (pieChart) pieChart.destroy();

  pieChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: labels,
      datasets: [{
        data: values,
        backgroundColor: bgColors.slice(0, labels.length),
        borderWidth: 2,
        borderColor: '#fff',
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'bottom', labels: { padding: 16, usePointStyle: true, font: { size: 12 } } },
        tooltip: {
          callbacks: {
            label: ctx => {
              const total = values.reduce((s, v) => s + v, 0);
              const pct = ((ctx.raw / total) * 100).toFixed(1);
              return ` ${ctx.label}: HK$${ctx.raw.toLocaleString()} (${pct}%)`;
            }
          }
        }
      }
    }
  });
}

function switchChartMode(mode) {
  chartMode = mode;
  document.querySelectorAll('.toggle-btn').forEach(b => b.classList.remove('active'));
  event.target.classList.add('active');
  renderAll();
}

// ========== Table ==========
function renderTable(data) {
  const filtered = getFilteredTransactions(data);
  renderTableRows(filtered);
}

function renderTableRows(txns) {
  const empty = document.getElementById('emptyState');
  const container = document.getElementById('txTableContainer');
  const tbody = document.getElementById('txTableBody');

  if (txns.length === 0) {
    empty.style.display = 'block';
    container.style.display = 'none';
    return;
  }

  empty.style.display = 'none';
  container.style.display = 'block';

  tbody.innerHTML = txns.map(t => {
    const itemsHtml = t.items.map(i =>
      `<span class="tx-item-chip" title="${i.category}: HK$${i.amount.toFixed(2)}">${escHtml(i.name)}</span>`
    ).join(' ');
    const mainCat = [...t.items].sort((a, b) => b.amount - a.amount)[0]?.category || 'Other';

    return `
      <tr>
        <td style="white-space:nowrap;">${t.date}</td>
        <td><strong>${escHtml(t.store)}</strong></td>
        <td class="tx-items">${itemsHtml}</td>
        <td><span class="tx-cat-badge cat-${mainCat}">${mainCat}</span></td>
        <td class="tx-amount">HK$${t.total.toLocaleString('en-HK', { minimumFractionDigits: 2 })}</td>
        <td>${t.payment || '—'}</td>
        <td><button class="tx-delete" onclick="confirmDelete('${t.id}')" title="Delete">🗑️</button></td>
      </tr>`;
  }).join('');
}

// ========== Modals ==========
function openUploadModal() {
  document.getElementById('txDate').value = new Date().toISOString().slice(0, 10);
  document.getElementById('txStore').value = '';
  document.getElementById('txTotal').value = '';
  document.getElementById('txPayment').value = '';
  document.getElementById('txItems').value = '';
  document.getElementById('txNotes').value = '';
  document.getElementById('uploadModal').classList.add('active');
}
function closeUploadModal() { document.getElementById('uploadModal').classList.remove('active'); }

function openReceiptModal() {
  document.getElementById('rxDate').value = new Date().toISOString().slice(0, 10);
  document.getElementById('rxStore').value = '';
  document.getElementById('rxTotal').value = '';
  document.getElementById('rxPayment').value = '';
  document.getElementById('rxItems').value = '';
  document.getElementById('rxNotes').value = '';
  document.getElementById('receiptFile').value = '';
  document.getElementById('receiptPreview').innerHTML = '';
  document.getElementById('receiptModal').classList.add('active');
}
function closeReceiptModal() { document.getElementById('receiptModal').classList.remove('active'); }

function previewReceipt(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    document.getElementById('receiptPreview').innerHTML = `<img src="${ev.target.result}" alt="Receipt preview">`;
  };
  reader.readAsDataURL(file);
}

function confirmDelete(id) {
  deleteTargetId = id;
  const data = loadData();
  const txn = data.transactions.find(t => t.id === id);
  document.getElementById('deleteInfo').textContent =
    `Delete "${txn?.store || 'Unknown'}" — HK$${(txn?.total || 0).toFixed(2)}? This cannot be undone.`;
  document.getElementById('deleteModal').classList.add('active');
  document.getElementById('deleteConfirmBtn').onclick = executeDelete;
}
function closeDeleteModal() {
  document.getElementById('deleteModal').classList.remove('active');
  deleteTargetId = null;
}
function executeDelete() {
  if (!deleteTargetId) return;
  const data = loadData();
  data.transactions = data.transactions.filter(t => t.id !== deleteTargetId);
  saveData(data);
  closeDeleteModal();
  renderAll();
  showToast('Deleted', 'success');
}

// ========== Add Transaction ==========
function addTransaction() {
  const date = document.getElementById('txDate').value.trim();
  const store = document.getElementById('txStore').value.trim();
  const total = parseFloat(document.getElementById('txTotal').value);
  const payment = document.getElementById('txPayment').value;
  const notes = document.getElementById('txNotes').value.trim();
  const itemsRaw = document.getElementById('txItems').value.trim();

  if (!date) return showToast('Please enter a date', 'error');
  if (!store) return showToast('Please enter a store name', 'error');
  if (isNaN(total) || total <= 0) return showToast('Please enter a valid total', 'error');

  let items = [];
  if (itemsRaw) {
    items = itemsRaw.split('\n').filter(l => l.trim()).map(line => {
      const parts = line.split(',');
      if (parts.length >= 2) {
        return { name: parts[0].trim(), amount: parseFloat(parts[1].trim()) || 0 };
      }
      return { name: line.trim(), amount: 0 };
    });
  }

  const data = loadData();
  data.transactions.push({
    id: generateId(),
    date, store,
    items: items.length > 0 ? items.map(i => ({
      name: i.name,
      category: guessCategory(store, [i.name]),
      amount: i.amount
    })) : [{ name: store, category: guessCategory(store, []), amount: total }],
    total, payment, receipt_ref: '', notes
  });

  saveData(data);
  closeUploadModal();
  renderAll();
  showToast(`✅ ${store} — HK$${total.toFixed(2)}`, 'success');
}

function processReceipt() {
  const date = document.getElementById('rxDate').value.trim();
  const store = document.getElementById('rxStore').value.trim();
  const total = parseFloat(document.getElementById('rxTotal').value);
  const payment = document.getElementById('rxPayment').value;
  const notes = document.getElementById('rxNotes').value.trim();
  const itemsRaw = document.getElementById('rxItems').value.trim();
  const fileInput = document.getElementById('receiptFile');

  if (!date) return showToast('Please enter a date', 'error');
  if (!store) return showToast('Please enter a store name', 'error');
  if (isNaN(total) || total <= 0) return showToast('Please enter a valid total', 'error');

  let items = [];
  if (itemsRaw) {
    items = itemsRaw.split('\n').filter(l => l.trim()).map(line => {
      const parts = line.split(',');
      if (parts.length >= 2) {
        return { name: parts[0].trim(), amount: parseFloat(parts[1].trim()) || 0 };
      }
      return { name: line.trim(), amount: 0 };
    });
  }

  let receiptRef = '';
  if (fileInput.files.length > 0) receiptRef = 'receipts/' + fileInput.files[0].name;

  const data = loadData();
  data.transactions.push({
    id: generateId(),
    date, store,
    items: items.length > 0 ? items.map(i => ({
      name: i.name,
      category: guessCategory(store, [i.name]),
      amount: i.amount
    })) : [{ name: store, category: guessCategory(store, []), amount: total }],
    total, payment, receipt_ref: receiptRef, notes
  });

  saveData(data);
  closeReceiptModal();
  renderAll();
  showToast(`🧾 ${store} — HK$${total.toFixed(2)}`, 'success');
}

// ========== Helpers ==========
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function guessCategory(store, itemNames) {
  const combined = (store || '').toLowerCase() + ' ' + itemNames.join(' ').toLowerCase();
  const kw = {
    Groceries: ['supermarket','market','grocery','food','fruit','vegetable','meat','dairy','bread','rice','noodle','milk','egg','wellcome','parknshop','百佳','惠康','taste','fusion','aeon','一田','yatta','donki','citysuper'],
    Dining: ['restaurant','cafe','coffee','dining','bar','pizza','sushi','dim sum','pho','ramen','mcdonald','mcd','starbucks','茶餐廳','酒樓','快餐','deliveroo','foodpanda','keeta','大家樂','大快活','美心','譚仔','太興'],
    Transport: ['mtr','bus','taxi','uber','gogo','ferry','tram','octopus','transport','petrol','gas','parking','地鐵','巴士','的士','隧道'],
    Shopping: ['mall','shop','store','boutique','department','clothing','shoes','electronics','computer','phone','uniqlo','muji','ikea','log-on','h&m','zara','sogo','先施','優衣庫','無印良品'],
    Entertainment: ['cinema','movie','game','netflix','spotify','youtube','disney','ocean park','concert','ticket','book','hobby','sport','gym','fitness','戲院','電影'],
    Utilities: ['electric','water','gas','clp','hk electric','towngas','internet','broadband','mobile','電費','水費','煤氣','上網'],
    Health: ['pharmacy','medicine','doctor','clinic','hospital','dental','optical','mannings','watsons','萬寧','屈臣氏','藥','診所','醫生'],
    Housing: ['rent','mortgage','management fee','property','rental','housing','租金','管理費','樓','按揭'],
  };
  for (const [cat, kws] of Object.entries(kw)) {
    if (kws.some(k => combined.includes(k))) return cat;
  }
  return 'Other';
}

function escHtml(s) {
  const d = document.createElement('div');
  d.textContent = s;
  return d.innerHTML;
}

function showToast(msg, type) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = 'toast ' + type + ' show';
  clearTimeout(t._timeout);
  t._timeout = setTimeout(() => t.classList.remove('show'), 2500);
}

// ========== Server Data ==========
let cachedData = null;
let lastServerFetch = null;

async function fetchServerData() {
  try {
    const resp = await fetch('./data/transactions.json', { cache: 'no-cache' });
    if (!resp.ok) throw new Error('HTTP ' + resp.status);
    const json = await resp.json();
    if (json.transactions && json.transactions.length > 0) {
      lastServerFetch = Date.now();
      console.log(`🌐 Loaded ${json.transactions.length} transactions from server`);
      return json;
    }
  } catch (e) {
    console.log('🌐 Server data not available, using local:', e.message);
  }
  return null;
}

// Legacy local-only load
function loadLocalData() {
  try {
    const raw = localStorage.getItem(DATA_KEY);
    if (raw) {
      const d = JSON.parse(raw);
      d.transactions = d.transactions || [];
      return d;
    }
  } catch (e) { console.error('Data load error', e); }
  return { transactions: [], categories: CATEGORIES, last_updated: null };
}

// ========== Init ==========
async function initApp() {
  let data = await fetchServerData();

  if (!data) {
    data = loadLocalData();
    console.log('📦 Loaded from localStorage');
  }

  if (data.last_updated) {
    document.getElementById('lastUpdated').textContent = 'Updated: ' + new Date(data.last_updated).toLocaleString();
  }
  cachedData = data;
  renderAll();
  initModals();
}

document.addEventListener('DOMContentLoaded', initApp);

function initModals() {
  document.querySelectorAll('.modal-overlay').forEach(ov => {
    ov.addEventListener('click', e => {
      if (e.target === ov) {
        ov.classList.remove('active');
      }
    });
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-overlay.active').forEach(m => m.classList.remove('active'));
    }
  });
}