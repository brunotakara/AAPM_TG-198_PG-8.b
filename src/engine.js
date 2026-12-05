/* =====================================================================
   MOTOR DE CÁLCULO — expande linhas, calcula desvios e avalia aprovação
   ===================================================================== */
const num = x => (x === '' || x === null || x === undefined || isNaN(+x)) ? null : +x;
const fmt = (x, d = 2) => (x === null || x === undefined || isNaN(x)) ? '—' : (+x).toFixed(d).replace('.', ',');

/* Pressão: fator para kPa. mmHg é o padrão em novas medidas; registros antigos sem unidade estavam em kPa. */
const P_UNITS = { mmHg: 0.1333224, kPa: 1, mbar: 0.1 };
const P_DEC = { mmHg: 1, kPa: 3, mbar: 1 };
const pKPa = v => num(v.P) === null ? null : +v.P * (P_UNITS[v.P_u || 'kPa'] || 1);

const CALCS = {
  pct: {
    unit: '%', fields: [{ k: 'med', l: 'Medido' }, { k: 'ref', l: 'Baseline', ref: 1 }],
    fn: v => (num(v.med) !== null && num(v.ref)) ? { v: (v.med / v.ref - 1) * 100 } : null
  },
  diff: {
    unit: '', fields: [{ k: 'med', l: 'Medido' }, { k: 'ref', l: 'Referência', ref: 1 }],
    fn: v => (num(v.med) !== null && num(v.ref) !== null) ? { v: v.med - v.ref } : null
  },
  cm: {
    unit: 'mm', fields: [{ k: 'nom', l: 'Nominal (cm)', ref: 1 }, { k: 'med', l: 'Medido (cm)' }],
    fn: v => (num(v.med) !== null && num(v.nom) !== null) ? { v: (v.med - v.nom) * 10 } : null
  },
  dev: {
    unit: 'mm', fields: [{ k: 'dev', l: 'Desvio medido' }],
    fn: v => num(v.dev) !== null ? { v: +v.dev } : null
  },
  fs: {
    unit: 'mm', fields: [{ k: 'x', l: 'Medido X (cm)' }, { k: 'y', l: 'Medido Y (cm)' }],
    fn: (v, c) => {
      const m = String(c.row.label).match(/([\d,.]+)\s*x\s*([\d,.]+)/);
      if (!m) return null;
      const nx = +m[1].replace(',', '.'), ny = +m[2].replace(',', '.');
      const dx = num(v.x) !== null ? (v.x - nx) * 10 : null, dy = num(v.y) !== null ? (v.y - ny) * 10 : null;
      if (dx === null && dy === null) return null;
      const d = [dx, dy].filter(z => z !== null).sort((a, b) => Math.abs(b) - Math.abs(a))[0];
      return { v: d, info: `ΔX ${fmt(dx, 1)} · ΔY ${fmt(dy, 1)} mm` };
    }
  },
  outTP: {
    unit: '%', fields: [
      { k: 'L1', l: 'M1 (nC)' }, { k: 'L2', l: 'M2 (nC)' }, { k: 'L3', l: 'M3 (nC)' },
      { k: 'T', l: 'T (°C)', share: 1 }, { k: 'P', l: 'P', share: 1, units: P_UNITS }, { k: 'ref', l: 'Baseline corr. (nC)', ref: 1 }],
    fn: v => {
      const L = [v.L1, v.L2, v.L3].map(num).filter(x => x !== null);
      const P = pKPa(v);
      if (!L.length || num(v.T) === null || !P || !num(v.ref)) return null;
      const mean = L.reduce((a, b) => a + b, 0) / L.length;
      const ktp = ((273.15 + +v.T) / 295.15) * (101.325 / P);
      const mc = mean * ktp;
      return { v: (mc / v.ref - 1) * 100, info: `M̄ ${fmt(mean, 3)} · P ${fmt(P, 2)} kPa · kTP ${fmt(ktp, 4)} · Mcorr ${fmt(mc, 3)}` };
    }
  },
  flatsym: {
    unit: '%', fields: [{ k: 'fl', l: 'Planura (%)' }, { k: 'flr', l: 'Planura base', ref: 1 }, { k: 'sy', l: 'Simetria (%)' }, { k: 'syr', l: 'Simetria base', ref: 1 }],
    fn: v => {
      const a = (num(v.fl) !== null && num(v.flr) !== null) ? v.fl - v.flr : null;
      const b = (num(v.sy) !== null && num(v.syr) !== null) ? v.sy - v.syr : null;
      if (a === null && b === null) return null;
      const d = [a, b].filter(z => z !== null).sort((x, y) => Math.abs(y) - Math.abs(x))[0];
      return { v: d, info: `ΔPlan ${fmt(a)} · ΔSim ${fmt(b)}` };
    }
  },
  iso: {
    unit: 'mm', fields: [{ k: 'dx', l: 'Δx (mm)' }, { k: 'dy', l: 'Δy (mm)' }],
    fn: v => (num(v.dx) !== null || num(v.dy) !== null) ? { v: Math.hypot(num(v.dx) || 0, num(v.dy) || 0), info: 'raio' } : null
  },
  psqa: {
    unit: '%', fields: [{ k: 'crit', l: 'Critério γ', text: 1, ref: 1, def: '3%/2mm, TH 10%' }, { k: 'gp', l: 'Pass rate (%)' }, { k: 'lim', l: 'Limite inst. (%)', ref: 1, def: 95 }],
    fn: (v, c) => {
      if (num(v.gp) === null) return null;
      const lim = (num(v.lim) ?? 95) + (c.item.m.margin || 0);
      return { v: +v.gp, pass: +v.gp >= lim, info: `exige ≥ ${fmt(lim, 1)}%` };
    }
  },
  intr: {
    unit: 'p.p.', fields: [{ k: 'gp0', l: 'Pass rate sem interrupção (%)' }, { k: 'gp1', l: 'Pass rate com interrupção (%)' }],
    fn: v => (num(v.gp0) !== null && num(v.gp1) !== null) ? { v: v.gp1 - v.gp0 } : null
  },
  arc: {
    unit: '%', fields: [{ k: 'mup', l: 'MU planejado' }, { k: 'mud', l: 'MU entregue' }, { k: 'gp', l: 'Graus planejados' }, { k: 'gd', l: 'Graus entregues' }],
    fn: (v, c) => {
      if (!num(v.mup) || num(v.mud) === null) return null;
      const d = (v.mud / v.mup - 1) * 100;
      const dg = (num(v.gp) !== null && num(v.gd) !== null) ? v.gd - v.gp : null;
      const pass = Math.abs(d) <= c.tol + 1e-9 && (dg === null || Math.abs(dg) <= (c.item.m.tol2 ?? 2) + 1e-9);
      return { v: d, pass, info: `Δgraus ${fmt(dg, 1)}°` };
    }
  },
  norm: {
    unit: '%', fields: [{ k: 'L', l: 'Leitura' }],
    fn: (v, c) => {
      if (num(v.L) === null) return null;
      const refRow = c.siblings.find(r => String(r.sub) === String(c.item.m.refSub));
      const rv = refRow && c.data.rows[refRow.key] ? num(c.data.rows[refRow.key].L) : null;
      if (!rv) return { v: null, info: `falta leitura de ${c.item.m.refSub}` };
      const per = c.item.m.perSub;
      const a = per ? v.L / +String(c.row.sub).replace(',', '.') : +v.L;
      const b = per ? rv / +String(c.item.m.refSub) : rv;
      return { v: (a / b - 1) * 100, info: per ? `${fmt(a, 4)} /MU` : '' };
    }
  }
};

