import { DOC_TYPES, DOC_TYPE_META, DOC_STATUSES, TRIWULAN_META } from '../../constants.js';
import { computeSummary, detectAnomalies, computeBreakdowns, computeAgingAlerts } from '../../domain/analytics.js';
import { escapeHtml } from '../../utils/format.js';
import { iconSvg } from '../icons.js';

function pct(part, total) {
  if (!total) return '0%';
  return `${Math.round((part / total) * 100)}%`;
}

function barHtml(counts) {
  const t = counts.total || 1;
  const wDone = ((counts[DOC_STATUSES.SELESAI_ENTRI] || 0) / t) * 100;
  const wPeng = ((counts[DOC_STATUSES.DISERAHKAN_PENGOLAH] || 0) / t) * 100;
  const wAdm = ((counts[DOC_STATUSES.DITERIMA_ADMIN] || 0) / t) * 100;
  const wRet = ((counts[DOC_STATUSES.PERLU_KONFIRMASI] || 0) / t) * 100;
  return `
    <div class="progress-track" aria-hidden="true">
      <span class="seg-done" style="width:${wDone}%"></span>
      <span class="seg-pengolah" style="width:${wPeng}%"></span>
      <span class="seg-admin" style="width:${wAdm}%"></span>
      <span class="seg-retur" style="width:${wRet}%"></span>
    </div>
  `;
}

