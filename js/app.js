const KEY = 'ration_v6_state';
const MONTHS = { '2026-11': 'نومبر 2026', '2026-12': 'دسمبر 2026', '2027-01': 'جنوری 2027', '2027-02': 'فروری 2027' };
let selectedUnit = 'kg';
let toastTimer = null;

const SEED = {
  budget: 25000,
  activeMonth: '2027-01',
  items: [
    { id: 1, name: 'آٹا', qty: 10, unit: 'kg', rate: 135, used: 8.5, status: 'ملا', pinned: true },
    { id: 2, name: 'چینی', qty: 5, unit: 'kg', rate: null, used: 1, status: 'پینڈنگ', pinned: false },
    { id: 3, name: 'کوکنگ آئل', qty: 5, unit: 'L', rate: 540, used: 4.5, status: 'نہیں ملا', pinned: true }
  ],
  priceBook: {
    'آٹا': { '2026-12': 125, '2027-01': 135 },
    'کوکنگ آئل': { '2026-12': 520, '2027-01': 540 }
  },
  savedLists: []
};

let state = loadState();
const pkr = n => 'PKR ' + Number(n || 0).toLocaleString();

function notify(msg) {
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 1800);
}

function loadState() {
  try { return JSON.parse(localStorage.getItem(KEY)) || structuredClone(SEED); }
  catch { return structuredClone(SEED); }
}
function saveState() { localStorage.setItem(KEY, JSON.stringify(state)); render(); }

function go(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.toggle('active', p.id === 'page-' + page));
  document.querySelectorAll('[data-page]').forEach(b => b.classList.toggle('active', b.dataset.page === page));
}

function pickUnit(u) {
  selectedUnit = u;
  document.querySelectorAll('.chip-btn').forEach(b => b.classList.toggle('active', b.dataset.u === u));
}

function statusMeta(st) {
  if (st === 'ملا') return { row: 'row-done', btn: 'st-done' };
  if (st === 'نہیں ملا') return { row: 'row-miss', btn: 'st-miss' };
  if (st === 'ہائی لائٹ') return { row: 'row-hi', btn: 'st-hi' };
  return { row: 'row-pend', btn: 'st-pend' };
}

function addItem() {
  const name = fName.value.trim();
  const qty = Number(fQty.value || 1);
  const raw = fRate.value.trim();
  const rate = raw === '' ? null : Number(raw);
  if (!name) return notify('آئٹم کا نام لکھیں');
  state.items.push({ id: Date.now(), name, qty, unit: selectedUnit, rate, used: 0, status: 'پینڈنگ', pinned: false });
  if (rate !== null && !Number.isNaN(rate)) {
    state.priceBook[name] = state.priceBook[name] || {};
    state.priceBook[name][state.activeMonth] = rate;
  }
  fName.value = fQty.value = fRate.value = '';
  saveState();
  notify('شامل ہو گیا');
}

function setInlineRate(id, val) {
  const item = state.items.find(i => i.id === id);
  if (!item) return;
  const trimmed = String(val).trim();
  item.rate = trimmed === '' ? null : Number(trimmed);
  if (item.rate !== null && !Number.isNaN(item.rate)) {
    state.priceBook[item.name] = state.priceBook[item.name] || {};
    state.priceBook[item.name][state.activeMonth] = item.rate;
  }
  saveState();
  notify('ریٹ اپ ڈیٹ');
}

function addLowToList(name, unit) {
  const exists = state.items.some(i => i.name === name && i.status === 'پینڈنگ');
  if (exists) return notify('پہلے سے لسٹ میں ہے');
  state.items.push({ id: Date.now(), name, qty: 2, unit, rate: null, used: 0, status: 'پینڈنگ', pinned: true });
  saveState();
  notify(`${name} لسٹ میں شامل`);
}

function saveCurrentList() {
  const month = listMonth.value;
  state.activeMonth = month;
  const title = listTitle.value.trim() || `${MONTHS[month]} راشن`;
  state.savedLists.unshift({
    id: Date.now(), month, title,
    items: state.items.map(i => ({ name: i.name, qty: i.qty, unit: i.unit, rate: i.rate, status: i.status }))
  });
  listTitle.value = '';
  saveState();
  notify('لسٹ محفوظ ہو گئی');
}

function loadSavedList(id) {
  const found = state.savedLists.find(l => l.id === id);
  if (!found) return;
  state.activeMonth = found.month;
  state.items = found.items.map((x, idx) => ({ id: Date.now() + idx, name: x.name, qty: x.qty, unit: x.unit, rate: x.rate, used: 0, status: x.status || 'پینڈنگ', pinned: false }));
  saveState();
  go('lists');
  notify('لسٹ کھل گئی');
}

function togglePin(id) { const x = state.items.find(i => i.id === id); if (x) { x.pinned = !x.pinned; saveState(); } }
function cycleStatus(id) {
  const seq = ['پینڈنگ', 'ملا', 'نہیں ملا', 'ہائی لائٹ'];
  const x = state.items.find(i => i.id === id);
  if (x) { x.status = seq[(seq.indexOf(x.status) + 1) % seq.length]; saveState(); }
}
function removeItem(id) { state.items = state.items.filter(i => i.id !== id); saveState(); }
function adjUsed(id, d) {
  const x = state.items.find(i => i.id === id);
  if (!x) return;
  x.used = Math.max(0, Math.min(x.qty, Number((x.used + d).toFixed(2))));
  saveState();
}
function saveBudget() { const v = Number(fBudget.value || 0); if (v > 0) { state.budget = v; saveState(); notify('بجٹ محفوظ'); } }

