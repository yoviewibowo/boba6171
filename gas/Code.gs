/**
 * BOBA 6171 — Google Apps Script Backend (Code.gs)
 * Beranda Online Batching Dokumen BPS Kota Pontianak (SPKRT 2027)
 *
 * Cara pakai:
 * 1. Buka Google Spreadsheet baru bernama "BOBA_6171_DB".
 * 2. Klik Extensions -> Apps Script, tempel seluruh isi file ini ke Code.gs.
 * 3. Pilih fungsi "setupInitialSheets" di toolbar editor Apps Script lalu klik Run.
 * 4. Klik Deploy -> New deployment -> Web app:
 *    - Execute as: Me
 *    - Who has access: Anyone (akses data tetap terkunci oleh Login + Token sesi).
 * 5. Salin URL Web App (/exec) ke halaman Pengaturan di BOBA 6171.
 */

const BOBA_CONFIG = {
  TZ: 'Asia/Pontianak',
  TOKEN_TTL_SECONDS: 43200, // 12 jam
  DEFAULT_PIN: '617100',
  SHEETS: {
    PEGAWAI: 'Master_Pegawai',
    RUTA: 'Master_Ruta',
    STATUS: 'Status_Dokumen',
    LOG: 'Log_Batching',
    REKAP: 'Rekap_Triwulan'
  }
};

const DOC_TYPES = ['BL-1', 'BL-2', 'BL-3', 'LK', 'S'];

const HEADERS = {
  Master_Pegawai: ['id_pegawai', 'nama', 'username', 'tim', 'peran_boba', 'pin_akses', 'aktif'],
  Master_Ruta: [
    'id_ruta', 'triwulan', 'tahun_kegiatan', 'kode_kec', 'nama_kec',
    'kode_desa', 'nama_desa', 'kode_sls', 'nama_sls', 'nks', 'nus',
    'jenis_sampel', 'status_sampel', 'nus_diganti', 'kasus_recall',
    'nama_krt', 'alamat', 'pml_id', 'pml_nama', 'ppl_nama', 'kode_petugas', 'catatan'
  ],
  Status_Dokumen: [
    'doc_id', 'id_ruta', 'triwulan', 'nks', 'nus', 'jenis_dok', 'aktif',
    'status', 'status_sebelumnya',
    'tgl_terima_admin', 'admin_penerima_nama', 'pml_penyerah_nama', 'batch_terima_kode',
    'tgl_serah_pengolah', 'admin_penyerah_nama', 'pengolah_nama', 'batch_serah_kode',
    'tgl_selesai_entri', 'pengolah_selesai_nama', 'catatan', 'updated_at'
  ],
  Log_Batching: [
    'log_id', 'timestamp_server', 'batch_kode', 'triwulan', 'id_ruta', 'nks', 'nus',
    'nama_krt', 'jenis_dok', 'aksi', 'status_awal', 'status_akhir',
    'aktor_id', 'aktor_nama', 'pihak_terkait_nama', 'catatan'
  ]
};

