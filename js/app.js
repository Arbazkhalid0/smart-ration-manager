let state = loadData();
const pkr = n => 'PKR ' + Number(n || 0).toLocaleString();

function showScreen(name) {
  document.querySelectorAll('.screen').forEach(el => el.classList.remove('active'));
  document.getElementById('s-' + name).classList.add('active');

  document.querySelectorAll('[data-tab]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === name);
  });
}

function persistAndRender() {
  saveData(state);
  render();
}

function addItem() {
  const name = document.getElementById('itemName').value.trim();
  const qty = Number(document.getElementById('itemQty').value || 1);
  const unit = document.getElementById('itemUnit').value;
  const rate = Number(document.getElementById('itemRate').value || 0);
  if (!name) return;

  state.items.push({
    id: Date.now(),
    name,
    qty,
    unit,
    rate,
    prevRate: rate,
    used: 0,
    status: 'پینڈنگ',
    pinned: false
  });

  document.getElementById('itemName').value = '';
  document.getElementById('itemQty').value = '';
  document.getElementById('itemRate').value = '';
  persistAndRender();
}

function togglePin(id) {
  const item = state.items.find(x => x.id === id);
  if (item) { item.pinned = !item.pinned; persistAndRender(); }
}

function cycleStatus(id) {
  const order = ['پینڈنگ', 'ملا', 'نہیں ملا', 'ہائی لائٹ'];
  const item = state.items.find(x => x.id === id);
  if (item) {
    item.status = order[(order.indexOf(item.status) + 1) % order.length];
    persistAndRender();
  }
}

function deleteItem(id) {
  state.items = state.items.filter(x => x.id !== id);
  persistAndRender();
}

function adjustUsed(id, delta) {
  const item = state.items.find(x => x.id === id);
  if (!item) return;
  const next = Number((item.used + delta).toFixed(2));
  item.used = Math.max(0, Math.min(item.qty, next));
  persistAndRender();
}

function updateBudget() {
  const val = Number(document.getElementById('budgetInput').value || 0);
  if (val > 0) { state.budget = val; persistAndRender(); }
}

function exportBackup() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'smart-ration-backup.json';
  a.click();
}

function resetDemo() {
  state = structuredClone(DEFAULT_DATA);
  persistAndRender();
}

function openReview() {
  render();
  document.getElementById('reviewModal').classList.add('open');
}

function closeReview() {
  document.getElementById('reviewModal').classList.remove('open');
}

function render() {
  const total = state.items.reduce((sum, i) => sum + i.qty * i.rate, 0);
  const remainingBudget = state.budget - total;
  const lowItems = state.items.filter(i => (i.qty - i.used) <= i.qty * 0.25);
  const pct = state.budget > 0 ? Math.min(100, Math.round((total / state.budget) * 100)) : 0;

  document.getElementById('heroRemaining').textContent = `${pkr(remainingBudget)} باقی`;
  document.getElementById('heroCaption').textContent = `کل بجٹ ${pkr(state.budget)} میں سے ${pct}% استعمال ہو چکا ہے`;
  document.getElementById('mSpend').textContent = pkr(total);
  document.getElementById('mBudget').textContent = pkr(state.budget);
  document.getElementById('budgetBar').style.width = pct + '%';
  document.getElementById('pSpend').textContent = pkr(state.prevMonthTotal);
  document.getElementById('lowCount').textContent = lowItems.length;
  document.getElementById('budgetInput').value = state.budget;

  const pins = state.items.filter(i => i.pinned);
  document.getElementById('pinnedList').innerHTML = pins.length
    ? pins.map(p => `<span class="chip">${p.name} · ${p.qty} ${p.unit}</span>`).join('')
    : '<span style="color:var(--muted)">کوئی آئٹم پن نہیں ہے۔</span>';

  document.getElementById('listBody').innerHTML = state.items.map(i => `
    <tr>
      <td><button class="btn btn-sm ${i.pinned ? 'btn-teal' : ''}" onclick="togglePin(${i.id})">${i.pinned ? 'پن' : '—'}</button></td>
      <td>${i.name}</td>
      <td>${i.qty} ${i.unit}</td>
      <td>${pkr(i.rate)}</td>
      <td>${pkr(i.qty * i.rate)}</td>
      <td><button class="btn btn-sm" onclick="cycleStatus(${i.id})">${i.status}</button></td>
      <td><button class="btn btn-sm" onclick="deleteItem(${i.id})">×</button></td>
    </tr>
  `).join('');

  document.getElementById('stockBody').innerHTML = state.items.map(i => {
    const rem = Number((i.qty - i.used).toFixed(2));
    return `
      <tr>
        <td>${i.name}</td>
        <td>${i.qty} ${i.unit}</td>
        <td>${i.used} ${i.unit}</td>
        <td class="${rem <= i.qty * 0.25 ? 'danger-text' : ''}">${rem} ${i.unit}</td>
        <td>
          <button class="btn btn-sm" onclick="adjustUsed(${i.id}, 0.5)">+0.5 استعمال</button>
          <button class="btn btn-sm" onclick="adjustUsed(${i.id}, -0.5)">واپس</button>
        </td>
      </tr>
    `;
  }).join('');

  document.getElementById('compareBody').innerHTML = state.items.map(i => {
    const diff = i.rate - i.prevRate;
    const changePct = i.prevRate ? ((diff / i.prevRate) * 100).toFixed(1) : '0.0';
    const cls = diff > 0 ? 'up' : diff < 0 ? 'down' : '';
    return `
      <tr>
        <td>${i.name}</td>
        <td>${pkr(i.prevRate)}</td>
        <td>${pkr(i.rate)}</td>
        <td class="${cls}">${diff > 0 ? '+' : ''}${pkr(diff)}</td>
        <td class="${cls}">${diff > 0 ? '+' : ''}${changePct}%</td>
      </tr>
    `;
  }).join('');

  const diffTotal = total - state.prevMonthTotal;
  document.getElementById('reviewBody').innerHTML = `
    <p><strong>جنوری 2027 ٹوٹل:</strong> ${pkr(total)}</p>
    <p><strong>ماہانہ بجٹ:</strong> ${pkr(state.budget)} (${pct}% استعمال)</p>
    <p><strong>دسمبر 2026 سے فرق:</strong> <span class="${diffTotal > 0 ? 'up' : 'down'}">${diffTotal > 0 ? '+' : ''}${pkr(diffTotal)}</span></p>
    <p><strong>کم اسٹاک الرٹس:</strong> ${lowItems.length ? lowItems.map(x => x.name).join('، ') : 'کوئی نہیں'}</p>
  `;
}

render();
