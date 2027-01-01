const KEY = 'ration_v5_state';
const MONTHS = {
  '2026-11': 'نومبر 2026',
  '2026-12': 'دسمبر 2026',
  '2027-01': 'جنوری 2027',
  '2027-02': 'فروری 2027'
};

const SEED = {
  budget: 25000,
  activeMonth: '2027-01',
  items: [
    { id: 1, name: 'آٹا', qty: 10, unit: 'kg', rate: 135, used: 3, status: 'ملا', pinned: true },
    { id: 2, name: 'چینی', qty: 5, unit: 'kg', rate: null, used: 1, status: 'پینڈنگ', pinned: false },
    { id: 3, name: 'کوکنگ آئل', qty: 5, unit: 'L', rate: 540, used: 4.2, status: 'نہیں ملا', pinned: true },
    { id: 4, name: 'دال چنا', qty: 2, unit: 'kg', rate: null, used: 0.5, status: 'ہائی لائٹ', pinned: false }
  ],
  priceBook: {
    'آٹا': { '2026-11': 120, '2026-12': 125, '2027-01': 135 },
    'چینی': { '2026-11': 160, '2026-12': 165 },
    'کوکنگ آئل': { '2026-11': 500, '2026-12': 520, '2027-01': 540 },
    'دال چنا': { '2026-11': 300, '2026-12': 310 }
  },
  savedLists: [
    {
      id: 101,
      month: '2026-12',
      title: 'دسمبر ماہانہ راشن',
      items: [
        { name: 'آٹا', qty: 10, unit: 'kg', rate: 125, status: 'ملا' },
        { name: 'کوکنگ آئل', qty: 5, unit: 'L', rate: 520, status: 'ملا' }
      ]
    }
  ]
};

let state = loadState();
const pkr = n => 'PKR ' + Number(n || 0).toLocaleString();

function loadState() {
  try { return JSON.parse(localStorage.getItem(KEY)) || structuredClone(SEED); }
  catch { return structuredClone(SEED); }
}
function saveState() { localStorage.setItem(KEY, JSON.stringify(state)); render(); }

function go(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.toggle('active', p.id === 'page-' + page));
  document.querySelectorAll('[data-page]').forEach(b => b.classList.toggle('active', b.dataset.page === page));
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
  const rawRate = fRate.value.trim();
  const rate = rawRate === '' ? null : Number(rawRate);
  if (!name) return;

  state.items.push({ id: Date.now(), name, qty, unit: fUnit.value, rate, used: 0, status: 'پینڈنگ', pinned: false });
  if (!state.priceBook[name]) state.priceBook[name] = {};
  if (rate !== null && !Number.isNaN(rate)) {
    state.priceBook[name][state.activeMonth] = rate;
  }
  fName.value = fQty.value = fRate.value = '';
  saveState();
}

function editItemRate(id) {
  const item = state.items.find(i => i.id === id);
  if (!item) return;
  const val = prompt(`${item.name} کا ریٹ (PKR) درج کریں (خالی چھوڑیں تو نامعلوم):`, item.rate ?? '');
  if (val === null) return;
  const trimmed = val.trim();
  item.rate = trimmed === '' ? null : Number(trimmed);
  if (!state.priceBook[item.name]) state.priceBook[item.name] = {};
  if (item.rate !== null && !Number.isNaN(item.rate)) {
    state.priceBook[item.name][state.activeMonth] = item.rate;
  }
  saveState();
}

function saveCurrentList() {
  const month = listMonth.value;
  state.activeMonth = month;
  const title = (listTitle.value.trim() || `${MONTHS[month]} راشن لسٹ`);
  const snapshot = state.items.map(i => ({
    name: i.name, qty: i.qty, unit: i.unit, rate: i.rate, status: i.status
  }));
  state.savedLists.unshift({ id: Date.now(), month, title, items: snapshot });
  listTitle.value = '';
  saveState();
  alert('لسٹ محفوظ ہو گئی!');
}

