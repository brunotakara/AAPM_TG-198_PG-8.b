/* =====================================================================
   INTERFACE
   ===================================================================== */
const S = { cfg: null, view: 'home', sess: null, items: {}, item: null, data: null, hist: [], dirty: false };
const $ = q => document.querySelector(q);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const brDate = d => d ? d.split('-').reverse().join('/') : '';
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const machineOf = name => S.cfg.machines.find(m => m.name === name) || S.cfg.machines[0];
const isAp = it => (S.cfg.ap[it.id] ?? (it.req ? true : it.ap));
const itemsFor = (freq, machine) => CATALOG.filter(it => it.f === freq && isAp(it) && machineHas(machine, it) && !(it.srsOnly && machine.cls !== 2));
const pill = st => `<span class="pill ${st}">${STATUS_TXT[st]}</span>`;

function toast(msg, err) {
  const t = document.createElement('div'); t.className = 'toast' + (err ? ' err' : ''); t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), 3200);
}
function ask(msg, okTxt) {
  return new Promise(res => {
    const w = document.createElement('div'); w.className = 'modal';
    w.innerHTML = `<div class="box"><p>${esc(msg)}</p><div class="row"><button class="pri" data-y>${esc(okTxt || 'Confirmar')}</button><button data-n>Cancelar</button></div></div>`;
    document.body.appendChild(w);
    w.querySelector('[data-y]').onclick = () => { w.remove(); res(true); };
    w.querySelector('[data-n]').onclick = () => { w.remove(); res(false); };
    w.querySelector('[data-y]').focus();
  });
}
function busy(on) { $('#busy').style.display = on ? 'flex' : 'none'; }
async function call(p, msg) {
  busy(true);
  try { return await p; } catch (e) { toast((msg || 'Erro') + ': ' + (e.message || e), true); throw e; } finally { busy(false); }
}


/* ------------------- físicos: vários nomes em "chips" ------------------- */
const splitFis = s => String(s || '').split(';').map(x => x.trim()).filter(Boolean);
const fisChips = s => splitFis(s).map(n => `<span class="chip sm">${esc(n)}</span>`).join(' ');
function chipInput(box, initial, onChange) {
  const names = [...initial]; let drawing = false, ready = false;
  const add = t => String(t || '').split(/[;,]/).map(x => x.trim()).filter(Boolean)
    .forEach(x => { if (!names.some(n => n.toLowerCase() === x.toLowerCase())) names.push(x); });
  const draw = focus => {
    drawing = true;
    box.innerHTML = names.map((n, i) => `<span class="chip">${esc(n)}<button type="button" data-x="${i}" title="Remover">×</button></span>`).join('') +
      `<input list="fisList" autocomplete="off" placeholder="${names.length ? 'Adicionar outro…' : 'Digite o nome e tecle Enter'}">`;
    drawing = false;
    const inp = box.querySelector('input');
    inp.onkeydown = e => {
      if (e.key === 'Enter' || e.key === ',' || e.key === ';') { e.preventDefault(); if (inp.value.trim()) { add(inp.value); draw(true); } }
      else if (e.key === 'Backspace' && !inp.value && names.length) { names.pop(); draw(true); }
    };
    inp.oninput = e => {
      const v = inp.value;
      if (/[;,]/.test(v) || ((!e.inputType || e.inputType === 'insertReplacementText') && S.cfg.physicists.includes(v.trim()))) { add(v); draw(true); }
    };
    inp.onblur = () => { if (drawing) return; setTimeout(() => { if (inp.isConnected && inp.value.trim() && document.activeElement !== inp) { add(inp.value); draw(false); } }, 250); };
    box.querySelectorAll('[data-x]').forEach(b => b.onmousedown = e => { e.preventDefault(); names.splice(+b.dataset.x, 1); draw(true); });
    if (focus) inp.focus();
    if (ready && onChange) onChange([...names]);
  };
  box.onclick = e => { if (e.target === box) box.querySelector('input').focus(); };
  draw(false); ready = true;
  return () => { const inp = box.querySelector('input'); if (inp && inp.value.trim()) { add(inp.value); draw(false); } return [...names]; };
}

/* ---------------------------- navegação ---------------------------- */
async function nav(v) {
  if (S.dirty && !(await ask('Há alterações não salvas neste item. Sair mesmo assim?', 'Sair sem salvar'))) return;
  S.dirty = false; S.view = v; render();
}
function render() {
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.v === S.view || ((S.view === 'item' || S.view === 'info') && b.dataset.v === 'session')));
  $('#inst').textContent = S.cfg.inst;
  const fn = { home: vHome, session: vSession, item: vItem, info: vInfo, hist: vHist, trend: vTrend, cfg: vCfg }[S.view];
  fn(); window.scrollTo(0, 0);
}

/* ------------------------------ início ----------------------------- */
async function vHome() {
  const sessions = await call(API.listSessions());
  const drafts = sessions.filter(s => s.status !== 'finalizada').sort((a, b) => a.date < b.date ? 1 : -1);
  const due = { D: 1, S: 7, M: 31, A: 366 };
  const dueRows = S.cfg.machines.map(m => {
    const cells = Object.keys(FREQ).map(f => {
      const last = sessions.filter(s => s.machine === m.name && s.freq === f && s.status === 'finalizada').sort((a, b) => a.date < b.date ? 1 : -1)[0];
      if (!last) return `<td><span class="pill empty">nunca</span></td>`;
      const days = Math.floor((new Date(today()) - new Date(last.date)) / 864e5);
      const open = (+last.fail || 0) - (+last.fixed || 0);
      const st = days > due[f] ? 'fail' : (open > 0 ? 'partial' : 'ok');
      return `<td><button class="cellbtn" data-open="${last.id}" title="Abrir sessão de ${brDate(last.date)}"><span class="pill ${st}">${brDate(last.date)}</span><small> há ${days} d</small>${+last.redo ? `<span class="redo-b">⟳ ${last.redo} releitura(s)</span>` : ''}</button></td>`;
    }).join('');
    return `<tr><th>${esc(m.name)} <small>${CLASSES[m.cls]}</small></th>${cells}</tr>`;
  }).join('');
  $('#main').innerHTML = `
  <section class="card">
    <h2>Nova sessão de QA</h2>
    <div class="form4">
      <label>Máquina<select id="nMac">${S.cfg.machines.map(m => `<option>${esc(m.name)}</option>`).join('')}</select></label>
      <label>Frequência<select id="nFreq">${Object.entries(FREQ).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label>
      <label>Data<input type="date" id="nDate" value="${today()}"></label>
      <div class="fisw"><span class="lbl">Físico(s) responsável(is)</span><div class="chips" id="nFis"></div><datalist id="fisList">${S.cfg.physicists.map(p => `<option>${esc(p)}</option>`).join('')}</datalist><small class="muted">Enter, vírgula ou ponto e vírgula separam os nomes.</small></div>
    </div>
    <button class="pri" id="nGo">Iniciar sessão</button>
  </section>
  <section class="card"><h2>Último QA concluído por máquina</h2>
    <table class="tbl"><tr><th></th>${Object.values(FREQ).map(f => `<th>${f}</th>`).join('')}</tr>${dueRows}</table>
    <p class="muted">Vermelho = vencido. Amarelo = última sessão tem reprovação ainda não corrigida. Clique numa data para abrir a sessão e registrar releituras.</p></section>
  <section class="card"><h2>Sessões em andamento</h2>
    ${drafts.length ? `<table class="tbl">${drafts.map(s => `<tr><td>${brDate(s.date)}</td><td>${esc(s.machine)}</td><td>${FREQ[s.freq]}</td><td>${fisChips(s.physicist)}</td>
      <td>${s.done || 0}/${s.total || 0}</td><td><button data-open="${s.id}">Continuar</button></td></tr>`).join('')}</table>` : '<p class="muted">Nenhuma.</p>'}
  </section>`;
  const last = LS.get('qa_lastfis', []);
  const getFis = chipInput($('#nFis'), Array.isArray(last) ? last : splitFis(last));
  $('#nGo').onclick = async () => {
    const list = getFis(); if (!list.length) return toast('Informe ao menos um físico responsável', true);
    LS.set('qa_lastfis', list); const fis = list.join('; ');
    const h = { id: uid(), date: $('#nDate').value, machine: $('#nMac').value, freq: $('#nFreq').value, physicist: fis, status: 'rascunho', ok: 0, fail: 0, done: 0, total: itemsFor($('#nFreq').value, machineOf($('#nMac').value)).length, report: '' };
    await call(API.upsertSession(h), 'Falha ao criar sessão');
    openSession(h.id);
  };
  document.querySelectorAll('[data-open]').forEach(b => b.onclick = () => openSession(b.dataset.open));
}

async function openSession(id) {
  const s = await call(API.getSession(id), 'Falha ao abrir sessão');
  S.sess = s.header; S.items = s.items || {}; S.view = 'session'; render();
}