function saveManualRate() {
  const name = cmpItemSelect.value, month = cmpMonthB.value, val = Number(cmpNewRate.value);
  if (!name || !val) return;
  state.priceBook[name] = state.priceBook[name] || {};
  state.priceBook[name][month] = val;
  cmpNewRate.value = '';
  saveState();
  notify('قیمت ریکارڈ ہو گئی');
}

function renderManualCompare() {
  const names = Object.keys(state.priceBook);
  if (!names.length) { manualCompareResult.textContent = 'کوئی ریکارڈ نہیں'; return; }
  const cur = cmpItemSelect.value || names[0];
  cmpItemSelect.innerHTML = names.map(n => `<option value="${n}" ${n === cur ? 'selected' : ''}>${n}</option>`).join('');
  const item = cmpItemSelect.value, mA = cmpMonthA.value, mB = cmpMonthB.value;
  const book = state.priceBook[item] || {}, rA = book[mA], rB = book[mB];
  const diff = (rA != null && rB != null) ? rB - rA : null;
  manualCompareResult.innerHTML = `
    <div><strong>${item}</strong></div>
    <div>${MONTHS[mA]}: <strong>${rA != null ? pkr(rA) : '—'}</strong> · ${MONTHS[mB]}: <strong>${rB != null ? pkr(rB) : '—'}</strong></div>
    <div>فرق: <strong>${diff != null ? (diff > 0 ? '+' : '') + pkr(diff) : '—'}</strong></div>
  `;
}

function exportJson() {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }));
  a.download = 'ration-v6-backup.json';
  a.click();
  notify('بیک اپ ڈاؤن لوڈ');
}
function resetData() { state = structuredClone(SEED); saveState(); notify('ڈیفالٹ بحال'); }
function openReview() { render(); reviewModal.classList.add('open'); }
function closeReview() { reviewModal.classList.remove('open'); }

function render() {
  listMonth.value = state.activeMonth;
  fBudget.value = state.budget;

  const low = state.items.filter(i => (i.qty - i.used) <= i.qty * 0.25);
  hubListsMeta.textContent = `${state.savedLists.length} محفوظ`;
  hubStockMeta.textContent = `${low.length} کم اسٹاک`;
  hubBudgetMeta.textContent = pkr(state.budget);

  homeLowStock.innerHTML = low.length
    ? low.map(i => `
        <div class="low-row">
          <span><strong>${i.name}</strong> (${Number((i.qty - i.used).toFixed(2))} ${i.unit} باقی)</span>
          <button class="btn-solid btn-sm" type="button" onclick="addLowToList('${i.name}','${i.unit}')">+ نئی لسٹ</button>
        </div>`).join('')
    : '<span style="color:var(--muted)">کوئی آئٹم کم نہیں ہے</span>';

  listRows.innerHTML = state.items.map(i => {
    const m = statusMeta(i.status);
    return `
      <tr class="${m.row}">
        <td><button class="btn-mini ${i.pinned ? 'on' : ''}" onclick="togglePin(${i.id})">${i.pinned ? 'پن' : '—'}</button></td>
        <td><strong>${i.name}</strong></td>
        <td>${i.qty} ${i.unit}</td>
        <td><input class="rate-edit" type="number" placeholder="ریٹ" value="${i.rate ?? ''}" onchange="setInlineRate(${i.id}, this.value)" /></td>
        <td><button class="st-btn ${m.btn}" onclick="cycleStatus(${i.id})">${i.status}</button></td>
        <td><button class="btn-mini" onclick="removeItem(${i.id})">×</button></td>
      </tr>`;
  }).join('');

  savedListsWrap.innerHTML = state.savedLists.length
    ? state.savedLists.map(l => `
        <div class="saved-card">
          <strong>${l.title}</strong>
          <small>${MONTHS[l.month] || l.month} · ${l.items.length} آئٹمز</small>
          <button class="btn-ghost btn-sm" onclick="loadSavedList(${l.id})">کھولیں</button>
        </div>`).join('')
    : '<span style="color:var(--muted)">کوئی لسٹ محفوظ نہیں</span>';

  stockRows.innerHTML = state.items.map(i => {
    const left = Number((i.qty - i.used).toFixed(2));
    return `
      <tr class="${left <= i.qty * 0.25 ? 'row-miss' : 'row-done'}">
        <td><strong>${i.name}</strong></td><td>${i.qty} ${i.unit}</td><td>${i.used} ${i.unit}</td>
        <td><strong>${left} ${i.unit}</strong></td>
        <td>
          <button class="btn-mini" onclick="adjUsed(${i.id},0.5)">+0.5</button>
          <button class="btn-mini" onclick="adjUsed(${i.id},-0.5)">-0.5</button>
        </td>
      </tr>`;
  }).join('');

  monthSummaryRows.innerHTML = Object.keys(MONTHS).map(mKey => {
    const ls = state.savedLists.filter(l => l.month === mKey);
    const sum = ls.reduce((s, l) => s + l.items.reduce((a, b) => a + (b.rate != null ? b.qty * b.rate : 0), 0), 0);
    return `<tr><td><strong>${MONTHS[mKey]}</strong></td><td>${ls.length}</td><td>${pkr(sum)}</td></tr>`;
  }).join('');

  renderManualCompare();

  const known = state.items.reduce((s, i) => s + (i.rate != null ? i.qty * i.rate : 0), 0);
  reviewBody.innerHTML = `
    <p><strong>معلوم خرچ:</strong> ${pkr(known)}</p>
    <p><strong>بجٹ:</strong> ${pkr(state.budget)}</p>
    <p><strong>کم اسٹاک:</strong> ${low.length}</p>
    <p><strong>محفوظ لسٹیں:</strong> ${state.savedLists.length}</p>
  `;
}

render();
