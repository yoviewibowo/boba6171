import { createDemoDataset } from '../data/seed-demo.js';
import { ROLES } from '../constants.js';
import { applyBatchMutation, createInitialDocsForRuta, replaceSampel } from '../domain/state-machine.js';
import { formatWibTimestamp, generateBatchCode } from '../utils/format.js';

const DEMO_STORAGE_KEY = 'boba6171_demo_db_v4';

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
          if (!Array.isArray(parsed.mitra)) {
            parsed.mitra = createDemoDataset().mitra;
          }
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
      mitra: db.mitra,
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
      mitra: nextDb.mitra,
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
      pegawai: nextDb.pegawai,
      mitra: nextDb.mitra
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

  async upsertMitra({ mitra }) {
    const db = this._load();
    const existingList = Array.isArray(db.mitra) ? db.mitra : [];
    const targetId = String(mitra?.id_mitra || mitra?.id_pegawai || '').trim();

    if (targetId && existingList.some((m) => m.id_mitra === targetId)) {
      const nextMitra = existingList.map((m) =>
        m.id_mitra === targetId ? { ...m, ...mitra, id_mitra: targetId, id_pegawai: targetId } : m
      );
      const nextDb = { ...db, mitra: nextMitra };
      this._save(nextDb);
      return { ok: true, mitra: nextDb.mitra };
    }

    const nama = String(mitra?.nama || '').trim();
    const username = String(mitra?.username || '').trim().toLowerCase();
    if (!nama || !username) {
      throw new Error('Nama dan username Mitra Statistik wajib diisi.');
    }
    if (existingList.some((m) => m.username.toLowerCase() === username) || db.pegawai.some((p) => p.username.toLowerCase() === username)) {
      throw new Error(`Username "${username}" sudah digunakan.`);
    }

    const peranBoba = mitra?.peran_boba === 'PPL' ? 'PPL' : ROLES.PENGOLAH;
    const prefix = peranBoba === 'PPL' ? 'PPL' : 'MTR';
    const maxNum = existingList.reduce((max, m) => {
      if (!String(m.id_mitra || '').startsWith(prefix + '-')) return max;
      const match = String(m.id_mitra || '').match(/(\d+)$/);
      return match ? Math.max(max, Number(match[1])) : max;
    }, 0);
    const newId = targetId || `${prefix}-${String(maxNum + 1).padStart(2, '0')}`;
    const newRow = {
      id_mitra: newId,
      id_pegawai: newId,
      nama,
      username,
      sobat_id: String(mitra?.sobat_id || '').trim(),
      kode_petugas: String(mitra?.kode_petugas || '').trim(),
      kategori: 'MITRA',
      tim: peranBoba === 'PPL' ? 'MITRA PPL' : 'MITRA PENGOLAHAN',
      peran_boba: peranBoba,
      aktif: mitra?.aktif !== undefined ? Boolean(mitra.aktif) : true
    };
    const nextDb = { ...db, mitra: [...existingList, newRow] };
    this._save(nextDb);
    return { ok: true, mitra: nextDb.mitra };
  }

  async upsertMitraBulk({ rows = [] }) {
    const db = this._load();
    if (!Array.isArray(rows) || rows.length === 0) {
      throw new Error('Data CSV Mitra kosong.');
    }
    let nextMitra = (Array.isArray(db.mitra) ? db.mitra : []).map((m) => ({ ...m }));
    const usedUsernames = new Set([
      ...db.pegawai.map((p) => p.username.toLowerCase()),
      ...nextMitra.map((m) => m.username.toLowerCase())
    ]);

    for (const raw of rows) {
      const nama = String(raw.nama || '').trim();
      const username = String(raw.username || '').trim().toLowerCase();
      if (!nama || !username) {
        throw new Error('Setiap baris Mitra wajib memiliki nama dan username.');
      }
      const byId = raw.id_mitra ? nextMitra.find((m) => m.id_mitra === raw.id_mitra) : null;
      const byUser = nextMitra.find((m) => m.username.toLowerCase() === username);
      const existing = byId || byUser;
      const peranBoba = raw.peran_boba === 'PPL' ? 'PPL' : ROLES.PENGOLAH;

      if (existing) {
        existing.nama = nama;
        existing.sobat_id = raw.sobat_id !== undefined ? String(raw.sobat_id) : existing.sobat_id;
        existing.kode_petugas = raw.kode_petugas !== undefined ? String(raw.kode_petugas) : (existing.kode_petugas || '');
        existing.peran_boba = peranBoba;
        existing.tim = peranBoba === 'PPL' ? 'MITRA PPL' : 'MITRA PENGOLAHAN';
        if (raw.aktif !== undefined) existing.aktif = Boolean(raw.aktif);
      } else {
        if (usedUsernames.has(username)) {
          throw new Error(`Username "${username}" sudah digunakan.`);
        }
        usedUsernames.add(username);
        const prefix = peranBoba === 'PPL' ? 'PPL' : 'MTR';
        const maxNum = nextMitra.reduce((max, m) => {
          if (!String(m.id_mitra || '').startsWith(prefix + '-')) return max;
          const match = String(m.id_mitra || '').match(/(\d+)$/);
          return match ? Math.max(max, Number(match[1])) : max;
        }, 0);
        const newId = raw.id_mitra || `${prefix}-${String(maxNum + 1).padStart(2, '0')}`;
        nextMitra.push({
          id_mitra: newId,
          id_pegawai: newId,
          nama,
          username,
          sobat_id: String(raw.sobat_id || '').trim(),
          kode_petugas: String(raw.kode_petugas || '').trim(),
          kategori: 'MITRA',
          tim: peranBoba === 'PPL' ? 'MITRA PPL' : 'MITRA PENGOLAHAN',
          peran_boba: peranBoba,
          aktif: raw.aktif !== undefined ? Boolean(raw.aktif) : true
        });
      }
    }

    const nextDb = { ...db, mitra: nextMitra };
    this._save(nextDb);
    return { ok: true, mitra: nextDb.mitra, count: rows.length };
  }

  async resetDemo() {
    const fresh = createDemoDataset();
    this._save(fresh);
    return {
      ok: true,
      mode: 'demo',
      pegawai: fresh.pegawai,
      mitra: fresh.mitra,
      rutas: fresh.rutas,
      docs: fresh.docs,
      logs: fresh.logs,
      serverTime: formatWibTimestamp()
    };
  }

  async changePin({ oldPin, newPin }) {
    if (!oldPin || String(newPin || '').trim().length < 4) {
      throw new Error('PIN lama wajib diisi dan PIN baru minimal 4 karakter.');
    }
    return { ok: true };
  }

  async resetPin({ id_target }) {
    if (!id_target) throw new Error('Target akun tidak ditemukan.');
    return { ok: true };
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

  upsertMitra({ token, mitra }) {
    return this._post('upsertMitra', { token, mitra });
  }

  upsertMitraBulk({ token, rows }) {
    return this._post('upsertMitraBulk', { token, rows });
  }

  changePin({ token, oldPin, newPin }) {
    return this._post('changePin', { token, oldPin, newPin });
  }

  resetPin({ token, id_target }) {
    return this._post('resetPin', { token, id_target });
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
