import { KASUS_RECALL, KECAMATAN_PONTIANAK, MASTER_DESA_PONTIANAK, getDesaByKecamatan, ROLES, ROLE_META } from '../../constants.js';
import { escapeHtml } from '../../utils/format.js';
import { iconSvg } from '../icons.js';

export function renderAdminView(state) {
  const { user, pegawai, mitra = [], rutas, mode, gasUrl, adminKecFilter = '' } = state;
  const isAdmin = user?.peran_boba === ROLES.ADMIN_IPDS;
  const activeRutas = rutas.filter((r) => r.status_sampel === 'AKTIF');
  const visibleDesa = getDesaByKecamatan(adminKecFilter);
  const activeMitraCount = mitra.filter((m) => m.aktif).length;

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
        ${
          mode === 'demo'
            ? `<button type="button" class="btn btn-danger" data-action="reset-demo">Reset Data Demo</button>`
            : ''
        }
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
              <li>Jalankan fungsi <span class="mono">setupInitialSheets</span> sekali untuk membuat 6 tab otomatis (termasuk <span class="mono">Master_Mitra</span>, rumus <span class="mono">Rekap_Triwulan</span>, 34 pegawai organik &amp; 8 mitra awal, PIN default <span class="mono">617100</span>).</li>
              <li>Klik <em>Deploy → New deployment → Web app</em> (<em>Execute as: Me</em>, <em>Who has access: Anyone</em>), lalu tempel URL <span class="mono">/exec</span> di atas.</li>
            </ol>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title">${iconSvg('doc', 17)} Impor CSV Sampel DSRTU &amp; Penggantian Sampel</h3>
            <button type="button" class="btn btn-sm" data-action="download-template-csv">${iconSvg('download', 14)} Unduh Template CSV</button>
          </div>

          ${
            !isAdmin
              ? '<div class="alert-box tone-neutral">Hanya akun berwenang <strong>Admin IPDS</strong> yang dapat mengimpor ruta atau mencatat penggantian sampel.</div>'
              : `
                <div class="field" style="margin-bottom:14px;">
                  <label for="csv-import-input">Unggah CSV Daftar Sampel Rumah Tangga (mendukung pemisah koma maupun titik koma Excel Indonesia)</label>
                  <input id="csv-import-input" type="file" accept=".csv,text/csv" />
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
            <h3 class="card-title">${iconSvg('users', 17)} Daftar Petugas Pengolahan — Mitra Statistik (${activeMitraCount} Aktif · ${mitra.length} Total)</h3>
            <p class="section-sub">Terpisah dari pegawai organik; digunakan pada serah terima dokumen ke Petugas Pengolahan dan akses selesai entri.</p>
          </div>
          <span class="badge tone-warning"><span class="pearl-dot pearl-warning" aria-hidden="true"></span> Mitra Pengolahan</span>
        </div>

        ${
          isAdmin
            ? `
              <form id="add-mitra-form" class="toolbar" style="background:var(--bg-subtle);margin-bottom:14px;">
                <div class="toolbar-fields" style="grid-template-columns:minmax(180px,1.2fr) minmax(150px,1fr) minmax(120px,0.8fr) auto;">
                  <div class="field">
                    <label for="mitra-nama">Nama Lengkap Mitra</label>
                    <input id="mitra-nama" name="nama" type="text" required placeholder="Contoh: Andi Gunawan" />
                  </div>
                  <div class="field">
                    <label for="mitra-username">Username Login / Batch</label>
                    <input id="mitra-username" name="username" type="text" required placeholder="Contoh: andi.mitra" />
                  </div>
                  <div class="field">
                    <label for="mitra-sobat">ID Sobat (Opsional)</label>
                    <input id="mitra-sobat" name="sobat_id" type="text" placeholder="Contoh: 61710109" />
                  </div>
                  <button type="submit" class="btn btn-primary">+ Tambah Mitra</button>
                </div>
              </form>
            `
            : ''
        }

        <div class="table-wrap table-compact">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Nama Mitra Statistik</th>
                <th>Username</th>
                <th>ID Sobat</th>
                <th>Status</th>
                ${isAdmin ? '<th>Aksi</th>' : ''}
              </tr>
            </thead>
            <tbody>
              ${
                mitra.length === 0
                  ? `<tr><td colspan="${isAdmin ? 6 : 5}" class="empty-state">Belum ada daftar Mitra Statistik Pengolahan.</td></tr>`
                  : mitra
                      .map(
                        (m) => `
                        <tr>
                          <td class="mono">${escapeHtml(m.id_mitra)}</td>
                          <td><strong>${escapeHtml(m.nama)}</strong></td>
                          <td class="mono">${escapeHtml(m.username)}</td>
                          <td class="mono">${escapeHtml(m.sobat_id || '-')}</td>
                          <td>
                            <span class="badge ${m.aktif ? 'tone-success' : 'tone-neutral'}">
                              <span class="pearl-dot ${m.aktif ? 'pearl-success' : 'pearl-neutral'}" aria-hidden="true"></span>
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