function energiesOf(machine, which) {
  const p = (machine.photons || []), e = (machine.electrons || []);
  return which === 'P' ? p : which === 'E' ? e : [...p, ...e];
}

/* Retorna [{key,label,group,sub,tol}] */
function expandRows(item, machine) {
  const m = item.m, cls = machine.cls ?? 1;
  const pickTol = t => Array.isArray(t) ? t[cls] : t;
  const asObj = r => typeof r === 'object' ? r : { l: r };
  let rows = [];
  if (typeof m.rows === 'string') {
    rows = energiesOf(machine, m.rows).map(e => ({ key: e, label: e, group: '', sub: e, tol: pickTol(m.tol) }));
  } else if (Array.isArray(m.rows)) {
    rows = m.rows.map(asObj).map(r => ({ key: r.k || (r.g ? r.g + ' | ' + r.l : r.l), label: r.l, group: r.g || '', sub: r.l, tol: pickTol(r.tol ?? m.tol), def: r.def }));
  } else if (m.rows && m.rows.by) {
    const groups = Array.isArray(m.rows.by) ? m.rows.by : energiesOf(machine, m.rows.by);
    groups.forEach(gr => m.rows.sub.map(asObj).forEach(s => rows.push({
      key: gr + ' | ' + s.l, label: s.l, group: gr, sub: s.l, tol: pickTol(s.tol ?? m.tol)
    })));
  }
  return rows;
}

function fieldsOf(item) { return item.m.fields || CALCS[item.m.calc].fields; }
function unitOf(item) { return item.m.unit ?? CALCS[item.m.calc].unit; }

