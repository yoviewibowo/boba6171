import { DOC_TYPES, DOC_STATUSES, ACTIONS, ROLES } from '../constants.js';

export function canPerformAction(role, aksi) {
  if (role === ROLES.ADMIN_IPDS) {
    return Object.values(ACTIONS).includes(aksi);
  }
  if (role === ROLES.PENGOLAH) {
    return aksi === ACTIONS.SELESAI_ENTRI;
  }
  return false;
}

export function getAllowedRollbackTarget(doc) {
  if (!doc) return null;
  switch (doc.status) {
    case DOC_STATUSES.SELESAI_ENTRI:
      return DOC_STATUSES.DISERAHKAN_PENGOLAH;
    case DOC_STATUSES.DISERAHKAN_PENGOLAH:
      return DOC_STATUSES.DITERIMA_ADMIN;
    case DOC_STATUSES.DITERIMA_ADMIN:
      return DOC_STATUSES.BELUM_MASUK;
    case DOC_STATUSES.PERLU_KONFIRMASI:
      return doc.status_sebelumnya || DOC_STATUSES.DITERIMA_ADMIN;
    default:
      return null;
  }
}

export function validateTransition(doc, aksi, payload = {}) {
  if (!doc) return { ok: false, reason: 'Dokumen tidak ditemukan.' };
  if (!doc.aktif) return { ok: false, reason: `Dokumen ${doc.doc_id} sudah nonaktif (sampel diganti).` };

  const note = String(payload.catatan || '').trim();
  const counterparty = String(payload.pihak_terkait_nama || '').trim();

  if (aksi === ACTIONS.TERIMA_ADMIN) {
    if (doc.status !== DOC_STATUSES.BELUM_MASUK && doc.status !== DOC_STATUSES.PERLU_KONFIRMASI) {
      return { ok: false, reason: `${doc.id_ruta} (${doc.jenis_dok}) berstatus ${doc.status}, hanya bisa diterima dari BELUM_MASUK atau PERLU_KONFIRMASI.` };
    }
    if (!counterparty) {
      return { ok: false, reason: 'Nama PML penyerah wajib dipilih.' };
    }
    return { ok: true, nextStatus: DOC_STATUSES.DITERIMA_ADMIN };
  }

  if (aksi === ACTIONS.SERAH_PENGOLAH) {
    if (doc.status !== DOC_STATUSES.DITERIMA_ADMIN) {
      return { ok: false, reason: `${doc.id_ruta} (${doc.jenis_dok}) harus berstatus DITERIMA_ADMIN sebelum diserahkan ke pengolah.` };
    }
    if (!counterparty) {
      return { ok: false, reason: 'Nama Petugas Pengolahan penerima wajib dipilih.' };
    }
    return { ok: true, nextStatus: DOC_STATUSES.DISERAHKAN_PENGOLAH };
  }

  if (aksi === ACTIONS.SELESAI_ENTRI) {
    if (doc.status !== DOC_STATUSES.DISERAHKAN_PENGOLAH) {
      return { ok: false, reason: `${doc.id_ruta} (${doc.jenis_dok}) harus berstatus DISERAHKAN_PENGOLAH untuk ditandai selesai entri.` };
    }
    return { ok: true, nextStatus: DOC_STATUSES.SELESAI_ENTRI };
  }

  if (aksi === ACTIONS.RETUR_PML) {
    if (doc.status !== DOC_STATUSES.DITERIMA_ADMIN && doc.status !== DOC_STATUSES.DISERAHKAN_PENGOLAH) {
      return { ok: false, reason: `${doc.id_ruta} (${doc.jenis_dok}) hanya bisa diretur dari DITERIMA_ADMIN atau DISERAHKAN_PENGOLAH.` };
    }
    if (!note) {
      return { ok: false, reason: 'Catatan alasan konfirmasi/retur wajib diisi.' };
    }
    return { ok: true, nextStatus: DOC_STATUSES.PERLU_KONFIRMASI };
  }

  if (aksi === ACTIONS.KOREKSI) {
    if (!note) {
      return { ok: false, reason: 'Catatan alasan koreksi wajib diisi.' };
    }
    const allowedTarget = getAllowedRollbackTarget(doc);
    if (!allowedTarget) {
      return { ok: false, reason: `${doc.id_ruta} (${doc.jenis_dok}) sudah di status awal dan tidak bisa di-rollback.` };
    }
    if (payload.target_status && payload.target_status !== allowedTarget) {
      return { ok: false, reason: `Koreksi hanya mengizinkan rollback 1 tahap ke ${allowedTarget}.` };
    }
    return { ok: true, nextStatus: allowedTarget };
  }

  return { ok: false, reason: `Aksi tidak dikenal: ${aksi}` };
}

