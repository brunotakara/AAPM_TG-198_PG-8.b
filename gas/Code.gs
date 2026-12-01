/* =====================================================================
   QA Linac — AAPM PG 8.b / TG-198 · Backend Google Apps Script
   Banco de dados: a própria Planilha Google onde este script está.
   Abas criadas automaticamente:
     Config      -> configuração do app (JSON em A1)
     Sessoes     -> uma linha por sessão de QA
     Itens       -> uma linha por item preenchido (dados completos em JSON)
     Resultados  -> uma linha por medida (tabela "achatada" para BI / Looker Studio)
   ===================================================================== */

const SH = {
  CONFIG: 'Config',
  SESS: 'Sessoes',
  ITENS: 'Itens',
  RES: 'Resultados'
};
const SESS_COLS = ['id', 'date', 'machine', 'freq', 'physicist', 'status', 'ok', 'fail', 'done', 'total', 'report', 'updatedAt', 'redo', 'fixed', 'amendReport'];
const ITEM_COLS = ['sessionId', 'itemId', 'json', 'updatedAt'];
const RES_COLS = ['sessao_id', 'data', 'maquina', 'frequencia', 'fisico', 'item_id', 'grupo', 'teste', 'linha', 'valor', 'unidade', 'tolerancia', 'status', 'campos_json', 'releitura'];

/* ------------------------------ web app ------------------------------ */
function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('QA Linac — TG-198')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function onOpen() {
  SpreadsheetApp.getUi().createMenu('QA TG-198')
    .addItem('1. Preparar banco de dados', 'setup')
    .addItem('Abrir app (dentro da planilha)', 'openSidebarApp')
    .addToUi();
}

function openSidebarApp() {
  const html = HtmlService.createHtmlOutputFromFile('Index').setWidth(1200).setHeight(800);
  SpreadsheetApp.getUi().showModelessDialog(html, 'QA Linac — TG-198');
}

/* ------------------------------ banco ------------------------------ */
function db_() {
  const id = PropertiesService.getScriptProperties().getProperty('DB_ID');
  return id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
}

function sheet_(name, cols) {
  const ss = db_();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    if (cols) {
      sh.getRange(1, 1, 1, cols.length).setValues([cols]).setFontWeight('bold').setBackground('#dbe5f1');
      sh.setFrozenRows(1);
      sh.getRange('A:Z').setNumberFormat('@'); // texto puro: evita conversão automática de datas
      if (name === SH.RES) sh.getRange('J:J').setNumberFormat('0.0000');
    }
  } else if (cols && sh.getLastColumn() < cols.length) {
    // versões novas acrescentam colunas: completa o cabeçalho sem mexer nos dados
    sh.getRange(1, 1, 1, cols.length).setValues([cols]).setFontWeight('bold').setBackground('#dbe5f1');
    sh.getRange(1, 1, sh.getMaxRows(), cols.length).setNumberFormat('@');
    if (name === SH.RES) sh.getRange('J:J').setNumberFormat('0.0000');
  }
  return sh;
}

function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  PropertiesService.getScriptProperties().setProperty('DB_ID', ss.getId());
  sheet_(SH.CONFIG); sheet_(SH.SESS, SESS_COLS); sheet_(SH.ITENS, ITEM_COLS); sheet_(SH.RES, RES_COLS);
  const s1 = ss.getSheetByName('Sheet1') || ss.getSheetByName('Página1') || ss.getSheetByName('Planilha1');
  if (s1 && ss.getSheets().length > 1 && s1.getLastRow() === 0) ss.deleteSheet(s1);
  reportFolder_();
  try { SpreadsheetApp.getUi().alert('Banco de dados pronto. Agora publique como App da Web (Implantar > Nova implantação).'); } catch (e) { }
}

function str_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  return v;
}
function rows_(sh) {
  const last = sh.getLastRow();
  if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, sh.getLastColumn()).getValues().map(r => r.map(str_));
}
function withLock_(fn) {
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { return fn(); } finally { lock.releaseLock(); }
}

