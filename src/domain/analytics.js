import { DOC_TYPES, DOC_STATUSES } from '../constants.js';

function matchesTriwulan(item, triwulanFilter) {
  if (!triwulanFilter || triwulanFilter === 'ALL') return true;
  return Number(item.triwulan) === Number(triwulanFilter);
}

function createEmptyCounts() {
  return {
    total: 0,
    [DOC_STATUSES.BELUM_MASUK]: 0,
    [DOC_STATUSES.DITERIMA_ADMIN]: 0,
    [DOC_STATUSES.DISERAHKAN_PENGOLAH]: 0,
    [DOC_STATUSES.SELESAI_ENTRI]: 0,
    [DOC_STATUSES.PERLU_KONFIRMASI]: 0,
    receivedOrBeyond: 0,
    handedOrDone: 0
  };
}

function addDocToCounter(counter, doc) {
  counter.total++;
  counter[doc.status] = (counter[doc.status] || 0) + 1;
  if (
    doc.status === DOC_STATUSES.DITERIMA_ADMIN ||
    doc.status === DOC_STATUSES.DISERAHKAN_PENGOLAH ||
    doc.status === DOC_STATUSES.SELESAI_ENTRI
  ) {
    counter.receivedOrBeyond++;
  }
  if (doc.status === DOC_STATUSES.DISERAHKAN_PENGOLAH || doc.status === DOC_STATUSES.SELESAI_ENTRI) {
    counter.handedOrDone++;
  }
}

export function computeSummary(rutas, docs, triwulanFilter = 'ALL') {
  const activeRutas = rutas.filter((r) => r.status_sampel === 'AKTIF' && matchesTriwulan(r, triwulanFilter));
  const activeRutaIds = new Set(activeRutas.map((r) => r.id_ruta));
  const activeDocs = docs.filter((d) => d.aktif === true && activeRutaIds.has(d.id_ruta));

  const overall = createEmptyCounts();
  const byDocType = {};
  for (const dt of DOC_TYPES) {
    byDocType[dt] = createEmptyCounts();
  }

  for (const doc of activeDocs) {
    addDocToCounter(overall, doc);
    if (byDocType[doc.jenis_dok]) {
      addDocToCounter(byDocType[doc.jenis_dok], doc);
    }
  }

  return {
    totalRutaAktif: activeRutas.length,
    overall,
    byDocType
  };
}

export function detectAnomalies(rutas, docs, triwulanFilter = 'ALL') {
  const activeRutas = rutas.filter((r) => r.status_sampel === 'AKTIF' && matchesTriwulan(r, triwulanFilter));
  const docsByRuta = new Map();

  for (const d of docs) {
    if (!d.aktif) continue;
    if (!docsByRuta.has(d.id_ruta)) docsByRuta.set(d.id_ruta, {});
    docsByRuta.get(d.id_ruta)[d.jenis_dok] = d;
  }

  const lkSMismatch = [];
  const blRekapPending = [];
  const returPending = [];

  for (const ruta of activeRutas) {
    const map = docsByRuta.get(ruta.id_ruta) || {};
    const lk = map['LK'];
    const s = map['S'];
    const bl1 = map['BL-1'];
    const bl2 = map['BL-2'];
    const bl3 = map['BL-3'];

    const lkPresent = lk && lk.status !== DOC_STATUSES.BELUM_MASUK;
    const sPresent = s && s.status !== DOC_STATUSES.BELUM_MASUK;
    if (lkPresent !== sPresent) {
      lkSMismatch.push({
        id_ruta: ruta.id_ruta,
        triwulan: ruta.triwulan,
        nks: ruta.nks,
        nus: ruta.nus,
        nama_krt: ruta.nama_krt,
        pml_nama: ruta.pml_nama,
        lk_status: lk?.status || DOC_STATUSES.BELUM_MASUK,
        s_status: s?.status || DOC_STATUSES.BELUM_MASUK,
        detail: lkPresent ? 'VPKRT27-LK sudah masuk, namun VPKRT27-S belum diterima.' : 'VPKRT27-S sudah masuk, namun VPKRT27-LK belum diterima.'
      });
    }

    const latePhaseStarted =
      (lk && lk.status !== DOC_STATUSES.BELUM_MASUK) ||
      (s && s.status !== DOC_STATUSES.BELUM_MASUK) ||
      (bl3 && bl3.status !== DOC_STATUSES.BELUM_MASUK);
    const bl1Ready = bl1 && bl1.status === DOC_STATUSES.SELESAI_ENTRI;
    const bl2Ready = bl2 && bl2.status === DOC_STATUSES.SELESAI_ENTRI;
    if (latePhaseStarted && (!bl1Ready || !bl2Ready)) {
      const missing = [];
      if (!bl1Ready) missing.push(`BL-1 (${bl1?.status || 'BELUM_MASUK'})`);
      if (!bl2Ready) missing.push(`BL-2 (${bl2?.status || 'BELUM_MASUK'})`);
      blRekapPending.push({
        id_ruta: ruta.id_ruta,
        triwulan: ruta.triwulan,
        nks: ruta.nks,
        nus: ruta.nus,
        nama_krt: ruta.nama_krt,
        pml_nama: ruta.pml_nama,
        detail: `Dokumen tahap akhir sudah masuk, tetapi ${missing.join(' & ')} belum selesai entri (dibutuhkan untuk tabel rekap VPKRT27-S).`
      });
    }

    for (const dt of DOC_TYPES) {
      const d = map[dt];
      if (d && d.status === DOC_STATUSES.PERLU_KONFIRMASI) {
        returPending.push({
          doc_id: d.doc_id,
          id_ruta: ruta.id_ruta,
          triwulan: ruta.triwulan,
          nks: ruta.nks,
          nus: ruta.nus,
          nama_krt: ruta.nama_krt,
          pml_nama: ruta.pml_nama,
          jenis_dok: dt,
          catatan: d.catatan || 'Menunggu konfirmasi PML'
        });
      }
    }
  }

  return { lkSMismatch, blRekapPending, returPending };
}