/* ------------------------------ sessão ----------------------------- */
/* deixa os testes de um mesmo grupo em sequência (numeração e "próximo" seguem essa ordem) */
function orderByGroups(list) {
  const out = [], seen = new Set();
  list.forEach(it => {
    if (seen.has(it.id)) return;
    const g = (S.cfg.groups || []).find(g => g.includes(it.id));
    const members = g ? list.filter(x => g.includes(x.id)) : [it];
    members.forEach(x => { if (!seen.has(x.id)) { seen.add(x.id); out.push(x); } });
  });
  return out;
}
function sessionSummary() {
  const mac = machineOf(S.sess.machine), list = orderByGroups(itemsFor(S.sess.freq, mac));
  const ev = list.map(it => evaluateItem(it, mac, S.items[it.id]).status);
  const ef = list.map(it => effStatus(it, mac, S.items[it.id]));
  const amends = list.filter(it => ((S.items[it.id] || {}).amends || []).length);
  return { list, ev, ef, amends, ok: ev.filter(x => x === 'ok').length, fail: ev.filter(x => x === 'fail').length, redo: ef.filter(x => x === 'redo').length, fixed: ef.filter(x => x === 'fixed').length,
    done: ev.filter(x => ['ok', 'fail', 'na'].includes(x)).length, total: list.length };
}
function vSession() {
  if (!S.sess) return nav('home');
  const mac = machineOf(S.sess.machine), sm = sessionSummary();
  const groups = [...new Set(sm.list.map(i => i.g))];
  const fin = S.sess.status === 'finalizada';
  $('#main').innerHTML = `
  <section class="card head">
    <div><h2>${FREQ[S.sess.freq]} · ${esc(S.sess.machine)} <small>${CLASSES[mac.cls]}</small></h2>
    <p class="muted">${sessionPeriod()} · ${fisChips(sessionPeople().join('; '))} · ${fin ? '<b>Finalizada</b>' : 'Rascunho'}</p></div>
    <div class="prog"><div style="width:${sm.total ? 100 * sm.done / sm.total : 0}%"></div></div>
    <p>${sm.done}/${sm.total} concluídos · <span class="ok-t">${sm.ok} aprovados</span> · <span class="fail-t">${sm.fail} reprovados</span>${sm.redo ? ` · <span class="redo-t">⟳ ${sm.redo} releitura(s) pendente(s)</span>` : ''}${sm.fixed ? ` · <span class="ok-t">${sm.fixed} corrigido(s) por releitura</span>` : ''}</p>
    <div class="row">
      ${fin ? `<button id="reopen">Reabrir para edição</button>` : `<button class="pri" id="finish">Finalizar sessão</button>`}
      <button id="rep">Gerar relatório</button>
      ${S.sess.report ? `<a class="btn" target="_blank" href="${esc(S.sess.report)}">Abrir PDF no Drive</a>` : ''}
      ${IS_GAS ? '<button id="folder">Pasta da sessão no Drive</button>' : ''}
      ${sm.amends.length ? `<button id="repAm">Gerar relatório de releituras</button>` : ''}
      ${S.sess.amendReport ? `<a class="btn" target="_blank" href="${esc(S.sess.amendReport)}">PDF das releituras</a>` : ''}
    </div>
  </section>
  ${groups.map(g => `<section class="card"><h3>${esc(g)}</h3><div class="items">
    ${sm.list.filter(i => i.g === g).map(it => {
      const e = evaluateItem(it, mac, S.items[it.id]), st = effStatus(it, mac, S.items[it.id]);
      const grp = groupOf(it.id, sm.list).filter(x => x !== it.id);
      return `<button class="item ${st}" data-it="${it.id}">
        <span class="iid">${it.id}</span><span class="nm">${esc(it.n)}</span>
        <span class="lim">${esc(it.lim)}</span>${S.items[it.id] && itemDate(S.items[it.id]) !== S.sess.date ? `<span class="grpl">feito em ${brDate(itemDate(S.items[it.id]))}</span>` : ''}${grp.length ? `<span class="grpl">feito junto com ${grp.join(', ')}</span>` : ''}
        <span class="st">${pill(st)}${e.metric !== null ? ` <b>${fmt(e.metric)} ${unitOf(it)}</b>` : ''}</span></button>`;
    }).join('')}</div></section>`).join('')}`;
  document.querySelectorAll('[data-it]').forEach(b => b.onclick = () => openItem(b.dataset.it));
  const fb = $('#finish'); if (fb) fb.onclick = async () => {
    if (sm.done < sm.total && !(await ask(`${sm.total - sm.done} item(ns) ainda pendente(s). Finalizar mesmo assim?`, 'Finalizar'))) return;
    Object.assign(S.sess, { status: 'finalizada', ok: sm.ok, fail: sm.fail, done: sm.done, total: sm.total, redo: sm.redo, fixed: sm.fixed });
    await call(API.upsertSession(S.sess)); toast('Sessão finalizada'); render();
  };
  const ro = $('#reopen'); if (ro) ro.onclick = async () => { S.sess.status = 'rascunho'; await call(API.upsertSession(S.sess)); render(); };
  $('#rep').onclick = () => makeReport();
  const ra = $('#repAm'); if (ra) ra.onclick = () => makeReport(true);
  const fo = $('#folder'); if (fo) fo.onclick = async () => { const url = await call(API.sessionFolder(S.sess.id), 'Falha ao abrir a pasta'); window.open(url, '_blank'); };
}


/* -------------------- links de referência e testes citados -------------------- */
const REF_URL = { 'TG-198': 'https://aapm.onlinelibrary.wiley.com/doi/epdf/10.1002/mp.14992', 'PG 8.b': 'https://aapm.onlinelibrary.wiley.com/doi/epdf/10.1002/acm2.14160' };
const linkRefs = html => html.replace(/TG-198|PG 8\.b/g, m => `<a class="reflink" href="${REF_URL[m]}" target="_blank" rel="noopener">${m}</a>`);
/* texto do catálogo -> HTML seguro com links das guidelines e testes citados [[ID|rótulo]] */
const richText = t => linkRefs(esc(t)).replace(/\[\[([A-Z]-[A-Z]{3,4}-\d{2})\|([^\]]+)\]\]/g, (_, id, lb) => `<button type="button" class="xref" data-ref="${id}">${lb}</button>`);
function itemInfoHtml(it) {
  return `<div class="meta"><span><b>Action limit:</b> ${richText(it.lim)}</span><span><b>Referências:</b> ${it.refs.map(richText).join(' · ')}</span>
    ${it.hsl ? `<span><b>Feito no Serviço:</b> ${esc(it.hsl)}</span>` : ''}</div>
    ${(PROC[it.id] || []).length ? `<div class="proc"><div class="ph">Como realizar</div>${PROC[it.id].map(([r, t]) => `<p><span class="pref">${linkRefs(esc(r))}</span> ${richText(t)}</p>`).join('')}</div>` : ''}
    ${it.m.hint ? `<p class="hint">${richText(it.m.hint)}</p>` : ''}${it.obs ? `<p class="hint">Obs.: ${richText(it.obs)}</p>` : ''}`;
}
/* janela flutuante ao passar o mouse (ou tocar) num teste citado */
let popT = null;
function bindXrefs() {
  document.querySelectorAll('.xref').forEach(b => {
    const show = () => {
      clearTimeout(popT); document.querySelectorAll('.xpop').forEach(x => x.remove());
      const it = CATALOG.find(i => i.id === b.dataset.ref); if (!it) return;
      const inSess = S.sess && S.sess.status !== undefined && sessionSummary().list.some(i => i.id === it.id);
      const pop = document.createElement('div'); pop.className = 'xpop';
      pop.innerHTML = `<div><span class="iid">${it.id}</span> <b>${esc(it.n)}</b></div><div class="muted">${FREQ[it.f]} · ${esc(it.lim)}</div>
        <button class="pri" type="button">${inSess ? 'Ir para o teste' : 'Ver página do teste'}</button>`;
      document.body.appendChild(pop);
      const r = b.getBoundingClientRect();
      pop.style.top = (window.scrollY + r.bottom + 6) + 'px';
      pop.style.left = Math.max(8, Math.min(window.scrollX + r.left, window.scrollX + document.documentElement.clientWidth - pop.offsetWidth - 8)) + 'px';
      pop.onmouseenter = () => clearTimeout(popT); pop.onmouseleave = hide;
      pop.querySelector('button').onclick = () => { pop.remove(); goTest(it.id, inSess); };
    };
    const hide = () => { clearTimeout(popT); popT = setTimeout(() => document.querySelectorAll('.xpop').forEach(x => x.remove()), 250); };
    b.onmouseenter = show; b.onfocus = show; b.onmouseleave = hide; b.onclick = e => { e.preventDefault(); show(); };
  });
}
document.addEventListener('click', e => { if (!e.target.closest('.xpop,.xref')) document.querySelectorAll('.xpop').forEach(x => x.remove()); });
async function goTest(id, inSess) {
  if (inSess) {
    if (S.dirty && !(await ask('Há alterações não salvas neste item. Sair mesmo assim?', 'Sair sem salvar'))) return;
    S.dirty = false; return openItem(id);
  }
  S.infoFrom = S.view; S.infoId = id; S.view = 'info'; render();
}
async function vInfo() {
  const it = CATALOG.find(i => i.id === S.infoId);
  const mac = S.sess ? machineOf(S.sess.machine) : S.cfg.machines[0];
  const back = S.infoFrom === 'item' && S.page && S.page.length ? `← Voltar para ${S.page.map(b => b.it.id).join(' + ')}` : '← Voltar';
  $('#main').innerHTML = `<section class="card head"><button class="link" id="iback">${back}</button>
    <h2><span class="iid">${it.id}</span> ${esc(it.n)} <small>· ${FREQ[it.f]}</small></h2>${itemInfoHtml(it)}
    <p class="muted">Este teste pertence ao QA ${FREQ[it.f].toLowerCase()}. Para preenchê-lo, inicie ou abra uma sessão ${FREQ[it.f].toLowerCase()}.</p></section>
    <section class="card"><h3>Histórico deste item — ${esc(mac.name)}</h3><div id="hist"><p class="muted">Carregando…</p></div></section>`;
  $('#iback').onclick = () => { S.view = S.infoFrom || 'home'; render(); };
  bindXrefs();
  const hist = await API.getItemHistory(mac.name, it.id);
  $('#hist').innerHTML = histBlock(it, mac, hist);
}

