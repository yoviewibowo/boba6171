import { ACTIONS, ACTION_META, DOC_TYPES, DOC_STATUSES, ROLES, STATUS_META } from '../../constants.js';
import { canPerformAction, validateTransition } from '../../domain/state-machine.js';
import { escapeHtml } from '../../utils/format.js';
import { iconSvg } from '../icons.js';

const ACTION_ICONS = {
  [ACTIONS.TERIMA_ADMIN]: 'receive',
  [ACTIONS.SERAH_PENGOLAH]: 'handover',
  [ACTIONS.SELESAI_ENTRI]: 'done',
  [ACTIONS.RETUR_PML]: 'return'
};

export function renderWorkbenchView(state) {
  const { user, pegawai, rutas, docs, triwulan, workbench } = state;
  const role = user?.peran_boba;

  const availableActions = [
    ACTIONS.TERIMA_ADMIN,
    ACTIONS.SERAH_PENGOLAH,
    ACTIONS.SELESAI_ENTRI,
    ACTIONS.RETUR_PML
  ];

  const activeRutas = rutas.filter(
    (r) => r.status_sampel === 'AKTIF' && (triwulan === 'ALL' || Number(r.triwulan) === Number(triwulan))
  );
  const nksList = Array.from(
    new Map(
      activeRutas.map((r) => [
        `${r.triwulan}::${r.nks}`,
        { key: `${r.triwulan}::${r.nks}`, triwulan: r.triwulan, nks: r.nks, label: `TW ${r.triwulan} · NKS ${r.nks} (${r.nama_kec} — ${r.pml_nama})` }
      ])
    ).values()
  );

  const selectedAksi = workbench.aksi || ACTIONS.TERIMA_ADMIN;
  const allowedAction = canPerformAction(role, selectedAksi);
  const filterNks = workbench.nksKey || '';
  const filterDocType = workbench.docType || 'ALL';
  const onlyEligible = workbench.onlyEligible !== false;

  const docsByKey = new Map();
  for (const d of docs) {
    if (d.aktif) docsByKey.set(`${d.id_ruta}__${d.jenis_dok}`, d);
  }

  const visibleRutas = activeRutas.filter((r) => {
    if (filterNks && `${r.triwulan}::${r.nks}` !== filterNks) return false;
    if (!onlyEligible) return true;
    const types = filterDocType === 'ALL' ? DOC_TYPES : [filterDocType];
    return types.some((dt) => {
      const d = docsByKey.get(`${r.id_ruta}__${dt}`);
      return d && validateTransition(d, selectedAksi, { pihak_terkait_nama: 'dummy', catatan: 'dummy' }).ok;
    });
  });

  const targetTypes = filterDocType === 'ALL' ? DOC_TYPES : [filterDocType];
  const selectedKeys = new Set(workbench.selectedDocIds || []);

  const eligibleKeysInView = [];
  for (const r of visibleRutas) {
    for (const dt of targetTypes) {
      const d = docsByKey.get(`${r.id_ruta}__${dt}`);
      if (d && validateTransition(d, selectedAksi, { pihak_terkait_nama: 'dummy', catatan: 'dummy' }).ok) {
        eligibleKeysInView.push(d.doc_id);
      }
    }
  }

  const isReceive = selectedAksi === ACTIONS.TERIMA_ADMIN;
  const isHandover = selectedAksi === ACTIONS.SERAH_PENGOLAH;
  const isReturn = selectedAksi === ACTIONS.RETUR_PML;

  const activeMitra = (state.mitra || []).filter((m) => m.aktif && m.peran_boba === ROLES.PENGOLAH);
  const orgCounterpartyList = isReceive || isReturn
    ? pegawai.filter((p) => p.aktif && (p.peran_boba === ROLES.PML || p.peran_boba === ROLES.ADMIN_IPDS))
    : pegawai.filter((p) => p.aktif && (p.peran_boba === ROLES.PENGOLAH || p.peran_boba === ROLES.ADMIN_IPDS));

  const defaultCounterparty =
    workbench.counterparty ||
    ((isReceive || isReturn) ? visibleRutas[0]?.pml_nama : '') ||
    (isHandover && activeMitra.length > 0 ? activeMitra[0].nama : '') ||
    orgCounterpartyList[0]?.nama ||
    '';

  const counterpartyOptionsHtml =
    isHandover && activeMitra.length > 0
      ? `
        <optgroup label="Mitra Statistik — Petugas Pengolahan (${activeMitra.length})">
          ${activeMitra
            .map((m) => `<option value="${escapeHtml(m.nama)}" ${m.nama === defaultCounterparty ? 'selected' : ''}>${escapeHtml(m.nama)} (Mitra)</option>`)
            .join('')}
        </optgroup>
        <optgroup label="Pegawai Organik (Pendamping / Pengolah)">
          ${orgCounterpartyList
            .map((p) => `<option value="${escapeHtml(p.nama)}" ${p.nama === defaultCounterparty ? 'selected' : ''}>${escapeHtml(p.nama)} (${escapeHtml(p.tim)})</option>`)
            .join('')}
        </optgroup>
      `
      : orgCounterpartyList
          .map((p) => `<option value="${escapeHtml(p.nama)}" ${p.nama === defaultCounterparty ? 'selected' : ''}>${escapeHtml(p.nama)} (${escapeHtml(p.tim)})</option>`)
          .join('');

  return `
    <section aria-labelledby="wb-title">
      <div class="section-head">
        <div>
          <h2 id="wb-title" class="section-title">
            ${iconSvg('workbench', 22)}
            <span>Workbench Batching &amp; Receiving Dokumen</span>
          </h2>
          <p class="section-sub">Pilih jenis transaksi, centang rumah tangga &amp; dokumen secara massal, lalu simpan untuk mencatat timestamp + kode batch.</p>
        </div>
        ${
          state.lastReceipt
            ? `<button type="button" class="btn" data-action="open-last-receipt">${iconSvg('logs', 15)} Buka Tanda Terima Terakhir (${escapeHtml(state.lastReceipt.batchCode)})</button>`
            : ''
        }
      </div>

      ${
        !allowedAction
          ? `<div class="alert-box tone-warning" style="margin-bottom:14px;">Akun aktif Anda (${escapeHtml(user?.nama)} — ${escapeHtml(role)}) tidak memiliki izin untuk aksi <strong>${escapeHtml(ACTION_META[selectedAksi].label)}</strong>. Ganti akun ke Admin IPDS (atau Pengolah untuk Selesai Entri).</div>`
          : ''
      }

      <div class="card" style="margin-bottom:16px;">
        <div class="wb-action-grid" role="group" aria-label="Pilih mode aksi batching">
          ${availableActions
            .map((a) => {
              const meta = ACTION_META[a];
              return `
              <button
                type="button"
                class="wb-mode-btn ${selectedAksi === a ? 'is-active' : ''}"
                data-wb-aksi="${a}"
              >
                <span class="wb-mode-icon">${iconSvg(ACTION_ICONS[a] || 'cup', 17)}</span>
                <span>
                  <span style="display:block;font-size:0.71rem;text-transform:uppercase;letter-spacing:0.04em;opacity:0.75;">${escapeHtml(meta.badge)}</span>
                  <strong style="font-size:0.86rem;">${escapeHtml(meta.label)}</strong>
                </span>
              </button>`;
            })
            .join('')}
        </div>

        <div class="wb-filter-fields">
          <div class="field">
            <label for="wb-nks">Filter NKS / SLS</label>
            <select id="wb-nks" data-wb-filter="nksKey">
              <option value="">Semua NKS (Triwulan Aktif)</option>
              ${nksList
                .map((n) => `<option value="${escapeHtml(n.key)}" ${filterNks === n.key ? 'selected' : ''}>${escapeHtml(n.label)}</option>`)
                .join('')}
            </select>
          </div>

          <div class="field">
            <label for="wb-doctype">Jenis Dokumen</label>
            <select id="wb-doctype" data-wb-filter="docType">
              <option value="ALL" ${filterDocType === 'ALL' ? 'selected' : ''}>Semua Dokumen (BL-1 s.d. S)</option>
              ${DOC_TYPES.map(
                (dt) => `<option value="${dt}" ${filterDocType === dt ? 'selected' : ''}>${escapeHtml(dt)}</option>`
              ).join('')}
            </select>
          </div>
        </div>

        <div class="wb-filter-actions">
          <label class="check-label">
            <input type="checkbox" data-wb-check-filter="onlyEligible" ${onlyEligible ? 'checked' : ''} />
            Hanya tampilkan ruta yang siap diproses aksi ini
          </label>
          <div class="wb-action-btns">
            <button type="button" class="btn btn-sm" data-action="wb-select-all" data-eligible-count="${eligibleKeysInView.length}">
              Pilih Semua Siap (${eligibleKeysInView.length})
            </button>
            <button type="button" class="btn btn-sm" data-action="wb-clear-selection">Bersihkan</button>
          </div>
        </div>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>TW / NKS / NUS</th>
              <th>Kepala Rumah Tangga &amp; PML</th>
              ${targetTypes.map((dt) => `<th style="text-align:center;">${escapeHtml(dt)}</th>`).join('')}
            </tr>
          </thead>
          <tbody>
            ${
              visibleRutas.length === 0
                ? `<tr><td colspan="${2 + targetTypes.length}" class="empty-state">Tidak ada dokumen yang siap untuk aksi "${escapeHtml(ACTION_META[selectedAksi].label)}" pada filter ini.</td></tr>`
                : visibleRutas
                    .map(
                      (r) => `
                      <tr>
                        <td>
                          <div class="mono"><strong>TW${r.triwulan} · ${escapeHtml(r.nks)} / ${escapeHtml(r.nus)}</strong></div>
                          <div style="font-size:0.75rem;color:var(--text-muted);">${escapeHtml(r.nama_kec)} · ${escapeHtml(r.nama_desa || '')}</div>
                        </td>
                        <td>
                          <div style="font-weight:700;">${escapeHtml(r.nama_krt)}</div>
                          <div style="font-size:0.76rem;color:var(--text-muted);">PML: ${escapeHtml(r.pml_nama)}</div>
                        </td>
                        ${targetTypes
                          .map((dt) => {
                            const d = docsByKey.get(`${r.id_ruta}__${dt}`);
                            const eligible = d && validateTransition(d, selectedAksi, { pihak_terkait_nama: 'x', catatan: 'x' }).ok;
                            const stMeta = STATUS_META[d?.status || DOC_STATUSES.BELUM_MASUK];
                            const checked = d && selectedKeys.has(d.doc_id);
                            return `
                              <td style="text-align:center;">
                                ${
                                  eligible
                                    ? `
                                      <label class="wb-doc-tile ${checked ? 'is-checked' : ''}">
                                        <input type="checkbox" data-wb-doc="${escapeHtml(d.doc_id)}" ${checked ? 'checked' : ''} />
                                        <span class="badge tone-${stMeta.tone}" style="font-size:0.68rem;">${escapeHtml(stMeta.short)}</span>
                                      </label>`
                                    : `
                                      <span class="wb-doc-locked">
                                        <span class="badge tone-${stMeta.tone}" style="opacity:0.7;font-size:0.68rem;">${escapeHtml(stMeta.short)}</span>
                                      </span>`
                                }
                              </td>`;
                          })
                          .join('')}
                      </tr>`
                    )
                    .join('')
            }
          </tbody>
        </table>
      </div>

      <form id="workbench-submit-form" class="workbench-bar">
        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:14px;flex:1;">
          <div>
            <div style="font-size:0.75rem;color:#e4c9aa;">Terpilih untuk ${escapeHtml(ACTION_META[selectedAksi].label)}</div>
            <strong class="mono" style="font-size:1.14rem;">${selectedKeys.size} dokumen</strong>
          </div>

          ${
            isReceive || isHandover || isReturn
              ? `
                <div class="field" style="min-width:230px;">
                  <label for="wb-counterparty">${escapeHtml(ACTION_META[selectedAksi].targetLabel)}</label>
                  <select id="wb-counterparty" name="counterparty">
                    ${counterpartyOptionsHtml}
                  </select>
                </div>`
              : ''
          }

          <div class="field" style="min-width:220px;flex:1;">
            <label for="wb-catatan">Catatan Batch ${isReturn ? '(Wajib)' : '(Opsional)'}</label>
            <input id="wb-catatan" name="catatan" type="text" value="${escapeHtml(workbench.catatan || '')}" placeholder="${isReturn ? 'Jelaskan alasan pengembalian ke PML...' : 'Mis. Map NKS 15011 lengkap...'}" />
          </div>
        </div>

        <button type="submit" class="btn btn-primary" ${!allowedAction || selectedKeys.size === 0 || state.isBusy ? 'disabled' : ''}>
          ${state.isBusy ? 'Menyimpan...' : `Simpan Batch (${selectedKeys.size})`}
        </button>
      </form>
    </section>
  `;
}