/* ------------------------------ API ------------------------------ */
function getConfig() {
  const v = sheet_(SH.CONFIG).getRange('A1').getValue();
  return v ? JSON.parse(v) : null;
}
function saveConfig(cfg) {
  sheet_(SH.CONFIG).getRange('A1').setValue(JSON.stringify(cfg));
  return true;
}

function listSessions() {
  return rows_(sheet_(SH.SESS, SESS_COLS)).map(r => {
    const o = {}; SESS_COLS.forEach((c, i) => o[c] = r[i]);
    ['ok', 'fail', 'done', 'total', 'redo', 'fixed'].forEach(k => o[k] = +o[k] || 0);
    return o;
  });
}

function upsertSession(h) {
  return withLock_(() => {
    const sh = sheet_(SH.SESS, SESS_COLS);
    h.updatedAt = new Date().toISOString();
    const row = SESS_COLS.map(c => h[c] === undefined ? '' : String(h[c]));
    const ids = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().map(r => r[0]) : [];
    const i = ids.indexOf(h.id);
    if (i >= 0) sh.getRange(i + 2, 1, 1, row.length).setValues([row]);
    else sh.appendRow(row);
    return h;
  });
}

function getSession(id) {
  const h = listSessions().filter(s => s.id === id)[0];
  if (!h) return null;
  const items = {};
  rows_(sheet_(SH.ITENS, ITEM_COLS)).forEach(r => { if (r[0] === id) items[r[1]] = JSON.parse(r[2] || '{}'); });
  return { header: h, items: items };
}

function saveItem(sid, itemId, data, flat) {
  return withLock_(() => {
    const json = JSON.stringify(data);
    if (json.length > 49000) throw new Error('Item muito grande para uma célula (' + json.length + ' caracteres).');
    // Itens (upsert)
    const shI = sheet_(SH.ITENS, ITEM_COLS);
    const keys = shI.getLastRow() > 1 ? shI.getRange(2, 1, shI.getLastRow() - 1, 2).getValues() : [];
    const i = keys.findIndex(k => k[0] === sid && k[1] === itemId);
    const row = [sid, itemId, json, new Date().toISOString()];
    if (i >= 0) shI.getRange(i + 2, 1, 1, 4).setValues([row]); else shI.appendRow(row);
    // Resultados (substitui linhas do item)
    const shR = sheet_(SH.RES, RES_COLS);
    if (shR.getLastRow() > 1) {
      const rk = shR.getRange(2, 1, shR.getLastRow() - 1, 6).getValues();
      for (let j = rk.length - 1; j >= 0; j--) if (rk[j][0] === sid && rk[j][5] === itemId) shR.deleteRow(j + 2);
    }
    if (flat && flat.length) shR.getRange(shR.getLastRow() + 1, 1, flat.length, RES_COLS.length).setValues(flat);
    return true;
  });
}

function getItemHistory(machine, itemId) {
  const sess = {};
  listSessions().forEach(s => { if (s.machine === machine) sess[s.id] = s; });
  const out = [];
  rows_(sheet_(SH.ITENS, ITEM_COLS)).forEach(r => {
    if (r[1] === itemId && sess[r[0]]) out.push({ sid: r[0], date: sess[r[0]].date, freq: sess[r[0]].freq, data: JSON.parse(r[2] || '{}') });
  });
  return out.sort((a, b) => a.date < b.date ? -1 : 1);
}

function deleteSession(id) {
  return withLock_(() => {
    [[SH.SESS, SESS_COLS, 0], [SH.ITENS, ITEM_COLS, 0], [SH.RES, RES_COLS, 0]].forEach(([n, c, col]) => {
      const sh = sheet_(n, c);
      if (sh.getLastRow() < 2) return;
      const v = sh.getRange(2, col + 1, sh.getLastRow() - 1, 1).getValues();
      for (let j = v.length - 1; j >= 0; j--) if (v[j][0] === id) sh.deleteRow(j + 2);
    });
    return true;
  });
}

