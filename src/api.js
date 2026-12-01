/* =====================================================================
   CAMADA DE DADOS
   - Dentro do Google Apps Script: chama o backend (Code.gs) -> Planilha Google
   - Fora (HTML local): usa o armazenamento do navegador
   ===================================================================== */
const IS_GAS = typeof google !== 'undefined' && google.script && google.script.run;

const DEFAULT_CFG = {
  inst: 'Serviço de Radioterapia',
  machines: [{ name: 'Linac 1', model: '', cls: 1, photons: ['6X', '10X', '6FFF', '10FFF'], electrons: ['6 MeV', '9 MeV', '12 MeV', '15 MeV', '18 MeV'] }],
  physicists: [],
  ap: {},
  groups: [['M-DOS-01', 'M-DOS-02', 'M-DOS-05'], ['A-DOS-13', 'A-DOS-14'], ['A-MEC-02', 'A-MEC-03', 'A-MEC-04']],
  gv: 2
};

const gas = name => (...args) => new Promise((res, rej) =>
  google.script.run.withSuccessHandler(res).withFailureHandler(rej)[name](...args));

const MEM = {};
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? (MEM[k] ?? d) : JSON.parse(v); } catch (e) { return MEM[k] ?? d; } },
  set(k, v) { MEM[k] = v; try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* memória */ } },
  del(k) { delete MEM[k]; try { localStorage.removeItem(k); } catch (e) { } }
};

const LocalAPI = {
  async getConfig() { return LS.get('qa_cfg', null); },
  async saveConfig(c) { LS.set('qa_cfg', c); return true; },
  async listSessions() { return LS.get('qa_sessions', []); },
  async upsertSession(h) {
    const all = LS.get('qa_sessions', []); const i = all.findIndex(s => s.id === h.id);
    if (i >= 0) all[i] = { ...all[i], ...h }; else all.push(h);
    LS.set('qa_sessions', all); return h;
  },
  async getSession(id) {
    const h = LS.get('qa_sessions', []).find(s => s.id === id);
    if (!h) return null;
    const items = {};
    (LS.get('qa_idx_' + id, [])).forEach(it => items[it] = LS.get('qa_item_' + id + '_' + it, {}));
    return { header: h, items };
  },
  async saveItem(sid, itemId, data, flat) {
    LS.set('qa_item_' + sid + '_' + itemId, data);
    const idx = LS.get('qa_idx_' + sid, []); if (!idx.includes(itemId)) { idx.push(itemId); LS.set('qa_idx_' + sid, idx); }
    const res = LS.get('qa_flat', []).filter(r => !(r[0] === sid && r[5] === itemId));
    LS.set('qa_flat', res.concat(flat)); return true;
  },
  async getItemHistory(machine, itemId) {
    return LS.get('qa_sessions', []).filter(s => s.machine === machine)
      .map(s => ({ sid: s.id, date: s.date, freq: s.freq, data: LS.get('qa_item_' + s.id + '_' + itemId, null) }))
      .filter(x => x.data).sort((a, b) => a.date < b.date ? -1 : 1);
  },
  async deleteSession(id) {
    (LS.get('qa_idx_' + id, [])).forEach(it => LS.del('qa_item_' + id + '_' + it));
    LS.del('qa_idx_' + id);
    LS.set('qa_sessions', LS.get('qa_sessions', []).filter(s => s.id !== id));
    LS.set('qa_flat', LS.get('qa_flat', []).filter(r => r[0] !== id)); return true;
  },
  async savePdf() { return null; },
  async uploadEvidence() { throw new Error('envio de arquivos só na versão Google'); },
  async sessionFolder() { return null; },
  async exportAll() {
    const out = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('qa_')) out[k] = JSON.parse(localStorage.getItem(k)); } } catch (e) { Object.assign(out, MEM); }
    return out;
  },
  async importAll(obj) { Object.entries(obj).forEach(([k, v]) => { if (k.startsWith('qa_')) LS.set(k, v); }); return true; }
};

const API = IS_GAS ? {
  getConfig: gas('getConfig'), saveConfig: gas('saveConfig'), listSessions: gas('listSessions'),
  upsertSession: gas('upsertSession'), getSession: gas('getSession'), saveItem: gas('saveItem'),
  getItemHistory: gas('getItemHistory'), deleteSession: gas('deleteSession'), savePdf: gas('savePdf'),
  uploadEvidence: gas('uploadEvidence'), sessionFolder: gas('sessionFolder'),
  exportAll: null, importAll: null
} : LocalAPI;
