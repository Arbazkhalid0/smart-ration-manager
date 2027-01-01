const KEY = 'ration_diary_v7';
const MONTHS = { '2026-11': 'نومبر 2026', '2026-12': 'دسمبر 2026', '2027-01': 'جنوری 2027', '2027-02': 'فروری 2027' };
let unit = 'kg';
let tTimer = null;

const SEED = {
  budget: 25000,
  meta: { title: 'جنوری راشن', shop: 'المدینہ اسٹور', month: '2027-01' },
  items: [
    { id: 1, name: 'آٹا', qty: 10, unit: 'kg', rate: 135, used: 8.5, status: 'ملا', pinned: true },
    { id: 2, name: 'چینی', qty: 5, unit: 'kg', rate: null, used: 1, status: 'پینڈنگ', pinned: false },
    { id: 3, name: 'کوکنگ آئل', qty: 5, unit: 'L', rate: 540, used: 4.5, status: 'نہیں ملا', pinned: true }
  ],
  cards: [
    {
      id: 1, title: 'دسمبر ماہانہ راشن', shop: 'الفلاح اسٹور', month: '2026-12',
      items: [
        { name: 'آٹا', qty: 10, unit: 'kg', rate: 125, status: 'ملا' },
        { name: 'کوکنگ آئل', qty: 5, unit: 'L', rate: 520, status: 'ملا' }
      ]
    }
  ],
  prices: {
    'آٹا': { '2026-12': 125, '2027-01': 135 },
    'کوکنگ آئل': { '2026-12': 520, '2027-01': 540 }
  }
};

let state = loadState();
const pkr = n => 'PKR ' + Number(n || 0).toLocaleString();

function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(tTimer);
  tTimer = setTimeout(() => el.classList.remove('show'), 1800);
}

function loadState() {
  try { return JSON.parse(localStorage.getItem(KEY)) || structuredClone(SEED); }
  catch { return structuredClone(SEED); }
}
function saveState() { localStorage.setItem(KEY, JSON.stringify(state)); render(); }

function go(view) {
  document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + view));
  document.querySelectorAll('[data-view]').forEach(b => b.classList.toggle('active', b.dataset.view === view));
}

function setUnit(u) {
  unit = u;
  document.querySelectorAll('.u-chip').forEach(b => b.classList.toggle('active', b.dataset.u === u));
}

function stStyle(st) {
  if (st === 'ملا') return ['st-ok', 'pill-ok'];
  if (st === 'نہیں ملا') return ['st-bad', 'pill-bad'];
  if (st === 'ہائی لائٹ') return ['st-hi', 'pill-hi'];
  return ['st-pend', 'pill-pend'];
}

function addItem() {
  const name = itemName.value.trim();
  const qty = Number(itemQty.value || 1);
  const raw = itemRate.value.trim();
  const rate = raw === '' ? null : Number(raw);
  if (!name) return toast('آئٹم کا نام لکھیں');
  state.items.push({ id: Date.now(), name, qty, unit, rate, used: 0, status: 'پینڈنگ', pinned: false });
  if (rate !== null && !Number.isNaN(rate)) {
    state.prices[name] = state.prices[name] || {};
    state.prices[name][metaMonth.value] = rate;
  }
  itemName.value = itemQty.value = itemRate.value = '';
  saveState();
  toast('شامل ہو گیا');
}

function updateRate(id, val) {
  const it = state.items.find(x => x.id === id);
  if (!it) return;
  const t = String(val).trim();
  it.rate = t === '' ? null : Number(t);
  if (it.rate !== null && !Number.isNaN(it.rate)) {
    state.prices[it.name] = state.prices[it.name] || {};
    state.prices[it.name][metaMonth.value] = it.rate;
  }
  saveState();
  toast('ریٹ محفوظ');
}

function cycleSt(id) {
  const seq = ['پینڈنگ', 'ملا', 'نہیں ملا', 'ہائی لائٹ'];
  const it = state.items.find(x => x.id === id);
  if (it) { it.status = seq[(seq.indexOf(it.status) + 1) % seq.length]; saveState(); }
}

function togglePin(id) { const it = state.items.find(x => x.id === id); if (it) { it.pinned = !it.pinned; saveState(); } }
function delItem(id) { state.items = state.items.filter(x => x.id !== id); saveState(); toast('ہٹا دیا گیا'); }

