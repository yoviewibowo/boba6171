import { DOC_TYPES, DOC_STATUSES, ACTIONS } from '../constants.js';
import { SEED_PEGAWAI } from './seed-pegawai.js';

const KRT_SAMPLES = [
  'Hendra Wijaya', 'Siti Aminah', 'Budi Santoso', 'Nurhayati', 'Rudi Hartono',
  'Dewi Lestari', 'Agus Salim', 'Sri Wahyuni', 'Eko Prasetyo', 'Fitriani',
  'M. Yusuf', 'Rina Marlina', 'Darmawan', 'Yulianti', 'Zulkarnain',
  'Kartini', 'Ahmad Fauzi', 'Indah Permata', 'Syaiful Bahri', 'Mariana',
  'Irfan Hakim', 'Lilis Suryani', 'Taufik Hidayat', 'Wulandari', 'Ruslan Effendi',
  'Nadia Putri', 'Hermansyah', 'Ratna Dewi', 'Fajar Nugroho', 'Halimah'
];

const PPL_SAMPLES = ['Rizky Pratama', 'Sinta Maharani', 'Dian Saputra', 'Mega Utami', 'Andri Kusuma', 'Novi Anggraini'];

const SLS_BLUEPRINTS = [
  { triwulan: 1, kode_kec: '010', nama_kec: 'Pontianak Selatan', kode_desa: '003', nama_desa: 'Benua Melayu Darat', kode_sls: '00100', nama_sls: 'RT 001 / RW 001', nks: '15011', pml_id: 'PEG-23', pml_nama: 'Kiki Ananda Rahmayanti, SST', ppl_idx: 0, kode_pml: '01' },
  { triwulan: 1, kode_kec: '031', nama_kec: 'Pontianak Kota', kode_desa: '004', nama_desa: 'Mariana', kode_sls: '00400', nama_sls: 'RT 002 / RW 003', nks: '15012', pml_id: 'PEG-12', pml_nama: 'Barry Lamhot Sihite S.Tr.Stat.', ppl_idx: 1, kode_pml: '02' },
  { triwulan: 1, kode_kec: '020', nama_kec: 'Pontianak Timur', kode_desa: '002', nama_desa: 'Banjar Serasan', kode_sls: '00200', nama_sls: 'RT 003 / RW 002', nks: '15013', pml_id: 'PEG-04', pml_nama: 'Aisya Sabrina, SST', ppl_idx: 2, kode_pml: '03' },
  { triwulan: 2, kode_kec: '030', nama_kec: 'Pontianak Barat', kode_desa: '001', nama_desa: 'Pal Lima', kode_sls: '00300', nama_sls: 'RT 004 / RW 005', nks: '25011', pml_id: 'PEG-06', pml_nama: 'Alwi Rusmadi', ppl_idx: 3, kode_pml: '04' },
  { triwulan: 3, kode_kec: '040', nama_kec: 'Pontianak Utara', kode_desa: '004', nama_desa: 'Siantan Hulu', kode_sls: '00500', nama_sls: 'RT 005 / RW 002', nks: '35011', pml_id: 'PEG-18', pml_nama: 'Fatmawati, SST', ppl_idx: 4, kode_pml: '05' },
  { triwulan: 4, kode_kec: '011', nama_kec: 'Pontianak Tenggara', kode_desa: '003', nama_desa: 'Bansir Laut', kode_sls: '00600', nama_sls: 'RT 002 / RW 004', nks: '45011', pml_id: 'PEG-09', pml_nama: 'Ati Agustiana, SST', ppl_idx: 5, kode_pml: '06' }
];

function pad3(n) {
  return String(n).padStart(3, '0');
}

function makeEmptyDoc(ruta, jenisDok, aktif = true) {
  return {
    doc_id: `${ruta.id_ruta}__${jenisDok}`,
    id_ruta: ruta.id_ruta,
    triwulan: ruta.triwulan,
    nks: ruta.nks,
    nus: ruta.nus,
    jenis_dok: jenisDok,
    aktif,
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
  };
}

