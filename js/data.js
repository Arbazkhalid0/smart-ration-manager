const STORAGE_KEY = 'smart_ration_gh_v1';

const DEFAULT_DATA = {
  budget: 25000,
  prevMonthTotal: 14200,
  items: [
    { id: 1, name: 'آٹا', qty: 10, unit: 'kg', rate: 135, prevRate: 125, used: 3, status: 'ملا', pinned: true },
    { id: 2, name: 'چینی', qty: 5, unit: 'kg', rate: 158, prevRate: 165, used: 1, status: 'پینڈنگ', pinned: false },
    { id: 3, name: 'کوکنگ آئل', qty: 5, unit: 'L', rate: 540, prevRate: 520, used: 4.2, status: 'ہائی لائٹ', pinned: true },
    { id: 4, name: 'دال چنا', qty: 2, unit: 'kg', rate: 310, prevRate: 310, used: 0.5, status: 'ملا', pinned: false }
  ]
};

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : structuredClone(DEFAULT_DATA);
  } catch {
    return structuredClone(DEFAULT_DATA);
  }
}

function saveData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}