export function renderDashboardView(state) {
  const { rutas, docs, triwulan } = state;
  const summary = computeSummary(rutas, docs, triwulan);
  const anomalies = detectAnomalies(rutas, docs, triwulan);
  const breakdowns = computeBreakdowns(rutas, docs, triwulan);
  const aging = computeAgingAlerts(rutas, docs, triwulan, state.referenceDate);

  const twInfo =
    triwulan === 'ALL'
      ? 'Seluruh Triwulan I–IV (SPKRT 2027 — awal 2028)'
      : (() => {
          const m = TRIWULAN_META.find((x) => x.id === Number(triwulan));
          return m ? `${m.label} · Lapangan: ${m.periode} · Entri: ${m.entri}` : '';
        })();

  const totalAlerts = anomalies.lkSMismatch.length + anomalies.blRekapPending.length + anomalies.returPending.length;

  return `
    <section aria-labelledby="dash-title">
      <div class="section-head">
        <div>
          <h2 id="dash-title" class="section-title">
            ${iconSvg('dashboard', 22)}
            <span>Dashboard Monitoring Batching Dokumen</span>
          </h2>
          <p class="section-sub">${escapeHtml(twInfo)}</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-primary" data-tab="workbench">${iconSvg('workbench', 15)} Buka Workbench Batching</button>
          <button type="button" class="btn" data-tab="matrix">${iconSvg('matrix', 15)} Lihat Matriks Per Ruta</button>
        </div>
      </div>

      <div class="boba-flow-strip" aria-label="Alur tahap dokumen BOBA 6171">
        <div class="boba-flow-steps">
          <span class="flow-chip tone-neutral"><span class="pearl-dot pearl-neutral" aria-hidden="true"></span> Belum Masuk (${summary.overall[DOC_STATUSES.BELUM_MASUK]})</span>
          <span class="flow-arrow" aria-hidden="true">→</span>
          <span class="flow-chip tone-info"><span class="pearl-dot pearl-info" aria-hidden="true"></span> Diterima Admin IPDS (${summary.overall[DOC_STATUSES.DITERIMA_ADMIN]})</span>
          <span class="flow-arrow" aria-hidden="true">→</span>
          <span class="flow-chip tone-warning"><span class="pearl-dot pearl-warning" aria-hidden="true"></span> Di Pengolah (${summary.overall[DOC_STATUSES.DISERAHKAN_PENGOLAH]})</span>
          <span class="flow-arrow" aria-hidden="true">→</span>
          <span class="flow-chip tone-success"><span class="pearl-dot pearl-success" aria-hidden="true"></span> Selesai Entri (${summary.overall[DOC_STATUSES.SELESAI_ENTRI]})</span>
        </div>
        <span class="flow-chip tone-danger"><span class="pearl-dot pearl-danger" aria-hidden="true"></span> Konfirmasi PML: ${summary.overall[DOC_STATUSES.PERLU_KONFIRMASI]}</span>
      </div>

      <div class="grid-kpi">
        <div class="kpi-card is-hero">
          <div class="kpi-top">
            <span class="kpi-label">Target Ruta Aktif</span>
            <span class="brand-code">6171</span>
          </div>
          <div>
            <div class="kpi-value">${summary.totalRutaAktif}</div>
            <div class="kpi-sub">Total dokumen terlacak: <strong class="mono">${summary.overall.total}</strong></div>
          </div>
          ${barHtml(summary.overall)}
          <div class="kpi-stats-row">
            <div class="kpi-stat"><span class="kpi-stat-label">Masuk+</span><span class="kpi-stat-val">${pct(summary.overall.receivedOrBeyond, summary.overall.total)}</span></div>
            <div class="kpi-stat"><span class="kpi-stat-label">Selesai</span><span class="kpi-stat-val">${pct(summary.overall[DOC_STATUSES.SELESAI_ENTRI], summary.overall.total)}</span></div>
            <div class="kpi-stat"><span class="kpi-stat-label">Retur</span><span class="kpi-stat-val">${summary.overall[DOC_STATUSES.PERLU_KONFIRMASI]}</span></div>
          </div>
        </div>

        ${DOC_TYPES.map((dt) => {
          const c = summary.byDocType[dt];
          const meta = DOC_TYPE_META[dt];
          return `
            <div class="kpi-card">
              <div class="kpi-top">
                <span class="kpi-label">${escapeHtml(meta.label)}</span>
                <span class="badge tone-info mono">${iconSvg('doc', 12)} ${escapeHtml(dt)}</span>
              </div>
              <div>
                <div class="kpi-value">${c.receivedOrBeyond}<span style="font-size:0.95rem;color:var(--text-muted);font-weight:500;"> / ${c.total}</span></div>
                <div class="kpi-sub">${escapeHtml(meta.desc)}</div>
              </div>
              ${barHtml(c)}
              <div class="kpi-stats-row">
                <div class="kpi-stat"><span class="kpi-stat-label">Admin</span><span class="kpi-stat-val">${c[DOC_STATUSES.DITERIMA_ADMIN]}</span></div>
                <div class="kpi-stat"><span class="kpi-stat-label">Pengolah</span><span class="kpi-stat-val">${c[DOC_STATUSES.DISERAHKAN_PENGOLAH]}</span></div>
                <div class="kpi-stat"><span class="kpi-stat-label">Selesai</span><span class="kpi-stat-val">${c[DOC_STATUSES.SELESAI_ENTRI]}</span></div>
              </div>
            </div>
          `;
        }).join('')}
      </div>

      <div class="card" style="margin-bottom:18px;">
        <div class="card-header">
          <div>
            <h3 class="card-title">${iconSvg('alert', 17)} Peringatan Kepatuhan Pedoman SPKRT 2027 (Buku 3 &amp; Buku 4)</h3>
            <p class="section-sub">Memantau pasangan dokumen LK–S, kesiapan tabel rekap BL-1 &amp; BL-2, serta retur konfirmasi PML.</p>
          </div>
          <span class="badge ${totalAlerts > 0 ? 'tone-warning' : 'tone-success'}">
            <span class="pearl-dot ${totalAlerts > 0 ? 'pearl-warning' : 'pearl-success'}" aria-hidden="true"></span>
            ${totalAlerts} catatan aktif
          </span>
        </div>

        <div class="grid-3" style="margin-bottom:0;">
          <div class="alert-col">
            <h4 class="alert-col-head" style="color:var(--status-warning-fg);">
              <span>Anomali Pasangan LK–S</span>
              <span class="badge tone-warning mono">${anomalies.lkSMismatch.length}</span>
            </h4>
            <div class="alert-list">
              ${
                anomalies.lkSMismatch.length === 0
                  ? '<div class="alert-box tone-success">Semua pasangan VPKRT27-LK dan VPKRT27-S seimbang.</div>'
                  : anomalies.lkSMismatch
                      .map(
                        (a) => `
                        <div class="alert-item">
                          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                            <strong class="mono">NKS ${escapeHtml(a.nks)} / NUS ${escapeHtml(a.nus)}</strong>
                            <button type="button" class="btn btn-sm" data-jump-nks="${escapeHtml(a.nks)}">Buka</button>
                          </div>
                          <span style="font-size:0.8rem;">${escapeHtml(a.nama_krt)} (PML: ${escapeHtml(a.pml_nama)})</span>
                          <small style="color:var(--status-warning-fg);">${escapeHtml(a.detail)}</small>
                        </div>`
                      )
                      .join('')
              }
            </div>
          </div>

          <div class="alert-col">
            <h4 class="alert-col-head" style="color:var(--status-info-fg);">
              <span>Rekap BL-1 &amp; BL-2 Belum Siap</span>
              <span class="badge tone-info mono">${anomalies.blRekapPending.length}</span>
            </h4>
            <div class="alert-list">
              ${
                anomalies.blRekapPending.length === 0
                  ? '<div class="alert-box tone-success">Semua ruta tahap akhir sudah menyelesaikan BL-1 &amp; BL-2.</div>'
                  : anomalies.blRekapPending
                      .map(
                        (a) => `
                        <div class="alert-item">
                          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                            <strong class="mono">NKS ${escapeHtml(a.nks)} / NUS ${escapeHtml(a.nus)}</strong>
                            <button type="button" class="btn btn-sm" data-jump-nks="${escapeHtml(a.nks)}">Buka</button>
                          </div>
                          <span style="font-size:0.8rem;">${escapeHtml(a.nama_krt)} (PML: ${escapeHtml(a.pml_nama)})</span>
                          <small style="color:var(--text-muted);">${escapeHtml(a.detail)}</small>
                        </div>`
                      )
                      .join('')
              }
            </div>
          </div>

          <div class="alert-col">
            <h4 class="alert-col-head" style="color:var(--status-danger-fg);">
              <span>Retur / Perlu Konfirmasi PML</span>
              <span class="badge tone-danger mono">${anomalies.returPending.length}</span>
            </h4>
            <div class="alert-list">
              ${
                anomalies.returPending.length === 0
                  ? '<div class="alert-box tone-success">Tidak ada dokumen yang sedang dikembalikan ke PML.</div>'
                  : anomalies.returPending
                      .map(
                        (a) => `
                        <div class="alert-item">
                          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                            <strong class="mono">${escapeHtml(a.jenis_dok)} · NKS ${escapeHtml(a.nks)}/${escapeHtml(a.nus)}</strong>
                            <button type="button" class="btn btn-sm" data-open-doc="${escapeHtml(a.doc_id)}">Detail</button>
                          </div>
                          <span style="font-size:0.8rem;">${escapeHtml(a.nama_krt)} (PML: ${escapeHtml(a.pml_nama)})</span>
                          <small style="color:var(--status-danger-fg);">${escapeHtml(a.catatan)}</small>
                        </div>`
                      )
                      .join('')
              }
            </div>
          </div>
        </div>

        <div style="margin-top:14px;padding-top:14px;border-top:1px dashed var(--border);">
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">
            <strong style="font-size:0.86rem;display:inline-flex;align-items:center;gap:6px;color:var(--boba-espresso);">
              ${iconSvg('clock', 15)} Indikator Umur / Aging Dokumen
              <span style="font-weight:500;color:var(--text-muted);">(Admin ≥ 3 hari · Pengolah ≥ 7 hari · Retur ≥ 5 hari)</span>
            </strong>
            <span class="badge ${aging.totalAged > 0 ? 'tone-danger' : 'tone-success'} mono">
              <span class="pearl-dot ${aging.totalAged > 0 ? 'pearl-danger' : 'pearl-success'}" aria-hidden="true"></span>
              ${aging.totalAged} mengendap
            </span>
          </div>
          ${
            aging.totalAged === 0
              ? '<div class="alert-box tone-success">Belum ada dokumen yang melewati ambang batas waktu tunggu pada periode ini.</div>'
              : `
                <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:8px;">
                  ${aging.items
                    .slice(0, 6)
                    .map(
                      (ag) => `
                      <div class="alert-item">
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                          <span><span class="badge tone-info mono">${escapeHtml(ag.jenis_dok)}</span> <strong class="mono">${escapeHtml(ag.nks)}/${escapeHtml(ag.nus)}</strong></span>
                          <span class="aging-chip">${iconSvg('clock', 10)} ${escapeHtml(ag.label)}</span>
                        </div>
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                          <small style="color:var(--text-muted);">${escapeHtml(ag.nama_krt)} · ${escapeHtml(ag.pengolah_nama || ag.pml_nama)}</small>
                          <button type="button" class="btn btn-sm" data-open-doc="${escapeHtml(ag.doc_id)}">Detail</button>
                        </div>
                      </div>`
                    )
                    .join('')}
                </div>`
          }
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">${iconSvg('mapPin', 17)} Rekap Progres per Kecamatan (Kota Pontianak)</h3>
          </div>
          <div class="table-wrap table-compact">
            <table>
              <thead>
                <tr>
                  <th>Kecamatan</th>
                  <th>Ruta</th>
                  <th>Masuk / Proses</th>
                  <th>Selesai</th>
                </tr>
              </thead>
              <tbody>
                ${
                  breakdowns.byKecamatan.length === 0
                    ? '<tr><td colspan="4" class="empty-state">Belum ada data sampel untuk triwulan ini.</td></tr>'
                    : breakdowns.byKecamatan
                        .map(
                          (k) => `
                          <tr>
                            <td><span class="mono" style="color:var(--text-muted);">${escapeHtml(k.kode_kec)}</span> <strong>${escapeHtml(k.nama_kec)}</strong></td>
                            <td class="mono">${k.rutaCount}</td>
                            <td>
                              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                                <span class="mono">${k.receivedOrBeyond}/${k.total}</span>
                                <span class="badge tone-info">${pct(k.receivedOrBeyond, k.total)}</span>
                              </div>
                            </td>
                            <td class="mono">${k[DOC_STATUSES.SELESAI_ENTRI]} (${pct(k[DOC_STATUSES.SELESAI_ENTRI], k.total)})</td>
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
            <h3 class="card-title">${iconSvg('users', 17)} Rekap Progres per PML (Pegawai Organik)</h3>
          </div>
          <div class="table-wrap table-compact">
            <table>
              <thead>
                <tr>
                  <th>PML (Pegawai Organik)</th>
                  <th>Ruta</th>
                  <th>Masuk+</th>
                  <th>Retur</th>
                </tr>
              </thead>
              <tbody>
                ${
                  breakdowns.byPml.length === 0
                    ? '<tr><td colspan="4" class="empty-state">Belum ada data PML pada triwulan ini.</td></tr>'
                    : breakdowns.byPml
                        .map(
                          (p) => `
                          <tr>
                            <td>${escapeHtml(p.nama)}</td>
                            <td class="mono">${p.rutaCount}</td>
                            <td class="mono">${p.receivedOrBeyond}/${p.total} (${pct(p.receivedOrBeyond, p.total)})</td>
                            <td>${p[DOC_STATUSES.PERLU_KONFIRMASI] > 0 ? `<span class="badge tone-danger">${p[DOC_STATUSES.PERLU_KONFIRMASI]}</span>` : '0'}</td>
                          </tr>`
                        )
                        .join('')
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">${iconSvg('users', 17)} Rekap Progres per PPL (Mitra Pendataan Lapangan)</h3>
              <p class="section-sub">Memantau kelengkapan dokumen lapangan yang masuk dari setiap PPL.</p>
            </div>
          </div>
          <div class="table-wrap table-compact">
            <table>
              <thead>
                <tr>
                  <th>Nama PPL</th>
                  <th>Ruta</th>
                  <th>Masuk+</th>
                  <th>Selesai</th>
                  <th>Retur</th>
                </tr>
              </thead>
              <tbody>
                ${
                  breakdowns.byPpl.length === 0
                    ? '<tr><td colspan="5" class="empty-state">Belum ada alokasi PPL pada triwulan ini.</td></tr>'
                    : breakdowns.byPpl
                        .map(
                          (ppl) => `
                          <tr>
                            <td>
                              <strong>${escapeHtml(ppl.nama)}</strong>
                              ${ppl.kode_petugas ? `<div class="mono" style="font-size:0.72rem;color:var(--text-muted);">Kode: ${escapeHtml(ppl.kode_petugas)}</div>` : ''}
                            </td>
                            <td class="mono">${ppl.rutaCount}</td>
                            <td>
                              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                                <span class="mono">${ppl.receivedOrBeyond}/${ppl.total}</span>
                                <span class="badge tone-info">${pct(ppl.receivedOrBeyond, ppl.total)}</span>
                              </div>
                            </td>
                            <td class="mono">${ppl[DOC_STATUSES.SELESAI_ENTRI]}</td>
                            <td>${ppl[DOC_STATUSES.PERLU_KONFIRMASI] > 0 ? `<span class="badge tone-danger">${ppl[DOC_STATUSES.PERLU_KONFIRMASI]}</span>` : '0'}</td>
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
              <h3 class="card-title">${iconSvg('workbench', 17)} Beban Petugas Pengolahan (Mitra Pengolah)</h3>
              <p class="section-sub">Rekap dokumen yang diserahkan dan diselesaikan petugas pengolahan.</p>
            </div>
          </div>
          <div class="table-wrap table-compact">
            <table>
              <thead>
                <tr>
                  <th>Petugas Pengolahan</th>
                  <th>Diterima</th>
                  <th>Entri</th>
                  <th>Selesai</th>
                </tr>
              </thead>
              <tbody>
                ${
                  breakdowns.byPengolah.length === 0
                    ? '<tr><td colspan="4" class="empty-state">Belum ada dokumen yang diserahkan ke pengolah.</td></tr>'
                    : breakdowns.byPengolah
                        .map(
                          (pg) => `
                          <tr>
                            <td><strong>${escapeHtml(pg.nama)}</strong></td>
                            <td class="mono">${pg.assigned}</td>
                            <td class="mono">${pg.inProgress}</td>
                            <td class="mono">${pg.done}</td>
                          </tr>`
                        )
                        .join('')
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  `;
}
