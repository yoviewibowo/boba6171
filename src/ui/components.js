import { APP_CONFIG } from '../../config.js';
import {
  ACTIONS,
  ACTION_META,
  DOC_STATUSES,
  DOC_TYPE_META,
  ROLES,
  ROLE_META,
  STATUS_META,
  TRIWULAN_META
} from '../constants.js';
import { canPerformAction, getAllowedRollbackTarget } from '../domain/state-machine.js';
import { escapeHtml } from '../utils/format.js';
import { bobaCupLogoSvg, iconSvg } from './icons.js';

export function statusBadgeHtml(status) {
  const meta = STATUS_META[status] || STATUS_META.BELUM_MASUK;
  return `<span class="badge tone-${meta.tone}"><span class="pearl-dot pearl-${meta.tone}" aria-hidden="true"></span>${escapeHtml(meta.label)}</span>`;
}

export function renderHeader({ user, mode, triwulan, activeTab, pegawaiList = [], mitraList = [], anomalyCount = 0 }) {
  const roleLabel =
    user?.kategori === 'MITRA'
      ? 'Mitra Pengolah'
      : ROLE_META[user?.peran_boba]?.short || user?.peran_boba || 'User';
  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
    { id: 'matrix', label: 'Matriks Per Ruta', icon: 'matrix', badge: anomalyCount > 0 ? anomalyCount : 0 },
    { id: 'workbench', label: 'Workbench Batching', icon: 'workbench' },
    { id: 'logs', label: 'Riwayat & Ekspor', icon: 'logs' },
    { id: 'admin', label: 'Master & Integrasi', icon: 'admin' }
  ];

  const mitraPengolahList = mitraList.filter((m) => m.peran_boba === ROLES.PENGOLAH);

  const userControlHtml =
    mode === 'demo'
      ? `
        <div class="user-box" title="Pemilih cepat ini hanya tampil di Mode Demo Lokal. Pada Mode Live, pengguna masuk melalui layar Login PIN.">
          <span class="demo-user-tag">Demo:</span>
          <label for="demo-user-select" class="sr-only" style="position:absolute;left:-9999px;">Pilih User Demo</label>
          <select id="demo-user-select" aria-label="Ganti akun simulasi Demo" title="${escapeHtml(user?.nama || '')}">
            <optgroup label="Pegawai Organik BPS 6171 (${pegawaiList.length})">
              ${pegawaiList
                .map(
                  (p) =>
                    `<option value="${escapeHtml(p.id_pegawai)}" ${p.id_pegawai === user?.id_pegawai ? 'selected' : ''}>${escapeHtml(p.nama)}</option>`
                )
                .join('')}
            </optgroup>
            ${
              mitraPengolahList.length > 0
                ? `<optgroup label="Mitra Statistik — Pengolah (${mitraPengolahList.length})">
                    ${mitraPengolahList
                      .map(
                        (m) =>
                          `<option value="${escapeHtml(m.id_mitra)}" ${m.id_mitra === user?.id_pegawai ? 'selected' : ''}>${escapeHtml(m.nama)}</option>`
                      )
                      .join('')}
                  </optgroup>`
                : ''
            }
          </select>
          <span class="role-chip">${escapeHtml(roleLabel)}</span>
        </div>
      `
      : `
        <div class="user-box">
          <span style="font-size:0.82rem;font-weight:700;padding-left:6px;">${escapeHtml(user?.nama || '')}</span>
          <span class="role-chip">${escapeHtml(roleLabel)}</span>
          <button type="button" class="btn btn-sm btn-ghost" data-action="logout">Keluar</button>
        </div>
      `;

  return `
    <header class="topbar no-print">
      <div class="topbar-inner">
        <div class="brand">
          <div class="brand-mark" aria-hidden="true">
            ${bobaCupLogoSvg(30)}
          </div>
          <div>
            <h1 class="brand-title">
              ${escapeHtml(APP_CONFIG.appName)}
              <span class="brand-code">BPS ${escapeHtml(APP_CONFIG.satkerKode)}</span>
            </h1>
            <p class="brand-sub">${escapeHtml(APP_CONFIG.appFullName)} · ${escapeHtml(APP_CONFIG.surveyName)}</p>
          </div>
        </div>
        <div class="topbar-controls">
          <span class="mode-pill ${mode === 'live' ? 'is-live' : ''}">
            <span class="mode-dot" aria-hidden="true"></span>
            ${mode === 'live' ? 'Terhubung Spreadsheet' : 'Mode Demo Lokal'}
          </span>
          ${userControlHtml}
        </div>
      </div>
    </header>

    <div class="context-bar no-print">
      <div class="context-inner">
        <nav class="nav-tabs" aria-label="Navigasi utama BOBA 6171">
          ${tabs
            .map(
              (t) => `
              <button
                type="button"
                class="nav-tab ${activeTab === t.id ? 'is-active' : ''}"
                data-tab="${t.id}"
                aria-current="${activeTab === t.id ? 'page' : 'false'}"
              >
                ${iconSvg(t.icon, 16)}
                <span>${escapeHtml(t.label)}</span>
                ${t.badge ? `<span class="nav-badge" title="Catatan / anomali aktif">${t.badge}</span>` : ''}
              </button>`
            )
            .join('')}
        </nav>

        <div class="tw-switcher" role="group" aria-label="Filter Triwulan SPKRT 2027">
          <button type="button" class="tw-btn ${triwulan === 'ALL' ? 'is-active' : ''}" data-tw="ALL">Semua TW</button>
          ${TRIWULAN_META.map(
            (tw) =>
              `<button type="button" class="tw-btn ${Number(triwulan) === tw.id ? 'is-active' : ''}" data-tw="${tw.id}" title="${escapeHtml(tw.periode)}">${escapeHtml(tw.short)}</button>`
          ).join('')}
        </div>
      </div>
    </div>
  `;
}