const INITIAL_PEGAWAI = [
  ['PEG-01', 'Ade Rahmah Nurhidayah, SST', 'ade.nurhidayah', 'NWAS', 'PML', BOBA_CONFIG.DEFAULT_PIN, true],
  ['PEG-02', 'Agus Purwanto, SST, M.A', 'agus.purwanto', 'TB', 'VIEWER', BOBA_CONFIG.DEFAULT_PIN, true],
  ['PEG-03', 'Agustina, SE', 'agustina.una', 'PRODUKSI', 'PML', BOBA_CONFIG.DEFAULT_PIN, true],
  ['PEG-04', 'Aisya Sabrina, SST', 'aisya.sabrina', 'PRODUKSI', 'PML', BOBA_CONFIG.DEFAULT_PIN, true],
  ['PEG-05', 'Alfian Syamsurizal, S.Tr.Stat.', 'alfiansrz', 'SOSIAL', 'PML', BOBA_CONFIG.DEFAULT_PIN, true],
  ['PEG-06', 'Alwi Rusmadi', 'alwi.rusmadi', 'DISTRIBUSI', 'PML', BOBA_CONFIG.DEFAULT_PIN, true],
  ['PEG-07', 'Amad Badar, SE,MM', 'abadar', 'MADYA', 'VIEWER', BOBA_CONFIG.DEFAULT_PIN, true],
  ['PEG-08', 'Angela Rosalia, S.Sos', 'angela.rosalia', 'TU', 'PENGOLAH', BOBA_CONFIG.DEFAULT_PIN, true],
  ['PEG-09', 'Ati Agustiana, SST', 'atiagustiana', 'SOSIAL', 'PML', BOBA_CONFIG.DEFAULT_PIN, true],
  ['PEG-10', 'Aulia Hayuningtyas S.Tr.Stat.', 'aulia.hayuningtyas', 'DISTRIBUSI', 'PML', BOBA_CONFIG.DEFAULT_PIN, true],
  ['PEG-11', 'Bagus Almahenzar  S.Tr.Stat.', 'bagus.almahenzar', 'IPDS', 'ADMIN_IPDS', BOBA_CONFIG.DEFAULT_PIN, true],
  ['PEG-12', 'Barry Lamhot Sihite S.Tr.Stat.', 'barry.lamhot', 'DISTRIBUSI', 'PML', BOBA_CONFIG.DEFAULT_PIN, true],
  ['PEG-13', 'Dhafa Nabila Adilya A.Md.Stat.', 'dhafanabila.dly', 'TU', 'PENGOLAH', BOBA_CONFIG.DEFAULT_PIN, true],
  ['PEG-14', 'Dody Saputro SST, M.Si.', 'dody_s', 'KEPALA', 'VIEWER', BOBA_CONFIG.DEFAULT_PIN, true],
  ['PEG-15', 'Doni Septian SST', 'doni.septian', 'TB', 'VIEWER', BOBA_CONFIG.DEFAULT_PIN, true],
  ['PEG-16', 'Elsada Lavenia Panggabean, A.Md.Kb.N.', 'elsada.lavenia', 'TU', 'PENGOLAH', BOBA_CONFIG.DEFAULT_PIN, true],
  ['PEG-17', 'Fadiyah Hidayah A.Md.Stat.', 'fadiyah.hidayah', 'DISTRIBUSI', 'PENGOLAH', BOBA_CONFIG.DEFAULT_PIN, true],
  ['PEG-18', 'Fatmawati, SST', 'fatmawati', 'NWAS', 'PML', BOBA_CONFIG.DEFAULT_PIN, true],
  ['PEG-19', 'Hartanto, SE', 'hartanto3', 'NWAS', 'PML', BOBA_CONFIG.DEFAULT_PIN, true],
  ['PEG-20', 'Hilaria Heparantiza, S.Si', 'hilaria.heparantiza', 'SOSIAL', 'PML', BOBA_CONFIG.DEFAULT_PIN, true],
  ['PEG-21', 'Janiar Ningrum S.Si, M.E.K.K.', 'janiar', 'PRODUKSI', 'PML', BOBA_CONFIG.DEFAULT_PIN, true],
  ['PEG-22', 'Jayadi, A.Md', 'jayadi2', 'NWAS', 'PML', BOBA_CONFIG.DEFAULT_PIN, true],
  ['PEG-23', 'Kiki Ananda Rahmayanti, SST', 'kikiananda', 'DISTRIBUSI', 'PML', BOBA_CONFIG.DEFAULT_PIN, true],
  ['PEG-24', 'Luailiyatuz Zahro` SST', 'luailiya', 'SOSIAL', 'PML', BOBA_CONFIG.DEFAULT_PIN, true],
  ['PEG-25', 'M. Sani, SE.', 'm.sani', 'PRODUKSI', 'PML', BOBA_CONFIG.DEFAULT_PIN, true],
  ['PEG-26', 'Nurul Nimah S.Tr.Stat.', 'nurulnimah', 'IPDS', 'ADMIN_IPDS', BOBA_CONFIG.DEFAULT_PIN, true],
  ['PEG-27', 'Rida Ainun Sembiring SH.', 'rida.ainun', 'TU', 'PENGOLAH', BOBA_CONFIG.DEFAULT_PIN, true],
  ['PEG-28', 'Saskia Khairunnisa S.Tr.Stat.', 'saskia.khairunnisa', 'NWAS', 'PENGOLAH', BOBA_CONFIG.DEFAULT_PIN, true],
  ['PEG-29', 'Siti Fenisha Indah Puteri, S.Tr.Stat.', 'sitifenisha', 'SOSIAL', 'PENGOLAH', BOBA_CONFIG.DEFAULT_PIN, true],
  ['PEG-30', 'Sri Hartati, SE', 'sri.hartati', 'PRODUKSI', 'PML', BOBA_CONFIG.DEFAULT_PIN, true],
  ['PEG-31', 'Tommy Priyatna, SE, ME', 'tommy', 'DISTRIBUSI', 'PML', BOBA_CONFIG.DEFAULT_PIN, true],
  ['PEG-32', 'Yovi Iswanto Wibowo, S.Tr.Stat.', 'yovi.wibowo', 'IPDS', 'ADMIN_IPDS', BOBA_CONFIG.DEFAULT_PIN, true],
  ['PEG-33', 'Yuarma Angguning Rani, A.Md.', 'yuarma', 'DISTRIBUSI', 'PENGOLAH', BOBA_CONFIG.DEFAULT_PIN, true],
  ['PEG-34', 'Yuni Sriwinarni', 'sriwinarni', 'IPDS', 'ADMIN_IPDS', BOBA_CONFIG.DEFAULT_PIN, true],
  ['PEG-35', 'Hadis Silvia', 'hadissilvia-pppk', 'PPPK', 'PENGOLAH', BOBA_CONFIG.DEFAULT_PIN, true],
  ['PEG-36', 'Lukas Sigit Setiaji', 'lukassetiaji-pppk', 'PPPK', 'PENGOLAH', BOBA_CONFIG.DEFAULT_PIN, true],
  ['PEG-37', 'Suratini', 'suratini-pppk', 'PPPK', 'PENGOLAH', BOBA_CONFIG.DEFAULT_PIN, true]
];

function setupInitialSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  Object.keys(HEADERS).forEach((name) => {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    if (sh.getLastRow() === 0) {
      sh.appendRow(HEADERS[name]);
      sh.setFrozenRows(1);
      sh.getRange(1, 1, 1, HEADERS[name].length).setFontWeight('bold').setBackground('#00589C').setFontColor('#FFFFFF');
    }
  });

  const pegSh = ss.getSheetByName(BOBA_CONFIG.SHEETS.PEGAWAI);
  if (pegSh.getLastRow() <= 1) {
    pegSh.getRange(2, 1, INITIAL_PEGAWAI.length, HEADERS.Master_Pegawai.length).setValues(INITIAL_PEGAWAI);
  }

  let rekap = ss.getSheetByName(BOBA_CONFIG.SHEETS.REKAP);
  if (!rekap) rekap = ss.insertSheet(BOBA_CONFIG.SHEETS.REKAP);
  rekap.clear();

  const rekapHeader = [
    'Triwulan', 'Jenis Dokumen', 'Target Aktif', 'Belum Masuk',
    'Diterima Admin', 'Di Pengolah', 'Selesai Entri', 'Konfirmasi PML', '% Masuk/Proses'
  ];
  rekap.appendRow(rekapHeader);
  rekap.setFrozenRows(1);
  rekap.getRange(1, 1, 1, rekapHeader.length).setFontWeight('bold').setBackground('#00589C').setFontColor('#FFFFFF');

  const formulaRows = [];
  for (let tw = 1; tw <= 4; tw++) {
    DOC_TYPES.forEach((dt) => {
      const rIdx = formulaRows.length + 2;
      formulaRows.push([
        tw,
        dt,
        `=COUNTIFS(Status_Dokumen!C:C,A${rIdx},Status_Dokumen!F:F,B${rIdx},Status_Dokumen!G:G,TRUE)`,
        `=COUNTIFS(Status_Dokumen!C:C,A${rIdx},Status_Dokumen!F:F,B${rIdx},Status_Dokumen!G:G,TRUE,Status_Dokumen!H:H,"BELUM_MASUK")`,
        `=COUNTIFS(Status_Dokumen!C:C,A${rIdx},Status_Dokumen!F:F,B${rIdx},Status_Dokumen!G:G,TRUE,Status_Dokumen!H:H,"DITERIMA_ADMIN")`,
        `=COUNTIFS(Status_Dokumen!C:C,A${rIdx},Status_Dokumen!F:F,B${rIdx},Status_Dokumen!G:G,TRUE,Status_Dokumen!H:H,"DISERAHKAN_PENGOLAH")`,
        `=COUNTIFS(Status_Dokumen!C:C,A${rIdx},Status_Dokumen!F:F,B${rIdx},Status_Dokumen!G:G,TRUE,Status_Dokumen!H:H,"SELESAI_ENTRI")`,
        `=COUNTIFS(Status_Dokumen!C:C,A${rIdx},Status_Dokumen!F:F,B${rIdx},Status_Dokumen!G:G,TRUE,Status_Dokumen!H:H,"PERLU_KONFIRMASI")`,
        `=IF(C${rIdx}=0,0,(E${rIdx}+F${rIdx}+G${rIdx})/C${rIdx})`
      ]);
    });
  }
  rekap.getRange(2, 1, formulaRows.length, rekapHeader.length).setValues(formulaRows);
  rekap.getRange(2, 9, formulaRows.length, 1).setNumberFormat('0.0%');

  const defaultSheet = ss.getSheetByName('Sheet1');
  if (defaultSheet && ss.getSheets().length > 1) {
    ss.deleteSheet(defaultSheet);
  }
}