/* ------------------------------- item ------------------------------ */
/* Uma "página" pode ter vários testes feitos em conjunto (Configurações → Testes em conjunto). */
const clone = o => JSON.parse(JSON.stringify(o));
const groupOf = (id, list) => {
  const g = (S.cfg.groups || []).find(g => g.includes(id));
  if (!g) return [id];
  const ids = list.map(i => i.id).filter(x => g.includes(x));
  return ids.includes(id) ? ids : [id];
};
/* preenche baselines/referências a partir de um registro anterior (ou dos valores padrão) */
function prefillRefs(it, mac, src, d) {
  d = d || {};
  if (it.m.k !== 'grid') return d;
  const refs = fieldsOf(it).filter(f => f.ref);
  d.rows = d.rows || {};
  expandRows(it, mac).forEach(r => {
    const o = d.rows[r.key] || {};
    refs.forEach(f => {
      if (o[f.k] !== undefined && o[f.k] !== '') return;
      const pv = src && src.rows && src.rows[r.key] ? src.rows[r.key][f.k] : undefined;
      if (pv !== undefined && pv !== '') o[f.k] = pv; else if (r.def && r.def[f.k] !== undefined) o[f.k] = r.def[f.k]; else if (f.def !== undefined) o[f.k] = f.def;
    });
    if (Object.keys(o).length) d.rows[r.key] = o;
  });
  return d;
}
/* status considerando releituras */
function effStatus(it, mac, d) {
  const base = evaluateItem(it, mac, d).status;
  if (base !== 'fail' || !d) return base;
  const am = (d.amends || []);
  if (am.length) {
    const st = evaluateItem(it, mac, am[am.length - 1]).status;
    if (st === 'ok') return 'fixed';
    if (st !== 'fail') return 'redo';
  }
  return d.redo ? 'redo' : 'fail';
}

async function openItem(id) {
  const mac = machineOf(S.sess.machine), list = sessionSummary().list;
  const page = [];
  for (const iid of groupOf(id, list)) {
    const it = CATALOG.find(i => i.id === iid);
    const all = await call(API.getItemHistory(S.sess.machine, iid));
    const hist = all.filter(h => h.sid !== S.sess.id);
    let d = clone(S.items[iid] || {});
    if (!S.items[iid]) {
      const last = hist[hist.length - 1];
      d = prefillRefs(it, mac, last && last.data, {});
      d.date = defaultItemDate(); d.physicist = S.sess.physicist;
      if (last && last.data.equip && it.m.k === 'grid') d.equip = last.data.equip;
    }
    page.push({ it, d, hist, dirty: false, am: null, amData: null });
  }
  S.page = page; S.focus = page.length > 1 ? id : null; S.dirty = false; S.view = 'item'; render();
}

/* HTML do formulário de medidas (tabela ou checklist) */
function buildBody(it, mac, d, ro) {
  if (it.m.k === 'check') {
    const list = checksFor(it, d);
    d.checks = d.checks || {};
    return `<table class="tbl chk">${list.map(l => `<tr><td>${esc(l)}</td><td class="tri" data-ck="${esc(l)}">
      ${['OK', 'Falha', 'N/A'].map(o => `<button type="button" class="${d.checks[l] === o ? 'sel ' + (o === 'OK' ? 'ok' : o === 'Falha' ? 'fail' : 'na') : ''}" data-o="${o}" ${ro ? 'disabled' : ''}>${o}</button>`).join('')}
      </td></tr>`).join('')}</table>`;
  }
  const flds = fieldsOf(it), shared = flds.filter(f => f.share), rowF = flds.filter(f => !f.share);
  const rows = rowsFor(it, mac, d); d.rows = d.rows || {}; d.shared = d.shared || {};
  let lastG = null;
  return `${it.m.sign ? `<div class="sign"><b>Convenção de sinal:</b> ${it.m.sign}</div>` : ''}${shared.length ? `<div class="form4">${shared.map(f => {
    if (f.units && !d.shared[f.k + '_u']) d.shared[f.k + '_u'] = d.shared[f.k] !== undefined && d.shared[f.k] !== '' ? 'kPa' : LS.get('qa_punit', 'mmHg');
    return `<label>${esc(f.l)}<span class="uin"><input inputmode="decimal" data-sh="${f.k}" value="${esc(d.shared[f.k])}" ${ro ? 'disabled' : ''}>${f.units ? `<select data-unit="${f.k}" ${ro ? 'disabled' : ''}>${Object.keys(f.units).map(u => `<option ${d.shared[f.k + '_u'] === u ? 'selected' : ''}>${u}</option>`).join('')}</select>` : ''}</span></label>`; }).join('')}</div>` : ''}
    <div class="scroll"><table class="tbl grid">
      <thead><tr><th>${typeof it.m.rows === 'object' && it.m.rows.by ? '' : 'Linha'}</th>${rowF.map(f => `<th>${esc(f.l)}${f.ref ? ' <small title="Pré-preenchido com o último registro">↺</small>' : ''}</th>`).join('')}
      <th>Resultado</th><th>Tol.</th><th></th><th>N/A</th></tr></thead><tbody>
      ${rows.map(r => {
        const v = d.rows[r.key] || {};
        const gh = r.group && r.group !== lastG ? (lastG = r.group, `<tr class="grp"><td colspan="${rowF.length + 5}">${esc(r.group)}</td></tr>`) : '';
        return gh + `<tr data-rk="${esc(r.key)}" class="${v.na ? 'na' : ''}"><th>${esc(r.label)}</th>
          ${rowF.map(f => `<td><input ${f.text ? '' : 'inputmode="decimal"'} data-f="${f.k}" value="${esc(v[f.k])}" ${ro ? 'disabled' : ''} class="${f.ref ? 'ref' : ''}"></td>`).join('')}
          <td class="res"></td><td class="tol">${r.tol === null || r.tol === undefined ? (it.m.calc === 'psqa' ? '' : 'NA') : '±' + fmt(r.tol, r.tol % 1 ? 1 : 0) + ' ' + unitOf(it)}</td><td class="pf"></td>
          <td><input type="checkbox" data-na ${v.na ? 'checked' : ''} ${ro ? 'disabled' : ''}></td></tr>`;
      }).join('')}</tbody></table></div>`;
}

/* liga os eventos do formulário dentro de "root"; devolve a função que atualiza os resultados */
function bindBody(root, it, mac, d, o) {
  const upd = () => {
    const ev = evaluateItem(it, mac, d);
    if (o.sum) o.sum.innerHTML = `${pill(ev.status)}${ev.metric !== null ? ` <span>Maior desvio: <b>${fmt(ev.metric)} ${unitOf(it)}</b></span>` : ''}`;
    if (o.actW) o.actW.style.display = ev.status === 'fail' || d.act ? '' : 'none';
    if (o.onEval) o.onEval(ev);
    if (it.m.k === 'grid') ev.rows.forEach(r => {
      const tr = root.querySelector(`tr[data-rk="${CSS.escape(r.key)}"]`); if (!tr) return;
      tr.querySelector('.res').innerHTML = r.na ? '—' : r.v === null || r.v === undefined ? `<small>${esc(r.info || '')}</small>` : `<b>${fmt(r.v)}</b> ${unitOf(it)}${r.info ? `<br><small>${esc(r.info)}</small>` : ''}`;
      tr.querySelector('.pf').innerHTML = r.pass === true ? '<span class="dot ok">✓</span>' : r.pass === false ? '<span class="dot fail">✗</span>' : '';
      tr.classList.toggle('bad', r.pass === false);
    });
  };
  const mark = () => { o.onDirty(); upd(); };
  root.querySelectorAll('input[data-f]').forEach(inp => {
    inp.oninput = () => { const k = inp.closest('tr').dataset.rk; (d.rows[k] = d.rows[k] || {})[inp.dataset.f] = inp.value.replace(',', '.'); mark(); };
    inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); const all = [...root.querySelectorAll('input[data-f]:not([disabled])')]; const n = all[all.indexOf(inp) + 1]; if (n) n.focus(); } };
  });
  root.querySelectorAll('select[data-unit]').forEach(sel => sel.onchange = () => {
    const k = sel.dataset.unit, from = d.shared[k + '_u'] || 'kPa', to = sel.value, inp = root.querySelector(`input[data-sh="${k}"]`);
    if (num(d.shared[k]) !== null) { d.shared[k] = String(+(d.shared[k] * P_UNITS[from] / P_UNITS[to]).toFixed(P_DEC[to])); inp.value = d.shared[k]; }
    d.shared[k + '_u'] = to; LS.set('qa_punit', to); mark();
  });
  root.querySelectorAll('input[data-sh]').forEach(inp => inp.oninput = () => { d.shared[inp.dataset.sh] = inp.value.replace(',', '.'); mark(); });
  root.querySelectorAll('input[data-na]').forEach(cb => cb.onchange = () => { const tr = cb.closest('tr'), k = tr.dataset.rk; (d.rows[k] = d.rows[k] || {}).na = cb.checked; tr.classList.toggle('na', cb.checked); mark(); });
  root.querySelectorAll('[data-ck]').forEach(td => td.querySelectorAll('button').forEach(b => b.onclick = () => {
    const k = td.dataset.ck; d.checks[k] = d.checks[k] === b.dataset.o ? '' : b.dataset.o;
    td.querySelectorAll('button').forEach(x => { const on = d.checks[k] === x.dataset.o; x.className = on ? 'sel ' + (x.dataset.o === 'OK' ? 'ok' : x.dataset.o === 'Falha' ? 'fail' : 'na') : ''; });
    mark();
  }));
  upd();
  return upd;
}

