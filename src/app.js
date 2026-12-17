import { APP_CONFIG } from '../config.js';
import { ACTIONS, DOC_TYPES, DOC_STATUSES, ROLES } from './constants.js';
import { validateTransition } from './domain/state-machine.js';
import { detectAnomalies } from './domain/analytics.js';
import { createApiClient } from './services/api-client.js';
import { exportLogsCsv, exportStatusCsv, generateMitraTemplateCsv, generateTemplateCsv, parseMitraCsv, parseRutaCsv } from './utils/csv.js';
import { escapeHtml, formatWibTimestamp, padNus } from './utils/format.js';
import {
  renderChangePinModal,
  renderDocDrawer,
  renderFooter,
  renderHeader,
  renderLoginGate,
  renderNksControlCardModal,
  renderPrintReceiptModal
} from './ui/components.js';
import { initBobaFooterStage } from './ui/boba-stage.js';
import { renderDashboardView } from './ui/views/dashboard-view.js';
import { renderMatrixView } from './ui/views/matrix-view.js';
import { renderWorkbenchView } from './ui/views/workbench-view.js';
import { renderLogsView } from './ui/views/logs-view.js';
import { renderAdminView } from './ui/views/admin-view.js';

const PREF_KEY = 'boba6171_prefs_v1';
const SESSION_KEY = 'boba6171_live_session_v1';

function loadPrefs() {
  try {
    const raw = localStorage.getItem(PREF_KEY);
    if (raw) return JSON.parse(raw);
  } catch (_err) {
    // ignore
  }
  return {};
}

function savePrefs(prefs) {
  try {
    localStorage.setItem(PREF_KEY, JSON.stringify(prefs));
  } catch (_err) {
    // ignore
  }
}

function loadLiveSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (raw) return JSON.parse(raw);
  } catch (_err) {
    // ignore
  }
  return null;
}

function saveLiveSession(sess) {
  try {
    if (sess) sessionStorage.setItem(SESSION_KEY, JSON.stringify(sess));
    else sessionStorage.removeItem(SESSION_KEY);
  } catch (_err) {
    // ignore
  }
}

const prefs = loadPrefs();
const liveSess = loadLiveSession();

const state = {
  mode: prefs.mode || APP_CONFIG.defaultMode || 'demo',
  gasUrl: prefs.gasUrl || APP_CONFIG.defaultGasUrl || '',
  token: liveSess?.token || '',
  user: liveSess?.user || null,
  demoUserId: prefs.demoUserId || 'PEG-32', // Default: Yovi (IPDS Admin) di Demo Mode
  triwulan: 1,
  activeTab: 'dashboard',
  pegawai: [],
  mitra: [],
  rutas: [],
  docs: [],
  logs: [],
  filters: {
    search: '',
    kodeKec: '',
    kodeDesa: '',
    pmlNama: '',
    docType: '',
    docStatus: '',
    onlyMyTasks: false,
    onlyAnomalies: false,
    showReplaced: false
  },
  adminKecFilter: '',
  referenceDate: null,
  workbench: {
    aksi: ACTIONS.TERIMA_ADMIN,
    nksKey: '',
    docType: 'ALL',
    onlyEligible: true,
    selectedDocIds: [],
    counterparty: '',
    catatan: ''
  },
  logFilters: {
    search: '',
    aksi: ''
  },
  activeDrawerDocId: null,
  lastReceipt: null,
  activeReceipt: null,
  activeNksCard: null,
  showChangePinModal: false,
  loginError: '',
  isBusy: false,
  booted: false
};

const appEl = document.getElementById('app');
const footerHostEl = document.getElementById('boba-footer-host');
const toastRegion = document.getElementById('toast-region');

function mountPersistentFooter() {
  if (!footerHostEl || footerHostEl.dataset.mounted === '1') return;
  footerHostEl.innerHTML = renderFooter();
  footerHostEl.dataset.mounted = '1';
  initBobaFooterStage(footerHostEl);
}