function doGet() {
  // Tidak ada data spreadsheet yang dikirim lewat GET demi privasi
  return jsonOut({
    ok: true,
    app: 'BOBA 6171 API',
    note: 'Gunakan POST untuk login dan operasi monitoring.'
  });
}

function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const action = body.action || '';

    if (action === 'ping') {
      return jsonOut({ ok: true, app: 'BOBA 6171', version: '1.0.0', serverTime: nowWib() });
    }
    if (action === 'login') {
      return handleLogin(body);
    }
    if (action === 'logout') {
      if (body.token) CacheService.getScriptCache().remove('tok_' + body.token);
      return jsonOut({ ok: true });
    }

    const user = verifyToken(body.token);
    if (!user) {
      return jsonOut({ ok: false, code: 'UNAUTHORIZED', error: 'Sesi habis atau tidak valid. Silakan login kembali.' });
    }

    if (action === 'bootstrap') {
      return handleBootstrap(user, body.triwulan);
    }

    const lock = LockService.getScriptLock();
    lock.waitLock(15000);
    try {
      if (action === 'batchAction') return handleBatchAction(user, body);
      if (action === 'upsertRutaBulk') return handleUpsertRutaBulk(user, body);
      if (action === 'updatePegawai') return handleUpdatePegawai(user, body);
      return jsonOut({ ok: false, error: 'Action tidak dikenal: ' + action });
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    return jsonOut({ ok: false, error: err && err.message ? err.message : String(err) });
  }
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function nowWib() {
  return Utilities.formatDate(new Date(), BOBA_CONFIG.TZ, 'yyyy-MM-dd HH:mm:ss');
}

function readObjects(sheetName) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);
  if (!sh || sh.getLastRow() <= 1) return [];
  const values = sh.getDataRange().getValues();
  const headers = values[0].map(String);
  const rows = [];
  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    if (row.every((v) => v === '' || v === null)) continue;
    const obj = { _rowIndex: i + 1 };
    headers.forEach((h, idx) => {
      obj[h] = row[idx];
    });
    rows.push(obj);
  }
  return rows;
}

function handleLogin(body) {
  const identifier = String(body.identifier || '').trim().toLowerCase();
  const pin = String(body.pin || '').trim();
  if (!identifier || !pin) {
    return jsonOut({ ok: false, error: 'Username/ID Pegawai dan PIN wajib diisi.' });
  }

  const pegawaiList = readObjects(BOBA_CONFIG.SHEETS.PEGAWAI);
  const found = pegawaiList.find((p) => {
    const matchId = String(p.id_pegawai || '').trim().toLowerCase() === identifier;
    const matchUser = String(p.username || '').trim().toLowerCase() === identifier;
    return (matchId || matchUser) && (p.aktif === true || String(p.aktif).toUpperCase() === 'TRUE');
  });

  if (!found || String(found.pin_akses || '').trim() !== pin) {
    return jsonOut({ ok: false, error: 'Username/ID atau PIN tidak sesuai.' });
  }

  const safeUser = sanitizePegawai(found);
  const token = Utilities.getUuid();
  CacheService.getScriptCache().put('tok_' + token, JSON.stringify(safeUser), BOBA_CONFIG.TOKEN_TTL_SECONDS);
  return jsonOut({ ok: true, token, user: safeUser });
}