/* ------------------- data e físicos de cada teste ------------------- */
/* a sessão pode durar vários dias: cada teste guarda a própria data e os próprios físicos */
const itemDate = d => (d && d.date) || S.sess.date;
const itemFis = d => (d && d.physicist) || S.sess.physicist;
const defaultItemDate = () => today() >= S.sess.date ? today() : S.sess.date;
function sessionPeople() {
  const set = new Set(splitFis(S.sess.physicist));
  Object.values(S.items).forEach(d => { splitFis(itemFis(d)).forEach(n => set.add(n)); (d.amends || []).forEach(a => splitFis(a.physicist).forEach(n => set.add(n))); });
  return [...set];
}
function sessionPeriod() {
  const ds = [S.sess.date, ...Object.values(S.items).filter(d => d && d.savedAt).map(itemDate)].sort();
  return ds[0] === ds[ds.length - 1] ? brDate(ds[0]) : `${brDate(ds[0])} a ${brDate(ds[ds.length - 1])}`;
}

/* --------------------------- evidências (Drive) --------------------------- */
const filesHtml = files => (files || []).map((f, i) => `<span class="chip file"><a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.name)}</a><button type="button" data-fx="${i}" title="Tirar da lista (o arquivo continua no Drive)">×</button></span>`).join('');
function evidHtml(files, linkHtml) {
  return `<div class="evid"><span class="lbl">Evidências</span>
    <div class="files">${filesHtml(files) || '<small class="muted">Nenhum arquivo anexado.</small>'}</div>
    ${IS_GAS ? '<label class="btn up">Anexar arquivo(s)<input type="file" multiple hidden data-up></label> <small class="muted">Vão para a pasta desta sessão no Drive.</small>' : '<small class="muted">O envio de arquivos funciona na versão Google: eles vão para a pasta da sessão no Drive. No modo local, use o link.</small>'}
    ${linkHtml}</div>`;
}
async function uploadFiles(list, itemId, tag) {
  const out = [];
  for (const f of list) {
    if (f.size > 20 * 1024 * 1024) { toast(`${f.name}: arquivo maior que 20 MB`, true); continue; }
    const b64 = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.onerror = rej; r.readAsDataURL(f); });
    out.push(await call(API.uploadEvidence(S.sess.id, itemId, tag || '', f.name, f.type || 'application/octet-stream', b64), 'Falha no envio de ' + f.name));
  }
  return out;
}
/* liga anexar/remover arquivos de "box" à lista target.files; after() é chamado depois de cada mudança */
function bindEvid(box, target, itemId, tag, after) {
  if (!box) return;
  const up = box.querySelector('[data-up]');
  if (up) up.onchange = async () => {
    const got = await uploadFiles([...up.files], itemId, typeof tag === 'function' ? tag() : tag);
    if (got.length) { target.files = (target.files || []).concat(got); toast(got.length + ' arquivo(s) enviado(s)'); await after(); }
  };
  box.querySelectorAll('[data-fx]').forEach(x => x.onclick = async () => { target.files.splice(+x.dataset.fx, 1); await after(); });
}

function amendCardHtml(b, mac) {
  const it = b.it, d = b.d, am = d.amends || [];
  const saved = S.items[it.id];
  if (!(saved && evaluateItem(it, mac, saved).status === 'fail') && !am.length) return '';
  const list = am.length ? `<table class="tbl"><tr><th>#</th><th>Data</th><th>Físico(s)</th><th>Resultado</th><th></th></tr>
    ${am.map((a, i) => { const ev = evaluateItem(it, mac, a); return `<tr><td>${i + 1}</td><td>${brDate(a.date)}</td><td>${fisChips(a.physicist)}</td>
      <td>${pill(ev.status)}${ev.metric !== null ? ` <b>${fmt(ev.metric)} ${unitOf(it)}</b>` : ''}</td><td><button type="button" data-act="amedit" data-i="${i}">Abrir</button></td></tr>`; }).join('')}</table>` : '<p class="muted">Nenhuma releitura registrada ainda.</p>';
  let ed = '';
  if (b.am !== null) {
    const a = b.amData;
    ed = `<div class="amed"><h4>${b.am < am.length ? `Releitura ${b.am + 1}` : 'Nova releitura'}</h4>
      <div class="form4"><label>Data da releitura<input type="date" data-amk="date" value="${esc(a.date)}"></label>
      <div class="fisw"><span class="lbl">Físico(s) da releitura</span><div class="chips amfis"></div></div></div>
      ${a.only ? `<p class="muted">Mostrando só ${a.only.length === 1 ? 'a linha reprovada' : 'as ' + a.only.length + ' linhas reprovadas'} na medida original. <button type="button" class="link" data-act="amall">Mostrar todas as linhas</button></p>` : ''}
      <div class="ambody">${buildBody(it, mac, a, false)}</div>
      ${it.m.k === 'grid' ? `<label>Equipamento<input data-amk="equip" value="${esc(a.equip)}"></label>` : ''}
      ${evidHtml(a.files, `<label>Link externo (opcional)<input data-amk="link" value="${esc(a.link)}"></label>`)}
      <label>Observações<textarea rows="2" data-amk="obs">${esc(a.obs)}</textarea></label>
      <label class="amActW">Ação tomada (obrigatória se a releitura também for reprovada)<textarea rows="2" data-amk="act">${esc(a.act)}</textarea></label>
      <div class="amsum"></div>
      <div class="row"><button type="button" class="pri" data-act="amsave">Salvar releitura</button><button type="button" data-act="amcancel">Cancelar</button>
      ${b.am < am.length ? '<button type="button" class="danger" data-act="amdel">Excluir releitura</button>' : ''}</div></div>`;
  }
  return `<section class="card amend"><h3>Releituras (remedição dos itens reprovados)</h3>
    <p class="muted">Registre aqui a nova medida feita após a correção. O resultado original continua no histórico; o relatório de releituras traz só estas medidas.</p>
    ${list}${b.am === null ? '<button type="button" class="pri" data-act="amnew">+ Nova releitura</button>' : ed}</section>`;
}

