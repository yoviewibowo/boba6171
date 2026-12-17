# BOBA 6171 — Beranda Online Batching Dokumen BPS Kota Pontianak

Aplikasi monitoring *batching* dan serah terima dokumen **Survei Pola Konsumsi Rumah Tangga (SPKRT) 2027** (Triwulan I–IV hingga penyelesaian entri awal 2028) pada **BPS Kota Pontianak (6171)**.

> Untuk petunjuk langkah demi langkah bagi operator, Admin IPDS, PML, dan Mitra Statistik, baca [PANDUAN_PENGGUNAAN.md](PANDUAN_PENGGUNAAN.md).

---

## Fitur Utama

- **Monitoring Per Rumah Tangga (`BL-1`, `BL-2`, `BL-3`, `LK`, `S`):** Melacak 5 item dokumen per rumah tangga aktif (`Triwulan` + `NKS` + `NUS 001–010`) pada 6 kecamatan dan 29 kelurahan resmi Kota Pontianak (`batas_desa`).
- **Alur Berjenjang & Jejak Audit Timestamp:**
  `BELUM_MASUK` → `DITERIMA_ADMIN` (**PML → Admin IPDS**) → `DISERAHKAN_PENGOLAH` (**Admin IPDS → Mitra Pengolahan / Pengolah**) → `SELESAI_ENTRI`, serta dukungan status **Retur (`PERLU_KONFIRMASI`)** dan **Koreksi (Rollback 1 Tahap)** dengan alasan wajib.
- **Dashboard Analitik & Kepatuhan Pedoman SPKRT 2027 (Buku 3 & Buku 4):**
  - Pemeriksaan otomatis pasangan wajib `VPKRT27-LK` & `VPKRT27-S`.
  - Peringatan kesiapan entri `BL-1` & `BL-2` untuk tabel rekap `VPKRT27-S`.
  - Rekap progres terpisah per **Kecamatan**, **PML (Pegawai Organik)**, **PPL (Mitra Pendataan Lapangan)**, dan beban **Petugas Pengolahan (Mitra Pengolah)**.
- **Pengelolaan Terpisah 3 Kelompok Pengguna:**
  1. **Pegawai Organik BPS Kota Pontianak (34 pegawai):** Admin Pengolahan (Tim IPDS), PML, dan Viewer/Pimpinan.
  2. **Mitra Statistik — Petugas Pengolahan (`Master_Mitra` / `PENGOLAH`):** Mitra entri dokumen SPKRT.
  3. **Mitra Statistik — PPL (`Master_Mitra` / `PPL`):** Petugas Pendataan Lapangan beserta alokasi ruta/`kode_petugas`.
- **Sampel Pengganti (`DSRTP`):** Menonaktifkan dokumen sampel utama (`status_sampel = DIGANTI`, `aktif = FALSE`) dan menerbitkan sampel pengganti tanpa merusak target denominator 10 rumah tangga aktif per SLS.
- **Workbench Batching Massal & Cetak Tanda Terima:** Centang banyak dokumen sekaligus dan cetak/simpan PDF Tanda Terima Batch.
- **Dual-Mode (Mode Demo Lokal & Live Google Spreadsheet):**
  - **Mode Demo Lokal:** Memakai penyimpanan browser (`localStorage`) lengkap dengan dropdown simulasi ganti akun di kanan atas untuk keperluan pratinjau/UAT.
  - **Mode Live:** Dropdown simulasi otomatis hilang dan digantikan gerbang **Login PIN** sebelum memuat data dari Google Spreadsheet via Google Apps Script (`gas/Code.gs`).

---

## Struktur Repositori