export function computeBreakdowns(rutas, docs, triwulanFilter = 'ALL') {
  const activeRutas = rutas.filter((r) => r.status_sampel === 'AKTIF' && matchesTriwulan(r, triwulanFilter));
  const rutaMap = new Map(activeRutas.map((r) => [r.id_ruta, r]));
  const activeDocs = docs.filter((d) => d.aktif === true && rutaMap.has(d.id_ruta));

  const kecMap = new Map();
  const pmlMap = new Map();
  const pplMap = new Map();
  const pengolahMap = new Map();

  for (const r of activeRutas) {
    const kecKode = String(r.kode_kec ?? '').padStart(3, '0');
    const kecKey = `${kecKode}__${r.nama_kec}`;
    if (!kecMap.has(kecKey)) {
      kecMap.set(kecKey, { kode_kec: kecKode, nama_kec: r.nama_kec, rutaCount: 0, ...createEmptyCounts() });
    }
    kecMap.get(kecKey).rutaCount++;

    const pmlKey = r.pml_nama || 'Belum Diisi';
    if (!pmlMap.has(pmlKey)) {
      pmlMap.set(pmlKey, { nama: pmlKey, rutaCount: 0, ...createEmptyCounts() });
    }
    pmlMap.get(pmlKey).rutaCount++;

    const pplKey = r.ppl_nama || 'Belum Diisi';
    if (!pplMap.has(pplKey)) {
      pplMap.set(pplKey, {
        nama: pplKey,
        kode_petugas: r.kode_petugas ? String(r.kode_petugas).padStart(5, '0') : '',
        pml_nama: r.pml_nama || '',
        rutaCount: 0,
        ...createEmptyCounts()
      });
    }
    pplMap.get(pplKey).rutaCount++;
  }

  for (const d of activeDocs) {
    const r = rutaMap.get(d.id_ruta);
    const kecKode = String(r.kode_kec ?? '').padStart(3, '0');
    const kecKey = `${kecKode}__${r.nama_kec}`;
    addDocToCounter(kecMap.get(kecKey), d);

    const pmlKey = r.pml_nama || 'Belum Diisi';
    addDocToCounter(pmlMap.get(pmlKey), d);

    const pplKey = r.ppl_nama || 'Belum Diisi';
    addDocToCounter(pplMap.get(pplKey), d);

    if (d.pengolah_nama) {
      if (!pengolahMap.has(d.pengolah_nama)) {
        pengolahMap.set(d.pengolah_nama, {
          nama: d.pengolah_nama,
          assigned: 0,
          inProgress: 0,
          done: 0,
          retur: 0
        });
      }
      const pStats = pengolahMap.get(d.pengolah_nama);
      pStats.assigned++;
      if (d.status === DOC_STATUSES.DISERAHKAN_PENGOLAH) pStats.inProgress++;
      if (d.status === DOC_STATUSES.SELESAI_ENTRI) pStats.done++;
      if (d.status === DOC_STATUSES.PERLU_KONFIRMASI) pStats.retur++;
    }
  }

  const byKecamatan = Array.from(kecMap.values()).sort((a, b) => a.kode_kec.localeCompare(b.kode_kec));
  const byPml = Array.from(pmlMap.values()).sort((a, b) => b.receivedOrBeyond - a.receivedOrBeyond);
  const byPpl = Array.from(pplMap.values()).sort((a, b) => b.receivedOrBeyond - a.receivedOrBeyond || a.nama.localeCompare(b.nama));
  const byPengolah = Array.from(pengolahMap.values()).sort((a, b) => b.assigned - a.assigned);

  return { byKecamatan, byPml, byPpl, byPengolah };
}

