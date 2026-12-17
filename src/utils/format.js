import { ACTION_META } from '../constants.js';

export function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function padNus(val) {
  const digits = String(val ?? '').trim();
  if (!digits) return '';
  return digits.padStart(3, '0');
}

export function padCode(val, len) {
  const s = String(val ?? '').trim();
  if (!s) return '';
  return s.padStart(len, '0');
}

export function formatWibTimestamp(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Pontianak',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23'
  }).formatToParts(d);

  const map = {};
  for (const p of parts) {
    if (p.type !== 'literal') map[p.type] = p.value;
  }
  return `${map.year}-${map.month}-${map.day} ${map.hour}:${map.minute}:${map.second}`;
}

export function generateBatchCode(aksi, triwulan = 1, existingLogs = [], date = new Date()) {
  const prefix = ACTION_META[aksi]?.prefix || 'BCH';
  const ts = formatWibTimestamp(date);
  const ymd = ts.slice(0, 10).replace(/-/g, '');
  const base = `${prefix}-TW${triwulan}-${ymd}-`;
  let maxSeq = 0;
  for (const log of existingLogs) {
    const code = String(log.batch_kode || '');
    if (code.startsWith(base)) {
      const seq = Number.parseInt(code.slice(base.length), 10);
      if (Number.isFinite(seq) && seq > maxSeq) maxSeq = seq;
    }
  }
  return `${base}${String(maxSeq + 1).padStart(3, '0')}`;
}