- `index.html` — Entry point web statis tanpa build (*zero-build ES modules*).
- `config.js` — Konfigurasi bawaan aplikasi (`defaultMode`, `defaultGasUrl`).
- `styles/main.css` & `styles/print.css` — Tema *Brown Sugar Boba Atelier* dan tata letak cetak tanda terima.
- `src/constants.js` — Definisi jenis dokumen, status, aksi, peran, dan re-ekspor master kecamatan/kelurahan.
- `src/data/` — Data awal ter-sanitasi: `seed-pegawai.js` (34 organik), `seed-mitra.js` (Mitra Pengolah & PPL), `master-desa.js` (6 kec / 29 kel `batas_desa`), `seed-demo.js`.
- `src/domain/` — State machine validasi transisi (`state-machine.js`) & rekap analitik/anomali/PPL (`analytics.js`).
- `src/services/api-client.js` — Adapter `DemoStore` (`localStorage`) & `GasApiClient` (`POST text/plain`).
- `src/utils/` — Pembuat & parser CSV (`csv.js`) ramah Excel Indonesia (`;` / `,`, UTF-8 BOM) serta formatter (`format.js`).
- `src/ui/` — Ikon SVG (`icons.js`), header/footer/drawer/modal (`components.js`), dan 5 halaman view (`views/`).
- `gas/Code.gs` — Backend Google Apps Script + inisialisasi 6 tab Google Spreadsheet.
- `tests/` — Suite unit test browser (`tests/test-runner.html`, `domain.test.js`, `csv-store.test.js`).

---

## Cara Deploy Frontend ke GitHub Pages

1. Push seluruh berkas aplikasi ke repositori GitHub (`https://github.com/yoviewibowo/boba6171`).
2. Buka **Settings → Pages** pada repositori GitHub.
3. Pada *Build and deployment*, pilih **Deploy from a branch**, branch `main`, folder `/ (root)`, lalu klik **Save**.
4. Tunggu 1–2 menit hingga situs aktif di `https://yoviewibowo.github.io/boba6171/`.

*(Catatan keamanan: Jangan pernah menaruh NIP, email, nomor rekening, atau PIN asli pegawai/mitra ke dalam file kode di repositori publik. Semua PIN hanya disimpan di Google Spreadsheet pribadi satker.)*

---

## Cara Menghubungkan Backend Google Spreadsheet (Mode Live)

1. Buat Google Spreadsheet baru bernama `BOBA_6171_DB` di akun Google Drive Tim IPDS.
2. Buka menu **Extensions → Apps Script**, hapus kode bawaan, lalu tempel seluruh isi file `gas/Code.gs`.
3. Pilih fungsi **`setupInitialSheets`** di bilah editor Apps Script dan klik **Run** satu kali untuk membuat 6 tab otomatis:
   - `Master_Pegawai` (34 pegawai organik awal, PIN awal `617100` — **segera ubah PIN masing-masing di sheet**)
   - `Master_Mitra` (8 Mitra Pengolah & 6 PPL awal, PIN awal `617100`)
   - `Master_Ruta` (daftar sampel rumah tangga & alokasi PML/PPL)
   - `Status_Dokumen` (status 5 item dokumen per ruta aktif)
   - `Log_Batching` (riwayat permanen seluruh serah terima & timestamp server WIB)
   - `Rekap_Triwulan` (rumus `COUNTIFS` otomatis per triwulan & jenis dokumen)
4. Klik **Deploy → New deployment → Web app**:
   - **Execute as:** `Me`
   - **Who has access:** `Anyone` *(data tetap terkunci oleh autentikasi Username/ID + PIN dan token sesi 12 jam di Apps Script)*
5. Salin URL Web App yang berakhiran `/exec`.
6. Buka BOBA 6171 → tab **Master & Integrasi**, tempel URL `/exec`, klik **Tes Koneksi (Ping)**, lalu klik **Simpan & Hubungkan ke Live Mode**.
   *(Opsional: agar pengguna langsung diarahkan ke Mode Live saat membuka GitHub Pages, isi `defaultMode: 'live'` dan `defaultGasUrl` di `config.js`.)*

---

## Pengujian Lokal

Jalankan server statis lokal (misalnya `Live Server` atau PowerShell HTTP listener) lalu buka `/tests/test-runner.html` di browser untuk memverifikasi seluruh unit test (`TOTAL: 20 | PASSED: 20 | FAILED: 0`).

---

*Dikembangkan untuk BPS Kota Pontianak (SPKRT 2027) — **by yovie.wibowo**.*
