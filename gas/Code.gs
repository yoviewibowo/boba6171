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
  SPREADSHEET_ID: '1IdOCKlSrY5WrIroUJWicLG2QyypbNyG0l_9qq3tZUAg',
  TZ: 'Asia/Pontianak',
  TOKEN_TTL_SECONDS: 43200, // 12 jam
  DEFAULT_PIN: '617100',
  SHEETS: {
    PEGAWAI: 'Master_Pegawai',
    MITRA: 'Master_Mitra',
    RUTA: 'Master_Ruta',
    STATUS: 'Status_Dokumen',
    LOG: 'Log_Batching',
    REKAP: 'Rekap_Triwulan'
  }
};

const DOC_TYPES = ['BL-1', 'BL-2', 'BL-3', 'LK', 'S'];

const HEADERS = {
  Master_Pegawai: ['id_pegawai', 'nama', 'username', 'tim', 'peran_boba', 'pin_akses', 'aktif'],
  Master_Mitra: ['id_mitra', 'nama', 'username', 'sobat_id', 'kode_petugas', 'tim', 'peran_boba', 'pin_akses', 'aktif'],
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
  ['PEG-32', 'Yovi Iswanto Wibowo, S.Tr.Stat.', 'yovi.wibowo', 'IPDS', 'ADMIN_IPDS', BOBA_CONFIG.DEFAULT_PIN, true],
  ['PEG-33', 'Yuarma Angguning Rani, A.Md.', 'yuarma', 'DISTRIBUSI', 'PENGOLAH', BOBA_CONFIG.DEFAULT_PIN, true],
  ['PEG-34', 'Yuni Sriwinarni', 'sriwinarni', 'IPDS', 'ADMIN_IPDS', BOBA_CONFIG.DEFAULT_PIN, true],
  ['PEG-35', 'Hadis Silvia', 'hadissilvia-pppk', 'PPPK', 'PENGOLAH', BOBA_CONFIG.DEFAULT_PIN, true],
  ['PEG-36', 'Lukas Sigit Setiaji', 'lukassetiaji-pppk', 'PPPK', 'PENGOLAH', BOBA_CONFIG.DEFAULT_PIN, true],
  ['PEG-37', 'Suratini', 'suratini-pppk', 'PPPK', 'PENGOLAH', BOBA_CONFIG.DEFAULT_PIN, true]
];

const INITIAL_MITRA = [
  ['MTR-01', 'Rendra Pratama', 'rendra.mitra', '61710101', '', 'MITRA PENGOLAHAN', 'PENGOLAH', BOBA_CONFIG.DEFAULT_PIN, true],
  ['MTR-02', 'Siti Rahmawati', 'siti.rahma', '61710102', '', 'MITRA PENGOLAHAN', 'PENGOLAH', BOBA_CONFIG.DEFAULT_PIN, true],
  ['MTR-03', 'Faisal Akbar', 'faisal.akbar', '61710103', '', 'MITRA PENGOLAHAN', 'PENGOLAH', BOBA_CONFIG.DEFAULT_PIN, true],
  ['MTR-04', 'Novianti Putri', 'novianti.putri', '61710104', '', 'MITRA PENGOLAHAN', 'PENGOLAH', BOBA_CONFIG.DEFAULT_PIN, true],
  ['MTR-05', 'Wahyu Hidayat', 'wahyu.hidayat', '61710105', '', 'MITRA PENGOLAHAN', 'PENGOLAH', BOBA_CONFIG.DEFAULT_PIN, true],
  ['MTR-06', 'Dina Marlina', 'dina.marlina', '61710106', '', 'MITRA PENGOLAHAN', 'PENGOLAH', BOBA_CONFIG.DEFAULT_PIN, true],
  ['MTR-07', 'Arif Budiman', 'arif.budiman', '61710107', '', 'MITRA PENGOLAHAN', 'PENGOLAH', BOBA_CONFIG.DEFAULT_PIN, true],
  ['MTR-08', 'Maya Kartika', 'maya.kartika', '61710108', '', 'MITRA PENGOLAHAN', 'PENGOLAH', BOBA_CONFIG.DEFAULT_PIN, true],
  ['PPL-01', 'Rizky Pratama', 'rizky.ppl', '61710201', '01001', 'MITRA PPL', 'PPL', BOBA_CONFIG.DEFAULT_PIN, true],
  ['PPL-02', 'Sinta Maharani', 'sinta.ppl', '61710202', '02001', 'MITRA PPL', 'PPL', BOBA_CONFIG.DEFAULT_PIN, true],
  ['PPL-03', 'Dian Saputra', 'dian.ppl', '61710203', '03001', 'MITRA PPL', 'PPL', BOBA_CONFIG.DEFAULT_PIN, true],
  ['PPL-04', 'Mega Utami', 'mega.ppl', '61710204', '04001', 'MITRA PPL', 'PPL', BOBA_CONFIG.DEFAULT_PIN, true],
  ['PPL-05', 'Andri Kusuma', 'andri.ppl', '61710205', '05001', 'MITRA PPL', 'PPL', BOBA_CONFIG.DEFAULT_PIN, true],
  ['PPL-06', 'Novi Anggraini', 'novi.ppl', '61710206', '06001', 'MITRA PPL', 'PPL', BOBA_CONFIG.DEFAULT_PIN, true]
];

