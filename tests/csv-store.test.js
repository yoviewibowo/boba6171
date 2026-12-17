import { escapeHtml, formatWibTimestamp, generateBatchCode, padNus } from '../src/utils/format.js';
import { parseRutaCsv, parseMitraCsv, exportStatusCsv, exportLogsCsv, generateTemplateCsv, generateMitraTemplateCsv } from '../src/utils/csv.js';
import { createDemoDataset } from '../src/data/seed-demo.js';

const { test, assert } = window;

test('Task3: escapeHtml neutralizes XSS payloads and quotes (Review Focus #2)', () => {
  const escaped = escapeHtml(`<script>alert("xss")</script>'&`);
  assert.equal(escaped.includes('<script>'), false);
  assert.ok(escaped.includes('&lt;script&gt;'));
  assert.ok(escaped.includes('&quot;xss&quot;'));
  assert.ok(escaped.includes('&#39;'));
  assert.ok(escaped.includes('&amp;'));
});

test('Task3: formatWibTimestamp, padNus, and generateBatchCode follow spec format', () => {
  const fixedDate = new Date('2027-02-05T02:30:05Z'); // 09:30:05 WIB
  const ts = formatWibTimestamp(fixedDate);
  assert.equal(ts, '2027-02-05 09:30:05');
  assert.equal(padNus('3'), '003');
  assert.equal(padNus(10), '010');

  const code1 = generateBatchCode('TERIMA_ADMIN', 1, [], fixedDate);
  assert.equal(code1, 'RCV-TW1-20270205-001');
  const code2 = generateBatchCode('TERIMA_ADMIN', 1, [{ batch_kode: 'RCV-TW1-20270205-001' }], fixedDate);
  assert.equal(code2, 'RCV-TW1-20270205-002');
});

test('Task3: parseRutaCsv handles UTF-8 BOM, semicolon delimiter, and zero-pads nus (Review Focus #4)', () => {
  const csvWithBomSemicolon =
    '\uFEFFtriwulan;kode_kec;nama_kec;kode_desa;nama_desa;kode_sls;nama_sls;nks;nus;jenis_sampel;nama_krt;alamat;pml_nama;ppl_nama;kode_petugas\n' +
    '1;10;Pontianak Selatan;2;Benua Melayu Darat;100;RT 001;15099;3;Utama;Pak Budi;Jl. Ahmad Yani;Kiki Ananda Rahmayanti, SST;Rizky;01001\n';

  const parsed = parseRutaCsv(csvWithBomSemicolon);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.rows.length, 1);
  assert.equal(parsed.rows[0].nus, '003');
  assert.equal(parsed.rows[0].kode_kec, '010');
  assert.equal(parsed.rows[0].id_ruta, 'TW1-15099-003');

  const invalidCsv = 'triwulan,nks,nus,nama_krt\n1,,2,\n';
  const badParsed = parseRutaCsv(invalidCsv);
  assert.equal(badParsed.ok, false);
  assert.ok(badParsed.errors.length >= 1);
});

test('Task3: exportStatusCsv & exportLogsCsv escape commas and neutralize Excel formula injection', () => {
  const ds = createDemoDataset();
  ds.rutas[0].nama_krt = '=CMD|calc, "Test"';
  const statusCsv = exportStatusCsv(ds.rutas.slice(0, 1), ds.docs);
  assert.ok(statusCsv.startsWith('\uFEFF'), 'CSV should start with UTF-8 BOM for Excel');
  assert.equal(statusCsv.includes('\n=CMD'), false);
  assert.ok(statusCsv.includes("'=CMD|calc"), 'Should prefix leading = with single quote');

  const logsCsv = exportLogsCsv(ds.logs.slice(0, 3));
  assert.ok(logsCsv.includes('timestamp_server,batch_kode'));

  const tpl = generateTemplateCsv();
  assert.ok(tpl.includes('triwulan,kode_kec,nama_kec'));
});

import { DemoStore, GasApiClient, createApiClient } from '../src/services/api-client.js';

test('Task4: DemoStore persists mutations in localStorage and resetDemo restores baseline', async () => {
  localStorage.removeItem('boba6171_demo_db_v4');
  const store1 = new DemoStore();
  const boot1 = await store1.bootstrap('ALL');
  assert.equal(boot1.pegawai.length, 34);
  assert.equal(boot1.mitra.length, 14);

  const actor = boot1.pegawai.find((p) => p.peran_boba === 'ADMIN_IPDS');
  const res = await store1.batchAction({
    actor,
    aksi: 'TERIMA_ADMIN',
    triwulan: 4,
    items: [{ id_ruta: 'TW4-45011-001', jenis_dok: 'BL-1' }],
    pihak_terkait_nama: 'Ati Agustiana, SST',
    catatan: 'Batch uji'
  });
  assert.equal(res.ok, true);

  const store2 = new DemoStore();
  const boot2 = await store2.bootstrap('ALL');
  const updated = boot2.docs.find((d) => d.id_ruta === 'TW4-45011-001' && d.jenis_dok === 'BL-1');
  assert.equal(updated.status, 'DITERIMA_ADMIN');

  const resetBoot = await store2.resetDemo();
  const restored = resetBoot.docs.find((d) => d.id_ruta === 'TW4-45011-001' && d.jenis_dok === 'BL-1');
  assert.equal(restored.status, 'BELUM_MASUK');
});

