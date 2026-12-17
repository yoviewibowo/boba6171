import { APP_CONFIG } from '../config.js';
import { DOC_TYPES, DOC_STATUSES, ACTIONS, ROLES, KECAMATAN_PONTIANAK, MASTER_DESA_PONTIANAK, findDesaMeta } from '../src/constants.js';
import { renderChangePinModal, renderFooter, renderNksControlCardModal } from '../src/ui/components.js';
import { SEED_PEGAWAI } from '../src/data/seed-pegawai.js';
import { createDemoDataset } from '../src/data/seed-demo.js';

const { test, assert } = window;

test('Task1: config and constants match BOBA 6171 SPKRT 2027 spec', () => {
  assert.equal(APP_CONFIG.appName, 'BOBA 6171');
  assert.deepEqual(DOC_TYPES, ['BL-1', 'BL-2', 'BL-3', 'LK', 'S']);
  assert.equal(KECAMATAN_PONTIANAK.length, 6);
  assert.ok(DOC_STATUSES.BELUM_MASUK);
  assert.ok(ACTIONS.KOREKSI);
  assert.ok(ROLES.ADMIN_IPDS);
});

test('Task1: SEED_PEGAWAI contains 34 sanitized BPS Pontianak staff with 4 IPDS admins', () => {
  assert.equal(SEED_PEGAWAI.length, 34);
  const removedNames = ['Agus Purwanto', 'Doni Septian', 'Tommy'];
  for (const rName of removedNames) {
    assert.equal(SEED_PEGAWAI.some((p) => p.nama.includes(rName)), false, `${rName} must be removed from SEED_PEGAWAI`);
  }
  assert.equal(MASTER_DESA_PONTIANAK.length, 29);
  assert.equal(findDesaMeta('031', '004')?.nama_desa, 'Mariana');
  assert.equal(findDesaMeta('011', '003')?.nama_kec, 'Pontianak Tenggara');
  assert.ok(renderFooter().includes('by yovie.wibowo'));
  const ipdsAdmins = SEED_PEGAWAI.filter((p) => p.tim === 'IPDS' && p.peran_boba === ROLES.ADMIN_IPDS);
  assert.equal(ipdsAdmins.length, 4);
  for (const p of SEED_PEGAWAI) {
    assert.ok(p.id_pegawai && p.nama && p.username && p.tim, `Missing fields on ${p.nama}`);
    assert.equal('nip' in p, false, 'Must not expose NIP in public repo');
    assert.equal('nip_bps' in p, false, 'Must not expose NIP BPS in public repo');
    assert.equal('email' in p, false, 'Must not expose email in public repo');
    assert.equal('rekening' in p, false, 'Must not expose bank account in public repo');
    assert.equal('pin_akses' in p, false, 'Must not expose PIN in public repo');
  }
});

test('Task1: createDemoDataset initializes 5 active docs per active ruta and includes replacement + anomaly cases', () => {
  const ds = createDemoDataset();
  assert.equal(ds.pegawai.length, 34);
  const activeRutas = ds.rutas.filter((r) => r.status_sampel === 'AKTIF');
  const replacedRutas = ds.rutas.filter((r) => r.status_sampel === 'DIGANTI');
  assert.ok(activeRutas.length >= 20, 'Should have realistic multi-SLS active households');
  assert.ok(replacedRutas.length >= 1, 'Should include at least 1 replaced Sampel Utama case');

  for (const ruta of activeRutas) {
    const rutaDocs = ds.docs.filter((d) => d.id_ruta === ruta.id_ruta && d.aktif === true);
    assert.equal(rutaDocs.length, 5, `Active ruta ${ruta.id_ruta} must have 5 active docs`);
  }
  for (const ruta of replacedRutas) {
    const inactiveDocs = ds.docs.filter((d) => d.id_ruta === ruta.id_ruta && d.aktif === false);
    assert.equal(inactiveDocs.length, 5, `Replaced ruta ${ruta.id_ruta} must have 5 inactive docs`);
  }
});

import { canPerformAction, validateTransition, applyBatchMutation, replaceSampel } from '../src/domain/state-machine.js';
import { computeSummary, detectAnomalies, computeBreakdowns, computeDocAging, computeAgingAlerts } from '../src/domain/analytics.js';