function showToast(message, type = 'info') {
  if (!toastRegion) return;
  const el = document.createElement('div');
  el.className = `toast ${type === 'success' ? 'is-success' : type === 'error' ? 'is-error' : ''}`;
  el.textContent = message;
  toastRegion.appendChild(el);
  setTimeout(() => {
    el.remove();
  }, 4200);
}

function downloadTextFile(filename, content, mime = 'text/csv;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function getClient() {
  return createApiClient({
    mode: state.mode,
    gasUrl: state.gasUrl,
    onUnauthorized: () => {
      state.token = '';
      state.user = null;
      saveLiveSession(null);
      state.loginError = 'Sesi login Anda sudah berakhir. Silakan masuk kembali.';
      render();
    }
  });
}

async function loadData() {
  const client = getClient();
  if (state.mode === 'live') {
    if (!state.token || !state.gasUrl) {
      state.booted = true;
      render();
      return;
    }
    const res = await client.bootstrap({ token: state.token, triwulan: 'ALL' });
    state.pegawai = res.pegawai || [];
    state.mitra = res.mitra || [];
    state.rutas = res.rutas || [];
    state.docs = res.docs || [];
    state.logs = res.logs || [];
    if (res.user) state.user = res.user;
  } else {
    const res = await client.bootstrap('ALL');
    state.pegawai = res.pegawai || [];
    state.mitra = res.mitra || [];
    state.rutas = res.rutas || [];
    state.docs = res.docs || [];
    state.logs = res.logs || [];
    const allDemoAccounts = [...state.pegawai, ...state.mitra.filter((m) => m.peran_boba !== 'PPL')];
    state.user =
      allDemoAccounts.find((p) => p.id_pegawai === state.demoUserId) ||
      state.pegawai.find((p) => p.peran_boba === ROLES.ADMIN_IPDS) ||
      state.pegawai[0] ||
      null;
  }
  state.booted = true;
  render();
}

function render() {
  if (!appEl) return;

  const activeEl = document.activeElement;
  const focusId = activeEl?.id || '';
  const selStart = typeof activeEl?.selectionStart === 'number' ? activeEl.selectionStart : null;
  const selEnd = typeof activeEl?.selectionEnd === 'number' ? activeEl.selectionEnd : null;

  if (state.mode === 'live' && (!state.token || !state.user)) {
    appEl.innerHTML = renderLoginGate({
      gasUrl: state.gasUrl,
      errorMessage: state.loginError,
      isLoading: state.isBusy
    });
    return;
  }

  const anomalies = detectAnomalies(state.rutas, state.docs, state.triwulan);
  const anomalyCount =
    anomalies.lkSMismatch.length + anomalies.blRekapPending.length + anomalies.returPending.length;

  let mainHtml = '';
  if (state.activeTab === 'dashboard') mainHtml = renderDashboardView(state);
  else if (state.activeTab === 'matrix') mainHtml = renderMatrixView(state);
  else if (state.activeTab === 'workbench') mainHtml = renderWorkbenchView(state);
  else if (state.activeTab === 'logs') mainHtml = renderLogsView(state);
  else if (state.activeTab === 'admin') mainHtml = renderAdminView(state);

  let drawerHtml = '';
  if (state.activeDrawerDocId) {
    const doc = state.docs.find((d) => d.doc_id === state.activeDrawerDocId);
    const ruta = doc ? state.rutas.find((r) => r.id_ruta === doc.id_ruta) : null;
    if (doc && ruta) {
      drawerHtml = renderDocDrawer({ ruta, doc, user: state.user, allPegawai: state.pegawai, allMitra: state.mitra });
    }
  }

  const receiptHtml = state.activeReceipt ? renderPrintReceiptModal({ receipt: state.activeReceipt }) : '';
  const nksCardHtml = state.activeNksCard ? renderNksControlCardModal({ cardData: state.activeNksCard }) : '';
  const changePinHtml = state.showChangePinModal ? renderChangePinModal({ user: state.user, mode: state.mode, isBusy: state.isBusy }) : '';

  appEl.innerHTML = `
    ${renderHeader({
      user: state.user,
      mode: state.mode,
      triwulan: state.triwulan,
      activeTab: state.activeTab,
      pegawaiList: state.pegawai,
      mitraList: state.mitra,
      anomalyCount,
      isBusy: state.isBusy
    })}
    <main id="main-content" class="main-wrap ${state.activeReceipt || state.activeNksCard ? 'no-print' : ''}">
      ${mainHtml}
    </main>
    ${drawerHtml}
    ${receiptHtml}
    ${nksCardHtml}
    ${changePinHtml}
  `;

  if (focusId) {
    const nextFocus = document.getElementById(focusId);
    if (nextFocus) {
      nextFocus.focus();
      if (selStart !== null && typeof nextFocus.setSelectionRange === 'function') {
        try {
          nextFocus.setSelectionRange(selStart, selEnd ?? selStart);
        } catch (_err) {
          // ignore non-text inputs
        }
      }
    }
  }
}