/* ------------------------------ relatórios ------------------------------ */
function reportFolder_() {
  const p = PropertiesService.getScriptProperties();
  const id = p.getProperty('FOLDER_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) { } }
  const f = DriveApp.createFolder('QA TG-198 — Relatórios');
  p.setProperty('FOLDER_ID', f.getId());
  return f;
}

/* Pasta da sessão no Drive:
   Relatórios / Ano / Máquina / Testes Diários / 01 - Janeiro / 05 de Janeiro
                              / Testes Semanais / Semana 04 - (22/01 - 28/01)
                              / Testes Mensais   (arquivos direto, com prefixo do mês)
                              / Teste Anual      (arquivos direto, com prefixo da data da etapa) */
const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
function pad2_(n) { return ('0' + n).slice(-2); }
function folderOf_(parent, name) {
  const it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}
function session_(sid) {
  const s = listSessions().filter(x => x.id === sid)[0];
  if (!s) throw new Error('Sessão não encontrada');
  return s;
}
function weekOf_(y, m, d) {
  const doy = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / 864e5) + 1;
  const w = Math.floor((doy - 1) / 7) + 1;
  const st = new Date(Date.UTC(y, 0, 1 + 7 * (w - 1)));
  let en = new Date(Date.UTC(y, 0, 7 * w));
  if (en.getUTCFullYear() > y) en = new Date(Date.UTC(y, 11, 31));
  const f = x => pad2_(x.getUTCDate()) + '/' + pad2_(x.getUTCMonth() + 1);
  return 'Semana ' + pad2_(w) + ' - (' + f(st) + ' - ' + f(en) + ')';
}
function place_(s) {
  const p = String(s.date).split('-').map(Number), y = p[0], m = p[1], d = p[2];
  const mac = folderOf_(folderOf_(reportFolder_(), String(y)), s.machine || 'Máquina');
  const mes = MESES[m - 1], mm = pad2_(m), dd = pad2_(d);
  if (s.freq === 'D') {
    const base = dd + ' de ' + mes;
    return { folder: folderOf_(folderOf_(folderOf_(mac, 'Testes Diários'), mm + ' - ' + mes), base), prefix: '', report: 'Relatório - ' + base, amend: 'Releituras - ' + base };
  }
  if (s.freq === 'S') {
    const base = weekOf_(y, m, d);
    return { folder: folderOf_(folderOf_(mac, 'Testes Semanais'), base), prefix: '', report: 'Relatório - ' + base, amend: 'Releituras - ' + base };
  }
  if (s.freq === 'M') {
    const base = mm + ' - ' + mes;
    return { folder: folderOf_(mac, 'Testes Mensais'), prefix: base + ' - ', report: base + ' - Relatório Mensal', amend: base + ' - Releituras' };
  }
  const base = dd + '-' + mm + '-' + y;
  return { folder: folderOf_(mac, 'Teste Anual'), prefix: base + ' - ', report: 'Relatório Anual - ' + base, amend: 'Releituras Anual - ' + base };
}

function sessionFolder(sid) { return place_(session_(sid)).folder.getUrl(); }

function savePdf(html, name, sid, field) {
  field = field === 'amendReport' ? 'amendReport' : 'report';
  let folder = reportFolder_(), fname = name;
  let s = null;
  if (sid) { s = session_(sid); const pl = place_(s); folder = pl.folder; fname = field === 'report' ? pl.report : pl.amend; }
  // regerar o relatório substitui a versão anterior (a antiga vai para a lixeira)
  const old = folder.getFilesByName(fname + '.pdf');
  while (old.hasNext()) old.next().setTrashed(true);
  const blob = Utilities.newBlob(html, 'text/html', fname + '.html').getAs('application/pdf').setName(fname + '.pdf');
  const url = folder.createFile(blob).getUrl();
  if (s) { s[field] = url; upsertSession(s); }
  return url;
}

function uploadEvidence(sid, itemId, tag, name, mime, b64) {
  const pl = place_(session_(sid));
  const fname = pl.prefix + itemId + (tag ? ' - ' + tag : '') + ' - ' + name;
  const file = pl.folder.createFile(Utilities.newBlob(Utilities.base64Decode(b64), mime || 'application/octet-stream', fname));
  return { id: file.getId(), name: name, url: file.getUrl() };
}
