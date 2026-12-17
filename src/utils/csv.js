import { DOC_TYPES, findDesaMeta, KECAMATAN_PONTIANAK } from '../constants.js';
import { padCode, padNus } from './format.js';

function detectDelimiter(headerLine) {
  const commas = (headerLine.match(/,/g) || []).length;
  const semis = (headerLine.match(/;/g) || []).length;
  return semis > commas ? ';' : ',';
}

function splitCsvLines(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;
  const clean = String(text || '').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  const firstNewline = clean.indexOf('\n');
  const firstLine = firstNewline === -1 ? clean : clean.slice(0, firstNewline);
  const delim = detectDelimiter(firstLine);

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delim) {
      row.push(cell);
      cell = '';
    } else if (ch === '\n') {
      row.push(cell);
      if (row.some((c) => c.trim() !== '')) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    if (row.some((c) => c.trim() !== '')) rows.push(row);
  }
  return rows;
}

function csvSafeCell(value) {
  let s = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(s)) {
    s = "'" + s;
  }
  if (/[",\n;]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function toCsv(headers, rows) {
  const lines = [headers.map(csvSafeCell).join(',')];
  for (const r of rows) {
    lines.push(r.map(csvSafeCell).join(','));
  }
  return '\uFEFF' + lines.join('\n');
}

export function parseRutaCsv(csvText) {
  const matrix = splitCsvLines(csvText);
  if (matrix.length < 2) {
    return { ok: false, rows: [], errors: ['File CSV kosong atau tidak memiliki baris data.'] };
  }

  const headers = matrix[0].map((h) => h.trim().toLowerCase());
  const required = ['triwulan', 'nks', 'nus', 'nama_krt'];
  const missingCols = required.filter((col) => !headers.includes(col));
  if (missingCols.length > 0) {
    return { ok: false, rows: [], errors: [`Kolom wajib tidak ditemukan: ${missingCols.join(', ')}`] };
  }

  const rows = [];
  const errors = [];

  for (let i = 1; i < matrix.length; i++) {
    const line = matrix[i];
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = (line[idx] ?? '').trim();
    });

    const tw = Number(obj.triwulan);
    const nks = obj.nks;
    const nus = padNus(obj.nus);
    const namaKrt = obj.nama_krt;

    if (![1, 2, 3, 4].includes(tw) || !nks || !nus || !namaKrt) {
      errors.push(`Baris ${i + 1}: triwulan (1-4), nks, nus, dan nama_krt wajib diisi.`);
      continue;
    }

    const kodeKec = padCode(obj.kode_kec || '010', 3);
    const kodeDesa = padCode(obj.kode_desa || '001', 3);
    const desaMeta = findDesaMeta(kodeKec, kodeDesa);
    const kecMeta = KECAMATAN_PONTIANAK.find((k) => k.kode === kodeKec);

    rows.push({
      id_ruta: obj.id_ruta || `TW${tw}-${nks}-${nus}`,
      triwulan: tw,
      tahun_kegiatan: Number(obj.tahun_kegiatan || 2027),
      kode_kec: kodeKec,
      nama_kec: obj.nama_kec || desaMeta?.nama_kec || kecMeta?.nama || '',
      kode_desa: kodeDesa,
      nama_desa: obj.nama_desa || desaMeta?.nama_desa || '',
      kode_sls: padCode(obj.kode_sls || '00100', 5),
      nama_sls: obj.nama_sls || '',
      nks,
      nus,
      jenis_sampel: obj.jenis_sampel || 'Utama',
      status_sampel: obj.status_sampel || 'AKTIF',
      nus_diganti: obj.nus_diganti ? padNus(obj.nus_diganti) : '',
      kasus_recall: obj.kasus_recall || 'Normal',
      nama_krt: namaKrt,
      alamat: obj.alamat || '',
      pml_id: obj.pml_id || '',
      pml_nama: obj.pml_nama || '',
      ppl_nama: obj.ppl_nama || '',
      kode_petugas: obj.kode_petugas || '',
      catatan: obj.catatan || ''
    });
  }

  return { ok: errors.length === 0, rows, errors };
}