export function createDemoDataset() {
  const pegawai = SEED_PEGAWAI.map((p) => ({ ...p }));
  const rutas = [];
  const docs = [];
  const logs = [];
  let logSeq = 1;

  function addStage(doc, { status, tglAdmin, adminTerima, pml, batchTerima, tglSerah, adminSerah, pengolah, batchSerah, tglSelesai, catatan = '' }, ruta) {
    doc.status = status;
    doc.tgl_terima_admin = tglAdmin || '';
    doc.admin_penerima_nama = adminTerima || '';
    doc.pml_penyerah_nama = pml || '';
    doc.batch_terima_kode = batchTerima || '';
    doc.tgl_serah_pengolah = tglSerah || '';
    doc.admin_penyerah_nama = adminSerah || '';
    doc.pengolah_nama = pengolah || '';
    doc.batch_serah_kode = batchSerah || '';
    doc.tgl_selesai_entri = tglSelesai || '';
    doc.pengolah_selesai_nama = tglSelesai ? pengolah : '';
    doc.catatan = catatan;
    doc.updated_at = tglSelesai || tglSerah || tglAdmin || '';

    if (tglAdmin) {
      logs.push({
        log_id: `LOG-${String(logSeq++).padStart(4, '0')}`,
        timestamp_server: tglAdmin,
        batch_kode: batchTerima,
        triwulan: ruta.triwulan,
        id_ruta: ruta.id_ruta,
        nks: ruta.nks,
        nus: ruta.nus,
        nama_krt: ruta.nama_krt,
        jenis_dok: doc.jenis_dok,
        aksi: ACTIONS.TERIMA_ADMIN,
        status_awal: DOC_STATUSES.BELUM_MASUK,
        status_akhir: DOC_STATUSES.DITERIMA_ADMIN,
        aktor_id: 'PEG-32',
        aktor_nama: adminTerima,
        pihak_terkait_nama: pml,
        catatan: ''
      });
    }
    if (tglSerah) {
      logs.push({
        log_id: `LOG-${String(logSeq++).padStart(4, '0')}`,
        timestamp_server: tglSerah,
        batch_kode: batchSerah,
        triwulan: ruta.triwulan,
        id_ruta: ruta.id_ruta,
        nks: ruta.nks,
        nus: ruta.nus,
        nama_krt: ruta.nama_krt,
        jenis_dok: doc.jenis_dok,
        aksi: ACTIONS.SERAH_PENGOLAH,
        status_awal: DOC_STATUSES.DITERIMA_ADMIN,
        status_akhir: DOC_STATUSES.DISERAHKAN_PENGOLAH,
        aktor_id: 'PEG-26',
        aktor_nama: adminSerah,
        pihak_terkait_nama: pengolah,
        catatan: ''
      });
    }
    if (tglSelesai) {
      logs.push({
        log_id: `LOG-${String(logSeq++).padStart(4, '0')}`,
        timestamp_server: tglSelesai,
        batch_kode: `ENT-TW${ruta.triwulan}-20270312-001`,
        triwulan: ruta.triwulan,
        id_ruta: ruta.id_ruta,
        nks: ruta.nks,
        nus: ruta.nus,
        nama_krt: ruta.nama_krt,
        jenis_dok: doc.jenis_dok,
        aksi: ACTIONS.SELESAI_ENTRI,
        status_awal: DOC_STATUSES.DISERAHKAN_PENGOLAH,
        status_akhir: DOC_STATUSES.SELESAI_ENTRI,
        aktor_id: 'PEG-28',
        aktor_nama: pengolah,
        pihak_terkait_nama: pengolah,
        catatan: ''
      });
    }
    if (status === DOC_STATUSES.PERLU_KONFIRMASI) {
      doc.status_sebelumnya = DOC_STATUSES.DITERIMA_ADMIN;
      doc.updated_at = '2027-03-04 14:15:00';
      logs.push({
        log_id: `LOG-${String(logSeq++).padStart(4, '0')}`,
        timestamp_server: '2027-03-04 14:15:00',
        batch_kode: `RET-TW${ruta.triwulan}-20270304-001`,
        triwulan: ruta.triwulan,
        id_ruta: ruta.id_ruta,
        nks: ruta.nks,
        nus: ruta.nus,
        nama_krt: ruta.nama_krt,
        jenis_dok: doc.jenis_dok,
        aksi: ACTIONS.RETUR_PML,
        status_awal: DOC_STATUSES.DITERIMA_ADMIN,
        status_akhir: DOC_STATUSES.PERLU_KONFIRMASI,
        aktor_id: 'PEG-11',
        aktor_nama: 'Bagus Almahenzar  S.Tr.Stat.',
        pihak_terkait_nama: ruta.pml_nama,
        catatan
      });
    }
  }

  let krtCursor = 0;
  for (const sls of SLS_BLUEPRINTS) {
    for (let i = 1; i <= 10; i++) {
      const nus = pad3(i);
      const isReplacedTarget = sls.nks === '15011' && i === 4;
      const ruta = {
        id_ruta: `TW${sls.triwulan}-${sls.nks}-${nus}`,
        triwulan: sls.triwulan,
        tahun_kegiatan: 2027,
        kode_kec: sls.kode_kec,
        nama_kec: sls.nama_kec,
        kode_desa: sls.kode_desa,
        nama_desa: sls.nama_desa,
        kode_sls: sls.kode_sls,
        nama_sls: sls.nama_sls,
        nks: sls.nks,
        nus,
        jenis_sampel: 'Utama',
        status_sampel: isReplacedTarget ? 'DIGANTI' : 'AKTIF',
        nus_diganti: '',
        kasus_recall: 'Normal',
        nama_krt: KRT_SAMPLES[krtCursor % KRT_SAMPLES.length],
        alamat: `Jl. ${sls.nama_desa} No. ${10 + i}`,
        pml_id: sls.pml_id,
        pml_nama: sls.pml_nama,
        ppl_nama: PPL_SAMPLES[(sls.ppl_idx + (i > 5 ? 1 : 0)) % PPL_SAMPLES.length],
        kode_petugas: `${sls.kode_pml}00${i <= 5 ? 1 : 2}`,
        catatan: isReplacedTarget ? 'Pindah domisili sebelum Bulan 2, diganti dari DSRTP.' : ''
      };
      krtCursor++;
      rutas.push(ruta);

      const rutaDocs = DOC_TYPES.map((dt) => makeEmptyDoc(ruta, dt, !isReplacedTarget));
      docs.push(...rutaDocs);

      if (isReplacedTarget) {
        // Sampel utama lama sempat menyerahkan BL-1 sebelum diganti (aktif=false)
        addStage(rutaDocs[0], {
          status: DOC_STATUSES.DITERIMA_ADMIN,
          tglAdmin: '2027-02-02 09:10:00',
          adminTerima: 'Yovi Iswanto Wibowo, S.Tr.Stat.',
          pml: sls.pml_nama,
          batchTerima: 'RCV-TW1-20270202-001',
          catatan: 'Arsip sebelum penggantian sampel'
        }, ruta);

        // Buat Sampel Pengganti aktif untuk slot NUS 004 -> NUS pengganti 011
        const replacement = {
          ...ruta,
          id_ruta: `TW${sls.triwulan}-${sls.nks}-011`,
          nus: '011',
          jenis_sampel: 'Pengganti',
          status_sampel: 'AKTIF',
          nus_diganti: '004',
          kasus_recall: 'Kasus 1',
          nama_krt: 'Hendrikus Panggabean',
          alamat: 'Jl. Imam Bonjol Gg. Damai No. 8',
          catatan: 'Sampel pengganti DSRTP (Kasus 1: recall Bulan 1).'
        };
        rutas.push(replacement);
        const repDocs = DOC_TYPES.map((dt) => makeEmptyDoc(replacement, dt, true));
        docs.push(...repDocs);

        addStage(repDocs[0], {
          status: DOC_STATUSES.SELESAI_ENTRI,
          tglAdmin: '2027-02-12 10:00:00',
          adminTerima: 'Nurul Nimah S.Tr.Stat.',
          pml: sls.pml_nama,
          batchTerima: 'RCV-TW1-20270212-001',
          tglSerah: '2027-02-13 09:00:00',
          adminSerah: 'Yovi Iswanto Wibowo, S.Tr.Stat.',
          pengolah: 'Saskia Khairunnisa S.Tr.Stat.',
          batchSerah: 'DST-TW1-20270213-001',
          tglSelesai: '2027-02-15 15:20:00'
        }, replacement);
        addStage(repDocs[1], {
          status: DOC_STATUSES.SELESAI_ENTRI,
          tglAdmin: '2027-03-03 10:15:00',
          adminTerima: 'Bagus Almahenzar  S.Tr.Stat.',
          pml: sls.pml_nama,
          batchTerima: 'RCV-TW1-20270303-001',
          tglSerah: '2027-03-04 08:45:00',
          adminSerah: 'Nurul Nimah S.Tr.Stat.',
          pengolah: 'Saskia Khairunnisa S.Tr.Stat.',
          batchSerah: 'DST-TW1-20270304-001',
          tglSelesai: '2027-03-06 14:10:00'
        }, replacement);
        continue;
      }

      // Skenario progres realistis per NKS
      if (sls.nks === '15011') {
        addStage(rutaDocs[0], {
          status: DOC_STATUSES.SELESAI_ENTRI,
          tglAdmin: '2027-02-03 09:30:00',
          adminTerima: 'Yovi Iswanto Wibowo, S.Tr.Stat.',
          pml: sls.pml_nama,
          batchTerima: 'RCV-TW1-20270203-001',
          tglSerah: '2027-02-04 10:00:00',
          adminSerah: 'Nurul Nimah S.Tr.Stat.',
          pengolah: 'Siti Fenisha Indah Puteri, S.Tr.Stat.',
          batchSerah: 'DST-TW1-20270204-001',
          tglSelesai: '2027-02-06 16:00:00'
        }, ruta);
        addStage(rutaDocs[1], {
          status: DOC_STATUSES.SELESAI_ENTRI,
          tglAdmin: '2027-03-03 11:00:00',
          adminTerima: 'Yuni Sriwinarni',
          pml: sls.pml_nama,
          batchTerima: 'RCV-TW1-20270303-002',
          tglSerah: '2027-03-04 09:15:00',
          adminSerah: 'Yovi Iswanto Wibowo, S.Tr.Stat.',
          pengolah: 'Fadiyah Hidayah A.Md.Stat.',
          batchSerah: 'DST-TW1-20270304-002',
          tglSelesai: '2027-03-07 13:30:00'
        }, ruta);
        if (i <= 6) {
          addStage(rutaDocs[3], {
            status: DOC_STATUSES.DISERAHKAN_PENGOLAH,
            tglAdmin: '2027-03-29 10:20:00',
            adminTerima: 'Bagus Almahenzar  S.Tr.Stat.',
            pml: sls.pml_nama,
            batchTerima: 'RCV-TW1-20270329-001',
            tglSerah: '2027-03-30 08:30:00',
            adminSerah: 'Bagus Almahenzar  S.Tr.Stat.',
            pengolah: 'Yuarma Angguning Rani, A.Md.',
            batchSerah: 'DST-TW1-20270330-001'
          }, ruta);
          addStage(rutaDocs[4], {
            status: DOC_STATUSES.DISERAHKAN_PENGOLAH,
            tglAdmin: '2027-03-29 10:20:00',
            adminTerima: 'Bagus Almahenzar  S.Tr.Stat.',
            pml: sls.pml_nama,
            batchTerima: 'RCV-TW1-20270329-001',
            tglSerah: '2027-03-30 08:30:00',
            adminSerah: 'Bagus Almahenzar  S.Tr.Stat.',
            pengolah: 'Yuarma Angguning Rani, A.Md.',
            batchSerah: 'DST-TW1-20270330-001'
          }, ruta);
        } else if (i === 7) {
          // Anomali pasangan LK–S: LK sudah diterima, S masih BELUM_MASUK
          addStage(rutaDocs[3], {
            status: DOC_STATUSES.DITERIMA_ADMIN,
            tglAdmin: '2027-03-30 14:10:00',
            adminTerima: 'Nurul Nimah S.Tr.Stat.',
            pml: sls.pml_nama,
            batchTerima: 'RCV-TW1-20270330-002'
          }, ruta);
        }
      } else if (sls.nks === '15012') {
        addStage(rutaDocs[0], {
          status: DOC_STATUSES.SELESAI_ENTRI,
          tglAdmin: '2027-02-04 09:00:00',
          adminTerima: 'Nurul Nimah S.Tr.Stat.',
          pml: sls.pml_nama,
          batchTerima: 'RCV-TW1-20270204-001',
          tglSerah: '2027-02-05 11:00:00',
          adminSerah: 'Yuni Sriwinarni',
          pengolah: 'Dhafa Nabila Adilya A.Md.Stat.',
          batchSerah: 'DST-TW1-20270205-001',
          tglSelesai: '2027-02-08 15:45:00'
        }, ruta);
        if (i === 5) {
          addStage(rutaDocs[1], {
            status: DOC_STATUSES.PERLU_KONFIRMASI,
            tglAdmin: '2027-03-03 15:00:00',
            adminTerima: 'Bagus Almahenzar  S.Tr.Stat.',
            pml: sls.pml_nama,
            batchTerima: 'RCV-TW1-20270303-003',
            catatan: 'Kode kualitas 3 digit di Blok V baris 4 belum diisi PML.'
          }, ruta);
        } else if (i !== 2 && i !== 3) {
          addStage(rutaDocs[1], {
            status: DOC_STATUSES.SELESAI_ENTRI,
            tglAdmin: '2027-03-03 15:00:00',
            adminTerima: 'Bagus Almahenzar  S.Tr.Stat.',
            pml: sls.pml_nama,
            batchTerima: 'RCV-TW1-20270303-003',
            tglSerah: '2027-03-05 09:20:00',
            adminSerah: 'Bagus Almahenzar  S.Tr.Stat.',
            pengolah: 'Hadis Silvia',
            batchSerah: 'DST-TW1-20270305-001',
            tglSelesai: '2027-03-08 11:10:00'
          }, ruta);
        }
        if (i <= 4) {
          // Ruta 2 & 3 punya LK/S bergerak meski BL-2 masih kosong -> memicu peringatan BL rekap
          addStage(rutaDocs[3], {
            status: DOC_STATUSES.DITERIMA_ADMIN,
            tglAdmin: '2027-03-31 09:05:00',
            adminTerima: 'Yovi Iswanto Wibowo, S.Tr.Stat.',
            pml: sls.pml_nama,
            batchTerima: 'RCV-TW1-20270331-001'
          }, ruta);
          addStage(rutaDocs[4], {
            status: DOC_STATUSES.DITERIMA_ADMIN,
            tglAdmin: '2027-03-31 09:05:00',
            adminTerima: 'Yovi Iswanto Wibowo, S.Tr.Stat.',
            pml: sls.pml_nama,
            batchTerima: 'RCV-TW1-20270331-001'
          }, ruta);
        }
      } else if (sls.nks === '15013') {
        addStage(rutaDocs[0], {
          status: DOC_STATUSES.DITERIMA_ADMIN,
          tglAdmin: '2027-02-05 13:15:00',
          adminTerima: 'Yuni Sriwinarni',
          pml: sls.pml_nama,
          batchTerima: 'RCV-TW1-20270205-001'
        }, ruta);
        if (i <= 5) {
          addStage(rutaDocs[1], {
            status: DOC_STATUSES.DITERIMA_ADMIN,
            tglAdmin: '2027-03-06 10:40:00',
            adminTerima: 'Yovi Iswanto Wibowo, S.Tr.Stat.',
            pml: sls.pml_nama,
            batchTerima: 'RCV-TW1-20270306-001'
          }, ruta);
        }
      } else if (sls.triwulan === 2 && i <= 5) {
        addStage(rutaDocs[0], {
          status: DOC_STATUSES.DITERIMA_ADMIN,
          tglAdmin: '2027-05-04 10:00:00',
          adminTerima: 'Nurul Nimah S.Tr.Stat.',
          pml: sls.pml_nama,
          batchTerima: 'RCV-TW2-20270504-001'
        }, ruta);
      }
    }
  }

  logs.sort((a, b) => b.timestamp_server.localeCompare(a.timestamp_server));
  return { pegawai, rutas, docs, logs };
}