function getEligibleWorkbenchDocIds() {
  const activeRutas = state.rutas.filter(
    (r) => r.status_sampel === 'AKTIF' && (state.triwulan === 'ALL' || Number(r.triwulan) === Number(state.triwulan))
  );
  const docsByKey = new Map();
  for (const d of state.docs) {
    if (d.aktif) docsByKey.set(`${d.id_ruta}__${d.jenis_dok}`, d);
  }
  const targetTypes = state.workbench.docType === 'ALL' ? DOC_TYPES : [state.workbench.docType];
  const ids = [];
  for (const r of activeRutas) {
    if (state.workbench.nksKey && `${r.triwulan}::${r.nks}` !== state.workbench.nksKey) continue;
    for (const dt of targetTypes) {
      const d = docsByKey.get(`${r.id_ruta}__${dt}`);
      if (d && validateTransition(d, state.workbench.aksi, { pihak_terkait_nama: 'x', catatan: 'x' }).ok) {
        ids.push(d.doc_id);
      }
    }
  }
  return ids;
}

async function executeBatchAction({ aksi, triwulan, items, pihak_terkait_nama = '', target_status = '', catatan = '', openReceipt = false }) {
  state.isBusy = true;
  render();
  try {
    const client = getClient();
    const res = await client.batchAction({
      token: state.token,
      actor: state.user,
      aksi,
      triwulan,
      items,
      pihak_terkait_nama,
      target_status,
      catatan
    });

    if (state.mode === 'demo') {
      state.rutas = res.rutas;
      state.docs = res.docs;
      state.logs = res.logs;
    } else {
      await loadData();
    }

    const rutaMap = new Map(state.rutas.map((r) => [r.id_ruta, r]));
    const receiptItems = items.map((it) => {
      const r = rutaMap.get(it.id_ruta) || {};
      return {
        id_ruta: it.id_ruta,
        jenis_dok: it.jenis_dok,
        nks: r.nks || '',
        nus: r.nus || '',
        nama_krt: r.nama_krt || '',
        pml_nama: r.pml_nama || ''
      };
    });

    state.lastReceipt = {
      batchCode: res.batchCode,
      timestamp: res.timestamp,
      aksi,
      triwulan: triwulan === 'ALL' ? (rutaMap.get(items[0]?.id_ruta)?.triwulan || 1) : triwulan,
      actorName: state.user?.nama || '',
      counterparty: pihak_terkait_nama,
      catatan,
      items: receiptItems
    };
    if (openReceipt) {
      state.activeReceipt = state.lastReceipt;
    }

    state.workbench.selectedDocIds = [];
    state.workbench.catatan = '';
    showToast(`Berhasil memproses ${items.length} dokumen (${res.batchCode}).`, 'success');
  } catch (err) {
    showToast(err.message || 'Gagal menyimpan perubahan.', 'error');
  } finally {
    state.isBusy = false;
    render();
  }
}