export function applyBatchMutation({
  docs,
  rutaMap,
  logs = [],
  actor,
  aksi,
  items = [],
  pihak_terkait_nama = '',
  target_status = '',
  catatan = '',
  nowStr = '',
  batchCode = ''
}) {
  if (!actor || !canPerformAction(actor.peran_boba, aksi)) {
    return { ok: false, error: 'Anda tidak memiliki izin untuk menjalankan aksi ini.', docs, logs, affectedCount: 0 };
  }
  if (!Array.isArray(items) || items.length === 0) {
    return { ok: false, error: 'Pilih minimal satu dokumen untuk diproses.', docs, logs, affectedCount: 0 };
  }

  const docIndexByKey = new Map();
  docs.forEach((d, idx) => docIndexByKey.set(`${d.id_ruta}__${d.jenis_dok}`, idx));

  const seenKeys = new Set();
  const validatedPlans = [];

  for (const item of items) {
    const key = `${item.id_ruta}__${item.jenis_dok}`;
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);

    const idx = docIndexByKey.get(key);
    if (idx === undefined) {
      return { ok: false, error: `Dokumen ${key} tidak ditemukan.`, docs, logs, affectedCount: 0 };
    }
    const currentDoc = docs[idx];
    const check = validateTransition(currentDoc, aksi, { pihak_terkait_nama, target_status, catatan });
    if (!check.ok) {
      return { ok: false, error: check.reason, docs, logs, affectedCount: 0 };
    }
    validatedPlans.push({ idx, currentDoc, nextStatus: check.nextStatus });
  }

  const nextDocs = docs.map((d) => ({ ...d }));
  const newLogs = [];
  const noteTrimmed = String(catatan || '').trim();
  const counterparty = String(pihak_terkait_nama || '').trim();

  validatedPlans.forEach(({ idx, currentDoc, nextStatus }, order) => {
    const d = nextDocs[idx];
    const prevStatus = d.status;

    if (aksi === ACTIONS.TERIMA_ADMIN) {
      d.status = nextStatus;
      d.status_sebelumnya = '';
      d.tgl_terima_admin = nowStr;
      d.admin_penerima_nama = actor.nama;
      d.pml_penyerah_nama = counterparty;
      d.batch_terima_kode = batchCode;
      if (prevStatus === DOC_STATUSES.PERLU_KONFIRMASI) {
        d.tgl_serah_pengolah = '';
        d.admin_penyerah_nama = '';
        d.pengolah_nama = '';
        d.batch_serah_kode = '';
        d.tgl_selesai_entri = '';
        d.pengolah_selesai_nama = '';
      }
      if (noteTrimmed) d.catatan = noteTrimmed;
    } else if (aksi === ACTIONS.SERAH_PENGOLAH) {
      d.status = nextStatus;
      d.status_sebelumnya = '';
      d.tgl_serah_pengolah = nowStr;
      d.admin_penyerah_nama = actor.nama;
      d.pengolah_nama = counterparty;
      d.batch_serah_kode = batchCode;
      if (noteTrimmed) d.catatan = noteTrimmed;
    } else if (aksi === ACTIONS.SELESAI_ENTRI) {
      d.status = nextStatus;
      d.status_sebelumnya = '';
      d.tgl_selesai_entri = nowStr;
      d.pengolah_selesai_nama = counterparty || d.pengolah_nama || actor.nama;
      if (noteTrimmed) d.catatan = noteTrimmed;
    } else if (aksi === ACTIONS.RETUR_PML) {
      d.status_sebelumnya = prevStatus;
      d.status = nextStatus;
      d.catatan = noteTrimmed;
    } else if (aksi === ACTIONS.KOREKSI) {
      d.status = nextStatus;
      d.status_sebelumnya = '';
      d.catatan = noteTrimmed;
      if (prevStatus === DOC_STATUSES.SELESAI_ENTRI && nextStatus === DOC_STATUSES.DISERAHKAN_PENGOLAH) {
        d.tgl_selesai_entri = '';
        d.pengolah_selesai_nama = '';
      } else if (prevStatus === DOC_STATUSES.DISERAHKAN_PENGOLAH && nextStatus === DOC_STATUSES.DITERIMA_ADMIN) {
        d.tgl_serah_pengolah = '';
        d.admin_penyerah_nama = '';
        d.pengolah_nama = '';
        d.batch_serah_kode = '';
      } else if (prevStatus === DOC_STATUSES.DITERIMA_ADMIN && nextStatus === DOC_STATUSES.BELUM_MASUK) {
        d.tgl_terima_admin = '';
        d.admin_penerima_nama = '';
        d.pml_penyerah_nama = '';
        d.batch_terima_kode = '';
      }
    }

    d.updated_at = nowStr;

    const ruta = rutaMap.get(d.id_ruta) || {};
    const resolvedPihakTerkait =
      aksi === ACTIONS.SELESAI_ENTRI
        ? (counterparty || d.pengolah_selesai_nama || d.pengolah_nama || actor.nama)
        : aksi === ACTIONS.KOREKSI
        ? (counterparty || d.pengolah_nama || ruta.pml_nama || '')
        : (counterparty || ruta.pml_nama || d.pengolah_nama || '');
    newLogs.push({
      log_id: `LOG-${Date.now()}-${order + 1}`,
      timestamp_server: nowStr,
      batch_kode: batchCode,
      triwulan: d.triwulan,
      id_ruta: d.id_ruta,
      nks: d.nks,
      nus: d.nus,
      nama_krt: ruta.nama_krt || '',
      jenis_dok: d.jenis_dok,
      aksi,
      status_awal: prevStatus,
      status_akhir: nextStatus,
      aktor_id: actor.id_pegawai || '',
      aktor_nama: actor.nama,
      pihak_terkait_nama: resolvedPihakTerkait,
      catatan: noteTrimmed
    });
  });

  return {
    ok: true,
    docs: nextDocs,
    logs: [...newLogs, ...logs],
    affectedCount: validatedPlans.length
  };
}