function saveListCard() {
  const title = metaTitle.value.trim() || `${MONTHS[metaMonth.value]} راشن`;
  const shop = metaShop.value.trim() || 'مقامی دکان';
  const month = metaMonth.value;
  state.meta = { title, shop, month };
  state.cards.unshift({
    id: Date.now(), title, shop, month,
    items: state.items.map(i => ({ name: i.name, qty: i.qty, unit: i.unit, rate: i.rate, status: i.status }))
  });
  saveState();
  toast('لسٹ کارڈ محفوظ ہو گیا');
}

function openCard(id) {
  const c = state.cards.find(x => x.id === id);
  if (!c) return;
  state.meta = { title: c.title, shop: c.shop, month: c.month };
  state.items = c.items.map((x, idx) => ({ id: Date.now() + idx, name: x.name, qty: x.qty, unit: x.unit, rate: x.rate, used: 0, status: x.status || 'پینڈنگ', pinned: false }));
  saveState();
  go('editor');
  toast('لسٹ کھل گئی');
}

function delCard(id) {
  state.cards = state.cards.filter(x => x.id !== id);
  saveState();
  toast('کارڈ حذف ہو گیا');
}

function startFreshList() {
  state.meta = { title: '', shop: '', month: '2027-01' };
  state.items = [];
  saveState();
  go('editor');
}

function formatListText(title, shop, month, items) {
  const lines = [`*${title}* (${MONTHS[month] || month})`, `دکان: ${shop || '—'}`, ''];
  items.forEach((i, n) => {
    const r = i.rate != null ? ` — ${pkr(i.rate)}` : '';
    lines.push(`${n + 1}. ${i.name} (${i.qty} ${i.unit})${r} [${i.status}]`);
  });
  return lines.join('\n');
}

function copyText(txt) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(txt).then(() => toast('لسٹ کاپی ہو گئی')).catch(() => fallbackCopy(txt));
  } else {
    fallbackCopy(txt);
  }
}
function fallbackCopy(txt) {
  const ta = document.createElement('textarea');
  ta.value = txt; document.body.appendChild(ta); ta.select();
  document.execCommand('copy'); document.body.removeChild(ta);
  toast('لسٹ کاپی ہو گئی');
}

function copyCurrentList() {
  copyText(formatListText(metaTitle.value || state.meta.title, metaShop.value || state.meta.shop, metaMonth.value, state.items));
}

function copyCardById(id) {
  const c = state.cards.find(x => x.id === id);
  if (c) copyText(formatListText(c.title, c.shop, c.month, c.items));
}

function adjStock(id, d) {
  const it = state.items.find(x => x.id === id);
  if (!it) return;
  it.used = Math.max(0, Math.min(it.qty, Number((it.used + d).toFixed(2))));
  saveState();
}

function addLowToEditor(name, u) {
  if (!state.items.some(i => i.name === name && i.status === 'پینڈنگ')) {
    state.items.push({ id: Date.now(), name, qty: 2, unit: u, rate: null, used: 0, status: 'پینڈنگ', pinned: true });
    saveState();
  }
  go('editor');
  toast(`${name} لسٹ میں شامل`);
}

function saveManualPrice() {
  const name = cmpItem.value, m = cmpM2.value, v = Number(cmpRateInput.value);
  if (!name || !v) return toast('قیمت درج کریں');
  state.prices[name] = state.prices[name] || {};
  state.prices[name][m] = v;
  cmpRateInput.value = '';
  saveState();
  toast('قیمت ریکارڈ ہو گئی');
}

function renderCompare() {
  const names = Object.keys(state.prices);
  if (!names.length) { cmpResult.textContent = 'کوئی ریکارڈ موجود نہیں'; return; }
  const sel = cmpItem.value || names[0];
  cmpItem.innerHTML = names.map(n => `<option value="${n}" ${n === sel ? 'selected' : ''}>${n}</option>`).join('');
  const item = cmpItem.value, m1 = cmpM1.value, m2 = cmpM2.value;
  const r1 = state.prices[item]?.[m1], r2 = state.prices[item]?.[m2];
  const diff = (r1 != null && r2 != null) ? r2 - r1 : null;
  cmpResult.innerHTML = `
    <div><strong>${item}</strong></div>
    <div>${MONTHS[m1]}: <strong>${r1 != null ? pkr(r1) : '—'}</strong> · ${MONTHS[m2]}: <strong>${r2 != null ? pkr(r2) : '—'}</strong></div>
    <div>فرق: <strong>${diff != null ? (diff > 0 ? '+' : '') + pkr(diff) : '—'}</strong></div>
  `;
}

