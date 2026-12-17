import { KASUS_RECALL, KECAMATAN_PONTIANAK, ROLES, ROLE_META } from '../../constants.js';
import { escapeHtml } from '../../utils/format.js';

export function renderAdminView(state) {
  const { user, pegawai, rutas, mode, gasUrl } = state;
  const isAdmin = user?.peran_boba === ROLES.ADMIN_IPDS;
  const activeRutas = rutas.filter((r) => r.status_sampel === 'AKTIF');

  return `
    <section aria-labelledby="admin-title">
      <div class="section-head">
        <div>
          <h2 id="admin-title" class="section-title">Master Data, Pegawai &amp; Integrasi Google Sheets</h2>
          <p class="section-sub">Kelola daftar pegawai BPS Kota Pontianak, impor sampel DSRTU/DSRTP, penggantian sampel, dan koneksi Google Apps Script.</p>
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
            <h3 class="card-title">Koneksi Backend Google Spreadsheet</h3>
            <span class="badge ${mode === 'live' ? 'tone-success' : 'tone-warning'}">${mode === 'live' ? 'Live Spreadsheet' : 'Mode Demo Lokal'}</span>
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
              <li>Jalankan fungsi <span class="mono">setupInitialSheets</span> sekali untuk membuat 5 tab otomatis (termasuk rumus <span class="mono">Rekap_Triwulan</span> &amp; 37 pegawai awal, PIN default <span class="mono">617100</span>).</li>
              <li>Klik <em>Deploy → New deployment → Web app</em> (<em>Execute as: Me</em>, <em>Who has access: Anyone</em>), lalu tempel URL <span class="mono">/exec</span> di atas.</li>
            </ol>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Impor CSV Sampel DSRTU &amp; Penggantian Sampel</h3>
            <button type="button" class="btn btn-sm" data-action="download-template-csv">Unduh Template CSV</button>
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

      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Daftar Pegawai Organik BPS Kota Pontianak (${pegawai.length} Pegawai)</h3>
            <p class="section-sub">Mode Demo publik hanya menampilkan Nama, Tim, Username, dan Peran BOBA (tanpa NIP/Email/Rekening).</p>
          </div>
          <span class="badge tone-info">${KECAMATAN_PONTIANAK.length} Kecamatan Kota Pontianak</span>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Nama Pegawai</th>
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
                            <select data-pegawai-role="${escapeHtml(p.id_pegawai)}" aria-label="Peran ${escapeHtml(p.nama)}" style="padding:5px 8px;border-radius:6px;border:1px solid var(--border-strong);font-family:inherit;font-size:0.8rem;">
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