function loadSavedList(id) {
  const found = state.savedLists.find(l => l.id === id);
  if (!found) return;
  state.activeMonth = found.month;
  listMonth.value = found.month;
  state.items = found.items.map((x, idx) => ({
    id: Date.now() + idx,
    name: x.name, qty: x.qty, unit: x.unit, rate: x.rate,
    used: 0, status: x.status || 'پینڈنگ', pinned: false
  }));
  saveState();
  go('lists');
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
function saveBudget() { const v = Number(fBudget.value || 0); if (v > 0) { state.budget = v; saveState(); } }

function saveManualRate() {
  const name = cmpItemSelect.value;
  const month = cmpMonthB.value;
  const val = Number(cmpNewRate.value);
  if (!name || !val) return;
  if (!state.priceBook[name]) state.priceBook[name] = {};
  state.priceBook[name][month] = val;
  const active = state.items.find(i => i.name === name && state.activeMonth === month);
  if (active) active.rate = val;
  cmpNewRate.value = '';
  saveState();
}

function renderManualCompare() {
  const names = Object.keys(state.priceBook);
  if (!names.length) {
    manualCompareResult.innerHTML = 'کوئی آئٹم ریکارڈ نہیں ہے۔';
    return;
  }
  const currentSel = cmpItemSelect.value || names[0];
  cmpItemSelect.innerHTML = names.map(n => `<option value="${n}" ${n === currentSel ? 'selected' : ''}>${n}</option>`).join('');

  const item = cmpItemSelect.value;
  const mA = cmpMonthA.value;
  const mB = cmpMonthB.value;
  const book = state.priceBook[item] || {};
  const rA = book[mA];
  const rB = book[mB];

  let diffHtml = '<span style="color:var(--muted)">دونوں مہینوں کی قیمت موجود ہو تو فرق نظر آئے گا</span>';
  if (rA != null && rB != null) {
    const diff = rB - rA;
    const cls = diff > 0 ? 'danger' : diff < 0 ? 'ok' : '';
    diffHtml = `<strong class="${cls}">${diff > 0 ? '+' : ''}${pkr(diff)}</strong>`;
  }

  manualCompareResult.innerHTML = `
    <div><strong>آئٹم:</strong> ${item}</div>
    <div style="margin-top:6px;">${MONTHS[mA]}: <strong>${rA != null ? pkr(rA) : 'ریکارڈ نہیں'}</strong> · ${MONTHS[mB]}: <strong>${rB != null ? pkr(rB) : 'ریکارڈ نہیں'}</strong></div>
    <div style="margin-top:6px;">دستی فرق: ${diffHtml}</div>
  `;
}

function exportJson() {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }));
  a.download = 'ration-v5-backup.json';
  a.click();
}
function resetData() { state = structuredClone(SEED); saveState(); }
function openReview() { render(); reviewModal.classList.add('open'); }
function closeReview() { reviewModal.classList.remove('open'); }

