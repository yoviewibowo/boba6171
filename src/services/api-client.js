import { createDemoDataset } from '../data/seed-demo.js';
import { applyBatchMutation, createInitialDocsForRuta, replaceSampel } from '../domain/state-machine.js';
import { formatWibTimestamp, generateBatchCode } from '../utils/format.js';

const DEMO_STORAGE_KEY = 'boba6171_demo_db_v2';

export class DemoStore {
  constructor() {
    this._memory = null;
  }

  _load() {
    try {
      const raw = localStorage.getItem(DEMO_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.pegawai) && Array.isArray(parsed.rutas) && Array.isArray(parsed.docs)) {
          return parsed;
        }
      }
    } catch (_err) {
      // Fallback ke memory jika localStorage diblokir
    }
    if (!this._memory) {
      this._memory = createDemoDataset();
      this._save(this._memory);
    }
    return this._memory;
  }

  _save(db) {
    this._memory = db;
    try {
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(db));
    } catch (_err) {
      // Abaikan quota/storage error
    }
  }

  async bootstrap() {
    const db = this._load();
    return {
      ok: true,
      mode: 'demo',
      pegawai: db.pegawai,
      rutas: db.rutas,
      docs: db.docs,
      logs: db.logs,
      serverTime: formatWibTimestamp()
    };
  }

  async batchAction({ actor, aksi, triwulan, items, pihak_terkait_nama, target_status, catatan }) {
    const db = this._load();
    const rutaMap = new Map(db.rutas.map((r) => [r.id_ruta, r]));
    const firstRuta = items?.[0] ? rutaMap.get(items[0].id_ruta) : null;
    const tw = Number(triwulan && triwulan !== 'ALL' ? triwulan : firstRuta?.triwulan || 1);
    const nowStr = formatWibTimestamp();
    const batchCode = generateBatchCode(aksi, tw, db.logs);

    const res = applyBatchMutation({
      docs: db.docs,
      rutaMap,
      logs: db.logs,
      actor,
      aksi,
      items,
      pihak_terkait_nama,
      target_status,
      catatan,
      nowStr,
      batchCode
    });

    if (!res.ok) {
      throw new Error(res.error);
    }

    const nextDb = { ...db, docs: res.docs, logs: res.logs };
    this._save(nextDb);

    return {
      ok: true,
      batchCode,
      timestamp: nowStr,
      affectedCount: res.affectedCount,
      pegawai: nextDb.pegawai,
      rutas: nextDb.rutas,
      docs: nextDb.docs,
      logs: nextDb.logs
    };
  }

  async upsertRutaBulk({ rows = [], replace_id_ruta = '' }) {
    const db = this._load();
    let nextRutas = db.rutas.map((r) => ({ ...r }));
    let nextDocs = db.docs.map((d) => ({ ...d }));

    if (replace_id_ruta) {
      if (!rows.length) throw new Error('Data rumah tangga pengganti kosong.');
      const repRes = replaceSampel({
        rutas: nextRutas,
        docs: nextDocs,
        replace_id_ruta,
        newRutaRow: rows[0]
      });
      if (!repRes.ok) throw new Error(repRes.error);
      nextRutas = repRes.rutas;
      nextDocs = repRes.docs;
    } else {
      const existingMap = new Map(nextRutas.map((r, i) => [r.id_ruta, i]));
      for (const rawRow of rows) {
        const tw = Number(rawRow.triwulan);
        if (![1, 2, 3, 4].includes(tw) || !rawRow.nks || !rawRow.nus || !rawRow.nama_krt) {
          throw new Error('Data ruta tidak lengkap (triwulan, nks, nus, nama_krt wajib diisi).');
        }
        const normalized = {
          jenis_sampel: 'Utama',
          kasus_recall: 'Normal',
          tahun_kegiatan: 2027,
          ...rawRow,
          triwulan: tw
        };
        if (existingMap.has(normalized.id_ruta)) {
          const idx = existingMap.get(normalized.id_ruta);
          const prevStatus = nextRutas[idx].status_sampel || 'AKTIF';
          nextRutas[idx] = { ...nextRutas[idx], ...normalized, status_sampel: prevStatus };
        } else {
          normalized.status_sampel = normalized.status_sampel || 'AKTIF';
          nextRutas.push(normalized);
          existingMap.set(normalized.id_ruta, nextRutas.length - 1);
          nextDocs.push(...createInitialDocsForRuta(normalized));
        }
      }
    }

    const nextDb = { ...db, rutas: nextRutas, docs: nextDocs };
    this._save(nextDb);
    return {
      ok: true,
      rutas: nextDb.rutas,
      docs: nextDb.docs,
      logs: nextDb.logs,
      pegawai: nextDb.pegawai
    };
  }

  async updatePegawai({ pegawai }) {
    const db = this._load();
    const nextPegawai = db.pegawai.map((p) =>
      p.id_pegawai === pegawai.id_pegawai ? { ...p, ...pegawai } : p
    );
    const nextDb = { ...db, pegawai: nextPegawai };
    this._save(nextDb);
    return { ok: true, pegawai: nextDb.pegawai };
  }

  async resetDemo() {
    const fresh = createDemoDataset();
    this._save(fresh);
    return {
      ok: true,
      mode: 'demo',
      pegawai: fresh.pegawai,
      rutas: fresh.rutas,
      docs: fresh.docs,
      logs: fresh.logs,
      serverTime: formatWibTimestamp()
    };
  }
}

