const KEY = 'ration_v4_state';
const SEED = {
  budget: 25000,
  prevTotal: 14200,
  items: [
    { id: 1, name: 'آٹا', qty: 10, unit: 'kg', rate: 135, prevRate: 125, used: 3, status: 'ملا', pinned: true },
    { id: 2, name: 'چینی', qty: 5, unit: 'kg', rate: 158, prevRate: 165, used: 1, status: 'پینڈنگ', pinned: false },
    { id: 3, name: 'کوکنگ آئل', qty: 5, unit: 'L', rate: 540, prevRate: 520, used: 4.2, status: 'نہیں ملا', pinned: true },
    { id: 4, name: 'دال چنا', qty: 2, unit: 'kg', rate: 310, prevRate: 310, used: 0.5, status: 'ہائی لائٹ', pinned: false }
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
  const rate = Number(fRate.value || 0);
  if (!name) return;
  state.items.push({ id: Date.now(), name, qty, unit: fUnit.value, rate, prevRate: rate, used: 0, status: 'پینڈنگ', pinned: false });
  fName.value = fQty.value = fRate.value = '';
  saveState();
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
function exportJson() {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }));
  a.download = 'ration-backup.json';
  a.click();
}
function resetData() { state = structuredClone(SEED); saveState(); }
function openReview() { render(); reviewModal.classList.add('open'); }
function closeReview() { reviewModal.classList.remove('open'); }

function render() {
  const total = state.items.reduce((s, i) => s + i.qty * i.rate, 0);
  const rem = state.budget - total;
  const pct = state.budget ? Math.min(100, Math.round((total / state.budget) * 100)) : 0;
  const low = state.items.filter(i => (i.qty - i.used) <= i.qty * 0.25);

  const cntDone = state.items.filter(i => i.status === 'ملا').length;
  const cntMiss = state.items.filter(i => i.status === 'نہیں ملا').length;
  const cntPend = state.items.filter(i => i.status === 'پینڈنگ').length;
  const cntHi = state.items.filter(i => i.status === 'ہائی لائٹ').length;

  heroRem.textContent = `${pkr(rem)} باقی`;
  heroSub.textContent = `کل بجٹ ${pkr(state.budget)} میں سے ${pct}% استعمال`;
  statSpend.textContent = pkr(total);
  statBudget.textContent = pkr(state.budget);
  meterFill.style.width = pct + '%';
  statPrev.textContent = pkr(state.prevTotal);
  statLow.textContent = low.length;
  fBudget.value = state.budget;

  const pins = state.items.filter(i => i.pinned);
  pinnedWrap.innerHTML = pins.length
    ? pins.map(i => `<span class="tag">${i.name} · ${i.qty} ${i.unit}</span>`).join('')
    : '<span style="color:var(--muted)">کوئی آئٹم پن نہیں</span>';

  statusSummary.innerHTML = `
    <span class="legend-pill st-done">ملا: ${cntDone}</span>
    <span class="legend-pill st-miss">نہیں ملا: ${cntMiss}</span>
    <span class="legend-pill st-pend">پینڈنگ: ${cntPend}</span>
    <span class="legend-pill st-hi">ہائی لائٹ: ${cntHi}</span>
  `;

  listRows.innerHTML = state.items.map(i => {
    const m = statusMeta(i.status);
    return `
      <tr class="${m.row}">
        <td><button class="btn-mini ${i.pinned ? 'on' : ''}" onclick="togglePin(${i.id})">${i.pinned ? 'پن' : '—'}</button></td>
        <td><strong>${i.name}</strong></td>
        <td>${i.qty} ${i.unit}</td>
        <td>${pkr(i.rate)}</td>
        <td><strong>${pkr(i.qty * i.rate)}</strong></td>
        <td><button class="st-btn ${m.btn}" onclick="cycleStatus(${i.id})">${i.status}</button></td>
        <td><button class="btn-mini" onclick="removeItem(${i.id})">×</button></td>
      </tr>`;
  }).join('');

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

  compareRows.innerHTML = state.items.map(i => {
    const d = i.rate - i.prevRate;
    const p = i.prevRate ? ((d / i.prevRate) * 100).toFixed(1) : '0.0';
    const rowCls = d > 0 ? 'row-miss' : d < 0 ? 'row-done' : 'row-pend';
    return `
      <tr class="${rowCls}">
        <td><strong>${i.name}</strong></td>
        <td>${pkr(i.prevRate)}</td>
        <td>${pkr(i.rate)}</td>
        <td><strong>${d > 0 ? '+' : ''}${pkr(d)}</strong></td>
        <td><strong>${d > 0 ? '+' : ''}${p}%</strong></td>
      </tr>`;
  }).join('');

  const diff = total - state.prevTotal;
  reviewBody.innerHTML = `
    <p><strong>جنوری ٹوٹل:</strong> ${pkr(total)}</p>
    <p><strong>بجٹ استعمال:</strong> ${pct}% (${pkr(state.budget)})</p>
    <p><strong>دسمبر سے فرق:</strong> <span class="${diff > 0 ? 'danger' : 'ok'}">${diff > 0 ? '+' : ''}${pkr(diff)}</span></p>
    <p><strong>اسٹیٹس:</strong> ملا ${cntDone} · نہیں ملا ${cntMiss} · پینڈنگ ${cntPend} · ہائی لائٹ ${cntHi}</p>
    <p><strong>کم اسٹاک:</strong> ${low.length ? low.map(x => x.name).join('، ') : 'کوئی نہیں'}</p>
  `;
}

render();