function parseWibTimestampMs(tsStr) {
  const s = String(tsStr || '').trim();
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}):(\d{2}))?/);
  if (!m) return NaN;
  const [, y, mo, d, hh = '00', mm = '00', ss = '00'] = m;
  // Convert WIB (+07:00) to UTC epoch ms cleanly
  return Date.UTC(Number(y), Number(mo) - 1, Number(d), Number(hh) - 7, Number(mm), Number(ss));
}

export const AGING_THRESHOLDS = {
  ADMIN_DAYS: 3,
  PENGOLAH_DAYS: 7,
  RETUR_DAYS: 5
};

export function computeDocAging(doc, referenceDate = new Date()) {
  if (!doc || doc.aktif === false) return null;
  const refMs = referenceDate instanceof Date ? referenceDate.getTime() : new Date(referenceDate).getTime();
  if (!Number.isFinite(refMs)) return null;

  let sinceStr = '';
  let threshold = 0;
  let stageLabel = '';
  let stage = '';

  if (doc.status === DOC_STATUSES.DISERAHKAN_PENGOLAH && doc.tgl_serah_pengolah) {
    sinceStr = doc.tgl_serah_pengolah;
    threshold = AGING_THRESHOLDS.PENGOLAH_DAYS;
    stage = 'PENGOLAH';
    stageLabel = 'di pengolah';
  } else if (doc.status === DOC_STATUSES.DITERIMA_ADMIN && doc.tgl_terima_admin) {
    sinceStr = doc.tgl_terima_admin;
    threshold = AGING_THRESHOLDS.ADMIN_DAYS;
    stage = 'ADMIN';
    stageLabel = 'di admin';
  } else if (doc.status === DOC_STATUSES.PERLU_KONFIRMASI && (doc.updated_at || doc.tgl_terima_admin)) {
    sinceStr = doc.updated_at || doc.tgl_terima_admin;
    threshold = AGING_THRESHOLDS.RETUR_DAYS;
    stage = 'RETUR';
    stageLabel = 'retur PML';
  } else {
    return null;
  }

  const sinceMs = parseWibTimestampMs(sinceStr);
  if (!Number.isFinite(sinceMs) || refMs < sinceMs) return null;

  const days = Math.floor((refMs - sinceMs) / 86400000);
  if (days < threshold) return null;

  return {
    isAged: true,
    days,
    threshold,
    stage,
    since: sinceStr,
    shortLabel: `${days}h`,
    label: `${days} hari ${stageLabel}`
  };
}

export function computeAgingAlerts(rutas, docs, triwulanFilter = 'ALL', referenceDate = new Date()) {
  const activeRutas = rutas.filter((r) => r.status_sampel === 'AKTIF' && matchesTriwulan(r, triwulanFilter));
  const rutaMap = new Map(activeRutas.map((r) => [r.id_ruta, r]));
  const items = [];
  const byDocId = new Map();

  for (const d of docs) {
    if (!d.aktif) continue;
    const ruta = rutaMap.get(d.id_ruta);
    if (!ruta) continue;
    const aging = computeDocAging(d, referenceDate);
    if (!aging) continue;

    byDocId.set(d.doc_id, aging);
    items.push({
      doc_id: d.doc_id,
      id_ruta: d.id_ruta,
      triwulan: ruta.triwulan,
      nks: ruta.nks,
      nus: ruta.nus,
      nama_krt: ruta.nama_krt,
      pml_nama: ruta.pml_nama,
      pengolah_nama: d.pengolah_nama || '',
      jenis_dok: d.jenis_dok,
      status: d.status,
      ...aging
    });
  }

  items.sort((a, b) => b.days - a.days || a.id_ruta.localeCompare(b.id_ruta));
  return {
    items,
    totalAged: items.length,
    agedAdminCount: items.filter((x) => x.stage === 'ADMIN').length,
    agedPengolahCount: items.filter((x) => x.stage === 'PENGOLAH').length,
    agedReturCount: items.filter((x) => x.stage === 'RETUR').length,
    byDocId
  };
}
