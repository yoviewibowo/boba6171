# Panduan Penggunaan Web BOBA 6171

**BOBA 6171 (Beranda Online Batching Dokumen BPS Kota Pontianak)** digunakan untuk memantau arus dokumen **SPKRT 2027** (`BL-1`, `BL-2`, `BL-3`, `LK`, dan `S`) dari lapangan (**PPL & PML**) ke **Admin Pengolahan (Tim IPDS)** hingga **Petugas Pengolahan (Mitra Statistik)**.

---

## 1. Perbedaan Mode Demo Lokal vs Mode Live

- **Mode Demo Lokal (Simulasi/UAT):**
  - Menggunakan penyimpanan sementara browser (`localStorage`).
  - Di pojok kanan atas terdapat dropdown **Demo:** (`Simulasi Akun`) untuk menguji tampilan dari sudut pandang **Admin IPDS**, **PML**, maupun **Mitra Pengolah** tanpa harus login ulang.
- **Mode Live (Terhubung Google Spreadsheet):**
  - Dropdown **Demo:** di kanan atas **otomatis hilang**.
  - Pengguna wajib masuk melalui layar **Login PIN** (`URL Apps Script` + `Username/ID` + `PIN`).
  - Setelah login, pojok kanan atas hanya menampilkan nama akun yang sedang aktif, peran, dan tombol **Keluar**.

---

## 2. Pembagian Hak Akses

| Peran | Siapa | Wewenang di BOBA 6171 |
|---|---|---|
| **Admin IPDS** | Tim IPDS BPS Kota Pontianak | Menerima dokumen dari PML (`TERIMA_ADMIN`), menyerahkan ke Pengolah (`SERAH_PENGOLAH`), menandai selesai entri, meretur ke PML (`RETUR_PML`), koreksi rollback 1 tahap (`KOREKSI`), impor CSV sampel/alokasi/mitra, mencatat sampel pengganti, dan mengubah peran user. |
| **Mitra Pengolah** | Mitra Statistik Pengolahan | Melihat progres dan menandai **Selesai Entri** (`SELESAI_ENTRI`) pada dokumen yang diserahkan kepadanya. |
| **PML / Viewer** | Pegawai Organik PML & Pimpinan | Memantau progres di Dashboard, Matriks Per Ruta, memeriksa catatan retur/anomali LK–S/BL-1 & BL-2, dan mengunduh rekap CSV. |
| **Mitra PPL** | Petugas Pendataan Lapangan | Tercatat di `Master_Mitra` (`PPL`) dan alokasi `Master_Ruta` untuk monitoring progres per PPL di Dashboard *(tidak memerlukan login aplikasi)*. |

---

## 3. Alur Operasional Harian

### A. Memantau Progres di Tab **Dashboard**
1. Pilih filter **Triwulan** (`Semua TW`, `TW I`, `TW II`, `TW III`, atau `TW IV`) di bilah navigasi atas.
2. Periksa **Strip Alur Boba** (`Belum Masuk` → `Diterima Admin IPDS` → `Di Pengolah` → `Selesai Entri` + `Konfirmasi PML`) dan 6 kartu KPI target rumah tangga serta masing-masing dokumen (`BL-1`, `BL-2`, `BL-3`, `LK`, `S`).
3. Periksa kotak **Peringatan Kepatuhan Pedoman SPKRT 2027 (Buku 3 & Buku 4)**:
   - **Anomali Pasangan LK–S:** Jika `VPKRT27-LK` sudah masuk tetapi `VPKRT27-S` belum masuk (atau sebaliknya). Klik **Buka** untuk langsung melompat ke NKS terkait.
   - **Rekap BL-1 & BL-2 Belum Siap:** Jika dokumen tahap akhir (`BL-3`, `LK`, atau `S`) sudah masuk tetapi `BL-1`/`BL-2` belum `Selesai Entri`.
   - **Retur / Perlu Konfirmasi PML:** Dokumen yang dikembalikan Admin IPDS untuk dikonfirmasi ulang oleh PML.
4. Pantau **4 tabel rekap** di bagian bawah: per **Kecamatan**, per **PML**, per **PPL (Mitra Lapangan)**, dan beban **Petugas Pengolahan**.

### B. Mengecek & Memproses Satuan di Tab **Matriks Per Ruta**
1. Gunakan 5 filter utama: **Cari NKS / KRT / PML**, **Kecamatan** (6 kecamatan), **Kelurahan** (29 kelurahan resmi Kota Pontianak), **PML**, dan **Status Dokumen**.
2. Centang **Hanya Anomali/Retur** untuk menyaring rumah tangga yang butuh tindak lanjut segera, atau **Tampilkan Sampel Diganti** untuk melihat riwayat ruta utama (`DIGANTI`) yang sudah diganti dari DSRTP.
3. Klik salah satu **pill dokumen** (`BL-1` s.d. `S`) untuk membuka **Panel Detail (Drawer)** berisi riwayat timestamp, pihak terkait, serta tombol **Aksi Cepat Dokumen**.
4. Klik tombol **Batch NKS Ini** pada header kartu SLS untuk langsung memproses NKS tersebut di tab Workbench.