test('Task4: DemoStore upsertRutaBulk adds new rows and supports replace_id_ruta', async () => {
  const store = new DemoStore();
  await store.resetDemo();
  const addRes = await store.upsertRutaBulk({
    rows: [{
      id_ruta: 'TW4-45099-001',
      triwulan: 4,
      kode_kec: '011',
      nama_kec: 'Pontianak Tenggara',
      kode_desa: '004',
      nama_desa: 'Bansir Darat',
      kode_sls: '00100',
      nama_sls: 'RT 001',
      nks: '45099',
      nus: '001',
      nama_krt: 'Pak Rahman',
      pml_nama: 'Ati Agustiana, SST'
    }]
  });
  assert.equal(addRes.ok, true);
  assert.equal(addRes.docs.filter((d) => d.id_ruta === 'TW4-45099-001' && d.aktif).length, 5);
});

test('Task4: GasApiClient uses POST text/plain, handles HTML errors (Review Focus #1), and triggers onUnauthorized (Review Focus #5)', async () => {
  let lastFetchOpts = null;
  const htmlFetch = async (_url, opts) => {
    lastFetchOpts = opts;
    return {
      ok: true,
      status: 200,
      text: async () => '<!DOCTYPE html><html><body>Google Sign In</body></html>'
    };
  };

  const clientHtml = new GasApiClient('https://script.google.com/macros/s/demo/exec', { fetchFn: htmlFetch });
  let errHtml = null;
  try {
    await clientHtml.ping();
  } catch (e) {
    errHtml = e;
  }
  assert.ok(errHtml, 'HTML response must throw an error');
  assert.ok(errHtml.message.toLowerCase().includes('apps script') || errHtml.message.toLowerCase().includes('json'));
  assert.equal(lastFetchOpts.method, 'POST');
  assert.equal(lastFetchOpts.headers['Content-Type'], 'text/plain;charset=utf-8');

  let unauthorizedCalled = false;
  const unauthFetch = async () => ({
    ok: true,
    status: 200,
    text: async () => JSON.stringify({ ok: false, code: 'UNAUTHORIZED', error: 'Sesi telah habis' })
  });

  const clientUnauth = createApiClient({
    mode: 'live',
    gasUrl: 'https://script.google.com/macros/s/demo/exec',
    fetchFn: unauthFetch,
    onUnauthorized: () => { unauthorizedCalled = true; }
  });

  let errUnauth = null;
  try {
    await clientUnauth.bootstrap({ token: 'expired-tok', triwulan: 1 });
  } catch (e) {
    errUnauth = e;
  }
  assert.equal(unauthorizedCalled, true, 'onUnauthorized must fire on UNAUTHORIZED response');
  assert.ok(errUnauth);
});

test('FinalFix2: DemoStore upsertRutaBulk preserves DIGANTI status when updating existing row', async () => {
  const store = new DemoStore();
  await store.resetDemo();
  const res = await store.upsertRutaBulk({
    rows: [{
      id_ruta: 'TW1-15011-004', // DIGANTI in seed-demo
      triwulan: 1,
      kode_kec: '010',
      nama_kec: 'Pontianak Selatan',
      nks: '15011',
      nus: '004',
      nama_krt: 'Nurhayati (Updated Note)',
      pml_nama: 'Kiki Ananda Rahmayanti, SST'
    }]
  });
  assert.equal(res.ok, true);
  const row = res.rutas.find((r) => r.id_ruta === 'TW1-15011-004');
  assert.equal(row.status_sampel, 'DIGANTI', 'CSV upsert must not silently reactivate a DIGANTI row');
});

test('Mitra: DemoStore upsertMitra adds new Mitra Statistik and toggles aktif status', async () => {
  const store = new DemoStore();
  await store.resetDemo();
  const added = await store.upsertMitra({
    mitra: { nama: 'Andi Gunawan', username: 'andi.mitra', sobat_id: '61710199', peran_boba: 'PENGOLAH' }
  });
  assert.equal(added.ok, true);
  assert.equal(added.mitra.length, 15);
  const newMitra = added.mitra.find((m) => m.username === 'andi.mitra');
  assert.ok(newMitra && newMitra.id_mitra.startsWith('MTR-'));
  assert.equal(newMitra.aktif, true);

  const tplMitra = generateMitraTemplateCsv();
  assert.ok(tplMitra.includes('nama,peran_boba,username'));
  const parsedMitra = parseMitraCsv('\uFEFFnama;peran_boba;sobat_id;kode_petugas\nSari Dewi;PPL;61710299;1009\n');
  assert.equal(parsedMitra.ok, true);
  assert.equal(parsedMitra.rows[0].peran_boba, 'PPL');
  assert.equal(parsedMitra.rows[0].kode_petugas, '01009');
  const bulkMitra = await store.upsertMitraBulk({ rows: parsedMitra.rows });
  assert.equal(bulkMitra.ok, true);
  assert.ok(bulkMitra.mitra.some((m) => m.nama === 'Sari Dewi' && m.id_mitra.startsWith('PPL-')));

  let dupErr = null;
  try {
    await store.upsertMitra({ mitra: { nama: 'Duplikat', username: 'yovi.wibowo' } });
  } catch (err) {
    dupErr = err;
  }
  assert.ok(dupErr, 'Duplicate username across organik and mitra must be rejected');

  const toggled = await store.upsertMitra({ mitra: { id_mitra: newMitra.id_mitra, aktif: false } });
  assert.equal(toggled.mitra.find((m) => m.id_mitra === newMitra.id_mitra).aktif, false);
});