export class GasApiClient {
  constructor(gasUrl, { fetchFn = null, onUnauthorized = null } = {}) {
    this.gasUrl = String(gasUrl || '').trim();
    this.fetchFn = fetchFn || ((...args) => window.fetch(...args));
    this.onUnauthorized = onUnauthorized;
  }

  async _post(action, payload = {}) {
    if (!this.gasUrl) {
      throw new Error('URL Web App Google Apps Script belum diisi.');
    }

    let res;
    try {
      res = await this.fetchFn(this.gasUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action, ...payload })
      });
    } catch (err) {
      throw new Error(`Gagal menghubungi Google Apps Script: ${err.message}`);
    }

    const rawText = await res.text();
    let data;
    try {
      data = JSON.parse(rawText);
    } catch (_err) {
      throw new Error(
        'Respons server Google Apps Script bukan JSON yang valid. Pastikan Web App sudah di-deploy dengan akses "Anyone" dan URL berakhiran /exec.'
      );
    }

    if (!data || !data.ok) {
      if (data?.code === 'UNAUTHORIZED' && typeof this.onUnauthorized === 'function') {
        this.onUnauthorized(data);
      }
      throw new Error(data?.error || 'Permintaan gagal diproses oleh Google Apps Script.');
    }

    return data;
  }

  ping() {
    return this._post('ping');
  }

  login({ identifier, pin }) {
    return this._post('login', { identifier, pin });
  }

  bootstrap({ token, triwulan = 'ALL' }) {
    return this._post('bootstrap', { token, triwulan });
  }

  batchAction({ token, aksi, triwulan, items, pihak_terkait_nama, target_status, catatan }) {
    return this._post('batchAction', {
      token,
      aksi,
      triwulan,
      items,
      pihak_terkait_nama,
      target_status,
      catatan
    });
  }

  upsertRutaBulk({ token, rows, replace_id_ruta = '' }) {
    return this._post('upsertRutaBulk', { token, rows, replace_id_ruta });
  }

  updatePegawai({ token, pegawai }) {
    return this._post('updatePegawai', { token, pegawai });
  }

  logout({ token }) {
    return this._post('logout', { token });
  }
}

export function createApiClient({ mode = 'demo', gasUrl = '', fetchFn = null, onUnauthorized = null } = {}) {
  if (mode === 'live') {
    return new GasApiClient(gasUrl, { fetchFn, onUnauthorized });
  }
  return new DemoStore();
}