function verifyToken(token) {
  if (!token) return null;
  const raw = CacheService.getScriptCache().get('tok_' + String(token));
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch (_err) {
    return null;
  }
}

function sanitizePegawai(p) {
  return {
    id_pegawai: String(p.id_pegawai || ''),
    nama: String(p.nama || ''),
    username: String(p.username || ''),
    tim: String(p.tim || ''),
    peran_boba: String(p.peran_boba || 'VIEWER'),
    aktif: p.aktif === true || String(p.aktif).toUpperCase() === 'TRUE'
  };
}

function handleBootstrap(user, triwulan) {
  const pegawai = readObjects(BOBA_CONFIG.SHEETS.PEGAWAI).map(sanitizePegawai);
  let rutas = readObjects(BOBA_CONFIG.SHEETS.RUTA).map((r) => {
    delete r._rowIndex;
    r.triwulan = Number(r.triwulan);
    return r;
  });
  let docs = readObjects(BOBA_CONFIG.SHEETS.STATUS).map((d) => {
    delete d._rowIndex;
    d.triwulan = Number(d.triwulan);
    d.aktif = d.aktif === true || String(d.aktif).toUpperCase() === 'TRUE';
    return d;
  });
  let logs = readObjects(BOBA_CONFIG.SHEETS.LOG).map((l) => {
    delete l._rowIndex;
    l.triwulan = Number(l.triwulan);
    return l;
  });

  if (triwulan && triwulan !== 'ALL') {
    const twNum = Number(triwulan);
    rutas = rutas.filter((r) => r.triwulan === twNum);
    docs = docs.filter((d) => d.triwulan === twNum);
    logs = logs.filter((l) => l.triwulan === twNum);
  }

  logs.sort((a, b) => String(b.timestamp_server).localeCompare(String(a.timestamp_server)));
  return jsonOut({
    ok: true,
    mode: 'live',
    user,
    pegawai,
    rutas,
    docs,
    logs: logs.slice(0, 300),
    serverTime: nowWib()
  });
}

