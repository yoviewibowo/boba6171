import { ROLES } from '../constants.js';

// Daftar dummy Mitra Statistik BPS Kota Pontianak (Pengolah & PPL) - terpisah dari Pegawai Organik
export const SEED_MITRA = [
  // Mitra Petugas Pengolahan
  { id_mitra: 'MTR-01', id_pegawai: 'MTR-01', nama: 'Rendra Pratama', username: 'rendra.mitra', sobat_id: '61710101', kode_petugas: '', kategori: 'MITRA', tim: 'MITRA PENGOLAHAN', peran_boba: ROLES.PENGOLAH, aktif: true },
  { id_mitra: 'MTR-02', id_pegawai: 'MTR-02', nama: 'Siti Rahmawati', username: 'siti.rahma', sobat_id: '61710102', kode_petugas: '', kategori: 'MITRA', tim: 'MITRA PENGOLAHAN', peran_boba: ROLES.PENGOLAH, aktif: true },
  { id_mitra: 'MTR-03', id_pegawai: 'MTR-03', nama: 'Faisal Akbar', username: 'faisal.akbar', sobat_id: '61710103', kode_petugas: '', kategori: 'MITRA', tim: 'MITRA PENGOLAHAN', peran_boba: ROLES.PENGOLAH, aktif: true },
  { id_mitra: 'MTR-04', id_pegawai: 'MTR-04', nama: 'Novianti Putri', username: 'novianti.putri', sobat_id: '61710104', kode_petugas: '', kategori: 'MITRA', tim: 'MITRA PENGOLAHAN', peran_boba: ROLES.PENGOLAH, aktif: true },
  { id_mitra: 'MTR-05', id_pegawai: 'MTR-05', nama: 'Wahyu Hidayat', username: 'wahyu.hidayat', sobat_id: '61710105', kode_petugas: '', kategori: 'MITRA', tim: 'MITRA PENGOLAHAN', peran_boba: ROLES.PENGOLAH, aktif: true },
  { id_mitra: 'MTR-06', id_pegawai: 'MTR-06', nama: 'Dina Marlina', username: 'dina.marlina', sobat_id: '61710106', kode_petugas: '', kategori: 'MITRA', tim: 'MITRA PENGOLAHAN', peran_boba: ROLES.PENGOLAH, aktif: true },
  { id_mitra: 'MTR-07', id_pegawai: 'MTR-07', nama: 'Arif Budiman', username: 'arif.budiman', sobat_id: '61710107', kode_petugas: '', kategori: 'MITRA', tim: 'MITRA PENGOLAHAN', peran_boba: ROLES.PENGOLAH, aktif: true },
  { id_mitra: 'MTR-08', id_pegawai: 'MTR-08', nama: 'Maya Kartika', username: 'maya.kartika', sobat_id: '61710108', kode_petugas: '', kategori: 'MITRA', tim: 'MITRA PENGOLAHAN', peran_boba: ROLES.PENGOLAH, aktif: true },

  // Mitra Petugas Pendataan Lapangan (PPL)
  { id_mitra: 'PPL-01', id_pegawai: 'PPL-01', nama: 'Rizky Pratama', username: 'rizky.ppl', sobat_id: '61710201', kode_petugas: '01001', kategori: 'MITRA', tim: 'MITRA PPL', peran_boba: 'PPL', aktif: true },
  { id_mitra: 'PPL-02', id_pegawai: 'PPL-02', nama: 'Sinta Maharani', username: 'sinta.ppl', sobat_id: '61710202', kode_petugas: '02001', kategori: 'MITRA', tim: 'MITRA PPL', peran_boba: 'PPL', aktif: true },
  { id_mitra: 'PPL-03', id_pegawai: 'PPL-03', nama: 'Dian Saputra', username: 'dian.ppl', sobat_id: '61710203', kode_petugas: '03001', kategori: 'MITRA', tim: 'MITRA PPL', peran_boba: 'PPL', aktif: true },
  { id_mitra: 'PPL-04', id_pegawai: 'PPL-04', nama: 'Mega Utami', username: 'mega.ppl', sobat_id: '61710204', kode_petugas: '04001', kategori: 'MITRA', tim: 'MITRA PPL', peran_boba: 'PPL', aktif: true },
  { id_mitra: 'PPL-05', id_pegawai: 'PPL-05', nama: 'Andri Kusuma', username: 'andri.ppl', sobat_id: '61710205', kode_petugas: '05001', kategori: 'MITRA', tim: 'MITRA PPL', peran_boba: 'PPL', aktif: true },
  { id_mitra: 'PPL-06', id_pegawai: 'PPL-06', nama: 'Novi Anggraini', username: 'novi.ppl', sobat_id: '61710206', kode_petugas: '06001', kategori: 'MITRA', tim: 'MITRA PPL', peran_boba: 'PPL', aktif: true }
];