test('Task2: role permissions enforce ADMIN_IPDS vs PENGOLAH vs PML/VIEWER', () => {
  assert.equal(canPerformAction(ROLES.ADMIN_IPDS, ACTIONS.TERIMA_ADMIN), true);
  assert.equal(canPerformAction(ROLES.ADMIN_IPDS, ACTIONS.SERAH_PENGOLAH), true);
  assert.equal(canPerformAction(ROLES.ADMIN_IPDS, ACTIONS.KOREKSI), true);
  assert.equal(canPerformAction(ROLES.PENGOLAH, ACTIONS.SELESAI_ENTRI), true);
  assert.equal(canPerformAction(ROLES.PENGOLAH, ACTIONS.SERAH_PENGOLAH), false);
  assert.equal(canPerformAction(ROLES.PML, ACTIONS.TERIMA_ADMIN), false);
  assert.equal(canPerformAction(ROLES.VIEWER, ACTIONS.TERIMA_ADMIN), false);
});

test('Task2: normal lifecycle transitions and atomic mixed-status batch rejection (Review Focus #3)', () => {
  const ds = createDemoDataset();
  const admin = ds.pegawai.find((p) => p.peran_boba === ROLES.ADMIN_IPDS);
  const pengolah = ds.pegawai.find((p) => p.peran_boba === ROLES.PENGOLAH);
  const rutaMap = new Map(ds.rutas.map((r) => [r.id_ruta, r]));

  // TW3 NKS 35011 NUS 001 & 002 are BELUM_MASUK
  const targetA = { id_ruta: 'TW3-35011-001', jenis_dok: 'BL-1' };
  const targetB = { id_ruta: 'TW3-35011-002', jenis_dok: 'BL-1' };

  const res1 = applyBatchMutation({
    docs: ds.docs,
    rutaMap,
    logs: ds.logs,
    actor: admin,
    aksi: ACTIONS.TERIMA_ADMIN,
    items: [targetA, targetB],
    pihak_terkait_nama: 'Fatmawati, SST',
    nowStr: '2027-08-03 09:00:00',
    batchCode: 'RCV-TW3-20270803-001'
  });
  assert.equal(res1.ok, true);
  assert.equal(res1.affectedCount, 2);

  // Review Focus #3: mixed status (targetA is DITERIMA_ADMIN, targetC is BELUM_MASUK)
  const targetC = { id_ruta: 'TW3-35011-003', jenis_dok: 'BL-1' };
  const mixedRes = applyBatchMutation({
    docs: res1.docs,
    rutaMap,
    logs: res1.logs,
    actor: admin,
    aksi: ACTIONS.TERIMA_ADMIN,
    items: [targetA, targetC],
    pihak_terkait_nama: 'Fatmawati, SST',
    nowStr: '2027-08-03 09:05:00',
    batchCode: 'RCV-TW3-20270803-002'
  });
  assert.equal(mixedRes.ok, false, 'Mixed batch must fail atomically');
  const unchangedC = res1.docs.find((d) => d.id_ruta === targetC.id_ruta && d.jenis_dok === 'BL-1');
  assert.equal(unchangedC.status, DOC_STATUSES.BELUM_MASUK, 'Atomic rejection must leave targetC untouched');

  // Step 2: Serah ke Pengolah -> Step 3: Selesai Entri by PENGOLAH
  const res2 = applyBatchMutation({
    docs: res1.docs,
    rutaMap,
    logs: res1.logs,
    actor: admin,
    aksi: ACTIONS.SERAH_PENGOLAH,
    items: [targetA],
    pihak_terkait_nama: pengolah.nama,
    nowStr: '2027-08-04 10:00:00',
    batchCode: 'DST-TW3-20270804-001'
  });
  assert.equal(res2.ok, true);
  const res3 = applyBatchMutation({
    docs: res2.docs,
    rutaMap,
    logs: res2.logs,
    actor: pengolah,
    aksi: ACTIONS.SELESAI_ENTRI,
    items: [targetA],
    pihak_terkait_nama: pengolah.nama,
    nowStr: '2027-08-05 14:00:00',
    batchCode: 'ENT-TW3-20270805-001'
  });
  assert.equal(res3.ok, true);
  const doneDoc = res3.docs.find((d) => d.id_ruta === targetA.id_ruta && d.jenis_dok === 'BL-1');
  assert.equal(doneDoc.status, DOC_STATUSES.SELESAI_ENTRI);
  assert.equal(doneDoc.tgl_selesai_entri, '2027-08-05 14:00:00');
});

