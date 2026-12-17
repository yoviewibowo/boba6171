import { ACTIONS, ACTION_META, STATUS_META } from '../../constants.js';
import { escapeHtml } from '../../utils/format.js';
import { iconSvg } from '../icons.js';

export function renderLogsView(state) {
  const { logs, triwulan, logFilters } = state;
  const q = String(logFilters.search || '').trim().toLowerCase();

  const filtered = logs.filter((l) => {
    if (triwulan !== 'ALL' && Number(l.triwulan) !== Number(triwulan)) return false;
    if (logFilters.aksi && l.aksi !== logFilters.aksi) return false;
    if (q) {
      const hay = `${l.batch_kode} ${l.nks} ${l.nus} ${l.nama_krt} ${l.aktor_nama} ${l.pihak_terkait_nama} ${l.jenis_dok} ${l.catatan}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return `
    <section aria-labelledby="logs-title">
      <div class="section-head">
        <div>
          <h2 id="logs-title" class="section-title">
            ${iconSvg('logs', 22)}
            <span>Riwayat Audit Serah Terima &amp; Ekspor</span>
          </h2>
          <p class="section-sub">Setiap penerimaan, penyerahan ke pengolah, retur, dan koreksi tercatat permanen beserta timestamp server.</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn" data-action="export-status-csv">${iconSvg('download', 15)} Unduh CSV Rekap Status</button>
          <button type="button" class="btn btn-primary" data-action="export-logs-csv">${iconSvg('download', 15)} Unduh CSV Log Audit</button>
        </div>
      </div>

      <div class="toolbar">
        <div class="toolbar-fields-2">
          <div class="field">
            <label for="log-search">Cari Batch / NKS / Pegawai / KRT</label>
            <input id="log-search" type="search" data-log-filter="search" value="${escapeHtml(logFilters.search)}" placeholder="Contoh: RCV-TW1, 15011, Yovi, Rendra..." />
          </div>
          <div class="field">
            <label for="log-aksi">Filter Jenis Aksi</label>
            <select id="log-aksi" data-log-filter="aksi">
              <option value="">Semua Aksi</option>
              ${Object.values(ACTIONS).map(
                (a) => `<option value="${a}" ${logFilters.aksi === a ? 'selected' : ''}>${escapeHtml(ACTION_META[a].label)}</option>`
              ).join('')}
            </select>
          </div>
        </div>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Timestamp (WIB)</th>
              <th>Kode Batch</th>
              <th>Ruta &amp; Dokumen</th>
              <th>Aksi &amp; Transisi</th>
              <th>Aktor (Pencatat)</th>
              <th>Pihak Terkait</th>
              <th>Catatan</th>
            </tr>
          </thead>
          <tbody>
            ${
              filtered.length === 0
                ? '<tr><td colspan="7" class="empty-state">Belum ada riwayat log untuk filter ini.</td></tr>'
                : filtered
                    .map(
                      (l) => `
                      <tr>
                        <td class="mono col-nowrap">${escapeHtml(l.timestamp_server)}</td>
                        <td class="mono col-nowrap">${escapeHtml(l.batch_kode)}</td>
                        <td>
                          <span class="badge tone-info mono">${escapeHtml(l.jenis_dok)}</span>
                          <span class="mono">TW${l.triwulan} · ${escapeHtml(l.nks)}/${escapeHtml(l.nus)}</span>
                          <div style="font-size:0.78rem;color:var(--text-muted);">${escapeHtml(l.nama_krt)}</div>
                        </td>
                        <td>
                          <strong>${escapeHtml(ACTION_META[l.aksi]?.label || l.aksi)}</strong>
                          <div style="font-size:0.75rem;color:var(--text-muted);">
                            ${escapeHtml(STATUS_META[l.status_awal]?.short || l.status_awal)} → ${escapeHtml(STATUS_META[l.status_akhir]?.short || l.status_akhir)}
                          </div>
                        </td>
                        <td>${escapeHtml(l.aktor_nama)}</td>
                        <td>${escapeHtml(l.pihak_terkait_nama || '-')}</td>
                        <td>${escapeHtml(l.catatan || '-')}</td>
                      </tr>`
                    )
                    .join('')
            }
          </tbody>
        </table>
      </div>
    </section>
  `;
}
