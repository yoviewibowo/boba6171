import { APP_CONFIG } from '../config.js';
import { DOC_TYPES, DOC_STATUSES, ACTIONS, ROLES, KECAMATAN_PONTIANAK } from '../src/constants.js';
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

test('Task1: SEED_PEGAWAI contains 37 sanitized BPS Pontianak staff with 4 IPDS admins', () => {
  assert.equal(SEED_PEGAWAI.length, 37);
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
  assert.equal(ds.pegawai.length, 37);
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