function render() {
  listMonth.value = state.activeMonth;
  homeMonthBadge.textContent = MONTHS[state.activeMonth] || state.activeMonth;

  const knownSpend = state.items.reduce((s, i) => s + (i.rate != null ? i.qty * i.rate : 0), 0);
  const noPriceCount = state.items.filter(i => i.rate == null).length;
  const low = state.items.filter(i => (i.qty - i.used) <= i.qty * 0.25);

  heroRem.textContent = `${pkr(state.budget - knownSpend)} باقی`;
  heroSub.textContent = `معلوم خرچ ${pkr(knownSpend)} از بجٹ ${pkr(state.budget)}`;
  statSpend.textContent = pkr(knownSpend);
  statSavedLists.textContent = state.savedLists.length;
  statNoPrice.textContent = noPriceCount;
  statLow.textContent = low.length;
  fBudget.value = state.budget;

  const pins = state.items.filter(i => i.pinned);
  pinnedWrap.innerHTML = pins.length
    ? pins.map(i => `<span class="tag">${i.name} · ${i.qty} ${i.unit}</span>`).join('')
    : '<span style="color:var(--muted)">کوئی آئٹم پن نہیں</span>';

  const cntDone = state.items.filter(i => i.status === 'ملا').length;
  const cntMiss = state.items.filter(i => i.status === 'نہیں ملا').length;
  const cntPend = state.items.filter(i => i.status === 'پینڈنگ').length;
  const cntHi = state.items.filter(i => i.status === 'ہائی لائٹ').length;

  statusSummary.innerHTML = `
    <span class="legend-pill st-done">ملا: ${cntDone}</span>
    <span class="legend-pill st-miss">نہیں ملا: ${cntMiss}</span>
    <span class="legend-pill st-pend">پینڈنگ: ${cntPend}</span>
    <span class="legend-pill st-hi">ہائی لائٹ: ${cntHi}</span>
  `;

  listRows.innerHTML = state.items.map(i => {
    const m = statusMeta(i.status);
    const rateText = i.rate != null ? pkr(i.rate) : 'نامعلوم';
    const totalText = i.rate != null ? `<strong>${pkr(i.qty * i.rate)}</strong>` : '—';
    return `
      <tr class="${m.row}">
        <td><button class="btn-mini ${i.pinned ? 'on' : ''}" onclick="togglePin(${i.id})">${i.pinned ? 'پن' : '—'}</button></td>
        <td><strong>${i.name}</strong></td>
        <td>${i.qty} ${i.unit}</td>
        <td><button class="btn-mini" onclick="editItemRate(${i.id})">${rateText}</button></td>
        <td>${totalText}</td>
        <td><button class="st-btn ${m.btn}" onclick="cycleStatus(${i.id})">${i.status}</button></td>
        <td><button class="btn-mini" onclick="removeItem(${i.id})">×</button></td>
      </tr>`;
  }).join('');

  savedListsWrap.innerHTML = state.savedLists.length
    ? state.savedLists.map(l => {
        const sum = l.items.reduce((a, b) => a + (b.rate != null ? b.qty * b.rate : 0), 0);
        return `
          <div class="saved-card">
            <strong>${l.title}</strong>
            <small>${MONTHS[l.month] || l.month} · ${l.items.length} آئٹمز · ${pkr(sum)}</small>
            <button class="btn-ghost btn-sm" onclick="loadSavedList(${l.id})">کھولیں</button>
          </div>`;
      }).join('')
    : '<span style="color:var(--muted)">ابھی کوئی لسٹ محفوظ نہیں ہے۔</span>';

  stockRows.innerHTML = state.items.map(i => {
    const left = Number((i.qty - i.used).toFixed(2));
    const isLow = left <= i.qty * 0.25;
    return `
      <tr class="${isLow ? 'row-miss' : 'row-done'}">
        <td><strong>${i.name}</strong></td>
        <td>${i.qty} ${i.unit}</td>
        <td>${i.used} ${i.unit}</td>
        <td><strong>${left} ${i.unit}</strong></td>
        <td>
          <button class="btn-mini" onclick="adjUsed(${i.id},0.5)">+0.5</button>
          <button class="btn-mini" onclick="adjUsed(${i.id},-0.5)">-0.5</button>
        </td>
      </tr>`;
  }).join('');

  // Month-by-month summary table
  monthSummaryRows.innerHTML = Object.keys(MONTHS).map(mKey => {
    const mLists = state.savedLists.filter(l => l.month === mKey);
    const mTotal = mLists.reduce((s, l) => s + l.items.reduce((a, b) => a + (b.rate != null ? b.qty * b.rate : 0), 0), 0);
    const mCount = mLists.reduce((s, l) => s + l.items.length, 0);
    return `
      <tr>
        <td><strong>${MONTHS[mKey]}</strong></td>
        <td>${mLists.length}</td>
        <td>${pkr(mTotal)}</td>
        <td>${mCount}</td>
      </tr>`;
  }).join('');

  renderManualCompare();

  reviewBody.innerHTML = `
    <p><strong>فعال مہینہ:</strong> ${MONTHS[state.activeMonth] || state.activeMonth}</p>
    <p><strong>معلوم خرچ:</strong> ${pkr(knownSpend)} (بجٹ ${pkr(state.budget)})</p>
    <p><strong>بغیر ریٹ آئٹمز:</strong> ${noPriceCount}</p>
    <p><strong>محفوظ شدہ لسٹیں:</strong> ${state.savedLists.length}</p>
    <p><strong>اسٹیٹس:</strong> ملا ${cntDone} · نہیں ملا ${cntMiss} · پینڈنگ ${cntPend} · ہائی لائٹ ${cntHi}</p>
  `;
}

render();