function getDbSpreadsheet() {
  return SpreadsheetApp.getActiveSpreadsheet() || SpreadsheetApp.openById(BOBA_CONFIG.SPREADSHEET_ID);
}

function setupInitialSheets() {
  const ss = getDbSpreadsheet();

  Object.keys(HEADERS).forEach((name) => {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    if (sh.getLastRow() === 0) {
      sh.appendRow(HEADERS[name]);
      sh.setFrozenRows(1);
      sh.getRange(1, 1, 1, HEADERS[name].length).setFontWeight('bold').setBackground('#4A2B18').setFontColor('#FFFFFF');
    }
  });

  const pegSh = ss.getSheetByName(BOBA_CONFIG.SHEETS.PEGAWAI);
  pegSh.getRange('F:F').setNumberFormat('@');
  if (pegSh.getLastRow() <= 1) {
    const pegRange = pegSh.getRange(2, 1, INITIAL_PEGAWAI.length, HEADERS.Master_Pegawai.length);
    pegRange.setNumberFormat('@');
    pegRange.setValues(INITIAL_PEGAWAI);
    pegSh.getRange(2, 7, INITIAL_PEGAWAI.length, 1).setNumberFormat('0');
  }

  const mitraSh = ss.getSheetByName(BOBA_CONFIG.SHEETS.MITRA);
  ['D:E', 'H:H'].forEach((col) => mitraSh.getRange(col).setNumberFormat('@'));
  if (mitraSh.getLastRow() <= 1) {
    const mitraRange = mitraSh.getRange(2, 1, INITIAL_MITRA.length, HEADERS.Master_Mitra.length);
    mitraRange.setNumberFormat('@');
    mitraRange.setValues(INITIAL_MITRA);
    mitraSh.getRange(2, 9, INITIAL_MITRA.length, 1).setNumberFormat('0');
  }

  const rutaSh = ss.getSheetByName(BOBA_CONFIG.SHEETS.RUTA);
  ['D:D', 'F:F', 'H:H', 'J:K', 'N:N', 'U:U'].forEach((col) => rutaSh.getRange(col).setNumberFormat('@'));

  const statusSh = ss.getSheetByName(BOBA_CONFIG.SHEETS.STATUS);
  ['D:E', 'J:J', 'N:N', 'R:R', 'U:U'].forEach((col) => statusSh.getRange(col).setNumberFormat('@'));

  const logSh = ss.getSheetByName(BOBA_CONFIG.SHEETS.LOG);
  ['B:B', 'F:G'].forEach((col) => logSh.getRange(col).setNumberFormat('@'));

  let rekap = ss.getSheetByName(BOBA_CONFIG.SHEETS.REKAP);
  if (!rekap) rekap = ss.insertSheet(BOBA_CONFIG.SHEETS.REKAP);
  rekap.clear();

  const rekapHeader = [
    'Triwulan', 'Jenis Dokumen', 'Target Aktif', 'Belum Masuk',
    'Diterima Admin', 'Di Pengolah', 'Selesai Entri', 'Konfirmasi PML', '% Masuk/Proses'
  ];
  rekap.appendRow(rekapHeader);
  rekap.setFrozenRows(1);
  rekap.getRange(1, 1, 1, rekapHeader.length).setFontWeight('bold').setBackground('#4A2B18').setFontColor('#FFFFFF');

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
      if (action === 'upsertMitra') return handleUpsertMitra(user, body);
      if (action === 'upsertMitraBulk') return handleUpsertMitraBulk(user, body);
      if (action === 'changePin') return handleChangePin(user, body);
      if (action === 'resetPin') return handleResetPin(user, body);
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
  const sh = getDbSpreadsheet().getSheetByName(sheetName);
  if (!sh || sh.getLastRow() <= 1) return [];
  const values = sh.getDataRange().getValues();
  const headers = values[0].map(String);
  const rows = [];
  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    if (row.every((v) => v === '' || v === null)) continue;
    const obj = { _rowIndex: i + 1 };
    headers.forEach((h, idx) => {
      const val = row[idx];
      obj[h] = val instanceof Date ? Utilities.formatDate(val, BOBA_CONFIG.TZ, 'yyyy-MM-dd HH:mm:ss') : val;
    });
    rows.push(obj);
  }
  return rows;
}