// Delegated event listeners
appEl.addEventListener('click', async (e) => {
  const tabBtn = e.target.closest('[data-tab]');
  if (tabBtn) {
    state.activeTab = tabBtn.dataset.tab;
    render();
    return;
  }

  const twBtn = e.target.closest('[data-tw]');
  if (twBtn) {
    const val = twBtn.dataset.tw;
    state.triwulan = val === 'ALL' ? 'ALL' : Number(val);
    state.workbench.nksKey = '';
    state.workbench.selectedDocIds = [];
    render();
    return;
  }

  const jumpNksBtn = e.target.closest('[data-jump-nks]');
  if (jumpNksBtn) {
    state.filters.search = jumpNksBtn.dataset.jumpNks;
    state.activeTab = 'matrix';
    render();
    return;
  }

  const wbNksBtn = e.target.closest('[data-workbench-nks]');
  if (wbNksBtn) {
    state.workbench.nksKey = `${wbNksBtn.dataset.workbenchTw}::${wbNksBtn.dataset.workbenchNks}`;
    state.workbench.selectedDocIds = [];
    state.activeTab = 'workbench';
    render();
    return;
  }

  const openDocBtn = e.target.closest('[data-open-doc]');
  if (openDocBtn) {
    state.activeDrawerDocId = openDocBtn.dataset.openDoc;
    render();
    return;
  }

  const drawerAksiBtn = e.target.closest('[data-drawer-aksi]');
  if (drawerAksiBtn) {
    const form = document.getElementById('drawer-action-form');
    if (!form) return;
    const fd = new FormData(form);
    const aksi = drawerAksiBtn.dataset.drawerAksi;
    const target_status = drawerAksiBtn.dataset.targetStatus || '';
    const id_ruta = String(fd.get('id_ruta'));
    const jenis_dok = String(fd.get('jenis_dok'));
    const triwulan = Number(fd.get('triwulan'));
    const catatan = String(fd.get('catatan') || '');
    const targetRuta = state.rutas.find((r) => r.id_ruta === id_ruta);
    const counterparty =
      aksi === ACTIONS.TERIMA_ADMIN
        ? String(fd.get('pml_nama') || '')
        : aksi === ACTIONS.SERAH_PENGOLAH
        ? String(fd.get('pengolah_nama') || '')
        : aksi === ACTIONS.RETUR_PML
        ? (targetRuta?.pml_nama || '')
        : '';

    await executeBatchAction({
      aksi,
      triwulan,
      items: [{ id_ruta, jenis_dok }],
      pihak_terkait_nama: counterparty,
      target_status,
      catatan
    });
    return;
  }

  const wbAksiBtn = e.target.closest('[data-wb-aksi]');
  if (wbAksiBtn) {
    state.workbench.aksi = wbAksiBtn.dataset.wbAksi;
    state.workbench.selectedDocIds = [];
    state.workbench.counterparty = '';
    render();
    return;
  }

  if (e.target.id === 'doc-drawer-backdrop' || e.target.closest('[data-action="close-drawer"]')) {
    state.activeDrawerDocId = null;
    render();
    return;
  }

  const printNksBtn = e.target.closest('[data-print-nks]');
  if (printNksBtn) {
    const nks = printNksBtn.dataset.printNks;
    const tw = Number(printNksBtn.dataset.printTw);
    const items = state.rutas.filter((r) => Number(r.triwulan) === tw && r.nks === nks);
    const first = items[0];
    if (first) {
      const docsByKey = new Map();
      for (const d of state.docs) {
        docsByKey.set(`${d.id_ruta}__${d.jenis_dok}`, d);
      }
      state.activeNksCard = {
        group: {
          triwulan: tw,
          nks,
          nama_kec: first.nama_kec,
          nama_desa: first.nama_desa,
          kode_sls: first.kode_sls,
          nama_sls: first.nama_sls,
          pml_nama: first.pml_nama,
          items
        },
        docsByKey,
        printedAt: formatWibTimestamp()
      };
      render();
    }
    return;
  }

  const resetPinBtn = e.target.closest('[data-reset-pin]');
  if (resetPinBtn) {
    const id_target = resetPinBtn.dataset.resetPin;
    const nama = resetPinBtn.dataset.resetNama || id_target;
    try {
      await getClient().resetPin({ token: state.token, id_target });
      showToast(`PIN "${nama}" berhasil direset ke PIN awal 617100.`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
    return;
  }

  const toggleMitraBtn = e.target.closest('[data-toggle-mitra]');
  if (toggleMitraBtn) {
    const id_mitra = toggleMitraBtn.dataset.toggleMitra;
    const current = state.mitra.find((m) => m.id_mitra === id_mitra);
    if (!current) return;
    try {
      const res = await getClient().upsertMitra({
        token: state.token,
        mitra: { id_mitra, aktif: !current.aktif }
      });
      if (state.mode === 'demo') {
        state.mitra = res.mitra;
      } else {
        await loadData();
      }
      showToast(`Status Mitra ${current.nama} diubah menjadi ${!current.aktif ? 'Aktif' : 'Nonaktif'}.`, 'success');
      render();
    } catch (err) {
      showToast(err.message, 'error');
    }
    return;
  }

  const actionEl = e.target.closest('[data-action]');
  if (!actionEl) return;
  const act = actionEl.dataset.action;

  if (act === 'wb-select-all') {
    state.workbench.selectedDocIds = getEligibleWorkbenchDocIds();
    render();
  } else if (act === 'wb-clear-selection') {
    state.workbench.selectedDocIds = [];
    render();
  } else if (act === 'open-last-receipt') {
    state.activeReceipt = state.lastReceipt;
    render();
  } else if (act === 'close-receipt') {
    state.activeReceipt = null;
    render();
  } else if (act === 'print-receipt') {
    window.print();
  } else if (act === 'close-nks-card') {
    state.activeNksCard = null;
    render();
  } else if (act === 'print-nks-card') {
    window.print();
  } else if (act === 'open-change-pin') {
    state.showChangePinModal = true;
    render();
  } else if (act === 'close-change-pin') {
    state.showChangePinModal = false;
    render();
  } else if (act === 'sync-data') {
    state.isBusy = true;
    render();
    try {
      await loadData();
      showToast(
        state.mode === 'live' ? 'Data berhasil disinkronkan dari Google Spreadsheet.' : 'Data demo dimuat ulang.',
        'success'
      );
    } catch (err) {
      showToast(err.message || 'Gagal menyinkronkan data.', 'error');
    } finally {
      state.isBusy = false;
      render();
    }
  } else if (act === 'export-status-csv') {
    const activeOnly = state.rutas.filter((r) => state.triwulan === 'ALL' || Number(r.triwulan) === Number(state.triwulan));
    const csv = exportStatusCsv(activeOnly, state.docs);
    downloadTextFile(`boba6171_rekap_status_tw${state.triwulan}.csv`, csv);
    showToast('CSV Rekap Status berhasil diunduh.', 'success');
  } else if (act === 'export-logs-csv') {
    const filteredLogs = state.logs.filter((l) => state.triwulan === 'ALL' || Number(l.triwulan) === Number(state.triwulan));
    const csv = exportLogsCsv(filteredLogs);
    downloadTextFile(`boba6171_log_audit_tw${state.triwulan}.csv`, csv);
    showToast('CSV Log Audit berhasil diunduh.', 'success');
  } else if (act === 'download-template-csv') {
    downloadTextFile('template_sampel_alokasi_boba6171.csv', generateTemplateCsv());
    showToast('Template CSV sampel & alokasi berhasil diunduh.', 'success');
  } else if (act === 'download-mitra-template-csv') {
    downloadTextFile('template_mitra_pengolah_ppl_boba6171.csv', generateMitraTemplateCsv());
    showToast('Template CSV Mitra (Pengolah & PPL) berhasil diunduh.', 'success');
  } else if (act === 'switch-to-demo') {
    state.mode = 'demo';
    state.token = '';
    state.loginError = '';
    saveLiveSession(null);
    savePrefs({ ...loadPrefs(), mode: 'demo', gasUrl: state.gasUrl, demoUserId: state.demoUserId });
    await loadData();
    showToast('Beralih ke Mode Demo Lokal.', 'info');
  } else if (act === 'logout') {
    try {
      if (state.mode === 'live' && state.token) {
        await getClient().logout({ token: state.token });
      }
    } catch (_err) {
      // ignore
    }
    state.token = '';
    state.user = null;
    saveLiveSession(null);
    render();
  } else if (act === 'reset-demo') {
    const fresh = await getClient().resetDemo();
    state.pegawai = fresh.pegawai;
    state.mitra = fresh.mitra || [];
    state.rutas = fresh.rutas;
    state.docs = fresh.docs;
    state.logs = fresh.logs;
    state.workbench.selectedDocIds = [];
    state.activeDrawerDocId = null;
    state.lastReceipt = null;
    render();
    showToast('Data demo berhasil direset ke kondisi awal.', 'success');
  } else if (act === 'ping-gas') {
    const urlInput = document.getElementById('cfg-gas-url');
    const url = String(urlInput?.value || state.gasUrl).trim();
    try {
      const testClient = createApiClient({ mode: 'live', gasUrl: url });
      const res = await testClient.ping();
      showToast(`Koneksi berhasil! Server: ${res.app || 'BOBA 6171'} (${res.serverTime || 'OK'})`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }
});

appEl.addEventListener('change', async (e) => {
  if (e.target.id === 'demo-user-select') {
    state.demoUserId = e.target.value;
    const allDemoAccounts = [...state.pegawai, ...state.mitra.filter((m) => m.peran_boba !== 'PPL')];
    state.user = allDemoAccounts.find((p) => p.id_pegawai === state.demoUserId) || state.user;
    savePrefs({ ...loadPrefs(), demoUserId: state.demoUserId });
    render();
    showToast(`Akun simulasi: ${state.user?.nama}`, 'info');
    return;
  }

  if (e.target.id === 'admin-kec-filter') {
    state.adminKecFilter = e.target.value;
    render();
    return;
  }

  if (e.target.matches('[data-filter]')) {
    const key = e.target.dataset.filter;
    state.filters[key] = e.target.value;
    if (key === 'kodeKec') {
      state.filters.kodeDesa = '';
    }
    render();
    return;
  }

  if (e.target.matches('[data-filter-check]')) {
    state.filters[e.target.dataset.filterCheck] = e.target.checked;
    render();
    return;
  }

  if (e.target.id === 'wb-counterparty') {
    state.workbench.counterparty = e.target.value;
    return;
  }

  if (e.target.matches('[data-wb-filter]')) {
    state.workbench[e.target.dataset.wbFilter] = e.target.value;
    state.workbench.selectedDocIds = [];
    render();
    return;
  }

  if (e.target.matches('[data-wb-check-filter]')) {
    state.workbench[e.target.dataset.wbCheckFilter] = e.target.checked;
    render();
    return;
  }

  if (e.target.matches('[data-wb-doc]')) {
    const id = e.target.dataset.wbDoc;
    const set = new Set(state.workbench.selectedDocIds);
    if (e.target.checked) set.add(id);
    else set.delete(id);
    state.workbench.selectedDocIds = Array.from(set);
    render();
    return;
  }

  if (e.target.matches('[data-log-filter]')) {
    state.logFilters[e.target.dataset.logFilter] = e.target.value;
    render();
    return;
  }

  if (e.target.id === 'mitra-csv-input') {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseMitraCsv(text);
      if (!parsed.ok) {
        showToast(parsed.errors[0] || 'Format CSV Mitra tidak valid.', 'error');
        return;
      }
      const res = await getClient().upsertMitraBulk({ token: state.token, rows: parsed.rows });
      if (state.mode === 'demo') {
        state.mitra = res.mitra;
      } else {
        await loadData();
      }
      showToast(`Berhasil mengimpor ${parsed.rows.length} Mitra Statistik.`, 'success');
      render();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      e.target.value = '';
    }
    return;
  }

  if (e.target.id === 'csv-import-input') {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseRutaCsv(text);
      if (!parsed.ok) {
        showToast(parsed.errors[0] || 'Format CSV tidak valid.', 'error');
        return;
      }
      const res = await getClient().upsertRutaBulk({ token: state.token, rows: parsed.rows });
      if (state.mode === 'demo') {
        state.rutas = res.rutas;
        state.docs = res.docs;
      } else {
        await loadData();
      }
      showToast(`Berhasil mengimpor ${parsed.rows.length} rumah tangga sampel.`, 'success');
      render();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      e.target.value = '';
    }
    return;
  }

  if (e.target.matches('[data-pegawai-role]')) {
    const id_pegawai = e.target.dataset.pegawaiRole;
    const peran_boba = e.target.value;
    try {
      const res = await getClient().updatePegawai({ token: state.token, pegawai: { id_pegawai, peran_boba } });
      if (state.mode === 'demo') {
        state.pegawai = res.pegawai;
        if (state.user?.id_pegawai === id_pegawai) {
          state.user = state.pegawai.find((p) => p.id_pegawai === id_pegawai) || state.user;
        }
      } else {
        await loadData();
      }
      showToast('Peran pegawai diperbarui.', 'success');
      render();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }
});

appEl.addEventListener('input', (e) => {
  if (e.target.matches('[data-filter="search"]')) {
    state.filters.search = e.target.value;
    render();
  } else if (e.target.matches('[data-log-filter="search"]')) {
    state.logFilters.search = e.target.value;
    render();
  } else if (e.target.id === 'wb-catatan') {
    state.workbench.catatan = e.target.value;
  }
});

appEl.addEventListener('submit', async (e) => {
  e.preventDefault();

  if (e.target.id === 'live-login-form') {
    const fd = new FormData(e.target);
    const gasUrl = String(fd.get('gasUrl') || '').trim();
    const identifier = String(fd.get('identifier') || '').trim();
    const pin = String(fd.get('pin') || '').trim();
    state.gasUrl = gasUrl;
    state.loginError = '';
    state.isBusy = true;
    render();
    try {
      const client = createApiClient({ mode: 'live', gasUrl });
      const res = await client.login({ identifier, pin });
      state.token = res.token;
      state.user = res.user;
      savePrefs({ ...loadPrefs(), mode: 'live', gasUrl });
      saveLiveSession({ token: res.token, user: res.user });
      await loadData();
      showToast(`Selamat datang, ${res.user.nama}.`, 'success');
    } catch (err) {
      state.loginError = err.message || 'Gagal masuk.';
    } finally {
      state.isBusy = false;
      render();
    }
    return;
  }

  if (e.target.id === 'workbench-submit-form') {
    const fd = new FormData(e.target);
    const aksi = state.workbench.aksi;
    const hasCounterpartySelect =
      aksi === ACTIONS.TERIMA_ADMIN || aksi === ACTIONS.SERAH_PENGOLAH || aksi === ACTIONS.RETUR_PML;
    const counterparty = hasCounterpartySelect ? String(fd.get('counterparty') || '') : '';
    const catatan = String(fd.get('catatan') || '');
    const docById = new Map(state.docs.map((d) => [d.doc_id, d]));
    const items = state.workbench.selectedDocIds
      .map((docId) => docById.get(docId))
      .filter(Boolean)
      .map((d) => ({ id_ruta: d.id_ruta, jenis_dok: d.jenis_dok }));

    await executeBatchAction({
      aksi: state.workbench.aksi,
      triwulan: state.triwulan,
      items,
      pihak_terkait_nama: counterparty,
      catatan,
      openReceipt: true
    });
    return;
  }

  if (e.target.id === 'gas-config-form') {
    const fd = new FormData(e.target);
    const url = String(fd.get('gasUrl') || '').trim();
    if (!url) {
      showToast('Masukkan URL Web App Google Apps Script (/exec) terlebih dahulu.', 'error');
      return;
    }
    state.gasUrl = url;
    state.mode = 'live';
    state.token = '';
    state.user = null;
    saveLiveSession(null);
    savePrefs({ ...loadPrefs(), mode: 'live', gasUrl: url });
    render();
    return;
  }

  if (e.target.id === 'change-pin-form') {
    const fd = new FormData(e.target);
    const oldPin = String(fd.get('oldPin') || '').trim();
    const newPin = String(fd.get('newPin') || '').trim();
    const confirmPin = String(fd.get('confirmPin') || '').trim();
    if (newPin !== confirmPin) {
      showToast('Konfirmasi PIN baru tidak cocok.', 'error');
      return;
    }
    state.isBusy = true;
    render();
    try {
      await getClient().changePin({ token: state.token, oldPin, newPin });
      state.showChangePinModal = false;
      showToast('PIN berhasil diperbarui.', 'success');
    } catch (err) {
      showToast(err.message || 'Gagal mengubah PIN.', 'error');
    } finally {
      state.isBusy = false;
      render();
    }
    return;
  }

  if (e.target.id === 'add-mitra-form') {
    const fd = new FormData(e.target);
    const peran_boba = String(fd.get('peran_boba') || 'PENGOLAH');
    const nama = String(fd.get('nama') || '').trim();
    const username = String(fd.get('username') || '').trim().toLowerCase();
    const sobat_id = String(fd.get('sobat_id') || '').trim();
    const kode_petugas = String(fd.get('kode_petugas') || '').trim();
    try {
      const res = await getClient().upsertMitra({
        token: state.token,
        mitra: { nama, username, sobat_id, kode_petugas, peran_boba, aktif: true }
      });
      if (state.mode === 'demo') {
        state.mitra = res.mitra;
      } else {
        await loadData();
      }
      e.target.reset();
      showToast(`Mitra Statistik "${nama}" berhasil ditambahkan.`, 'success');
      render();
    } catch (err) {
      showToast(err.message, 'error');
    }
    return;
  }

  if (e.target.id === 'replace-sample-form') {
    const fd = new FormData(e.target);
    const replace_id_ruta = String(fd.get('replace_id_ruta') || '');
    const oldRuta = state.rutas.find((r) => r.id_ruta === replace_id_ruta);
    if (!oldRuta) return;

    const nus = padNus(fd.get('nus'));
    const newRow = {
      ...oldRuta,
      id_ruta: `TW${oldRuta.triwulan}-${oldRuta.nks}-${nus}`,
      nus,
      jenis_sampel: 'Pengganti',
      status_sampel: 'AKTIF',
      nus_diganti: oldRuta.nus,
      kasus_recall: String(fd.get('kasus_recall') || 'Kasus 1'),
      nama_krt: String(fd.get('nama_krt') || '').trim(),
      alamat: String(fd.get('alamat') || oldRuta.alamat).trim(),
      catatan: `Menggantikan NUS ${oldRuta.nus} (${oldRuta.nama_krt})`
    };

    try {
      const res = await getClient().upsertRutaBulk({ token: state.token, rows: [newRow], replace_id_ruta });
      if (state.mode === 'demo') {
        state.rutas = res.rutas;
        state.docs = res.docs;
      } else {
        await loadData();
      }
      showToast(`Sampel pengganti NUS ${nus} berhasil disimpan.`, 'success');
      render();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (state.showChangePinModal) {
      state.showChangePinModal = false;
      render();
    } else if (state.activeNksCard) {
      state.activeNksCard = null;
      render();
    } else if (state.activeReceipt) {
      state.activeReceipt = null;
      render();
    } else if (state.activeDrawerDocId) {
      state.activeDrawerDocId = null;
      render();
    }
  }
});

mountPersistentFooter();
loadData().catch((err) => {
  showToast(err.message || 'Gagal memuat BOBA 6171.', 'error');
  render();
});