function handleBatchAction(user, body) {
  const aksi = String(body.aksi || '');
  const allowedByRole =
    user.peran_boba === 'ADMIN_IPDS' ||
    (user.peran_boba === 'PENGOLAH' && aksi === 'SELESAI_ENTRI');
  if (!allowedByRole) {
    return jsonOut({ ok: false, error: 'Peran Anda tidak berwenang menjalankan aksi ini.' });
  }

  const items = Array.isArray(body.items) ? body.items : [];
  if (items.length === 0) {
    return jsonOut({ ok: false, error: 'Pilih minimal satu dokumen.' });
  }

  const catatan = String(body.catatan || '').trim();
  const counterparty = String(body.pihak_terkait_nama || '').trim();
  const targetStatus = String(body.target_status || '').trim();

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const statusSh = ss.getSheetByName(BOBA_CONFIG.SHEETS.STATUS);
  const logSh = ss.getSheetByName(BOBA_CONFIG.SHEETS.LOG);

  const rutas = readObjects(BOBA_CONFIG.SHEETS.RUTA);
  const rutaMap = {};
  rutas.forEach((r) => { rutaMap[r.id_ruta] = r; });

  const allDocs = readObjects(BOBA_CONFIG.SHEETS.STATUS);
  const docByKey = {};
  allDocs.forEach((d) => { docByKey[d.id_ruta + '__' + d.jenis_dok] = d; });

  const plans = [];
  const seen = {};
  for (let i = 0; i < items.length; i++) {
    const key = items[i].id_ruta + '__' + items[i].jenis_dok;
    if (seen[key]) continue;
    seen[key] = true;

    const doc = docByKey[key];
    if (!doc) return jsonOut({ ok: false, error: 'Dokumen ' + key + ' tidak ditemukan.' });
    const isAktif = doc.aktif === true || String(doc.aktif).toUpperCase() === 'TRUE';
    if (!isAktif) return jsonOut({ ok: false, error: 'Dokumen ' + key + ' sudah nonaktif.' });

    const next = validateGasTransition(doc, aksi, counterparty, targetStatus, catatan);
    if (!next.ok) return jsonOut({ ok: false, error: next.reason });
    plans.push({ doc, nextStatus: next.nextStatus });
  }

  const nowStr = nowWib();
  const tw = Number(body.triwulan && body.triwulan !== 'ALL' ? body.triwulan : plans[0].doc.triwulan || 1);
  const batchCode = generateGasBatchCode(aksi, tw, nowStr);
  const statusHeaders = HEADERS.Status_Dokumen;
  const newLogRows = [];

  plans.forEach((plan, idx) => {
    const d = plan.doc;
    const prev = d.status;
    const next = plan.nextStatus;

    if (aksi === 'TERIMA_ADMIN') {
      d.status = next;
      d.status_sebelumnya = '';
      d.tgl_terima_admin = nowStr;
      d.admin_penerima_nama = user.nama;
      d.pml_penyerah_nama = counterparty;
      d.batch_terima_kode = batchCode;
      if (catatan) d.catatan = catatan;
    } else if (aksi === 'SERAH_PENGOLAH') {
      d.status = next;
      d.status_sebelumnya = '';
      d.tgl_serah_pengolah = nowStr;
      d.admin_penyerah_nama = user.nama;
      d.pengolah_nama = counterparty;
      d.batch_serah_kode = batchCode;
      if (catatan) d.catatan = catatan;
    } else if (aksi === 'SELESAI_ENTRI') {
      d.status = next;
      d.status_sebelumnya = '';
      d.tgl_selesai_entri = nowStr;
      d.pengolah_selesai_nama = counterparty || d.pengolah_nama || user.nama;
      if (catatan) d.catatan = catatan;
    } else if (aksi === 'RETUR_PML') {
      d.status_sebelumnya = prev;
      d.status = next;
      d.catatan = catatan;
    } else if (aksi === 'KOREKSI') {
      d.status = next;
      d.status_sebelumnya = '';
      d.catatan = catatan;
      if (prev === 'SELESAI_ENTRI' && next === 'DISERAHKAN_PENGOLAH') {
        d.tgl_selesai_entri = '';
        d.pengolah_selesai_nama = '';
      } else if (prev === 'DISERAHKAN_PENGOLAH' && next === 'DITERIMA_ADMIN') {
        d.tgl_serah_pengolah = '';
        d.admin_penyerah_nama = '';
        d.pengolah_nama = '';
        d.batch_serah_kode = '';
      } else if (prev === 'DITERIMA_ADMIN' && next === 'BELUM_MASUK') {
        d.tgl_terima_admin = '';
        d.admin_penerima_nama = '';
        d.pml_penyerah_nama = '';
        d.batch_terima_kode = '';
      }
    }
    d.updated_at = nowStr;

    const rowValues = statusHeaders.map((h) => d[h] !== undefined ? d[h] : '');
    statusSh.getRange(d._rowIndex, 1, 1, statusHeaders.length).setValues([rowValues]);

    const ruta = rutaMap[d.id_ruta] || {};
    newLogRows.push([
      'LOG-' + Date.now() + '-' + (idx + 1),
      nowStr,
      batchCode,
      d.triwulan,
      d.id_ruta,
      d.nks,
      d.nus,
      ruta.nama_krt || '',
      d.jenis_dok,
      aksi,
      prev,
      next,
      user.id_pegawai,
      user.nama,
      counterparty || ruta.pml_nama || d.pengolah_nama || '',
      catatan
    ]);
  });

  if (newLogRows.length > 0) {
    logSh.getRange(logSh.getLastRow() + 1, 1, newLogRows.length, HEADERS.Log_Batching.length).setValues(newLogRows);
  }

  return jsonOut({
    ok: true,
    batchCode,
    timestamp: nowStr,
    affectedCount: plans.length
  });
}