function padText(val, len) {
  const s = String(val === null || val === undefined ? '' : val).trim();
  if (!s) return '';
  return s.padStart(len, '0');
}

function handleLogin(body) {
  const identifier = String(body.identifier || '').trim().toLowerCase();
  const pin = String(body.pin || '').trim();
  if (!identifier || !pin) {
    return jsonOut({ ok: false, error: 'Username/ID Pegawai dan PIN wajib diisi.' });
  }

  const pegawaiList = readObjects(BOBA_CONFIG.SHEETS.PEGAWAI);
  const mitraList = readObjects(BOBA_CONFIG.SHEETS.MITRA);
  const allAccounts = pegawaiList
    .map((p) => ({ raw: p, kategori: 'ORGANIK' }))
    .concat(mitraList.map((m) => ({ raw: m, kategori: 'MITRA' })));

  const matched = allAccounts.find(({ raw }) => {
    const idVal = String(raw.id_pegawai || raw.id_mitra || '').trim().toLowerCase();
    const userVal = String(raw.username || '').trim().toLowerCase();
    return (idVal === identifier || userVal === identifier) && (raw.aktif === true || String(raw.aktif).toUpperCase() === 'TRUE');
  });

  if (!matched || String(matched.raw.pin_akses || '').trim() !== pin) {
    return jsonOut({ ok: false, error: 'Username/ID atau PIN tidak sesuai.' });
  }
  if (matched.kategori === 'MITRA' && String(matched.raw.peran_boba || '').toUpperCase() === 'PPL') {
    return jsonOut({ ok: false, error: 'Akun Mitra PPL tidak memerlukan login aplikasi; pencatatan batch dilakukan melalui PML dan Admin IPDS.' });
  }

  const safeUser = matched.kategori === 'MITRA' ? sanitizeMitra(matched.raw) : sanitizePegawai(matched.raw);
  const token = Utilities.getUuid();
  CacheService.getScriptCache().put('tok_' + token, safeUser.id_pegawai, BOBA_CONFIG.TOKEN_TTL_SECONDS);
  return jsonOut({ ok: true, token, user: safeUser });
}

function verifyToken(token) {
  if (!token) return null;
  const userId = CacheService.getScriptCache().get('tok_' + String(token));
  if (!userId) return null;
  const uid = String(userId).trim();
  const pegawaiList = readObjects(BOBA_CONFIG.SHEETS.PEGAWAI);
  const foundPeg = pegawaiList.find((p) => String(p.id_pegawai || '').trim() === uid);
  if (foundPeg) {
    const isAktif = foundPeg.aktif === true || String(foundPeg.aktif).toUpperCase() === 'TRUE';
    return isAktif ? sanitizePegawai(foundPeg) : null;
  }
  const mitraList = readObjects(BOBA_CONFIG.SHEETS.MITRA);
  const foundMitra = mitraList.find((m) => String(m.id_mitra || '').trim() === uid);
  if (foundMitra) {
    const isAktif = foundMitra.aktif === true || String(foundMitra.aktif).toUpperCase() === 'TRUE';
    return isAktif ? sanitizeMitra(foundMitra) : null;
  }
  return null;
}

function sanitizePegawai(p) {
  return {
    id_pegawai: String(p.id_pegawai || ''),
    nama: String(p.nama || ''),
    username: String(p.username || ''),
    tim: String(p.tim || ''),
    kategori: 'ORGANIK',
    peran_boba: String(p.peran_boba || 'VIEWER'),
    aktif: p.aktif === true || String(p.aktif).toUpperCase() === 'TRUE'
  };
}

function sanitizeMitra(m) {
  const id = String(m.id_mitra || '');
  return {
    id_mitra: id,
    id_pegawai: id,
    nama: String(m.nama || ''),
    username: String(m.username || ''),
    sobat_id: String(m.sobat_id || ''),
    kode_petugas: padText(m.kode_petugas, 5),
    kategori: 'MITRA',
    tim: String(m.tim || (String(m.peran_boba) === 'PPL' ? 'MITRA PPL' : 'MITRA PENGOLAHAN')),
    peran_boba: String(m.peran_boba || 'PENGOLAH'),
    aktif: m.aktif === true || String(m.aktif).toUpperCase() === 'TRUE'
  };
}