function vItem() {
  if (!S.page || !S.page.length) return nav('session');
  const mac = machineOf(S.sess.machine), ro = S.sess.status === 'finalizada', sm = sessionSummary(), P = S.page;
  const maxIdx = Math.max(...P.map(b => sm.list.findIndex(x => x.id === b.it.id)));
  const nextIt = sm.list.slice(maxIdx + 1).find(x => !P.some(b => b.it.id === x.id));
  const posCls = id => { const st = S.items[id] ? effStatus(CATALOG.find(i => i.id === id), mac, S.items[id]) : 'empty'; return st === 'ok' || st === 'fixed' ? 'ok' : st === 'fail' || st === 'redo' ? 'fail' : ''; };
  $('#main').innerHTML = `<div class="pagehead"><button class="link" id="back">← ${FREQ[S.sess.freq]} · ${esc(S.sess.machine)}</button>
    ${P.length > 1 ? `<span class="muted">${P.length} testes feitos em conjunto: ${P.map(b => `<a href="#blk-${b.it.id}">${b.it.id}</a>`).join(' + ')}</span>` : ''}</div>` +
  P.map((b, i) => {
    const it = b.it, d = b.d, last = i === P.length - 1, idx = sm.list.findIndex(x => x.id === it.id);
    return `<div class="blk" data-b="${i}" id="blk-${it.id}">
    <section class="card head">
      <h2><span class="iid">${it.id}</span> ${esc(it.n)}<span class="pos ${posCls(it.id)}" title="Posição do teste nesta sessão">${idx + 1} de ${sm.list.length}</span></h2>
      ${itemInfoHtml(it)}
      <div class="sum"></div>
    </section>
    <section class="card mb">
      <div class="who">
        <label>Data do teste<input type="date" class="itDate" value="${esc(itemDate(d))}" ${ro ? 'disabled' : ''}></label>
        <div class="fisw"><span class="lbl">Físico(s) responsável(is) por este teste</span>${ro ? `<div class="chips ro">${fisChips(itemFis(d))}</div>` : '<div class="chips itFis"></div>'}</div>
      </div>
      <label class="inl"><input type="checkbox" class="itNA" ${d.na ? 'checked' : ''} ${ro ? 'disabled' : ''}> Item não realizado / não aplicável nesta sessão</label>
      ${buildBody(it, mac, d, ro)}
    </section>
    <section class="card notes">
      <div class="form2">
        ${it.m.k === 'grid' ? `<label>Equipamento (câmara, eletrômetro, fantoma)<input data-k="equip" value="${esc(d.equip)}" ${ro ? 'disabled' : ''}></label>` : ''}
      </div>
      ${evidHtml(d.files, `<label>Link externo (opcional)<input data-k="link" value="${esc(d.link)}" ${ro ? 'disabled' : ''}></label>`)}
      <label>Observações<textarea data-k="obs" rows="2" ${ro ? 'disabled' : ''}>${esc(d.obs)}</textarea></label>
      <label class="actW">Ação tomada (obrigatória se reprovado)<textarea data-k="act" rows="2" ${ro ? 'disabled' : ''}>${esc(d.act)}</textarea></label>
      <label class="inl redoW"><input type="checkbox" data-k="redo" ${d.redo ? 'checked' : ''}> <b>Esta medida será refeita</b> (releitura pendente; registre a nova medida depois, pela sessão)</label>
      <div class="row">
        ${ro ? '<span class="muted">Sessão finalizada: reabra para editar o resultado original. Releituras podem ser registradas abaixo.</span>' :
          `<button type="button" class="pri" data-act="save">Salvar</button>${last ? (nextIt ? '<button type="button" data-act="next">Salvar e próximo →</button>' : '<button type="button" data-act="back">Salvar e voltar ao resumo da sessão</button>') : ''}`}
        ${b.hist.length && it.m.k === 'grid' && !ro ? '<button type="button" data-act="copy">Copiar valores da última sessão</button>' : ''}
      </div>
    </section>
    ${amendCardHtml(b, mac)}
    <section class="card"><h3>Histórico deste item — ${esc(S.sess.machine)}</h3><div class="hist"></div></section>
    </div>`;
  }).join('');

  $('#back').onclick = () => nav('session');
  const setDirty = b => { b.dirty = true; S.dirty = true; };
  P.forEach((b, i) => {
    const it = b.it, d = b.d, root = document.querySelector(`.blk[data-b="${i}"]`);
    const redoW = root.querySelector('.redoW');
    bindBody(root.querySelector('.mb'), it, mac, d, {
      sum: root.querySelector('.sum'), actW: root.querySelector('.actW'), onDirty: () => setDirty(b),
      onEval: ev => { redoW.style.display = ev.status === 'fail' || d.redo ? '' : 'none'; }
    });
    root.querySelector('.itNA').onchange = e => { d.na = e.target.checked; setDirty(b); vItemKeep(); };
    root.querySelector('.itDate').onchange = e => { d.date = e.target.value; setDirty(b); };
    const fb = root.querySelector('.itFis');
    if (fb) chipInput(fb, splitFis(itemFis(d)), names => { d.physicist = names.join('; '); setDirty(b); });
    root.querySelectorAll('.notes [data-k]').forEach(el => {
      if (el.dataset.k === 'redo') el.onchange = async () => {
        d.redo = el.checked;
        if (S.items[it.id]) { S.items[it.id].redo = d.redo; await persist(b, mac, true); vItemKeep(); } else setDirty(b);
      };
      else el.oninput = () => { d[el.dataset.k] = el.value; setDirty(b); };
    });
    root.querySelectorAll('.notes [data-act]').forEach(btn => btn.onclick = async () => {
      const a = btn.dataset.act;
      if (a === 'copy') {
        const last = b.hist[b.hist.length - 1]; if (!last) return;
        const keep = { amends: d.amends };
        b.d = { ...clone(last.data), obs: '', act: '', link: '', redo: false, ...keep }; delete b.d.amends; if (keep.amends) b.d.amends = keep.amends;
        setDirty(b); return vItemKeep();
      }
      if (a === 'save') { if (await saveBlock(b, mac)) vItemKeep(); return; }
      for (const x of P) if (x.dirty || !S.items[x.it.id]) { if (!(await saveBlock(x, mac))) return; }
      if (a === 'next') openItem(nextIt.id); else { S.view = 'session'; render(); }
    });
    bindEvid(root.querySelector('.notes .evid'), d, it.id, '', async () => {
      if (S.items[it.id]) { S.items[it.id].files = d.files; await persist(b, mac, true); } else setDirty(b);
      vItemKeep();
    });
    bindAmend(root, b, mac);
    const hist = [...b.hist, { sid: S.sess.id, date: itemDate(d), data: d, cur: true }];
    root.querySelector('.hist').innerHTML = histBlock(it, mac, hist);
  });
  bindXrefs();
  if (S.focus) { const el = document.getElementById('blk-' + S.focus); S.focus = null; if (el) setTimeout(() => el.scrollIntoView({ block: 'start' }), 0); }
}
function vItemKeep() { const y = window.scrollY; vItem(); window.scrollTo(0, y); }

async function persist(b, mac, quiet) {
  b.d.savedAt = new Date().toISOString();
  await call(API.saveItem(S.sess.id, b.it.id, b.d, flattenItem(S.sess, b.it, mac, b.d)), 'Falha ao salvar');
  S.items[b.it.id] = clone(b.d); b.dirty = false; S.dirty = S.page.some(x => x.dirty);
  const sm = sessionSummary();
  Object.assign(S.sess, { ok: sm.ok, fail: sm.fail, done: sm.done, total: sm.total, redo: sm.redo, fixed: sm.fixed });
  await call(API.upsertSession(S.sess));
  if (!quiet) toast('Salvo');
}
async function saveBlock(b, mac) {
  b.d.date = itemDate(b.d); b.d.physicist = itemFis(b.d);
  if (!splitFis(b.d.physicist).length) { toast(`${b.it.id}: informe o físico responsável pelo teste`, true); return false; }
  const ev = evaluateItem(b.it, mac, b.d);
  if (ev.status === 'fail' && !(b.d.act || '').trim()) {
    toast(`${b.it.id}: descreva a ação tomada para o item reprovado`, true);
    const el = document.querySelector(`#blk-${b.it.id} [data-k="act"]`); if (el) el.focus(); return false;
  }
  if (ev.status !== 'fail' && !(b.d.amends || []).length) b.d.redo = false;
  await persist(b, mac);
  return true;
}

function bindAmend(root, b, mac) {
  const card = root.querySelector('.amend'); if (!card) return;
  const it = b.it;
  card.querySelectorAll('[data-act]').forEach(btn => btn.onclick = async () => {
    const a = btn.dataset.act;
    if (a === 'amnew') {
      const lf = LS.get('qa_lastfis', []);
      b.am = (b.d.amends || []).length;
      b.amData = prefillRefs(it, mac, b.d, { date: today(), physicist: (Array.isArray(lf) ? lf : splitFis(lf)).join('; '), equip: b.d.equip || '' });
      // por padrão, remede só o que reprovou na medida original
      const orig = evaluateItem(it, mac, b.d);
      const failed = orig.rows.filter(r => r.pass === false).map(r => r.key);
      if (failed.length && failed.length < orig.rows.length) b.amData.only = failed;
      if (b.d.shared) b.amData.shared = Object.fromEntries(Object.entries(b.d.shared).filter(([k]) => k.endsWith('_u')));
      return vItemKeep();
    }
    if (a === 'amedit') { b.am = +btn.dataset.i; b.amData = clone(b.d.amends[b.am]); return vItemKeep(); }
    if (a === 'amall') { delete b.amData.only; return vItemKeep(); }
    if (a === 'amcancel') { b.am = null; b.amData = null; return vItemKeep(); }
    if (a === 'amdel') {
      if (!(await ask(`Excluir a releitura ${b.am + 1} deste teste?`, 'Excluir'))) return;
      b.d.amends.splice(b.am, 1); b.am = null; b.amData = null;
      await persist(b, mac); return vItemKeep();
    }
    if (a === 'amsave') {
      const ad = b.amData;
      ad.physicist = b.amGetFis().join('; ');
      if (!ad.date) return toast('Informe a data da releitura', true);
      if (!ad.physicist) return toast('Informe o físico da releitura', true);
      const ev = evaluateItem(it, mac, ad);
      if (ev.status === 'empty') return toast('Preencha a nova medida antes de salvar', true);
      if (ev.status === 'fail' && !(ad.act || '').trim()) { toast('A releitura também foi reprovada: descreva a ação tomada', true); card.querySelector('[data-amk="act"]').focus(); return; }
      ad.savedAt = new Date().toISOString();
      b.d.amends = b.d.amends || []; b.d.amends[b.am] = clone(ad);
      if (S.items[it.id]) S.items[it.id].amends = b.d.amends;
      b.am = null; b.amData = null;
      const wasDirty = b.dirty;
      // em sessão finalizada, só a releitura muda; em rascunho, salva o item inteiro
      if (S.sess.status === 'finalizada' || !wasDirty) { const keep = b.d; b.d = Object.assign(clone(S.items[it.id] || keep), { amends: keep.amends, redo: keep.redo }); }
      await persist(b, mac); toast('Releitura salva'); return vItemKeep();
    }
  });
  const ed = card.querySelector('.amed'); if (!ed) return;
  const ad = b.amData;
  b.amGetFis = chipInput(ed.querySelector('.amfis'), splitFis(ad.physicist));
  ed.querySelectorAll('[data-amk]').forEach(el => el.oninput = () => { ad[el.dataset.amk] = el.value; });
  bindEvid(ed.querySelector('.evid'), ad, it.id, () => 'Releitura ' + (b.am + 1), async () => { S.dirty = true; vItemKeep(); });
  bindBody(ed.querySelector('.ambody'), it, mac, ad, {
    sum: ed.querySelector('.amsum'), actW: ed.querySelector('.amActW'), onDirty: () => { S.dirty = true; }
  });
}