/* Linhas visíveis de um registro. Uma releitura pode limitar-se às linhas reprovadas (data.only);
   no cálculo normalizado (linearidade, gantry, taxa) mantém a linha de referência do grupo. */
function rowsFor(item, machine, data) {
  const rows = expandRows(item, machine), only = data && data.only;
  if (!only || !only.length) return rows;
  const groups = new Set(rows.filter(r => only.includes(r.key)).map(r => r.group));
  return rows.filter(r => only.includes(r.key) || (item.m.calc === 'norm' && groups.has(r.group) && String(r.sub) === String(item.m.refSub)));
}
const checksFor = (item, data) => { const l = item.m.items || ['Funcionamento'], o = data && data.only; return o && o.length ? l.filter(x => o.includes(x)) : l; };

/* Avalia um item: retorna {rows, status, metric} */
function evaluateItem(item, machine, data) {
  data = data || {};
  if (data.na) return { rows: [], status: 'na', metric: null };
  if (item.m.k === 'check') {
    const list = checksFor(item, data);
    const ch = data.checks || {};
    const vals = list.map(l => ch[l] || '');
    let status = 'empty';
    if (vals.some(v => v === 'Falha')) status = 'fail';
    else if (vals.every(v => v === 'OK' || v === 'N/A') && vals.some(v => v === 'OK')) status = 'ok';
    else if (vals.every(v => v === 'N/A')) status = 'na';
    else if (vals.some(v => v)) status = 'partial';
    return { rows: list.map(l => ({ key: l, label: l, check: ch[l] || '', pass: ch[l] === 'OK' ? true : ch[l] === 'Falha' ? false : null })), status, metric: null };
  }
  const rows = rowsFor(item, machine, data);
  const calc = CALCS[item.m.calc];
  const rd = data.rows || {};
  const out = rows.map(r => {
    const v = Object.assign({}, data.shared || {}, rd[r.key] || {});
    if (v.na || r.tol === null || r.tol === undefined && item.m.calc !== 'psqa') {
      return { ...r, na: true, pass: null, v: null };
    }
    const siblings = rows.filter(x => x.group === r.group);
    const res = calc.fn(v, { row: r, item, tol: r.tol, siblings, data: { rows: rd } });
    if (!res || res.v === null) return { ...r, v: null, pass: null, info: res && res.info };
    const pass = res.pass !== undefined ? res.pass : Math.abs(res.v) <= r.tol + 1e-9;
    return { ...r, v: res.v, pass, info: res.info };
  });
  const active = out.filter(r => !r.na);
  const filled = active.filter(r => r.pass !== null);
  let status = 'empty';
  if (filled.some(r => r.pass === false)) status = 'fail';
  else if (active.length && filled.length === active.length) status = 'ok';
  else if (!active.length) status = 'na';
  else if (filled.length) status = 'partial';
  const metric = filled.length ? filled.reduce((a, r) => Math.abs(r.v) > Math.abs(a) ? r.v : a, 0) : null;
  return { rows: out, status, metric };
}

const STATUS_TXT = { ok: 'Aprovado', fail: 'Reprovado', partial: 'Incompleto', empty: 'Pendente', na: 'N/A', redo: 'Releitura pendente', fixed: 'Corrigido (releitura)' };

/* Linhas achatadas para a aba "Resultados" (fonte para BI / Looker Studio).
   Última coluna: vazia para a medida original, "Releitura N" para remedições (com a data da releitura). */
function flattenItem(session, item, machine, data) {
  const one = (d, date, fis, tag) => {
    const ev = evaluateItem(item, machine, d);
    const base = [session.id, date, session.machine, FREQ[session.freq], fis, item.id, item.g, item.n];
    if (!ev.rows.length) return [[...base, '(item)', '', '', '', STATUS_TXT[ev.status], '', tag]];
    return ev.rows.map(r => [...base, r.key,
      r.v === null || r.v === undefined ? '' : +(+r.v).toFixed(4),
      item.m.k === 'check' ? '' : unitOf(item),
      r.tol ?? '',
      r.na ? 'N/A' : item.m.k === 'check' ? (r.check || 'Pendente') : (r.pass === null ? 'Pendente' : r.pass ? 'Aprovado' : 'Reprovado'),
      JSON.stringify(item.m.k === 'check' ? {} : Object.assign({}, d.shared || {}, (d.rows || {})[r.key] || {})), tag]);
  };
  return [...one(data, data.date || session.date, data.physicist || session.physicist, ''),
    ...(data.amends || []).flatMap((a, i) => one(a, a.date, a.physicist, 'Releitura ' + (i + 1)))];
}
