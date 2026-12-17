import { DOC_TYPES, DOC_STATUSES, STATUS_META, KECAMATAN_PONTIANAK, getDesaByKecamatan, ROLES } from '../../constants.js';
import { computeDocAging, detectAnomalies } from '../../domain/analytics.js';
import { escapeHtml } from '../../utils/format.js';
import { iconSvg } from '../icons.js';

export function renderMatrixView(state) {
  const { user, rutas, docs, triwulan, filters } = state;
  const anomalies = detectAnomalies(rutas, docs, triwulan);
  const anomalyRutaSet = new Set([
    ...anomalies.lkSMismatch.map((a) => a.id_ruta),
    ...anomalies.blRekapPending.map((a) => a.id_ruta),
    ...anomalies.returPending.map((a) => a.id_ruta)
  ]);

  const docsByKey = new Map();
  for (const d of docs) {
    docsByKey.set(`${d.id_ruta}__${d.jenis_dok}`, d);
  }

  const pmlSet = Array.from(new Set(rutas.map((r) => r.pml_nama).filter(Boolean))).sort();
  const q = String(filters.search || '').trim().toLowerCase();
  const kelurahanList = getDesaByKecamatan(filters.kodeKec || '');

  const filteredRutas = rutas.filter((r) => {
    if (triwulan !== 'ALL' && Number(r.triwulan) !== Number(triwulan)) return false;
    if (!filters.showReplaced && r.status_sampel === 'DIGANTI') return false;
    const kecKode = String(r.kode_kec ?? '').padStart(3, '0');
    const desaKode = String(r.kode_desa ?? '').padStart(3, '0');
    if (filters.kodeKec && kecKode !== filters.kodeKec) return false;
    if (filters.kodeDesa && `${kecKode}-${desaKode}` !== filters.kodeDesa) return false;
    if (filters.pmlNama && r.pml_nama !== filters.pmlNama) return false;
    if (filters.onlyAnomalies && !anomalyRutaSet.has(r.id_ruta)) return false;
    if (filters.onlyMyTasks && user?.nama) {
      if (user.peran_boba === ROLES.PML) {
        if (r.pml_nama !== user.nama) return false;
      } else if (user.peran_boba === ROLES.PENGOLAH) {
        const hasAssigned = DOC_TYPES.some((dt) => {
          const d = docsByKey.get(`${r.id_ruta}__${dt}`);
          return d && d.pengolah_nama === user.nama;
        });
        if (!hasAssigned) return false;
      } else {
        const matchesAny =
          r.pml_nama === user.nama ||
          DOC_TYPES.some((dt) => {
            const d = docsByKey.get(`${r.id_ruta}__${dt}`);
            return d && (d.pengolah_nama === user.nama || d.admin_penerima_nama === user.nama);
          });
        if (!matchesAny) return false;
      }
    }
    if (filters.docType && filters.docStatus) {
      const d = docsByKey.get(`${r.id_ruta}__${filters.docType}`);
      if (!d || d.status !== filters.docStatus) return false;
    } else if (filters.docStatus) {
      const hasMatch = DOC_TYPES.some((dt) => {
        const d = docsByKey.get(`${r.id_ruta}__${dt}`);
        return d && d.status === filters.docStatus;
      });
      if (!hasMatch) return false;
    } else if (filters.docType) {
      const d = docsByKey.get(`${r.id_ruta}__${filters.docType}`);
      if (!d) return false;
    }
    if (q) {
      const hay = `${r.nks} ${r.nus} ${r.nama_krt} ${r.pml_nama} ${r.nama_desa} ${r.nama_kec}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  // Group by Triwulan + NKS
  const groups = new Map();
  for (const r of filteredRutas) {
    const key = `TW${r.triwulan}-${r.nks}`;
    if (!groups.has(key)) {
      groups.set(key, {
        key,
        triwulan: r.triwulan,
        nks: r.nks,
        nama_kec: r.nama_kec,
        nama_desa: r.nama_desa,
        kode_sls: r.kode_sls,
        nama_sls: r.nama_sls,
        pml_nama: r.pml_nama,
        items: []
      });
    }
    groups.get(key).items.push(r);
  }

  return `
    <section aria-labelledby="matrix-title">
      <div class="section-head">
        <div>
          <h2 id="matrix-title" class="section-title">
            ${iconSvg('matrix', 22)}
            <span>Matriks Monitoring Per Rumah Tangga</span>
          </h2>
          <p class="section-sub">Klik pill dokumen (<span class="mono">BL-1</span> s.d. <span class="mono">S</span>) untuk melihat timestamp, jejak petugas, atau aksi cepat.</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn" data-action="export-status-csv">${iconSvg('download', 15)} Unduh CSV Rekap</button>
          <button type="button" class="btn btn-primary" data-tab="workbench">${iconSvg('workbench', 15)} Proses Batch di Workbench</button>
        </div>
      </div>

      <div class="toolbar">
        <div class="toolbar-fields">
          <div class="field">
            <label for="f-search">Cari NKS / KRT / PML</label>
            <input id="f-search" type="search" data-filter="search" value="${escapeHtml(filters.search)}" placeholder="Cari NKS, KRT, PML..." />
          </div>
          <div class="field">
            <label for="f-kec">Kecamatan</label>
            <select id="f-kec" data-filter="kodeKec">
              <option value="">Semua Kec (6)</option>
              ${KECAMATAN_PONTIANAK.map(
                (k) => `<option value="${k.kode}" ${filters.kodeKec === k.kode ? 'selected' : ''}>${k.kode} — ${escapeHtml(k.nama)}</option>`
              ).join('')}
            </select>
          </div>
          <div class="field">
            <label for="f-desa">Kelurahan (${kelurahanList.length})</label>
            <select id="f-desa" data-filter="kodeDesa">
              <option value="">Semua Kelurahan</option>
              ${kelurahanList.map((d) => {
                const val = `${d.kode_kec}-${d.kode_desa}`;
                return `<option value="${val}" ${filters.kodeDesa === val ? 'selected' : ''}>${d.kode_desa} — ${escapeHtml(d.nama_desa)}</option>`;
              }).join('')}
            </select>
          </div>
          <div class="field">
            <label for="f-pml">PML</label>
            <select id="f-pml" data-filter="pmlNama">
              <option value="">Semua PML</option>
              ${pmlSet.map((p) => `<option value="${escapeHtml(p)}" ${filters.pmlNama === p ? 'selected' : ''}>${escapeHtml(p)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label for="f-doctype">Jenis Dokumen</label>
            <select id="f-doctype" data-filter="docType">
              <option value="">Semua Dok (5)</option>
              ${DOC_TYPES.map(
                (dt) => `<option value="${dt}" ${filters.docType === dt ? 'selected' : ''}>${escapeHtml(dt)}</option>`
              ).join('')}
            </select>
          </div>
          <div class="field">
            <label for="f-status">Status Dokumen</label>
            <select id="f-status" data-filter="docStatus">
              <option value="">Semua Status</option>
              ${Object.values(DOC_STATUSES).map(
                (st) => `<option value="${st}" ${filters.docStatus === st ? 'selected' : ''}>${escapeHtml(STATUS_META[st].label)}</option>`
              ).join('')}
            </select>
          </div>
        </div>
        <div class="toolbar-toggles">
          <div class="toolbar-check-group">
            <label class="check-label">
              <input type="checkbox" data-filter-check="onlyMyTasks" ${filters.onlyMyTasks ? 'checked' : ''} />
              Tugas Saya
            </label>
            <label class="check-label">
              <input type="checkbox" data-filter-check="onlyAnomalies" ${filters.onlyAnomalies ? 'checked' : ''} />
              Hanya Anomali/Retur
            </label>
            <label class="check-label">
              <input type="checkbox" data-filter-check="showReplaced" ${filters.showReplaced ? 'checked' : ''} />
              Tampilkan Sampel Diganti
            </label>
          </div>
          <span class="badge tone-neutral mono">${filteredRutas.length} ruta tampil</span>
        </div>
      </div>

      ${
        groups.size === 0
          ? '<div class="card empty-state">Tidak ada rumah tangga yang cocok dengan filter saat ini.</div>'
          : Array.from(groups.values())
              .map((g) => {
                const activeCount = g.items.filter((x) => x.status_sampel === 'AKTIF').length;
                return `
                  <article class="sls-group">
                    <div class="sls-group-head">
                      <div>
                        <h3 class="sls-title">TW ${g.triwulan} · NKS <span class="mono">${escapeHtml(g.nks)}</span> — ${escapeHtml(g.nama_kec)} / ${escapeHtml(g.nama_desa)}</h3>
                        <div class="sls-meta">
                          <span>SLS: <strong class="mono">${escapeHtml(g.kode_sls)}</strong> (${escapeHtml(g.nama_sls)})</span>
                          <span>PML: <strong>${escapeHtml(g.pml_nama)}</strong></span>
                        </div>
                      </div>
                      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                        <span class="badge tone-info mono">${activeCount} ruta aktif</span>
                        <button type="button" class="btn btn-sm" data-print-nks="${escapeHtml(g.nks)}" data-print-tw="${g.triwulan}">${iconSvg('printer', 13)} Kartu Map NKS</button>
                        <button type="button" class="btn btn-sm" data-workbench-nks="${escapeHtml(g.nks)}" data-workbench-tw="${g.triwulan}">${iconSvg('workbench', 13)} Batch NKS Ini</button>
                      </div>
                    </div>

                    <div class="table-wrap" style="border:none;border-radius:0;">
                      <table>
                        <thead>
                          <tr>
                            <th style="width:70px;">NUS</th>
                            <th style="min-width:190px;">Kepala Rumah Tangga</th>
                            <th style="width:120px;">Sampel</th>
                            <th>Status 5 Dokumen (Klik untuk Detail)</th>
                          </tr>
                        </thead>
                        <tbody>
                          ${g.items
                            .sort((a, b) => String(a.nus).padStart(3, '0').localeCompare(String(b.nus).padStart(3, '0')))
                            .map((r) => {
                              const isReplaced = r.status_sampel === 'DIGANTI';
                              const hasAnomaly = !isReplaced && anomalyRutaSet.has(r.id_ruta);
                              return `
                                <tr class="${isReplaced ? 'is-replaced' : ''}">
                                  <td class="mono"><strong>${escapeHtml(r.nus)}</strong></td>
                                  <td>
                                    <div style="font-weight:700;">${escapeHtml(r.nama_krt)} ${hasAnomaly ? '<span class="badge tone-warning">Cek</span>' : ''}</div>
                                    <div style="font-size:0.76rem;color:var(--text-muted);">PPL: ${escapeHtml(r.ppl_nama || '-')} · ${escapeHtml(r.alamat || '')}</div>
                                  </td>
                                  <td>
                                    ${
                                      isReplaced
                                        ? '<span class="badge tone-neutral">Diganti</span>'
                                        : r.jenis_sampel === 'Pengganti'
                                        ? `<span class="badge tone-warning">Pengganti</span><div style="font-size:0.72rem;color:var(--text-muted);">ex-NUS ${escapeHtml(r.nus_diganti)} · ${escapeHtml(r.kasus_recall)}</div>`
                                        : '<span class="badge tone-success">Utama</span>'
                                    }
                                  </td>
                                  <td>
                                    <div class="pills-row">
                                      ${DOC_TYPES.map((dt) => {
                                        const d = docsByKey.get(`${r.id_ruta}__${dt}`);
                                        const st = d?.status || DOC_STATUSES.BELUM_MASUK;
                                        const meta = STATUS_META[st] || STATUS_META.BELUM_MASUK;
                                        const aging = computeDocAging(d, state.referenceDate);
                                        return `
                                          <button
                                            type="button"
                                            class="doc-pill tone-${meta.tone} ${aging ? 'is-aged' : ''}"
                                            data-open-doc="${escapeHtml(d?.doc_id || `${r.id_ruta}__${dt}`)}"
                                            title="${escapeHtml(dt)}: ${escapeHtml(meta.label)}${aging ? ` (${escapeHtml(aging.label)})` : ''}"
                                          >
                                            <span class="doc-pill-top">
                                              <span class="pearl-dot pearl-${meta.tone}" aria-hidden="true"></span>
                                              <span class="doc-pill-code">${escapeHtml(dt)}</span>
                                              ${aging ? `<span class="aging-chip">${escapeHtml(aging.shortLabel)}</span>` : ''}
                                            </span>
                                            <span class="doc-pill-state">${escapeHtml(meta.short)}</span>
                                          </button>`;
                                      }).join('')}
                                    </div>
                                  </td>
                                </tr>`;
                            })
                            .join('')}
                        </tbody>
                      </table>
                    </div>
                  </article>`;
              })
              .join('')
      }
    </section>
  `;
}