test('Task2: RETUR_PML & KOREKSI 1-step rollback require catatan and clear reverted fields', () => {
  const ds = createDemoDataset();
  const admin = ds.pegawai.find((p) => p.peran_boba === ROLES.ADMIN_IPDS);
  const rutaMap = new Map(ds.rutas.map((r) => [r.id_ruta, r]));
  const docInPengolah = ds.docs.find((d) => d.aktif && d.status === DOC_STATUSES.DISERAHKAN_PENGOLAH);
  assert.ok(docInPengolah);

  const noNoteRes = applyBatchMutation({
    docs: ds.docs,
    rutaMap,
    logs: ds.logs,
    actor: admin,
    aksi: ACTIONS.KOREKSI,
    items: [{ id_ruta: docInPengolah.id_ruta, jenis_dok: docInPengolah.jenis_dok }],
    target_status: DOC_STATUSES.DITERIMA_ADMIN,
    catatan: '   ',
    nowStr: '2027-04-01 10:00:00',
    batchCode: 'KOR-TW1-20270401-001'
  });
  assert.equal(noNoteRes.ok, false, 'KOREKSI without catatan must be rejected');

  const korRes = applyBatchMutation({
    docs: ds.docs,
    rutaMap,
    logs: ds.logs,
    actor: admin,
    aksi: ACTIONS.KOREKSI,
    items: [{ id_ruta: docInPengolah.id_ruta, jenis_dok: docInPengolah.jenis_dok }],
    target_status: DOC_STATUSES.DITERIMA_ADMIN,
    catatan: 'Salah pilih petugas pengolahan',
    nowStr: '2027-04-01 10:05:00',
    batchCode: 'KOR-TW1-20270401-002'
  });
  assert.equal(korRes.ok, true);
  const reverted = korRes.docs.find((d) => d.doc_id === docInPengolah.doc_id);
  assert.equal(reverted.status, DOC_STATUSES.DITERIMA_ADMIN);
  assert.equal(reverted.tgl_serah_pengolah, '');
  assert.equal(reverted.pengolah_nama, '');
  assert.equal(reverted.batch_serah_kode, '');
  assert.ok(reverted.tgl_terima_admin, 'Prior stage timestamp must remain intact');
  assert.equal(korRes.logs[0].aksi, ACTIONS.KOREKSI);
});

test('Task2: replaceSampel preserves 10 active target denominator and analytics detects LK-S & BL anomalies', () => {
  const ds = createDemoDataset();
  const sumTw1 = computeSummary(ds.rutas, ds.docs, 1);
  // TW1 has 3 SLS = 30 active households (1 replaced + 1 replacement = still 30 active)
  assert.equal(sumTw1.totalRutaAktif, 30);

  const anomalies = detectAnomalies(ds.rutas, ds.docs, 1);
  assert.ok(anomalies.lkSMismatch.some((a) => a.id_ruta === 'TW1-15011-007'), 'Should flag LK without S');
  assert.ok(anomalies.blRekapPending.some((a) => a.id_ruta === 'TW1-15012-002'), 'Should flag BL-2 missing while LK/S active');
  assert.ok(anomalies.returPending.some((a) => a.id_ruta === 'TW1-15012-005'), 'Should flag PERLU_KONFIRMASI');

  const bd = computeBreakdowns(ds.rutas, ds.docs, 1);
  assert.ok(bd.byKecamatan.length >= 3);
  assert.ok(bd.byPml.length >= 3);
  assert.ok(bd.byPpl.length >= 3, 'computeBreakdowns must aggregate progress by PPL');

  const repRes = replaceSampel({
    rutas: ds.rutas,
    docs: ds.docs,
    replace_id_ruta: 'TW2-25011-003',
    newRutaRow: {
      id_ruta: 'TW2-25011-011',
      triwulan: 2,
      tahun_kegiatan: 2027,
      kode_kec: '030',
      nama_kec: 'Pontianak Barat',
      kode_desa: '001',
      nama_desa: 'Pal Lima',
      kode_sls: '00300',
      nama_sls: 'RT 004 / RW 005',
      nks: '25011',
      nus: '011',
      jenis_sampel: 'Pengganti',
      nus_diganti: '003',
      kasus_recall: 'Kasus 2',
      nama_krt: 'Bambang Pamungkas',
      alamat: 'Jl. Husein Hamzah No. 12',
      pml_id: 'PEG-06',
      pml_nama: 'Alwi Rusmadi',
      ppl_nama: 'Mega Utami',
      kode_petugas: '04001',
      catatan: 'Pengganti awal bulan 3'
    }
  });
  assert.equal(repRes.ok, true);
  const sumTw2 = computeSummary(repRes.rutas, repRes.docs, 2);
  assert.equal(sumTw2.totalRutaAktif, 10, 'Replacement must keep TW2 SLS active count at 10');
});