export function renderFooter() {
  return `
    <footer class="app-footer no-print">
      <div class="app-footer-inner">
        <div class="footer-brand">
          ${iconSvg('cup', 16)}
          <span><strong>BOBA 6171</strong> · ${escapeHtml(APP_CONFIG.appFullName)} · ${escapeHtml(APP_CONFIG.satkerNama)}</span>
        </div>
        <span class="footer-credit">
          ${iconSvg('sparkle', 13)}
          <span>by yovie.wibowo</span>
        </span>
      </div>
    </footer>
  `;
}

export function renderLoginGate({ gasUrl, errorMessage = '', isLoading = false }) {
  return `
    <div class="login-shell">
      <div class="login-card">
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:16px;">
          <div class="brand-mark" style="background:var(--boba-espresso);color:#fff8ee;width:44px;height:44px;border-radius:13px;" aria-hidden="true">
            ${bobaCupLogoSvg(28)}
          </div>
          <div>
            <div style="display:flex;align-items:center;gap:8px;">
              <strong style="font-family:var(--font-display);font-size:1.15rem;color:var(--boba-espresso);">BOBA 6171</strong>
              <span class="brand-code">BPS 6171</span>
            </div>
            <div style="font-size:0.77rem;color:var(--text-muted);">Live Spreadsheet · SPKRT 2027</div>
          </div>
        </div>
        <h2 style="margin:0 0 6px;font-family:var(--font-display);font-size:1.25rem;">Masuk ke Monitoring SPKRT 2027</h2>
        <p style="margin:0 0 18px;font-size:0.86rem;color:var(--text-muted);">
          Akses data rumah tangga dan log serah terima memerlukan autentikasi pegawai BPS Kota Pontianak.
        </p>

        ${
          errorMessage
            ? `<div class="alert-box tone-danger" style="margin-bottom:14px;" role="alert">${escapeHtml(errorMessage)}</div>`
            : ''
        }

        <form id="live-login-form" class="field" style="gap:12px;">
          <div class="field">
            <label for="login-gas-url">URL Web App Google Apps Script (/exec)</label>
            <input id="login-gas-url" name="gasUrl" type="url" required placeholder="https://script.google.com/macros/s/.../exec" value="${escapeHtml(gasUrl)}" />
          </div>
          <div class="field">
            <label for="login-identifier">Username atau ID Pegawai</label>
            <input id="login-identifier" name="identifier" type="text" required autocomplete="username" placeholder="Contoh: yovi.wibowo atau PEG-32" />
          </div>
          <div class="field">
            <label for="login-pin">PIN Akses (6 digit)</label>
            <input id="login-pin" name="pin" type="password" required autocomplete="current-password" placeholder="Masukkan PIN Anda" />
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;margin-top:4px;">
            <button type="submit" class="btn btn-primary" ${isLoading ? 'disabled' : ''}>
              ${isLoading ? 'Memverifikasi...' : 'Masuk ke BOBA 6171'}
            </button>
            <button type="button" class="btn" data-action="switch-to-demo">
              Buka Mode Demo Lokal (Tanpa Spreadsheet)
            </button>
          </div>
        </form>
      </div>
      <div class="footer-credit">
        ${iconSvg('sparkle', 13)}
        <span>by yovie.wibowo</span>
      </div>
    </div>
  `;
}