export function createInitialDocsForRuta(ruta) {
  return DOC_TYPES.map((jenisDok) => ({
    doc_id: `${ruta.id_ruta}__${jenisDok}`,
    id_ruta: ruta.id_ruta,
    triwulan: Number(ruta.triwulan),
    nks: ruta.nks,
    nus: ruta.nus,
    jenis_dok: jenisDok,
    aktif: true,
    status: DOC_STATUSES.BELUM_MASUK,
    status_sebelumnya: '',
    tgl_terima_admin: '',
    admin_penerima_nama: '',
    pml_penyerah_nama: '',
    batch_terima_kode: '',
    tgl_serah_pengolah: '',
    admin_penyerah_nama: '',
    pengolah_nama: '',
    batch_serah_kode: '',
    tgl_selesai_entri: '',
    pengolah_selesai_nama: '',
    catatan: '',
    updated_at: ''
  }));
}

export function replaceSampel({ rutas, docs, replace_id_ruta, newRutaRow }) {
  const oldIndex = rutas.findIndex((r) => r.id_ruta === replace_id_ruta);
  if (oldIndex === -1) {
    return { ok: false, error: `Ruta ${replace_id_ruta} tidak ditemukan.`, rutas, docs };
  }
  const oldRuta = rutas[oldIndex];
  if (oldRuta.status_sampel !== 'AKTIF') {
    return { ok: false, error: `Ruta ${replace_id_ruta} sudah berstatus DIGANTI.`, rutas, docs };
  }
  if (!newRutaRow || !newRutaRow.id_ruta || !newRutaRow.nama_krt) {
    return { ok: false, error: 'Data rumah tangga pengganti tidak lengkap.', rutas, docs };
  }
  if (rutas.some((r) => r.id_ruta === newRutaRow.id_ruta)) {
    return { ok: false, error: `ID Ruta ${newRutaRow.id_ruta} sudah terdaftar.`, rutas, docs };
  }

  const nextRutas = rutas.map((r, idx) =>
    idx === oldIndex ? { ...r, status_sampel: 'DIGANTI' } : { ...r }
  );
  const normalizedReplacement = {
    ...newRutaRow,
    triwulan: Number(newRutaRow.triwulan || oldRuta.triwulan),
    tahun_kegiatan: Number(newRutaRow.tahun_kegiatan || oldRuta.tahun_kegiatan || 2027),
    jenis_sampel: 'Pengganti',
    status_sampel: 'AKTIF',
    nus_diganti: newRutaRow.nus_diganti || oldRuta.nus
  };
  nextRutas.push(normalizedReplacement);

  const nextDocs = docs.map((d) =>
    d.id_ruta === replace_id_ruta ? { ...d, aktif: false } : { ...d }
  );
  nextDocs.push(...createInitialDocsForRuta(normalizedReplacement));

  return { ok: true, rutas: nextRutas, docs: nextDocs };
}