### C. Receiving & Distribusi Massal di Tab **Workbench Batching**
1. Pilih salah satu dari 4 mode aksi:
   - **Terima dari PML** *(PML → Admin IPDS)*
   - **Serahkan ke Pengolah** *(Admin IPDS → Mitra Pengolahan)*
   - **Tandai Selesai Entri**
   - **Kembalikan ke PML** *(catatan wajib diisi)*
2. Saring **NKS / SLS** dan **Jenis Dokumen** bila perlu, lalu centang dokumen yang ingin diproses (atau klik **Pilih Semua Siap**).
   - *Catatan integritas:* Satu batch hanya boleh memproses dokumen pada status asal yang seragam.
3. Pada bar bawah berwarna espresso gelap, pilih **PML Penyerah** atau **Petugas Pengolahan Penerima** (Mitra Statistik tampil di kelompok paling atas) serta isi catatan bila diperlukan.
4. Klik **Simpan Batch**. Aplikasi otomatis menyimpan timestamp WIB, kode batch (`RCV-...` / `DST-...` / `ENT-...` / `RET-...`), dan memunculkan **Pratinjau Tanda Terima Batch** yang dapat langsung dicetak atau disimpan sebagai PDF.

### D. Mengunduh Laporan & Mengoreksi Kesalahan
- **Koreksi 1 Tahap (`Rollback`):** Buka dokumen lewat **Matriks Per Ruta**, lalu di panel detail isi catatan alasan koreksi dan klik tombol **Koreksi → ...**.
- **Ekspor CSV:** Buka tab **Riwayat & Ekspor** untuk menelusuri log transaksi atau mengunduh **CSV Rekap Status** dan **CSV Log Audit** (otomatis berformat UTF-8 BOM yang rapi saat dibuka di Microsoft Excel).

---

## 4. Cara Mengelola Sampel, Alokasi PPL/PML & Mitra Statistik

Anda dapat mengelola data master melalui **dua cara** (keduanya langsung tersinkron jika memakai Mode Live):

### Cara 1: Unggah File CSV dari Excel ke Aplikasi (Tab **Master & Integrasi**)
Aplikasi mendukung file `.csv` hasil **Excel → Save As → CSV (UTF-8 / Comma delimited)** baik dengan pemisah koma (`,`) maupun titik koma (`;`).

1. **Impor Sampel DSRTU & Alokasi PML/PPL (`Master_Ruta`):**
   - Klik **Template CSV Sampel/Alokasi** untuk mengunduh contoh kolom (`triwulan`, `kode_kec`, `nama_kec`, `kode_desa`, `nama_desa`, `kode_sls`, `nama_sls`, `nks`, `nus`, `jenis_sampel`, `nama_krt`, `pml_nama`, `ppl_nama`, `kode_petugas`, dst.).
   - Jika Anda mengunggah ulang ruta yang `id_ruta`-nya sudah ada (misal untuk memperbarui kolom `pml_nama`, `ppl_nama`, dan `kode_petugas`), **alokasi petugas akan diperbarui tanpa menghapus progres dokumen yang sedang berjalan**.
2. **Impor Massal Mitra Pengolahan & Mitra PPL (`Master_Mitra`):**
   - Klik **Template CSV Mitra** (`nama`, `peran_boba`, `username`, `sobat_id`, `kode_petugas`, `aktif`).
   - Isi kolom `peran_boba` dengan **`PENGOLAH`** (untuk Petugas Pengolahan) atau **`PPL`** (untuk Petugas Pendataan Lapangan), lalu unggah lewat kotak **Impor Massal Daftar Mitra**.
   - Untuk menambah satuan, cukup isi form **+ Tambah** pada kartu **Daftar Mitra Statistik**.
3. **Penggantian Sampel (`DSRTU → DSRTP`):**
   - Pada form **Catat Penggantian Sampel**, pilih rumah tangga utama yang diganti, masukkan `NUS Pengganti` dari DSRTP, pilih `Kasus Recall` (Kasus 1/2/3 sesuai Buku 3 Bab 3.4.6), isi nama KRT pengganti, lalu klik **Simpan Penggantian Sampel**.

### Cara 2: Edit atau Copy-Paste Langsung di Google Spreadsheet (`BOBA_6171_DB`)
Jika Admin IPDS lebih nyaman menyunting langsung dari tabel Excel/Spreadsheet:
- Buka tab **`Master_Mitra`** di Google Spreadsheet untuk menambah, mengedit, atau mengubah status `aktif` (`TRUE`/`FALSE`) Mitra Pengolah & Mitra PPL.
- Buka tab **`Master_Ruta`** untuk menyalin alokasi `pml_nama`, `ppl_nama`, `kode_petugas`, atau daftar rumah tangga langsung dari sheet kerja IPDS.
  - *Penting jika menambah baris baru langsung di `Master_Ruta` secara manual:* pastikan juga baris dokumennya (`BL-1`, `BL-2`, `BL-3`, `LK`, `S`) dibuat pada `Status_Dokumen` — karena itu untuk penambahan ruta baru disarankan tetap melalui **Impor CSV di tab Master & Integrasi** agar 5 dokumen awal langsung terbuat otomatis, sedangkan untuk **mengubah kolom alokasi (`pml_nama`, `ppl_nama`, `kode_petugas`)** pada ruta yang sudah ada aman dilakukan langsung di Google Spreadsheet.
- Perubahan di Spreadsheet akan langsung terbaca ketika pengguna memuat ulang (*refresh*) halaman BOBA 6171.