function saveBudget() { const v = Number(budgetInput.value); if (v > 0) { state.budget = v; saveState(); toast('بجٹ محفوظ'); } }
function exportBackup() {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }));
  a.download = 'ration-diary-v7.json';
  a.click();
  toast('بیک اپ ڈاؤن لوڈ');
}
function restoreSeed() { state = structuredClone(SEED); saveState(); toast('ڈیفالٹ بحال'); }
function openReview() { render(); reviewSheet.classList.add('open'); }
function closeReview() { reviewSheet.classList.remove('open'); }

function cardHtml(c) {
  const total = c.items.reduce((s, i) => s + (i.rate != null ? i.qty * i.rate : 0), 0);
  return `
    <div class="list-card">
      <div class="list-card-title">${c.title}</div>
      <div class="list-card-meta">دکان: ${c.shop} · ${MONTHS[c.month] || c.month}</div>
      <div class="list-card-total">${c.items.length} آئٹمز · ${pkr(total)}</div>
      <div class="row-gap">
        <button type="button" class="btn-xs" onclick="openCard(${c.id})">کھولیں</button>
        <button type="button" class="btn-xs" onclick="copyCardById(${c.id})">کاپی</button>
        <button type="button" class="btn-xs" onclick="delCard(${c.id})">حذف</button>
      </div>
    </div>`;
}

function render() {
  metaTitle.value = state.meta.title;
  metaShop.value = state.meta.shop;
  metaMonth.value = state.meta.month;
  budgetInput.value = state.budget;

  const spend = state.items.reduce((s, i) => s + (i.rate != null ? i.qty * i.rate : 0), 0);
  const low = state.items.filter(i => (i.qty - i.used) <= i.qty * 0.25);

  dashRemain.textContent = `${pkr(state.budget - spend)} باقی`;
  kpiSpend.textContent = pkr(spend);
  kpiBudget.textContent = pkr(state.budget);
  kpiLists.textContent = state.cards.length;
  kpiLow.textContent = low.length;

  dashLowList.innerHTML = low.length
    ? low.map(i => `
        <div class="low-item">
          <span><strong>${i.name}</strong> (${Number((i.qty - i.used).toFixed(2))} ${i.unit} باقی)</span>
          <button type="button" class="btn-forest btn-xs" onclick="addLowToEditor('${i.name}','${i.unit}')">+ نئی لسٹ</button>
        </div>`).join('')
    : '<span style="color:var(--muted)">کوئی اسٹاک کم نہیں</span>';

  const cardsHtml = state.cards.length ? state.cards.map(cardHtml).join('') : '<span style="color:var(--muted)">ابھی کوئی کارڈ محفوظ نہیں</span>';
  dashCards.innerHTML = state.cards.slice(0, 3).map(cardHtml).join('') || cardsHtml;
  allListCards.innerHTML = cardsHtml;

  editorRows.innerHTML = state.items.map(i => {
    const [trCls, pillCls] = stStyle(i.status);
    return `
      <tr class="${trCls}">
        <td><button type="button" class="btn-xs" onclick="togglePin(${i.id})">${i.pinned ? 'پن' : '—'}</button></td>
        <td><strong>${i.name}</strong></td>
        <td>${i.qty} ${i.unit}</td>
        <td><input class="rate-in" type="number" placeholder="ریٹ" value="${i.rate ?? ''}" onchange="updateRate(${i.id},this.value)" /></td>
        <td><button type="button" class="st-pill ${pillCls}" onclick="cycleSt(${i.id})">${i.status}</button></td>
        <td><button type="button" class="btn-xs" onclick="delItem(${i.id})">×</button></td>
      </tr>`;
  }).join('');

  stockRows.innerHTML = state.items.map(i => {
    const left = Number((i.qty - i.used).toFixed(2));
    return `
      <tr class="${left <= i.qty * 0.25 ? 'st-bad' : 'st-ok'}">
        <td><strong>${i.name}</strong></td><td>${i.qty} ${i.unit}</td><td>${i.used} ${i.unit}</td>
        <td><strong>${left} ${i.unit}</strong></td>
        <td>
          <button type="button" class="btn-xs" onclick="adjStock(${i.id},0.5)">+0.5</button>
          <button type="button" class="btn-xs" onclick="adjStock(${i.id},-0.5)">-0.5</button>
        </td>
      </tr>`;
  }).join('');

  renderCompare();

  reviewBody.innerHTML = `
    <p><strong>معلوم خرچ:</strong> ${pkr(spend)} / ${pkr(state.budget)}</p>
    <p><strong>محفوظ لسٹ کارڈز:</strong> ${state.cards.length}</p>
    <p><strong>کم اسٹاک:</strong> ${low.length}</p>
  `;
}

render();