function validateGasTransition(doc, aksi, counterparty, targetStatus, catatan) {
  if (aksi === 'TERIMA_ADMIN') {
    if (doc.status !== 'BELUM_MASUK' && doc.status !== 'PERLU_KONFIRMASI') {
      return { ok: false, reason: doc.id_ruta + ' (' + doc.jenis_dok + ') berstatus ' + doc.status };
    }
    if (!counterparty) return { ok: false, reason: 'Nama PML penyerah wajib dipilih.' };
    return { ok: true, nextStatus: 'DITERIMA_ADMIN' };
  }
  if (aksi === 'SERAH_PENGOLAH') {
    if (doc.status !== 'DITERIMA_ADMIN') {
      return { ok: false, reason: doc.id_ruta + ' (' + doc.jenis_dok + ') harus berstatus DITERIMA_ADMIN.' };
    }
    if (!counterparty) return { ok: false, reason: 'Nama Petugas Pengolahan wajib dipilih.' };
    return { ok: true, nextStatus: 'DISERAHKAN_PENGOLAH' };
  }
  if (aksi === 'SELESAI_ENTRI') {
    if (doc.status !== 'DISERAHKAN_PENGOLAH') {
      return { ok: false, reason: doc.id_ruta + ' (' + doc.jenis_dok + ') harus berstatus DISERAHKAN_PENGOLAH.' };
    }
    return { ok: true, nextStatus: 'SELESAI_ENTRI' };
  }
  if (aksi === 'RETUR_PML') {
    if (doc.status !== 'DITERIMA_ADMIN' && doc.status !== 'DISERAHKAN_PENGOLAH') {
      return { ok: false, reason: 'Dokumen hanya bisa diretur dari DITERIMA_ADMIN atau DISERAHKAN_PENGOLAH.' };
    }
    if (!catatan) return { ok: false, reason: 'Catatan retur wajib diisi.' };
    return { ok: true, nextStatus: 'PERLU_KONFIRMASI' };
  }
  if (aksi === 'KOREKSI') {
    if (!catatan) return { ok: false, reason: 'Catatan koreksi wajib diisi.' };
    let allowed = null;
    if (doc.status === 'SELESAI_ENTRI') allowed = 'DISERAHKAN_PENGOLAH';
    else if (doc.status === 'DISERAHKAN_PENGOLAH') allowed = 'DITERIMA_ADMIN';
    else if (doc.status === 'DITERIMA_ADMIN') allowed = 'BELUM_MASUK';
    else if (doc.status === 'PERLU_KONFIRMASI') allowed = doc.status_sebelumnya || 'DITERIMA_ADMIN';
    if (!allowed) return { ok: false, reason: 'Dokumen sudah di status awal.' };
    if (targetStatus && targetStatus !== allowed) {
      return { ok: false, reason: 'Koreksi hanya mengizinkan rollback 1 tahap ke ' + allowed };
    }
    return { ok: true, nextStatus: allowed };
  }
  return { ok: false, reason: 'Aksi tidak dikenal: ' + aksi };
}

function generateGasBatchCode(aksi, tw, nowStr) {
  const prefixMap = {
    TERIMA_ADMIN: 'RCV',
    SERAH_PENGOLAH: 'DST',
    SELESAI_ENTRI: 'ENT',
    RETUR_PML: 'RET',
    KOREKSI: 'KOR'
  };
  const prefix = prefixMap[aksi] || 'BCH';
  const ymd = nowStr.slice(0, 10).replace(/-/g, '');
  const rnd = String(Math.floor(100 + Math.random() * 900));
  return prefix + '-TW' + tw + '-' + ymd + '-' + rnd;
}

