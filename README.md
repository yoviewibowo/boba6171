# BOBA 6171 — Beranda Online Batching Dokumen BPS Kota Pontianak

Aplikasi monitoring *batching* dan serah terima dokumen **Survei Pola Konsumsi Rumah Tangga (SPKRT) 2027** dari kegiatan lapangan ke kegiatan pengolahan pada **BPS Kota Pontianak (6171)**.

## Fitur Utama

- **Monitoring Per Rumah Tangga (4 Triwulan):** Melacak 5 dokumen per rumah tangga (`BL-1`, `BL-2`, `BL-3`, `LK`, `S`) sepanjang Triwulan I–IV 2027 hingga penyelesaian pengolahan awal 2028.
- **Alur Berjenjang & Jejak Audit Timestamp:** Mencatat serah terima dari **PML → Admin Pengolahan (Tim IPDS) → Petugas Pengolahan**, termasuk status retur **Konfirmasi PML** dan **Koreksi (Rollback 1 Tahap)**.
- **Kepatuhan Pedoman SPKRT 2027 (Buku 3 & Buku 4):**
  - Pemeriksaan pasangan wajib `VPKRT27-LK` & `VPKRT27-S`.
  - Peringatan kesiapan entri `BL-1` & `BL-2` untuk pencetakan tabel rekap `VPKRT27-S`.
  - Dukungan **Sampel Pengganti (`DSRTP`)** dan kasus *recall* tanpa merusak denominator 10 rumah tangga aktif per SLS.
- **Workbench Batching Massal & Cetak Tanda Terima:** Admin IPDS dapat menerima atau menyerahkan banyak dokumen per NKS/SLS sekaligus dan mencetak Berita Acara / Tanda Terima Batch.
- **Dual-Mode (Mode Demo Lokal & Live Google Spreadsheet):**
  - Langsung dapat dicoba melalui Mode Demo dengan 34 daftar pegawai aktif BPS Kota Pontianak (disanitasi: Nama + Tim) dan master 6 kecamatan / 29 kelurahan Kota Pontianak.
  - Terhubung ke Google Spreadsheet via **Google Apps Script (`gas/Code.gs`)** dengan login PIN & token sesi.

## Cara Deploy ke GitHub Pages

1. Push seluruh isi repositori ini ke `https://github.com/yoviewibowo/boba6171`.
2. Buka **Settings → Pages** di GitHub, pilih branch `main` dan folder `/ (root)`.
3. Akses situs di `https://yoviewibowo.github.io/boba6171/`.

## Cara Menghubungkan Backend Google Spreadsheet

1. Buat Google Spreadsheet baru bernama `BOBA_6171_DB`.
2. Buka **Extensions → Apps Script**, tempel isi file `gas/Code.gs`.
3. Jalankan fungsi `setupInitialSheets` satu kali untuk membuat 6 tab (`Master_Pegawai`, `Master_Mitra`, `Master_Ruta`, `Status_Dokumen`, `Log_Batching`, `Rekap_Triwulan`) beserta rumus `COUNTIFS`, 34 pegawai organik awal, dan 8 mitra pengolahan awal (PIN awal `617100` — segera ubah di sheet `Master_Pegawai` / `Master_Mitra`).
4. Klik **Deploy → New deployment → Web app** (*Execute as: Me*, *Who has access: Anyone*), salin URL `/exec`.
5. Buka tab **Master & Integrasi** di BOBA 6171, tempel URL `/exec`, uji koneksi (**Ping**), lalu klik **Simpan & Hubungkan ke Live Mode**.
