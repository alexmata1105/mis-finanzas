/* Mis Finanzas · interfaz (web app instalable para iPhone). */
(() => {
  'use strict';
  const E = window.Engine;
  const KEY = 'misfinanzas.data.v1';
  const $ = (s, r = document) => r.querySelector(s);
  // El botón de datos de demostración solo aparece abriendo la app con ?dev=1 en la dirección.
  const DEV_MODE = /[?&]dev=1\b/.test(location.search);

  // ======================================================================
  // Datos
  // ======================================================================
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id' + Date.now().toString(36) + Math.random().toString(36).slice(2));
  const KIND_META = {
    efectivo: { title: 'Efectivo', plural: 'Efectivo', icon: '💵', color: '#34C759' },
    banco: { title: 'Cuenta bancaria', plural: 'Cuentas bancarias', icon: '🏦', color: '#0A84FF' },
    ahorro: { title: 'Ahorro', plural: 'Ahorros', icon: '🐷', color: '#FF9F0A' }
  };
  const INV_TYPES = {
    etf: { title: 'ETFs', icon: '🧺', color: '#5E5CE6' }, acciones: { title: 'Acciones', icon: '📊', color: '#0A84FF' },
    cripto: { title: 'Criptomonedas', icon: '🪙', color: '#FF9F0A' }, fondos: { title: 'Fondos de inversión', icon: '🥧', color: '#30D158' },
    otros: { title: 'Otros', icon: '💠', color: '#8E8E93' }
  };
  const METHODS = {
    efectivo: { title: 'Efectivo', icon: '💵', acc: 'efectivo' }, tarjeta: { title: 'Tarjeta', icon: '💳', acc: 'banco' },
    bizum: { title: 'Bizum', icon: '📲', acc: 'banco' }, transferencia: { title: 'Transferencia', icon: '🔄', acc: 'banco' },
    ingresoCuenta: { title: 'Ingreso en cuenta', icon: '🏦', acc: 'banco' }, otros: { title: 'Otros', icon: '•••', acc: null }
  };
  const EXPENSE_METHODS = ['efectivo', 'tarjeta', 'bizum', 'transferencia', 'otros'];
  const INCOME_METHODS = ['efectivo', 'bizum', 'transferencia', 'ingresoCuenta', 'otros'];
  const KIND_TITLE = { gasto: 'Gasto', ingreso: 'Ingreso', transferencia: 'Transferencia', compra: 'Compra de inversión', venta: 'Venta de inversión', valoracion: 'Actualización de valor' };
  const GOAL_KINDS = {
    cuenta: ['Saldo de una cuenta', 'El progreso es el saldo actual de la cuenta que elijas.'],
    ahorros: ['Total en ahorros', 'El progreso es la suma de todas tus cuentas de ahorro.'],
    patrimonio: ['Patrimonio total', 'El progreso es tu patrimonio total.'],
    manual: ['Aportaciones manuales', 'Tú anotas cuánto has apartado para este objetivo.']
  };
  const DEFAULT_EXPENSE = [['Comida', '🛒', '#34C759'], ['Restaurantes y ocio', '🍽️', '#FF9F0A'], ['Disfrutar', '✨', '#FF375F'],
    ['Gimnasio y deporte', '🏋️', '#30B0C7'], ['Transporte', '🚗', '#0A84FF'], ['Ropa y accesorios', '👕', '#BF5AF2'],
    ['Estudios y formación', '🎓', '#5E5CE6'], ['Suscripciones', '🔁', '#FF453A'], ['Viajes', '✈️', '#64D2FF'],
    ['Regalos', '🎁', '#FF6482'], ['Tecnología', '💻', '#6E7B8B'], ['Otros', '📦', '#A2845E']];
  const DEFAULT_INCOME = [['Trabajo', '💼', '#30D158'], ['Clases particulares', '📚', '#5E5CE6'], ['Academia', '🏫', '#0A84FF'],
    ['Arbitraje', '⚽', '#FF9F0A'], ['Bizum recibido', '📲', '#30B0C7'], ['Regalos', '🎁', '#FF375F'],
    ['Inversiones', '📈', '#BF5AF2'], ['Otros ingresos', '➕', '#8E8E93']];
  const PALETTE = ['#FF453A', '#FF9F0A', '#FFD60A', '#30D158', '#34C759', '#30B0C7', '#64D2FF', '#0A84FF', '#5E5CE6', '#BF5AF2', '#FF375F', '#FF6482', '#A2845E', '#6E7B8B'];
  const EMOJIS = ['🛒', '🍽️', '☕', '🍺', '✨', '🏋️', '⚽', '🏃', '🚗', '🚌', '🚆', '⛽', '🚲', '👕', '👟', '🎓', '📚', '✏️', '🔁', '✈️',
    '🏨', '🎁', '💻', '📱', '🎮', '🎵', '🎬', '🏠', '💡', '💧', '📶', '❤️', '💊', '🐶', '✂️', '🔧', '💼', '🏫', '🏦', '💳',
    '📈', '💶', '🐷', '👥', '⭐', '🌿', '📦', '➕', '🎯', '🛡️', '🏖️', '🚙', '💍', '🧸'];
  const GOAL_EMOJIS = ['🎯', '🛡️', '✈️', '🏠', '🚗', '🎓', '💻', '🎁', '❤️', '⭐', '🏖️', '📈'];

  function freshState() {
    return { version: 1, accounts: [], categories: [], movements: [], investments: [], budgets: [], goals: [],
      settings: { onboarded: false, theme: 'system', hide: false, pinHash: null, faceId: null, lastBackup: null } };
  }
  function seedCategories() {
    if (S.categories.length) return;
    DEFAULT_EXPENSE.forEach(([name, icon, color], i) => S.categories.push({ id: uid(), name, icon, color, kind: 'gasto', order: i, system: name === 'Otros' }));
    DEFAULT_INCOME.forEach(([name, icon, color], i) => S.categories.push({ id: uid(), name, icon, color, kind: 'ingreso', order: i, system: name === 'Otros ingresos' }));
  }
  let S;
  try { S = JSON.parse(localStorage.getItem(KEY)) || freshState(); } catch (e) { S = freshState(); }
  S = Object.assign(freshState(), S);
  S.settings = Object.assign(freshState().settings, S.settings);
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); }
    catch (e) { alert('No se ha podido guardar: el almacenamiento del iPhone está lleno o bloqueado. Exporta una copia de seguridad.'); }
  }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

  // ======================================================================
  // Utilidades
  // ======================================================================
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (c, o) => S.settings.hide ? '•••• €' : E.fmt(c, o);
  const tint = (hex, a = '29') => hex + a;
  const badge = (icon, color, cls = '') => `<span class="badge ${cls}" style="background:${tint(color)}">${icon}</span>`;
  const byId = (arr) => Object.fromEntries(arr.map((x) => [x.id, x]));
  const accounts = () => [...S.accounts].sort((a, b) => a.order - b.order);
  const activeAccounts = () => accounts().filter((a) => !a.archived);
  const cats = (kind) => S.categories.filter((c) => c.kind === kind).sort((a, b) => a.order - b.order);
  const movsSorted = () => [...S.movements].sort((a, b) => (b.date + b.created).localeCompare(a.date + a.created));
  const accBalance = (a) => E.balance(a, S.movements);
  const invValue = (i) => E.invValue(i.id, S.movements);
  const invContrib = (i) => E.invContributed(i.id, S.movements);
  const breakdown = () => E.breakdown(S.accounts, S.investments, S.movements);
  const budgetOf = (catId) => S.budgets.find((b) => b.categoryId === catId);
  const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  function defaultAccount(kind) {
    const list = activeAccounts().filter((a) => a.kind === kind);
    return (list.find((a) => a.isDefault) || list[0] || {}).id || null;
  }
  function dayTitle(d) {
    const t = E.today();
    if (d === t) return 'Hoy';
    if (d === E.addDays(t, -1)) return 'Ayer';
    const dt = E.parseYMD(d);
    const wd = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'][dt.getDay()];
    const sameYear = d.slice(0, 4) === t.slice(0, 4);
    return `${capital(wd)} ${dt.getDate()} de ${E.MES[dt.getMonth()]}${sameYear ? '' : ' de ' + dt.getFullYear()}`;
  }
  const shortDate = (d) => { const dt = E.parseYMD(d); return `${dt.getDate()} ${E.MES_C[dt.getMonth()]}`; };
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2800);
  }
  function budgetStatus(catId, period = E.periodContaining(E.today(), 'mes')) {
    const b = budgetOf(catId);
    if (!b || !(b.limit > 0)) return null;
    const spent = S.movements.filter((m) => m.kind === 'gasto' && m.categoryId === catId && E.contains(period, m.date)).reduce((t, m) => t + m.amount, 0);
    const progress = spent / b.limit;
    return { limit: b.limit, spent, remaining: b.limit - spent, progress, level: progress >= 1 ? 2 : progress >= 0.8 ? 1 : 0 };
  }
  function goalCurrent(g, b) {
    if (g.kind === 'cuenta') { const a = S.accounts.find((x) => x.id === g.accountId); return a ? accBalance(a) : 0; }
    if (g.kind === 'ahorros') return b.ahorro;
    if (g.kind === 'patrimonio') return b.total;
    return g.manual || 0;
  }

  // ======================================================================
  // Iconos SVG de la interfaz
  // ======================================================================
  const I = (d, w = 2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const IC = {
    home: I('<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>'),
    list: I('<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1"/><circle cx="3.5" cy="12" r="1"/><circle cx="3.5" cy="18" r="1"/>'),
    plus: I('<path d="M12 5v14M5 12h14"/>', 2.6),
    pie: I('<path d="M21 12A9 9 0 1 1 12 3v9z"/><path d="M15 3.5A9 9 0 0 1 20.5 9H15z"/>'),
    user: I('<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>'),
    back: I('<path d="m15 18-6-6 6-6"/>', 2.4),
    chev: I('<path d="m9 18 6-6-6-6"/>', 2.2),
    left: I('<path d="m15 18-6-6 6-6"/>', 2.4), right: I('<path d="m9 18 6-6-6-6"/>', 2.4),
    eye: I('<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
    eyeOff: I('<path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6C3.7 8.4 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2"/>'),
    filter: I('<path d="M3 5h18l-7 8.5V20l-4-2v-4.5z"/>'),
    search: I('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>')
  };

  // ======================================================================
  // Estado de la interfaz
  // ======================================================================
  const UI = {
    tab: 'home', stack: [], menu: false, sheets: [], unlocked: !(S.settings.pinHash || S.settings.faceId), pin: '', faceTried: false, faceBusy: false,
    analysis: { g: 'mes', offset: 0 }, search: '', filter: null, onbStep: 0, planningSeg: 0, catKind: 'gasto'
  };
  const emptyFilter = () => ({ kinds: [], cats: [], methods: [], accs: [], from: '', to: '' });
  UI.filter = emptyFilter();
  const CHARTS = {};
  let chartSeq = 0;

  // ======================================================================
  // Gráficos SVG (interactivos: toca una barra o punto para ver el valor exacto)
  // ======================================================================
  function niceStep(range) {
    const raw = range / 4 || 1, p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
  }
  function axisEuro(v) {
    const a = Math.abs(v);
    if (a >= 1000) return `${v < 0 ? '-' : ''}${(a / 1000).toLocaleString('es-ES', { maximumFractionDigits: 1 })}k €`;
    return `${Math.round(v)} €`;
  }
  function scale(values, includeZero = true) {
    let min = Math.min(...values), max = Math.max(...values);
    if (includeZero) { min = Math.min(0, min); max = Math.max(0, max); }
    if (min === max) { max = max + 1; min = includeZero ? Math.min(0, min) : min - 1; }
    const step = niceStep(max - min);
    return { min: Math.floor(min / step) * step, max: Math.ceil(max / step) * step, step };
  }
  function chartHeader(id, title, sub, valueHtml) {
    return `<div class="ch-head"><div><h3>${title}</h3><div class="muted small">${sub}</div></div><div class="ch-val" id="${id}-v">${valueHtml}</div></div>`;
  }
  /** series: [{name,color,values[]}] · labels[] · mode 'bar' | 'line' */
  function cartesian({ title, sub, labels, series, mode = 'bar', signColor = false, includeZero = true }) {
    const id = 'ch' + (++chartSeq);
    const W = 340, H = 180, L = 46, R = 6, T = 10, B = 24;
    const all = series.flatMap((s) => s.values.map(E.euros));
    const sc = scale(all.length ? all : [0], includeZero);
    const y = (v) => T + (H - T - B) * (1 - (v - sc.min) / (sc.max - sc.min || 1));
    const n = labels.length, band = (W - L - R) / n;
    let g = '';
    for (let v = sc.min; v <= sc.max + 1e-9; v += sc.step) {
      g += `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text class="axis" x="${L - 6}" y="${y(v) + 3}" text-anchor="end">${axisEuro(v)}</text>`;
    }
    labels.forEach((lb, i) => { g += `<text class="axis" x="${L + band * i + band / 2}" y="${H - 6}" text-anchor="middle">${esc(lb)}</text>`; });
    if (mode === 'bar') {
      const k = series.length, bw = Math.min(26, (band * 0.7) / k);
      series.forEach((s, si) => s.values.forEach((c, i) => {
        const v = E.euros(c), x = L + band * i + band / 2 - (bw * k) / 2 + si * bw;
        const y0 = y(0), y1 = y(v), top = Math.min(y0, y1), h = Math.max(Math.abs(y0 - y1), c !== 0 ? 2 : 0);
        const col = signColor ? (c >= 0 ? 'var(--pos)' : 'var(--neg)') : s.color;
        g += `<rect data-i="${i}" x="${x + 1}" y="${top}" width="${bw - 2}" height="${h}" rx="${Math.min(6, (bw - 2) / 2)}" fill="${col}"/>`;
      }));
    } else {
      series.forEach((s) => {
        const pts = s.values.map((c, i) => [L + band * i + band / 2, y(E.euros(c))]);
        const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
        const area = `${line} L${pts[pts.length - 1][0]} ${y(Math.max(sc.min, 0))} L${pts[0][0]} ${y(Math.max(sc.min, 0))} Z`;
        g += `<defs><linearGradient id="${id}g" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${s.color}" stop-opacity=".3"/><stop offset="1" stop-color="${s.color}" stop-opacity="0"/></linearGradient></defs>`;
        g += `<path d="${area}" fill="url(#${id}g)"/><path d="${line}" fill="none" stroke="${s.color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
        pts.forEach((p, i) => { g += `<circle data-i="${i}" cx="${p[0]}" cy="${p[1]}" r="4.5" fill="var(--card)" stroke="${s.color}" stroke-width="2.5"/>`; });
      });
    }
    labels.forEach((_, i) => { g += `<rect class="hit" data-a="chartSel" data-arg="${id}|${i}" x="${L + band * i}" y="0" width="${band}" height="${H}"/>`; });
    CHARTS[id] = { labels, series, signColor };
    const last = n - 1;
    return `<div class="card chart-card" id="${id}">${chartHeader(id, title, sub, chartValue(id, last))}<div class="chart"><svg viewBox="0 0 ${W} ${H}">${g}</svg></div></div>`;
  }
  function chartValue(id, i) {
    const c = CHARTS[id];
    const vals = c.series.map((s) => {
      const v = s.values[i];
      const cls = c.signColor ? (v >= 0 ? 'pos' : 'neg') : '';
      const style = c.series.length > 1 ? ` style="color:${s.color}"` : '';
      return `<div class="num ${cls}"${style}>${money(v, { sign: c.signColor })}</div>`;
    }).join('');
    return `${vals}<div class="muted tiny">${esc(c.labels[i])}</div>`;
  }
  /** Anillo con trazos (cada porción es un arco de circunferencia). */
  function donut({ items, size = 190, centerTitle = 'Total', total }) {
    const id = 'ch' + (++chartSeq);
    const r = 70, C = 2 * Math.PI * r, sum = items.reduce((t, x) => t + x.value, 0) || 1;
    let off = 0, g = '';
    const gap = items.length > 1 ? 2.5 : 0;
    items.forEach((it, i) => {
      const len = (it.value / sum) * C;
      g += `<circle data-i="${i}" data-a="chartSel" data-arg="${id}|${i}" cx="90" cy="90" r="${r}" fill="none" stroke="${it.color}" stroke-width="26"
        stroke-dasharray="${Math.max(len - gap, 0.1)} ${C}" stroke-dashoffset="${-off}" transform="rotate(-90 90 90)" style="cursor:pointer"/>`;
      off += len;
    });
    CHARTS[id] = { donut: true, items, centerTitle, total: total ?? sum };
    return `<div class="donut-wrap ${size < 190 ? 'sm' : ''}" id="${id}"><svg viewBox="0 0 180 180">${g}</svg>
      <div class="donut-center" id="${id}-v">${donutCenter(id, -1)}</div></div>`;
  }
  function donutCenter(id, i) {
    const c = CHARTS[id], it = c.items[i];
    if (!it) return `<div class="muted tiny">${c.centerTitle}</div><div class="num" style="font-weight:800">${money(c.total, { whole: true })}</div>`;
    return `<div class="muted tiny" style="max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(it.label)}</div>
      <div class="num" style="font-weight:800">${money(it.value, { whole: true })}</div><div class="muted tiny">${E.pct(it.value / (c.total || 1) * 100)}</div>`;
  }
  function selectChart(arg) {
    const [id, si] = arg.split('|'), i = Number(si), c = CHARTS[id], root = document.getElementById(id);
    if (!c || !root) return;
    const sel = root.dataset.sel === si ? null : si;
    root.dataset.sel = sel ?? '';
    root.querySelectorAll('[data-i]').forEach((el) => { el.style.opacity = sel == null || el.dataset.i === sel ? 1 : 0.35; });
    const out = document.getElementById(id + '-v');
    if (c.donut) out.innerHTML = donutCenter(id, sel == null ? -1 : i);
    else out.innerHTML = chartValue(id, sel == null ? c.labels.length - 1 : i);
  }
  function sparkline(values) {
    if (values.length < 2) return '';
    const W = 300, H = 70, min = Math.min(...values), max = Math.max(...values), span = max - min || 1;
    const pts = values.map((v, i) => [(i / (values.length - 1)) * W, H - 6 - ((v - min) / span) * (H - 12)]);
    const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    return `<svg class="spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><defs><linearGradient id="spg" x1="0" x2="0" y1="0" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
      <path d="${line} L${W} ${H} L0 ${H} Z" fill="url(#spg)"/><path d="${line}" fill="none" stroke="#fff" stroke-width="2.5" vector-effect="non-scaling-stroke" stroke-linecap="round"/></svg>`;
  }

  // ======================================================================
  // Componentes
  // ======================================================================
  function movementMeta(m, C, A, V) {
    const cat = C[m.categoryId], src = A[m.src], dst = A[m.dst], inv = V[m.inv];
    switch (m.kind) {
      case 'gasto': return { icon: cat ? cat.icon : '💸', color: cat ? cat.color : '#FF453A', title: m.note || (cat ? cat.name : 'Gasto'),
        sub: [cat && cat.name, METHODS[m.method] && METHODS[m.method].title, src && src.name].filter(Boolean).join(' · '), amount: -m.amount, cls: '' };
      case 'ingreso': return { icon: cat ? cat.icon : '💰', color: cat ? cat.color : '#30D158', title: m.note || (cat ? cat.name : 'Ingreso'),
        sub: [cat && cat.name, METHODS[m.method] && METHODS[m.method].title, dst && dst.name].filter(Boolean).join(' · '), amount: m.amount, cls: 'pos', sign: true };
      case 'transferencia': return { icon: '🔄', color: '#0A84FF', title: `${src ? src.name : '?'} → ${dst ? dst.name : '?'}`,
        sub: m.note || 'Transferencia entre tus cuentas', amount: m.amount, cls: 'muted' };
      case 'compra': return { icon: inv ? INV_TYPES[inv.type].icon : '📈', color: '#BF5AF2', title: `Compra · ${inv ? inv.name : 'Inversión'}`,
        sub: src ? `Desde ${src.name}` : 'Alta de inversión existente', amount: m.amount, cls: 'muted' };
      case 'venta': return { icon: inv ? INV_TYPES[inv.type].icon : '📈', color: '#BF5AF2', title: `Venta · ${inv ? inv.name : 'Inversión'}`,
        sub: dst ? `A ${dst.name}` : 'Venta', amount: m.amount, cls: 'muted' };
      default: return { icon: '📊', color: '#BF5AF2', title: `Valoración · ${inv ? inv.name : 'Inversión'}`, sub: 'Cambio de valor de mercado',
        amount: m.amount, cls: m.amount >= 0 ? 'pos' : 'neg', sign: true };
    }
  }
  function movementRow(m, C, A, V) {
    const x = movementMeta(m, C, A, V);
    return `<button class="list-row tap" data-a="editMov" data-arg="${m.id}">${badge(x.icon, x.color, 'lg')}
      <div class="grow"><div class="t">${esc(x.title)}</div><div class="s">${esc(x.sub)}</div></div>
      <div class="r"><div class="amt num ${x.cls}">${money(x.amount, { sign: x.sign })}</div><div class="tiny muted">${shortDate(m.date)}</div></div></button>`;
  }
  const bar = (p, color) => `<div class="bar"><i style="width:${Math.max(0, Math.min(1, p)) * 100}%;background:${color}"></i></div>`;
  function budgetRow(c, st) {
    const color = st.level === 2 ? 'var(--neg)' : st.level === 1 ? '#FF9F0A' : c.color;
    return `<div style="display:flex;flex-direction:column;gap:8px"><div class="row-between">
      <div style="display:flex;gap:10px;align-items:center">${badge(c.icon, c.color)}<div><div style="font-weight:600;font-size:15px">${esc(c.name)}</div>
      <div class="small ${st.remaining >= 0 ? 'muted' : 'neg'}">${st.remaining >= 0 ? 'Quedan ' + money(st.remaining) : 'Excedido en ' + money(-st.remaining)}</div></div></div>
      <div style="text-align:right"><div class="num" style="font-weight:700">${money(st.spent)}</div><div class="small muted">de ${money(st.limit)}</div></div></div>${bar(st.progress, color)}</div>`;
  }
  function goalCard(g, cur, framed = true) {
    const p = g.target > 0 ? cur / g.target : 0;
    let foot;
    if (p >= 1) foot = '<span class="pos" style="font-weight:600">🎉 ¡Objetivo conseguido!</span>';
    else if (g.deadline) {
      const now = E.parseYMD(E.today()), dl = E.parseYMD(g.deadline);
      const months = Math.max(0, (dl.getFullYear() - now.getFullYear()) * 12 + dl.getMonth() - now.getMonth());
      const dlTxt = `${E.MES_C[dl.getMonth()]} ${dl.getFullYear()}`;
      foot = months > 0 ? `Hasta ${dlTxt} · ${money(Math.ceil((g.target - cur) / months), { whole: true })}/mes` : `Fecha límite: ${dlTxt}`;
    } else foot = GOAL_KINDS[g.kind][0];
    return `<button class="${framed ? 'card' : ''} tap" data-a="editGoal" data-arg="${g.id}" style="text-align:left;display:flex;flex-direction:column;gap:9px;width:100%;${framed ? 'min-width:220px' : 'padding:4px 0'}">
      <div class="row-between">${badge(g.icon, g.color)}<b style="color:${g.color}">${E.pct(Math.min(p, 9.99) * 100)}</b></div>
      <div style="font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(g.name)}</div>${bar(p, g.color)}
      <div class="row-between small"><b class="num">${money(cur)}</b><span class="muted">de ${money(g.target, { whole: true })}</span></div>
      <div class="tiny muted">${foot}</div></button>`;
  }
  const empty = (e, title, msg) => `<div class="empty"><div class="e">${e}</div><b>${title}</b>${msg}</div>`;
  function head(title, actions = '', back = false) {
    if (back) return `<div class="sub-head"><button class="back link" data-a="pop" style="display:flex;align-items:center;width:80px">${IC.back}<span>Atrás</span></button>
      <h1>${esc(title)}</h1><div class="head-actions" style="width:80px;justify-content:flex-end">${actions}</div></div>`;
    return `<div class="page-head"><h1>${esc(title)}</h1><div class="head-actions">${actions}</div></div>`;
  }
  const eyeBtn = () => `<button class="icon-btn" data-a="toggleHide" aria-label="Ocultar importes">${S.settings.hide ? IC.eyeOff : IC.eye}</button>`;

  // ======================================================================
  // Páginas
  // ======================================================================
  function pageHome() {
    const t = E.today(), b = breakdown(), month = E.periodContaining(t, 'mes');
    const sum = E.summary(month, S.accounts, S.movements, t);
    const series = E.daysOf(month, t).map((d) => E.netWorthBefore(S.accounts, S.movements, E.addDays(d, 1)));
    const C = byId(S.categories), A = byId(S.accounts), V = byId(S.investments);
    const loc = (title, icon, color, cents, action, arg = '') => `<button class="loc tap" data-a="${action}" data-arg="${arg}">
      <div class="row-between">${badge(icon, color)}<span class="small muted" style="font-weight:600">${b.total > 0 ? E.pct(cents / b.total * 100) : ''}</span></div>
      <div class="small muted">${title}</div><div class="amount num">${money(cents)}</div></button>`;
    const slices = [['Efectivo', b.efectivo, KIND_META.efectivo.color], ['Bancos', b.banco, KIND_META.banco.color],
      ['Inversiones', b.inversiones, '#BF5AF2'], ['Ahorros', b.ahorro, KIND_META.ahorro.color]]
      .filter((x) => x[1] > 0).map(([label, value, color]) => ({ label, value, color }));
    const posTotal = slices.reduce((x, s) => x + s.value, 0);
    const budgets = cats('gasto').map((c) => [c, budgetStatus(c.id)]).filter((x) => x[1]).sort((a, b2) => b2[1].progress - a[1].progress).slice(0, 3);
    const recent = movsSorted().slice(0, 5);
    const needsBackup = S.movements.length >= 10 && (!S.settings.lastBackup || (Date.now() - S.settings.lastBackup) > 30 * 864e5);

    return `${head('Mi patrimonio', eyeBtn())}<div class="stack">
      <div class="hero"><div class="label">Patrimonio total</div><div class="big num rounded">${money(b.total)}</div>
        <span class="pill">${sum.nwChange >= 0 ? '↗' : '↘'} ${money(sum.nwChange, { sign: true })}${sum.nwChangePct != null ? ` (${E.pct(sum.nwChangePct, 1, true)})` : ''} <span style="opacity:.8">este mes</span></span>
        ${sparkline(series)}</div>
      <div class="quick">
        <button data-a="newMov" data-arg="gasto"><span class="dot" style="background:#FF453A">−</span>Añadir gasto</button>
        <button data-a="newMov" data-arg="ingreso"><span class="dot" style="background:#30D158">+</span>Añadir ingreso</button>
        <button data-a="newMov" data-arg="transferencia"><span class="dot" style="background:#0A84FF;font-size:18px">⇄</span>Transferir</button></div>
      ${needsBackup ? `<button class="card tap" data-a="push" data-arg="backup" style="text-align:left;display:flex;gap:12px;align-items:center">${badge('💾', '#FF9F0A', 'lg')}
        <div><b>Haz una copia de seguridad</b><div class="small muted">Guárdala en Archivos o iCloud Drive por si cambias de móvil.</div></div></button>` : ''}
      <div class="grid2">
        ${loc('Efectivo', KIND_META.efectivo.icon, KIND_META.efectivo.color, b.efectivo, 'push', 'accounts:efectivo')}
        ${loc('Cuentas bancarias', KIND_META.banco.icon, KIND_META.banco.color, b.banco, 'push', 'accounts:banco')}
        ${loc('Inversiones', '📈', '#BF5AF2', b.inversiones, 'push', 'investments')}
        ${loc('Ahorros', KIND_META.ahorro.icon, KIND_META.ahorro.color, b.ahorro, 'push', 'accounts:ahorro')}</div>
      <div class="card"><h3 style="margin:0 0 12px">Distribución del patrimonio</h3>
        ${slices.length ? `<div style="display:flex;gap:16px;align-items:center">${donut({ items: slices, size: 140 })}
          <div class="legend" style="flex:1">${slices.map((s) => `<div class="li"><i class="sw" style="background:${s.color}"></i><span style="flex:1">${s.label}</span><b class="num">${E.pct(s.value / posTotal * 100)}</b></div>`).join('')}</div></div>`
          : '<div class="muted small">Aún no hay saldo positivo que repartir.</div>'}</div>
      <button class="card tap" data-a="tab" data-arg="analysis" style="text-align:left;display:flex;flex-direction:column;gap:12px">
        <div class="row-between"><h3 style="margin:0">Este mes</h3><span class="link">Ver análisis ›</span></div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">
          <div><div class="small muted">Ingresos</div><b class="num pos">${money(sum.income)}</b></div>
          <div><div class="small muted">Gastos</div><b class="num neg">${money(sum.expenses)}</b></div>
          <div><div class="small muted">Ahorro</div><b class="num accent">${money(sum.savings)}</b></div></div>
        ${sum.savingsRate != null ? `<div class="small muted">Has ahorrado el ${E.pct(sum.savingsRate)} de lo que has ingresado.</div>` : ''}</button>
      ${budgets.length ? `<div class="section-title"><h2>Presupuestos</h2><button class="link" data-a="push" data-arg="planning:0">Ver todos</button></div>
        <div class="card" style="display:flex;flex-direction:column;gap:16px">${budgets.map(([c, st]) => budgetRow(c, st)).join('')}</div>` : ''}
      ${S.goals.length ? `<div class="section-title"><h2>Objetivos de ahorro</h2><button class="link" data-a="push" data-arg="planning:1">Ver todos</button></div>
        <div class="chips" style="gap:12px">${S.goals.map((g) => goalCard(g, goalCurrent(g, b))).join('')}</div>` : ''}
      <div class="section-title"><h2>Últimos movimientos</h2><button class="link" data-a="tab" data-arg="movements">Ver todos</button></div>
      <div class="card flush">${recent.length ? recent.map((m) => movementRow(m, C, A, V)).join('') : empty('🧾', 'Sin movimientos todavía', 'Pulsa «+» para registrar tu primer gasto o ingreso.')}</div>
    </div>`;
  }

  function filterActive(f) { return f.kinds.length + f.cats.length + f.methods.length + f.accs.length + (f.from || f.to ? 1 : 0); }
  function matches(m, f, q, C, A, V) {
    if (f.kinds.length && !f.kinds.includes(m.kind)) return false;
    if (f.cats.length && !f.cats.includes(m.categoryId)) return false;
    if (f.methods.length && !f.methods.includes(m.method)) return false;
    if (f.accs.length && !f.accs.includes(m.src) && !f.accs.includes(m.dst)) return false;
    if (f.from && m.date < f.from) return false;
    if (f.to && m.date > f.to) return false;
    if (q) {
      const x = movementMeta(m, C, A, V);
      if (!(x.title + ' ' + x.sub + ' ' + (m.note || '') + ' ' + E.fmt(m.amount)).toLowerCase().includes(q)) return false;
    }
    return true;
  }
  function pageMovements() {
    const nf = filterActive(UI.filter);
    return `${head('Movimientos', `<button class="icon-btn ${nf ? 'active' : ''}" data-a="openFilters" aria-label="Filtros">${IC.filter}</button>`)}
      <div class="card" style="padding:9px 12px;display:flex;gap:8px;align-items:center;margin-bottom:10px">
        <span class="muted" style="width:18px;height:18px;display:block">${IC.search}</span>
        <input id="search" type="search" placeholder="Buscar movimientos" value="${esc(UI.search)}" style="flex:1;border:0;outline:0;background:transparent;font-size:16px"></div>
      <div id="movResults">${movementsResults()}</div>`;
  }
  function movementsResults() {
    const C = byId(S.categories), A = byId(S.accounts), V = byId(S.investments);
    const q = UI.search.trim().toLowerCase(), f = UI.filter, nf = filterActive(f);
    const list = movsSorted().filter((m) => matches(m, f, q, C, A, V));
    const groups = [];
    for (const m of list) { if (!groups.length || groups[groups.length - 1][0] !== m.date) groups.push([m.date, []]); groups[groups.length - 1][1].push(m); }
    const inc = list.filter((m) => m.kind === 'ingreso').reduce((t, m) => t + m.amount, 0);
    const exp = list.filter((m) => m.kind === 'gasto').reduce((t, m) => t + m.amount, 0);
    return `${nf || q ? `<div class="card row-between" style="margin-bottom:6px"><div><b>${list.length} movimientos</b><div class="small muted">Ingresos ${money(inc)} · Gastos ${money(exp)}</div></div>
        ${nf ? '<button class="link small" data-a="clearFilters">Quitar filtros</button>' : ''}</div>` : ''}
      ${!S.movements.length ? `<div class="card">${empty('🧾', 'Aún no hay movimientos', 'Todo lo que registres (gastos, ingresos, transferencias e inversiones) aparecerá aquí.')}</div>`
        : !list.length ? `<div class="card">${empty('🔍', 'Sin resultados', 'Prueba con otra búsqueda o quita los filtros.')}</div>` : ''}
      ${groups.map(([d, items]) => {
        const net = items.reduce((t, m) => t + E.netWorthEffect(m), 0);
        return `<div class="day-head"><span>${dayTitle(d)}</span><span class="num">${net ? money(net, { sign: true }) : ''}</span></div>
          <div class="card flush">${items.map((m) => movementRow(m, C, A, V)).join('')}</div>`;
      }).join('')}`;
  }

  function pageAnalysis() {
    const t = E.today(), { g, offset } = UI.analysis;
    const p = E.shift(E.periodContaining(t, g), offset), periods = E.trailing(p, 6);
    const sums = periods.map((x) => E.summary(x, S.accounts, S.movements, t));
    const cur = sums[5], prev = E.summary(E.shift(p, -1), S.accounts, S.movements, t);
    const C = byId(S.categories);
    const catInfo = Object.fromEntries(S.categories.map((c) => [c.id, { name: c.name, budget: (budgetOf(c.id) || {}).limit }]));
    const ins = E.insights(cur, prev, catInfo, t);
    const labels = periods.map(E.shortLabel);
    const top = Object.entries(cur.byCat).sort((a, b) => b[1] - a[1])[0];
    const kpi = (title, value, change, goodUp, icon, color, foot) => {
      const good = change != null && (change >= 0) === goodUp;
      return `<div class="kpi"><div class="row-between">${badge(icon, color)}${change != null ? `<span class="delta ${good ? 'good' : 'bad'}">${E.pct(change, 0, true)}</span>` : ''}</div>
        <div class="small muted">${title}</div><div class="v num">${value}</div>${foot ? `<div class="tiny muted">${foot}</div>` : ''}</div>`;
    };
    const items = Object.entries(cur.byCat).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).map(([k, v]) => {
      const c = C[k]; return { id: k, label: c ? c.name : 'Sin categoría', icon: c ? c.icon : '❔', color: c ? c.color : '#8E8E93', value: v, budget: c && (budgetOf(c.id) || {}).limit };
    });
    const segs = [['mes', 'Mensual'], ['trimestre', 'Trimestral'], ['semestre', 'Semestral'], ['anio', 'Anual']];
    return `${head('Análisis', eyeBtn())}<div class="stack">
      <div class="seg">${segs.map(([k, l]) => `<button class="${g === k ? 'on' : ''}" data-a="anaG" data-arg="${k}">${l}</button>`).join('')}</div>
      <div class="card row-between" style="padding:6px">
        <button class="icon-btn" style="box-shadow:none" data-a="anaOff" data-arg="-1" aria-label="Anterior">${IC.left}</button>
        <div style="text-align:center"><b>${capital(E.longLabel(p))}</b><div class="tiny muted">${E.contains(p, t) ? 'Periodo actual' : 'Comparado con el periodo anterior'}</div></div>
        <button class="icon-btn" style="box-shadow:none;${offset >= 0 ? 'opacity:.3;pointer-events:none' : ''}" data-a="anaOff" data-arg="1" aria-label="Siguiente">${IC.right}</button></div>
      ${!S.movements.length ? `<div class="card">${empty('📊', 'Sin datos que analizar', 'Cuando registres ingresos y gastos, aquí verás tus estadísticas y comparativas reales.')}</div>` : ''}
      <div class="grid2">
        ${kpi('Ingresos', money(cur.income), E.pctChange(prev.income, cur.income), true, '⬇️', '#30D158')}
        ${kpi('Gastos', money(cur.expenses), E.pctChange(prev.expenses, cur.expenses), false, '⬆️', '#FF453A')}
        ${kpi('Diferencia', money(cur.savings, { sign: true }), null, true, '⚖️', '#5E5CE6', 'Antes: ' + money(prev.savings, { sign: true }))}
        ${kpi('Porcentaje de ahorro', cur.savingsRate != null ? E.pct(cur.savingsRate, 1) : '—', null, true, '🐷', '#30B0C7', prev.savingsRate != null ? 'Antes: ' + E.pct(prev.savingsRate, 1) : 'Sin ingresos antes')}
        ${kpi('Patrimonio', money(cur.nwEnd), cur.nwChangePct, true, '🏛️', '#BF5AF2', money(cur.nwChange, { sign: true }) + ' en el periodo')}
        ${kpi('Mayor gasto', top ? esc((C[top[0]] || { name: 'Sin categoría' }).name) : '—', null, false, '👑', '#FF9F0A', top ? money(top[1]) : 'Sin gastos')}</div>
      ${ins.length ? `<div class="section-title"><h2>Resumen automático</h2></div>${ins.map((x) => `<div class="insight ${x.tone}"><span class="ic">${x.icon}</span><span>${esc(x.text)}</span></div>`).join('')}` : ''}
      <div class="card"><h3 style="margin:0 0 12px">Gastos por categoría</h3>
        ${items.length ? `${donut({ items, total: cur.expenses })}<div style="display:flex;flex-direction:column;gap:12px;margin-top:16px">${items.map((it) => `
          <div style="display:flex;flex-direction:column;gap:6px"><div style="display:flex;align-items:center;gap:10px">${badge(it.icon, it.color)}
          <span style="flex:1">${esc(it.label)}</span><span class="small muted">${E.pct(it.value / cur.expenses * 100)}</span><b class="num">${money(it.value)}</b></div>
          ${g === 'mes' && it.budget ? `${bar(it.value / it.budget, it.value > it.budget ? 'var(--neg)' : it.color)}<div class="tiny muted">${money(it.value)} de ${money(it.budget)} presupuestados</div>` : ''}</div>`).join('')}</div>`
          : '<div class="muted small">No hay gastos en este periodo.</div>'}</div>
      ${cartesian({ title: 'Evolución de gastos', sub: 'Últimos 6 periodos · toca una barra', labels, series: [{ name: 'Gastos', color: '#FF453A', values: sums.map((s) => s.expenses) }] })}
      ${cartesian({ title: 'Evolución de ingresos', sub: 'Últimos 6 periodos', labels, series: [{ name: 'Ingresos', color: '#30D158', values: sums.map((s) => s.income) }] })}
      ${cartesian({ title: 'Ingresos vs. gastos', sub: 'Verde ingresos · rojo gastos', labels, series: [{ name: 'Ingresos', color: '#30D158', values: sums.map((s) => s.income) }, { name: 'Gastos', color: '#FF453A', values: sums.map((s) => s.expenses) }] })}
      ${cartesian({ title: 'Ahorro por periodo', sub: 'Ingresos − gastos', labels, signColor: true, series: [{ name: 'Ahorro', color: '#5E5CE6', values: sums.map((s) => s.savings) }] })}
      ${cartesian({ title: 'Evolución del patrimonio', sub: 'Al cierre de cada periodo', labels, mode: 'line', includeZero: false, series: [{ name: 'Patrimonio', color: '#5E5CE6', values: sums.map((s) => s.nwEnd) }] })}
    </div>`;
  }

  function pageProfile() {
    const hasDemo = S.accounts.some((a) => a.isDemo) || S.movements.some((m) => m.isDemo);
    const row = (icon, color, title, action, arg = '', right = '›') => `<button class="list-row tap" data-a="${action}" data-arg="${arg}">${badge(icon, color)}<div class="grow"><div class="t" style="font-weight:500">${title}</div></div><span class="muted">${right}</span></button>`;
    const sw = (title, icon, color, on, action) => `<div class="list-row">${badge(icon, color)}<div class="grow"><div class="t" style="font-weight:500">${title}</div></div>
      <label class="switch"><input type="checkbox" data-a="${action}" ${on ? 'checked' : ''}><i></i></label></div>`;
    return `${head('Perfil')}<div class="stack">
      <div class="card" style="display:flex;gap:14px;align-items:center"><span class="badge xl" style="background:var(--hero);color:#fff;font-weight:800">€</span>
        <div><b style="font-size:17px">Mis Finanzas</b><div class="small muted">${S.movements.length} movimientos · ${activeAccounts().length} cuentas</div></div></div>
      <div><div class="group-label">Gestión</div><div class="card flush">
        ${row('🏦', '#0A84FF', 'Cuentas y efectivo', 'push', 'accounts')}${row('🗂️', '#FF9F0A', 'Categorías', 'push', 'categories')}
        ${row('📈', '#BF5AF2', 'Inversiones', 'push', 'investments')}${row('📊', '#30B0C7', 'Presupuestos', 'push', 'planning:0')}
        ${row('🎯', '#5E5CE6', 'Objetivos de ahorro', 'push', 'planning:1')}</div></div>
      <div><div class="group-label">Preferencias</div><div class="card" style="display:flex;flex-direction:column;gap:12px">
        <div class="small muted">Apariencia</div>
        <div class="seg">${[['system', 'Automático'], ['light', 'Claro'], ['dark', 'Oscuro']].map(([k, l]) => `<button class="${S.settings.theme === k ? 'on' : ''}" data-a="theme" data-arg="${k}">${l}</button>`).join('')}</div></div>
        <div class="card flush" style="margin-top:10px">${sw('Ocultar importes', '🙈', '#8E8E93', S.settings.hide, 'toggleHide')}
        ${sw('Desbloquear con Face ID', '🙂', '#0A84FF', !!S.settings.faceId, 'toggleFace')}
        ${sw('Código de respaldo', '🔒', '#30D158', !!S.settings.pinHash, 'togglePin')}</div>
        <div class="group-foot">Al abrir la app o volver a ella se pide Face ID. El código de 4 cifras sirve de respaldo si Face ID falla. Tus datos se guardan solo en este iPhone.</div></div>
      <div><div class="group-label">Datos</div><div class="card flush">
        ${row('💾', '#FF9F0A', 'Copia de seguridad', 'push', 'backup')}${row('🔗', '#64D2FF', 'Integraciones y automatizaciones', 'push', 'integrations')}
        ${row('📱', '#5E5CE6', 'Cómo instalar la app', 'push', 'install')}</div></div>
      <div><div class="group-label">Desarrollo y datos</div><div class="card flush">
        ${DEV_MODE ? row('🪄', '#BF5AF2', 'Cargar datos de demostración', 'demoLoad', '', '') : ''}
        ${hasDemo ? row('🧹', '#FF453A', '<span class="neg">Eliminar datos de demostración</span>', 'demoRemove', '', '') : ''}
        ${row('⚠️', '#FF453A', '<span class="neg">Borrar todos mis datos</span>', 'eraseAll', '', '')}</div>
        <div class="group-foot">Si alguna vez aparecen datos «(demo)», este botón los elimina sin tocar tus movimientos reales.</div></div>
      <div class="muted small" style="text-align:center">Versión 1.0 · Funciona sin conexión</div></div>`;
  }

  function pageAccounts(filter) {
    const kinds = filter ? [filter] : ['efectivo', 'banco', 'ahorro'];
    const row = (a) => `<button class="list-row tap" data-a="editAccount" data-arg="${a.id}" style="${a.archived ? 'opacity:.55' : ''}">${badge(a.icon, a.color, 'lg')}
      <div class="grow"><div class="t">${esc(a.name)} ${a.isDefault ? '<span class="chip on" style="padding:2px 7px;font-size:11px">Principal</span>' : ''}</div>
      <div class="s">${S.movements.filter((m) => m.src === a.id || m.dst === a.id).length} movimientos</div></div><b class="num">${money(accBalance(a))}</b></button>`;
    const archived = accounts().filter((a) => a.archived && (!filter || a.kind === filter));
    return `${head(filter ? KIND_META[filter].plural : 'Cuentas', `<button class="icon-btn" data-a="newAccount" data-arg="${filter || 'banco'}" aria-label="Nueva cuenta">${IC.plus}</button>`, true)}<div class="stack">
      ${kinds.map((k) => { const items = activeAccounts().filter((a) => a.kind === k);
        return `<div><div class="day-head" style="margin:0 6px 6px"><span>${KIND_META[k].plural}</span><span class="num">${money(items.reduce((t, a) => t + accBalance(a), 0))}</span></div>
          <div class="card flush">${items.length ? items.map(row).join('') : '<div class="list-row muted">No tienes cuentas de este tipo.</div>'}</div></div>`; }).join('')}
      ${archived.length ? `<div><div class="day-head" style="margin:0 6px 6px"><span>Archivadas</span></div><div class="card flush">${archived.map(row).join('')}</div></div>` : ''}
      <div class="muted small" style="padding:0 6px">Toca una cuenta para editarla o cuadrar su saldo con el de tu banco.</div></div>`;
  }

  function pageInvestments() {
    const inv = [...S.investments].sort((a, b) => a.name.localeCompare(b.name));
    const contrib = inv.reduce((t, i) => t + invContrib(i), 0), value = inv.reduce((t, i) => t + invValue(i), 0), profit = value - contrib;
    const byType = Object.entries(inv.reduce((o, i) => { o[i.type] = (o[i.type] || 0) + invValue(i); return o; }, {}))
      .filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ label: INV_TYPES[k].title, value: v, color: INV_TYPES[k].color }));
    return `${head('Inversiones', `<button class="icon-btn" data-a="newInvestment" aria-label="Nueva inversión">${IC.plus}</button>`, true)}<div class="stack">
      <div class="card"><div class="small muted">Valor actual de la cartera</div><div class="num rounded" style="font-size:34px;font-weight:800">${money(value)}</div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:10px 0">
          <div><div class="tiny muted">Capital aportado</div><b class="num">${money(contrib)}</b></div>
          <div><div class="tiny muted">Beneficio / pérdida</div><b class="num ${profit >= 0 ? 'pos' : 'neg'}">${money(profit, { sign: true })}</b></div>
          <div><div class="tiny muted">Rentabilidad</div><b class="num ${profit >= 0 ? 'pos' : 'neg'}">${contrib > 0 ? E.pct(profit / contrib * 100, 2, true) : '—'}</b></div></div>
        <div class="small muted">El capital aportado es el dinero que has puesto tú. El beneficio o pérdida es lo que ha generado el mercado.</div></div>
      ${byType.length ? `<div class="card"><h3 style="margin:0 0 12px">Distribución de la cartera</h3><div style="display:flex;gap:16px;align-items:center">${donut({ items: byType, size: 140 })}
        <div class="legend" style="flex:1">${byType.map((s) => `<div class="li"><i class="sw" style="background:${s.color}"></i><span style="flex:1">${s.label}</span><b>${E.pct(s.value / value * 100)}</b></div>`).join('')}</div></div></div>` : ''}
      <div class="section-title"><h2>Posiciones</h2><button class="link" data-a="newInvestment">Añadir</button></div>
      <div class="card flush">${inv.length ? inv.map((i) => { const v = invValue(i), c = invContrib(i), pr = v - c;
        return `<button class="list-row tap" data-a="push" data-arg="investment:${i.id}">${badge(INV_TYPES[i.type].icon, INV_TYPES[i.type].color, 'lg')}
          <div class="grow"><div class="t">${esc(i.name)}</div><div class="s">${[INV_TYPES[i.type].title, i.platform].filter(Boolean).map(esc).join(' · ')}</div></div>
          <div class="r"><div class="amt num">${money(v)}</div><div class="tiny num ${pr >= 0 ? 'pos' : 'neg'}">${money(pr, { sign: true })}${c > 0 ? ` (${E.pct(pr / c * 100, 1, true)})` : ''}</div></div></button>`; }).join('')
        : empty('📈', 'Sin inversiones', 'Añade tus ETFs, acciones, cripto o fondos. Comprar un activo mueve dinero de tu cuenta a inversiones: no cuenta como gasto.')}</div></div>`;
  }

  function pageInvestment(id) {
    const i = S.investments.find((x) => x.id === id);
    if (!i) { UI.stack.pop(); return pageCurrent(); }
    const movs = S.movements.filter((m) => m.inv === id).sort((a, b) => (a.date + a.created).localeCompare(b.date + b.created));
    const v = invValue(i), c = invContrib(i), pr = v - c;
    let val = 0, con = 0;
    const pts = movs.map((m) => { if (m.kind === 'compra') { val += m.amount; con += m.amount; } else if (m.kind === 'venta') { val -= m.amount; con -= m.amount; } else val += m.amount; return [m.date, val, con]; });
    const C = byId(S.categories), A = byId(S.accounts), V = byId(S.investments);
    const act = (label, icon, color, kind) => `<button class="loc tap" data-a="invOp" data-arg="${id}|${kind}" style="align-items:center;text-align:center;padding:12px 4px">
      <span class="dot" style="width:40px;height:40px;border-radius:20px;display:grid;place-items:center;background:${color};color:#fff;font-weight:800">${icon}</span><span class="small" style="font-weight:600">${label}</span></button>`;
    return `${head(i.name, `<button class="link" data-a="editInvestment" data-arg="${id}">Editar</button>`, true)}<div class="stack">
      <div class="card"><div class="small muted">Valor actual</div><div class="num rounded" style="font-size:34px;font-weight:800">${money(v)}</div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:8px">
          <div><div class="tiny muted">Aportado</div><b class="num">${money(c)}</b></div>
          <div><div class="tiny muted">Beneficio</div><b class="num ${pr >= 0 ? 'pos' : 'neg'}">${money(pr, { sign: true })}</b></div>
          <div><div class="tiny muted">Rentabilidad</div><b class="num ${pr >= 0 ? 'pos' : 'neg'}">${c > 0 ? E.pct(pr / c * 100, 2, true) : '—'}</b></div></div>
        ${i.lastValuation ? `<div class="tiny muted" style="margin-top:8px">Última actualización de valor: ${dayTitle(i.lastValuation).toLowerCase()}</div>` : ''}</div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px">${act('Comprar', '+', '#30D158', 'compra')}${act('Vender', '−', '#FF453A', 'venta')}${act('Actualizar valor', '↻', '#0A84FF', 'valoracion')}</div>
      ${pts.length > 1 ? cartesian({ title: 'Valor vs. aportado', sub: 'Morado: valor · gris: aportado', labels: pts.map((p) => shortDate(p[0])), mode: 'line', includeZero: false,
        series: [{ name: 'Valor', color: '#5E5CE6', values: pts.map((p) => p[1]) }, { name: 'Aportado', color: '#8E8E93', values: pts.map((p) => p[2]) }] }) : ''}
      <div class="card flush"><div class="list-row"><span class="muted" style="flex:1">Tipo</span><b>${INV_TYPES[i.type].title}</b></div>
        <div class="list-row"><span class="muted" style="flex:1">Plataforma</span><b>${esc(i.platform || '—')}</b></div>
        ${i.symbol ? `<div class="list-row"><span class="muted" style="flex:1">ISIN / ticker</span><b>${esc(i.symbol)}</b></div>` : ''}</div>
      <div class="section-title"><h2>Historial</h2></div>
      <div class="card flush">${[...movs].reverse().map((m) => movementRow(m, C, A, V)).join('') || '<div class="list-row muted">Sin movimientos</div>'}</div>
      <button class="btn danger" data-a="deleteInvestment" data-arg="${id}">Eliminar inversión</button>
      <div class="muted small" style="padding:0 6px">Al eliminarla se borran también sus compras, ventas y valoraciones, y los saldos se recalculan como si no hubieran existido.</div></div>`;
  }

  function pagePlanning() {
    const seg = UI.planningSeg, b = breakdown();
    let body;
    if (seg === 0) {
      const ex = cats('gasto'), withB = ex.map((c) => [c, budgetStatus(c.id)]).filter((x) => x[1]);
      const lim = withB.reduce((t, x) => t + x[1].limit, 0), sp = withB.reduce((t, x) => t + x[1].spent, 0);
      body = `${withB.length ? `<div class="card"><div class="small muted">Total presupuestado este mes</div>
        <div style="display:flex;gap:8px;align-items:baseline;margin:4px 0 10px"><b class="num" style="font-size:26px">${money(sp)}</b><span class="muted">de ${money(lim)}</span></div>
        ${bar(lim ? sp / lim : 0, sp > lim ? 'var(--neg)' : 'var(--accent)')}<div class="small muted" style="margin-top:8px">${sp <= lim ? 'Te quedan ' + money(lim - sp) : 'Te has pasado ' + money(sp - lim)}</div></div>` : ''}
        <div class="group-label" style="margin-top:0">Límites mensuales por categoría</div>
        <div class="card" style="display:flex;flex-direction:column;gap:16px">${ex.map((c) => { const st = budgetStatus(c.id);
          return `<button class="tap" data-a="editBudget" data-arg="${c.id}" style="text-align:left">${st ? budgetRow(c, st)
            : `<div class="row-between"><div style="display:flex;gap:10px;align-items:center">${badge(c.icon, c.color)}<span>${esc(c.name)}</span></div><span class="muted small">Sin límite ＋</span></div>`}</button>`; }).join('')}</div>
        <div class="group-foot">Toca una categoría para fijar su límite. La app te avisa al llegar al 80 % y al 100 %.</div>`;
    } else {
      body = `${S.goals.length ? S.goals.map((g) => `<div class="card">${goalCard(g, goalCurrent(g, b), false)}</div>`).join('')
        : `<div class="card">${empty('🎯', 'Sin objetivos', 'Crea objetivos como «Fondo de emergencia» o «Viaje». Su progreso se actualiza solo con tus saldos.')}</div>`}
        <button class="btn" data-a="newGoal">＋ Nuevo objetivo</button>`;
    }
    return `${head(seg === 0 ? 'Presupuestos' : 'Objetivos', '', true)}<div class="stack">
      <div class="seg"><button class="${seg === 0 ? 'on' : ''}" data-a="planSeg" data-arg="0">Presupuestos</button><button class="${seg === 1 ? 'on' : ''}" data-a="planSeg" data-arg="1">Objetivos</button></div>${body}</div>`;
  }

  function pageCategories() {
    const k = UI.catKind, items = cats(k);
    return `${head('Categorías', `<button class="icon-btn" data-a="newCategory" data-arg="${k}" aria-label="Nueva categoría">${IC.plus}</button>`, true)}<div class="stack">
      <div class="seg"><button class="${k === 'gasto' ? 'on' : ''}" data-a="catKind" data-arg="gasto">Gastos</button><button class="${k === 'ingreso' ? 'on' : ''}" data-a="catKind" data-arg="ingreso">Ingresos</button></div>
      <div class="card flush">${items.map((c, idx) => `<div class="list-row"><button class="tap" data-a="editCategory" data-arg="${c.id}" style="display:flex;gap:12px;align-items:center;flex:1;text-align:left">${badge(c.icon, c.color)}
        <span class="grow">${esc(c.name)}</span><span class="tiny muted">${S.movements.filter((m) => m.categoryId === c.id).length}</span></button>
        <button class="muted" data-a="moveCat" data-arg="${c.id}|-1" style="padding:6px;${idx === 0 ? 'visibility:hidden' : ''}" aria-label="Subir">▲</button>
        <button class="muted" data-a="moveCat" data-arg="${c.id}|1" style="padding:6px;${idx === items.length - 1 ? 'visibility:hidden' : ''}" aria-label="Bajar">▼</button></div>`).join('')}</div>
      <div class="muted small" style="padding:0 6px">Toca para editar o eliminar. Usa las flechas para reordenar. Los movimientos de una categoría eliminada pasan a «${k === 'gasto' ? 'Otros' : 'Otros ingresos'}».</div></div>`;
  }

  function pageBackup() {
    const last = S.settings.lastBackup ? new Date(S.settings.lastBackup).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }) : 'nunca';
    return `${head('Copia de seguridad', '', true)}<div class="stack">
      <div class="card small">Tus datos viven solo dentro de esta app en tu iPhone. Guarda una copia de vez en cuando (por ejemplo, una vez al mes) en <b>Archivos › iCloud Drive</b>, en tu correo o donde prefieras.
        <div class="muted" style="margin-top:8px">Última copia: ${last}</div></div>
      <button class="btn" data-a="exportBackup">💾 Guardar copia de seguridad</button>
      <label class="btn ghost" style="cursor:pointer">📂 Restaurar desde una copia<input id="importFile" type="file" accept="application/json,.json" style="display:none"></label>
      <button class="btn ghost" data-a="exportCSV">📄 Exportar movimientos a CSV (Excel)</button>
      <div class="card small"><b>Importante</b><div class="muted" style="margin-top:4px">Si borras el icono de la app de la pantalla de inicio, iOS borra también sus datos. Antes de borrarla o de cambiar de iPhone, guarda una copia y restáurala después.</div></div></div>`;
  }

  function pageIntegrations() {
    const r = (title, st, ok, txt) => `<div class="list-row" style="flex-direction:column;align-items:stretch;gap:4px"><div class="row-between"><b style="font-size:15px">${title}</b>
      <span class="delta ${ok ? 'good' : 'bad'}" style="${ok ? '' : 'background:rgba(255,159,10,.16);color:#c77700'}">${st}</span></div><div class="small muted">${txt}</div></div>`;
    return `${head('Integraciones', '', true)}<div class="stack">
      <div class="group-label" style="margin:0 6px -10px">Disponibles</div><div class="card flush">
        ${r('Funciona sin internet', 'Activo', true, 'La app y tus datos están en el iPhone; no necesita conexión.')}
        ${r('Avisos de presupuesto', 'Activo', true, 'Al guardar un gasto, la app te avisa si llegas al 80 % o al 100 % del límite.')}
        ${r('Copia de seguridad y CSV', 'Activo', true, 'Perfil › Copia de seguridad.')}</div>
      <div class="group-label" style="margin:0 6px -10px">Requieren un servicio externo</div><div class="card flush">
        ${r('Cuentas bancarias', 'Necesita proveedor', false, 'Leer movimientos de tu banco exige un agregador autorizado de Open Banking (PSD2, p. ej. Enable Banking, Tink o Salt Edge) y un servidor propio. La app guarda los movimientos con un formato preparado para importarlos sin duplicados.')}
        ${r('Trade Republic', 'Sin API pública', false, 'Trade Republic no ofrece una API oficial. Actualiza el valor desde Inversiones › Actualizar valor (un toque) consultando tu app del bróker.')}
        ${r('Pagos con tarjeta, Siri y widgets', 'Solo apps nativas', false, 'iOS solo permite automatizaciones de Wallet, acciones de Siri y widgets a apps instaladas desde Xcode/App Store, que exigen Mac y cuenta de desarrollador.')}</div></div>`;
  }

  function pageInstall() {
    return `${head('Instalar en el iPhone', '', true)}<div class="stack"><div class="card" style="display:flex;flex-direction:column;gap:12px">
      <div>1. Abre la dirección de la app en <b>Safari</b> (no en Chrome).</div>
      <div>2. Pulsa el botón <b>Compartir</b> (el cuadrado con la flecha hacia arriba).</div>
      <div>3. Elige <b>«Añadir a pantalla de inicio»</b> y pulsa <b>Añadir</b>.</div>
      <div>4. Abre siempre Mis Finanzas desde su icono: se abre a pantalla completa, funciona sin internet y no caduca.</div></div>
      <div class="card small muted">Los datos guardados desde el icono son independientes de los de Safari. Usa siempre el icono.</div></div>`;
  }

  function pageCurrent() {
    const top = UI.stack[UI.stack.length - 1];
    if (top) {
      const [name, arg] = top.split(':');
      switch (name) {
        case 'accounts': return pageAccounts(arg);
        case 'investments': return pageInvestments();
        case 'investment': return pageInvestment(arg);
        case 'planning': return pagePlanning();
        case 'categories': return pageCategories();
        case 'backup': return pageBackup();
        case 'integrations': return pageIntegrations();
        case 'install': return pageInstall();
      }
    }
    return { home: pageHome, movements: pageMovements, analysis: pageAnalysis, profile: pageProfile }[UI.tab]();
  }

  // ======================================================================
  // Bienvenida y bloqueo
  // ======================================================================
  function pageOnboarding() {
    if (UI.onbStep === 0) return `<div class="onb"><div style="font-size:84px;text-align:center;margin-top:10px">💶</div>
      <h1 class="rounded" style="font-size:40px;margin:0;text-align:center">Mis Finanzas</h1>
      <div style="display:flex;flex-direction:column;gap:18px;margin-top:10px">
        <div class="feat"><span class="e">🏛️</span><div><b>Tu patrimonio, siempre al día</b><br><span>Efectivo, bancos, ahorros e inversiones en un vistazo.</span></div></div>
        <div class="feat"><span class="e">🔄</span><div><b>Gastos, ingresos y transferencias</b><br><span>Cada movimiento actualiza tus saldos automáticamente.</span></div></div>
        <div class="feat"><span class="e">📊</span><div><b>Análisis con tus datos reales</b><br><span>Comparativas, presupuestos y objetivos.</span></div></div>
        <div class="feat"><span class="e">🔒</span><div><b>Privada</b><br><span>Todo se guarda en tu iPhone. Sin cuentas ni servidores.</span></div></div></div>
      <div style="flex:1"></div><button class="btn" style="background:#fff;color:var(--accent)" data-a="onbNext">Empezar</button></div>`;
    return `<div style="padding:calc(var(--sat) + 16px) 16px calc(var(--sab) + 30px);max-width:560px;margin:0 auto">
      <div class="sub-head"><button class="link" data-a="onbBack" style="width:70px;text-align:left">Atrás</button><h1>Tus saldos</h1><span style="width:70px"></span></div>
      <div class="card small muted" style="margin-top:8px">Indica cuánto dinero tienes HOY en cada sitio. Deja en blanco lo que no tengas; podrás añadir más cuentas después.</div>
      <div class="group-label">Efectivo</div><div class="group"><div class="field"><label>Efectivo</label><input id="o_cash" inputmode="decimal" placeholder="0,00 €"></div></div>
      <div class="group-label">Cuenta bancaria principal</div><div class="group"><div class="field"><label>Banco</label><input id="o_bankName" placeholder="p. ej. BBVA"></div>
        <div class="field"><label>Saldo</label><input id="o_bank" inputmode="decimal" placeholder="0,00 €"></div></div>
      <div class="group-label">Ahorros</div><div class="group"><div class="field"><label>Nombre</label><input id="o_savName" placeholder="Cuenta ahorro"></div>
        <div class="field"><label>Saldo</label><input id="o_sav" inputmode="decimal" placeholder="0,00 €"></div></div>
      <div class="group-foot">Tus inversiones (ETFs, acciones, cripto…) se añaden después desde Inicio › Inversiones.</div>
      <button class="btn" style="margin-top:22px" data-a="onbFinish">Comenzar</button></div>`;
  }
  // Face ID mediante WebAuthn (llave de acceso guardada en el iPhone). La firma se verifica
  // localmente con la clave pública registrada, así que no basta con «saltarse» el diálogo.
  const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64u = (s) => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); };
  function derToRaw(der) {
    // ECDSA DER (SEQUENCE{INTEGER r, INTEGER s}) → r||s de 32 bytes cada uno
    let i = 2; if (der[1] & 0x80) i += der[1] & 0x7f;
    const read = () => { i++; const len = der[i++]; let v = der.slice(i, i + len); i += len; while (v.length > 32 && v[0] === 0) v = v.slice(1); const out = new Uint8Array(32); out.set(v, 32 - v.length); return out; };
    const r = read(), s2 = read(), raw = new Uint8Array(64); raw.set(r, 0); raw.set(s2, 32); return raw;
  }
  const FaceID = {
    async available() {
      try { return !!(window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()); } catch (e) { return false; }
    },
    async register() {
      const cred = await navigator.credentials.create({ publicKey: {
        challenge: crypto.getRandomValues(new Uint8Array(32)),
        rp: { name: 'Mis Finanzas', id: location.hostname },
        user: { id: crypto.getRandomValues(new Uint8Array(16)), name: 'Mis Finanzas', displayName: 'Mis Finanzas (desbloqueo)' },
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }],
        authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'preferred' },
        attestation: 'none', timeout: 60000 } });
      const pk = cred.response.getPublicKey ? cred.response.getPublicKey() : null;
      return { id: b64u(cred.rawId), pk: pk ? b64u(pk) : null };
    },
    async verify(saved) {
      const challenge = crypto.getRandomValues(new Uint8Array(32));
      const a = await navigator.credentials.get({ publicKey: { challenge, rpId: location.hostname, userVerification: 'required', timeout: 60000,
        allowCredentials: [{ type: 'public-key', id: unb64u(saved.id), transports: ['internal', 'hybrid'] }] } });
      const r = a.response;
      const cd = JSON.parse(new TextDecoder().decode(r.clientDataJSON));
      if (cd.type !== 'webauthn.get' || cd.challenge !== b64u(challenge)) return false;
      const ad = new Uint8Array(r.authenticatorData);
      if (!(ad[32] & 0x04)) return false; // la cara/huella ha sido verificada
      if (!saved.pk) return true;
      const key = await crypto.subtle.importKey('spki', unb64u(saved.pk), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
      const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', r.clientDataJSON));
      const data = new Uint8Array(ad.length + hash.length); data.set(ad); data.set(hash, ad.length);
      return crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, derToRaw(new Uint8Array(r.signature)), data);
    }
  };
  async function faceUnlock(auto = false) {
    if (!S.settings.faceId || UI.faceBusy) return;
    UI.faceBusy = true;
    try {
      if (await FaceID.verify(S.settings.faceId)) { UI.unlocked = true; UI.pin = ''; render(); }
      else toast('No se ha podido verificar tu identidad');
    } catch (e) {
      if (!auto) toast(e && e.name === 'NotAllowedError' ? 'Face ID cancelado. Pulsa el botón para reintentarlo.' : 'Face ID no disponible. Usa tu código.');
    } finally { UI.faceBusy = false; }
  }
  async function enableFaceId() {
    if (!(await FaceID.available())) {
      alert('Este iPhone no permite usar Face ID en la app.\nComprueba en Ajustes › Face ID y código que Face ID está activado, y en Ajustes › [tu nombre] › iCloud › Contraseñas y llavero que el Llavero de iCloud está activado.');
      return false;
    }
    try {
      S.settings.faceId = await FaceID.register(); save(); toast('Face ID activado'); render(); return true;
    } catch (e) {
      alert('No se pudo activar Face ID (' + (e && e.name || 'error') + ').\nAsegúrate de abrir la app desde el icono de la pantalla de inicio y de tener activado el Llavero de iCloud.');
      return false;
    }
  }

  function lockScreen() {
    const face = S.settings.faceId ? `<button class="btn" style="background:rgba(255,255,255,.22);max-width:300px;display:flex;align-items:center;justify-content:center;gap:10px" data-a="faceUnlock">
      <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"><path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M9 9v1M15 9v1M12 9v4h-1M9 16c1.8 1.3 4.2 1.3 6 0"/></svg>Desbloquear con Face ID</button>` : '';
    return `<div class="lock"><img src="icon-192.png" alt="" style="width:76px;height:76px;border-radius:18px;box-shadow:0 8px 24px rgba(0,0,0,.3)"><b style="font-size:24px">Mis Finanzas</b>
      ${face}<div style="opacity:.85">${S.settings.faceId ? 'o introduce tu código' : 'Introduce tu código'}</div>
      <div class="pin-dots">${[0, 1, 2, 3].map((i) => `<i class="${UI.pin.length > i ? 'f' : ''}"></i>`).join('')}</div>
      <div class="pinpad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button data-a="pinKey" data-arg="${n}">${n}</button>`).join('')}
        <span></span><button data-a="pinKey" data-arg="0">0</button><button data-a="pinKey" data-arg="del" style="background:none;font-size:18px">Borrar</button></div></div>`;
  }
  async function sha(text) {
    if (crypto.subtle) {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('mf-salt:' + text));
      return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
    }
    let h = 0; for (const ch of 'mf-salt:' + text) h = (h * 31 + ch.charCodeAt(0)) | 0; return 'h' + h;
  }

  // ======================================================================
  // Hojas (formularios)
  // ======================================================================
  const opt = (v, label, sel) => `<option value="${esc(v)}" ${sel ? 'selected' : ''}>${esc(label)}</option>`;
  function accountSelect(field, value, { none = null, includeArchived = false } = {}) {
    const list = accounts().filter((a) => includeArchived || !a.archived || a.id === value);
    return `<select data-f="${field}">${none ? opt('', none, !value) : (!value ? opt('', 'Selecciona…', true) : '')}${list.map((a) => opt(a.id, `${a.name} · ${E.fmt(accBalance(a))}`, a.id === value)).join('')}</select>`;
  }
  const fieldRow = (label, input) => `<div class="field"><label>${label}</label>${input}</div>`;
  const textIn = (f, v, ph = '', extra = '') => `<input data-f="${f}" value="${esc(v)}" placeholder="${esc(ph)}" ${extra}>`;
  const amountIn = (f, v, ph = '0,00 €') => `<input data-f="${f}" value="${esc(v)}" placeholder="${ph}" inputmode="decimal" enterkeyhint="done">`;
  const swatches = (field, value) => `<div class="swatches">${PALETTE.map((c) => `<button data-a="set" data-arg="${field}|${c}" class="${value === c ? 'on' : ''}" style="background:${c}" aria-label="Color"></button>`).join('')}</div>`;
  const emojiGrid = (field, value, list) => `<div class="emoji-grid">${list.map((e) => `<button data-a="set" data-arg="${field}|${e}" class="${value === e ? 'on' : ''}">${e}</button>`).join('')}</div>`;

  const SHEETS = {
    // ---------- Gasto / ingreso / transferencia ----------
    movement: {
      title: (st) => `${st.editingId ? 'Editar' : 'Añadir'} ${st.kind === 'transferencia' ? 'transferencia' : st.kind}`,
      init(kind, id) {
        const m = id && S.movements.find((x) => x.id === id);
        if (m) return { kind: m.kind, editingId: id, amount: E.editable(m.amount), date: m.date, note: m.note || '', method: m.method, categoryId: m.categoryId, src: m.src, dst: m.dst };
        const st = { kind, amount: '', date: E.today(), note: '' };
        if (kind === 'gasto') { st.method = 'tarjeta'; st.src = defaultAccount('banco') || defaultAccount('efectivo'); }
        else if (kind === 'ingreso') { st.method = 'transferencia'; st.dst = defaultAccount('banco') || defaultAccount('efectivo'); }
        else { st.src = defaultAccount('efectivo') || defaultAccount('banco'); st.dst = defaultAccount('banco') || defaultAccount('ahorro'); if (st.src === st.dst) st.dst = defaultAccount('ahorro'); }
        return st;
      },
      onSet(st, field) {
        if (field !== 'method') return;
        const k = METHODS[st.method].acc; if (!k) return;
        const a = defaultAccount(k); if (!a) return;
        const accField = st.kind === 'gasto' ? 'src' : 'dst';
        const cur = S.accounts.find((x) => x.id === st[accField]);
        if (!cur || cur.kind !== k) st[accField] = a;
      },
      body(st) {
        const k = st.kind, color = k === 'gasto' ? 'var(--neg)' : k === 'ingreso' ? 'var(--pos)' : '#0A84FF';
        const parsed = E.parse(st.amount);
        let h = `<div class="group" style="padding:4px 14px 10px"><div class="small muted" style="text-align:center;padding-top:10px">${k === 'gasto' ? 'Cantidad gastada' : k === 'ingreso' ? 'Cantidad recibida' : 'Cantidad a mover'}</div>
           <div class="amount-in"><input data-f="amount" data-live="1" enterkeyhint="done" value="${esc(st.amount)}" inputmode="decimal" placeholder="0" style="color:${color}" autofocus><span>€</span></div>
          <div id="mv-invalid">${st.amount && parsed == null ? '<div class="small neg" style="text-align:center">Cantidad no válida</div>' : ''}</div></div>`;
        if (k === 'ingreso') h += `<div class="group-label">Concepto</div><div class="group"><div class="field">${textIn('note', st.note, 'Ej.: Nómina de diciembre', 'class="left"')}</div></div>`;
        if (k !== 'transferencia') {
          h += `<div class="group-label">Categoría</div><div class="group" style="padding:14px 10px"><div class="cat-grid">${cats(k).map((c) => `
            <button data-a="set" data-arg="categoryId|${c.id}" class="${st.categoryId === c.id ? 'on' : ''}" style="--ring:${c.color}">${badge(c.icon, c.color)}<span>${esc(c.name)}</span></button>`).join('')}
            <button data-a="newCategory" data-arg="${k}|fromMovement"><span class="badge" style="background:var(--fill)">＋</span><span>Nueva</span></button></div></div>`;
        }
        h += `<div class="group-label">Fecha</div><div class="group">${fieldRow('Fecha', `<input type="date" data-f="date" value="${st.date}">`)}</div>`;
        if (k !== 'transferencia') {
          h += `<div class="group-label">${k === 'gasto' ? 'Método de pago' : 'Forma de recepción'}</div><div class="chips">${(k === 'gasto' ? EXPENSE_METHODS : INCOME_METHODS).map((mm) =>
            `<button class="chip ${st.method === mm ? 'on' : ''}" data-a="set" data-arg="method|${mm}">${METHODS[mm].icon} ${METHODS[mm].title}</button>`).join('')}</div>`;
        }
        if (k === 'gasto' || k === 'ingreso') {
          const f = k === 'gasto' ? 'src' : 'dst';
          h += `<div class="group-label">Cuenta o ubicación</div><div class="group">${fieldRow(k === 'gasto' ? 'Pagado desde' : 'Recibido en', accountSelect(f, st[f]))}<div id="mv-prev">${this.preview(st)}</div></div>`;
        } else {
          h += `<div class="group-label">Movimiento entre tus cuentas</div><div class="group">${fieldRow('Origen', accountSelect('src', st.src))}${fieldRow('Destino', accountSelect('dst', st.dst))}</div>
            <button class="link small" style="margin:8px 6px" data-a="swapAccounts">⇅ Intercambiar origen y destino</button>
            <div class="group-foot">Una transferencia no es ni gasto ni ingreso: tu patrimonio total no cambia.</div>`;
        }
        if (k !== 'ingreso') h += `<div class="group-label">${k === 'gasto' ? 'Descripción (opcional)' : 'Nota (opcional)'}</div><div class="group"><div class="field">${textIn('note', st.note, k === 'gasto' ? 'Ej.: Cena con amigos' : 'Ej.: Ingreso en el cajero', 'class="left"')}</div></div>`;
        if (st.editingId) h += `<button class="btn danger" style="margin-top:22px" data-a="deleteMov" data-arg="${st.editingId}">Eliminar movimiento</button>`;
        return h;
      },
      preview(st) {
        const k = st.kind, f = k === 'gasto' ? 'src' : 'dst', parsed = E.parse(st.amount);
        const acc = S.accounts.find((a) => a.id === st[f]);
        if (!acc || !(parsed > 0) || (k !== 'gasto' && k !== 'ingreso')) return '';
        const orig = st.editingId ? E.accountEffect(S.movements.find((m) => m.id === st.editingId), acc.id) : 0;
        const after = accBalance(acc) - orig + (k === 'gasto' ? -parsed : parsed);
        return fieldRow('<span class="muted">Saldo después</span>', `<b class="num ${after < 0 ? 'neg' : ''}" style="flex:1;text-align:right">${E.fmt(after)}</b>`);
      },
      live(st) {
        const inv = $('#mv-invalid'), prev = $('#mv-prev');
        if (inv) inv.innerHTML = st.amount && E.parse(st.amount) == null ? '<div class="small neg" style="text-align:center">Cantidad no válida</div>' : '';
        if (prev) prev.innerHTML = this.preview(st);
      },
      save(st) {
        const amount = E.parse(st.amount);
        if (!(amount > 0)) return 'Introduce una cantidad mayor que 0.';
        const k = st.kind;
        if (k === 'ingreso' && !st.note.trim()) return 'Escribe el concepto del ingreso.';
        if (k !== 'transferencia' && !st.categoryId) return 'Selecciona una categoría.';
        if (k === 'gasto' && !st.src) return 'Selecciona la cuenta desde la que pagas.';
        if (k === 'ingreso' && !st.dst) return 'Selecciona la cuenta donde recibes el dinero.';
        if (k === 'transferencia') {
          if (!st.src || !st.dst) return 'Selecciona el origen y el destino.';
          if (st.src === st.dst) return 'El origen y el destino deben ser cuentas distintas.';
        }
        const m = { kind: k, amount, date: st.date || E.today(), note: st.note.trim() };
        if (k === 'gasto') Object.assign(m, { categoryId: st.categoryId, method: st.method, src: st.src });
        if (k === 'ingreso') Object.assign(m, { categoryId: st.categoryId, method: st.method, dst: st.dst });
        if (k === 'transferencia') Object.assign(m, { src: st.src, dst: st.dst });
        upsertMovement(m, st.editingId);
        return true;
      }
    },

    // ---------- Operación de inversión ----------
    invOp: {
      title: (st) => ({ compra: 'Comprar', venta: 'Vender', valoracion: 'Actualizar valor' }[st.kind]) + (st.editingId ? ' (editar)' : ''),
      init(invId, kind, id) {
        const inv = S.investments.find((x) => x.id === invId);
        const m = id && S.movements.find((x) => x.id === id);
        if (m) return { invId, kind: m.kind, editingId: id, amount: E.editable(m.amount), date: m.date, note: m.note || '', acc: m.kind === 'compra' ? (m.src || '') : (m.dst || '') };
        return { invId, kind, amount: kind === 'valoracion' ? E.editable(invValue(inv)) : '', date: E.today(), note: '', acc: defaultAccount('banco') || '' };
      },
      body(st) {
        const inv = S.investments.find((x) => x.id === st.invId), total = st.kind === 'valoracion' && !st.editingId;
        const label = st.kind === 'compra' ? 'Cantidad invertida' : st.kind === 'venta' ? 'Cantidad recibida' : total ? 'Nuevo valor total' : 'Variación (±)';
        const foot = st.kind === 'compra' ? 'El dinero pasa de tu cuenta a inversiones. No es un gasto y tu patrimonio no cambia.'
          : st.kind === 'venta' ? 'El dinero vuelve a tu cuenta desde inversiones. Tu patrimonio no cambia.'
            : 'Consulta el valor en tu bróker. La diferencia con el valor actual se registra como beneficio o pérdida.';
        return `<div class="group">${fieldRow('Inversión', `<b style="flex:1;text-align:right">${esc(inv.name)}</b>`)}${fieldRow('Valor actual', `<b class="num" style="flex:1;text-align:right">${E.fmt(invValue(inv))}</b>`)}</div>
          <div class="group-label">Datos</div><div class="group">${fieldRow(label, amountIn('amount', st.amount))}${fieldRow('Fecha', `<input type="date" data-f="date" value="${st.date}">`)}
          ${st.kind === 'compra' ? fieldRow('Pagado desde', accountSelect('acc', st.acc, { none: 'Ninguna (aportación externa)' })) : ''}
          ${st.kind === 'venta' ? fieldRow('Recibido en', accountSelect('acc', st.acc)) : ''}
          ${fieldRow('Nota', textIn('note', st.note, 'Opcional'))}</div><div class="group-foot">${foot}</div>
          ${st.editingId ? `<button class="btn danger" style="margin-top:22px" data-a="deleteMov" data-arg="${st.editingId}">Eliminar movimiento</button>` : ''}`;
      },
      save(st) {
        const inv = S.investments.find((x) => x.id === st.invId);
        const c = E.parse(st.amount);
        if (c == null) return 'La cantidad no es válida.';
        if (st.kind === 'valoracion' && !st.editingId) {
          if (c < 0) return 'El valor no puede ser negativo.';
          const delta = c - invValue(inv);
          inv.lastValuation = st.date;
          if (delta !== 0) upsertMovement({ kind: 'valoracion', amount: delta, date: st.date, note: st.note, inv: inv.id });
          else { save(); render(); }
          return true;
        }
        if (st.kind === 'valoracion') { if (c === 0) return 'La variación no puede ser 0.'; }
        else if (!(c > 0)) return 'Introduce una cantidad mayor que 0.';
        if (st.kind === 'venta' && !st.acc) return 'Elige la cuenta donde recibes el dinero.';
        const m = { kind: st.kind, amount: c, date: st.date, note: st.note.trim(), inv: inv.id };
        if (st.kind === 'compra' && st.acc) m.src = st.acc;
        if (st.kind === 'venta') m.dst = st.acc;
        if (st.kind === 'valoracion') inv.lastValuation = st.date;
        upsertMovement(m, st.editingId);
        return true;
      }
    },

    // ---------- Alta / edición de inversión ----------
    investment: {
      title: (st) => st.id ? 'Editar inversión' : 'Nueva inversión',
      init(id) {
        const i = id && S.investments.find((x) => x.id === id);
        if (i) return { id, name: i.name, type: i.type, platform: i.platform || '', symbol: i.symbol || '' };
        return { name: '', type: 'etf', platform: '', symbol: '', amount: '', date: E.today(), owned: false, acc: defaultAccount('banco') || '', current: '' };
      },
      body(st) {
        let h = `<div class="group-label" style="margin-top:0">Activo</div><div class="group">${fieldRow('Nombre', textIn('name', st.name, 'Vanguard FTSE All-World'))}
          ${fieldRow('Tipo', `<select data-f="type">${Object.entries(INV_TYPES).map(([k, v]) => opt(k, v.icon + ' ' + v.title, st.type === k)).join('')}</select>`)}
          ${fieldRow('Plataforma', textIn('platform', st.platform, 'Trade Republic'))}${fieldRow('ISIN/ticker', textIn('symbol', st.symbol, 'Opcional', 'autocapitalize="characters"'))}</div>`;
        if (!st.id) {
          h += `<div class="group-label">Primera aportación</div><div class="group">${fieldRow('Cantidad', amountIn('amount', st.amount))}${fieldRow('Fecha', `<input type="date" data-f="date" value="${st.date}">`)}
            <div class="field"><label style="flex:1">Ya la tenía antes de usar la app</label><label class="switch"><input type="checkbox" data-f="owned" data-rerender="1" ${st.owned ? 'checked' : ''}><i></i></label></div>
            ${st.owned ? '' : fieldRow('Pagado desde', accountSelect('acc', st.acc))}${fieldRow('Valor actual', amountIn('current', st.current, 'Opcional'))}</div>
            <div class="group-foot">${st.owned ? 'Se suma a tu patrimonio sin restar dinero de ninguna cuenta.' : 'El dinero sale de la cuenta elegida y pasa a inversiones. No es un gasto y tu patrimonio no cambia.'}</div>`;
        }
        return h;
      },
      save(st) {
        const name = st.name.trim();
        if (!name) return 'Escribe el nombre del activo.';
        if (st.id) { Object.assign(S.investments.find((x) => x.id === st.id), { name, type: st.type, platform: st.platform.trim(), symbol: st.symbol.trim() }); save(); render(); return true; }
        const amount = E.parse(st.amount);
        if (!(amount > 0)) return 'Introduce la cantidad invertida.';
        if (!st.owned && !st.acc) return 'Elige la cuenta desde la que has pagado.';
        const cur = st.current.trim() ? E.parse(st.current) : null;
        if (st.current.trim() && cur == null) return 'El valor actual no es válido.';
        const inv = { id: uid(), name, type: st.type, platform: st.platform.trim(), symbol: st.symbol.trim(), created: Date.now() };
        S.investments.push(inv);
        const m = { kind: 'compra', amount, date: st.date, note: st.owned ? 'Alta de inversión existente' : '', inv: inv.id };
        if (!st.owned) m.src = st.acc;
        addRaw(m);
        if (cur != null && cur !== amount) { addRaw({ kind: 'valoracion', amount: cur - amount, date: E.today(), note: '', inv: inv.id }); inv.lastValuation = E.today(); }
        save(); render(); toast('Inversión añadida');
        return true;
      }
    },

    // ---------- Cuenta ----------
    account: {
      title: (st) => st.id ? 'Editar cuenta' : 'Nueva cuenta',
      init(id, kind) {
        const a = id && S.accounts.find((x) => x.id === id);
        if (a) return { id, name: a.name, kind: a.kind, balance: E.editable(accBalance(a)), icon: a.icon, color: a.color, isDefault: !!a.isDefault, archived: !!a.archived };
        kind = kind || 'banco';
        return { name: '', kind, balance: '', icon: KIND_META[kind].icon, color: KIND_META[kind].color, isDefault: !activeAccounts().some((x) => x.kind === kind) };
      },
      onSet(st, f) { if (f === 'kind' && !st.id) { st.icon = KIND_META[st.kind].icon; st.color = KIND_META[st.kind].color; } },
      body(st) {
        const moves = st.id ? S.movements.filter((m) => m.src === st.id || m.dst === st.id).length : 0;
        return `<div style="text-align:center;margin:6px 0 4px">${badge(st.icon, st.color, 'xl')}</div>
          <div class="group-label">Cuenta</div><div class="group">${fieldRow('Nombre', textIn('name', st.name, 'BBVA, Revolut, Hucha…'))}</div>
          <div class="group-label">Tipo</div><div class="seg">${Object.entries(KIND_META).map(([k, v]) => `<button class="${st.kind === k ? 'on' : ''}" data-a="set" data-arg="kind|${k}">${v.title}</button>`).join('')}</div>
          <div class="group-label">${st.id ? 'Saldo actual' : 'Saldo inicial'}</div><div class="group">${fieldRow('Saldo', amountIn('balance', st.balance))}
          <div class="field"><label style="flex:1">Cuenta principal de su tipo</label><label class="switch"><input type="checkbox" data-f="isDefault" ${st.isDefault ? 'checked' : ''}><i></i></label></div></div>
          <div class="group-foot">${st.id ? 'Si cambias el saldo actual (p. ej. para cuadrar con tu banco) se ajusta el saldo inicial sin tocar tus movimientos.' : 'Lo que tienes hoy. A partir de aquí el saldo se actualiza solo con tus movimientos.'}</div>
          <div class="group-label">Icono</div><div class="group" style="padding:10px">${emojiGrid('icon', st.icon, ['💵', '🏦', '🐷', '💳', '👛', '🔒', '🛡️', '⭐', '🌿', '🏠', '📱', '🎁', '💶', '🪙', '📦', '✈️'])}</div>
          <div class="group-label">Color</div><div class="group" style="padding:14px">${swatches('color', st.color)}</div>
          ${st.id ? `<button class="btn ghost" style="margin-top:22px" data-a="archiveAccount" data-arg="${st.id}">${st.archived ? 'Desarchivar' : 'Archivar cuenta'}</button>
            ${moves ? '<div class="group-foot">Una cuenta con movimientos no se puede eliminar para no descuadrar tu historial; puedes archivarla.</div>'
              : `<button class="btn danger" style="margin-top:10px" data-a="deleteAccount" data-arg="${st.id}">Eliminar cuenta</button>`}` : ''}`;
      },
      save(st) {
        const name = st.name.trim();
        if (!name) return 'Escribe un nombre.';
        const bal = st.balance.trim() ? E.parse(st.balance) : 0;
        if (bal == null) return 'El saldo no es válido.';
        let a = st.id && S.accounts.find((x) => x.id === st.id);
        if (a) a.initial += bal - accBalance(a);
        else { a = { id: uid(), initial: bal, order: Math.max(0, ...S.accounts.map((x) => x.order)) + 1, created: Date.now() }; S.accounts.push(a); }
        Object.assign(a, { name, kind: st.kind, icon: st.icon, color: st.color });
        if (st.isDefault) S.accounts.forEach((x) => { if (x.kind === a.kind && x.id !== a.id) x.isDefault = false; });
        a.isDefault = st.isDefault;
        save(); render();
        return true;
      }
    },

    // ---------- Categoría ----------
    category: {
      title: (st) => st.id ? 'Editar categoría' : (st.kind === 'gasto' ? 'Categoría de gasto' : 'Categoría de ingreso'),
      init(kind, id, fromMovement) {
        const c = id && S.categories.find((x) => x.id === id);
        if (c) return { id, kind: c.kind, name: c.name, icon: c.icon, color: c.color, system: c.system };
        return { kind, name: '', icon: '⭐', color: '#5E5CE6', fromMovement };
      },
      body(st) {
        return `<div style="text-align:center;margin:6px 0">${badge(st.icon, st.color, 'xl')}</div>
          <div class="group-label">Nombre</div><div class="group"><div class="field">${textIn('name', st.name, 'Nombre', 'class="left"')}</div></div>
          <div class="group-label">Icono</div><div class="group" style="padding:10px">${emojiGrid('icon', st.icon, EMOJIS)}</div>
          <div class="group-label">Color</div><div class="group" style="padding:14px">${swatches('color', st.color)}</div>
          ${st.id && !st.system ? `<button class="btn danger" style="margin-top:22px" data-a="deleteCategory" data-arg="${st.id}">Eliminar categoría</button>` : ''}`;
      },
      save(st) {
        const name = st.name.trim();
        if (!name) return 'Escribe un nombre.';
        if (S.categories.some((c) => c.kind === st.kind && c.id !== st.id && c.name.toLowerCase() === name.toLowerCase())) return 'Ya existe una categoría con ese nombre.';
        if (st.id) Object.assign(S.categories.find((c) => c.id === st.id), { name, icon: st.icon, color: st.color });
        else {
          const c = { id: uid(), name, icon: st.icon, color: st.color, kind: st.kind, order: Math.max(0, ...cats(st.kind).map((x) => x.order)) + 1, system: false };
          S.categories.push(c);
          const below = UI.sheets[UI.sheets.length - 2];
          if (st.fromMovement && below && below.type === 'movement') below.st.categoryId = c.id;
        }
        save();
        return true;
      }
    },

    // ---------- Presupuesto ----------
    budget: {
      title: () => 'Presupuesto mensual',
      init(catId) { const b = budgetOf(catId); return { catId, limit: b ? E.editable(b.limit) : '' }; },
      body(st) {
        const c = S.categories.find((x) => x.id === st.catId), stt = budgetStatus(st.catId);
        return `<div class="group">${fieldRow(`${c.icon} ${esc(c.name)}`, '')}${fieldRow('Límite mensual', amountIn('limit', st.limit))}</div>
          ${stt ? `<div class="group-foot">Este mes llevas ${E.fmt(stt.spent)}.</div>` : ''}
          ${budgetOf(st.catId) ? `<button class="btn danger" style="margin-top:22px" data-a="removeBudget" data-arg="${st.catId}">Quitar presupuesto</button>` : ''}`;
      },
      save(st) {
        const v = E.parse(st.limit);
        if (!(v > 0)) return 'Introduce un límite mayor que 0.';
        const b = budgetOf(st.catId);
        if (b) { b.limit = v; b.warned = null; } else S.budgets.push({ id: uid(), categoryId: st.catId, limit: v });
        save(); render();
        return true;
      }
    },

    // ---------- Objetivo ----------
    goal: {
      title: (st) => st.id ? 'Editar objetivo' : 'Nuevo objetivo',
      init(id) {
        const g = id && S.goals.find((x) => x.id === id);
        if (g) return { id, name: g.name, target: E.editable(g.target), kind: g.kind, accountId: g.accountId || '', manual: E.editable(g.manual || 0), deadline: g.deadline || '', icon: g.icon, color: g.color };
        return { name: '', target: '', kind: 'ahorros', accountId: '', manual: '', deadline: '', icon: '🎯', color: '#5E5CE6' };
      },
      body(st) {
        return `<div class="group-label" style="margin-top:0">Objetivo</div><div class="group">${fieldRow('Nombre', textIn('name', st.name, 'Fondo de emergencia'))}${fieldRow('Cantidad', amountIn('target', st.target))}</div>
          <div class="group-label">Cómo se mide el progreso</div><div class="group">${fieldRow('Medir por', `<select data-f="kind" data-rerender="1">${Object.entries(GOAL_KINDS).map(([k, v]) => opt(k, v[0], st.kind === k)).join('')}</select>`)}
          ${st.kind === 'cuenta' ? fieldRow('Cuenta', `<select data-f="accountId">${opt('', 'Selecciona…', !st.accountId)}${accounts().map((a) => opt(a.id, a.name, a.id === st.accountId)).join('')}</select>`) : ''}
          ${st.kind === 'manual' ? fieldRow('Apartado', amountIn('manual', st.manual)) : ''}</div><div class="group-foot">${GOAL_KINDS[st.kind][1]}</div>
          <div class="group-label">Fecha límite (opcional)</div><div class="group">${fieldRow('Fecha', `<input type="date" data-f="deadline" value="${st.deadline}" min="${E.today()}">`)}</div>
          <div class="group-label">Icono</div><div class="group" style="padding:10px">${emojiGrid('icon', st.icon, GOAL_EMOJIS)}</div>
          <div class="group-label">Color</div><div class="group" style="padding:14px">${swatches('color', st.color)}</div>
          ${st.id ? `<button class="btn danger" style="margin-top:22px" data-a="deleteGoal" data-arg="${st.id}">Eliminar objetivo</button>` : ''}`;
      },
      save(st) {
        const name = st.name.trim(), target = E.parse(st.target);
        if (!name) return 'Escribe un nombre.';
        if (!(target > 0)) return 'Introduce la cantidad objetivo.';
        if (st.kind === 'cuenta' && !st.accountId) return 'Elige la cuenta.';
        const data = { name, target, kind: st.kind, accountId: st.kind === 'cuenta' ? st.accountId : null,
          manual: st.kind === 'manual' ? (E.parse(st.manual) || 0) : 0, deadline: st.deadline || null, icon: st.icon, color: st.color };
        if (st.id) Object.assign(S.goals.find((g) => g.id === st.id), data);
        else S.goals.push({ id: uid(), created: Date.now(), ...data });
        save(); render();
        return true;
      }
    },

    // ---------- Filtros ----------
    filters: {
      title: () => 'Filtros', saveLabel: 'Aplicar',
      init() { return JSON.parse(JSON.stringify(UI.filter)); },
      body(st) {
        const tog = (list, v, label) => `<button class="chip ${st[list].includes(v) ? 'on' : ''}" data-a="toggleIn" data-arg="${list}|${v}">${label}</button>`;
        const wrap = (x) => `<div style="display:flex;flex-wrap:wrap;gap:8px">${x}</div>`;
        return `<div class="group-label" style="margin-top:0">Fechas</div><div class="group">${fieldRow('Desde', `<input type="date" data-f="from" value="${st.from}">`)}${fieldRow('Hasta', `<input type="date" data-f="to" value="${st.to}">`)}</div>
          <div class="group-label">Tipo de movimiento</div>${wrap(Object.entries(KIND_TITLE).map(([k, v]) => tog('kinds', k, v)).join(''))}
          <div class="group-label">Categoría</div>${wrap([...cats('gasto'), ...cats('ingreso')].map((c) => tog('cats', c.id, `${c.icon} ${esc(c.name)}`)).join(''))}
          <div class="group-label">Método de pago</div>${wrap(Object.entries(METHODS).map(([k, v]) => tog('methods', k, `${v.icon} ${v.title}`)).join(''))}
          <div class="group-label">Cuenta</div>${wrap(accounts().map((a) => tog('accs', a.id, `${a.icon} ${esc(a.name)}`)).join(''))}
          <button class="btn ghost" style="margin-top:22px" data-a="resetFilters">Restablecer</button>`;
      },
      save(st) { UI.filter = st; render(); return true; }
    },

    // ---------- Código de bloqueo ----------
    pin: {
      title: () => 'Código de bloqueo',
      init(thenFace) { return { a: '', b: '', thenFace: !!thenFace }; },
      body(st) {
        return `<div class="group">${fieldRow('Código (4 cifras)', `<input data-f="a" value="${esc(st.a)}" inputmode="numeric" maxlength="4" type="password">`)}
          ${fieldRow('Repite el código', `<input data-f="b" value="${esc(st.b)}" inputmode="numeric" maxlength="4" type="password">`)}</div>
          <div class="group-foot">Si lo olvidas, solo podrás entrar borrando la app (y sus datos). Guarda antes una copia de seguridad.</div>`;
      },
      async save(st) {
        if (!/^\d{4}$/.test(st.a)) return 'El código debe tener 4 cifras.';
        if (st.a !== st.b) return 'Los códigos no coinciden.';
        S.settings.pinHash = await sha(st.a); save(); toast('Código guardado'); render();
        if (st.thenFace) setTimeout(() => enableFaceId(), 400);
        return true;
      }
    }
  };

  // ======================================================================
  // Escritura de movimientos (un único punto → todo se recalcula a la vez)
  // ======================================================================
  function addRaw(m) {
    const full = { id: uid(), created: Date.now(), note: '', ...m };
    S.movements.push(full);
    return full;
  }
  function upsertMovement(m, editingId) {
    let saved;
    if (editingId) {
      const idx = S.movements.findIndex((x) => x.id === editingId);
      const old = S.movements[idx];
      saved = { id: old.id, created: old.created, isDemo: old.isDemo, note: '', ...m };
      S.movements[idx] = saved;
    } else saved = addRaw(m);
    save();
    render();
    if (saved.kind === 'gasto') checkBudget(saved.categoryId);
    toast(editingId ? 'Movimiento actualizado' : 'Movimiento guardado');
  }
  function checkBudget(catId) {
    const b = budgetOf(catId), st = budgetStatus(catId);
    if (!b || !st) return;
    const month = E.periodContaining(E.today(), 'mes').start;
    if (!b.warned || b.warned.month !== month) b.warned = { month, level: 0 };
    if (st.level <= b.warned.level) return;
    b.warned.level = st.level; save();
    const c = S.categories.find((x) => x.id === catId);
    setTimeout(() => alert(st.level === 2
      ? `🚨 Presupuesto superado: ${c.name}\nLlevas ${E.fmt(st.spent)} de ${E.fmt(st.limit)} este mes.`
      : `⚠️ Cerca del límite: ${c.name}\nHas usado el ${E.pct(st.progress * 100)} del presupuesto. Te quedan ${E.fmt(st.remaining)}.`), 350);
  }

  // ======================================================================
  // Datos de demostración (marcados con isDemo, con sus propias cuentas)
  // ======================================================================
  function loadDemo() {
    seedCategories();
    let seed = 42;
    const rnd = (a, b) => { seed = (seed * 1103515245 + 12345) % 2147483648; return a + (seed % (b - a + 1)); };
    const t = E.today(), start = E.shift(E.periodContaining(t, 'mes'), -6);
    const mkA = (name, kind, initial, order) => { const a = { id: uid(), name, kind, initial, icon: KIND_META[kind].icon, color: KIND_META[kind].color, order, isDemo: true, created: Date.now() }; S.accounts.push(a); return a.id; };
    const cash = mkA('Efectivo (demo)', 'efectivo', 30000, 100), bank = mkA('Banco (demo)', 'banco', 120000, 101), sav = mkA('Ahorro (demo)', 'ahorro', 50000, 102);
    const cat = (n, k) => (S.categories.find((c) => c.name === n && c.kind === k) || {}).id;
    const etf = { id: uid(), name: 'MSCI World (demo)', type: 'etf', platform: 'Trade Republic', symbol: 'IE00B4L5Y983', isDemo: true, created: Date.now() };
    S.investments.push(etf);
    const add = (kind, amount, date, note, o = {}) => { if (date <= t && amount !== 0) addRaw({ kind, amount, date, note, isDemo: true, ...o }); };
    for (let k = 0; k <= 6; k++) {
      const p = E.shift(start, k), day = (d) => p.start.slice(0, 8) + E.pad(d);
      add('ingreso', 85000 + rnd(-5000, 5000), day(1), 'Nómina', { categoryId: cat('Trabajo', 'ingreso'), method: 'transferencia', dst: bank });
      add('ingreso', 12000 + rnd(0, 6000), day(10), 'Clases de matemáticas', { categoryId: cat('Clases particulares', 'ingreso'), method: 'efectivo', dst: cash });
      add('ingreso', 9000 + rnd(0, 6000), day(20), 'Partidos del mes', { categoryId: cat('Arbitraje', 'ingreso'), method: 'transferencia', dst: bank });
      for (let d = 2; d <= 26; d += 4) add('gasto', 1500 + rnd(0, 3500), day(d), 'Supermercado', { categoryId: cat('Comida', 'gasto'), method: 'tarjeta', src: bank });
      add('gasto', 1800 + rnd(0, 4000), day(8), 'Cena', { categoryId: cat('Restaurantes y ocio', 'gasto'), method: 'efectivo', src: cash });
      add('gasto', 1200 + rnd(0, 2500), day(22), 'Cine y algo', { categoryId: cat('Restaurantes y ocio', 'gasto'), method: 'bizum', src: bank });
      add('gasto', 3990, day(3), 'Cuota gimnasio', { categoryId: cat('Gimnasio y deporte', 'gasto'), method: 'tarjeta', src: bank });
      add('gasto', 2000, day(5), 'Abono transporte', { categoryId: cat('Transporte', 'gasto'), method: 'tarjeta', src: bank });
      add('gasto', 1299, day(12), 'Streaming', { categoryId: cat('Suscripciones', 'gasto'), method: 'tarjeta', src: bank });
      if (k % 2 === 0) add('gasto', 3000 + rnd(0, 6000), day(15), 'Ropa', { categoryId: cat('Ropa y accesorios', 'gasto'), method: 'tarjeta', src: bank });
      add('transferencia', 10000, day(2), 'Ahorro mensual', { src: bank, dst: sav });
      add('transferencia', 5000, day(14), 'Retirada cajero', { src: bank, dst: cash });
      add('compra', 10000, day(6), 'Aportación periódica', { src: bank, inv: etf.id });
      add('valoracion', rnd(-1500, 3500), day(27), '', { inv: etf.id });
    }
    const addB = (n, v) => { const id = cat(n, 'gasto'); if (id && !budgetOf(id)) S.budgets.push({ id: uid(), categoryId: id, limit: v, isDemo: true }); };
    addB('Comida', 20000); addB('Restaurantes y ocio', 10000);
    S.goals.push({ id: uid(), name: 'Fondo de emergencia (demo)', target: 300000, kind: 'ahorros', icon: '🛡️', color: '#30D158', isDemo: true, created: Date.now() });
    save();
  }
  function removeDemo() {
    const demoInv = new Set(S.investments.filter((i) => i.isDemo).map((i) => i.id));
    S.movements = S.movements.filter((m) => !m.isDemo && !demoInv.has(m.inv));
    S.investments = S.investments.filter((i) => !i.isDemo);
    S.budgets = S.budgets.filter((b) => !b.isDemo);
    S.goals = S.goals.filter((g) => !g.isDemo);
    S.accounts = S.accounts.filter((a) => !a.isDemo);
    save();
  }

  // ======================================================================
  // Copias de seguridad
  // ======================================================================
  async function shareFile(name, text, type) {
    const blob = new Blob([text], { type });
    const file = new File([blob], name, { type });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: name }); return true; }
      catch (e) { if (e.name === 'AbortError') return false; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    return true;
  }
  async function exportBackup() {
    const name = `MisFinanzas-copia-${E.today()}.json`;
    const ok = await shareFile(name, JSON.stringify({ app: 'MisFinanzas', exported: new Date().toISOString(), data: S }, null, 1), 'application/json');
    if (ok) { S.settings.lastBackup = Date.now(); save(); render(); toast('Copia de seguridad creada'); }
  }
  function exportCSV() {
    const C = byId(S.categories), A = byId(S.accounts), V = byId(S.investments);
    const q = (s) => `"${String(s ?? '').replace(/"/g, '""')}"`;
    const lines = ['Fecha;Tipo;Importe;Categoría;Método;Cuenta origen;Cuenta destino;Inversión;Descripción'];
    for (const m of movsSorted()) {
      const [y, mo, d] = m.date.split('-');
      lines.push([`${d}/${mo}/${y}`, KIND_TITLE[m.kind], E.editable(m.kind === 'gasto' ? -m.amount : m.amount), C[m.categoryId]?.name, METHODS[m.method]?.title,
        A[m.src]?.name, A[m.dst]?.name, V[m.inv]?.name, m.note].map(q).join(';'));
    }
    shareFile(`MisFinanzas-movimientos-${E.today()}.csv`, '﻿' + lines.join('\n'), 'text/csv');
  }
  function importBackup(file) {
    const r = new FileReader();
    r.onload = () => {
      try {
        const parsed = JSON.parse(r.result), data = parsed.data || parsed;
        if (!Array.isArray(data.movements) || !Array.isArray(data.accounts)) throw new Error('formato');
        if (!confirm(`Restaurar la copia (${data.movements.length} movimientos, ${data.accounts.length} cuentas)?\nSe reemplazarán los datos actuales.`)) return;
        const keepPin = S.settings.pinHash, keepFace = S.settings.faceId;
        S = Object.assign(freshState(), data);
        S.settings = Object.assign(freshState().settings, data.settings, { onboarded: true, pinHash: keepPin, faceId: keepFace });
        save(); UI.stack = []; UI.tab = 'home'; render(); toast('Copia restaurada');
      } catch (e) { alert('El archivo no es una copia válida de Mis Finanzas.'); }
    };
    r.readAsText(file);
  }

  // ======================================================================
  // Acciones
  // ======================================================================
  function openSheet(type, ...args) { UI.menu = false; UI.sheets.push({ type, st: SHEETS[type].init(...args) }); renderMenu(); renderSheet(); }
  function closeSheet() { UI.sheets.pop(); renderSheet(); }
  function topSheet() { return UI.sheets[UI.sheets.length - 1]; }

  const A = {
    tab(t) { UI.tab = t; UI.stack = []; UI.menu = false; render(true); },
    push(p) { const [n, a] = p.split(':'); if (n === 'planning') UI.planningSeg = Number(a || 0); UI.stack.push(n === 'planning' ? 'planning' : p); UI.menu = false; render(true); },
    pop() { UI.stack.pop(); render(true); },
    toggleMenu() { UI.menu = !UI.menu; renderMenu(); },
    newMov(kind) { openSheet('movement', kind); },
    editMov(id) {
      const m = S.movements.find((x) => x.id === id); if (!m) return;
      if (['compra', 'venta', 'valoracion'].includes(m.kind)) openSheet('invOp', m.inv, m.kind, id); else openSheet('movement', m.kind, id);
    },
    deleteMov(id) {
      if (!confirm('¿Eliminar este movimiento?\nLos saldos, presupuestos y estadísticas se recalcularán automáticamente.')) return;
      S.movements = S.movements.filter((m) => m.id !== id); save(); UI.sheets = []; renderSheet(); render(); toast('Movimiento eliminado');
    },
    menuInvest() { UI.menu = false; renderMenu(); if (UI.stack[UI.stack.length - 1] !== 'investments') { UI.tab = 'home'; UI.stack = ['investments']; } render(true); },
    set(arg) {
      const sh = topSheet(); if (!sh) return;
      const i = arg.indexOf('|'), f = arg.slice(0, i), v = arg.slice(i + 1);
      sh.st[f] = v; if (SHEETS[sh.type].onSet) SHEETS[sh.type].onSet(sh.st, f); renderSheet(true);
    },
    toggleIn(arg) { const sh = topSheet(); const [list, v] = arg.split('|'); const L = sh.st[list]; const k = L.indexOf(v); if (k >= 0) L.splice(k, 1); else L.push(v); renderSheet(true); },
    resetFilters() { topSheet().st = emptyFilter(); renderSheet(true); },
    swapAccounts() { const st = topSheet().st; [st.src, st.dst] = [st.dst, st.src]; renderSheet(true); },
    async sheetSave() {
      const sh = topSheet(); if (!sh) return;
      const r = await SHEETS[sh.type].save(sh.st);
      if (r === true) { if (document.activeElement) document.activeElement.blur(); UI.sheets.pop(); renderSheet(); render(); }
      else if (r) alert(r);
    },
    sheetCancel() { closeSheet(); },
    openFilters() { openSheet('filters'); },
    clearFilters() { UI.filter = emptyFilter(); render(); },
    chartSel(arg) { selectChart(arg); },
    toggleHide() { S.settings.hide = !S.settings.hide; save(); render(); },
    theme(t) { S.settings.theme = t; save(); applyTheme(); render(); },
    async togglePin(_, el) {
      if (S.settings.pinHash) {
        const msg = S.settings.faceId ? '¿Quitar el código? También se desactivará Face ID, porque el código es su respaldo.' : '¿Desactivar el bloqueo con código?';
        if (confirm(msg)) { S.settings.pinHash = null; S.settings.faceId = null; save(); toast('Bloqueo desactivado'); }
        render();
      } else { el.checked = false; openSheet('pin'); }
    },
    async toggleFace(_, el) {
      if (S.settings.faceId) {
        if (confirm('¿Desactivar el desbloqueo con Face ID? Seguirá pidiéndose tu código.')) { S.settings.faceId = null; save(); toast('Face ID desactivado'); }
        render(); return;
      }
      el.checked = false;
      if (!S.settings.pinHash) { alert('Primero crea un código de 4 cifras de respaldo, por si alguna vez Face ID no funciona.'); openSheet('pin', true); return; }
      await enableFaceId();
    },
    faceUnlock() { faceUnlock(false); },
    async pinKey(k) {
      if (k === 'del') UI.pin = UI.pin.slice(0, -1); else if (UI.pin.length < 4) UI.pin += k;
      if (UI.pin.length === 4) {
        if ((await sha(UI.pin)) === S.settings.pinHash) { UI.unlocked = true; UI.pin = ''; render(); return; }
        UI.pin = ''; if (navigator.vibrate) navigator.vibrate(200); toast('Código incorrecto');
      }
      render();
    },
    anaG(g) { UI.analysis = { g, offset: 0 }; render(); },
    anaOff(d) { UI.analysis.offset = Math.min(0, UI.analysis.offset + Number(d)); render(); },
    planSeg(s) { UI.planningSeg = Number(s); render(); },
    catKind(k) { UI.catKind = k; render(); },
    newAccount(kind) { openSheet('account', null, kind); },
    editAccount(id) { openSheet('account', id); },
    archiveAccount(id) { const a = S.accounts.find((x) => x.id === id); a.archived = !a.archived; save(); UI.sheets = []; renderSheet(); render(); },
    deleteAccount(id) { if (!confirm('¿Eliminar la cuenta?')) return; S.accounts = S.accounts.filter((a) => a.id !== id); save(); UI.sheets = []; renderSheet(); render(); },
    newCategory(arg) { const [k, from] = String(arg).split('|'); openSheet('category', k, null, from === 'fromMovement'); },
    editCategory(id) { openSheet('category', null, id); },
    deleteCategory(id) {
      const c = S.categories.find((x) => x.id === id);
      if (!confirm(`¿Eliminar «${c.name}»? Sus movimientos pasarán a «${c.kind === 'gasto' ? 'Otros' : 'Otros ingresos'}».`)) return;
      const fb = S.categories.find((x) => x.kind === c.kind && x.system && x.id !== id);
      S.movements.forEach((m) => { if (m.categoryId === id) m.categoryId = fb ? fb.id : null; });
      S.budgets = S.budgets.filter((b) => b.categoryId !== id);
      S.categories = S.categories.filter((x) => x.id !== id);
      save(); UI.sheets = []; renderSheet(); render();
    },
    moveCat(arg) {
      const [id, d] = arg.split('|'), list = cats(UI.catKind), i = list.findIndex((c) => c.id === id), j = i + Number(d);
      if (j < 0 || j >= list.length) return;
      [list[i], list[j]] = [list[j], list[i]]; list.forEach((c, k) => { c.order = k; }); save(); render();
    },
    newInvestment() { openSheet('investment'); },
    editInvestment(id) { openSheet('investment', id); },
    invOp(arg) { const [id, k] = arg.split('|'); openSheet('invOp', id, k); },
    deleteInvestment(id) {
      if (!confirm('¿Eliminar esta inversión y todo su historial?')) return;
      S.movements = S.movements.filter((m) => m.inv !== id); S.investments = S.investments.filter((i) => i.id !== id);
      save(); UI.stack.pop(); render(true);
    },
    editBudget(id) { openSheet('budget', id); },
    removeBudget(id) { S.budgets = S.budgets.filter((b) => b.categoryId !== id); save(); UI.sheets = []; renderSheet(); render(); },
    newGoal() { openSheet('goal'); },
    editGoal(id) { openSheet('goal', id); },
    deleteGoal(id) { if (!confirm('¿Eliminar el objetivo?')) return; S.goals = S.goals.filter((g) => g.id !== id); save(); UI.sheets = []; renderSheet(); render(); },
    exportBackup() { exportBackup(); },
    exportCSV() { exportCSV(); },
    demoLoad() {
      if (!confirm('¿Cargar datos de DEMOSTRACIÓN?\nSe añadirán cuentas y movimientos inventados (marcados «demo») para probar la app.')) return;
      loadDemo(); render(); toast('Datos de demostración cargados');
    },
    demoRemove() { if (confirm('¿Eliminar los datos de demostración? Tus datos reales no se tocan.')) { removeDemo(); render(); toast('Datos de demostración eliminados'); } },
    eraseAll() {
      if (!confirm('¿Borrar TODOS tus datos? Se eliminarán cuentas, movimientos, inversiones, presupuestos y objetivos.')) return;
      if (!confirm('Esta acción no se puede deshacer. ¿Seguro?')) return;
      S = freshState(); save(); UI.stack = []; UI.tab = 'home'; UI.onbStep = 0; render();
    },
    onbNext() { UI.onbStep = 1; render(); },
    onbBack() { UI.onbStep = 0; render(); },
    onbFinish() {
      const v = (id) => { const s = $('#' + id).value.trim(); return s ? E.parse(s) : 0; };
      const cash = v('o_cash'), bank = v('o_bank'), sav = v('o_sav');
      if (cash == null || bank == null || sav == null) { alert('Alguna cantidad no es válida. Usa el formato 1.250,50'); return; }
      seedCategories();
      if (!S.accounts.some((a) => !a.isDemo)) {
        const mk = (name, kind, initial, order) => S.accounts.push({ id: uid(), name, kind, initial, icon: KIND_META[kind].icon, color: KIND_META[kind].color, order, isDefault: true, created: Date.now() });
        mk('Efectivo', 'efectivo', cash, 0);
        mk($('#o_bankName').value.trim() || 'Cuenta bancaria', 'banco', bank, 1);
        mk($('#o_savName').value.trim() || 'Ahorros', 'ahorro', sav, 2);
      }
      S.settings.onboarded = true; save(); render(true);
    }
  };

  // ======================================================================
  // Render
  // ======================================================================
  function applyTheme() {
    document.documentElement.dataset.theme = S.settings.theme;
    const dark = S.settings.theme === 'dark' || (S.settings.theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
    $('meta[name="theme-color"]').setAttribute('content', dark ? '#000000' : '#f2f2f7');
  }
  function renderMenu() {
    $('#addmenu').classList.toggle('show', UI.menu);
    $('#scrim').classList.toggle('show', UI.menu);
    const p = $('#tabbar .plus'); if (p) p.classList.toggle('open', UI.menu);
  }
  function renderTabbar() {
    const t = (id, icon, label) => `<button class="tab ${UI.tab === id ? 'on' : ''}" data-a="tab" data-arg="${id}">${icon}<span>${label}</span></button>`;
    $('#tabbar').innerHTML = `${t('home', IC.home, 'Inicio')}${t('movements', IC.list, 'Movimientos')}
      <button class="plus ${UI.menu ? 'open' : ''}" data-a="toggleMenu" aria-label="Añadir">${IC.plus}</button>${t('analysis', IC.pie, 'Análisis')}${t('profile', IC.user, 'Perfil')}`;
  }
  function render(scrollTop = false) {
    for (const k in CHARTS) delete CHARTS[k];
    const view = $('#view'), bar = $('#tabbar');
    if ((S.settings.pinHash || S.settings.faceId) && !UI.unlocked) {
      view.innerHTML = lockScreen(); view.style.padding = '0'; bar.style.display = 'none';
      if (S.settings.faceId && !UI.faceTried && document.visibilityState === 'visible') { UI.faceTried = true; setTimeout(() => faceUnlock(true), 250); }
      return;
    }
    if (!S.settings.onboarded) { view.innerHTML = pageOnboarding(); view.style.padding = '0'; bar.style.display = 'none'; return; }
    view.style.padding = ''; bar.style.display = '';
    view.innerHTML = pageCurrent();
    renderTabbar(); renderMenu();
    if (scrollTop) window.scrollTo(0, 0);
  }
  function saveText(sh) {
    const st = sh.st, edit = st.editingId || st.id;
    if (sh.type === 'movement') return edit ? 'Guardar cambios' : { gasto: 'Guardar gasto', ingreso: 'Guardar ingreso', transferencia: 'Hacer transferencia' }[st.kind];
    if (sh.type === 'invOp') return edit ? 'Guardar cambios' : { compra: 'Registrar compra', venta: 'Registrar venta', valoracion: 'Actualizar valor' }[st.kind];
    if (sh.type === 'filters') return 'Aplicar filtros';
    if (sh.type === 'pin') return 'Guardar código';
    return edit ? 'Guardar cambios' : 'Guardar';
  }
  function renderSheet(keepScroll = false) {
    const host = $('#sheet');
    const sh = topSheet();
    if (!sh) { host.innerHTML = ''; document.body.style.overflow = ''; return; }
    const def = SHEETS[sh.type];
    const prevBody = host.querySelector('.sheet-body'), scroll = keepScroll && prevBody ? prevBody.scrollTop : 0;
    const sameSheet = host.dataset.key === String(UI.sheets.length) + sh.type;
    host.dataset.key = String(UI.sheets.length) + sh.type;
    host.innerHTML = `<div class="sheet-wrap" style="${sameSheet ? 'animation:none' : ''}"><div class="sheet" style="${sameSheet ? 'animation:none' : ''}">
      <div class="sheet-head"><button class="l" data-a="sheetCancel" aria-label="Volver">${IC.back}<span>Volver</span></button><b>${esc(def.title(sh.st))}</b>
        <button class="r" data-a="sheetSave">${def.saveLabel ? 'Aplicar' : 'Guardar'}</button></div>
      <div class="sheet-body">${def.body(sh.st)}
        <div class="sheet-actions"><button class="btn save" data-a="sheetSave">✓ ${esc(saveText(sh))}</button>
        <button class="btn ghost" data-a="sheetCancel">Cancelar y volver</button></div></div></div></div>`;
    document.body.style.overflow = 'hidden';
    const body = host.querySelector('.sheet-body');
    body.scrollTop = scroll;
    if (!sameSheet) { const af = host.querySelector('[autofocus]'); if (af) setTimeout(() => af.focus(), 320); }
  }

  // ======================================================================
  // Eventos (delegación)
  // ======================================================================
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-a]');
    if (!el) return;
    if (el.tagName === 'INPUT' && el.type === 'checkbox' && !el.dataset.f) { A[el.dataset.a] && A[el.dataset.a](el.dataset.arg, el, e); return; }
    if (el.tagName === 'INPUT') return;
    e.preventDefault();
    const fn = A[el.dataset.a];
    if (fn) fn(el.dataset.arg, el, e);
  });
  document.addEventListener('input', (e) => {
    const el = e.target;
    if (el.id === 'search') { UI.search = el.value; const r = $('#movResults'); if (r) r.innerHTML = movementsResults(); return; }
    const f = el.dataset && el.dataset.f; const sh = topSheet();
    if (!f || !sh) return;
    sh.st[f] = el.type === 'checkbox' ? el.checked : el.value;
    if (el.dataset.rerender) renderSheet(true);
    else if (el.dataset.live && SHEETS[sh.type].live) SHEETS[sh.type].live(sh.st); // sin re-renderizar: el teclado no se cierra
  });
  document.addEventListener('change', (e) => {
    const el = e.target;
    if (el.id === 'importFile' && el.files[0]) { importBackup(el.files[0]); el.value = ''; return; }
    const f = el.dataset && el.dataset.f; const sh = topSheet();
    if (!f || !sh) return;
    sh.st[f] = el.type === 'checkbox' ? el.checked : el.value;
    if (el.tagName === 'SELECT' || el.dataset.rerender) renderSheet(true);
  });
  // Con el teclado abierto, iOS desplaza la pantalla: ajustamos el formulario a la zona visible
  // para que la cabecera (Volver / Guardar) no desaparezca nunca.
  if (window.visualViewport) {
    const vv = window.visualViewport, root = document.documentElement;
    const fit = () => { root.style.setProperty('--vvh', vv.height + 'px'); root.style.setProperty('--vvt', vv.offsetTop + 'px'); };
    vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); fit();
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && topSheet() && e.target.matches('#sheet input:not([type=checkbox])')) { e.preventDefault(); e.target.blur(); A.sheetSave(); }
    if (e.key === 'Escape' && topSheet()) closeSheet();
  });
  $('#scrim').addEventListener('click', () => { UI.menu = false; renderMenu(); });
  $('#addmenu').innerHTML = [
    ['newMov', 'gasto', '💸', '#FF453A', 'Añadir gasto', 'Comida, ocio, transporte…'],
    ['newMov', 'ingreso', '💰', '#30D158', 'Añadir ingreso', 'Nómina, clases, Bizum…'],
    ['newMov', 'transferencia', '🔄', '#0A84FF', 'Transferencia', 'Mover dinero entre tus cuentas'],
    ['menuInvest', '', '📈', '#BF5AF2', 'Inversión', 'Comprar, vender o actualizar valor']
  ].map(([a, arg, ic, col, t, s]) => `<button class="menu-opt" data-a="${a}" data-arg="${arg}">${badge(ic, col, 'lg')}<div style="flex:1"><b>${t}</b><span>${s}</span></div><span class="chev">›</span></button>`).join('');

  document.addEventListener('visibilitychange', () => {
    const locked = S.settings.pinHash || S.settings.faceId;
    if (document.visibilityState === 'hidden' && locked) { UI.unlocked = false; UI.pin = ''; UI.faceTried = false; UI.sheets = []; renderSheet(); render(); }
    else if (document.visibilityState === 'visible' && locked && !UI.unlocked && !UI.faceTried) render();
  });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);

  applyTheme();
  render();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
  window.__MF = { get state() { return S; }, A, UI };
})();