function handleUpsertRutaBulk(user, body) {
  if (user.peran_boba !== 'ADMIN_IPDS') {
    return jsonOut({ ok: false, error: 'Hanya Admin IPDS yang berhak mengelola sampel rumah tangga.' });
  }
  const rows = Array.isArray(body.rows) ? body.rows : [];
  if (rows.length === 0) return jsonOut({ ok: false, error: 'Data rumah tangga kosong.' });

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const rutaSh = ss.getSheetByName(BOBA_CONFIG.SHEETS.RUTA);
  const statusSh = ss.getSheetByName(BOBA_CONFIG.SHEETS.STATUS);
  const replaceId = String(body.replace_id_ruta || '').trim();

  const existingRutas = readObjects(BOBA_CONFIG.SHEETS.RUTA);
  const existingDocs = readObjects(BOBA_CONFIG.SHEETS.STATUS);

  if (replaceId) {
    const oldRuta = existingRutas.find((r) => r.id_ruta === replaceId);
    if (!oldRuta) return jsonOut({ ok: false, error: 'Ruta lama tidak ditemukan: ' + replaceId });
    const statusCol = HEADERS.Master_Ruta.indexOf('status_sampel') + 1;
    rutaSh.getRange(oldRuta._rowIndex, statusCol).setValue('DIGANTI');

    const aktifCol = HEADERS.Status_Dokumen.indexOf('aktif') + 1;
    existingDocs.forEach((d) => {
      if (d.id_ruta === replaceId) statusSh.getRange(d._rowIndex, aktifCol).setValue(false);
    });
  }

  const rutaById = {};
  existingRutas.forEach((r) => { rutaById[r.id_ruta] = r; });

  const newRutaRows = [];
  const newDocRows = [];
  const nowStr = nowWib();

  rows.forEach((r) => {
    const normalized = {
      id_ruta: r.id_ruta || ('TW' + r.triwulan + '-' + r.nks + '-' + r.nus),
      triwulan: Number(r.triwulan),
      tahun_kegiatan: Number(r.tahun_kegiatan || 2027),
      kode_kec: String(r.kode_kec || ''),
      nama_kec: String(r.nama_kec || ''),
      kode_desa: String(r.kode_desa || ''),
      nama_desa: String(r.nama_desa || ''),
      kode_sls: String(r.kode_sls || ''),
      nama_sls: String(r.nama_sls || ''),
      nks: String(r.nks || ''),
      nus: String(r.nus || '').padStart(3, '0'),
      jenis_sampel: replaceId ? 'Pengganti' : (r.jenis_sampel || 'Utama'),
      status_sampel: 'AKTIF',
      nus_diganti: String(r.nus_diganti || ''),
      kasus_recall: String(r.kasus_recall || 'Normal'),
      nama_krt: String(r.nama_krt || ''),
      alamat: String(r.alamat || ''),
      pml_id: String(r.pml_id || ''),
      pml_nama: String(r.pml_nama || ''),
      ppl_nama: String(r.ppl_nama || ''),
      kode_petugas: String(r.kode_petugas || ''),
      catatan: String(r.catatan || '')
    };

    if (rutaById[normalized.id_ruta]) {
      const targetRow = rutaById[normalized.id_ruta]._rowIndex;
      const values = HEADERS.Master_Ruta.map((h) => normalized[h]);
      rutaSh.getRange(targetRow, 1, 1, HEADERS.Master_Ruta.length).setValues([values]);
    } else {
      newRutaRows.push(HEADERS.Master_Ruta.map((h) => normalized[h]));
      DOC_TYPES.forEach((dt) => {
        newDocRows.push([
          normalized.id_ruta + '__' + dt,
          normalized.id_ruta,
          normalized.triwulan,
          normalized.nks,
          normalized.nus,
          dt,
          true,
          'BELUM_MASUK',
          '', '', '', '', '', '', '', '', '', '', '', '', nowStr
        ]);
      });
    }
  });

  if (newRutaRows.length > 0) {
    rutaSh.getRange(rutaSh.getLastRow() + 1, 1, newRutaRows.length, HEADERS.Master_Ruta.length).setValues(newRutaRows);
  }
  if (newDocRows.length > 0) {
    statusSh.getRange(statusSh.getLastRow() + 1, 1, newDocRows.length, HEADERS.Status_Dokumen.length).setValues(newDocRows);
  }

  return jsonOut({ ok: true, insertedRutas: newRutaRows.length, insertedDocs: newDocRows.length });
}

function handleUpdatePegawai(user, body) {
  if (user.peran_boba !== 'ADMIN_IPDS') {
    return jsonOut({ ok: false, error: 'Hanya Admin IPDS yang berhak mengubah data pegawai.' });
  }
  const p = body.pegawai || {};
  const list = readObjects(BOBA_CONFIG.SHEETS.PEGAWAI);
  const found = list.find((item) => item.id_pegawai === p.id_pegawai);
  if (!found) return jsonOut({ ok: false, error: 'Pegawai tidak ditemukan.' });

  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(BOBA_CONFIG.SHEETS.PEGAWAI);
  const updated = [
    found.id_pegawai,
    p.nama || found.nama,
    p.username || found.username,
    p.tim || found.tim,
    p.peran_boba || found.peran_boba,
    p.pin_akses ? String(p.pin_akses) : String(found.pin_akses),
    p.aktif !== undefined ? Boolean(p.aktif) : Boolean(found.aktif)
  ];
  sh.getRange(found._rowIndex, 1, 1, HEADERS.Master_Pegawai.length).setValues([updated]);
  return jsonOut({ ok: true });
}
