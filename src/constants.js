export const DOC_TYPES = ['BL-1', 'BL-2', 'BL-3', 'LK', 'S'];

export const DOC_TYPE_META = {
  'BL-1': { code: 'BL-1', label: 'VPKRT27-BL Bln 1', short: 'BL 1', desc: 'Konsumsi & bukan konsumsi bulan ke-1' },
  'BL-2': { code: 'BL-2', label: 'VPKRT27-BL Bln 2', short: 'BL 2', desc: 'Konsumsi & bukan konsumsi bulan ke-2' },
  'BL-3': { code: 'BL-3', label: 'VPKRT27-BL Bln 3', short: 'BL 3', desc: 'Konsumsi & bukan konsumsi bulan ke-3' },
  'LK': { code: 'LK', label: 'VPKRT27-LK', short: 'LK', desc: 'Lembar kerja konsumsi makanan seminggu' },
  'S': { code: 'S', label: 'VPKRT27-S', short: 'S', desc: 'Karakteristik ruta, non-makanan & pendapatan' }
};

export const DOC_STATUSES = {
  BELUM_MASUK: 'BELUM_MASUK',
  DITERIMA_ADMIN: 'DITERIMA_ADMIN',
  DISERAHKAN_PENGOLAH: 'DISERAHKAN_PENGOLAH',
  SELESAI_ENTRI: 'SELESAI_ENTRI',
  PERLU_KONFIRMASI: 'PERLU_KONFIRMASI'
};

export const STATUS_ORDER = [
  DOC_STATUSES.BELUM_MASUK,
  DOC_STATUSES.DITERIMA_ADMIN,
  DOC_STATUSES.DISERAHKAN_PENGOLAH,
  DOC_STATUSES.SELESAI_ENTRI,
  DOC_STATUSES.PERLU_KONFIRMASI
];

export const STATUS_META = {
  BELUM_MASUK: { label: 'Belum Masuk', short: 'Belum', tone: 'neutral', step: 0 },
  DITERIMA_ADMIN: { label: 'Diterima Admin', short: 'Admin', tone: 'info', step: 1 },
  DISERAHKAN_PENGOLAH: { label: 'Di Pengolah', short: 'Pengolah', tone: 'warning', step: 2 },
  SELESAI_ENTRI: { label: 'Selesai Entri', short: 'Selesai', tone: 'success', step: 3 },
  PERLU_KONFIRMASI: { label: 'Konfirmasi PML', short: 'Retur', tone: 'danger', step: -1 }
};

export const ACTIONS = {
  TERIMA_ADMIN: 'TERIMA_ADMIN',
  SERAH_PENGOLAH: 'SERAH_PENGOLAH',
  SELESAI_ENTRI: 'SELESAI_ENTRI',
  RETUR_PML: 'RETUR_PML',
  KOREKSI: 'KOREKSI'
};

export const ACTION_META = {
  TERIMA_ADMIN: { label: 'Terima dari PML', badge: 'Receiving', prefix: 'RCV', targetLabel: 'PML Penyerah' },
  SERAH_PENGOLAH: { label: 'Serahkan ke Pengolah', badge: 'Distribusi', prefix: 'DST', targetLabel: 'Petugas Pengolahan Penerima' },
  SELESAI_ENTRI: { label: 'Tandai Selesai Entri', badge: 'Selesai', prefix: 'ENT', targetLabel: 'Petugas Pengolahan' },
  RETUR_PML: { label: 'Kembalikan ke PML', badge: 'Konfirmasi', prefix: 'RET', targetLabel: 'PML Tujuan' },
  KOREKSI: { label: 'Koreksi (Rollback 1 Tahap)', badge: 'Koreksi', prefix: 'KOR', targetLabel: 'Alasan Koreksi' }
};

export const ROLES = {
  ADMIN_IPDS: 'ADMIN_IPDS',
  PML: 'PML',
  PENGOLAH: 'PENGOLAH',
  VIEWER: 'VIEWER'
};

export const ROLE_META = {
  ADMIN_IPDS: { label: 'Admin Pengolahan (IPDS)', short: 'Admin IPDS' },
  PML: { label: 'PML (Pengawas Lapangan)', short: 'PML' },
  PENGOLAH: { label: 'Petugas Pengolahan', short: 'Pengolah' },
  VIEWER: { label: 'Monitoring / Pimpinan', short: 'Viewer' },
  PPL: { label: 'PPL (Pendataan Lapangan — Mitra)', short: 'Mitra PPL' }
};

export const TRIWULAN_META = [
  { id: 1, label: 'Triwulan I', short: 'TW I', periode: 'Jan–Mar 2027', entri: 'Feb–Apr 2027' },
  { id: 2, label: 'Triwulan II', short: 'TW II', periode: 'Apr–Jun 2027', entri: 'Mei–Jul 2027' },
  { id: 3, label: 'Triwulan III', short: 'TW III', periode: 'Jul–Sep 2027', entri: 'Agt–Okt 2027' },
  { id: 4, label: 'Triwulan IV', short: 'TW IV', periode: 'Okt–Des 2027', entri: 'Nov 2027–Jan 2028' }
];

export { MASTER_DESA_PONTIANAK, findDesaMeta, getDesaByKecamatan } from './data/master-desa.js';

export const KECAMATAN_PONTIANAK = [
  { kode: '010', nama: 'Pontianak Selatan' },
  { kode: '011', nama: 'Pontianak Tenggara' },
  { kode: '020', nama: 'Pontianak Timur' },
  { kode: '030', nama: 'Pontianak Barat' },
  { kode: '031', nama: 'Pontianak Kota' },
  { kode: '040', nama: 'Pontianak Utara' }
];

export const KASUS_RECALL = ['Normal', 'Kasus 1', 'Kasus 2', 'Kasus 3'];