import { renderWorkbenchView } from '../src/ui/views/workbench-view.js';
import { renderMatrixView } from '../src/ui/views/matrix-view.js';

test('FinalFix1: computeBreakdowns and renderMatrixView handle numeric kode_kec and nus coerced by Sheets', () => {
  const ds = createDemoDataset();
  const numericRuta = {
    ...ds.rutas[0],
    id_ruta: 'TW1-99999-001',
    kode_kec: 10,
    nus: 1
  };
  const bd = computeBreakdowns([numericRuta], ds.docs, 1);
  assert.equal(bd.byKecamatan[0].kode_kec, '010');

  const html = renderMatrixView({
    rutas: [numericRuta],
    docs: ds.docs,
    triwulan: 1,
    filters: { search: '', kodeKec: '010', pmlNama: '', docStatus: '', onlyAnomalies: false, showReplaced: false }
  });
  assert.ok(html.includes(numericRuta.nama_krt), 'Numeric kode_kec 10 must match filter 010');
});

test('FinalFix3: renderWorkbenchView SERAH_PENGOLAH never defaults counterparty to PML', () => {
  const ds = createDemoDataset();
  const admin = ds.pegawai.find((p) => p.peran_boba === ROLES.ADMIN_IPDS);
  const customRutas = ds.rutas.map((r) =>
    r.nks === '15013' ? { ...r, pml_nama: 'Yovi Iswanto Wibowo, S.Tr.Stat.' } : r
  );
  const html = renderWorkbenchView({
    user: admin,
    pegawai: ds.pegawai,
    rutas: customRutas,
    docs: ds.docs,
    triwulan: 1,
    workbench: {
      aksi: ACTIONS.SERAH_PENGOLAH,
      nksKey: '1::15013',
      docType: 'ALL',
      onlyEligible: true,
      selectedDocIds: [],
      counterparty: '',
      catatan: ''
    },
    isBusy: false,
    lastReceipt: null
  });
  // Yovi is in counterpartyList (ADMIN_IPDS) and is PML of this NKS, so SERAH_PENGOLAH must pick Angela (first PENGOLAH), NOT Yovi
  assert.equal(html.includes('selected>Yovi Iswanto Wibowo'), false);
  assert.ok(html.includes('selected>Angela Rosalia'));
});

test('FinalFix4: SELESAI_ENTRI by ADMIN_IPDS preserves assigned pengolah_nama', () => {
  const ds = createDemoDataset();
  const admin = ds.pegawai.find((p) => p.peran_boba === ROLES.ADMIN_IPDS);
  const rutaMap = new Map(ds.rutas.map((r) => [r.id_ruta, r]));
  const docInPengolah = ds.docs.find((d) => d.aktif && d.status === DOC_STATUSES.DISERAHKAN_PENGOLAH);
  const assignedPengolah = docInPengolah.pengolah_nama;

  const res = applyBatchMutation({
    docs: ds.docs,
    rutaMap,
    logs: ds.logs,
    actor: admin,
    aksi: ACTIONS.SELESAI_ENTRI,
    items: [{ id_ruta: docInPengolah.id_ruta, jenis_dok: docInPengolah.jenis_dok }],
    pihak_terkait_nama: '',
    nowStr: '2027-04-02 11:00:00',
    batchCode: 'ENT-TW1-20270402-001'
  });
  assert.equal(res.ok, true);
  const updated = res.docs.find((d) => d.doc_id === docInPengolah.doc_id);
  assert.equal(updated.pengolah_selesai_nama, assignedPengolah);
  assert.equal(res.logs[0].pihak_terkait_nama, assignedPengolah);
});