export function renderDocDrawer({ ruta, doc, user, allPegawai = [], allMitra = [] }) {
  if (!ruta || !doc) return '';
  const docMeta = DOC_TYPE_META[doc.jenis_dok] || { label: doc.jenis_dok, desc: '' };
  const role = user?.peran_boba;

  const pmlOptions = allPegawai
    .filter((p) => p.aktif && (p.peran_boba === ROLES.PML || p.peran_boba === ROLES.ADMIN_IPDS))
    .map((p) => `<option value="${escapeHtml(p.nama)}" ${p.nama === ruta.pml_nama ? 'selected' : ''}>${escapeHtml(p.nama)}</option>`)
    .join('');

  const activeMitra = allMitra.filter((m) => m.aktif && m.peran_boba === ROLES.PENGOLAH);
  const activeOrgPengolah = allPegawai.filter((p) => p.aktif && (p.peran_boba === ROLES.PENGOLAH || p.peran_boba === ROLES.ADMIN_IPDS));
  const selectedPengolah = doc.pengolah_nama || activeMitra[0]?.nama || activeOrgPengolah[0]?.nama || '';
  const pengolahOptions = `
    ${
      activeMitra.length > 0
        ? `<optgroup label="Mitra Statistik (Petugas Pengolahan)">
            ${activeMitra.map((m) => `<option value="${escapeHtml(m.nama)}" ${m.nama === selectedPengolah ? 'selected' : ''}>${escapeHtml(m.nama)} (Mitra)</option>`).join('')}
          </optgroup>`
        : ''
    }
    <optgroup label="Pegawai Organik (Pendamping / Pengolah)">
      ${activeOrgPengolah.map((p) => `<option value="${escapeHtml(p.nama)}" ${p.nama === selectedPengolah ? 'selected' : ''}>${escapeHtml(p.nama)} (${escapeHtml(p.tim)})</option>`).join('')}
    </optgroup>
  `;

  const rollbackTarget = getAllowedRollbackTarget(doc);
  const canTerima = canPerformAction(role, ACTIONS.TERIMA_ADMIN) && (doc.status === DOC_STATUSES.BELUM_MASUK || doc.status === DOC_STATUSES.PERLU_KONFIRMASI);
  const canSerah = canPerformAction(role, ACTIONS.SERAH_PENGOLAH) && doc.status === DOC_STATUSES.DITERIMA_ADMIN;
  const canSelesai = canPerformAction(role, ACTIONS.SELESAI_ENTRI) && doc.status === DOC_STATUSES.DISERAHKAN_PENGOLAH;
  const canRetur = canPerformAction(role, ACTIONS.RETUR_PML) && (doc.status === DOC_STATUSES.DITERIMA_ADMIN || doc.status === DOC_STATUSES.DISERAHKAN_PENGOLAH);
  const canKoreksi = canPerformAction(role, ACTIONS.KOREKSI) && Boolean(rollbackTarget);

  return `
    <div class="backdrop no-print" id="doc-drawer-backdrop" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
      <div class="drawer">
        <div class="drawer-head">
          <div>
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:5px;">
              <span class="badge tone-info mono">${iconSvg('doc', 12)} ${escapeHtml(doc.jenis_dok)}</span>
              ${statusBadgeHtml(doc.status)}
            </div>
            <h2 id="drawer-title" style="margin:0;font-family:var(--font-display);font-size:1.08rem;">${escapeHtml(docMeta.label)}</h2>
            <p style="margin:2px 0 0;font-size:0.8rem;color:var(--text-muted);">${escapeHtml(ruta.nama_krt)} · NKS <span class="mono">${escapeHtml(ruta.nks)}</span> / NUS <span class="mono">${escapeHtml(ruta.nus)}</span></p>
          </div>
          <button type="button" class="btn btn-sm" data-action="close-drawer" aria-label="Tutup panel detail">
            ${iconSvg('close', 14)}
            <span>Tutup</span>
          </button>
        </div>

        <div class="drawer-body">
          <div class="kv-grid">
            <span class="kv-label">ID Ruta</span><span class="mono">${escapeHtml(ruta.id_ruta)}</span>
            <span class="kv-label">Wilayah</span><span>${escapeHtml(ruta.nama_kec)} — ${escapeHtml(ruta.nama_desa)} (${escapeHtml(ruta.nama_sls)})</span>
            <span class="kv-label">Jenis Sampel</span><span>${escapeHtml(ruta.jenis_sampel)} ${ruta.nus_diganti ? `(mengganti NUS ${escapeHtml(ruta.nus_diganti)} · ${escapeHtml(ruta.kasus_recall)})` : ''}</span>
            <span class="kv-label">PML / PPL</span><span>${escapeHtml(ruta.pml_nama)} / ${escapeHtml(ruta.ppl_nama || '-')}</span>
          </div>

          <div>
            <h3 style="margin:0 0 8px;font-family:var(--font-display);font-size:0.92rem;display:flex;align-items:center;gap:6px;">
              ${iconSvg('logs', 15)} Jejak Timestamp &amp; Serah Terima
            </h3>
            <div class="kv-grid">
              <span class="kv-label">Diterima Admin</span><span>${doc.tgl_terima_admin ? `<span class="mono">${escapeHtml(doc.tgl_terima_admin)}</span><br/><small>PML: ${escapeHtml(doc.pml_penyerah_nama)} → Admin: ${escapeHtml(doc.admin_penerima_nama)} (${escapeHtml(doc.batch_terima_kode)})</small>` : '<em style="color:var(--text-muted)">Belum diterima</em>'}</span>
              <span class="kv-label">Diserahkan ke Pengolah</span><span>${doc.tgl_serah_pengolah ? `<span class="mono">${escapeHtml(doc.tgl_serah_pengolah)}</span><br/><small>Admin: ${escapeHtml(doc.admin_penyerah_nama)} → Pengolah: ${escapeHtml(doc.pengolah_nama)} (${escapeHtml(doc.batch_serah_kode)})</small>` : '<em style="color:var(--text-muted)">Belum diserahkan</em>'}</span>
              <span class="kv-label">Selesai Entri</span><span>${doc.tgl_selesai_entri ? `<span class="mono">${escapeHtml(doc.tgl_selesai_entri)}</span><br/><small>Oleh: ${escapeHtml(doc.pengolah_selesai_nama)}</small>` : '<em style="color:var(--text-muted)">Belum selesai</em>'}</span>
              <span class="kv-label">Catatan Terakhir</span><span>${doc.catatan ? escapeHtml(doc.catatan) : '-'}</span>
            </div>
          </div>

          ${
            doc.aktif && (canTerima || canSerah || canSelesai || canRetur || canKoreksi)
              ? `
                <form id="drawer-action-form" class="card" style="background:var(--bg-subtle);display:flex;flex-direction:column;gap:10px;">
                  <h3 style="margin:0;font-family:var(--font-display);font-size:0.94rem;">Aksi Cepat Dokumen</h3>
                  <input type="hidden" name="id_ruta" value="${escapeHtml(ruta.id_ruta)}" />
                  <input type="hidden" name="jenis_dok" value="${escapeHtml(doc.jenis_dok)}" />
                  <input type="hidden" name="triwulan" value="${escapeHtml(ruta.triwulan)}" />

                  ${
                    canTerima
                      ? `<div class="field"><label for="drawer-pml">PML Penyerah</label><select id="drawer-pml" name="pml_nama">${pmlOptions}</select></div>`
                      : ''
                  }
                  ${
                    canSerah
                      ? `<div class="field"><label for="drawer-pengolah">Petugas Pengolahan Penerima</label><select id="drawer-pengolah" name="pengolah_nama">${pengolahOptions}</select></div>`
                      : ''
                  }
                  <div class="field">
                    <label for="drawer-catatan">Catatan (wajib untuk Retur / Koreksi)</label>
                    <input id="drawer-catatan" name="catatan" type="text" placeholder="Tulis keterangan jika perlu..." />
                  </div>

                  <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:4px;">
                    ${canTerima ? `<button type="button" class="btn btn-primary btn-sm" data-drawer-aksi="${ACTIONS.TERIMA_ADMIN}">${iconSvg('receive', 14)} Terima dari PML</button>` : ''}
                    ${canSerah ? `<button type="button" class="btn btn-primary btn-sm" data-drawer-aksi="${ACTIONS.SERAH_PENGOLAH}">${iconSvg('handover', 14)} Serahkan ke Pengolah</button>` : ''}
                    ${canSelesai ? `<button type="button" class="btn btn-success btn-sm" data-drawer-aksi="${ACTIONS.SELESAI_ENTRI}">${iconSvg('done', 14)} Tandai Selesai Entri</button>` : ''}
                    ${canRetur ? `<button type="button" class="btn btn-danger btn-sm" data-drawer-aksi="${ACTIONS.RETUR_PML}">${iconSvg('return', 14)} Retur ke PML</button>` : ''}
                    ${canKoreksi ? `<button type="button" class="btn btn-sm" data-drawer-aksi="${ACTIONS.KOREKSI}" data-target-status="${escapeHtml(rollbackTarget)}">${iconSvg('rollback', 14)} Koreksi → ${escapeHtml(STATUS_META[rollbackTarget]?.short || rollbackTarget)}</button>` : ''}
                  </div>
                </form>
              `
              : `<div class="alert-box tone-neutral">Login sebagai <strong>Admin IPDS</strong> (atau <strong>Pengolah</strong> untuk menandai selesai entri) untuk mengubah status dokumen ini.</div>`
          }
        </div>
      </div>
    </div>
  `;
}

