import { KASUS_RECALL, KECAMATAN_PONTIANAK, MASTER_DESA_PONTIANAK, getDesaByKecamatan, ROLES, ROLE_META } from '../../constants.js';
import { escapeHtml } from '../../utils/format.js';
import { iconSvg } from '../icons.js';

export function renderAdminView(state) {
  const { user, pegawai, mitra = [], rutas, mode, gasUrl, adminKecFilter = '' } = state;
  const isAdmin = user?.peran_boba === ROLES.ADMIN_IPDS;
  const activeRutas = rutas.filter((r) => r.status_sampel === 'AKTIF');
  const visibleDesa = getDesaByKecamatan(adminKecFilter);
  const mitraPengolah = mitra.filter((m) => m.peran_boba !== 'PPL');
  const mitraPpl = mitra.filter((m) => m.peran_boba === 'PPL');
  const activePengolahCount = mitraPengolah.filter((m) => m.aktif).length;
  const activePplCount = mitraPpl.filter((m) => m.aktif).length;

  return `
    <section aria-labelledby="admin-title">
      <div class="section-head">
        <div>
          <h2 id="admin-title" class="section-title">
            ${iconSvg('admin', 22)}
            <span>Master Data, Pegawai &amp; Integrasi Google Sheets</span>
          </h2>
          <p class="section-sub">Kelola daftar pegawai BPS Kota Pontianak, master kecamatan/kelurahan (<span class="mono">batas_desa</span>), impor DSRTU/DSRTP, dan koneksi Apps Script.</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn" data-action="open-change-pin">${iconSvg('key', 15)} Ubah PIN Saya</button>
          ${
            mode === 'demo'
              ? `<button type="button" class="btn btn-danger" data-action="reset-demo">Reset Data Demo</button>`
              : ''
          }
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">${iconSvg('cup', 17)} Koneksi Backend Google Spreadsheet</h3>
            <span class="badge ${mode === 'live' ? 'tone-success' : 'tone-warning'}">
              <span class="pearl-dot ${mode === 'live' ? 'pearl-success' : 'pearl-warning'}" aria-hidden="true"></span>
              ${mode === 'live' ? 'Live Spreadsheet' : 'Mode Demo Lokal'}
            </span>
          </div>

          <form id="gas-config-form" class="field" style="gap:10px;">
            <div class="field">
              <label for="cfg-gas-url">URL Web App Google Apps Script (/exec)</label>
              <input id="cfg-gas-url" name="gasUrl" type="url" value="${escapeHtml(gasUrl)}" placeholder="https://script.google.com/macros/s/.../exec" />
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:8px;">
              <button type="button" class="btn btn-sm" data-action="ping-gas">Tes Koneksi (Ping)</button>
              <button type="submit" class="btn btn-primary btn-sm">Simpan &amp; Hubungkan ke Live Mode</button>
              ${mode === 'live' ? `<button type="button" class="btn btn-sm" data-action="switch-to-demo">Kembali ke Mode Demo</button>` : ''}
            </div>
          </form>

          <div style="margin-top:14px;font-size:0.83rem;color:var(--text-secondary);">
            <strong>Panduan Setup 4 Langkah (Spreadsheet Tim IPDS):</strong>
            <ol style="margin:6px 0 0;padding-left:18px;display:flex;flex-direction:column;gap:4px;">
              <li>Buat Google Spreadsheet baru bernama <span class="mono">BOBA_6171_DB</span>, lalu buka <em>Extensions → Apps Script</em>.</li>
              <li>Salin seluruh isi berkas <span class="mono">gas/Code.gs</span> di repositori ke editor Apps Script.</li>
              <li>Jalankan fungsi <span class="mono">setupInitialSheets</span> sekali untuk membuat 6 tab otomatis (termasuk <span class="mono">Master_Mitra</span> untuk Mitra Pengolahan &amp; PPL, rumus <span class="mono">Rekap_Triwulan</span>, 34 pegawai organik &amp; 14 mitra awal, PIN default <span class="mono">617100</span>).</li>
              <li>Klik <em>Deploy → New deployment → Web app</em> (<em>Execute as: Me</em>, <em>Who has access: Anyone</em>), lalu tempel URL <span class="mono">/exec</span> di atas.</li>
            </ol>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title">${iconSvg('doc', 17)} Impor CSV Sampel DSRTU, Alokasi PPL/PML &amp; Sampel Pengganti</h3>
            <button type="button" class="btn btn-sm" data-action="download-template-csv">${iconSvg('download', 14)} Template CSV Sampel/Alokasi</button>
          </div>

          ${
            !isAdmin
              ? '<div class="alert-box tone-neutral">Hanya akun berwenang <strong>Admin IPDS</strong> yang dapat mengimpor ruta/alokasi atau mencatat penggantian sampel.</div>'
              : `
                <div class="field" style="margin-bottom:14px;">
                  <label for="csv-import-input">Unggah CSV Sampel &amp; Alokasi Petugas (<span class="mono">pml_nama</span>, <span class="mono">ppl_nama</span>, <span class="mono">kode_petugas</span>)</label>
                  <input id="csv-import-input" type="file" accept=".csv,text/csv" />
                  <small style="color:var(--text-muted);">Dari Excel, pilih <em>Save As → CSV (UTF-8 / Comma delimited)</em> (mendukung pemisah <code>,</code> maupun <code>;</code>), atau sunting langsung sheet <span class="mono">Master_Ruta</span> di Google Spreadsheet. Mengunggah ulang ruta yang sudah ada akan memperbarui alokasi PPL/PML tanpa menghapus progres dokumen.</small>
                </div>

                <form id="replace-sample-form" style="border-top:1px solid var(--border);padding-top:12px;display:flex;flex-direction:column;gap:10px;">
                  <strong style="font-size:0.86rem;">Catat Penggantian Sampel (DSRTU → DSRTP)</strong>
                  <div class="field">
                    <label for="rep-old">Rumah Tangga Utama yang Diganti</label>
                    <select id="rep-old" name="replace_id_ruta" required>
                      ${activeRutas
                        .map(
                          (r) => `<option value="${escapeHtml(r.id_ruta)}">TW${r.triwulan} · NKS ${escapeHtml(r.nks)} / NUS ${escapeHtml(r.nus)} — ${escapeHtml(r.nama_krt)}</option>`
                        )
                        .join('')}
                    </select>
                  </div>
                  <div class="form-grid">
                    <div class="field">
                      <label for="rep-nus">NUS Pengganti (dari DSRTP)</label>
                      <input id="rep-nus" name="nus" type="text" required placeholder="Contoh: 012" />
                    </div>
                    <div class="field">
                      <label for="rep-kasus">Kasus Recall (Buku 3 Bab 3.4.6)</label>
                      <select id="rep-kasus" name="kasus_recall">
                        ${KASUS_RECALL.map((k) => `<option value="${escapeHtml(k)}">${escapeHtml(k)}</option>`).join('')}
                      </select>
                    </div>
                  </div>
                  <div class="form-grid">
                    <div class="field">
                      <label for="rep-nama">Nama Kepala Rumah Tangga Pengganti</label>
                      <input id="rep-nama" name="nama_krt" type="text" required placeholder="Nama KRT pengganti" />
                    </div>
                    <div class="field">
                      <label for="rep-alamat">Alamat</label>
                      <input id="rep-alamat" name="alamat" type="text" placeholder="Jalan / Gang / No" />
                    </div>
                  </div>
                  <div>
                    <button type="submit" class="btn btn-primary btn-sm">Simpan Penggantian Sampel</button>
                  </div>
                </form>
              `
          }
        </div>
      </div>

      <div class="card" style="margin-bottom:16px;">
        <div class="card-header">
          <div>
            <h3 class="card-title">${iconSvg('mapPin', 17)} Master Wilayah Kota Pontianak (${KECAMATAN_PONTIANAK.length} Kecamatan · ${MASTER_DESA_PONTIANAK.length} Kelurahan)</h3>
            <p class="section-sub">Referensi resmi kode kecamatan &amp; kelurahan BPS Kota Pontianak (<span class="mono">6171</span>) dari master <span class="mono">batas_desa</span>.</p>
          </div>
          <div class="field" style="min-width:210px;">
            <label for="admin-kec-filter" class="sr-only" style="position:absolute;left:-9999px;">Filter Kecamatan</label>
            <select id="admin-kec-filter" aria-label="Filter master kelurahan menurut kecamatan">
              <option value="">Semua Kecamatan (${MASTER_DESA_PONTIANAK.length} Kel.)</option>
              ${KECAMATAN_PONTIANAK.map(
                (k) => `<option value="${k.kode}" ${adminKecFilter === k.kode ? 'selected' : ''}>${k.kode} — ${escapeHtml(k.nama)}</option>`
              ).join('')}
            </select>
          </div>
        </div>
        <div class="table-wrap table-compact" style="max-height:300px;overflow-y:auto;">
          <table>
            <thead>
              <tr>
                <th>ID Desa</th>
                <th>Kode Kec</th>
                <th>Nama Kecamatan</th>
                <th>Kode Kel</th>
                <th>Nama Kelurahan</th>
                <th>Kode Pos</th>
              </tr>
            </thead>
            <tbody>
              ${visibleDesa
                .map(
                  (d) => `
                  <tr>
                    <td class="mono">${escapeHtml(d.iddesa)}</td>
                    <td class="mono">${escapeHtml(d.kode_kec)}</td>
                    <td>${escapeHtml(d.nama_kec)}</td>
                    <td class="mono">${escapeHtml(d.kode_desa)}</td>
                    <td><strong>${escapeHtml(d.nama_desa)}</strong></td>
                    <td class="mono">${escapeHtml(d.kodepos)}</td>
                  </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card" style="margin-bottom:16px;">
        <div class="card-header">
          <div>
            <h3 class="card-title">${iconSvg('users', 17)} Daftar Mitra Statistik — Petugas Pengolahan &amp; PPL (${activePengolahCount} Pengolah · ${activePplCount} PPL)</h3>
            <p class="section-sub">Terpisah dari pegawai organik BPS Kota Pontianak. Dapat ditambah satuan, diimpor massal via CSV dari Excel, atau disunting langsung di sheet <span class="mono">Master_Mitra</span>.</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <button type="button" class="btn btn-sm" data-action="download-mitra-template-csv">${iconSvg('download', 14)} Template CSV Mitra</button>
            <span class="badge tone-warning"><span class="pearl-dot pearl-warning" aria-hidden="true"></span> ${mitra.length} Total Mitra</span>
          </div>
        </div>

        ${
          isAdmin
            ? `
              <div class="toolbar" style="background:var(--bg-subtle);margin-bottom:14px;">
                <form id="add-mitra-form" style="width:100%;">
                  <div class="mitra-form-fields">
                    <div class="field">
                      <label for="mitra-peran">Peran Mitra</label>
                      <select id="mitra-peran" name="peran_boba">
                        <option value="PENGOLAH">Petugas Pengolahan</option>
                        <option value="PPL">PPL (Lapangan)</option>
                      </select>
                    </div>
                    <div class="field">
                      <label for="mitra-nama">Nama Lengkap Mitra</label>
                      <input id="mitra-nama" name="nama" type="text" required placeholder="Contoh: Andi Gunawan" />
                    </div>
                    <div class="field">
                      <label for="mitra-username">Username / ID Unik</label>
                      <input id="mitra-username" name="username" type="text" required placeholder="Contoh: andi.mitra" />
                    </div>
                    <div class="field">
                      <label for="mitra-sobat">ID Sobat (Opsional)</label>
                      <input id="mitra-sobat" name="sobat_id" type="text" placeholder="61710109" />
                    </div>
                    <div class="field">
                      <label for="mitra-kode">Kode PPL (Opsional)</label>
                      <input id="mitra-kode" name="kode_petugas" type="text" placeholder="01002" />
                    </div>
                    <button type="submit" class="btn btn-primary">+ Tambah</button>
                  </div>
                </form>
                <div class="toolbar-toggles">
                  <div class="field" style="flex:1;min-width:260px;">
                    <label for="mitra-csv-input">Impor Massal Daftar Mitra (Pengolah &amp; PPL) dari File CSV Excel</label>
                    <input id="mitra-csv-input" type="file" accept=".csv,text/csv" />
                  </div>
                </div>
              </div>
            `
            : ''
        }

        <div class="grid-2" style="margin-bottom:0;">
          <div>
            <h4 style="margin:0 0 8px;font-size:0.86rem;color:var(--boba-espresso);">Petugas Pengolahan (${activePengolahCount}/${mitraPengolah.length} Aktif)</h4>
            <div class="table-wrap table-compact">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Nama Mitra</th>
                    <th>Username / Sobat</th>
                    <th>Status</th>
                    ${isAdmin ? '<th>Aksi</th>' : ''}
                  </tr>
                </thead>
                <tbody>
                  ${
                    mitraPengolah.length === 0
                      ? `<tr><td colspan="${isAdmin ? 5 : 4}" class="empty-state">Belum ada Mitra Pengolahan.</td></tr>`
                      : mitraPengolah
                          .map(
                            (m) => `
                            <tr>
                              <td class="mono">${escapeHtml(m.id_mitra)}</td>
                              <td><strong>${escapeHtml(m.nama)}</strong></td>
                              <td>
                                <div class="mono" style="font-size:0.78rem;">${escapeHtml(m.username)}</div>
                                ${m.sobat_id ? `<div class="mono" style="font-size:0.71rem;color:var(--text-muted);">Sobat: ${escapeHtml(m.sobat_id)}</div>` : ''}
                              </td>
                              <td>
                                <span class="badge ${m.aktif ? 'tone-success' : 'tone-neutral'}">
                                  <span class="pearl-dot ${m.aktif ? 'pearl-success' : 'pearl-neutral'}" aria-hidden="true"></span>
                                  ${m.aktif ? 'Aktif' : 'Nonaktif'}
                                </span>
                              </td>
                              ${
                                isAdmin
                                  ? `<td>
                                      <div style="display:flex;gap:6px;flex-wrap:wrap;">
                                        <button type="button" class="btn btn-sm" data-toggle-mitra="${escapeHtml(m.id_mitra)}">
                                          ${m.aktif ? 'Nonaktifkan' : 'Aktifkan'}
                                        </button>
                                        <button type="button" class="btn btn-sm" data-reset-pin="${escapeHtml(m.id_mitra)}" data-reset-nama="${escapeHtml(m.nama)}" title="Reset PIN ke 617100">Reset PIN</button>
                                      </div>
                                    </td>`
                                  : ''
                              }
                            </tr>`
                          )
                          .join('')
                  }
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <h4 style="margin:0 0 8px;font-size:0.86rem;color:var(--boba-espresso);">PPL / Petugas Pendataan Lapangan (${activePplCount}/${mitraPpl.length} Aktif)</h4>
            <div class="table-wrap table-compact">
              <table>
                <thead>
                  <tr>
                    <th>ID / Kode</th>
                    <th>Nama PPL</th>
                    <th>ID Sobat</th>
                    <th>Status</th>
                    ${isAdmin ? '<th>Aksi</th>' : ''}
                  </tr>
                </thead>
                <tbody>
                  ${
                    mitraPpl.length === 0
                      ? `<tr><td colspan="${isAdmin ? 5 : 4}" class="empty-state">Belum ada Mitra PPL.</td></tr>`
                      : mitraPpl
                          .map(
                            (m) => `
                            <tr>
                              <td>
                                <div class="mono"><strong>${escapeHtml(m.id_mitra)}</strong></div>
                                ${m.kode_petugas ? `<div class="mono" style="font-size:0.71rem;color:var(--text-muted);">${escapeHtml(m.kode_petugas)}</div>` : ''}
                              </td>
                              <td>
                                <strong>${escapeHtml(m.nama)}</strong>
                                <div class="mono" style="font-size:0.72rem;color:var(--text-muted);">${escapeHtml(m.username)}</div>
                              </td>
                              <td class="mono">${escapeHtml(m.sobat_id || '-')}</td>
                              <td>
                                <span class="badge ${m.aktif ? 'tone-info' : 'tone-neutral'}">
                                  <span class="pearl-dot ${m.aktif ? 'pearl-info' : 'pearl-neutral'}" aria-hidden="true"></span>
                                  ${m.aktif ? 'Aktif' : 'Nonaktif'}
                                </span>
                              </td>
                              ${
                                isAdmin
                                  ? `<td>
                                      <button type="button" class="btn btn-sm" data-toggle-mitra="${escapeHtml(m.id_mitra)}">
                                        ${m.aktif ? 'Nonaktifkan' : 'Aktifkan'}
                                      </button>
                                    </td>`
                                  : ''
                              }
                            </tr>`
                          )
                          .join('')
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">${iconSvg('users', 17)} Daftar Pegawai Organik BPS Kota Pontianak (${pegawai.length} Pegawai Organik)</h3>
            <p class="section-sub">Mode Demo publik hanya menampilkan Nama, Tim, Username, dan Peran BOBA (tanpa NIP/Email/Rekening).</p>
          </div>
          <span class="badge tone-info">${KECAMATAN_PONTIANAK.length} Kec · ${MASTER_DESA_PONTIANAK.length} Kel</span>
        </div>
        <div class="table-wrap table-compact">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Nama Pegawai Organik</th>
                <th>Username</th>
                <th>Tim</th>
                <th>Peran BOBA 6171</th>
                ${isAdmin ? '<th>PIN</th>' : ''}
              </tr>
            </thead>
            <tbody>
              ${pegawai
                .map(
                  (p) => `
                  <tr>
                    <td class="mono">${escapeHtml(p.id_pegawai)}</td>
                    <td><strong>${escapeHtml(p.nama)}</strong></td>
                    <td class="mono">${escapeHtml(p.username)}</td>
                    <td><span class="badge tone-neutral">${escapeHtml(p.tim)}</span></td>
                    <td>
                      ${
                        isAdmin
                          ? `
                            <select class="role-select-uniform" data-pegawai-role="${escapeHtml(p.id_pegawai)}" aria-label="Peran ${escapeHtml(p.nama)}">
                              ${Object.values(ROLES)
                                .map((r) => `<option value="${r}" ${p.peran_boba === r ? 'selected' : ''}>${escapeHtml(ROLE_META[r].short)}</option>`)
                                .join('')}
                            </select>`
                          : `<span class="badge tone-info">${escapeHtml(ROLE_META[p.peran_boba]?.short || p.peran_boba)}</span>`
                      }
                    </td>
                    ${
                      isAdmin
                        ? `<td><button type="button" class="btn btn-sm" data-reset-pin="${escapeHtml(p.id_pegawai)}" data-reset-nama="${escapeHtml(p.nama)}" title="Reset PIN ke 617100">Reset PIN</button></td>`
                        : ''
                    }
                  </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  `;
}