/* ------------------------ gráficos de tendência ------------------------ */
const PAL = ['#2563eb', '#dc2626', '#059669', '#d97706', '#7c3aed', '#0891b2', '#db2777', '#65a30d', '#475569', '#ea580c'];
function lineChart(series, tol, unit) {
  const W = 760, H = 260, L = 46, R = 12, T = 12, B = 36;
  const xs = [...new Set(series.flatMap(s => s.pts.map(p => p.x)))].sort();
  if (!xs.length) return '<p class="muted">Sem dados ainda.</p>';
  let ys = series.flatMap(s => s.pts.map(p => p.y)); if (tol) ys = ys.concat([tol * 1.2, -tol * 1.2]);
  let y0 = Math.min(...ys), y1 = Math.max(...ys); if (y0 === y1) { y0 -= 1; y1 += 1; }
  const X = x => L + (xs.length === 1 ? (W - L - R) / 2 : xs.indexOf(x) * (W - L - R) / (xs.length - 1));
  const Y = y => T + (y1 - y) * (H - T - B) / (y1 - y0);
  const ticks = 5, tv = [...Array(ticks + 1)].map((_, i) => y0 + i * (y1 - y0) / ticks);
  let g = tv.map(v => `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" class="gl"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end">${fmt(v, 1)}</text>`).join('');
  if (tol) g += `<rect x="${L}" width="${W - L - R}" y="${Y(tol)}" height="${Y(-tol) - Y(tol)}" class="band"/><line x1="${L}" x2="${W - R}" y1="${Y(tol)}" y2="${Y(tol)}" class="tl"/><line x1="${L}" x2="${W - R}" y1="${Y(-tol)}" y2="${Y(-tol)}" class="tl"/>`;
  const step = Math.ceil(xs.length / 8);
  g += xs.map((x, i) => i % step ? '' : `<text x="${X(x)}" y="${H - 14}" text-anchor="middle">${brDate(x).slice(0, 5)}/${x.slice(2, 4)}</text>`).join('');
  g += series.map((s, i) => `<polyline fill="none" stroke="${PAL[i % PAL.length]}" stroke-width="2" points="${s.pts.map(p => X(p.x) + ',' + Y(p.y)).join(' ')}"/>` +
    s.pts.map(p => `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="3.5" fill="${PAL[i % PAL.length]}"><title>${esc(s.name)} · ${brDate(p.x)}: ${fmt(p.y)} ${unit}</title></circle>`).join('')).join('');
  const leg = series.map((s, i) => `<span><i style="background:${PAL[i % PAL.length]}"></i>${esc(s.name)}</span>`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" class="chart">${g}</svg><div class="legend">${leg}</div>`;
}
const hDate = h => (h.data && h.data.date) || h.date;
function histSeries(it, mac, hist) {
  const map = {};
  hist.forEach(h => {
    [{ date: hDate(h), data: h.data }, ...((h.data && h.data.amends) || []).map(a => ({ date: a.date, data: a }))].forEach(p => {
      evaluateItem(it, mac, p.data).rows.forEach(r => { if (r.v !== null && r.v !== undefined && !r.na) (map[r.key] = map[r.key] || []).push({ x: p.date, y: r.v }); });
    });
  });
  Object.values(map).forEach(pts => pts.sort((a, b) => a.x < b.x ? -1 : 1));
  return Object.entries(map).map(([name, pts]) => ({ name, pts }));
}
function histBlock(it, mac, hist) {
  if (it.m.k === 'check') {
    const ent = hist.flatMap(h => [{ date: hDate(h), data: h.data, cur: h.cur }, ...((h.data && h.data.amends) || []).map(a => ({ date: a.date, data: a, am: 1 }))]).sort((a, b) => a.date < b.date ? -1 : 1);
    return ent.length ? `<table class="tbl">${ent.slice(-15).reverse().map(h => `<tr><td>${brDate(h.date)}${h.cur ? ' (atual)' : ''}${h.am ? ' (releitura)' : ''}</td><td>${pill(evaluateItem(it, mac, h.data).status)}</td><td>${esc(h.data.obs || '')}</td></tr>`).join('')}</table>` : '<p class="muted">Sem registros.</p>';
  }
  const series = histSeries(it, mac, hist);
  const tols = expandRows(it, mac).map(r => r.tol).filter(t => t !== null && t !== undefined);
  const tol = it.m.calc === 'psqa' ? null : (tols.length && tols.every(t => t === tols[0]) ? tols[0] : null);
  return lineChart(series, tol, unitOf(it));
}

/* ----------------------------- histórico ----------------------------- */
async function vHist() {
  const all = (await call(API.listSessions())).sort((a, b) => a.date < b.date ? 1 : -1);
  const fm = LS.get('qa_hf', { m: '', f: '' });
  const list = all.filter(s => (!fm.m || s.machine === fm.m) && (!fm.f || s.freq === fm.f));
  $('#main').innerHTML = `<section class="card"><h2>Histórico de sessões</h2>
    <div class="form4"><label>Máquina<select id="hm"><option value="">Todas</option>${S.cfg.machines.map(m => `<option ${fm.m === m.name ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</select></label>
    <label>Frequência<select id="hf"><option value="">Todas</option>${Object.entries(FREQ).map(([k, v]) => `<option value="${k}" ${fm.f === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label></div>
    <div class="scroll"><table class="tbl"><tr><th>Data</th><th>Máquina</th><th>Freq.</th><th>Físico</th><th>Status</th><th>Itens</th><th>Aprov.</th><th>Reprov.</th><th></th></tr>
    ${list.map(s => `<tr><td>${brDate(s.date)}</td><td>${esc(s.machine)}</td><td>${FREQ[s.freq]}</td><td>${fisChips(s.physicist)}</td>
      <td>${s.status === 'finalizada' ? 'Finalizada' : 'Rascunho'}</td><td>${s.done || 0}/${s.total || 0}</td><td class="ok-t">${s.ok || 0}</td><td class="fail-t">${s.fail || 0}</td>
      <td class="row"><button data-open="${s.id}">Abrir</button>${s.report ? `<a class="btn" target="_blank" href="${esc(s.report)}">PDF</a>` : ''}<button class="danger" data-del="${s.id}">Excluir</button></td></tr>`).join('') || '<tr><td colspan="9" class="muted">Nenhuma sessão.</td></tr>'}
    </table></div></section>`;
  $('#hm').onchange = $('#hf').onchange = () => { LS.set('qa_hf', { m: $('#hm').value, f: $('#hf').value }); vHist(); };
  document.querySelectorAll('[data-open]').forEach(b => b.onclick = () => openSession(b.dataset.open));
  document.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
    if (!(await ask('Excluir definitivamente esta sessão e todos os seus resultados?', 'Excluir'))) return;
    await call(API.deleteSession(b.dataset.del)); toast('Sessão excluída'); vHist();
  });
}

/* ----------------------------- tendências ----------------------------- */
async function vTrend() {
  const st = LS.get('qa_tr', { m: S.cfg.machines[0].name, it: 'M-DOS-01' });
  const mac = machineOf(st.m), it = CATALOG.find(i => i.id === st.it) || CATALOG[0];
  const hist = await call(API.getItemHistory(mac.name, it.id));
  const opts = Object.entries(FREQ).map(([f, fn]) => `<optgroup label="${fn}">${CATALOG.filter(i => i.f === f && i.m.k === 'grid').map(i => `<option value="${i.id}" ${i.id === it.id ? 'selected' : ''}>${i.id} — ${esc(i.n)}</option>`).join('')}</optgroup>`).join('');
  const series = histSeries(it, mac, hist);
  $('#main').innerHTML = `<section class="card"><h2>Tendências</h2>
    <div class="form2"><label>Máquina<select id="tm">${S.cfg.machines.map(m => `<option ${m.name === mac.name ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</select></label>
    <label>Teste<select id="ti">${opts}</select></label></div>
    <p class="muted">Action limit: ${esc(it.lim)} · ${hist.length} registro(s)</p>
    ${histBlock(it, mac, hist)}</section>
    <section class="card"><h3>Valores</h3><div class="scroll"><table class="tbl"><tr><th>Linha</th>${hist.map(h => `<th>${brDate(hDate(h))}</th>`).join('')}</tr>
    ${series.map(s => `<tr><th>${esc(s.name)}</th>${hist.map(h => { const p = s.pts.find(q => q.x === hDate(h)); return `<td>${p ? fmt(p.y) : ''}</td>`; }).join('')}</tr>`).join('')}</table></div></section>`;
  $('#tm').onchange = $('#ti').onchange = () => { LS.set('qa_tr', { m: $('#tm').value, it: $('#ti').value }); vTrend(); };
}

/* ---------------------------- configurações ---------------------------- */
function vCfg() {
  const c = JSON.parse(JSON.stringify(S.cfg));
  const macRow = (m, i) => `<tr data-mi="${i}"><td><input data-k="name" value="${esc(m.name)}"></td><td><input data-k="model" value="${esc(m.model)}"></td>
    <td><select data-k="cls">${CLASSES.map((x, j) => `<option value="${j}" ${+m.cls === j ? 'selected' : ''}>${x}</option>`).join('')}</select></td>
    <td><input data-k="photons" value="${esc(m.photons.join(', '))}"></td><td><input data-k="electrons" value="${esc(m.electrons.join(', '))}"></td>
    <td class="caps">${CAPS.map(cp => `<label class="inl"><input type="checkbox" data-cap="${cp.k}" ${capsOf(m)[cp.k] ? 'checked' : ''}> ${cp.l}</label>`).join('')}</td>
    <td><button class="danger" data-rm="${i}">✕</button></td></tr>`;
  $('#main').innerHTML = `<section class="card"><h2>Configurações</h2>
    <label>Instituição / serviço<input id="cInst" value="${esc(c.inst)}"></label>
    <label>Físicos (um por linha)<textarea id="cFis" rows="3">${esc(c.physicists.join('\n'))}</textarea></label></section>
    <section class="card"><h3>Máquinas</h3><p class="muted">A classe define as tolerâncias escalonadas do TG-198: <b>nIMRT (3D)</b> = só campos estáticos/3D; <b>IMRT / VMAT</b> = IMRT ou VMAT sem SRS/SBRT; <b>SRS / SBRT</b> = trata estereotaxia. Energias separadas por vírgula. Os recursos desmarcados escondem os testes correspondentes nas sessões da máquina; os testes de elétrons somem se a lista de elétrons estiver vazia.</p>
    <div class="scroll"><table class="tbl" id="macs"><tr><th>Nome</th><th>Modelo</th><th>Classe</th><th>Fótons</th><th>Elétrons</th><th>Recursos</th><th></th></tr>${c.machines.map(macRow).join('')}</table></div>
    <button id="addM">+ Máquina</button></section>
    <section class="card"><h3>Itens aplicáveis no serviço</h3><p class="muted">Desmarque o que não se aplica. Valor inicial veio da coluna "Aplicável?" da planilha.</p>
    ${Object.entries(FREQ).map(([f, fn]) => `<details><summary>${fn} (${CATALOG.filter(i => i.f === f).length})</summary>
      ${CATALOG.filter(i => i.f === f).map(i => `<label class="inl"><input type="checkbox" data-ap="${i.id}" ${(c.ap[i.id] ?? (i.req ? true : i.ap)) ? 'checked' : ''}> <span class="iid">${i.id}</span> ${esc(i.n)}${i.req ? ` <small class="muted">(depende do recurso: ${i.req.map(r => r === 'ele' ? 'elétrons' : CAPS.find(x => x.k === r).l).join(' ou ')})</small>` : ''}</label>`).join('')}</details>`).join('')}
    </section>
    <section class="card"><h3>Testes feitos em conjunto</h3><p class="muted">Testes do mesmo grupo abrem na mesma página (ex.: output mensal + câmara monitora de backup, medidos na mesma montagem). Cada teste tem seu botão Salvar; "Salvar e próximo" fica só no último teste da página e salva todos.</p>
    <div id="grps"></div><button id="addG">+ Grupo</button></section>
    <section class="card row"><button class="pri" id="cSave">Salvar configurações</button>
    ${IS_GAS ? '' : '<button id="exp">Exportar backup (JSON)</button><label class="btn">Importar backup<input type="file" id="imp" accept=".json" hidden></label>'}</section>`;
  const groups = clone(c.groups || []);
  const drawGroups = () => {
    const used = new Set(groups.flat());
    $('#grps').innerHTML = groups.map((g, gi) => {
      const f = g.length ? CATALOG.find(i => i.id === g[0]).f : null;
      const opts = Object.entries(FREQ).filter(([k]) => !f || k === f).map(([k, fn]) => `<optgroup label="${fn}">${CATALOG.filter(i => i.f === k && !used.has(i.id)).map(i => `<option value="${i.id}">${i.id} — ${esc(i.n)}</option>`).join('')}</optgroup>`).join('');
      return `<div class="grprow" data-gi="${gi}"><span class="glabel">Grupo ${gi + 1}${f ? ' · ' + FREQ[f] : ''}</span>
        ${g.map(id => `<span class="chip" title="${esc(CATALOG.find(i => i.id === id).n)}">${id}<button type="button" data-gx="${id}" title="Remover">×</button></span>`).join('')}
        <select data-gadd><option value="">+ adicionar teste…</option>${opts}</select>
        <button type="button" class="danger" data-grm>Remover grupo</button>${g.length < 2 ? '<small class="muted">(precisa de ao menos 2 testes)</small>' : ''}</div>`;
    }).join('') || '<p class="muted">Nenhum grupo.</p>';
    $('#grps').querySelectorAll('.grprow').forEach(row => {
      const g = groups[+row.dataset.gi];
      row.querySelector('[data-gadd]').onchange = e => { if (e.target.value) { g.push(e.target.value); drawGroups(); } };
      row.querySelector('[data-grm]').onclick = () => { groups.splice(+row.dataset.gi, 1); drawGroups(); };
      row.querySelectorAll('[data-gx]').forEach(b => b.onclick = () => { g.splice(g.indexOf(b.dataset.gx), 1); drawGroups(); });
    });
  };
  drawGroups();
  $('#addG').onclick = () => { groups.push([]); drawGroups(); };
  $('#addM').onclick = () => { $('#macs').insertAdjacentHTML('beforeend', macRow({ name: 'Nova máquina', model: '', cls: 1, photons: ['6X'], electrons: [] }, Date.now())); };
  $('#macs').onclick = e => { if (e.target.dataset.rm !== undefined) e.target.closest('tr').remove(); };
  $('#macs').onchange = e => { if (e.target.dataset.k === 'cls') { const mod = e.target.closest('tr').querySelector('[data-cap="mod"]'); if (+e.target.value === 0) mod.checked = false; else mod.checked = true; } };
  $('#cSave').onclick = async () => {
    const machines = [...document.querySelectorAll('#macs tr[data-mi]')].map(tr => {
      const g = k => tr.querySelector(`[data-k="${k}"]`).value;
      const sp = v => v.split(',').map(x => x.trim()).filter(Boolean);
      const caps = {}; tr.querySelectorAll('[data-cap]').forEach(cb => caps[cb.dataset.cap] = cb.checked);
      return { name: g('name').trim(), model: g('model'), cls: +g('cls'), photons: sp(g('photons')), electrons: sp(g('electrons')), caps };
    }).filter(m => m.name);
    if (!machines.length) return toast('Cadastre ao menos uma máquina', true);
    const ap = {}; document.querySelectorAll('[data-ap]').forEach(cb => { const it = CATALOG.find(i => i.id === cb.dataset.ap); if (cb.checked !== (it.req ? true : it.ap)) ap[it.id] = cb.checked; });
    S.cfg = { gv: 2, inst: $('#cInst').value, physicists: $('#cFis').value.split('\n').map(x => x.trim()).filter(Boolean), machines, ap, groups: groups.filter(g => g.length >= 2) };
    await call(API.saveConfig(S.cfg)); toast('Configurações salvas'); render();
  };
  const ex = $('#exp'); if (ex) ex.onclick = async () => {
    const blob = new Blob([JSON.stringify(await API.exportAll(), null, 1)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `qa-tg198-backup-${today()}.json`; a.click();
  };
  const im = $('#imp'); if (im) im.onchange = async () => {
    const f = im.files[0]; if (!f) return;
    await API.importAll(JSON.parse(await f.text())); S.cfg = await API.getConfig() || S.cfg; toast('Backup importado'); render();
  };
}

/* ------------------------------ relatório ------------------------------ */
const RS = {
  td: 'style="border:1px solid #999;padding:3px 5px;font-size:9pt"',
  th: 'style="border:1px solid #999;padding:3px 5px;font-size:9pt;background:#e8edf3;text-align:left"',
  tdc: c => `style="border:1px solid #999;padding:3px 5px;font-size:9pt;color:${c};font-weight:bold"`,
  col: st => ({ ok: '#0a7a3d', fixed: '#0a7a3d', fail: '#b91c1c', redo: '#a16207', partial: '#a16207', empty: '#555', na: '#555' }[st])
};
/* tabela de medidas + observações de um registro (original ou releitura) */
function detailHtml(it, mac, d) {
  const { td, th, tdc } = RS, ev = evaluateItem(it, mac, d);
  let h = '';
  if (ev.rows.length && it.m.k === 'grid') {
    const flds = fieldsOf(it);
    h += `<table style="border-collapse:collapse;width:100%;margin-top:4px"><tr><th ${th}>Linha</th>${flds.map(f => `<th ${th}>${esc(f.l)}${f.units ? ' (' + esc((d.shared || {})[f.k + '_u'] || 'kPa') + ')' : ''}</th>`).join('')}<th ${th}>Resultado</th><th ${th}>Tol.</th><th ${th}>Status</th></tr>
      ${ev.rows.map(r => { const v = Object.assign({}, d.shared || {}, (d.rows || {})[r.key] || {}); return `<tr><td ${td}>${esc(r.key)}</td>${flds.map(f => `<td ${td}>${esc(v[f.k] ?? '')}</td>`).join('')}
      <td ${td}>${r.v === null || r.v === undefined ? '' : fmt(r.v) + ' ' + unitOf(it)}</td><td ${td}>${r.tol ?? ''}</td>
      <td ${tdc(r.na ? '#555' : r.pass === false ? '#b91c1c' : '#0a7a3d')}>${r.na ? 'N/A' : r.pass === null ? '' : r.pass ? 'OK' : 'FALHA'}</td></tr>`; }).join('')}</table>`;
  } else if (ev.rows.length) {
    h += `<table style="border-collapse:collapse;width:100%;margin-top:4px">${ev.rows.map(r => `<tr><td ${td}>${esc(r.label)}</td><td ${td}>${esc(r.check || 'Pendente')}</td></tr>`).join('')}</table>`;
  }
  if (d.equip) h += `<p style="font-size:9pt;margin:3px 0">Equipamento: ${esc(d.equip)}</p>`;
  if (d.obs) h += `<p style="font-size:9pt;margin:3px 0">Obs.: ${esc(d.obs)}</p>`;
  if (d.act) h += `<p style="font-size:9pt;margin:3px 0;color:#b91c1c">Ação tomada: ${esc(d.act)}</p>`;
  if ((d.files || []).length) h += `<p style="font-size:9pt;margin:3px 0">Evidências: ${d.files.map(f => `<a href="${esc(f.url)}">${esc(f.name)}</a>`).join(' · ')}</p>`;
  if (d.link) h += `<p style="font-size:9pt;margin:3px 0">Link: <a href="${esc(d.link)}">${esc(d.link)}</a></p>`;
  return h;
}
const signHtml = names => `<table style="width:100%;margin-top:40px"><tr>${names.map(n => `<td style="text-align:center;font-size:9pt;padding:18px 6px">_______________________________<br>${esc(n)}<br>Físico(a) responsável</td>`).join('')}
  <td style="text-align:center;font-size:9pt;padding:18px 6px">_______________________________<br>Revisão / Supervisão</td></tr></table>`;

function reportHTML() {
  const s = S.sess, mac = machineOf(s.machine), sm = sessionSummary(), { td, th, tdc, col } = RS;
  let det = '';
  sm.list.forEach(it => {
    const d = S.items[it.id] || {}, ev = evaluateItem(it, mac, d);
    det += `<h3 style="font-size:11pt;margin:14px 0 4px">${it.id} — ${esc(it.n)} <span style="color:${col(ev.status)}">[${STATUS_TXT[ev.status]}]</span></h3>
      <div style="font-size:8.5pt;color:#444">${d.savedAt ? `Realizado em ${brDate(itemDate(d))} por ${splitFis(itemFis(d)).map(esc).join(', ')} · ` : ''}Action limit: ${esc(it.lim)} · Ref.: ${it.refs.map(esc).join(', ')}</div>${detailHtml(it, mac, d)}`;
    if (d.redo && ev.status === 'fail') det += `<p style="font-size:9pt;margin:3px 0;color:#a16207">Medida marcada para releitura.</p>`;
  });
  return `<html><head><meta charset="utf-8"><title>QA ${FREQ[s.freq]} ${s.machine} ${s.date}</title></head><body style="font-family:Arial,sans-serif;color:#111">
  <h1 style="font-size:15pt;margin:0">${esc(S.cfg.inst)}</h1>
  <h2 style="font-size:13pt;margin:4px 0 10px">Relatório de Controle de Qualidade — ${FREQ[s.freq]} · AAPM PG 8.b / TG-198</h2>
  <table style="border-collapse:collapse;margin-bottom:10px"><tr><th ${th}>Máquina</th><td ${td}>${esc(s.machine)} ${esc(mac.model)} (${CLASSES[mac.cls]})</td><th ${th}>${sessionPeriod().includes(' a ') ? 'Período' : 'Data'}</th><td ${td}>${sessionPeriod()}</td></tr>
  <tr><th ${th}>Físico(s)</th><td ${td}>${sessionPeople().map(esc).join(' · ')}</td><th ${th}>Situação</th><td ${td}>${s.status === 'finalizada' ? 'Finalizada' : 'Rascunho'}</td></tr>
  <tr><th ${th}>Resumo</th><td ${td} colspan="3">${sm.done}/${sm.total} itens concluídos · ${sm.ok} aprovados · <b style="color:#b91c1c">${sm.fail} reprovados</b>${sm.redo ? ` · ${sm.redo} com releitura pendente` : ''}</td></tr></table>
  <table style="border-collapse:collapse;width:100%"><tr><th ${th}>Item</th><th ${th}>Teste</th><th ${th}>Grupo</th><th ${th}>Maior desvio</th><th ${th}>Status</th></tr>
  ${sm.list.map(it => { const ev = evaluateItem(it, mac, S.items[it.id]); return `<tr><td ${td}>${it.id}</td><td ${td}>${esc(it.n)}</td><td ${td}>${esc(it.g)}</td><td ${td}>${ev.metric === null ? '' : fmt(ev.metric) + ' ' + unitOf(it)}</td><td ${tdc(col(ev.status))}>${STATUS_TXT[ev.status]}</td></tr>`; }).join('')}</table>
  <h2 style="font-size:12pt;margin-top:18px">Detalhamento</h2>${det}
  ${signHtml(sessionPeople())}
  <p style="font-size:7.5pt;color:#666;margin-top:20px">Gerado em ${new Date().toLocaleString('pt-BR')} · ID da sessão ${s.id}</p></body></html>`;
}

/* relatório só com as releituras (anexo ao relatório original da sessão) */
function amendReportHTML() {
  const s = S.sess, mac = machineOf(s.machine), sm = sessionSummary(), { td, th, tdc, col } = RS;
  const names = new Set();
  let det = '', resumo = '';
  sm.amends.forEach(it => {
    const d = S.items[it.id], o = evaluateItem(it, mac, d), st = effStatus(it, mac, d);
    resumo += `<tr><td ${td}>${it.id}</td><td ${td}>${esc(it.n)}</td><td ${tdc(col(o.status))}>${STATUS_TXT[o.status]}${o.metric !== null ? ' (' + fmt(o.metric) + ' ' + unitOf(it) + ')' : ''}</td>
      <td ${td}>${d.amends.length}</td><td ${tdc(col(st))}>${STATUS_TXT[st]}</td></tr>`;
    det += `<h3 style="font-size:11pt;margin:16px 0 4px">${it.id} — ${esc(it.n)}</h3>
      <div style="font-size:8.5pt;color:#444">Action limit: ${esc(it.lim)} · Ref.: ${it.refs.map(esc).join(', ')}</div>
      <p style="font-size:9pt;margin:4px 0">Resultado original (${brDate(itemDate(d))}, ${splitFis(itemFis(d)).map(esc).join(', ')}): <b style="color:${col(o.status)}">${STATUS_TXT[o.status]}</b>${o.metric !== null ? ` · maior desvio ${fmt(o.metric)} ${unitOf(it)}` : ''}${d.act ? ` · ação tomada: ${esc(d.act)}` : ''}</p>`;
    d.amends.forEach((a, i) => {
      splitFis(a.physicist).forEach(n => names.add(n));
      const ev = evaluateItem(it, mac, a);
      det += `<h4 style="font-size:10pt;margin:10px 0 2px">Releitura ${i + 1} — ${brDate(a.date)} — ${splitFis(a.physicist).map(esc).join(', ')} <span style="color:${col(ev.status)}">[${STATUS_TXT[ev.status]}]</span></h4>${detailHtml(it, mac, a)}`;
    });
  });
  return `<html><head><meta charset="utf-8"><title>Releituras QA ${FREQ[s.freq]} ${s.machine} ${s.date}</title></head><body style="font-family:Arial,sans-serif;color:#111">
  <h1 style="font-size:15pt;margin:0">${esc(S.cfg.inst)}</h1>
  <h2 style="font-size:13pt;margin:4px 0 10px">Relatório de Releituras — QA ${FREQ[s.freq]} de ${brDate(s.date)} · AAPM PG 8.b / TG-198</h2>
  <table style="border-collapse:collapse;margin-bottom:10px"><tr><th ${th}>Máquina</th><td ${td}>${esc(s.machine)} ${esc(mac.model)} (${CLASSES[mac.cls]})</td><th ${th}>Sessão original</th><td ${td}>${brDate(s.date)} · ${splitFis(s.physicist).map(esc).join(' · ')}</td></tr></table>
  <p style="font-size:9pt">Este relatório complementa o relatório da sessão original e contém apenas as remedições dos itens reprovados.</p>
  <table style="border-collapse:collapse;width:100%"><tr><th ${th}>Item</th><th ${th}>Teste</th><th ${th}>Original</th><th ${th}>Releituras</th><th ${th}>Situação atual</th></tr>${resumo}</table>
  <h2 style="font-size:12pt;margin-top:18px">Detalhamento</h2>${det}
  ${signHtml([...names])}
  <p style="font-size:7.5pt;color:#666;margin-top:20px">Gerado em ${new Date().toLocaleString('pt-BR')} · ID da sessão ${s.id}</p></body></html>`;
}

async function makeReport(amend) {
  const html = amend ? amendReportHTML() : reportHTML();
  if (IS_GAS) {
    const name = `QA_${amend ? 'Releituras_' : ''}${FREQ[S.sess.freq]}_${S.sess.machine}_${S.sess.date}`.replace(/[^\w\-À-ú]+/g, '_');
    const field = amend ? 'amendReport' : 'report';
    const url = await call(API.savePdf(html, name, S.sess.id, field), 'Falha ao gerar PDF');
    S.sess[field] = url; toast('PDF salvo no Drive'); window.open(url, '_blank'); render();
  } else {
    const ov = document.createElement('div'); ov.className = 'modal rep';
    ov.innerHTML = `<div class="box"><div class="row"><button class="pri" data-p>Imprimir / salvar PDF</button><button data-c>Fechar</button></div><iframe></iframe></div>`;
    document.body.appendChild(ov);
    const fr = ov.querySelector('iframe'); fr.srcdoc = html;
    ov.querySelector('[data-c]').onclick = () => ov.remove();
    ov.querySelector('[data-p]').onclick = () => { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (e) { toast('Impressão bloqueada nesta visualização — abra o Index.html no navegador', true); } };
  }
}

/* -------------------------------- boot -------------------------------- */
async function boot() {
  document.querySelectorAll('nav button').forEach(b => b.onclick = () => nav(b.dataset.v === 'session' && !S.sess ? 'home' : b.dataset.v));
  const stored = await call(API.getConfig());
  S.cfg = Object.assign({}, DEFAULT_CFG, stored || {});
  // versão 2 dos grupos: acrescenta os grupos sugeridos sem desfazer os do usuário
  if (stored && (stored.gv || 1) < 2) {
    const gs = clone(stored.groups || []);
    DEFAULT_CFG.groups.forEach(dg => {
      const hit = gs.find(g => g.some(x => dg.includes(x)));
      if (hit) dg.forEach(x => { if (!hit.includes(x) && !gs.some(g => g.includes(x))) hit.push(x); });
      else if (!dg.some(x => gs.some(g => g.includes(x)))) gs.push([...dg]);
    });
    S.cfg.groups = gs; S.cfg.gv = 2;
    try { await API.saveConfig(S.cfg); } catch (e) { }
  }
  $('#mode').textContent = IS_GAS ? 'Google Sheets' : 'Modo local (navegador)';
  render();
}
window.addEventListener('beforeunload', e => { if (S.dirty) { e.preventDefault(); e.returnValue = ''; } });
boot();
