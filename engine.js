/* Mis Finanzas · motor financiero (lógica pura, sin interfaz).
   Todo el dinero va en céntimos (enteros) y todas las cifras se DERIVAN de los movimientos:
   saldo = saldo inicial + efecto de cada movimiento. Editar o borrar recalcula todo. */
(function (root) {
  'use strict';
  const pad = (n) => String(n).padStart(2, '0');
  const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const today = () => ymd(new Date());
  const parseYMD = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (s, n) => { const d = parseYMD(s); d.setDate(d.getDate() + n); return ymd(d); };

  // ---------- Dinero ----------
  function group(intStr) { return intStr.replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  /** 135000 → "1.350,00 €" · sign → "+1.350,00 €" · whole → "1.350 €" */
  function fmt(cents, opts = {}) {
    const { sign = false, whole = false } = opts;
    const c = Math.round(cents || 0);
    const abs = Math.abs(c);
    let body;
    if (whole) body = group(String(Math.round(abs / 100)));
    else body = group(String(Math.floor(abs / 100))) + ',' + pad(abs % 100);
    const s = c < 0 && (whole ? Math.round(abs / 100) > 0 : true) ? '-' : (sign && c > 0 ? '+' : '');
    return `${s}${body} €`;
  }
  /** Texto del usuario → céntimos. Acepta "15", "15,5", "1.350,20", "1350.20", "1.350", "12 €". */
  function parse(text) {
    if (text == null) return null;
    let s = String(text).trim().replace(/€/g, '').replace(/\s/g, '');
    if (!s) return null;
    let neg = false;
    if (s.startsWith('-')) { neg = true; s = s.slice(1); }
    if (s.includes(',')) { s = s.replace(/\./g, '').replace(',', '.'); }
    else {
      const dots = (s.match(/\./g) || []).length;
      if (dots > 1) s = s.replace(/\./g, '');
      else if (dots === 1 && s.length - s.indexOf('.') - 1 === 3) s = s.replace('.', '');
    }
    if (!/^\d*\.?\d*$/.test(s) || s === '.' || s === '') return null;
    const cents = Math.round(parseFloat(s) * 100 + Number.EPSILON * 100);
    if (!isFinite(cents)) return null;
    return neg ? -cents : cents;
  }
  function editable(cents) {
    const a = Math.abs(cents), e = Math.floor(a / 100), r = a % 100;
    return (cents < 0 ? '-' : '') + (r === 0 ? String(e) : `${e},${pad(r)}`);
  }
  function pct(v, dec = 0, sign = false) {
    if (v == null || !isFinite(v)) return '—';
    const body = Math.abs(v).toFixed(dec).replace('.', ',');
    const isZero = Number(Math.abs(v).toFixed(dec)) === 0;
    return `${v < 0 && !isZero ? '-' : (sign && v > 0 && !isZero ? '+' : '')}${body} %`;
  }
  const euros = (c) => c / 100;

  // ---------- Periodos ----------
  const MONTHS = { mes: 1, trimestre: 3, semestre: 6, anio: 12 };
  const NOUN = { mes: 'mes', trimestre: 'trimestre', semestre: 'semestre', anio: 'año' };
  const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const MES_C = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sept', 'oct', 'nov', 'dic'];
  function mkPeriod(g, y, m) {
    const n = MONTHS[g];
    let ey = y, em = m + n;
    while (em > 12) { em -= 12; ey++; }
    return { g, y, m, start: `${y}-${pad(m)}-01`, end: `${ey}-${pad(em)}-01` };
  }
  function periodContaining(dateStr, g) {
    const y = Number(dateStr.slice(0, 4)), m = Number(dateStr.slice(5, 7));
    const n = MONTHS[g];
    return mkPeriod(g, y, Math.floor((m - 1) / n) * n + 1);
  }
  function shift(p, k) {
    const t = p.y * 12 + (p.m - 1) + k * MONTHS[p.g];
    return mkPeriod(p.g, Math.floor(t / 12), (t % 12) + 1);
  }
  const contains = (p, d) => d >= p.start && d < p.end;
  const trailing = (p, n) => Array.from({ length: n }, (_, i) => shift(p, i - (n - 1)));
  function shortLabel(p) {
    const yy = String(p.y % 100).padStart(2, '0');
    if (p.g === 'mes') return `${MES_C[p.m - 1]} ${yy}`;
    if (p.g === 'trimestre') return `T${(p.m - 1) / 3 + 1} ${yy}`;
    if (p.g === 'semestre') return `S${(p.m - 1) / 6 + 1} ${yy}`;
    return String(p.y);
  }
  function longLabel(p) {
    if (p.g === 'mes') return `${MES[p.m - 1]} de ${p.y}`;
    if (p.g === 'trimestre') return `${(p.m - 1) / 3 + 1}.º trimestre de ${p.y}`;
    if (p.g === 'semestre') return `${(p.m - 1) / 6 + 1}.º semestre de ${p.y}`;
    return `año ${p.y}`;
  }
  const reference = (p, now) => contains(p, now) ? `Este ${NOUN[p.g]}` : `En ${longLabel(p)}`;
  const prevReference = (p) => `el ${NOUN[p.g]} anterior`;
  function daysOf(p, upTo) {
    const out = []; let d = p.start;
    while (d < p.end && d <= upTo) { out.push(d); d = addDays(d, 1); }
    return out;
  }

  // ---------- Efectos de cada movimiento ----------
  // Tipos: gasto, ingreso, transferencia, compra, venta, valoracion
  function accountEffect(m, accId) {
    let d = 0;
    switch (m.kind) {
      case 'gasto': case 'compra': if (m.src === accId) d -= m.amount; break;
      case 'ingreso': case 'venta': if (m.dst === accId) d += m.amount; break;
      case 'transferencia':
        if (m.src === accId) d -= m.amount;
        if (m.dst === accId) d += m.amount;
        break;
    }
    return d;
  }
  function investmentEffect(m, invId) {
    if (m.inv !== invId) return 0;
    if (m.kind === 'compra' || m.kind === 'valoracion') return m.amount;
    if (m.kind === 'venta') return -m.amount;
    return 0;
  }
  /** Transferencias, compras y ventas son neutras: el dinero cambia de sitio. */
  function netWorthEffect(m) {
    switch (m.kind) {
      case 'ingreso': return m.amount;
      case 'gasto': return -m.amount;
      case 'valoracion': return m.amount;
      case 'compra': return m.src ? 0 : m.amount; // sin cuenta = inversión que ya tenías
      default: return 0;
    }
  }

  function balance(acc, movs) {
    let t = acc.initial || 0;
    for (const m of movs) t += accountEffect(m, acc.id);
    return t;
  }
  function invValue(id, movs) { let t = 0; for (const m of movs) t += investmentEffect(m, id); return t; }
  function invContributed(id, movs) {
    let t = 0;
    for (const m of movs) if (m.inv === id) { if (m.kind === 'compra') t += m.amount; else if (m.kind === 'venta') t -= m.amount; }
    return t;
  }
  function breakdown(accounts, investments, movs) {
    const b = { efectivo: 0, banco: 0, ahorro: 0, inversiones: 0 };
    for (const a of accounts) b[a.kind] += balance(a, movs);
    for (const i of investments) b.inversiones += invValue(i.id, movs);
    b.total = b.efectivo + b.banco + b.ahorro + b.inversiones;
    return b;
  }
  /** Patrimonio teniendo en cuenta los movimientos con fecha < `endExclusive`.
      Los saldos iniciales y las inversiones que ya tenías cuentan desde siempre
      (no son patrimonio «nuevo»), así no aparecen ganancias falsas. */
  function netWorthBefore(accounts, movs, endExclusive) {
    let t = 0;
    for (const a of accounts) t += a.initial || 0;
    for (const m of movs) {
      if (m.kind === 'compra' && !m.src) { t += m.amount; continue; }
      if (m.date < endExclusive) t += netWorthEffect(m);
    }
    return t;
  }

  function summary(p, accounts, movs, now) {
    const s = { p, income: 0, expenses: 0, byCat: {} };
    for (const m of movs) {
      if (!contains(p, m.date)) continue;
      if (m.kind === 'ingreso') s.income += m.amount;
      else if (m.kind === 'gasto') {
        s.expenses += m.amount;
        const k = m.categoryId || '';
        s.byCat[k] = (s.byCat[k] || 0) + m.amount;
      }
    }
    s.savings = s.income - s.expenses;
    s.savingsRate = s.income > 0 ? (s.savings / s.income) * 100 : null;
    s.nwStart = netWorthBefore(accounts, movs, p.start);
    const tomorrow = addDays(now, 1);
    s.nwEnd = netWorthBefore(accounts, movs, p.end < tomorrow ? p.end : (tomorrow > p.start ? tomorrow : p.start));
    s.nwChange = s.nwEnd - s.nwStart;
    s.nwChangePct = s.nwStart > 0 ? (s.nwChange / s.nwStart) * 100 : null;
    s.hasActivity = s.income !== 0 || s.expenses !== 0;
    return s;
  }
  const pctChange = (from, to) => from === 0 ? null : ((to - from) / Math.abs(from)) * 100;

  // ---------- Mensajes automáticos (solo con datos reales) ----------
  function insights(cur, prev, cats, now) {
    const out = [];
    const ref = reference(cur.p, now), prevRef = prevReference(cur.p), noun = NOUN[cur.p.g];
    const isNow = contains(cur.p, now);

    if (prev.expenses > 0 && cur.expenses > 0) {
      const v = pctChange(prev.expenses, cur.expenses), r = Math.round(v);
      if (r === 0) out.push({ id: 'exp', tone: 'neutral', icon: '🟰', text: `${ref} has gastado prácticamente lo mismo que ${prevRef}.` });
      else out.push({ id: 'exp', tone: r > 0 ? 'neg' : 'pos', icon: r > 0 ? '📈' : '📉',
        text: `${ref} has gastado un ${pct(Math.abs(v))} ${r > 0 ? 'más' : 'menos'} que ${prevRef}.` });
    }
    if (cur.hasActivity && prev.hasActivity) {
      const d = cur.savings - prev.savings;
      if (d !== 0) out.push({ id: 'sav', tone: d > 0 ? 'pos' : 'neg', icon: '💶',
        text: `Has ahorrado ${fmt(Math.abs(d), { whole: Math.abs(d) >= 10000 })} ${d > 0 ? 'más' : 'menos'} que ${prevRef}.` });
    }
    if (cur.savingsRate != null) {
      if (cur.savingsRate >= 0) out.push({ id: 'rate', tone: cur.savingsRate >= 20 ? 'pos' : 'neutral', icon: '🐷',
        text: `${ref} has ahorrado el ${pct(cur.savingsRate)} de tus ingresos.` });
      else out.push({ id: 'rate', tone: 'neg', icon: '⚠️', text: `${ref} has gastado ${fmt(-cur.savings)} más de lo que has ingresado.` });
    }
    const entries = Object.entries(cur.byCat).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
    if (entries.length && cur.expenses > 0) {
      const [k, v] = entries[0];
      const name = (cats[k] && cats[k].name) || 'Sin categoría';
      out.push({ id: 'top', tone: 'neutral', icon: '👑',
        text: `Tu mayor gasto ${isNow ? `este ${noun}` : `en ese ${noun}`} ha sido ${name.toLowerCase()} (${fmt(v)}, ${pct(v / cur.expenses * 100)} del total).` });
    }
    const changes = [];
    for (const [k, pv] of Object.entries(prev.byCat)) {
      if (!k || pv <= 0) continue;
      const cv = cur.byCat[k] || 0;
      const v = pctChange(pv, cv);
      if (Math.abs(cv - pv) >= 500 && v != null && Math.abs(v) >= 10) changes.push([k, v]);
    }
    if (changes.length) {
      const best = changes.reduce((a, b) => (b[1] < a[1] ? b : a));
      const worst = changes.reduce((a, b) => (b[1] > a[1] ? b : a));
      if (best[1] < 0 && cats[best[0]]) out.push({ id: 'red', tone: 'pos', icon: '✂️',
        text: `Has reducido un ${pct(-best[1])} tus gastos de ${cats[best[0]].name.toLowerCase()}.` });
      if (worst[1] > 0 && cats[worst[0]]) out.push({ id: 'inc', tone: 'neg', icon: '🔺',
        text: `Tus gastos de ${cats[worst[0]].name.toLowerCase()} han aumentado un ${pct(worst[1])}.` });
    }
    if (cur.nwChangePct != null && cur.nwChange !== 0) {
      const up = cur.nwChange > 0, a = Math.abs(cur.nwChangePct);
      out.push({ id: 'nw', tone: up ? 'pos' : 'neg', icon: up ? '🚀' : '🔻',
        text: `Tu patrimonio ha ${up ? 'aumentado' : 'disminuido'} un ${pct(a, a < 10 ? 1 : 0)} (${fmt(cur.nwChange, { sign: true })}).` });
    }
    if (cur.p.g === 'mes') {
      for (const [k, spent] of Object.entries(cur.byCat)) {
        const c = cats[k];
        if (c && c.budget > 0 && spent > c.budget) out.push({ id: 'bud' + k, tone: 'neg', icon: '🚨',
          text: `Has superado el presupuesto de ${c.name} en ${fmt(spent - c.budget)}.` });
      }
    }
    return out;
  }

  const api = { pad, ymd, today, parseYMD, addDays, fmt, parse, editable, pct, euros,
    MONTHS, NOUN, MES, MES_C, mkPeriod, periodContaining, shift, contains, trailing, shortLabel, longLabel,
    reference, prevReference, daysOf, accountEffect, investmentEffect, netWorthEffect, balance, invValue,
    invContributed, breakdown, netWorthBefore, summary, pctChange, insights };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Engine = api;
})(typeof window !== 'undefined' ? window : globalThis);