export function renderPrintReceiptModal({ receipt }) {
  if (!receipt) return '';
  const meta = ACTION_META[receipt.aksi] || { label: receipt.aksi };
  return `
    <div class="modal-backdrop" id="receipt-modal" role="dialog" aria-modal="true" aria-labelledby="receipt-title">
      <div class="modal-card">
        <div class="no-print" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
          <strong style="display:inline-flex;align-items:center;gap:7px;">${iconSvg('logs', 16)} Pratinjau Tanda Terima Batch</strong>
          <div style="display:flex;gap:8px;">
            <button type="button" class="btn btn-primary btn-sm" data-action="print-receipt">${iconSvg('printer', 14)} Cetak / Simpan PDF</button>
            <button type="button" class="btn btn-sm" data-action="close-receipt">${iconSvg('close', 14)} Tutup</button>
          </div>
        </div>

        <div class="receipt-paper">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #0f172a;padding-bottom:10px;margin-bottom:14px;">
            <div>
              <h2 id="receipt-title" style="margin:0;font-size:1.1rem;">BADAN PUSAT STATISTIK KOTA PONTIANAK</h2>
              <p style="margin:2px 0 0;font-size:0.85rem;">BOBA 6171 — Tanda Terima Serah Terima Dokumen SPKRT 2027</p>
            </div>
            <div style="text-align:right;">
              <div class="mono" style="font-weight:700;">${escapeHtml(receipt.batchCode)}</div>
              <div class="mono" style="font-size:0.8rem;">${escapeHtml(receipt.timestamp)} WIB</div>
            </div>
          </div>

          <div class="kv-grid" style="margin-bottom:14px;background:#f8fafc;border-color:#cbd5e1;">
            <span class="kv-label">Jenis Transaksi</span><span><strong>${escapeHtml(meta.label)}</strong></span>
            <span class="kv-label">Triwulan</span><span>Triwulan ${escapeHtml(receipt.triwulan)}</span>
            <span class="kv-label">Petugas Pencatat</span><span>${escapeHtml(receipt.actorName)}</span>
            <span class="kv-label">${escapeHtml(meta.targetLabel || 'Pihak Terkait')}</span><span>${escapeHtml(receipt.counterparty || '-')}</span>
            <span class="kv-label">Jumlah Dokumen</span><span>${receipt.items.length} dokumen</span>
          </div>

          <div class="table-wrap" style="border-color:#cbd5e1;">
            <table>
              <thead>
                <tr>
                  <th>No</th>
                  <th>NKS / NUS</th>
                  <th>Nama Kepala Ruta</th>
                  <th>Jenis Dokumen</th>
                  <th>PML</th>
                </tr>
              </thead>
              <tbody>
                ${receipt.items
                  .map(
                    (it, idx) => `
                    <tr>
                      <td class="mono">${idx + 1}</td>
                      <td class="mono">${escapeHtml(it.nks)} / ${escapeHtml(it.nus)}</td>
                      <td>${escapeHtml(it.nama_krt)}</td>
                      <td><span class="mono">${escapeHtml(it.jenis_dok)}</span></td>
                      <td>${escapeHtml(it.pml_nama)}</td>
                    </tr>`
                  )
                  .join('')}
              </tbody>
            </table>
          </div>

          ${receipt.catatan ? `<p style="margin:10px 0 0;font-size:0.84rem;"><strong>Catatan:</strong> ${escapeHtml(receipt.catatan)}</p>` : ''}

          <div class="receipt-sign-grid">
            <div>
              <p style="margin:0 0 48px;">Yang Menyerahkan,</p>
              <p style="margin:0;font-weight:700;border-top:1px solid #94a3b8;display:inline-block;padding-top:4px;min-width:180px;">
                ${escapeHtml(receipt.aksi === ACTIONS.TERIMA_ADMIN ? receipt.counterparty : receipt.actorName)}
              </p>
            </div>
            <div>
              <p style="margin:0 0 48px;">Yang Menerima,</p>
              <p style="margin:0;font-weight:700;border-top:1px solid #94a3b8;display:inline-block;padding-top:4px;min-width:180px;">
                ${escapeHtml(receipt.aksi === ACTIONS.TERIMA_ADMIN ? receipt.actorName : receipt.counterparty)}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}