export function exportStatusCsv(rutas, docs) {
  const docMap = new Map();
  for (const d of docs) {
    if (d.aktif) docMap.set(`${d.id_ruta}__${d.jenis_dok}`, d);
  }

  const headers = [
    'triwulan', 'id_ruta', 'kode_kec', 'nama_kec', 'nama_desa', 'kode_sls', 'nks', 'nus',
    'jenis_sampel', 'status_sampel', 'nus_diganti', 'nama_krt', 'pml_nama', 'ppl_nama',
    ...DOC_TYPES.flatMap((dt) => [`${dt}_status`, `${dt}_tgl_terima_admin`, `${dt}_tgl_serah_pengolah`, `${dt}_pengolah`])
  ];

  const rows = rutas.map((r) => [
    r.triwulan, r.id_ruta, r.kode_kec, r.nama_kec, r.nama_desa, r.kode_sls, r.nks, r.nus,
    r.jenis_sampel, r.status_sampel, r.nus_diganti, r.nama_krt, r.pml_nama, r.ppl_nama,
    ...DOC_TYPES.flatMap((dt) => {
      const d = docMap.get(`${r.id_ruta}__${dt}`);
      return d ? [d.status, d.tgl_terima_admin, d.tgl_serah_pengolah, d.pengolah_nama] : ['-', '', '', ''];
    })
  ]);

  return toCsv(headers, rows);
}

export function exportLogsCsv(logs) {
  const headers = [
    'log_id', 'timestamp_server', 'batch_kode', 'triwulan', 'id_ruta', 'nks', 'nus',
    'nama_krt', 'jenis_dok', 'aksi', 'status_awal', 'status_akhir', 'aktor_nama', 'pihak_terkait_nama', 'catatan'
  ];
  const rows = logs.map((l) => headers.map((h) => l[h] ?? ''));
  return toCsv(headers, rows);
}

export function generateTemplateCsv() {
  const headers = [
    'triwulan', 'kode_kec', 'nama_kec', 'kode_desa', 'nama_desa', 'kode_sls', 'nama_sls',
    'nks', 'nus', 'jenis_sampel', 'nus_diganti', 'kasus_recall', 'nama_krt', 'alamat',
    'pml_nama', 'ppl_nama', 'kode_petugas', 'catatan'
  ];
  const sample = [
    '1', '010', 'Pontianak Selatan', '003', 'Benua Melayu Darat', '00100', 'RT 001 / RW 001',
    '15011', '001', 'Utama', '', 'Normal', 'Contoh Kepala Ruta', 'Jl. Gajah Mada No. 1',
    'Kiki Ananda Rahmayanti, SST', 'Rizky Pratama', '01001', ''
  ];
  return toCsv(headers, [sample]);
}

function slugUsername(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.+|\.+$/g, '')
    .slice(0, 28);
}

export function parseMitraCsv(csvText) {
  const matrix = splitCsvLines(csvText);
  if (matrix.length < 2) {
    return { ok: false, rows: [], errors: ['File CSV mitra kosong atau tidak memiliki baris data.'] };
  }

  const headers = matrix[0].map((h) => h.trim().toLowerCase());
  if (!headers.includes('nama')) {
    return { ok: false, rows: [], errors: ['Kolom wajib "nama" tidak ditemukan pada CSV Mitra.'] };
  }

  const rows = [];
  const errors = [];

  for (let i = 1; i < matrix.length; i++) {
    const line = matrix[i];
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = (line[idx] ?? '').trim();
    });

    const nama = obj.nama;
    if (!nama) {
      errors.push(`Baris ${i + 1}: nama mitra wajib diisi.`);
      continue;
    }

    const rawPeran = String(obj.peran_boba || obj.peran || obj.kategori || '').trim().toUpperCase();
    const peranBoba = rawPeran === 'PPL' || rawPeran === 'MITRA PPL' ? 'PPL' : 'PENGOLAH';
    const kodePetugas = obj.kode_petugas ? padCode(obj.kode_petugas, 5) : '';
    const username = (obj.username || slugUsername(nama) || `mitra.${i}`).toLowerCase();
    const aktif = obj.aktif === '' || obj.aktif === undefined
      ? true
      : ['TRUE', '1', 'YA', 'AKTIF'].includes(String(obj.aktif).trim().toUpperCase());

    rows.push({
      id_mitra: obj.id_mitra || '',
      nama,
      username,
      sobat_id: obj.sobat_id || '',
      kode_petugas: kodePetugas,
      kategori: 'MITRA',
      tim: peranBoba === 'PPL' ? 'MITRA PPL' : 'MITRA PENGOLAHAN',
      peran_boba: peranBoba,
      aktif
    });
  }

  return { ok: errors.length === 0, rows, errors };
}

export function generateMitraTemplateCsv() {
  const headers = ['nama', 'peran_boba', 'username', 'sobat_id', 'kode_petugas', 'aktif'];
  const sampleRows = [
    ['Andi Gunawan', 'PENGOLAH', 'andi.mitra', '61710109', '', 'TRUE'],
    ['Sari Dewi', 'PPL', 'sari.ppl', '61710207', '01002', 'TRUE']
  ];
  return toCsv(headers, sampleRows);
}