function handleBootstrap(user, triwulan) {
  const pegawai = readObjects(BOBA_CONFIG.SHEETS.PEGAWAI).map(sanitizePegawai);
  const mitra = readObjects(BOBA_CONFIG.SHEETS.MITRA).map(sanitizeMitra);
  let rutas = readObjects(BOBA_CONFIG.SHEETS.RUTA).map((r) => {
    delete r._rowIndex;
    r.triwulan = Number(r.triwulan);
    r.tahun_kegiatan = Number(r.tahun_kegiatan || 2027);
    r.kode_kec = padText(r.kode_kec, 3);
    r.kode_desa = padText(r.kode_desa, 3);
    r.kode_sls = padText(r.kode_sls, 5);
    r.nks = String(r.nks || '');
    r.nus = padText(r.nus, 3);
    r.nus_diganti = padText(r.nus_diganti, 3);
    r.kode_petugas = padText(r.kode_petugas, 5);
    return r;
  });
  let docs = readObjects(BOBA_CONFIG.SHEETS.STATUS).map((d) => {
    delete d._rowIndex;
    d.triwulan = Number(d.triwulan);
    d.nks = String(d.nks || '');
    d.nus = padText(d.nus, 3);
    d.aktif = d.aktif === true || String(d.aktif).toUpperCase() === 'TRUE';
    return d;
  });
  let logs = readObjects(BOBA_CONFIG.SHEETS.LOG).map((l) => {
    delete l._rowIndex;
    l.triwulan = Number(l.triwulan);
    l.nks = String(l.nks || '');
    l.nus = padText(l.nus, 3);
    l.timestamp_server = String(l.timestamp_server || '');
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
    mitra,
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

  const ss = getDbSpreadsheet();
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
      if (prev === 'PERLU_KONFIRMASI') {
        d.tgl_serah_pengolah = '';
        d.admin_penyerah_nama = '';
        d.pengolah_nama = '';
        d.batch_serah_kode = '';
        d.tgl_selesai_entri = '';
        d.pengolah_selesai_nama = '';
      }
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
    const stRange = statusSh.getRange(d._rowIndex, 1, 1, statusHeaders.length);
    stRange.setValues([rowValues]);
    statusSh.getRange(d._rowIndex, 4, 1, 2).setNumberFormat('@');
    statusSh.getRange(d._rowIndex, 10, 1, 1).setNumberFormat('@');
    statusSh.getRange(d._rowIndex, 14, 1, 1).setNumberFormat('@');
    statusSh.getRange(d._rowIndex, 18, 1, 1).setNumberFormat('@');
    statusSh.getRange(d._rowIndex, 21, 1, 1).setNumberFormat('@');

    const ruta = rutaMap[d.id_ruta] || {};
    const resolvedPihak =
      aksi === 'SELESAI_ENTRI'
        ? (counterparty || d.pengolah_selesai_nama || d.pengolah_nama || user.nama)
        : aksi === 'KOREKSI'
        ? (counterparty || d.pengolah_nama || ruta.pml_nama || '')
        : (counterparty || ruta.pml_nama || d.pengolah_nama || '');

    newLogRows.push([
      'LOG-' + Date.now() + '-' + (idx + 1),
      nowStr,
      batchCode,
      d.triwulan,
      d.id_ruta,
      String(d.nks || ''),
      padText(d.nus, 3),
      ruta.nama_krt || '',
      d.jenis_dok,
      aksi,
      prev,
      next,
      user.id_pegawai,
      user.nama,
      resolvedPihak,
      catatan
    ]);
  });

  if (newLogRows.length > 0) {
    const startLogRow = logSh.getLastRow() + 1;
    logSh.getRange(startLogRow, 1, newLogRows.length, HEADERS.Log_Batching.length).setValues(newLogRows);
    logSh.getRange(startLogRow, 2, newLogRows.length, 1).setNumberFormat('@');
    logSh.getRange(startLogRow, 6, newLogRows.length, 2).setNumberFormat('@');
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

  const ss = getDbSpreadsheet();
  const rutaSh = ss.getSheetByName(BOBA_CONFIG.SHEETS.RUTA);
  const statusSh = ss.getSheetByName(BOBA_CONFIG.SHEETS.STATUS);
  const replaceId = String(body.replace_id_ruta || '').trim();

  const existingRutas = readObjects(BOBA_CONFIG.SHEETS.RUTA);
  const existingDocs = readObjects(BOBA_CONFIG.SHEETS.STATUS);

  const rutaById = {};
  existingRutas.forEach((r) => { rutaById[r.id_ruta] = r; });

  const normalizedRows = [];
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const tw = Number(r.triwulan);
    const nks = String(r.nks || '').trim();
    const nus = padText(r.nus, 3);
    const namaKrt = String(r.nama_krt || '').trim();
    if ([1, 2, 3, 4].indexOf(tw) === -1 || !nks || !nus || !namaKrt) {
      return jsonOut({ ok: false, error: 'Baris ke-' + (i + 1) + ': triwulan (1-4), nks, nus, dan nama_krt wajib diisi.' });
    }
    const idRuta = String(r.id_ruta || ('TW' + tw + '-' + nks + '-' + nus)).trim();
    normalizedRows.push({
      id_ruta: idRuta,
      triwulan: tw,
      tahun_kegiatan: Number(r.tahun_kegiatan || 2027),
      kode_kec: padText(r.kode_kec || '010', 3),
      nama_kec: String(r.nama_kec || ''),
      kode_desa: padText(r.kode_desa || '001', 3),
      nama_desa: String(r.nama_desa || ''),
      kode_sls: padText(r.kode_sls || '00100', 5),
      nama_sls: String(r.nama_sls || ''),
      nks: nks,
      nus: nus,
      jenis_sampel: replaceId ? 'Pengganti' : (r.jenis_sampel || 'Utama'),
      status_sampel: 'AKTIF',
      nus_diganti: padText(r.nus_diganti, 3),
      kasus_recall: String(r.kasus_recall || 'Normal'),
      nama_krt: namaKrt,
      alamat: String(r.alamat || ''),
      pml_id: String(r.pml_id || ''),
      pml_nama: String(r.pml_nama || ''),
      ppl_nama: String(r.ppl_nama || ''),
      kode_petugas: padText(r.kode_petugas, 5),
      catatan: String(r.catatan || '')
    });
  }

  if (replaceId) {
    const oldRuta = rutaById[replaceId];
    if (!oldRuta) return jsonOut({ ok: false, error: 'Ruta lama tidak ditemukan: ' + replaceId });
    if (String(oldRuta.status_sampel || 'AKTIF') !== 'AKTIF') {
      return jsonOut({ ok: false, error: 'Ruta ' + replaceId + ' sudah berstatus DIGANTI.' });
    }
    if (rutaById[normalizedRows[0].id_ruta]) {
      return jsonOut({ ok: false, error: 'ID Ruta pengganti ' + normalizedRows[0].id_ruta + ' sudah terdaftar.' });
    }

    const statusCol = HEADERS.Master_Ruta.indexOf('status_sampel') + 1;
    rutaSh.getRange(oldRuta._rowIndex, statusCol).setValue('DIGANTI');

    const aktifCol = HEADERS.Status_Dokumen.indexOf('aktif') + 1;
    existingDocs.forEach((d) => {
      if (d.id_ruta === replaceId) statusSh.getRange(d._rowIndex, aktifCol).setValue(false);
    });
  }

  const newRutaRows = [];
  const newDocRows = [];
  const queuedIds = {};
  const nowStr = nowWib();

  normalizedRows.forEach((normalized) => {
    if (rutaById[normalized.id_ruta]) {
      const existing = rutaById[normalized.id_ruta];
      if (!replaceId && existing.status_sampel) {
        normalized.status_sampel = String(existing.status_sampel);
      }
      const targetRow = existing._rowIndex;
      const values = HEADERS.Master_Ruta.map((h) => normalized[h]);
      rutaSh.getRange(targetRow, 1, 1, HEADERS.Master_Ruta.length).setValues([values]);
      formatRutaTextCols(rutaSh, targetRow, 1);
    } else if (!queuedIds[normalized.id_ruta]) {
      queuedIds[normalized.id_ruta] = true;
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
    const startR = rutaSh.getLastRow() + 1;
    rutaSh.getRange(startR, 1, newRutaRows.length, HEADERS.Master_Ruta.length).setValues(newRutaRows);
    formatRutaTextCols(rutaSh, startR, newRutaRows.length);
  }
  if (newDocRows.length > 0) {
    const startD = statusSh.getLastRow() + 1;
    statusSh.getRange(startD, 1, newDocRows.length, HEADERS.Status_Dokumen.length).setValues(newDocRows);
    statusSh.getRange(startD, 4, newDocRows.length, 2).setNumberFormat('@');
    statusSh.getRange(startD, 21, newDocRows.length, 1).setNumberFormat('@');
  }

  return jsonOut({ ok: true, insertedRutas: newRutaRows.length, insertedDocs: newDocRows.length });
}

function formatRutaTextCols(rutaSh, startRow, numRows) {
  [4, 6, 8, 10, 11, 14, 21].forEach((colIdx) => {
    rutaSh.getRange(startRow, colIdx, numRows, 1).setNumberFormat('@');
  });
}

function handleUpdatePegawai(user, body) {
  if (user.peran_boba !== 'ADMIN_IPDS') {
    return jsonOut({ ok: false, error: 'Hanya Admin IPDS yang berhak mengubah data pegawai.' });
  }
  const p = body.pegawai || {};
  const list = readObjects(BOBA_CONFIG.SHEETS.PEGAWAI);
  const found = list.find((item) => item.id_pegawai === p.id_pegawai);
  if (!found) return jsonOut({ ok: false, error: 'Pegawai tidak ditemukan.' });

  const currentAktif = found.aktif === true || String(found.aktif).toUpperCase() === 'TRUE';
  const nextAktif = p.aktif !== undefined ? (p.aktif === true || String(p.aktif).toUpperCase() === 'TRUE') : currentAktif;

  const sh = getDbSpreadsheet().getSheetByName(BOBA_CONFIG.SHEETS.PEGAWAI);
  const updated = [
    found.id_pegawai,
    p.nama || found.nama,
    p.username || found.username,
    p.tim || found.tim,
    p.peran_boba || found.peran_boba,
    p.pin_akses ? String(p.pin_akses) : String(found.pin_akses),
    nextAktif
  ];
  sh.getRange(found._rowIndex, 1, 1, HEADERS.Master_Pegawai.length).setValues([updated]);
  sh.getRange(found._rowIndex, 6, 1, 1).setNumberFormat('@');
  return jsonOut({ ok: true });
}

function handleUpsertMitra(user, body) {
  if (user.peran_boba !== 'ADMIN_IPDS') {
    return jsonOut({ ok: false, error: 'Hanya Admin IPDS yang berhak mengelola Mitra Statistik.' });
  }
  const m = body.mitra || {};
  const list = readObjects(BOBA_CONFIG.SHEETS.MITRA);
  const sh = getDbSpreadsheet().getSheetByName(BOBA_CONFIG.SHEETS.MITRA);
  const targetId = String(m.id_mitra || m.id_pegawai || '').trim();
  const found = targetId ? list.find((item) => String(item.id_mitra || '').trim() === targetId) : null;

  if (found) {
    const currentAktif = found.aktif === true || String(found.aktif).toUpperCase() === 'TRUE';
    const nextAktif = m.aktif !== undefined ? (m.aktif === true || String(m.aktif).toUpperCase() === 'TRUE') : currentAktif;
    const nextPeran = m.peran_boba || found.peran_boba || 'PENGOLAH';
    const updated = [
      found.id_mitra,
      m.nama || found.nama,
      m.username || found.username,
      m.sobat_id !== undefined ? String(m.sobat_id) : String(found.sobat_id || ''),
      m.kode_petugas !== undefined ? padText(m.kode_petugas, 5) : padText(found.kode_petugas, 5),
      m.tim || (nextPeran === 'PPL' ? 'MITRA PPL' : 'MITRA PENGOLAHAN'),
      nextPeran,
      m.pin_akses ? String(m.pin_akses) : String(found.pin_akses || BOBA_CONFIG.DEFAULT_PIN),
      nextAktif
    ];
    sh.getRange(found._rowIndex, 1, 1, HEADERS.Master_Mitra.length).setValues([updated]);
    sh.getRange(found._rowIndex, 4, 1, 2).setNumberFormat('@');
    sh.getRange(found._rowIndex, 8, 1, 1).setNumberFormat('@');
    return jsonOut({ ok: true });
  }

  const nama = String(m.nama || '').trim();
  const username = String(m.username || '').trim().toLowerCase();
  if (!nama || !username) {
    return jsonOut({ ok: false, error: 'Nama dan username Mitra Statistik wajib diisi.' });
  }
  const pegList = readObjects(BOBA_CONFIG.SHEETS.PEGAWAI);
  const dup = list.concat(pegList).some((x) => String(x.username || '').trim().toLowerCase() === username);
  if (dup) {
    return jsonOut({ ok: false, error: 'Username ' + username + ' sudah digunakan.' });
  }
  const peranBoba = String(m.peran_boba || '').toUpperCase() === 'PPL' ? 'PPL' : 'PENGOLAH';
  const prefix = peranBoba === 'PPL' ? 'PPL' : 'MTR';
  let maxNum = 0;
  list.forEach((x) => {
    if (String(x.id_mitra || '').indexOf(prefix + '-') !== 0) return;
    const match = String(x.id_mitra || '').match(/(\d+)$/);
    if (match) maxNum = Math.max(maxNum, Number(match[1]));
  });
  const newId = targetId || (prefix + '-' + String(maxNum + 1).padStart(2, '0'));
  const nextRow = sh.getLastRow() + 1;
  const newValues = [
    newId,
    nama,
    username,
    String(m.sobat_id || '').trim(),
    padText(m.kode_petugas, 5),
    peranBoba === 'PPL' ? 'MITRA PPL' : 'MITRA PENGOLAHAN',
    peranBoba,
    m.pin_akses ? String(m.pin_akses) : BOBA_CONFIG.DEFAULT_PIN,
    true
  ];
  sh.getRange(nextRow, 1, 1, HEADERS.Master_Mitra.length).setValues([newValues]);
  sh.getRange(nextRow, 4, 1, 2).setNumberFormat('@');
  sh.getRange(nextRow, 8, 1, 1).setNumberFormat('@');
  return jsonOut({ ok: true });
}

function handleUpsertMitraBulk(user, body) {
  if (user.peran_boba !== 'ADMIN_IPDS') {
    return jsonOut({ ok: false, error: 'Hanya Admin IPDS yang berhak mengimpor Mitra Statistik.' });
  }
  const rows = Array.isArray(body.rows) ? body.rows : [];
  if (rows.length === 0) return jsonOut({ ok: false, error: 'Data CSV Mitra kosong.' });

  const sh = getDbSpreadsheet().getSheetByName(BOBA_CONFIG.SHEETS.MITRA);
  const existing = readObjects(BOBA_CONFIG.SHEETS.MITRA);
  const pegList = readObjects(BOBA_CONFIG.SHEETS.PEGAWAI);
  const usedUsers = {};
  pegList.forEach((p) => { usedUsers[String(p.username || '').trim().toLowerCase()] = true; });
  const byUser = {};
  const byId = {};
  existing.forEach((x) => {
    const u = String(x.username || '').trim().toLowerCase();
    byUser[u] = x;
    byId[String(x.id_mitra || '').trim()] = x;
    usedUsers[u] = true;
  });

  let maxMtr = 0;
  let maxPpl = 0;
  existing.forEach((x) => {
    const id = String(x.id_mitra || '');
    const m = id.match(/(\d+)$/);
    if (!m) return;
    if (id.indexOf('PPL-') === 0) maxPpl = Math.max(maxPpl, Number(m[1]));
    else maxMtr = Math.max(maxMtr, Number(m[1]));
  });

  const newRows = [];
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const nama = String(r.nama || '').trim();
    const username = String(r.username || '').trim().toLowerCase();
    if (!nama || !username) {
      return jsonOut({ ok: false, error: 'Baris ke-' + (i + 1) + ': nama dan username wajib diisi.' });
    }
    const peranBoba = String(r.peran_boba || '').toUpperCase() === 'PPL' ? 'PPL' : 'PENGOLAH';
    const found = (r.id_mitra && byId[String(r.id_mitra).trim()]) || byUser[username];
    const aktifVal = r.aktif !== undefined ? (r.aktif === true || String(r.aktif).toUpperCase() === 'TRUE') : true;

    if (found) {
      const updated = [
        found.id_mitra,
        nama,
        username,
        r.sobat_id !== undefined ? String(r.sobat_id) : String(found.sobat_id || ''),
        r.kode_petugas !== undefined ? padText(r.kode_petugas, 5) : padText(found.kode_petugas, 5),
        peranBoba === 'PPL' ? 'MITRA PPL' : 'MITRA PENGOLAHAN',
        peranBoba,
        String(found.pin_akses || BOBA_CONFIG.DEFAULT_PIN),
        aktifVal
      ];
      sh.getRange(found._rowIndex, 1, 1, HEADERS.Master_Mitra.length).setValues([updated]);
      sh.getRange(found._rowIndex, 4, 1, 2).setNumberFormat('@');
      sh.getRange(found._rowIndex, 8, 1, 1).setNumberFormat('@');
    } else {
      if (usedUsers[username]) {
        return jsonOut({ ok: false, error: 'Username ' + username + ' sudah terdaftar.' });
      }
      usedUsers[username] = true;
      let newId = String(r.id_mitra || '').trim();
      if (!newId) {
        if (peranBoba === 'PPL') {
          maxPpl += 1;
          newId = 'PPL-' + String(maxPpl).padStart(2, '0');
        } else {
          maxMtr += 1;
          newId = 'MTR-' + String(maxMtr).padStart(2, '0');
        }
      }
      newRows.push([
        newId,
        nama,
        username,
        String(r.sobat_id || '').trim(),
        padText(r.kode_petugas, 5),
        peranBoba === 'PPL' ? 'MITRA PPL' : 'MITRA PENGOLAHAN',
        peranBoba,
        BOBA_CONFIG.DEFAULT_PIN,
        aktifVal
      ]);
    }
  }

  if (newRows.length > 0) {
    const startRow = sh.getLastRow() + 1;
    sh.getRange(startRow, 1, newRows.length, HEADERS.Master_Mitra.length).setValues(newRows);
    sh.getRange(startRow, 4, newRows.length, 2).setNumberFormat('@');
    sh.getRange(startRow, 8, newRows.length, 1).setNumberFormat('@');
    sh.getRange(startRow, 9, newRows.length, 1).setNumberFormat('0');
  }
  return jsonOut({ ok: true, inserted: newRows.length });
}

function handleChangePin(user, body) {
  const oldPin = String(body.oldPin || '').trim();
  const newPin = String(body.newPin || '').trim();
  if (!oldPin || newPin.length < 4 || newPin.length > 16) {
    return jsonOut({ ok: false, error: 'PIN lama wajib diisi dan PIN baru harus 4–16 karakter.' });
  }

  const ss = getDbSpreadsheet();
  if (user.kategori === 'MITRA') {
    const list = readObjects(BOBA_CONFIG.SHEETS.MITRA);
    const found = list.find((m) => String(m.id_mitra || '').trim() === user.id_pegawai);
    if (!found) return jsonOut({ ok: false, error: 'Akun mitra tidak ditemukan.' });
    if (String(found.pin_akses || '').trim() !== oldPin) {
      return jsonOut({ ok: false, error: 'PIN lama tidak sesuai.' });
    }
    const sh = ss.getSheetByName(BOBA_CONFIG.SHEETS.MITRA);
    const colPin = HEADERS.Master_Mitra.indexOf('pin_akses') + 1;
    const cell = sh.getRange(found._rowIndex, colPin);
    cell.setNumberFormat('@');
    cell.setValue(newPin);
    return jsonOut({ ok: true });
  }

  const list = readObjects(BOBA_CONFIG.SHEETS.PEGAWAI);
  const found = list.find((p) => String(p.id_pegawai || '').trim() === user.id_pegawai);
  if (!found) return jsonOut({ ok: false, error: 'Akun pegawai tidak ditemukan.' });
  if (String(found.pin_akses || '').trim() !== oldPin) {
    return jsonOut({ ok: false, error: 'PIN lama tidak sesuai.' });
  }
  const sh = ss.getSheetByName(BOBA_CONFIG.SHEETS.PEGAWAI);
  const colPin = HEADERS.Master_Pegawai.indexOf('pin_akses') + 1;
  const cell = sh.getRange(found._rowIndex, colPin);
  cell.setNumberFormat('@');
  cell.setValue(newPin);
  return jsonOut({ ok: true });
}

function handleResetPin(user, body) {
  if (user.peran_boba !== 'ADMIN_IPDS') {
    return jsonOut({ ok: false, error: 'Hanya Admin IPDS yang dapat mereset PIN pengguna.' });
  }
  const targetId = String(body.id_target || '').trim();
  if (!targetId) return jsonOut({ ok: false, error: 'ID target pengguna wajib diisi.' });

  const ss = getDbSpreadsheet();
  const pegList = readObjects(BOBA_CONFIG.SHEETS.PEGAWAI);
  const foundPeg = pegList.find((p) => String(p.id_pegawai || '').trim() === targetId);
  if (foundPeg) {
    const sh = ss.getSheetByName(BOBA_CONFIG.SHEETS.PEGAWAI);
    const colPin = HEADERS.Master_Pegawai.indexOf('pin_akses') + 1;
    const cell = sh.getRange(foundPeg._rowIndex, colPin);
    cell.setNumberFormat('@');
    cell.setValue(BOBA_CONFIG.DEFAULT_PIN);
    return jsonOut({ ok: true });
  }

  const mitraList = readObjects(BOBA_CONFIG.SHEETS.MITRA);
  const foundMitra = mitraList.find((m) => String(m.id_mitra || '').trim() === targetId);
  if (foundMitra) {
    const sh = ss.getSheetByName(BOBA_CONFIG.SHEETS.MITRA);
    const colPin = HEADERS.Master_Mitra.indexOf('pin_akses') + 1;
    const cell = sh.getRange(foundMitra._rowIndex, colPin);
    cell.setNumberFormat('@');
    cell.setValue(BOBA_CONFIG.DEFAULT_PIN);
    return jsonOut({ ok: true });
  }

  return jsonOut({ ok: false, error: 'Pengguna tidak ditemukan.' });
}