test('FinalFix5: TERIMA_ADMIN from PERLU_KONFIRMASI clears stale pengolah handover fields', () => {
  const ds = createDemoDataset();
  const admin = ds.pegawai.find((p) => p.peran_boba === ROLES.ADMIN_IPDS);
  const rutaMap = new Map(ds.rutas.map((r) => [r.id_ruta, r]));
  const docInPengolah = ds.docs.find((d) => d.aktif && d.status === DOC_STATUSES.DISERAHKAN_PENGOLAH);
  const ruta = rutaMap.get(docInPengolah.id_ruta);

  const retRes = applyBatchMutation({
    docs: ds.docs,
    rutaMap,
    logs: ds.logs,
    actor: admin,
    aksi: ACTIONS.RETUR_PML,
    items: [{ id_ruta: docInPengolah.id_ruta, jenis_dok: docInPengolah.jenis_dok }],
    pihak_terkait_nama: ruta.pml_nama,
    catatan: 'Cek ulang Blok V',
    nowStr: '2027-04-02 12:00:00',
    batchCode: 'RET-TW1-20270402-001'
  });
  assert.equal(retRes.ok, true);

  const reTerima = applyBatchMutation({
    docs: retRes.docs,
    rutaMap,
    logs: retRes.logs,
    actor: admin,
    aksi: ACTIONS.TERIMA_ADMIN,
    items: [{ id_ruta: docInPengolah.id_ruta, jenis_dok: docInPengolah.jenis_dok }],
    pihak_terkait_nama: ruta.pml_nama,
    nowStr: '2027-04-03 09:00:00',
    batchCode: 'RCV-TW1-20270403-001'
  });
  assert.equal(reTerima.ok, true);
  const cleared = reTerima.docs.find((d) => d.doc_id === docInPengolah.doc_id);
  assert.equal(cleared.status, DOC_STATUSES.DITERIMA_ADMIN);
  assert.equal(cleared.tgl_serah_pengolah, '');
  assert.equal(cleared.admin_penyerah_nama, '');
  assert.equal(cleared.pengolah_nama, '');
  assert.equal(cleared.batch_serah_kode, '');
});

test('Features: aging calculation flags overdue docs cleanly without flagging future timestamps', () => {
  const ds = createDemoDataset();
  const pastRef = new Date('2026-12-17T05:00:00Z');
  const futureNoAlert = computeAgingAlerts(ds.rutas, ds.docs, 1, pastRef);
  assert.equal(futureNoAlert.totalAged, 0, 'Future 2027 timestamps must not trigger negative aging');

  const docInPengolah = ds.docs.find((d) => d.aktif && d.status === DOC_STATUSES.DISERAHKAN_PENGOLAH);
  assert.ok(docInPengolah);
  const overdueRef = new Date('2027-04-15T05:00:00Z'); // > 7 days after 2027-03-30
  const docAging = computeDocAging(docInPengolah, overdueRef);
  assert.ok(docAging && docAging.isAged && docAging.days >= 7);

  const agingAlerts = computeAgingAlerts(ds.rutas, ds.docs, 1, overdueRef);
  assert.ok(agingAlerts.totalAged >= 1);
  assert.ok(agingAlerts.agedPengolahCount >= 1);
});

test('Features: matrix docType+status combo filter, Tugas Saya filter, NKS control card & Change PIN modal', () => {
  const ds = createDemoDataset();
  const docsByKey = new Map(ds.docs.map((d) => [`${d.id_ruta}__${d.jenis_dok}`, d]));
  const items = ds.rutas.filter((r) => r.triwulan === 1 && r.nks === '15011');
  const cardHtml = renderNksControlCardModal({
    cardData: {
      group: {
        triwulan: 1,
        nks: '15011',
        nama_kec: items[0].nama_kec,
        nama_desa: items[0].nama_desa,
        kode_sls: items[0].kode_sls,
        nama_sls: items[0].nama_sls,
        pml_nama: items[0].pml_nama,
        items
      },
      docsByKey,
      printedAt: '2027-02-05 10:00:00'
    }
  });
  assert.ok(cardHtml.includes('Kartu Kendali Map Dokumen SPKRT 2027'));
  assert.ok(cardHtml.includes('15011'));

  const pinHtml = renderChangePinModal({ user: ds.pegawai[0], mode: 'live', isBusy: false });
  assert.ok(pinHtml.includes('change-pin-form'));

  const pmlUser = ds.pegawai.find((p) => p.nama === 'Kiki Ananda Rahmayanti, SST');
  const filteredMatrix = renderMatrixView({
    user: pmlUser,
    rutas: ds.rutas,
    docs: ds.docs,
    triwulan: 1,
    filters: {
      search: '',
      kodeKec: '',
      kodeDesa: '',
      pmlNama: '',
      docType: 'BL-3',
      docStatus: DOC_STATUSES.BELUM_MASUK,
      onlyMyTasks: true,
      onlyAnomalies: false,
      showReplaced: false
    }
  });
  assert.ok(filteredMatrix.includes('15011'));
  assert.equal(filteredMatrix.includes('15012'), false);
});
