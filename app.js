'use strict';
/* =========================================================
   My Money — Version 2
   Accounts: Neo (3 savings parts, $), Whish ($), Cash (L.L + $)
   Week = Friday → Thursday (clients pay on Friday).
   Data is saved in this browser and, when connected, in the cloud (Supabase).
   ========================================================= */

const KEY = 'moneysite.v1';          // storage key (data inside has its own version number)
const VIEW_KEY = 'moneysite.view';
const CLOUD_KEY = 'moneysite.cloud';
const Q = new URLSearchParams(location.search);

/* ---------- dates ---------- */
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
// "?today=2026-12-10" lets us test other days (testing only)
const TODAY = /^\d{4}-\d{2}-\d{2}$/.test(Q.get('today') || '') ? Q.get('today') : iso(new Date());
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const toDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const addDays = (s, n) => { const d = toDate(s); d.setDate(d.getDate() + n); return iso(d); };
const daysBetween = (a, b) => Math.round((toDate(b) - toDate(a)) / 864e5);
const weekStart = s => addDays(s, -((toDate(s).getDay() - 5 + 7) % 7));   // the Friday on/before s (weeks run Fri → Thu)
const nextThu = s => addDays(s, (4 - toDate(s).getDay() + 7) % 7);         // the Thursday on/after s
const monthEnd = (ym, k) => { const [y, m] = ym.split('-').map(Number); return iso(new Date(y, m + k, 0, 12)); };
const fmtDay = s => { const d = toDate(s); return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`; };
const fmtDM = s => { const d = toDate(s); return `${d.getDate()} ${MONTHS[d.getMonth()]}`; };
const fmtDMY = s => { const d = toDate(s); return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
const fmtRange = ws => `${fmtDay(ws)} – ${fmtDay(addDays(ws, 6))}`;
const WS = weekStart(TODAY);       // this week's Thursday
const WE = addDays(WS, 6);         // this week's Wednesday
const YM = TODAY.slice(0, 7);      // this month

/* ---------- small helpers ---------- */
const uid = () => Math.random().toString(36).slice(2, 10);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = s => document.querySelector(s);
const sum = (arr, f = x => x) => arr.reduce((a, x) => a + f(x), 0);

/* ---------- icons (simple line icons) ---------- */
const I = {
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  arrow: '<path d="M7 17 17 7M8 7h9v9"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  wallet: '<path d="M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-3"/><path d="M21 9h-5a3 3 0 0 0 0 6h5V9z"/>',
  bag: '<path d="M6 7h12l1 14H5L6 7z"/><path d="M9 7a3 3 0 0 1 6 0"/>',
  coins: '<circle cx="9" cy="9" r="6"/><path d="M15.4 9.3a6 6 0 1 1-6.1 6.1"/>',
  receipt: '<path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2V3z"/><path d="M9 8h6M9 12h6"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  sliders: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6.5 6.5 0 0 1 3.5 6"/>',
  food: '<path d="M7 3v18M4 3v5a3 3 0 0 0 6 0V3"/><path d="M17 21V3c-2.2 1-3.5 3.6-3.5 7.5S15 14 17 14"/>',
  car: '<path d="M5 17V11l2.2-5h9.6L19 11v6"/><path d="M3 11h18v6H3z"/><path d="M6 17v2M18 17v2"/><circle cx="7.5" cy="14" r=".8"/><circle cx="16.5" cy="14" r=".8"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z"/>',
  phone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
  heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3z"/>',
  dots: '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>',
  piggy: '<path d="M4.5 11.5A7 6 0 0 1 17 8h2v3l2 1v3l-2 1-1.5 3H15v-2H9v2H6.5L5 16.5a6 6 0 0 1-.5-5z"/><circle cx="15" cy="11" r=".7"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/>',
  history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
  down: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  up: '<path d="M12 15V4M7 9l5-5 5 5M5 20h14"/>',
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9v11h13V9"/><path d="M10 20v-6h4v6"/>',
  hand: '<path d="M7 11V6a1.5 1.5 0 0 1 3 0v4M10 10V4.5a1.5 1.5 0 0 1 3 0V10M13 10V5.5a1.5 1.5 0 0 1 3 0V12M16 9a1.5 1.5 0 0 1 3 0v4a7 7 0 0 1-7 7h-1a6 6 0 0 1-5-2.7L3.5 14a1.5 1.5 0 0 1 2.5-1.7L7 14"/>',
  gift: '<rect x="3" y="8" width="18" height="5" rx="1"/><path d="M5 13v8h14v-8M12 8v13"/><path d="M12 8C10 8 7 7.5 7 5.5S9.5 3.5 12 8zm0 0c2 0 5-.5 5-2.5S14.5 3.5 12 8z"/>',
  bike: '<circle cx="5.5" cy="17" r="3"/><circle cx="18.5" cy="17" r="3"/><path d="M5.5 17 9 10h6l3.5 7M9 10 7.5 7H5M15 10l-1.5-4H17"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 13h18"/>',
  swap: '<path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>',
  bank: '<path d="M3 10 12 4l9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/>',
  cash: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 9.5v5M18 9.5v5"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  cloud: '<path d="M7 18a4.5 4.5 0 0 1-.5-9A6 6 0 0 1 18 8.5 4.5 4.5 0 0 1 17.5 18H7z"/>',
  fee: '<path d="M19 5 5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',
};
const ic = (n, s = 18) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${I[n] || ''}</svg>`;

/* ---------- categories ---------- */
const CATS = [
  { id: 'food', label: 'Food', icon: 'food', color: '#9ADE5B' },
  { id: 'transport', label: 'Transport', icon: 'car', color: '#1F4A17' },
  { id: 'shopping', label: 'Shopping', icon: 'bag', color: '#F5A524' },
  { id: 'bills', label: 'Bills', icon: 'bolt', color: '#5B8DEF' },
  { id: 'phone', label: 'Phone', icon: 'phone', color: '#2BB5A0' },
  { id: 'health', label: 'Health', icon: 'heart', color: '#E5484D' },
  { id: 'fun', label: 'Fun', icon: 'star', color: '#A970FF' },
  { id: 'other', label: 'Other', icon: 'dots', color: '#A3A39E' },
];
// the user (30 Dec): things you take from your own shop = spending, only the 🟢 capital, no profit
const CAT = Object.fromEntries([...CATS, { id: 'myshop', label: 'From my shop', icon: 'bag', color: '#F76B15' }].map(c => [c.id, c]));
const INCS = [
  { id: 'gift', label: 'Gift', icon: 'gift', color: '#F06BB4' },
  { id: 'delivery', label: 'Delivery', icon: 'bike', color: '#F76B15' },
  { id: 'work', label: 'Work', icon: 'briefcase', color: '#5B8DEF' },
  { id: 'mama', label: 'Mama', icon: 'heart', color: '#7CC743' },
  { id: 'transfer', label: 'Transfer', icon: 'swap', color: '#2BB5A0' },
  { id: 'other', label: 'Other', icon: 'plus', color: '#8D6E63' },
];
const INC = Object.fromEntries(INCS.map(c => [c.id, c]));
const PALETTE = ['#7CC743', '#F5A524', '#5B8DEF', '#E5484D', '#A970FF', '#2BB5A0', '#F06BB4', '#8D6E63'];

/* ---------- data ---------- */
const DEFAULT_ACCT = { daily: 'cash', clients: 'cash', loan: 'neo.general', spend: 'whish', income: 'cash', give: 'neo.clients' };
const EVERYDAY = ['cash', 'whish'];   // spending and extra income use only these two
// 1 month = 4 weeks (the user's choice, 7 Dec)
const perWeek = monthly => Math.round(monthly / 4 * 100) / 100;
const perMonth = weekly => weekly * 4;
// all savings parts work per week ("weekly" = how much to put in each week)
const DEFAULT_POTS = () => [
  // $30 a week in total: Client payments $17.64 + General savings $12.36
  { id: 'clients', name: 'Client payments', kind: 'clients', weekly: 12.5, color: '#5B8DEF', icon: 'users' },
  { id: 'general', name: 'General savings', kind: 'weekly', weekly: 25, color: '#7CC743', icon: 'piggy' },
];
// third fresh start (16 Nov): every account starts at 0 — the user enters everything from Thu 19 Nov
const DEFAULT_START = () => ({ 'cash:LL': 0, 'cash:USD': 0, 'whish:USD': 0, 'neo.clients:USD': 0, 'neo.general:USD': 0 });

// Fresh start on Tue 8 Dec 2026 (asked 7 Dec): everything before 8 Dec is not counted in balances.
function defaults() {
  const START = '2026-12-08';
  // clients: money given before using the site; week 1 = Fri 20 Nov; weeks 1–3 already paid (before the start)
  const client = (name, color, give, pay, weeks, start, paid) => ({
    id: uid(), name, color, give, pay, weeks,
    rounds: [{ id: uid(), start, give, pay, weeks, given: true, from: 'before', paid }],
  });
  return {
    v: 2, m3: true, m4: true, m5: true, m6: true, m7: true, m8: true, m9: true, m10: true,
    reset: RESET_ID, updatedAt: null, leftoverAsked: {},
    settings: {
      name: 'Daniel', rate: 90000, startDate: START,
      dailyHistory: [{ from: '2026-12-09', amount: 400000 }], dailyAmount: 400000, dailyStart: START,
      saveStart: START, savePeriodWeeks: 2, acct: { ...DEFAULT_ACCT },
    },
    start: DEFAULT_START(),
    pots: DEFAULT_POTS(),
    clients: [
      // Fatima got her money a week later: week 1 = Fri 27 Nov; paid 27 Nov and 4 Dec
      client('Fatima', PALETTE[1], 100, 700000, 17, '2026-11-20', { 1: '2026-11-27', 2: '2026-12-04' }),
      // Bilal: week 1 = Fri 20 Nov; paid 20 Nov, 27 Nov and 4 Dec
      client('Bilal', PALETTE[2], 200, 800000, 34, '2026-11-13', { 1: '2026-11-20', 2: '2026-11-27', 3: '2026-12-04' }),
    ],
    loans: [],
    expenses: [], incomes: [], transfers: [], adjusts: [], exchanges: [], owed: [],
    planLog: [{ from: START, clientsLL: 1500000, saveWeekUSD: 37.5 }],
    weeks: {},
  };
}

// upgrade older saved data to the newest shape
// One-time fresh start (asked for on 2026-11-15): any data saved before this is replaced
// by the clean starting data. Data saved after it carries this id and is kept.
const RESET_ID = 'fresh-2026-12-08';   // fresh start asked 7 Dec (starts Tue 8 Dec) — do NOT change unless the user asks for a full reset
function migrate(s) {
  if (!s || typeof s !== 'object') return null;
  if ((s.v === 1 || s.v === 2) && s.reset !== RESET_ID) {
    // updatedAt stays empty: if the cloud already has fresh-start data (maybe with new entries), the cloud copy wins
    return defaults();
  }
  if (s.v === 2) {
    s.settings.acct = { ...DEFAULT_ACCT, ...(s.settings.acct || {}) };
    for (const k of ['expenses', 'incomes', 'transfers', 'adjusts', 'exchanges']) s[k] = s[k] || [];
    s.weeks = s.weeks || {};
    if (!s.m3) {
      // Version 3: savings parts become weekly, Bilal's loan goes to Neo · General savings,
      // spending and extra income use only Cash or Whish
      for (const p of s.pots) {
        if (p.id === 'license') { p.kind = 'weekly'; p.weekly = perWeek(25); delete p.due; }
        else if (p.kind === 'monthly') { p.kind = 'weekly'; p.weekly = perWeek(+p.monthly || 0); delete p.monthly; }
        else if (p.kind === 'goal') { p.kind = 'weekly'; p.weekly = p.weekly || 0; delete p.due; }
      }
      s.settings.acct.loan = 'neo.general';
      if (!EVERYDAY.includes(s.settings.acct.spend)) s.settings.acct.spend = 'whish';
      if (!EVERYDAY.includes(s.settings.acct.income)) s.settings.acct.income = 'cash';
      s.m3 = true;
    }
    if (!s.m4) {
      // General savings: $100 a month = $50 from Bilal's loan + $50 you save yourself ($11.54 a week)
      const g = s.pots.find(p => p.id === 'general');
      if (g && Math.abs((+g.weekly || 0) - perWeek(100)) < 0.01) g.weekly = perWeek(50);
      s.m4 = true;
    }
    if (!s.m5) {
      // daily income (300,000 L.L) starts Monday 16 Nov; weekly saving still starts Thursday 19 Nov
      if (s.settings.dailyStart === '2026-11-19') s.settings.dailyStart = '2026-11-16';
      if (!s.settings.saveStart) s.settings.saveStart = '2026-11-19';
      s.m5 = true;
    }
    if (!s.m6) {
      // exactly $30 a week: Client payments $17.64 + General savings $12.36; daily spending money with carry-over
      const c = s.pots.find(p => p.id === 'clients'); if (c) c.weekly = 17.64;
      const g = s.pots.find(p => p.id === 'general'); if (g) g.weekly = 12.36;
      s.leftoverAsked = s.leftoverAsked || {};
      s.m6 = true;
    }
    if (!s.m7) {
      // clients pay on Friday; Bilal's loan every 4 weeks on Friday (first Fri 27 Nov)
      for (const c of s.clients) { const r = c.rounds[0]; if (c.rounds.length === 1 && r.start === '2026-11-19' && !Object.keys(r.paid).length) r.start = '2026-11-20'; }
      for (const l of s.loans) if (!l.firstDue && !Object.keys(l.paid).length) { l.firstDue = '2026-11-27'; delete l.firstMonth; }
      s.m7 = true;
    }
    if (!s.m8) {
      // week 1 for clients = Fri 20 Nov; old loan first payment Fri 18 Dec; saving starts Fri 20 Nov
      for (const c of s.clients) { const r = c.rounds[0]; if (c.rounds.length === 1 && ['2026-11-19', '2026-11-20'].includes(r.start) && !Object.keys(r.paid).length) r.start = '2026-11-13'; }
      for (const l of s.loans) if (!Object.keys(l.paid).length) { l.firstDue = '2026-12-18'; delete l.firstMonth; }
      if (!s.settings.saveStart || s.settings.saveStart === '2026-11-19') s.settings.saveStart = '2026-11-20';
      s.m8 = true;
    }
    if (!s.m9) {
      // 7 Dec: daily income 450,000 from 8 Dec; Mama removed; Bilal's old loan cancelled;
      // clients $100 every 4 months + $200 every 8 months = $12.50 a week; General $25 a week; 1 month = 4 weeks
      const st = s.settings;
      const oldClients = sum(s.clients.filter(c => !c.stopped && c.rounds[c.rounds.length - 1].given), c => +c.rounds[c.rounds.length - 1].pay || 0);
      const oldSave = sum(s.pots, p => +p.weekly || 0);
      st.dailyHistory = [{ from: st.dailyStart || '2026-11-19', amount: +st.dailyAmount || 300000 }, { from: '2026-12-08', amount: 450000 }];
      const mama = s.clients.find(c => c.name === 'Mama'); if (mama) mama.stopped = '2026-12-07';
      for (const l of s.loans) if (/old loan/i.test(l.label || '')) l.closed = '2026-12-07';
      const cp = s.pots.find(p => p.id === 'clients'); if (cp) cp.weekly = 12.5;
      const g = s.pots.find(p => p.id === 'general'); if (g) g.weekly = 25;
      const newClients = sum(s.clients.filter(c => !c.stopped && c.rounds[c.rounds.length - 1].given), c => +c.rounds[c.rounds.length - 1].pay || 0);
      s.planLog = [{ from: st.saveStart || '2026-11-20', clientsLL: oldClients, saveWeekUSD: oldSave }, { from: '2026-12-08', clientsLL: newClients, saveWeekUSD: sum(s.pots, p => +p.weekly || 0) }];
      s.m9 = true;
    }
    if (!s.m10) {
      s.settings.savePeriodWeeks = 2;   // move money to Neo every 2 weeks ($75)
      // payments the user told us about on 7 Dec: Bilal paid 3 weeks, Fatima paid 2 weeks (only fill what is missing)
      const fill = (name, count) => {
        const c = s.clients.find(x => x.name === name && !x.stopped); if (!c) return;
        const r = c.rounds[c.rounds.length - 1]; if (!r.given || Object.keys(r.paid).length >= count) return;
        for (let i = 1; i <= count; i++) if (!r.paid[i]) r.paid[i] = addDays(r.start, 7 * i);
      };
      fill('Bilal', 3); fill('Fatima', 2);
      s.m10 = true;
    }
    if (!s.m11) { s.settings.allowStart = '2026-12-09'; s.m11 = true; }   // daily spending money from 9 Dec, no leftover from before
    if (!s.m12) {
      // 9 Dec: daily income (450,000) starts today, not 8 Dec. The balance the user typed today stays the same:
      // the 8 Dec income is removed and today's Cash "fix" grows by the same amount.
      const h = s.settings.dailyHistory || [];
      const first = h.find(x => x.from === '2026-12-08');
      if (first) {
        first.from = '2026-12-09';
        const fixes = (s.adjusts || []).filter(a => a.acct === 'cash' && a.cur === 'LL' && a.date >= '2026-12-09').sort((a, b) => (a.ts || 0) - (b.ts || 0));
        if (fixes.length) fixes[fixes.length - 1].delta = Math.round((+fixes[fixes.length - 1].delta || 0) + (+first.amount || 450000));
      }
      s.m12 = true;
    }
    if (!s.m13) {
      const h = s.settings.dailyHistory || [];
      const today9 = h.find(x => x.from === '2026-12-09');
      if (today9 && +today9.amount !== 400000) {
        const diff = (+today9.amount || 0) - 400000;   // 450,000 → 400,000 = 50,000 less already counted for 9 Dec
        today9.amount = 400000;
        const fixes = (s.adjusts || []).filter(a => a.acct === 'cash' && a.cur === 'LL' && a.date >= '2026-12-09').sort((a, b) => (a.ts || 0) - (b.ts || 0));
        if (fixes.length) fixes[fixes.length - 1].delta = Math.round((+fixes[fixes.length - 1].delta || 0) + diff);
      }
      s.settings.dailyAmount = 400000;
      s.m13 = true;
    }
    if (!s.m14) {
      const g = s.pots.find(p => p.id === 'general'); if (g) g.weekly = 21.111111;   // $42.22 every 2 weeks
      const cl = sum(s.clients.filter(c => !c.stopped && c.rounds[c.rounds.length - 1].given), c => +c.rounds[c.rounds.length - 1].pay || 0);
      s.planLog = (s.planLog || []).filter(p => p.from < '2026-12-09');
      s.planLog.push({ from: '2026-12-09', clientsLL: cl, saveWeekUSD: sum(s.pots, p => +p.weekly || 0) });
      s.m14 = true;
    }
    if (!s.m15) {
      const g = s.pots.find(p => p.id === 'general'); if (g) g.weekly = 25;   // $50 every 2 weeks
      const cl = sum(s.clients.filter(c => !c.stopped && c.rounds[c.rounds.length - 1].given), c => +c.rounds[c.rounds.length - 1].pay || 0);
      s.planLog = (s.planLog || []).filter(p => p.from < '2026-12-09');
      s.planLog.push({ from: '2026-12-09', clientsLL: cl, saveWeekUSD: sum(s.pots, p => +p.weekly || 0) });
      s.settings.fixedPerDay = 1275000 / 7;   // 182,143 L.L a day
      s.m15 = true;
    }
    if (!s.m16) {
      s.settings.whishPlan = { start: '2026-12-04', everyDays: 2, amount: 1.8, times: 14 };   // $1.80 every 2 days × 14 = $25.20 every 4 weeks
      delete s.settings.fixedPerDay;   // the user: "let it go down" — daily money = income − saving
      const cl = sum(s.clients.filter(c => !c.stopped && c.rounds[c.rounds.length - 1].given), c => +c.rounds[c.rounds.length - 1].pay || 0);
      s.planLog = (s.planLog || []).filter(p => p.from < '2026-12-10');
      for (const p of s.planLog) if (p.from >= '2026-12-09') p.fixedPerDay = 1275000 / 7;   // 9 Dec keeps the 182,143 it had
      s.planLog.push({ from: '2026-12-10', clientsLL: cl, saveWeekUSD: sum(s.pots, p => +p.weekly || 0) + 1.8 * 7 / 2 });
      s.m16 = true;
    }
    if (!s.m17) {
      // the user started the Whish saving on Fri 4 Dec: times 1–3 (4–5, 6–7, 8–9 Dec) are already done
      s.exchanges = s.exchanges || [];
      [['2026-12-04', 0], ['2026-12-06', 1], ['2026-12-08', 2]].forEach(([date, slot]) => {
        if (!s.exchanges.some(x => x.plan === 'whish' && x.slot === slot))
          s.exchanges.push({ id: uid(), date, acct: 'whish', cur: 'USD', amount: 1.8, got: 162000, note: 'Saving (before)', plan: 'whish', slot, before: true, ts: 0 });
      });
      s.m17 = true;
    }
    if (!s.m18) {
      s.settings.whishRate = 89500;
      for (const x of s.exchanges || []) if (x.plan === 'whish') {
        x.got = Math.round((+x.amount || 0) * 89500);
        if (x.before) { delete x.before; x.date = '2026-12-10'; x.note = 'Saving (times 1–3)'; }   // −$1.80 Whish $, +161,100 Whish L.L each
      }
      s.m18 = true;
    }
    if (!s.m19) {
      // the user (12 Dec): Fatima 16 payments, Bilal 32 payments, 2 paid each
      for (const [name, weeks] of [['fatima', 16], ['bilal', 32]]) {
        const c = s.clients.find(x => (x.name || '').trim().toLowerCase() === name); if (!c) continue;
        const r = c.rounds[c.rounds.length - 1]; r.weeks = weeks; r.paid = r.paid || {};
        for (const k of Object.keys(r.paid)) if (+k > 2) delete r.paid[k];
        for (const i of [1, 2]) if (!r.paid[i]) r.paid[i] = dueOf(r, i);
        if (dueOf(r, 3) < '2026-12-11') r.start = addDays('2026-12-11', -21);   // next payment (week 3) is Fri 11 Dec, nothing late
      }
      s.m19 = true;
    }
    if (!s.m20) {
      // the user (12 Dec): Fatima and Bilal paid this week (Fri 11 Dec, week 3)
      for (const name of ['fatima', 'bilal']) {
        const c = s.clients.find(x => (x.name || '').trim().toLowerCase() === name); if (!c) continue;
        const r = c.rounds[c.rounds.length - 1]; r.paid = r.paid || {};
        if (!r.paid[3]) r.paid[3] = '2026-12-11';
      }
      s.m20 = true;
    }
    if (!s.m21) {
      // the user (12 Dec): only 2 paid for each, and the 2nd is this week (Fri 11 Dec); next = week 3 on Fri 18 Dec
      for (const name of ['fatima', 'bilal']) {
        const c = s.clients.find(x => (x.name || '').trim().toLowerCase() === name); if (!c) continue;
        const r = c.rounds[c.rounds.length - 1];
        r.start = '2026-11-27';                                  // week 1 = Fri 4 Dec, week 2 = Fri 11 Dec
        r.paid = { 1: '2026-12-04', 2: '2026-12-11' };
      }
      s.m21 = true;
    }
    if (!s.m22) {
      // the user (13 Dec): Monday's daily income comes early — Sun 13 Dec gets 800,000, Mon 14 Dec gets none (same total)
      s.settings.dailyDays = { ...(s.settings.dailyDays || {}), '2026-12-13': 800000, '2026-12-14': 0 };
      s.m22 = true;
    }
    s.owed = s.owed || [];   // money you paid for someone, to get back later
    s.shop = s.shop || { items: [], buys: [], sales: [] };   // room market (18 Dec)
    if (!s.m23) {
      // the user (19 Dec): first stock for the shop, bought today
      if (!s.shop.items.length) {
        const add = (name, boxPrice, perBox, price, forWho, deal) => {
          const it = { id: uid(), name, cur: 'LL', price, forWho, boxPrice: perBox > 1 ? boxPrice : 0, perBox: perBox > 1 ? perBox : 0, cost: boxPrice / perBox, dealQty: deal ? deal[0] : 0, dealPrice: deal ? deal[1] : 0 };
          s.shop.items.push(it);
          s.shop.buys.push({ id: uid(), date: '2026-12-19', item: it.id, qty: perBox, total: boxPrice, cur: 'LL', acct: 'none', ts: Date.now() });
        };
        add('Rimas cake', 700000, 24, 50000, '', [2, 90000]);
        add('Cedars long', 720000, 10, 100000, '', null);
        add('Cedars short', 720000, 10, 90000, '', null);
        add('Marlboro Gold Craft', 1450000, 10, 170000, '', null);
        add('Mu\'assel', 550000, 1, 600000, '', null);
      }
      s.m23 = true;
    }
    if (!s.m24) {
      // the user (19 Dec): the balances got mixed up — all numbers start again from Sat 19 Dec and the user types the balances in again.
      // Kept: clients (2 payments each; the next one is Fri 18 Dec), savings parts, settings, the shop items.
      // The $75 in Neo was spent on shop stock, so Neo starts at 0; the 18–31 Dec saving ($25 + $50) is still to do.
      try { localStorage.setItem('moneysite.beforeReset2', JSON.stringify(s)); } catch { /* ignore */ }
      s.expenses = []; s.incomes = []; s.transfers = []; s.adjusts = []; s.exchanges = []; s.owed = []; s.weeks = {}; s.leftoverAsked = {};
      s.start = { ...DEFAULT_START(), 'whish:LL': 0 };
      s.settings.startDate = '2026-12-19';
      s.settings.dailyDays = { '2026-12-19': 0 };   // today's cash is in the balance the user types in
      for (const c of s.clients) { const r = c.rounds[c.rounds.length - 1]; for (const k of Object.keys(r.paid || {})) if (+k > 2) delete r.paid[k]; }
      for (const b of s.shop.buys) b.acct = 'none';
      s.m24 = true;
    }
    // the user (19 Dec): a client payment ticked after the reset counts in Cash even when its date (e.g. Fri 18 Dec) is before the reset; weeks 1–2 (4 and 11 Dec) do not
    if (!s.settings.clientsFrom) s.settings.clientsFrom = '2026-12-12';
    if (!s.m25) {
      // the user (19 Dec): keep the Whish saving from before the reset. The L.L wallet has 1,127,900 = 7 times × $1.80 (161,100 each),
      // so times 1–7 (4 → 16 Dec) are done; 'before' = counts for the plan only, not in balances
      s.exchanges = s.exchanges || [];
      for (let k = 0; k < 7; k++) if (!s.exchanges.some(x => x.plan === 'whish' && x.slot === k))
        s.exchanges.push({ id: uid(), date: addDays('2026-12-04', 2 * k), acct: 'whish', cur: 'USD', amount: 1.8, got: 161100, note: 'Saving', plan: 'whish', slot: k, before: true, ts: 0 });
      if (!(s.adjusts || []).some(a => a.acct === 'whish' && a.cur === 'LL')) s.start['whish:LL'] = 1127900;
      s.m25 = true;
    }
    if (!s.m28) {
      // the user (20 Dec): Siham's 2× Cedars short showed 0 L.L — give 0-total sales their normal price
      for (const x of s.shop.sales) if (!(+x.total > 0)) { const it = s.shop.items.find(i => i.id === x.item); if (it) x.total = +it.dealQty > 1 && +it.dealPrice > 0 ? Math.floor(x.qty / it.dealQty) * +it.dealPrice + (x.qty % it.dealQty) * +it.price : x.qty * +it.price; }
      s.m28 = true;
    }
    if (!s.m27) {
      // the user (19 Dec): keep aside a round number per piece — Rimas 30,000, Cedars 70,000, Marlboro 145,000, Mu'assel 550,000
      for (const it of s.shop.items) if (!(+it.keep > 0)) it.keep = it.cur === 'USD' ? Math.round(+it.cost * 2) / 2 : Math.round((+it.cost || 0) / 5000) * 5000;
      for (const x of s.shop.sales) if (!(+x.keepEach > 0)) { const it = s.shop.items.find(i => i.id === x.item); if (it) x.keepEach = it.keep; }
      s.m27 = true;
    }
    if (!s.m39) {
      // the user (28 Dec): the $150 goal is reached (moved to Neo by hand; the user types all money again with "Count all my money").
      // From 1 Jan the shop profit works in 4-week periods with a $50 goal; at the end the user chooses where the profit goes.
      s.settings.stockGoal = null;
      s.settings.shopPlan = s.settings.shopPlan || { oldFrom: '2026-12-18', from: '2027-01-01', weeks: 4, goal: 50, moves: {} };
      // Whish saving = Bilal's client payment saving: starts again on 1 Jan ($1.80 every 2 days × 14, then again)
      if (s.settings.whishPlan) Object.assign(s.settings.whishPlan, { start: '2027-01-01', name: 'Bilal · Whish saving' });
      for (const x of s.exchanges || []) if (x.plan === 'whish') x.plan = 'whish-old';   // money stays as it is, only the count starts again
      s.settings.counts = s.settings.counts || {};
      s.m38 = true; s.m39 = true;
    }
    if (!s.m38) {
      // the user (25 Dec): the shop goal is $125, all for the user (Neo · General savings); Fatima's $25 comes from elsewhere
      if (s.settings.stockGoal && !s.settings.stockGoal.doneOn) Object.assign(s.settings.stockGoal, { target: 125, clients: 0 });
      s.m38 = true;
    }
    if (!s.m37) {
      s.settings.mama = s.settings.mama || { name: 'Mama', daily: 50000, from: '2026-12-25', pays: [] };
      s.m37 = true;
    }
    if (!s.m36) {
      // the user (24 Dec): all sale money goes in a drawer; every evening split it into 🟢 and 🟡. Start on 25 Dec.
      s.settings.splitFrom = '2026-12-25'; s.settings.splitDone = s.settings.splitDone || {};
      s.m36 = true;
    }
    if (!s.m35) {
      // the user (23 Dec): unpaid "pay later" sales were paid by the user from Cash (the balance they count includes that)
      for (const x of s.shop?.sales || []) if (!x.paidOn) x.cover = 'cash';
      s.m35 = true;
    }
    if (!s.m34) {
      // the user (23 Dec): undo the "Stock money" part; the goal is $150 of shop profit, moved by hand in one go
      s.pots = s.pots.filter(p => p.id !== 'stock');
      s.settings.stockGoal = { target: 125, clients: 0, from: '2026-12-18', doneOn: null };   // 25 Dec: $125, all for the user
      // the Neo saving of 18 – 31 Dec counts as paid: that money (and the one before 18 Dec) went into the shop stock
      s.settings.potPaidElse = { ...(s.settings.potPaidElse || {}), '2026-12-18': 'used for the shop stock' };
      s.m33 = true; s.m34 = true;
    }
    if (!s.m33) {
      // the user (23 Dec): get back the money put into the shop stock: the 🟡 profit goes to Neo · Stock money,
      // $75 every 2 weeks, 2 times = $150. After that the profit goes to Cash again.
      if (!s.pots.find(p => p.id === 'stock')) s.pots.push({ id: 'stock', name: 'Stock money', kind: 'weekly', weekly: 37.5, target: 150, color: '#F5A524', icon: 'bag' });
      s.m33 = true;
    }
    if (!s.m32) {
      // the user (21 Dec): no daily income today (Mon 21 Dec) — they already took it
      s.settings.dailyDays = { ...(s.settings.dailyDays || {}), '2026-12-21': 0 };
      s.m32 = true;
    }
    if (!s.m31) {
      // the user (21 Dec): Sunday 800,000 (Sun + Mon), Monday 0. Sun 20 Dec stays 0 (already in the typed balance)
      s.settings.sunDouble = true;
      s.m31 = true;
    }
    if (!s.m30) {
      for (const it of s.shop.items) if (it.low == null) it.low = /rimas/i.test(it.name) ? 5 : -1;
      s.m30 = true;
    }
    if (!s.m29) {
      // the user (20 Dec): Home money got mixed up — Cash, Whish and Neo all go back to 0 and the user types them in again (Fix a balance).
      // Kept: the shop exactly as it is, the clients with 3 payments each (paid, already in the money the user types), the Whish saving plan progress.
      try { localStorage.setItem('moneysite.beforeReset3', JSON.stringify(s)); } catch { /* ignore */ }
      s.expenses = []; s.incomes = []; s.transfers = []; s.adjusts = []; s.owed = []; s.weeks = {}; s.leftoverAsked = {};
      s.exchanges = (s.exchanges || []).filter(x => x.plan === 'whish').map(x => ({ ...x, before: true }));   // plan count only, no money
      s.start = { ...DEFAULT_START(), 'whish:LL': 0 };
      s.settings.startDate = '2026-12-20';
      s.settings.dailyDays = { '2026-12-20': 0 };   // today's cash is in the balance the user types in
      s.settings.clientsFrom = '2026-12-21';         // weeks 1–3 are in the typed balance; week 4 on adds to Cash when ticked
      for (const c of s.clients) { const r = c.rounds[c.rounds.length - 1]; r.paid = r.paid || {}; for (const k of Object.keys(r.paid)) if (+k > 3) delete r.paid[k]; for (const i of [1, 2, 3]) if (!r.paid[i]) r.paid[i] = dueOf(r, i); }
      for (const b of s.shop.buys) if (b.acct === 'cash' || b.acct === 'whish') b.acct = 'none';
      s.m26 = true; s.m29 = true;
    }
    if (!s.m26) {
      // the user (19 Dec): week 3 was ticked before the payment fix and did not reach Cash — back to 2 payments each; ticking week 3 now adds it to Cash
      for (const c of s.clients) { const r = c.rounds[c.rounds.length - 1]; for (const k of Object.keys(r.paid || {})) if (+k > 2) delete r.paid[k]; }
      s.m26 = true;
    }
    if (!s.m40) {
      // the user (29 Dec): from 1 Jan ONE drawer (sales go to Cash, the 🟢 is taken out to the capital);
      // Neo once every 4 weeks: $125 General + $25 Fatima; spending from Cash; limit 712,500 a week + shop profit
      const st = s.settings;
      st.oneDrawer = '2027-01-01';
      st.saveStart = '2027-01-01'; st.savePeriodWeeks = 4;
      for (const p of s.pots || []) { if (p.id === 'general') p.weekly = 125 / 4; if (p.id === 'clients') p.weekly = 25 / 4; }
      st.acct = { ...(st.acct || {}), spend: 'cash' };
      st.spendLimit = st.spendLimit || { weekly: 712500, from: '2027-01-01' };
      s.m40 = true;
    }
    if (!s.m41) {
      // the user (29 Dec): Neo has 3 parts (General $125, Fatima $25, Bilal $25 every 4 weeks); no more Whish saving;
      // December's $175 is in a jar (9,000,000 = $100 already), moved to Neo by hand when it is full
      const st = s.settings;
      const cl = (s.pots || []).find(p => p.id === 'clients'); if (cl) { cl.name = 'Fatima payments'; cl.weekly = 25 / 4; }
      if (!s.pots.find(p => p.id === 'bilal')) s.pots.push({ id: 'bilal', name: 'Bilal payments', kind: 'weekly', weekly: 25 / 4, target: 0, color: '#A970FF', icon: 'users' });
      s.start = { ...(s.start || {}), 'neo.bilal:USD': (s.start || {})['neo.bilal:USD'] || 0 };
      st.whishPlan = null;
      st.jar = st.jar || { name: 'December saving', goal: 175, start: 100, by: '2026-12-31', adds: [], movedOn: null, split: { general: 125, clients: 25, bilal: 25 } };
      s.m41 = true;
    }
    if (!s.m42) {
      // the user (29 Dec): save $25 every 4 days (7 times = $175 in 28 days) into an "aside for Neo" box; put it in Neo when they can
      s.settings.aside = s.settings.aside || { from: '2027-01-01', payAt: 'end', every: 4, amount: 25, times: 7, caps: { general: 125, clients: 25, bilal: 25 }, takes: [], deps: [] };
      s.m42 = true;
    }
    if (!s.m43) {
      // the user (30 Dec): Fatima gets $100, Bilal $200 from their Neo part; December jar is $200 ($150 General)
      for (const p of s.pots || []) { if (p.id === 'clients') Object.assign(p, { who: 'Fatima', target: 100 }); if (p.id === 'bilal') Object.assign(p, { who: 'Bilal', target: 200 }); }
      const J = s.settings.jar; if (J && !J.movedOn) { J.goal = 200; J.split = { general: 150, clients: 25, bilal: 25 }; }
      s.m43 = true;
    }
    // the user (1 Jan): old pay-later sales not paid yet also wait — their 🟢 leaves the capital until they pay
    if (!s.m45) { for (const x of s.shop?.sales || []) if (x.cover === 'cash' && !x.paidOn && x.date < '2027-01-01') x.l2 = true; s.m45 = true; }
    if (!s.m44) { if (s.settings.aside) Object.assign(s.settings.aside, { monthly: true, from: '2027-01-01', times: 10, amount: 20 }); s.m44 = true; }
    return s;
  }
  if (s.v !== 1) return null;
  const d = defaults();
  const n = {
    ...d,
    settings: { ...d.settings, name: s.settings?.name || '', rate: +s.settings?.rate || 90000, dailyAmount: s.settings?.dailyAmount ?? 300000, dailyStart: s.settings?.dailyStart || d.settings.dailyStart },
    clients: s.clients || d.clients,
    loans: s.loans || d.loans,
    expenses: (s.expenses || []).map(x => ({ ...x, acct: x.acct || 'cash' })),
  };
  for (const c of n.clients) c.rounds.forEach((r, k) => { r.given = true; r.from = k === 0 ? 'before' : 'cash'; });
  // Fatima's first $100 is not given yet
  const f = n.clients.find(c => c.name === 'Fatima');
  if (f && f.rounds.length === 1 && !Object.keys(f.rounds[0].paid).length) { f.rounds[0].given = false; f.rounds[0].from = null; }
  return n;
}

let S, EV = null;
function readLocal() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }
function writeLocal() { try { localStorage.setItem(KEY, JSON.stringify(S)); return true; } catch { return false; } }
// save after a change: remember the time (for cloud sync) and upload soon
function save() {
  EV = null;
  if (S && S.v === 2) syncPlanLog();
  S.updatedAt = new Date().toISOString();
  if (!writeLocal()) toast('Could not save — browser storage is blocked');
  cloudSchedule();
}

/* ---------- money ---------- */
let VIEW = (() => { try { return localStorage.getItem(VIEW_KEY) || 'USD'; } catch { return 'USD'; } })();
const rate = () => +S.settings.rate || 90000;
const toLL = (a, cur) => (cur === 'USD' ? a * rate() : a);
const fLL = n => `${Math.round(n).toLocaleString('en-US')} L.L`;
const fUSD = n => {
  const v = Math.round(n * 100) / 100;
  return (v < 0 ? '-$' : '$') + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2 });
};
const native = (a, cur) => (cur === 'USD' ? fUSD(a) : fLL(a));
const money = ll => (VIEW === 'USD' ? fUSD(ll / rate()) : fLL(ll));       // in the chosen currency
const other = ll => (VIEW === 'USD' ? fLL(ll) : fUSD(ll / rate()));       // in the other currency

/* ---------- accounts ---------- */
function accts() {
  return [
    { key: 'cash', name: 'Cash', short: 'Cash', curs: ['LL', 'USD'], icon: 'cash', color: '#2BB5A0' },
    { key: 'whish', name: 'Whish', short: 'Whish', curs: ['USD', 'LL'], icon: 'phone', color: '#A970FF' },   // $ wallet + Lebanese (L.L) wallet
    ...S.pots.map(p => ({ key: 'neo.' + p.id, name: 'Neo · ' + p.name, short: p.name, curs: ['USD'], icon: p.icon || 'piggy', color: p.color || '#1F4A17', pot: p })),
  ];
}
const acctOf = k => accts().find(a => a.key === k);
const acctName = k => (k === 'before' ? 'Given before' : acctOf(k)?.name || 'Unknown');
// how a movement of money changes the account balances (USD-only accounts convert L.L at the rate)
function eff(acct, cur, amt) {
  const a = acctOf(acct);
  if (!a || !amt) return [];
  if (a.curs.includes(cur)) return [{ k: `${acct}:${cur}`, v: amt }];
  return [{ k: `${acct}:USD`, v: cur === 'LL' ? amt / rate() : amt * rate() }];
}

// spending and income from Whish use its $ wallet (L.L amounts are changed to $), never the L.L savings wallet
const backEff = (acct, cur, amt) => (acct === 'whish' && cur === 'LL' ? [{ k: 'whish:USD', v: Math.round(amt / whishRate() * 100) / 100 }] : eff(acct, cur, amt));
// the user (19 Dec): the Whish L.L wallet only changes with the Whish saving or a balance fix; every L.L in or out of Whish uses Whish $ at Whish's rate (89,500)
const walletEff = backEff;

/* ---------- clients & loans ---------- */
const roundOf = c => c.rounds[c.rounds.length - 1];
const nPaid = o => Object.keys(o.paid).length;
const dueOf = (r, i) => addDays(r.start, 7 * i);           // week i is due 7×i days after the money was given
// Bilal's old loan: every 4 weeks from the first payment date (a Friday); older data used the end of each month
const loanDue = (l, i) => (l.firstDue ? addDays(l.firstDue, 28 * (i - 1)) : monthEnd(l.firstMonth, i - 1));
const statusOf = (due, paid) => (paid ? 'paid' : due < WS ? 'late' : due <= WE ? 'due' : 'up');
const findClient = id => S.clients.find(c => c.id === id);
const activeClients = () => S.clients.filter(c => !c.stopped);
const activeLoans = () => S.loans.filter(l => !l.closed);
const findLoan = id => S.loans.find(l => l.id === id);

// every payment box of every current (given) round and loan
function allBoxes() {
  const out = [];
  for (const c of activeClients()) {
    const r = roundOf(c);
    if (!r.given) continue;
    for (let i = 1; i <= r.weeks; i++) out.push({ kind: 'client', id: c.id, i, name: c.name, color: c.color, due: dueOf(r, i), paid: r.paid[i], amount: r.pay, cur: 'LL', label: `Week ${i} of ${r.weeks}` });
  }
  for (const l of activeLoans()) {
    for (let i = 1; i <= l.count; i++) out.push({ kind: 'loan', id: l.id, i, name: `${l.name} · ${l.label}`, color: '#F76B15', due: loanDue(l, i), paid: l.paid[i], amount: l.amount, cur: 'USD', label: `Payment ${i} of ${l.count}` });
  }
  return out;
}

/* ---------- daily income, with changes over time ---------- */
// settings.dailyHistory = [{ from, amount }, ...] sorted by date; nothing is added before the first date
function dailyHistory() {
  const s = S.settings;
  if (Array.isArray(s.dailyHistory) && s.dailyHistory.length) return s.dailyHistory;
  return s.dailyStart ? [{ from: s.dailyStart, amount: +s.dailyAmount || 0 }] : [];
}
function dailyAt(d) {
  let amt = 0;
  for (const h of dailyHistory()) if (h.from <= d) amt = +h.amount || 0;
  return amt;
}
const dailyFirst = () => dailyHistory()[0]?.from || null;

/* ---------- money events (everything up to today) ---------- */
const ME_DRAWER = '2027-01-02';   // the user (2 Jan): from today 'For me' goes in the drawer (only the 🟢), then Split takes it out
const drawerFrom = () => S.settings.oneDrawer || '9999-12-31';
const oneDrawer = () => !!S.settings.oneDrawer;
function events() {
  if (EV) return EV;
  const ev = [], s = S.settings, A = s.acct;
  const from = s.startDate || '0000-00-00';   // the fresh start: earlier things are not counted
  const add = (e, fx, min = from) => { if (e.date < min) return; e.fx = fx; ev.push(e); };
  if (dailyFirst()) {
    const days = s.dailyDays || {};
    for (let d = dailyFirst(); d <= TODAY; d = addDays(d, 1)) {
      // the user (21 Dec): every Sunday gets Sunday + Monday (800,000), Monday gets nothing
      const dow = toDate(d).getDay();
      const amt = d in days ? +days[d] || 0 : s.sunDouble && dow === 0 ? dailyAt(d) + dailyAt(addDays(d, 1)) : s.sunDouble && dow === 1 ? 0 : dailyAt(d);
      if (amt > 0) add({ date: d, type: 'daily', title: 'Daily income', sub: fmtDay(d), amount: amt, cur: 'LL', sign: 1, src: 'Daily income', color: '#1F4A17', acct: A.daily }, eff(A.daily, 'LL', amt));
    }
  }
  for (const c of S.clients) {
    c.rounds.forEach((r, ri) => {
      if (r.given && r.from && r.from !== 'before' && r.start <= TODAY)
        add({ date: r.start, type: 'lend', title: `Gave ${c.name} money`, sub: `${fmtDay(r.start)} · round ${ri + 1}`, amount: r.give, cur: 'USD', sign: -1, color: c.color, who: c.name, acct: r.from }, eff(r.from, 'USD', -r.give));
      for (const [i, d] of Object.entries(r.paid))
        if (d <= TODAY) add({ date: d, type: 'client', title: `${c.name} paid`, sub: `${fmtDay(d)} · week ${i} of ${r.weeks}`, amount: r.pay, cur: 'LL', sign: 1, src: c.name, color: c.color, who: c.name, acct: A.clients }, eff(A.clients, 'LL', r.pay), s.clientsFrom || from);
    });
  }
  for (const l of S.loans) {
    for (const [i, d] of Object.entries(l.paid))
      if (d <= TODAY) add({ date: d, type: 'loan', title: `${l.name} paid · ${l.label.toLowerCase()}`, sub: `${fmtDay(d)} · payment ${i} of ${l.count}`, amount: l.amount, cur: 'USD', sign: 1, src: `${l.name} ${l.label.toLowerCase()}`, color: '#F76B15', acct: A.loan }, eff(A.loan, 'USD', l.amount));
  }
  for (const x of S.incomes) {
    if (x.date <= TODAY) add({ date: x.date, type: 'income', title: x.what || INC[x.type]?.label, sub: `${fmtDay(x.date)} · ${INC[x.type]?.label || 'Other'} · ${acctOf(x.acct)?.short || ''}${x.keep ? ' · not for spending' : ''}`, amount: +x.amount, cur: x.cur, sign: 1, src: INC[x.type]?.label || 'Other', color: INC[x.type]?.color, inc: x.type, keep: !!x.keep, id: x.id, ts: x.ts || 0, acct: x.acct }, walletEff(x.acct, x.cur, +x.amount));
  }
  for (const x of S.expenses) {
    if (x.date <= TODAY) add({ date: x.date, type: 'spend', title: x.note || CAT[x.cat]?.label || 'Spending', sub: `${fmtDay(x.date)} · ${CAT[x.cat]?.label || 'Other'} · ${acctOf(x.acct)?.short || ''}`, amount: +x.amount, cur: x.cur, sign: -1, cat: x.cat, id: x.id, ts: x.ts || 0, acct: x.acct }, walletEff(x.acct, x.cur, -x.amount));
  }
  for (const x of S.owed || []) {
    const ac = acctOf(x.acct)?.short || '';
    if (x.date <= TODAY) add({ date: x.date, type: 'owe', title: `Paid for ${x.who}`, sub: `${fmtDay(x.date)} · ${ac}${x.note ? ' · ' + x.note : ''} · ${x.back ? 'paid back' : 'owes you'}`, amount: +x.amount, cur: x.cur, sign: -1, id: x.id, ts: x.ts || 0, acct: x.acct }, walletEff(x.acct, x.cur, -x.amount));
    const ba = x.backAcct || x.acct;
    if (x.back && x.back <= TODAY) add({ date: x.back, type: 'oweback', title: `${x.who} paid you back`, sub: `${fmtDay(x.back)} · to ${acctOf(ba)?.short || ''}`, amount: +x.amount, cur: x.cur, sign: 1, id: x.id, ts: x.backTs || 0, acct: ba }, backEff(ba, x.cur, +x.amount));
  }
  // shop (the user, 20 Dec): sale money is kept aside (🟢 stock money + 🟡 profit), so it is NOT in Cash/Whish.
  // Buying stock from the shop money ('shop') does not touch Cash/Whish either; only from Cash/Whish does.
  // When a 2-week period ends, its profit is added to Cash on the first day of the next period.
  for (const b of S.shop?.buys || []) {
    if (b.acct === 'none' || b.acct === 'shop' || b.date > TODAY) continue;
    const nm = (S.shop.items.find(i => i.id === b.item) || {}).name || '?';
    add({ date: b.date, type: 'shopbuy', title: `Shop: bought ${b.qty}× ${nm}`, sub: `${fmtDay(b.date)} · ${acctOf(b.acct)?.short || ''}`, amount: +b.total, cur: b.cur, sign: -1, id: b.id, ts: b.ts || 0, acct: b.acct }, walletEff(b.acct, b.cur, -b.total));
  }
  // the user (23 Dec): "pay later" = the user pays it from Cash now; the customer pays back later into Cash or Whish
  // the user (29 Dec): from 1 Jan ONE drawer — every sale paid now goes into Cash; "Split the drawer" takes the 🟢 out to the capital;
  // pay later: only the 🟢 comes out of the drawer at the sale, and all the money comes back when they pay
  const DR = drawerFrom();
  {
    const byDay = {};
    for (const x of S.shop?.sales || []) if (x.date >= DR && x.date <= TODAY && x.paidOn && !x.cover) {
      const b = (byDay[x.date] ||= { n: 0, ll: 0, profit: 0, ts: 0 }); b.n += +x.qty; b.ll += toLL(+x.total, x.cur); b.profit += toLL(saleProfit(x), x.cur); b.ts = Math.max(b.ts, x.ts || 0);
    }
    for (const [d, b] of Object.entries(byDay)) add({ date: d, type: 'shopsale', title: 'Shop sales → drawer', sub: `${fmtDay(d)} · ${b.n} sold · 🟡 ${fLL(b.profit)} profit · Cash`, amount: b.ll, cur: 'LL', sign: 1, profit: b.profit, src: 'Shop profit', color: '#F5A524', ts: b.ts, acct: 'cash' }, eff('cash', 'LL', b.ll));
    for (const [d, r] of Object.entries(S.settings.splitDone || {})) {
      if (d < DR || !r || r === true || !(+r.keep > 0)) continue;
      const on = r.on || d; if (on > TODAY) continue;
      add({ date: on, type: 'shopsplit', title: 'Drawer → 🟢 shop capital', sub: `${fmtDay(on)} · sales of ${fmtDay(d)} · Cash`, amount: +r.keep, cur: 'LL', sign: -1, ts: r.ts || 0, acct: 'cash' }, eff('cash', 'LL', -r.keep));
    }
  }
  for (const x of S.shop?.sales || []) if (x.cover === 'me' && x.date <= TODAY) {
    const nm = (S.shop.items.find(i => i.id === x.item) || {}).name || '?';
    add({ date: x.date, type: 'spend', title: `From my shop: ${x.qty}× ${nm}`, sub: `${fmtDay(x.date)} · For me · 🟢 back to the capital · ${x.date >= ME_DRAWER ? 'Split the drawer' : 'Cash'}`, amount: +x.total, cur: x.cur, sign: -1, cat: 'myshop', ts: x.ts || 0, acct: 'cash' }, x.date >= ME_DRAWER ? [] : walletEff('cash', x.cur, -x.total));   // from 2 Jan the drawer split takes it from Cash
  }
  for (const x of S.shop?.sales || []) {
    if (x.cover !== 'cash' || x.date > TODAY) continue;
    const nm = (S.shop.items.find(i => i.id === x.item) || {}).name || '?', who = (x.who || '').trim() || 'someone';
    const one = x.date >= DR, out = one ? saleKeep(x) * +x.qty : +x.total;
    if (!newLater(x)) add({ date: x.date, type: 'shoplend', title: one ? `Shop: 🟢 for ${who} (pay later) → capital` : `Shop: you paid for ${who} (pay later)`, sub: `${fmtDay(x.date)} · ${x.qty}× ${nm} · Cash`, amount: out, cur: x.cur, sign: -1, ts: x.ts || 0, acct: 'cash' }, walletEff('cash', x.cur, -out));
    for (const p of x.parts || []) if (p.date <= TODAY) { const to = p.to || 'cash'; add({ date: p.date, type: 'shopback', title: `${who} paid you a part`, sub: `${fmtDay(p.date)} · ${x.qty}× ${nm} · ${acctOf(to)?.short || ''}`, amount: +p.amount, cur: x.cur, sign: 1, ts: p.ts || 0, acct: to }, backEff(to, x.cur, +p.amount)); }
    if (x.paidOn && x.paidOn <= TODAY && owedOf(x) > 0) {
      const to = x.back || 'cash';
      add({ date: x.paidOn, type: 'shopback', title: `${who} paid you back`, sub: `${fmtDay(x.paidOn)} · ${x.qty}× ${nm} · ${acctOf(to)?.short || ''}`, amount: owedOf(x), cur: x.cur, sign: 1, ts: x.paidTs || 0, acct: to }, backEff(to, x.cur, owedOf(x)));
    }
  }
  const J = S.settings.jar;
  for (const a of J?.adds || []) if (a.date <= TODAY) add({ date: a.date, type: 'jar', title: `${acctOf(a.from)?.short || '?'} → ${J.name} jar`, sub: `${fmtDay(a.date)} · ${fUSD(+a.usd)}${a.cur === 'MIX' ? ' · ' + mixTxt(a) : ''}`, amount: a.cur === 'MIX' ? +a.usd : +a.amt, cur: a.cur === 'MIX' ? 'USD' : a.cur, sign: -1, id: a.id, ts: a.ts || 0, acct: a.from }, a.cur === 'MIX' ? mixFx(a) : eff(a.from, a.cur, -a.amt));
  for (const p of S.settings.payouts || []) if (p.date <= TODAY && acctOf('neo.' + p.pot)) add({ date: p.date, type: 'payout', title: `Gave ${p.who} ${fUSD(+p.usd)}`, sub: `${fmtDay(p.date)} · from Neo · ${acctOf('neo.' + p.pot).short}`, amount: +p.usd, cur: 'USD', sign: -1, id: p.id, ts: p.ts || 0, acct: 'neo.' + p.pot }, eff('neo.' + p.pot, 'USD', -p.usd));
  const AS = S.settings.aside;
  for (const a of AS?.takes || []) if (a.date <= TODAY) add({ date: a.date, type: 'aside', title: 'Drawer → aside for Neo', sub: `${fmtDay(a.date)} · ${fUSD(+a.usd)} · ${mixTxt(a)}`, amount: +a.usd, cur: 'USD', sign: -1, id: a.id, ts: a.ts || 0, acct: a.from }, mixFx(a));
  for (const dp of AS?.deps || []) if (dp.date <= TODAY) for (const [k, v] of Object.entries(dp.parts || {})) if (+v > 0 && acctOf('neo.' + k)) add({ date: dp.date, type: 'asidemove', title: `Aside → Neo · ${acctOf('neo.' + k).short}`, sub: fmtDay(dp.date), amount: +v, cur: 'USD', sign: 1, id: dp.id, ts: dp.ts || 0, acct: 'neo.' + k }, eff('neo.' + k, 'USD', +v));
  if (J?.movedOn && J.movedOn <= TODAY) for (const [k, v] of Object.entries(J.split || {})) if (+v > 0 && acctOf('neo.' + k)) add({ date: J.movedOn, type: 'jarmove', title: `${J.name} jar → Neo · ${acctOf('neo.' + k).short}`, sub: fmtDay(J.movedOn), amount: +v, cur: 'USD', sign: 1, ts: J.movedTs || 0, acct: 'neo.' + k }, eff('neo.' + k, 'USD', +v));
  const M = S.settings.mama;
  for (const p of M?.pays || []) if (p.date <= TODAY) add({ date: p.date, type: 'mama', title: `${M.name} paid you`, sub: `${fmtDay(p.date)} · ${M.name}'s ${fLL(+M.daily)} a day · Cash`, amount: +p.amount, cur: 'LL', sign: 1, ts: p.ts || 0, acct: 'cash' }, eff('cash', 'LL', +p.amount));
  const SPL = S.settings.shopPlan;
  const MV_TO = { cash: ['cash', 'Cash'], whish: ['whish', 'Whish'], general: ['neo.general', 'Neo · General savings'], clients: ['neo.clients', 'Neo · Client payments'] };
  for (const [ps, m] of Object.entries(SPL?.moves || {})) {
    if (!m || !m.date || m.date > TODAY) continue;
    for (const [k, [acct, nm]] of Object.entries(MV_TO)) {
      const ll = Math.round(+m[k] || 0); if (!(ll > 0) || !acctOf(acct)) continue;
      add({ date: m.date, type: 'shopprofit', title: `Shop profit → ${nm}`, sub: `${fmtDay(m.date)} · profit of ${fmtDM(ps)} – ${fmtDM(shopPerOf(ps).pe)}`, amount: ll, cur: 'LL', sign: 1, src: 'Shop profit', color: '#F5A524', ts: m.ts || 0, acct }, backEff(acct, 'LL', ll));
    }
  }
  for (const t of S.transfers) {
    if (t.date > TODAY) continue;
    const fee = +t.fee || 0;
    add({ date: t.date, type: 'transfer', title: `${acctOf(t.from)?.short || '?'} → ${acctOf(t.to)?.short || '?'}`, sub: `${fmtDay(t.date)}${fee ? ' · fee ' + native(fee, t.cur) : ''}${t.note ? ' · ' + t.note : ''}`, amount: +t.amount, cur: t.cur, sign: 0, fee, id: t.id, ts: t.ts || 0, from: t.from, to: t.to },
      [...walletEff(t.from, t.cur, -(+t.amount + fee)), ...walletEff(t.to, t.cur, +t.amount)]);
  }
  for (const a of S.adjusts) {
    if (a.date <= TODAY) add({ date: a.date, type: 'adjust', title: `${acctOf(a.acct)?.short || '?'} balance fixed`, sub: fmtDay(a.date), amount: Math.abs(a.delta), cur: a.cur, sign: a.delta >= 0 ? 1 : -1, id: a.id, ts: a.ts || 0, acct: a.acct }, eff(a.acct, a.cur, a.delta));
  }
  // exchange inside Cash: give one currency, get the other (not income or spending)
  for (const x of S.exchanges || []) {
    if (x.date > TODAY || x.before) continue;   // 'before' = already done before using the site: counts for the plan only
    const toCur = x.cur === 'LL' ? 'USD' : 'LL';
    add({ date: x.date, type: 'exchange', title: /^whish/.test(x.plan || '') ? 'Whish saving ($ → L.L wallet)' : x.cur === 'LL' ? 'Changed L.L → $' : 'Changed $ → L.L', sub: `${fmtDay(x.date)} · ${(x.acct || 'cash') === 'whish' ? 'Whish' : 'Cash'}${x.note ? ' · ' + x.note : ''}`, amount: +x.amount, cur: x.cur, got: +x.got, toCur, sign: 0, id: x.id, ts: x.ts || 0, acct: x.acct || 'cash' },
      [{ k: `${x.acct || 'cash'}:${x.cur}`, v: -x.amount }, { k: `${x.acct || 'cash'}:${toCur}`, v: +x.got }]);
  }
  const order = { spend: 0, income: 0, owe: 0, oweback: 0, shopbuy: 0, shopsale: 0, shoplend: 0, shopback: 0, shopsale: 0, shopsplit: 0, jar: 0, jarmove: 0, aside: 0, asidemove: 0, payout: 0, mama: 0, shopprofit: 3, transfer: 0, adjust: 0, exchange: 0, client: 4, loan: 5, lend: 6, daily: 7 };
  ev.sort((a, b) => b.date.localeCompare(a.date) || order[a.type] - order[b.type] || (b.ts || 0) - (a.ts || 0));
  ev.forEach(e => { e.ll = e.type === 'transfer' ? -toLL(e.fee, e.cur) : e.type === 'exchange' ? 0 : toLL(e.amount, e.cur) * e.sign; });
  return (EV = ev);
}

function balances() {
  const b = { ...S.start };
  for (const e of events()) for (const f of e.fx) b[f.k] = (b[f.k] || 0) + f.v;
  return b;
}
const acctLL = (b, key) => (acctOf(key)?.curs || []).reduce((a, c) => a + toLL(b[`${key}:${c}`] || 0, c), 0);
function totals() {
  const b = balances();
  const all = accts();
  const total = sum(all, a => acctLL(b, a.key)) + (jarUSD() + asideUSD()) * rate();   // the jar and the aside box are real money too (waiting for Neo)
  const neoUSD = sum(all.filter(a => a.pot), a => b[`${a.key}:USD`] || 0);
  return { b, total, neoUSD, whish: b['whish:USD'] || 0, whishLL: b['whish:LL'] || 0, cashLL: b['cash:LL'] || 0, cashUSD: b['cash:USD'] || 0 };
}

function weekSum(ws, days = 7) {
  const we = addDays(ws, days - 1);
  const w = { ws, we, inc: 0, spent: 0, lent: 0, src: {}, cat: {}, list: [] };
  for (const e of events()) {
    if (e.date < ws || e.date > we) continue;
    w.list.push(e);
    if (e.type === 'shopsale') { const p = +e.profit || 0; w.inc += p; w.src[e.src] = (w.src[e.src] || 0) + p; continue; }
    const v = Math.abs(e.ll);
    if (['daily', 'client', 'loan', 'income', 'shopprofit'].includes(e.type)) { w.inc += v; w.src[e.src] = (w.src[e.src] || 0) + v; }
    else if (e.type === 'spend') { w.spent += v; w.cat[e.cat] = (w.cat[e.cat] || 0) + v; }
    else if (e.type === 'transfer' && e.fee) { w.spent += v; w.cat.fees = (w.cat.fees || 0) + v; }
    else if (e.type === 'lend') w.lent += v;
  }
  w.left = w.inc - w.spent - w.lent;
  return w;
}
CAT.fees = { id: 'fees', label: 'Fees', icon: 'fee', color: '#C9C9C3' };

function firstWeek() {
  const dates = [S.settings.startDate, dailyFirst(), ...S.clients.map(c => c.rounds[0].start), ...S.expenses.map(x => x.date), ...S.incomes.map(x => x.date)].filter(Boolean);
  const first = dates.sort()[0] || TODAY, sd = S.settings.startDate;
  return weekStart(sd && first < sd ? sd : first);
}

function toCollect() { return sum(allBoxes().filter(b => !b.paid), b => toLL(b.amount, b.cur)); }

/* ---------- Neo savings parts ---------- */
// the next money each client needs from you, most urgent first
function clientNeeds() {
  return activeClients().map(c => {
    const r = roundOf(c);
    return r.given ? { c, amount: c.give, when: dueOf(r, r.weeks), now: false } : { c, amount: r.give, when: TODAY, now: true };
  }).sort((a, b) => a.when.localeCompare(b.when));
}
// money put into a savings part between two dates
// (Bilal's loan is not counted here: it comes on top of what you save each week)
const potIn = (p, from, to) => sum(events().filter(e => e.date >= from && e.date <= to && e.type !== 'loan' && e.type !== 'jarmove'), e => sum(e.fx.filter(f => f.k === `neo.${p.id}:USD` && f.v > 0), f => f.v));
// money goes to Neo once every N weeks (settings.savePeriodWeeks, 2 since 7 Dec)
function savePeriod() {
  const n = Math.max(1, +S.settings.savePeriodWeeks || 1);
  const anchor = weekStart(S.settings.saveStart || '2026-11-20');
  const k = Math.max(0, Math.floor(daysBetween(anchor, WS) / (7 * n)));
  const ps = addDays(anchor, 7 * n * k), pe = addDays(ps, 7 * n - 1);
  const name = n === 1 ? 'this week' : `these ${n} weeks`, next = n === 1 ? 'next week' : `the next ${n} weeks`;
  const every = n === 1 ? 'each week' : `every ${n} weeks`;
  return { n, ps, pe, name, next, every };
}
function potInfo(p, b) {
  const have = b[`neo.${p.id}:USD`] || 0;
  const SP = savePeriod();
  const paidElse = (S.settings.potPaidElse || {})[SP.ps];
  const week0 = potIn(p, SP.ps, SP.pe);   // put in during this saving period
  const week = paidElse ? Math.max(week0, (+p.weekly || 0) * SP.n) : week0;
  if (p.kind === 'clients') {
    // FIXED weekly amount per client: what you give them ÷ weeks in their round
    // (it does not change when you add money or give money from this part)
    const needs = clientNeeds();
    for (const n of needs) n.weekly = (+n.c.give || 0) / Math.max(4, Math.floor((+n.c.weeks || 4) / 4) * 4);
    const target = sum(needs, n => +n.c.give || 0), weekly = +p.weekly || sum(needs, n => n.weekly);
    return { have, target, needs, week, weekly, per: weekly * SP.n, SP, wpct: weekly ? Math.min(week / (weekly * SP.n), 1) : 1 };
  }
  const weekly = +p.weekly || 0;
  return { have, target: +p.target || 0, week, weekly, per: weekly * SP.n, SP, wpct: weekly ? Math.min(week / (weekly * SP.n), 1) : 1 };
}

/* =========================================================
   RENDER
   ========================================================= */
const tabs = () => TABS.filter(([k]) => k !== 'accounts' && (k !== 'clients' || activeClients().length) && !(k === 'inout' && S.settings.hideMoney));   // the user (31 Dec): no In & Out (no more counting money)   // the user (30 Dec): no clients now → no Clients tab
const TABS = [['overview', 'Home'], ['clients', 'Clients'], ['accounts', 'Payments'], ['inout', 'In & Out'], ['shop', 'Shop'], ['weeks', 'My month']];
const UI = { hist: 'all', inout: 'spend', mm: { metric: 'profit', year: null, month: null, week: null, cur: (() => { try { return localStorage.getItem('mm.cur') === 'usd' ? 'usd' : 'll'; } catch (e) { return 'll'; } })() } };
const route = () => { const h = location.hash.slice(1); return PAGES[h] && h !== 'accounts' ? h : 'overview'; };

function render() {
  const p = route();
  $('#app').innerHTML = header(p) + `<main>${PAGES[p]()}</main>` + bottomNav(p);
  // phone: the top tabs scroll sideways — keep the open one in view
  const nt = document.querySelector('nav.tabs'), on = nt && nt.querySelector('a.on');
  if (on && nt.scrollWidth > nt.clientWidth) nt.scrollLeft = on.offsetLeft - (nt.clientWidth - on.offsetWidth) / 2;
}

const NAV_ICONS = { overview: 'home', clients: 'users', accounts: 'bank', inout: 'swap', shop: 'bag', weeks: 'calendar' };
const NAV_SHORT = { overview: 'Home', clients: 'Clients', accounts: 'Payments', inout: 'In & Out', shop: 'Shop', weeks: 'Month' };
// menu at the bottom of the screen on phones
function bottomNav(p) {
  return `<nav class="bottomnav">${tabs().map(([k]) => `<a href="#${k}" class="${p === k || (k === 'shop' && p === 'shopdays') ? 'on' : ''}"><span class="bi">${ic(NAV_ICONS[k], 21)}</span><span>${NAV_SHORT[k]}</span></a>`).join('')}</nav>`;
}

function header(p) {
  const name = (S.settings.name || '').trim();
  const isFri = toDate(TODAY).getDay() === 5;
  const todo = allBoxes().filter(b => !b.paid && b.due <= WE).length + activeClients().filter(c => !roundOf(c).given).length;
  return `<header class="top">
    <div class="hello">
      <div class="avatar">${name ? esc(name[0].toUpperCase()) : ic('wallet', 20)}</div>
      <div>
        <div class="h1">Hi${name ? ' ' + esc(name) : ''}</div>
        <div class="sub ${isFri ? 'pay' : ''}">${isFri ? 'Today clients pay (Friday)' : 'Next payday: ' + fmtDay(addDays(TODAY, (5 - toDate(TODAY).getDay() + 7) % 7))}</div>
      </div>
    </div>
    <nav class="tabs">${tabs().map(([k, l]) => `<a href="#${k}" class="${p === k || (k === 'shop' && p === 'shopdays') || (k === 'overview' && p === 'summary') ? 'on' : ''}"><span class="ti">${ic(NAV_ICONS[k], 19)}</span><span class="tl">${l}</span></a>`).join('')}</nav>
    <div class="tright">
      <button class="iconbtn" data-act="checkin" title="Friday check-in">${ic('check')}<span class="ci-label"> Check-in</span> ${todo ? `<span class="dot"></span>` : ''}</button>
      <a class="iconbtn ${p === 'settings' ? 'on' : ''}" href="#settings" title="Settings">${CLOUD.user ? `<span class="cloudok" title="Online sync is on">${ic('cloud', 16)}</span>` : ''}${ic('sliders')}</a>
    </div>
  </header>`;
}

const currencySeg = () => `<div class="seg">
  <button data-act="view" data-v="USD" class="${VIEW === 'USD' ? 'on' : ''}">USD</button>
  <button data-act="view" data-v="LL" class="${VIEW === 'LL' ? 'on' : ''}">L.L</button>
</div>`;

function emptyBox(icon, text, extra = '') {
  return `<div class="empty"><div class="ibox">${ic(icon)}</div>${text}${extra ? `<div>${extra}</div>` : ''}</div>`;
}

/* ---------- Overview ---------- */
// shown on Home until you sign in, so online sync is easy to find
function syncBanner() {
  if (CLOUD.status !== 'signedout') return '';
  return `<div class="banner sync">
    ${ic('cloud', 22)}
    <div class="txt"><b>Sign in</b> to save your data online and use the same account on your phone and laptop.</div>
    <button class="btn lime sm" data-act="signin">Sign in</button>
  </div>`;
}
function signinForm() {
  return `<p class="muted" style="margin-top:0">Use the same email and password on your phone and laptop.</p>
    <label class="lbl">Email</label><input id="cl-mail" type="email" autocomplete="email">
    <label class="lbl">Password</label><input id="cl-pass" type="password" autocomplete="current-password">
    <div class="formbtns"><button class="btn" data-act="cloud-up">Create account</button><button class="btn dark" data-act="cloud-in">Sign in</button></div>`;
}

function pendingBanner() {
  const lw = addDays(WS, -7);
  if (lw < firstWeek() || S.weeks[lw]) return '';
  const w = weekSum(lw);
  if (w.left <= 0) return '';
  return `<div class="banner">
    ${ic('piggy', 22)}
    <div class="txt">Last week (${fmtRange(lw)}) you have <b>${money(w.left)}</b> left. What do you want to do with it?</div>
    <button class="btn lime sm" data-act="week" data-w="${lw}" data-c="save">Save in Neo</button>
    <button class="btn ghost sm" data-act="week" data-w="${lw}" data-c="keep">Keep it</button>
  </div>`;
}

function acctTiles(t) {
  return `<div class="accts">
    <a class="acct" href="#accounts"><div class="an"><span class="adot" style="background:#1F4A17">${ic('bank', 14)}</span>Neo</div><b>${fUSD(t.neoUSD)}</b><span class="muted sm">${S.pots.length} savings parts</span></a>
    <a class="acct" href="#accounts"><div class="an"><span class="adot" style="background:#A970FF">${ic('phone', 14)}</span>Whish</div><b>${fUSD(t.whish)}</b><span class="muted sm">+ ${fLL(t.whishLL)}</span></a>
    <a class="acct" href="#accounts"><div class="an"><span class="adot" style="background:#2BB5A0">${ic('cash', 14)}</span>Cash</div><b>${fUSD(t.cashUSD)}</b><span class="muted sm">+ ${fLL(t.cashLL)}</span></a>
  </div>`;
}

/* ---------- daily spending money ----------
   Each week: money in (daily income × 7 + client payments) − weekly saving = free money.
   Free money ÷ 7 = what you can spend each day. What you don't spend carries on to the next days. */
// clients' weekly pay and the weekly saving, as they are now
function planNow() {
  return {
    clientsLL: sum(activeClients().filter(c => roundOf(c).given), c => +roundOf(c).pay || 0),
    saveWeekUSD: sum(S.pots, p => +p.weekly || 0) + whishWeekly(),
  };
}
// Whish saving: move $X from the Whish $ wallet to the Whish L.L wallet every N days, T times a round
const whishPlan = () => S.settings.whishPlan || null;
const whishRate = () => +S.settings.whishRate || rate();   // Whish's own rate: $1 = 89,500 L.L
const whishWeekly = () => { const w = whishPlan(); return w ? (+w.amount || 0) * 7 / Math.max(1, +w.everyDays || 1) : 0; };
function whishSlot() {
  const w = whishPlan(); if (!w || TODAY < w.start) return null;
  const n = Math.max(1, +w.everyDays || 1), k = Math.floor(daysBetween(w.start, TODAY) / n);
  const from = addDays(w.start, n * k), to = addDays(from, n - 1), times = Math.max(1, +w.times || 14);
  const round = Math.floor(k / times), inRound = (k % times) + 1;
  const mine = (S.exchanges || []).filter(x => x.plan === 'whish');
  const done = mine.some(x => x.slot === k);
  const doneInRound = mine.filter(x => Math.floor(x.slot / times) === round).length;
  return { w, n, k, from, to, times, round, inRound, done, doneInRound, next: addDays(from, n) };
}
function whishCard() {
  const W = whishSlot(), w = whishPlan(); if (!w) return '';
  const b = balances();
  const amt = +w.amount || 0, ll = Math.round(amt * whishRate());
  let body, btn;
  if (!W) {
    body = `<div class="muted sm">Starts ${fmtDay(w.start)}</div>`;
    btn = `<button class="potbtn wait" disabled>${ic('calendar', 17)} Starts ${fmtDay(w.start)}</button>`;
  } else {
    const pct = W.doneInRound / W.times;
    body = `<div class="lbl">Now (${fmtDM(W.from)}${W.n > 1 ? ' – ' + fmtDM(W.to) : ''}) · time ${W.inRound} of ${W.times}</div>
      <div class="row between"><div class="bigfrac">${W.doneInRound}<span> / ${W.times} times</span></div><span class="muted sm">${fUSD(W.doneInRound * amt)} / ${fUSD(W.times * amt)}</span></div>
      <div class="bar"><i style="width:${pct * 100}%;background:#A970FF"></i></div>
      <div class="sm mt8 ${W.done ? 'pos' : 'muted'}">${W.done ? `<span class="row gap6">${ic('check', 14)} Done for now · next from ${fmtDay(W.next)}</span>` : `Move <b style="color:var(--ink)">${fUSD(amt)}</b> now`}</div>`;
    btn = W.done
      ? `<div class="potdone"><span class="potbtn done">${ic('check', 18)} Moved ${fUSD(amt)}</span><button class="link sm" data-act="unsave-whish">Undo</button></div>`
      : `<button class="potbtn big" data-act="save-whish" style="--pc:#A970FF"><span class="pcheck">${ic('check', 18)}</span><span class="pb-txt"><span class="pb-t">I moved ${fUSD(amt)}</span><span class="pb-s">Whish: $ → L.L wallet</span></span>${ic('arrow', 18)}</button>`;
  }
  return `<section class="card pot">
    <div class="chead"><div class="ibox" style="color:#A970FF">${ic('phone')}</div><h3>${esc(w.name || 'Whish saving')}</h3><span class="pill">${fUSD(amt)} every ${w.everyDays} days</span></div>
    ${body}
    <div class="stats mt8"><div><div class="lbl">Each 4 weeks</div><b>${fUSD(amt * w.times)}</b></div><div><div class="lbl">In the L.L wallet</div><b>${fLL(b['whish:LL'] || 0)}</b></div></div>
    ${btn}
  </section>`;
}
// the plan on a given day: daily income of that day + the clients/saving in force then (S.planLog)
function planOn(d) {
  let comp = null;
  for (const p of S.planLog || []) if (p.from <= d) comp = p;
  if (!comp) comp = planNow();
  const incomeWeek = dailyAt(d) * 7 + comp.clientsLL;
  const fixed = +comp.fixedPerDay || +S.settings.fixedPerDay || 0;   // a fixed amount the user chose (for that period)
  const freeWeek = fixed ? fixed * 7 : incomeWeek - comp.saveWeekUSD * rate();
  return { incomeWeek, saveWeekUSD: comp.saveWeekUSD, freeWeek, perDay: freeWeek / 7, fixed: !!fixed };
}
// remember when the plan changes, so past days keep their old daily amount
function syncPlanLog() {
  const now = planNow();
  S.planLog = S.planLog || [];
  const last = S.planLog[S.planLog.length - 1];
  if (last && Math.abs(last.clientsLL - now.clientsLL) < 1 && Math.abs(last.saveWeekUSD - now.saveWeekUSD) < 0.001) return false;
  if (last && last.from >= TODAY) Object.assign(last, now);
  else S.planLog.push({ from: TODAY, ...now });
  return true;
}
// shown on the card: from tomorrow if a change is already planned (like the new daily income), else today
function plan() {
  const t = TODAY < (S.settings.saveStart || TODAY) ? S.settings.saveStart : TODAY;
  const next = dailyHistory().find(h => h.from > TODAY);
  const P = planOn(t);
  return next ? { ...P, nextFrom: next.from, nextPerDay: planOn(next.from).perDay } : P;
}
// the user (30 Dec): no more counting Cash/Whish. Every day: $0.87 from the daily income + that day's 🟡 shop profit − spending; the rest carries on
const shopProfitOn = d => sum((S.shop?.sales || []).filter(x => x.paidOn === d && x.cover !== 'me'), x => toLL(saleProfit(x), x.cur));
function dsAllowance(DS) {
  const start = DS.from, perDay = Math.round(+DS.usd * rate());
  if (TODAY < start) return { P: { perDay, fixed: true }, started: false, start, extraEarly: 0 };
  const days = daysBetween(start, TODAY);
  const spends = events().filter(e => e.type === 'spend' && e.date >= start);
  const spentBefore = sum(spends.filter(e => e.date < TODAY), e => -e.ll), spentToday = sum(spends.filter(e => e.date === TODAY), e => -e.ll);
  const incomes = events().filter(e => e.type === 'income' && !e.keep && e.date >= start);
  let profBefore = 0; for (let d = start; d < TODAY; d = addDays(d, 1)) profBefore += shopProfitOn(d);
  const profToday = shopProfitOn(TODAY), incToday = sum(incomes.filter(e => e.date === TODAY), e => e.ll);
  const carried = days * perDay + profBefore + sum(incomes.filter(e => e.date < TODAY), e => e.ll) - spentBefore;
  const today = carried + perDay + profToday + incToday;
  return { P: { perDay, fixed: true }, ds: true, started: true, start, carried, profToday, extraToday: incToday, today, spentToday, left: today - spentToday };
}
function allowance() {
  if (S.settings.dailySpend) return dsAllowance(S.settings.dailySpend);
  const P = plan(), start = S.settings.allowStart || S.settings.saveStart || '2026-11-20';
  if (TODAY < start) return { P, started: false, start, extraEarly: sum(events().filter(e => e.type === 'income' && !e.keep), e => e.ll) };
  let given = 0;   // daily amounts from the start up to yesterday, each day with its own plan
  for (let d = start; d < TODAY; d = addDays(d, 1)) given += planOn(d).perDay;
  const perToday = planOn(TODAY).perDay;
  const spends = events().filter(e => e.type === 'spend' && e.date >= start);
  const spentBefore = sum(spends.filter(e => e.date < TODAY), e => -e.ll);
  const spentToday = sum(spends.filter(e => e.date === TODAY), e => -e.ll);
  // extra income (gift, delivery, work…) is added to your spending money
  const incomes = events().filter(e => e.type === 'income' && !e.keep && (!S.settings.allowStart || e.date >= start));   // only from the start of the daily money
  const extraBefore = sum(incomes.filter(e => e.date < TODAY), e => e.ll);
  const extraToday = sum(incomes.filter(e => e.date === TODAY), e => e.ll);
  // leftover you chose to move into savings
  const moved = sum(S.transfers.filter(t => t.leftover && t.date <= TODAY), t => toLL(t.amount, t.cur));
  const carried = given + extraBefore - spentBefore - moved;   // from earlier days (can be negative)
  const today = carried + perToday + extraToday;
  return { P: { ...P, perDay: perToday }, started: true, start, carried, extraToday, today, spentToday, left: today - spentToday };
}
function todayCard() {
  const A = allowance(), P = A.P;
  if (!A.started) {
    return `<section class="card span3 todaycard">
      <div class="tc-main"><div class="lbl">On ${fmtDay(A.start)} you can spend</div>
        <div class="big2">${fLL(P.perDay + (A.extraEarly || 0))}</div>
        <div class="sm muted">${fLL(P.perDay)} a day${A.extraEarly ? ` + <b class="pos">${fLL(A.extraEarly)}</b> extra income` : ''}. Starts <b style="color:var(--ink)">${fmtDay(A.start)}</b>; what you don't spend carries on to the next days.</div></div>
      <div class="tc-tiles">
        <div class="tile2"><div class="lbl">Money in each week</div><b>${fLL(P.incomeWeek)}</b></div>
        <div class="tile2"><div class="lbl">Saving each week</div><b>${fUSD(P.saveWeekUSD)}</b></div>
        <div class="tile2"><div class="lbl">Free each week</div><b>${fLL(P.freeWeek)}</b></div>
      </div>
    </section>`;
  }
  const pct = A.today > 0 ? Math.min(A.spentToday / A.today, 1) : 1;
  const over = A.left < 0;
  return `<section class="card span3 todaycard ${over ? 'over' : ''}">
    <div class="tc-main">
      <div class="lbl">Today you can spend</div>
      <div class="big2 ${over ? 'neg' : ''}">${over ? '-' : ''}${fLL(Math.abs(A.left))} <span class="chip" style="background:var(--soft);vertical-align:middle">≈ ${fUSD(A.left / rate())}</span></div>
      <div class="sm muted">${fLL(P.perDay)} for today ${A.carried >= 0 ? `+ <b class="pos">${fLL(A.carried)}</b> left from earlier days` : `− <b class="neg">${fLL(-A.carried)}</b> spent too much before`}${A.extraToday ? ` + <b class="pos">${fLL(A.extraToday)}</b> extra income today` : ''}</div>
      ${P.nextFrom ? `<div class="sm mt8">From <b>${fmtDay(P.nextFrom)}</b>: <b>${fLL(P.nextPerDay)}</b> a day</div>` : ''}
      <div class="bar"><i style="width:${pct * 100}%;background:${over ? 'var(--red)' : 'var(--dark)'}"></i></div>
    </div>
    <div class="tc-tiles">
      <div class="tile2"><div class="lbl">Spent today</div><b>${fLL(A.spentToday)}</b></div>
      <div class="tile2"><div class="lbl">Every day</div><b>${fLL(P.perDay)}</b></div>
      <button class="btn dark" data-act="add-spend">${ic('minus', 16)} Add spending</button>
    </div>
  </section>`;
}
// first week of each month: offer to move last month's leftover into General savings
function leftoverBanner() {
  const A = allowance();
  const wk = Math.round(daysBetween(weekStart(A.start), WS) / 7);   // weeks since the start
  if (!A.started || wk === 0 || wk % 4 !== 0 || (S.leftoverAsked || {})[WS]) return '';
  const extra = Math.floor(A.carried / 1000) * 1000;
  if (extra < 50000 || !S.pots.find(p => p.id === 'general')) return '';
  return `<div class="banner">
    ${ic('piggy', 22)}
    <div class="txt">New month (4 weeks)! You didn't spend <b>${fLL(extra)}</b> (≈ ${fUSD(extra / rate())}). Put it in General savings?</div>
    <button class="btn lime sm" data-act="leftover-save" data-v="${extra}">Put in Neo</button>
    <button class="btn ghost sm" data-act="leftover-skip">Not now</button>
  </div>`;
}

// the user (29 Dec): take dollars first; what is missing comes from L.L (drawer 90,000 = $1, Whish 89,500 = $1)
function takeUSD(from, usd) {
  const b = balances(), have = Math.max(0, Math.floor((b[from + ':USD'] || 0) * 100) / 100);
  const usdPart = Math.min(have, usd), llPart = Math.round((usd - usdPart) * (from === 'whish' ? whishRate() : rate()));
  return { usdPart: Math.round(usdPart * 100) / 100, llPart };
}
const mixFx = a => [...(+a.usdPart ? [{ k: a.from + ':USD', v: -a.usdPart }] : []), ...(+a.llPart ? [{ k: a.from + ':LL', v: -a.llPart }] : [])];
const mixTxt = a => [+a.usdPart ? fUSD(+a.usdPart) : '', +a.llPart ? fLL(+a.llPart) : ''].filter(Boolean).join(' + ') + ' from ' + (acctOf(a.from)?.short || '?');
// the user (29 Dec): $25 every 4 days into the "aside for Neo" box (not in the drawer); "I put it in Neo" fills General, then Fatima, then Bilal
const asideUSD = () => { const A = S.settings.aside; return A ? Math.round((sum(A.takes || [], a => +a.usd) - sum(A.deps || [], d => +d.usd)) * 100) / 100 : 0; };
// the user (30 Dec): every calendar month alone — 10 × $20 spread inside the month (3, 6, 9 … last day)
const monthOf = d => { const cs = d.slice(0, 8) + '01', [y, m] = d.split('-').map(Number), len = new Date(y, m, 0).getDate(); return { cs, ce: d.slice(0, 8) + String(len).padStart(2, '0'), len }; };
function asideCycle(d = TODAY) {
  const A = S.settings.aside;
  if (A.monthly) { const M = monthOf(d); let slot = 0; while (slot < (+A.times || 10) - 1 && asideDay(M.cs, slot) < d) slot++; return { ...M, slot }; }
  const len = (+A.every || 4) * (+A.times || 7);
  const k = Math.floor(daysBetween(A.from, d) / len), cs = addDays(A.from, k * len), ce = addDays(cs, len - 1);
  const slot = Math.floor(daysBetween(cs, d) / (+A.every || 4));   // 0-based: which "4 days" we are in
  return { cs, ce, slot, len };
}
function asideSplit(usd, date) {
  const A = S.settings.aside, C = asideCycle(date), caps = A.caps || {}, done = {};
  for (const dp of A.deps || []) if (dp.date >= C.cs && dp.date <= C.ce) for (const [k, v] of Object.entries(dp.parts || {})) done[k] = (done[k] || 0) + +v;
  const parts = {}; let left = usd;
  for (const [k, cap] of Object.entries(caps)) { if (left <= 0) break; const room = Math.max(0, +cap - (done[k] || 0)), put = Math.min(room, left); if (put > 0) { parts[k] = Math.round(put * 100) / 100; left -= put; } }
  if (left > 0.004) parts.general = Math.round(((parts.general || 0) + left) * 100) / 100;   // more than $175: the rest goes to General
  return parts;
}
// the user (30 Dec): the round is 1 – 28 Jan, and each $25 is moved on the LAST day of its 4 days (4, 8 … 28 Jan)
const asideOff = () => (S.settings.aside?.payAt === 'end' ? (+S.settings.aside.every || 4) - 1 : 0);
const asideDay = (cs, i) => { const A = S.settings.aside; if (A.monthly) { const M = monthOf(cs); return addDays(M.cs, Math.min(M.len, Math.max(1, Math.round((i + 1) * M.len / (+A.times || 10)))) - 1); } return addDays(cs, i * (+A.every || 4) + asideOff()); };
// the 7 dates of a 28-day round; the ones already done get ✓
function asideDates(cs, took) {
  const A = S.settings.aside;
  return Array.from({ length: +A.times || 7 }, (_, i) => { const d = asideDay(cs, i); return i < took ? `<b class="pos">${fmtDM(d)} ✓</b>` : d === TODAY || (i === took && d < TODAY) ? `<b style="color:var(--ink)">${fmtDM(d)}</b>` : fmtDM(d); }).join(' · ');
}
function savingCard(b) {
  const A = S.settings.aside; if (!A) return S.pots.map(p => potCard(p, b)).join('');
  const box = asideUSD(), amt = +A.amount || 25, times = +A.times || 7;
  const ord = Object.keys(A.caps || {}), neo = S.pots.slice().sort((x, y) => (ord.indexOf(x.id) + 99) % 99 - (ord.indexOf(y.id) + 99) % 99).map(p => `<div class="row between sm" style="margin-top:6px"><span class="muted">Neo · ${esc(p.name)}</span><b>${fUSD(b['neo.' + p.id + ':USD'] || 0)}</b></div>`).join('');
  const boxRow = `<div class="dday" style="margin-top:12px"><div class="dtop"><b>💵 Aside for Neo</b><b>${fUSD(box)}</b></div><p class="muted sm" style="margin:0 0 ${box > 0 ? 10 : 0}px">Not in the drawer.</p>${box > 0 ? `<button class="btn lime wide" data-act="aside-dep">${ic('check', 16)} I put ${fUSD(box)} in Neo</button>` : ''}</div>`;
  const hist = [...(A.takes || []).map(a => ({ d: a.date, ts: a.ts || 0, t: `${fmtDay(a.date)} · took ${fUSD(+a.usd)} aside (${mixTxt(a)})`, id: a.id, k: 'take' })), ...(A.deps || []).map(d => ({ d: d.date, ts: d.ts || 0, t: `${fmtDay(d.date)} · ${fUSD(+d.usd)} → Neo (${Object.entries(d.parts).map(([k, v]) => fUSD(v) + ' ' + (acctOf('neo.' + k)?.short || k)).join(', ')})`, id: d.id, k: 'dep' }))]
    .sort((x, y) => y.d.localeCompare(x.d) || y.ts - x.ts).slice(0, 1).map(h => `<div class="sm" style="margin-top:8px;text-align:right"><button class="link sm" data-act="aside-undo" data-k="${h.k}" data-id="${h.id}">Undo last</button></div>`).join('');
  const head = `<div class="chead"><div class="ibox">${ic('piggy')}</div><h3>Neo saving · ${A.monthly ? `${times} × ${fUSD(amt)} a month` : `${fUSD(amt)} every ${A.every} days`}</h3>`;
  if (TODAY < A.from) return `<section class="card savecard">${head}<span class="pill">${fUSD(amt * times)} a month</span></div>
    <div class="lbl">Next</div><div class="big2" style="margin:0">${fmtDay(asideDay(A.from, 0))}</div>${boxRow}${hist}</section>`;
  const C = asideCycle(), took = (A.takes || []).filter(a => a.date >= C.cs && a.date <= C.ce).length, due = A.monthly ? Array.from({ length: times }, (_, i) => asideDay(C.cs, i)).filter(x => x <= TODAY).length : Math.min(times, Math.floor((daysBetween(C.cs, TODAY) + 1 + (A.every - 1 - asideOff())) / A.every));
  const pct = took / times, nextDay = asideDay(C.cs, took);
  const status0 = took >= times ? `<span class="pos">All ${times} done ✓ · next round from ${fmtDay(addDays(C.ce, 1))}</span>` : took >= due ? (took ? `<span class="pos">Done for now ✓ · next on ${fmtDay(nextDay)}</span>` : `Next: <b style="color:var(--ink)">${fmtDay(nextDay)}</b>`) : `<b style="color:var(--ink)">Take ${fUSD(amt)} aside now</b>${due - took > 1 ? ` · ${due - took} times late` : ''}`;
  return `<section class="card savecard">${head}<span class="pill">${took} / ${times}</span></div>
    <div class="row between"><div class="bigfrac">${fUSD(took * amt)}<span> / ${fUSD(amt * times)}</span></div><span class="muted sm">${fmtDM(C.cs)} – ${fmtDM(C.ce)}</span></div>
    <div class="bar"><i style="width:${pct * 100}%;background:#1F4A17"></i></div>
    ${(() => { const nd = took >= times ? asideDay(addDays(C.ce, 1), 0) : nextDay, late = nd < TODAY;
      return `<div class="lbl mt8">${late ? 'Late' : nd === TODAY ? 'Today' : 'Next'}</div><div class="big2" style="margin:0;${late ? 'color:var(--red)' : ''}">${fmtDay(nd)}${late ? ' ⚠️' : ''}</div>`; })()}
    ${took < times ? `<button class="btn ${took < due ? 'lime' : ''} wide" style="margin-top:12px" data-act="aside-take">${ic('check', 16)} I moved ${fUSD(amt)} aside</button>` : ''}
    ${boxRow}${hist}</section>`;
}
// the user (30 Dec): what Fatima ($100) and Bilal ($200) get from their Neo part; "I gave it" takes it out of Neo
function payoutCard(b) {
  const A = S.settings.aside, J = S.settings.jar, list = S.pots.filter(p => +p.target > 0 && p.who); if (!list.length) return '';
  const rows = list.map(p => {
    const have = Math.round((b['neo.' + p.id + ':USD'] || 0) * 100) / 100, tgt = +p.target, ready = have >= tgt - 0.004;
    let when = '';
    if (!ready && A) {
      const per = +(A.caps || {})[p.id] || 0, jarPart = J && !J.movedOn ? +(J.split || {})[p.id] || 0 : 0;
      const need = Math.max(0, tgt - have - jarPart), n = per ? Math.ceil(need / per - 1e-9) : 0;
      const C = TODAY < A.from ? asideCycle(A.from) : asideCycle();
      when = per ? (n ? 'ready about ' + fmtDay(A.monthly ? (() => { let e = C.ce; for (let i = 1; i < n; i++) e = monthOf(addDays(e, 1)).ce; return e; })() : addDays(C.ce, (n - 1) * C.len)) : 'ready when the December jar goes to Neo') : '';
    }
    const last = (S.settings.payouts || []).filter(x => x.pot === p.id).slice(-1)[0];
    return `<div class="dday" style="margin-top:10px"><div class="dtop"><b>${esc(p.who)}</b><b>${fUSD(have)} <span class="muted sm">/ ${fUSD(tgt)}</span></b></div>
      <div class="bar"><i style="width:${Math.min(1, have / tgt) * 100}%;background:${ready ? '#7CC743' : '#F5A524'}"></i></div>
      ${ready ? `<button class="btn lime wide" style="margin-top:10px" data-act="payout" data-id="${p.id}">${ic('check', 16)} I gave ${esc(p.who)} ${fUSD(tgt)}</button>` : `<div class="muted sm mt8">${when}</div>`}
      ${last && last.date === TODAY ? `<div class="sm mt8">✓ You gave ${esc(p.who)} ${fUSD(+last.usd)} today · <button class="link sm" data-act="payout-undo" data-id="${last.id}">Undo</button></div>` : ''}</div>`;
  }).join('');
  return `<section class="card"><div class="chead"><div class="ibox">${ic('hand')}</div><h3>Give to clients</h3></div>${rows}</section>`;
}
// the user (29 Dec): December's $175 for Neo waits in a jar (not in the drawer), in dollars
const jarUSD = () => { const J = S.settings.jar; return !J || J.movedOn ? 0 : Math.round((+J.start + sum(J.adds || [], a => +a.usd)) * 100) / 100; };
const jarSplitTxt = J => Object.entries(J.split || {}).filter(([k, v]) => +v > 0).map(([k, v]) => fUSD(+v) + ' ' + (acctOf('neo.' + k)?.short || k)).join(' · ');
function jarCard() {
  const J = S.settings.jar; if (!J) return '';
  if (J.movedOn) return '';   // the user (30 Dec): one time only — when it is moved to Neo the card is gone
  if (false) return `<section class="card"><div class="chead"><div class="ibox">🫙</div><h3>${esc(J.name)} · ${fUSD(J.goal)}</h3><span class="pill pos">Done ✓</span></div><p class="muted sm" style="margin:0">On ${fmtDay(J.movedOn)} you moved ${fUSD(J.goal)} to Neo (${jarSplitTxt(J)}). <button class="link sm" data-act="jar-undo">Undo</button></p></section>`;
  const have = jarUSD(), left = Math.max(0, Math.round((J.goal - have) * 100) / 100), pct = Math.min(1, have / J.goal), full = left <= 0.004;
  const rows = (J.adds || []).slice(-5).reverse().map(a => `<div class="row between sm" style="margin-top:6px"><span class="muted">${fmtDay(a.date)} · ${a.cur === 'MIX' ? mixTxt(a) : 'from ' + (acctOf(a.from)?.short || '?') + ' (' + native(+a.amt, a.cur) + ')'}</span><span class="row gap6"><b>+${fUSD(+a.usd)}</b><button class="link sm" data-act="jar-del" data-id="${a.id}">Undo</button></span></div>`).join('');
  return `<section class="card jarcard"><div class="chead"><div class="ibox">🫙</div><h3>${esc(J.name)} jar</h3><span class="pill ${full ? 'pos' : ''}">${Math.floor(pct * 100)}%</span></div>
    <div class="row between"><div class="bigfrac">${fUSD(have)}<span> / ${fUSD(J.goal)}</span></div><span class="muted sm">${full ? 'Full 🎉' : fUSD(left) + ' left'}</span></div>
    <div class="bar"><i style="width:${pct * 100}%;background:#1F4A17"></i></div>
    <p class="muted sm" style="margin:8px 0 0">Money waiting to go to Neo — <b>not</b> in your drawer.${J.by && !full ? ' Try to fill it by ' + fmtDay(J.by) + '.' : ''} Then: ${jarSplitTxt(J)}.</p>
    <div>${rows}<div class="row between sm" style="margin-top:6px"><span class="muted">Put aside before</span><b>${fUSD(+J.start)}</b></div></div>
    ${full ? `<button class="btn lime wide" style="margin-top:12px" data-act="jar-move">${ic('check', 16)} I moved ${fUSD(J.goal)} to Neo</button>` : `<button class="btn wide" style="margin-top:12px" data-act="jar-add">${ic('plus', 16)} I put money in the jar</button>`}
  </section>`;
}
// the user (29 Dec): spend at most 712,500 a week (Fri – Thu) + the 🟡 shop profit of that week
function limitCard() {
  const L = S.settings.spendLimit; if (!L || !(+L.weekly > 0)) return '';
  if (TODAY < (L.from || TODAY)) return `<section class="card limitcard"><div class="chead"><div class="ibox">🎯</div><h3>Spending limit</h3><span class="pill">from ${fmtDM(L.from)}</span></div><p class="muted sm" style="margin:0">From <b>${fmtDay(L.from)}</b> you can spend <b>${fLL(+L.weekly)}</b> a week (Fri – Thu) + the 🟡 shop profit of that week.</p></section>`;
  const shopP = Math.max(0, Math.round(perProfitLL(WS, WE)));
  const lim = +L.weekly + shopP, spent = Math.round(weekSum(WS).spent), left = lim - spent, pct = lim ? spent / lim : 1, over = left < 0;
  return `<section class="card limitcard"><div class="chead"><div class="ibox">🎯</div><h3>Spending limit</h3><span class="pill ${over ? 'neg' : ''}">${fmtDM(WS)} – ${fmtDM(WE)}</span></div>
    <div class="row between"><div class="bigfrac">${fLL(spent)}<span> / ${fLL(lim)}</span></div><span class="muted sm">${Math.round(pct * 100)}%</span></div>
    <div class="bar"><i style="width:${Math.min(1, pct) * 100}%;background:${over ? 'var(--red)' : pct >= 0.8 ? '#F5A524' : '#7CC743'}"></i></div>
    <p class="sm" style="margin:8px 0 0">${over ? `<b class="neg">You went over by ${fLL(-left)}</b> — try to spend nothing more until Friday.` : `<b class="pos">${fLL(left)}</b> left until Thursday.`}</p>
    <p class="muted sm" style="margin:4px 0 0">${fLL(+L.weekly)} a week + 🟡 shop profit this week ${fLL(shopP)}.</p></section>`;
}
function pageOverview() {
  const t = totals();
  const w = weekSum(WS);
  const boxes = allBoxes();
  const dueWeek = boxes.filter(b => b.due >= WS && b.due <= WE);
  const late = boxes.filter(b => !b.paid && b.due < WS).length;
  const recvLL = sum(w.list.filter(e => e.type === 'client' || e.type === 'loan'), e => e.ll);
  const paidN = dueWeek.filter(b => b.paid).length;
  const cats = Object.entries(w.cat).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ k, v, color: CAT[k]?.color || '#999' }));
  const srcs = Object.entries(w.src).sort((a, b) => b[1] - a[1]);
  const tx = events().slice(0, 6);

  return `
  <div class="grid3">
    <section class="card hero span3">
      <div class="row between">
        ${currencySeg()}
      </div>
      ${S.settings.hideMoney ? (() => { const J = S.settings.jar, jar = jarUSD(), box = asideUSD(), all = t.neoUSD + box + jar; return `<div class="lbl mt">My savings</div>
      <div class="row gap" style="align-items:flex-end"><div class="big">${fUSD(all)}</div><span class="chip" style="background:var(--soft);margin-bottom:6px">≈ ${fLL(Math.round(all * rate()))}</span></div>
      <div class="accts"><a class="acct" href="#accounts"><div class="an"><span class="adot" style="background:#1F4A17">${ic('bank', 14)}</span>Neo</div><b>${fUSD(t.neoUSD)}</b><span class="muted sm">${S.pots.length} savings parts</span></a>
      <a class="acct" href="#accounts"><div class="an"><span class="adot" style="background:#7CC743">${ic('piggy', 14)}</span>Aside for Neo</div><b>${fUSD(box)}</b><span class="muted sm">not in Neo yet</span></a>
      ${J && !J.movedOn ? `<a class="acct" href="#accounts"><div class="an"><span class="adot" style="background:#F5A524">🫙</span>December jar</div><b>${fUSD(jar)}</b><span class="muted sm">of ${fUSD(J.goal)}</span></a>` : ''}</div>`; })() : `<div class="lbl mt">Total balance</div>
      <div class="row gap" style="align-items:flex-end"><div class="big">${money(t.total)}</div><span class="chip" style="background:var(--soft);margin-bottom:6px">≈ ${other(t.total)}</span></div>
      ${acctTiles(t)}`}
      <div class="foot">
        <div></div>
        <a class="round-arrow" href="#weeks" title="See all weeks">${ic('arrow', 26)}</a>
      </div>
    </section>

    <!-- the user (1 Jan): no week cards and no Spending card on Home -->
    <!-- the user (2 Jan): no Earning on Home; the Payments page moved here -->

    ${limitCard()}
    ${mamaCard()}
    ${owedCard()}
    ${savingCard(t.b)}
    ${jarCard()}
    ${payoutCard(t.b)}
    ${whishCard()}
    ${payHistCard()}
  </div>`;
}

function txIcon(e) {
  const box = (icon, color) => `<div class="ibox" style="color:${color}">${ic(icon)}</div>`;
  if (e.type === 'spend') return box(CAT[e.cat]?.icon || 'dots', CAT[e.cat]?.color === '#A3A39E' ? '#666' : CAT[e.cat]?.color);
  if (e.type === 'income') return box(INC[e.inc]?.icon || 'plus', INC[e.inc]?.color);
  if (e.type === 'client' || e.type === 'lend') return `<div class="avatar xs" style="background:${e.color}">${esc(e.who[0])}</div>`;
  if (e.type === 'loan') return box('hand', 'var(--orange)');
  if (e.type === 'jar' || e.type === 'jarmove' || e.type === 'aside' || e.type === 'asidemove') return box('piggy', '#1F4A17');
  if (e.type === 'payout') return box('hand', '#F76B15');
  if (e.type === 'transfer') return box('swap', 'var(--dark)');
  if (e.type === 'exchange') return box('swap', '#2BB5A0');
  if (e.type === 'adjust') return box('edit', '#666');
  if (e.type === 'owe' || e.type === 'oweback') return box('hand', '#F5A524');
  if (e.type === 'mama') return box('heart', '#E5579A');
  if (e.type === 'shopbuy' || e.type === 'shopsale' || e.type === 'shopsplit' || e.type === 'shopprofit' || e.type === 'shoplend' || e.type === 'shopback') return box('bag', '#F76B15');
  return box('coins', 'var(--dark)');
}
const DELETABLE = { owe: 'owed', oweback: 'owed', spend: 'expenses', income: 'incomes', transfer: 'transfers', adjust: 'adjusts', exchange: 'exchanges' };
function txRow(e, del = false, acct = null) {
  let amt, cls;
  if (e.type === 'exchange') { amt = `${native(e.amount, e.cur)} → ${native(e.got, e.toCur)}`; cls = ''; }
  else if (e.type === 'transfer') {
    if (acct && acct !== 'all') {
      const own = sum(e.fx.filter(f => f.k.startsWith(acct + ':')), f => f.v);
      const ownCur = e.fx.find(f => f.k.startsWith(acct + ':'))?.k.split(':')[1] || e.cur;
      amt = (own >= 0 ? '+' : '-') + native(Math.abs(own), ownCur); cls = own >= 0 ? 'pos' : 'neg';
    } else { amt = native(e.amount, e.cur); cls = ''; }
  } else { amt = (e.ll > 0 ? '+' : '-') + native(e.amount, e.cur); cls = e.ll > 0 ? 'pos' : 'neg'; }
  return `<div class="tx">${txIcon(e)}
    <div class="t"><div>${esc(e.title)}</div><div>${esc(e.sub)}</div></div>
    <div class="amt ${cls}">${amt}</div>
    ${del && DELETABLE[e.type] ? `<button class="iconbtn sm del" data-act="del-entry" data-kind="${e.type}" data-id="${e.id}" title="Delete">${ic('trash', 15)}</button>` : del ? '<span class="delsp"></span>' : ''}
  </div>`;
}

function donut(parts, total, center) {
  const R = 64, C = 2 * Math.PI * R, gap = parts.length > 1 ? 20 : 0;
  let off = 0;
  const segs = parts.map(p => {
    const full = C * p.v / total;
    const len = Math.max(full - gap, 0.5);
    const s = `<circle r="${R}" cx="80" cy="80" fill="none" stroke="${p.color}" stroke-width="13" stroke-linecap="round"
      stroke-dasharray="${len} ${C}" stroke-dashoffset="${-off - gap / 2}" transform="rotate(-90 80 80)"/>`;
    off += full;
    return s;
  }).join('');
  return `<div class="donut"><svg viewBox="0 0 160 160"><circle r="${R}" cx="80" cy="80" fill="none" stroke="#efefec" stroke-width="13"/>${segs}</svg><div class="dc">${center}</div></div>`;
}

/* ---------- Neo savings part card ---------- */
// monthly loan money that goes straight into this part (Bilal's $50)
const loanHere = p => (S.settings.acct.loan === 'neo.' + p.id ? sum(activeLoans().filter(l => nPaid(l) < l.count), l => +l.amount || 0) : 0);
function potCard(p, b) {
  const info = potInfo(p, b);
  const cents = v => fUSD(Math.ceil(v * 100 - 1e-6) / 100);
  // top part: this week's saving against the weekly amount
  const SP = info.SP, cap = t => t[0].toUpperCase() + t.slice(1);
  const leftWeek = Math.max(info.per - info.week, 0);
  // saving starts on the first saving Friday: weeks before it are not counted
  const saveStart = weekStart(S.settings.saveStart || '2026-11-20');
  const doneThisWeek = WS >= saveStart && leftWeek <= 0.004;
  const mineThisWeek = S.transfers.some(t => t.pot === p.id && (t.week === SP.ps || (t.week >= SP.ps && t.week <= SP.pe)));
  const nps = addDays(SP.ps, 7 * SP.n), npe = addDays(SP.pe, 7 * SP.n);
  let body = doneThisWeek
    // this week is saved: show next week, the same way as week one
    ? `<div class="donebar">${ic('check', 15)} ${cap(SP.name)} (${fmtDM(SP.ps)} – ${fmtDM(SP.pe)}) saved ${fUSD(info.week)}${(S.settings.potPaidElse || {})[SP.ps] ? ' (' + esc(S.settings.potPaidElse[SP.ps]) + ')' : ''}${mineThisWeek ? ` · <button class="link sm" data-act="unsave" data-id="${p.id}">Undo</button>` : ''}</div>
      <div class="lbl">${cap(SP.next)} (${fmtDM(nps)} – ${fmtDM(npe)})</div>
      <div class="row between"><div class="bigfrac">$0<span> / ${cents(info.per)}</span></div><span class="muted sm">0%</span></div>
      <div class="bar"><i style="width:0"></i></div>
      <div class="sm mt8 muted">Put <b style="color:var(--ink)">${cents(info.per)}</b> from ${fmtDay(nps)}</div>`
    : WS < saveStart
    ? `<div class="lbl">Saving ${SP.every}</div>
      <div class="bigfrac">${cents(info.per)}</div>
      <div class="bar"><i style="width:0"></i></div>
      <div class="sm mt8 muted">Starts <b style="color:var(--ink)">${fmtDay(saveStart)}</b> — nothing to save this week.</div>`
    : `<div class="lbl">${cap(SP.name)} (${fmtDM(SP.ps)} – ${fmtDM(SP.pe)})</div>
    <div class="row between"><div class="bigfrac">${fUSD(info.week)}<span> / ${cents(info.per)}</span></div><span class="muted sm">${Math.round(info.wpct * 100)}%</span></div>
    <div class="bar"><i style="width:${info.wpct * 100}%;background:${p.color}"></i></div>
    <div class="sm mt8 ${leftWeek ? 'muted' : 'pos'}">${leftWeek ? `Put <b style="color:var(--ink)">${cents(leftWeek)}</b> more ${SP.name}` : `<span class="row gap6">${ic('check', 14)} Done for ${SP.name}</span>`}</div>`;
  if (p.kind === 'clients') {
    body += `<div class="needs" hidden>${info.needs.map(n => `<div class="need">
        <div class="avatar xs" style="background:${n.c.color}">${esc(n.c.name[0])}</div>
        <div class="t"><b>${esc(n.c.name)}</b><span class="${n.now ? 'neg' : ''}">${fUSD(n.c.give)} every ${Math.max(1, Math.floor(n.c.weeks / 4))} months · ${n.now ? 'waiting for "Give money"' : 'next round ' + fmtDM(n.when)}</span></div>
        <b class="sm">${fUSD(n.weekly * SP.n)} ${SP.every}</b>
      </div>`).join('')}</div>
      <div class="stats mt8"><div><div class="lbl">Save ${SP.every}</div><b>${fUSD(info.per)}</b><div class="muted sm">${fUSD(perMonth(info.weekly))} a month · always the same</div></div><div><div class="lbl">In this part now</div><b class="${info.have < 0 ? 'neg' : ''}">${fUSD(info.have)}</b>${info.have < 0 ? '<div class="muted sm">money given out — fills back up</div>' : ''}</div></div>`;
  } else {
    body += `<div class="stats mt8"><div><div class="lbl">Save ${SP.every}</div><b>${cents(info.per)}</b><div class="muted sm">${fUSD(Math.round(perMonth(info.weekly) * 100) / 100)} a month</div></div>
      <div><div class="lbl">Saved in total</div><b>${fUSD(info.have)}${info.target ? ` <span class="muted sm">/ ${fUSD(info.target)}</span>` : ''}</b>${loanHere(p) ? `<div class="muted sm">+ Bilal's loan ${fUSD(loanHere(p))} a month</div>` : ''}</div></div>`;
  }
  return `<section class="card pot">
    <div class="chead"><div class="ibox" style="color:${p.color}">${ic(p.icon || 'piggy')}</div><h3>${esc(p.name)}</h3><span class="pill">${ic('bank', 13)} Neo</span>
      <button class="iconbtn sm" data-act="edit-pot" data-id="${p.id}" title="Edit">${ic('edit', 15)}</button></div>
    ${body}
    ${saveButton(p, info, saveStart, leftWeek)}
  </section>`;
}

// one button: "I put this week's saving in Neo" — taken from Cash (L.L changed to $ at the rate)
function saveButton(p, info, saveStart, leftWeek) {
  if (!info.weekly) return '';
  if (info.target && info.have >= info.target - 0.004) return '';
  if (info.target) leftWeek = Math.min(leftWeek, info.target - info.have);
  if (WS < saveStart) return `<button class="potbtn wait" disabled>${ic('calendar', 17)} You can save from ${fmtDay(saveStart)}</button>`;
  if (leftWeek <= 0.004) {
    // already saved this week: the button waits for next week
    return `<button class="potbtn wait" disabled>${ic('calendar', 17)} Next: I moved ${fUSD(info.per)} · from ${fmtDay(addDays(info.SP.ps, 7 * info.SP.n))}</button>`;
  }
  const usd = Math.round(leftWeek * 100) / 100;
  return `<button class="potbtn big" data-act="save-pot" data-id="${p.id}" style="--pc:${p.color}">
      <span class="pcheck">${ic('check', 18)}</span><span class="pb-txt"><span class="pb-t">I moved ${fUSD(usd)}</span><span class="pb-s">${info.week > 0.004 ? `${fUSD(usd)} left of ${fUSD(info.per)} · ` : ''}Cash $ → Neo · ${esc(p.name)}</span></span>${ic('arrow', 18)}</button>`;
}

/* ---------- Check-in (who paid this week) ---------- */
function checkinHTML() {
  const boxes = allBoxes();
  const todo = boxes.filter(b => !b.paid && b.due <= WE).sort((a, b) => a.due.localeCompare(b.due));
  const done = boxes.filter(b => b.paid && b.paid >= WS && b.paid <= WE);
  const waiting = activeClients().filter(c => !roundOf(c).given);
  const row = (b, isDone) => {
    const late = !isDone && b.due < WS;
    return `<div class="ci ${isDone ? 'done' : late ? 'late' : ''}">
      <div class="avatar xs" style="background:${b.color}">${esc(b.name[0])}</div>
      <div class="t"><b>${esc(b.name)}</b><span>${b.label} · ${isDone ? 'paid ' + fmtDay(b.paid) : late ? 'late — was due ' + fmtDay(b.due) : 'due ' + fmtDay(b.due)}</span></div>
      <div class="amt">${native(b.amount, b.cur)}</div>
      <button class="tick ${isDone ? 'on' : ''}" data-act="${isDone ? 'unpay' : 'pay'}" data-kind="${b.kind}" data-id="${b.id}" data-i="${b.i}" title="${isDone ? 'Undo' : 'Mark as paid'}">${ic('check', 18)}</button>
    </div>`;
  };
  const wrow = c => `<div class="ci wait">
      <div class="avatar xs" style="background:${c.color}">${esc(c.name[0])}</div>
      <div class="t"><b>${esc(c.name)}</b><span>Waiting for you to give ${fUSD(roundOf(c).give)}</span></div>
      <button class="btn dark sm" data-act="give" data-id="${c.id}">Give money</button>
    </div>`;
  if (!todo.length && !done.length && !waiting.length) {
    const next = boxes.filter(b => !b.paid).sort((a, b) => a.due.localeCompare(b.due))[0];
    return emptyBox('calendar', `Nothing due this week.${next ? ` Next payment: <b>${esc(next.name)}</b> on ${fmtDay(next.due)}.` : ''}`);
  }
  return `<div class="items">${waiting.map(wrow).join('')}${todo.map(b => row(b, false)).join('')}${done.map(b => row(b, true)).join('')}</div>
    ${todo.length || done.length ? `<p class="muted sm" style="margin:12px 0 0">Client payments go to <b>${esc(acctName(S.settings.acct.clients))}</b>.</p>` : ''}`;
}

/* ---------- Clients ---------- */
function pageClients() {
  return `<div class="page-head">
      <div><h2>Clients</h2><p>Tick a box when a client pays. Each box is one week (Friday).</p></div>
      ${currencySeg()}
    </div>
    <div class="grid3">
      <section class="card checkin span3">
        <div class="chead"><div class="ibox">${ic('check')}</div><h3>This week's payments</h3><span class="pill">${fmtDM(WS)} – ${fmtDM(WE)}</span></div>
        ${checkinHTML()}
      </section>
      ${activeClients().map(clientCard).join('')}
      ${activeLoans().map(loanCard).join('')}
      <button class="addcard" data-act="add-client">${ic('plus', 26)}Add client</button>
    </div>`;
}

function boxLegend() {
  return `<div class="legend2"><span><i class="paid"></i>Paid</span><span><i class="due"></i>This week</span><span><i class="late"></i>Late</span><span><i></i>Coming</span></div>`;
}

function clientCard(c) {
  const r = roundOf(c), n = c.rounds.length, paid = nPaid(r);
  const totalBack = r.pay * r.weeks, collected = r.pay * paid;
  const profitUSD = totalBack / rate() - r.give;
  const weeks = [...Array(r.weeks)].map((_, k) => k + 1);
  const late = r.given ? weeks.filter(i => statusOf(dueOf(r, i), r.paid[i]) === 'late').length : 0;
  const next = weeks.find(i => !r.paid[i]);

  let foot;
  if (!r.given) {
    foot = `<div class="finished wait">${ic('hand', 22)}<div class="t"><b>Waiting: give ${esc(c.name)} ${fUSD(r.give)}</b><span class="sm">Weeks start when you give the money.</span></div>
      <button class="btn dark sm" data-act="give" data-id="${c.id}">Give money</button></div>`;
  } else if (paid >= r.weeks) {
    foot = `<div class="finished">${ic('check', 22)}<div class="t"><b>Finished! All ${r.weeks} weeks paid.</b><span class="sm">Give ${esc(c.name)} ${fUSD(c.give)} again to start round ${n + 1}.</span></div>
      <button class="btn dark sm" data-act="new-round" data-id="${c.id}">Start round ${n + 1}</button></div>`;
  } else if (r.start > TODAY) {
    foot = r.from === 'before'
      ? `<div class="cfoot muted">First payment <b style="color:var(--ink)">${fmtDay(dueOf(r, 1))}</b></div>`
      : `<div class="cfoot muted">You give ${fUSD(r.give)} on <b style="color:var(--ink)">${fmtDay(r.start)}</b> · first payment ${fmtDay(dueOf(r, 1))}</div>`;
  } else {
    foot = `<div class="cfoot row between"><span class="muted">Next: week ${next} · <b style="color:var(--ink)">${fmtDay(dueOf(r, next))}</b></span>${late ? `<span class="chip red">${late} late</span>` : ''}</div>`;
  }

  return `<section class="card client">
    <div class="row between">
      <div class="row gap"><div class="avatar sm" style="background:${c.color}">${esc(c.name[0])}</div>
        <div><div class="h3">${esc(c.name)}</div><div class="muted sm">Round ${n} · gives ${fLL(r.pay)} a week</div></div></div>
      <div class="row gap6">
        ${n > 1 ? `<button class="iconbtn sm" data-act="history" data-id="${c.id}" title="Past rounds">${ic('history', 16)}</button>` : ''}
        <button class="iconbtn sm" data-act="edit-client" data-id="${c.id}" title="Edit">${ic('edit', 16)}</button>
      </div>
    </div>
    <div>
      <div class="row between"><div class="bigfrac">${paid}<span> / ${r.weeks} weeks</span></div><span class="muted sm">${Math.round(paid / r.weeks * 100)}%</span></div>
      <div class="bar"><i style="width:${paid / r.weeks * 100}%"></i></div>
    </div>
    <div class="stats">
      <div><div class="lbl">Collected</div><b>${fLL(collected)}</b><div class="muted sm">≈ ${fUSD(collected / rate())}</div></div>
      <div><div class="lbl">Still to pay</div><b>${fLL(totalBack - collected)}</b><div class="muted sm">${r.weeks - paid} weeks left</div></div>
    </div>
    <div class="boxes ${r.given ? '' : 'off'}">${weeks.map(i => {
      const d = dueOf(r, i), st = r.given ? statusOf(d, r.paid[i]) : 'up';
      return `<button class="box ${st}" data-act="box" data-kind="client" data-id="${c.id}" data-i="${i}" title="Week ${i}${r.given ? ' · ' + fmtDay(d) : ''}${r.paid[i] ? ' · paid ' + fmtDay(r.paid[i]) : ''}">${i}</button>`;
    }).join('')}</div>
    ${boxLegend()}
    <div class="muted sm">You give ${fUSD(r.give)} → you get back ${fLL(totalBack)} (≈ ${fUSD(totalBack / rate())}) · profit <b class="${profitUSD >= 0 ? 'pos' : 'neg'}">≈ ${fUSD(profitUSD)}</b></div>
    ${foot}
  </section>`;
}

function loanCard(l) {
  const paid = nPaid(l), total = l.amount * l.count;
  const idx = [...Array(l.count)].map((_, k) => k + 1);
  const late = idx.filter(i => statusOf(loanDue(l, i), l.paid[i]) === 'late').length;
  const next = idx.find(i => !l.paid[i]);
  return `<section class="card client">
    <div class="row between">
      <div class="row gap"><div class="avatar sm" style="background:var(--orange)">${ic('hand', 18)}</div>
        <div><div class="h3">${esc(l.name)} · ${esc(l.label)}</div><div class="muted sm">${fUSD(l.amount)} every 4 weeks (Friday)</div></div></div>
      <button class="iconbtn sm" data-act="edit-loan" data-id="${l.id}" title="Edit">${ic('edit', 16)}</button>
    </div>
    <div>
      <div class="row between"><div class="bigfrac">${paid}<span> / ${l.count} payments</span></div><span class="muted sm">${Math.round(paid / l.count * 100)}%</span></div>
      <div class="bar"><i style="width:${paid / l.count * 100}%"></i></div>
    </div>
    <div class="stats">
      <div><div class="lbl">Paid back</div><b>${fUSD(paid * l.amount)}</b><div class="muted sm">of ${fUSD(total)}</div></div>
      <div><div class="lbl">Still to pay</div><b>${fUSD(total - paid * l.amount)}</b><div class="muted sm">${l.count - paid} months left</div></div>
    </div>
    <div class="boxes months">${idx.map(i => {
      const d = loanDue(l, i), st = statusOf(d, l.paid[i]), dt = toDate(d);
      return `<button class="box ${st}" data-act="box" data-kind="loan" data-id="${l.id}" data-i="${i}" title="Payment ${i} · ${fmtDay(d)} ${dt.getFullYear()}${l.paid[i] ? ' · paid ' + fmtDay(l.paid[i]) : ''}">${dt.getDate()}<br>${MONTHS[dt.getMonth()]}</button>`;
    }).join('')}</div>
    ${boxLegend()}
    ${next ? `<div class="cfoot row between"><span class="muted">Next: payment ${next} · <b style="color:var(--ink)">${fmtDay(loanDue(l, next))}</b></span>${late ? `<span class="chip red">${late} late</span>` : ''}</div>`
           : `<div class="finished">${ic('check', 22)}<div class="t"><b>Loan fully paid back!</b></div></div>`}
  </section>`;
}

/* ---------- Accounts ---------- */
// the user (2 Jan): the Payments history lives on Home now
function payHistCard() {
  const hist = UI.hist;
  const list = events().filter(e => !e.type.startsWith('shop') && e.cat !== 'myshop').filter(e => hist === 'all' || e.fx.some(f => f.k.startsWith(hist + ':') || (hist === 'neo' && f.k.startsWith('neo.'))));
  const shown = list.slice(0, 60);
  return `      <section class="card span3">
        <div class="chead"><div class="ibox">${ic('history')}</div><h3>History</h3>
          <div class="seg">${(S.settings.hideMoney ? [['all', 'All'], ['neo', 'Neo']] : [['all', 'All'], ['neo', 'Neo'], ['whish', 'Whish'], ['cash', 'Cash']]).map(([k, l]) => `<button data-act="hist" data-v="${k}" class="${hist === k ? 'on' : ''}">${l}</button>`).join('')}</div>
        </div>
        ${shown.length ? `<div class="histlist">${shown.map(e => txRow(e, true, hist === 'neo' ? null : hist)).join('')}</div>${list.length > shown.length ? `<p class="muted sm">Showing the latest ${shown.length}.</p>` : ''}` : emptyBox('history', 'Nothing here yet')}
      </section>
`;
}
function pageAccounts() {
  const t = totals();
  const hist = UI.hist;
  const list = events().filter(e => !e.type.startsWith('shop') && e.cat !== 'myshop').filter(e => hist === 'all' || e.fx.some(f => f.k.startsWith(hist + ':') || (hist === 'neo' && f.k.startsWith('neo.'))));
  const shown = list.slice(0, 60);
  return `<div class="page-head">
      <div><h2>Payments</h2><p>Your savings to move, and everything that went in and out.</p></div>
      
    </div>
    <div class="grid3">
      ${S.settings.hideMoney ? '' : owedCard(true)}
      ${jarCard()}
      ${savingCard(t.b)}
      ${payoutCard(t.b)}
    ${whishCard()}
      ${payHistCard()}
    </div>`;
}

/* ---------- In & Out ---------- */
function acctChips(name, selected, keys = null) {
  const list = accts().filter(a => !keys || keys.includes(a.key));
  return `<div class="achips">${list.map(a => `<label class="achip"><input type="radio" name="${name}" value="${a.key}" ${a.key === selected ? 'checked' : ''}><span><i class="pdot" style="background:${a.color}"></i>${a.pot ? 'Neo · ' : ''}${esc(a.short)}</span></label>`).join('')}</div>`;
}
function amountBlock(defCur = 'LL') {
  return `<label class="lbl">Amount</label>
    <div class="amount-row">
      <input class="amount" name="amount" type="number" min="0" step="any" placeholder="0" required>
      <div class="seg"><label><input type="radio" name="cur" value="LL" ${defCur === 'LL' ? 'checked' : ''}><span>L.L</span></label><label><input type="radio" name="cur" value="USD" ${defCur === 'USD' ? 'checked' : ''}><span>$</span></label></div>
    </div>
    <div class="quick q-ll">${[50000, 100000, 200000, 500000, 1000000].map(v => `<button type="button" class="chipbtn" data-act="quick" data-v="${v}">${v >= 1e6 ? v / 1e6 + 'M' : v / 1000 + 'k'}</button>`).join('')}</div>
    <div class="quick q-usd">${[5, 10, 20, 50, 100].map(v => `<button type="button" class="chipbtn" data-act="quick" data-v="${v}">$${v}</button>`).join('')}</div>`;
}
function spendForm() {
  const def = EVERYDAY.includes(S.settings.acct.spend) ? S.settings.acct.spend : 'whish';
  return `<form data-form="spend" class="sform" autocomplete="off">
    ${amountBlock(def === 'cash' ? 'LL' : 'USD')}
    <label class="lbl">Category</label>
    <div class="cats">${CATS.map((c, i) => `<label class="cat"><input type="radio" name="cat" value="${c.id}" ${i ? '' : 'checked'}><span>${ic(c.icon)}${c.label}</span></label>`).join('')}</div>
    <label class="lbl">Paid from</label>
    ${acctChips('acct', def, EVERYDAY)}
    <div class="two">
      <div><label class="lbl">Date</label><input type="date" name="date" value="${TODAY}" max="${TODAY}" required></div>
      <div><label class="lbl">Note (optional)</label><input name="note" maxlength="60" placeholder="e.g. lunch"></div>
    </div>
    <div class="hint">Whish is in dollars — an amount in L.L is changed to $ at ${fLL(whishRate())} (Whish rate).</div>
    <button class="btn dark wide">${ic('minus', 16)} Add spending</button>
  </form>`;
}
function oweForm() {
  const def = EVERYDAY.includes(S.settings.acct.spend) ? S.settings.acct.spend : 'cash';
  return `<form data-form="owe" class="sform" autocomplete="off">
    <label class="lbl">Who did you pay for?</label>
    <input name="who" maxlength="40" placeholder="e.g. Ali" required>
    ${amountBlock(def === 'cash' ? 'LL' : 'USD')}
    <label class="lbl">Paid from</label>
    ${acctChips('acct', def, EVERYDAY)}
    <div class="two">
      <div><label class="lbl">Date</label><input type="date" name="date" value="${TODAY}" max="${TODAY}" required></div>
      <div><label class="lbl">What for? (optional)</label><input name="note" maxlength="60" placeholder="e.g. phone card"></div>
    </div>
    <div class="hint">This is not your spending: your daily money stays the same. When they pay you back, press <b>Got it back</b>.</div>
    <button class="btn dark wide">${ic('hand', 16)} Add</button>
  </form>`;
}
// the user (24 Dec): Mama gives 50,000 every day but pays a few days together → how much to take; paid → Cash, back to 0
function mamaInfo() {
  const M = S.settings.mama; if (!M || !(+M.daily > 0)) return null;
  const days = TODAY < M.from ? 0 : daysBetween(M.from, TODAY) + 1;
  const paid = sum((M.pays || []).filter(p => !M.payFrom || (p.ts || 0) > M.payFrom), p => +p.amount);
  const owes = (+M.carry || 0) + days * +M.daily - paid;   // the user (30 Dec): 75,000 a day from 31 Dec, the old days stay as they were
  const last = (M.pays || []).slice().sort((x, y) => (y.ts || 0) - (x.ts || 0))[0];
  return { M, days, paid, owes, last, daysOwed: Math.max(0, Math.round(owes / +M.daily)) };
}
// the user (28 Dec): matching every day is hard → count once a week (weeks Fri → Thu); the difference = small spending not written
function fridayCard() {
  const C = (S.settings.counts || {})[WS], b = balances();
  if (C) {
    const made = C.made || [], lost = sum(made.filter(m => m.delta < 0), m => toLL(-m.delta, m.cur)), extra = sum(made.filter(m => m.delta > 0), m => toLL(m.delta, m.cur));
    return `<section class="card fricount"><div class="chead"><div class="ibox">🧮</div><h3>Weekly count</h3><span class="pill pos">✓ ${fmtDay(C.date)}</span></div>
      <p class="muted sm" style="margin:0">${made.length ? (lost ? `Small spending not written: <b class="neg">${fLL(lost)}</b>. ` : '') + (extra ? `Extra money: <b class="pos">${fLL(extra)}</b>. ` : '') : 'Everything matched ✓ '}Next count: ${fmtDay(addDays(WS, 7))}. <button class="link sm" data-act="fricount-undo">Undo</button></p></section>`;
  }
  const row = (key, lbl, cur) => `<div><label class="lbl">${lbl}</label><input name="c_${key}" type="number" step="any" placeholder="site: ${native(b[key] || 0, cur)}"></div>`;
  return `<section class="card fricount"><div class="chead"><div class="ibox">🧮</div><h3>Friday count</h3><span class="pill">week ${fmtDM(WS)} – ${fmtDM(addDays(WS, 6))}</span></div>
    <form data-form="fricount" class="sform" autocomplete="off">
      <p class="muted sm" style="margin:0 0 8px">Count what you really have and write it. The difference is saved as "Small spending (not written)". Leave a box empty to skip it.</p>
      <div class="two">${row('cash:LL', 'Cash (L.L)', 'LL')}${row('cash:USD', 'Cash ($)', 'USD')}${row('whish:USD', 'Whish ($)', 'USD')}</div>
      <button class="btn dark wide" style="margin-top:12px">${ic('check', 16)} Save my count</button></form></section>`;
}
function mamaCard() {
  const I = mamaInfo(); if (!I) return '';
  const { M, owes, last } = I;
  const sinceTxt = TODAY < M.from ? `Starts on ${fmtDay(M.from)}.` : owes > 0 ? `${I.daysOwed} day${I.daysOwed === 1 ? '' : 's'} × ${fLL(+M.daily)}` : owes < 0 ? `She paid ${fLL(-owes)} ahead` : 'All paid ✓';
  return `<section class="card mama"><div class="chead"><div class="ibox" style="color:#E5579A">${ic('heart')}</div><h3>${esc(M.name)} · ${fLL(+M.daily)} a day</h3></div>
    <div class="row between"><div><span class="muted sm">She owes you</span><div class="bigfrac">${fLL(Math.max(0, owes))}</div></div><span class="muted sm">${sinceTxt}</span></div>
    ${owes > 0 ? `<button class="btn lime wide" style="margin-top:12px" data-act="mama-paid">${ic('check', 16)} ${esc(M.name)} paid</button>` : ''}
    ${last ? `<p class="muted sm" style="margin:10px 0 0">Last: ${fLL(+last.amount)} on ${fmtDay(last.date)} → Cash · <button class="link sm" data-act="mama-undo">Undo</button></p>` : ''}
  </section>`;
}
function owedCard(always = false) {
  const open = (S.owed || []).filter(x => !x.back).sort((a, b) => a.date.localeCompare(b.date));
  if (!open.length && !always) return '';
  const total = sum(open, x => toLL(+x.amount, x.cur));
  const rows = open.map(x => `<div class="ci">
      <div class="avatar xs" style="background:#F5A524">${esc((x.who || '?')[0].toUpperCase())}</div>
      <div class="t"><b>${esc(x.who)}</b><span>since ${fmtDay(x.date)} · ${esc(acctOf(x.acct)?.short || '')}${x.note ? ' · ' + esc(x.note) : ''}</span></div>
      <div class="amt">${native(+x.amount, x.cur)}</div>
      <button class="btn lime sm" data-act="owe-back" data-id="${x.id}">${ic('check', 14)} Got it back</button>
    </div>`).join('');
  return `<section class="card owed span3">
    <div class="chead"><div class="ibox" style="color:#F5A524">${ic('hand')}</div><h3>Owed to me</h3>${open.length ? `<span class="pill">${money(total)}</span>` : ''}
      <button class="iconbtn sm" data-act="add-owe" title="Paid for someone">${ic('plus', 15)}</button></div>
    ${open.length ? `<div class="items">${rows}</div>` : emptyBox('hand', 'Nobody owes you money.', `<button class="btn sm mt8" data-act="add-owe">${ic('plus', 14)} Paid for someone</button>`)}
  </section>`;
}
function incomeForm() {
  return `<form data-form="income" class="sform" autocomplete="off">
    <label class="lbl">Type</label>
    <div class="cats">${INCS.map((c, i) => `<label class="cat"><input type="radio" name="type" value="${c.id}" ${i ? '' : 'checked'}><span>${ic(c.icon)}${c.label}</span></label>`).join('')}</div>
    <label class="lbl">What is it?</label>
    <input name="what" maxlength="60" placeholder="e.g. birthday gift from my uncle" required>
    ${amountBlock('LL')}
    <label class="lbl">Went to</label>
    ${acctChips('acct', EVERYDAY.includes(S.settings.acct.income) ? S.settings.acct.income : 'cash', EVERYDAY)}
    <label class="lbl">Date</label><input type="date" name="date" value="${TODAY}" max="${TODAY}" required>
    <label class="lbl">Add to my daily spending money?</label>
    <div class="cats two"><label class="cat"><input type="radio" name="forSpend" value="yes" checked><span>${ic('check')}Yes, I can spend it</span></label><label class="cat"><input type="radio" name="forSpend" value="no"><span>${ic('piggy')}No, keep it</span></label></div>
    <button class="btn lime wide">${ic('plus', 16)} Add income</button>
  </form>`;
}

function pageInOut() {
  const w = weekSum(WS);
  const cats = Object.entries(w.cat).sort((a, b) => b[1] - a[1]);
  const entries = events().filter(e => e.type === 'spend' || e.type === 'income');
  const groups = {};
  for (const e of entries) (groups[weekStart(e.date)] ||= []).push(e);
  const extra = sum(w.list.filter(e => e.type === 'income'), e => e.ll);
  const isSpend = UI.inout === 'spend';
  return `<div class="page-head"><div><h2>In & Out</h2><p>Write down what you spend and any extra money you get.</p></div>${currencySeg()}</div>
  <div class="spend-grid">
    <section class="card sticky">
      <div class="seg full"><button data-act="inout" data-v="spend" class="${isSpend ? 'on' : ''}">${ic('minus', 15)} Spending</button><button data-act="inout" data-v="income" class="${isSpend ? '' : 'on'}">${ic('plus', 15)} Extra income</button></div>
      <div style="margin-top:18px">${isSpend ? spendForm() : incomeForm()}</div>
    </section>
    <div style="display:grid;gap:18px">
      <div class="grid2">
        <section class="card">
          <div class="chead"><div class="ibox">${ic('bag')}</div><h3>Spent this week</h3><b>${money(w.spent)}</b></div>
          ${cats.length ? `<div class="catbars">${cats.map(([k, v]) => `<div class="src"><div class="row between"><span class="row gap6" style="color:${CAT[k].color === '#A3A39E' ? '#666' : CAT[k].color}">${ic(CAT[k].icon, 16)}<span style="color:var(--ink)">${CAT[k].label}</span></span><span class="muted">${money(v)} · ${Math.round(v / w.spent * 100)}%</span></div><div class="bar-bg"><i style="width:${v / cats[0][1] * 100}%;background:${CAT[k].color}"></i></div></div>`).join('')}</div>`
            : emptyBox('bag', 'Nothing spent this week')}
        </section>
        <section class="card">
          <div class="chead"><div class="ibox">${ic('gift')}</div><h3>Extra income this week</h3><b>${money(extra)}</b></div>
          ${extra ? `<div class="catbars">${INCS.map(c => ({ c, v: sum(w.list.filter(e => e.type === 'income' && e.inc === c.id), e => e.ll) })).filter(x => x.v).map(({ c, v }) => `<div class="src"><div class="row between"><span class="row gap6" style="color:${c.color}">${ic(c.icon, 16)}<span style="color:var(--ink)">${c.label}</span></span><span class="muted">${money(v)}</span></div><div class="bar-bg"><i style="width:${v / extra * 100}%;background:${c.color}"></i></div></div>`).join('')}</div>`
            : emptyBox('gift', 'No extra income this week')}
        </section>
      </div>
      <section class="card">
        <div class="chead"><div class="ibox">${ic('receipt')}</div><h3>Everything you wrote</h3></div>
        ${entries.length ? Object.entries(groups).map(([ws, list]) => `<div class="wkgroup"><h4><span>${fmtRange(ws)}</span></h4>${list.map(e => txRow(e, true)).join('')}</div>`).join('')
          : emptyBox('receipt', 'Nothing saved yet')}
      </section>
    </div>
  </div>`;
}

/* ---------- My Shop (room market for the family) ---------- */
// S.shop.items: { id, name, cur, cost, price } (one piece) · buys: { id, date, item, qty, total, cur, acct } · sales: { id, date, item, qty, total, cur, costEach, who, paidOn, acct }
const SHOP = () => (S.shop ||= { items: [], buys: [], sales: [] });
const shopItem = id => SHOP().items.find(i => i.id === id);
const shopStock = id => sum(SHOP().buys.filter(b => b.item === id), b => +b.qty) - sum(SHOP().sales.filter(s => s.item === id), s => +s.qty);
// money kept aside per piece to buy the item again — a round number (the user, 19 Dec: 30,000 for Rimas, 70,000 for Cedars)
const round5k = (c, cur = 'LL') => (cur === 'USD' ? Math.round(c * 2) / 2 : Math.round(c / 5000) * 5000);
const keepOf = it => (+it.keep > 0 ? +it.keep : round5k(+it.cost || 0, it.cur));
const saleKeep = s => (+s.keepEach > 0 ? +s.keepEach : (shopItem(s.item) ? keepOf(shopItem(s.item)) : +s.costEach || 0));
const saleProfit = s => +s.total - saleKeep(s) * +s.qty;
// 🟢 money to buy stock again = keep-aside of every sale − what was bought with it (the user, 21 Dec: a new Rimas box takes 700,000 from 🟢 only)
// the user (1 Jan): from 1 Jan a "pay later" sale gives NOTHING to the 🟢 capital until the customer pays;
// when they pay, all of it goes in the drawer that day and "Split the drawer" takes the 🟢 out, like a normal sale
const LATER_NEW = '2027-01-01';
// the user (1 Jan, later): back like before — pay later puts the 🟢 in the capital the day you sell
const newLater = s => false;
const laterWaiting = s => newLater(s) && !s.paidOn;
const shopKeepLL = () => sum(SHOP().sales.filter(s => !laterWaiting(s)), s => toLL(saleKeep(s) * +s.qty, s.cur)) - sum(SHOP().buys.filter(b => b.acct === 'shop'), b => toLL(+b.total, b.cur));
const lowOf = it => (it.low != null && it.low !== '' && +it.low >= 0 ? +it.low : -1);   // warn when this many or fewer are left; -1 = no warning (the user picks the items)
const boxCostOf = it => (isBox(it) ? +it.boxPrice : +it.cost);
// what sold best in a time range: per item pieces, money, profit
function shopBest(from, to) {
  const by = {};
  for (const x of SHOP().sales) if (x.date >= from && x.date <= to) {
    const b = (by[x.item] ||= { item: x.item, qty: 0, ll: 0, profit: 0 });
    b.qty += +x.qty; b.ll += toLL(+x.total, x.cur); b.profit += toLL(saleProfit(x), x.cur);
  }
  return Object.values(by).sort((a, b) => b.profit - a.profit || b.qty - a.qty);
}
const bestRows = list => list.map((b, i) => `<div class="tx"><div class="ibox" style="color:#F76B15">${i === 0 ? '🏆' : ic('bag')}</div>
    <div class="t"><div>${esc(shopItem(b.item)?.name || '?')}</div><div>${b.qty} sold · ${fLL(b.ll)}</div></div>
    <div class="amt pos">+${fLL(b.profit)}</div></div>`).join('');
// profit of paid sales per 2-week saving period; 'pay' = the day it is added to Cash (first day of the next period)
// the shop profit goal: $150 back (the user's 2 Neo payments that bought stock)
function stockGoal() {
  const g = S.settings.stockGoal; if (!g || !(+g.target > 0)) return null;
  const ll = Math.round(+g.target * rate());
  const profitLL = sum(SHOP().sales.filter(s => s.date >= (g.from || '0')), s => toLL(saleProfit(s), s.cur));
  const usd = profitLL / rate();
  return { ...g, target: +g.target, ll, profitLL, usd, pct: Math.min(1, usd / +g.target), left: Math.max(0, +g.target - usd), reached: usd >= +g.target - 0.004 };
}
const goalSplit = G => (+G.clients > 0 ? `${fUSD(+G.clients)} → Neo · Client payments (Fatima) and ${fUSD(G.target - G.clients)} → Neo · General savings` : `all ${fUSD(G.target)} → Neo · General savings`);
function goalCard() {
  const G = stockGoal(); if (!G) return '';
  if (G.doneOn) return `<section class="card goalcard"><div class="chead"><div class="ibox">🎯</div><h3>Stock money goal</h3><span class="pill">Done ✓</span></div>
    <p class="muted sm" style="margin:0">On ${fmtDay(G.doneOn)} you moved ${fUSD(G.target)} to Neo (${goalSplit(G)}). Your profit goes to Cash every 2 weeks again. <button class="link sm" data-act="goal-undo">Undo</button></p></section>`;
  return `<section class="card goalcard"><div class="chead"><div class="ibox">🎯</div><h3>Get back the stock money</h3><span class="pill">${Math.floor(G.pct * 100)}%</span></div>
    <div class="row between"><div class="bigfrac">${fUSD(Math.floor(G.usd * 100) / 100)}<span> / ${fUSD(G.target)}</span></div><span class="muted sm">${fLL(G.profitLL)}</span></div>
    <div class="bar"><i style="width:${G.pct * 100}%;background:#F5A524"></i></div>
    <p class="muted sm" style="margin:8px 0 0">🟡 Your shop profit (at ${fLL(rate())} = $1) stays here until it reaches <b>${fUSD(G.target)}</b>. ${G.reached ? '<b class="pos">You reached it!</b> Move it to Neo now:' : `<b>${fUSD(Math.ceil(G.left * 100) / 100)}</b> left. Nothing is moved until you do it.`} Then ${goalSplit(G)}.</p>
    ${G.reached ? `<button class="btn lime wide" style="margin-top:12px" data-act="goal-move">${ic('check', 16)} I moved ${fUSD(G.target)} to Neo</button>` : ''}</section>`;
}
// the user (28 Dec): 18 – 31 Dec is one period (its profit went to Neo with the $150), then 4-week periods from 1 Jan
function shopPerOf(d) {
  const Pl = S.settings.shopPlan; if (!Pl) { const s = savePeriod(); return { ps: s.ps, pe: s.pe }; }
  if (d < Pl.from) return { ps: Pl.oldFrom, pe: addDays(Pl.from, -1), old: true };
  // the user (1 Jan): the shop goal is the full calendar month (1 – 31), not 4 weeks
  const ps = d.slice(0, 7) + '-01';
  return { ps, pe: monthEnd(d.slice(0, 7), 0), k: 0 };
}
const shopPer = () => shopPerOf(TODAY);
const perProfitLL = (ps, pe) => sum(SHOP().sales.filter(x => x.date >= ps && x.date <= pe), x => toLL(saleProfit(x), x.cur));
function perInfo(ps) {
  const Pl = S.settings.shopPlan, p = shopPerOf(ps), ll = Math.round(perProfitLL(p.ps, p.pe)), goal = +Pl?.goal || 0;
  const usd = ll / rate();
  return { ...p, ll, usd, goal, pct: goal ? usd / goal : 0, ended: p.pe < TODAY, move: Pl?.moves?.[p.ps] || null };
}
// every 4-week period from 1 Jan up to now (newest first)
function shopPerList() {
  const Pl = S.settings.shopPlan; if (!Pl) return [];
  const out = []; for (let ps = Pl.from; ps <= TODAY; ps = addDays(shopPerOf(ps).pe, 1)) out.push(perInfo(ps));
  return out.reverse();
}
const perWaiting = () => oneDrawer() ? [] : shopPerList().filter(p => p.ended && !p.move && p.ll > 0);
function shopGoalCard() {
  const Pl = S.settings.shopPlan; if (!Pl) return '';
  const wait = perWaiting().map(p => `<div class="dday"><div class="dtop"><b>${fmtDM(p.ps)} – ${fmtDM(p.pe)} ended 🎉</b><span class="muted sm">${Math.round(p.pct * 100)}% of ${fUSD(p.goal)}</span></div>
      <p class="muted sm" style="margin:0 0 10px">Profit <b style="color:var(--ink)">${fLL(p.ll)}</b> = ${fUSD(Math.floor(p.usd * 100) / 100)}. It waits here until you choose where it goes.</p>
      <button class="btn lime wide" data-act="shopmove" data-ps="${p.ps}">${ic('arrow', 16)} Where does it go?</button></div>`).join('');
  const cur = shopPer();
  if (cur.old) return `<section class="card goalcard"><div class="chead"><div class="ibox">🎯</div><h3>Shop goal</h3><span class="pill">from ${fmtDM(Pl.from)}</span></div>
    ${wait}<p class="muted sm" style="margin:0">✓ The ${fmtDM(cur.ps)} – ${fmtDM(cur.pe)} profit is already in Neo (with your ${fUSD(150)}). From <b>${fmtDay(Pl.from)}</b>: goal <b>${fUSD(+Pl.goal)}</b> profit every month.</p></section>`;
  const I = perInfo(cur.ps), left = daysBetween(TODAY, I.pe);
  return `<section class="card goalcard"><div class="chead"><div class="ibox">🎯</div><h3>Shop goal · ${fmtDM(I.ps)} – ${fmtDM(I.pe)}</h3><span class="pill ${I.pct >= 1 ? 'pos' : ''}">${Math.floor(I.pct * 100)}%</span></div>
    ${wait}
    <div class="row between"><div class="bigfrac">${fUSD(Math.floor(I.usd * 100) / 100)}<span> / ${fUSD(I.goal)}</span></div><span class="muted sm">${fLL(I.ll)}</span></div>
    <div class="bar"><i style="width:${Math.min(1, I.pct) * 100}%;background:#F5A524"></i></div>
    <p class="muted sm" style="margin:8px 0 0">${I.pct >= 1 ? '<b class="pos">Goal reached 🎉</b> Keep going — it can go over 100%.' : `<b>${fUSD(Math.ceil((I.goal - I.usd) * 100) / 100)}</b> left.`} ${left > 0 ? left + ' day' + (left === 1 ? '' : 's') + ' left.' : 'Last day.'} ${oneDrawer() ? 'Your 🟡 profit is already in your drawer (Cash) — this only counts it.' : `Nothing moves by itself: when the ${Pl.weeks} weeks end you choose where the profit goes.`}</p>
  </section>`;
}
function shopPerCard() {
  const Pl = S.settings.shopPlan; if (!Pl) return '';
  const rows = shopPerList().map(p => {
    const m = p.move, where = m ? [['cash', 'Cash'], ['whish', 'Whish'], ['general', 'Neo General'], ['clients', 'Neo Clients']].filter(([k]) => +m[k] > 0).map(([k, n]) => n + ' ' + fLL(+m[k])).join(' · ') : '';
    return `<div class="ci"><div class="t"><b>${fmtDM(p.ps)} – ${fmtDM(p.pe)}${p.ended ? '' : ' · now'}</b><span>${fLL(p.ll)} · ${fUSD(Math.floor(p.usd * 100) / 100)} · <b class="${p.pct >= 1 ? 'pos' : ''}">${Math.round(p.pct * 100)}%</b> of ${fUSD(p.goal)}${m ? ' · → ' + where + ' · <button class="link sm" data-act="shopmove-undo" data-ps="' + p.ps + '">Undo</button>' : oneDrawer() ? ' · in your drawer ✓' : p.ended && p.ll > 0 ? ' · <button class="link sm" data-act="shopmove" data-ps="' + p.ps + '">Choose where it goes</button>' : ''}</span></div></div>`;
  }).join('');
  return `<section class="card" style="margin-top:18px"><div class="chead"><div class="ibox">🏪</div><h3>Shop profit · every month</h3><span class="pill">goal ${fUSD(+Pl.goal)}</span></div>
    <div class="items">${rows}<div class="ci"><div class="t"><b>${fmtDM(Pl.oldFrom)} – ${fmtDM(addDays(Pl.from, -1))}</b><span>→ Neo (stock money back, with your ${fUSD(150)}) ✓</span></div></div></div></section>`;
}
function shopProfitPeriods() {
  const n = Math.max(1, +S.settings.savePeriodWeeks || 1), len = 7 * n, anchor = weekStart(S.settings.saveStart || '2026-11-20');
  const by = {};
  for (const x of S.shop?.sales || []) {
    const k = Math.floor(daysBetween(anchor, x.date) / len), ps = addDays(anchor, k * len);
    (by[ps] ||= { ps, pe: addDays(ps, len - 1), pay: addDays(ps, len), ll: 0 }).ll += toLL(saleProfit(x), x.cur);
  }
  return Object.values(by).sort((a, b) => a.ps.localeCompare(b.ps));
}
// price of q pieces, using the offer (e.g. 2 for 90,000) for each full group
const saleTotal = (it, q) => (+it.dealQty > 1 && +it.dealPrice > 0 ? Math.floor(q / it.dealQty) * +it.dealPrice + (q % it.dealQty) * +it.price : q * +it.price);
const partsOf = s => sum(s.parts || [], p => +p.amount);
const owedOf = s => Math.max(0, +s.total - partsOf(s));
const shopOwes = () => {
  const by = {};
  for (const s of SHOP().sales.filter(s => !s.paidOn)) (by[s.who] ||= []).push(s);
  return Object.entries(by).map(([who, list]) => ({ who, list, ll: sum(list, s => toLL(owedOf(s), s.cur)), paidPart: sum(list, s => toLL(partsOf(s), s.cur)), days: Math.max(0, daysBetween(list.map(s => s.date).sort()[0], TODAY)) })).sort((a, b) => b.days - a.days || b.ll - a.ll);
};
const payChips = (name, withLater, withNone) => `<div class="achips">
  <label class="achip"><input type="radio" name="${name}" value="cash" checked><span><i class="pdot" style="background:#2BB5A0"></i>Cash</span></label>
  <label class="achip"><input type="radio" name="${name}" value="whish"><span><i class="pdot" style="background:#A970FF"></i>Whish</span></label>
  ${withLater ? `<label class="achip"><input type="radio" name="${name}" value="later"><span><i class="pdot" style="background:#F5A524"></i>Pay later</span></label>` : ''}
  ${withNone ? `<label class="achip"><input type="radio" name="${name}" value="none"><span><i class="pdot" style="background:#A3A39E"></i>Already paid before</span></label>` : ''}
</div>`;
const curSeg = (cur = 'LL') => `<div class="seg"><label><input type="radio" name="cur" value="LL" ${cur === 'LL' ? 'checked' : ''}><span>L.L</span></label><label><input type="radio" name="cur" value="USD" ${cur === 'USD' ? 'checked' : ''}><span>$</span></label></div>`;

// what one piece costs: from the box price when the item is bought in boxes
const isBox = it => +it.perBox > 1 && +it.boxPrice > 0;
const r2 = n => Math.round(n * 100) / 100;
function shopProfitText(cur, cost, price, perBox, dq = 0, dp = 0, keep = 0) {
  if (!(price > 0) || !(cost >= 0)) return '';
  const c = cur === 'USD' ? 'USD' : 'LL', k = keep > 0 ? keep : round5k(cost, c), p = r2(price - k);
  const offer = dq > 1 && dp > 0 ? `<br>Offer ${dq} for ${native(dp, c)}: keep ${native(k * dq, c)} · profit <b class="${dp - k * dq >= 0 ? 'pos' : 'neg'}">${native(r2(dp - k * dq), c)}</b>` : '';
  return `Each piece you sell: <b>${native(k, c)}</b> to buy again · <b class="${p >= 0 ? 'pos' : 'neg'}">${native(p, c)} profit</b>${perBox > 1 ? `<br>A full box: ${native(k * perBox, c)} to buy again · ${native(r2(p * perBox), c)} profit` : ''}${offer}${perBox > 1 || cost !== k ? `<br><span class="muted">Exact cost of one piece: ${native(r2(cost), c)}</span>` : ''}`;
}
function shopItemForm(it) {
  const box = it ? isBox(it) : true;
  return `<form data-form="shopitem" class="sform shopform" autocomplete="off">
    <input type="hidden" name="id" value="${it ? it.id : ''}">
    <label class="lbl">Item name</label>
    <input name="name" maxlength="40" placeholder="e.g. Marlboro Gold" value="${esc(it?.name || '')}" required>
    <label class="lbl">Money</label>${curSeg(it?.cur || 'LL')}
    <label class="lbl">How do you buy it?</label>
    <div class="cats two"><label class="cat"><input type="radio" name="mode" value="box" ${box ? 'checked' : ''}><span>${ic('bag')}In a box / pack</span></label><label class="cat"><input type="radio" name="mode" value="one" ${box ? '' : 'checked'}><span>${ic('plus')}One by one</span></label></div>
    <div class="two m-box">
      <div><label class="lbl">Box price</label><input name="boxPrice" type="number" min="0" step="any" value="${it && box ? it.boxPrice : ''}" placeholder="e.g. 1400000"></div>
      <div><label class="lbl">Pieces in a box</label><input name="perBox" type="number" min="2" step="1" value="${it && box ? it.perBox : ''}" placeholder="e.g. 10"></div>
    </div>
    <div class="m-one"><label class="lbl">I buy one for</label><input name="cost" type="number" min="0" step="any" value="${it && !box ? it.cost : ''}" placeholder="0"></div>
    <label class="lbl">I sell one piece for</label><input name="price" type="number" min="0" step="any" value="${it ? it.price : ''}" placeholder="e.g. 160000" required>
    <label class="lbl">Offer? (optional)</label>
    <div class="two">
      <div><input name="dealQty" type="number" min="2" step="1" value="${it && +it.dealQty > 1 ? it.dealQty : ''}" placeholder="how many, e.g. 2"></div>
      <div><input name="dealPrice" type="number" min="0" step="any" value="${it && +it.dealQty > 1 ? it.dealPrice : ''}" placeholder="for, e.g. 90000"></div>
    </div>
    <label class="lbl"><input type="checkbox" name="warn" ${it && lowOf(it) >= 0 ? 'checked' : ''} style="width:auto;margin-right:6px">Warn me in red when it is low</label>
    <input name="low" type="number" min="0" step="1" value="${it && lowOf(it) >= 0 ? lowOf(it) : 2}" placeholder="when this many or fewer are left">
    <label class="lbl">Keep aside for each piece (to buy it again)</label>
    <input name="keep" type="number" min="0" step="any" value="${it ? keepOf(it) : ''}" placeholder="round number, e.g. 30000 — empty = automatic">
    <div class="profitbox" id="shopProfit">${it ? shopProfitText(it.cur, +it.cost, +it.price, box ? +it.perBox : 0, +it.dealQty || 0, +it.dealPrice || 0, keepOf(it)) : 'Write the prices to see your profit'}</div>
    ${it ? '' : `<div class="m-box"><label class="lbl">How many boxes do you have now?</label><input name="boxes" type="number" min="0" step="1" value="0"></div>
    <div class="m-one"><label class="lbl">How many do you have now?</label><input name="qty" type="number" min="0" step="1" value="0"></div>
    <label class="lbl">Paid for them from</label>
    <div class="achips">
      <label class="achip"><input type="radio" name="acct" value="cash" checked><span><i class="pdot" style="background:#2BB5A0"></i>Cash</span></label>
      <label class="achip"><input type="radio" name="acct" value="none"><span><i class="pdot" style="background:#A3A39E"></i>Already paid before</span></label>
    </div>
    <div class="hint">A new item is paid from your <b>Cash</b>. Later, <b>Bought more</b> of it is paid from 🟢 money to buy stock again.</div>`}
    <div class="formbtns"><button type="button" class="btn ghost" data-act="close">Cancel</button><button class="btn dark">${ic('check', 16)} Save</button></div>
  </form>`;
}
// live profit while typing in the item form
document.addEventListener('input', e => {
  const f = e.target.closest('form[data-form=shopitem]'); if (!f) return;
  const v = Object.fromEntries(new FormData(f)), box = v.mode === 'box';
  const per = box ? Math.floor(+v.perBox || 0) : 0;
  const cost = box ? (per > 0 ? +v.boxPrice / per : NaN) : +v.cost;
  // the user (2 Jan): change the buy price → the 🟢 box follows it (unless you typed the 🟢 yourself)
  const kI = f.querySelector('input[name=keep]');
  if (kI) { if (e.target === kI) kI.dataset.typed = '1'; else if (!kI.dataset.typed && ['cost', 'boxPrice', 'perBox', 'mode'].includes(e.target.name) && cost > 0) { kI.value = round5k(cost, v.cur); v.keep = kI.value; } }
  const out = $('#shopProfit');
  if (out) out.innerHTML = shopProfitText(v.cur, cost, +v.price, per, Math.floor(+v.dealQty || 0), +v.dealPrice || 0, +v.keep || 0) || 'Write the prices to see your profit';
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.name === 'find') e.preventDefault(); });
// the user (2 Jan): the sell date shows clearly (Today / Yesterday / the day)
function sellDayShow(i) { const w = i.closest('.selldate'); if (!w) return; const v = i.value || TODAY; w.querySelector('.pickday span').textContent = fmtDay(v); w.querySelectorAll('[data-act=sell-day]').forEach(c => c.classList.toggle('on', c.dataset.v === v)); }
document.addEventListener('change', e => { if (e.target.matches('.selldate input[name=date]')) sellDayShow(e.target); });
document.addEventListener('change', e => { if (e.target.closest('form[data-form=shopitem]') && e.target.type === 'radio') e.target.dispatchEvent(new Event('input', { bubbles: true })); });
// the sell form: + / − and typing a number update the order list; a price you type yourself stays
document.addEventListener('input', e => {
  const mv = e.target.closest('form[data-form=shopmove]');
  if (mv) { const o = $('#mvCash'); if (o) { const r = (+mv.dataset.total || 0) - sum([...mv.querySelectorAll('[data-mv]')], i => Math.max(0, +i.value || 0)); o.textContent = fLL(r); o.className = r < 0 ? 'neg' : ''; } return; }
  const f = e.target.closest('form[data-form=shopsell]'); if (!f) return;
  if (e.target.name === 'find') { const q = e.target.value.trim().toLowerCase(); f.querySelectorAll('.sellit').forEach(r => { r.hidden = !!q && !(r.dataset.name || '').includes(q); }); const nb = f.querySelector('.findnone'); if (nb) nb.hidden = !q || !![...f.querySelectorAll('.sellit')].some(r => !r.hidden); return; }
  if (e.target.name.startsWith('t_')) { e.target.dataset.auto = ''; sellTotal(f); return; }
  if (e.target.name.startsWith('q_')) sellCart(f);
  if (e.target.name === 'tip') sellTotal(f);
});
function numHint(el) {
  if (!el || el.type !== 'number') return;
  let h = el.nextElementSibling;
  if (!h || !h.classList.contains('numhint')) { h = document.createElement('div'); h.className = 'numhint'; el.after(h); }
  const n = +el.value;
  h.textContent = el.value !== '' && Math.abs(n) >= 1000 ? '= ' + n.toLocaleString('en-US', { maximumFractionDigits: 2 }) : '';
}
document.addEventListener('input', e => numHint(e.target));
document.addEventListener('focusin', e => numHint(e.target));
function shopBuyForm(it) {
  const box = isBox(it);
  return `<form data-form="shopbuy" class="sform" autocomplete="off">
    <input type="hidden" name="item" value="${it.id}">
    <p class="muted" style="margin-top:0">You have <b style="color:var(--ink)">${shopStock(it.id)}</b> pieces now. ${box ? `A box of ${it.perBox} costs you ${native(+it.boxPrice, it.cur)}.` : `One costs you ${native(+it.cost, it.cur)}.`}</p>
    <div class="two">
      <div><label class="lbl">${box ? 'How many boxes?' : 'How many did you buy?'}</label><input name="qty" type="number" min="1" step="1" value="1" required></div>
      <div><label class="lbl">Total paid (${it.cur === 'LL' ? 'L.L' : '$'}, optional)</label><input name="total" type="number" min="0" step="any" placeholder="${box ? it.boxPrice + ' × boxes' : it.cost + ' × how many'}"></div>
    </div>
    <div class="hint">Paid from 🟢 <b>money to buy stock again</b> (you have ${fLL(shopKeepLL())}). Your Cash, Whish and Neo do not change.</div>
    <label class="lbl">Date</label><input type="date" name="date" value="${TODAY}" max="${TODAY}" required>
    <div class="formbtns"><button type="button" class="btn ghost" data-act="close">Cancel</button><button class="btn dark">${ic('plus', 16)} Add to stock</button></div>
  </form>`;
}
// the drawer of one day: every sale of that day (paid now, or pay later that the user paid from Cash), tips included
function drawerDay(d, all) {
  const ss = SHOP().sales.filter(x => d >= drawerFrom() ? (x.date === d && x.paidOn && !x.cover) || (newLater(x) && x.paidOn === d && (x.back || 'cash') === 'cash') || (x.cover === 'me' && x.date === d && x.date >= ME_DRAWER) : x.date === d && (x.paidOn || x.cover) && x.cover !== 'me');
  const ll = sum(ss, x => toLL(+x.total, x.cur)), keep = sum(ss, x => toLL(saleKeep(x) * +x.qty, x.cur));
  return { d, n: sum(ss, x => +x.qty), ll, keep, profit: ll - keep, tip: sum(ss, x => toLL(+x.tip || 0, x.cur)) };
}
const splitOn = () => !!S.settings.splitFrom;
const splitRec = d => (S.settings.splitDone || {})[d];
const splitDone = d => { const r = splitRec(d); return r === true || (!!r && drawerDay(d, true).ll <= r.ll + 0.5); };
// what is still in the drawer for that day (after an earlier split)
function drawerLeft(d) { const t = drawerDay(d, true), r = splitRec(d); if (!r || r === true) return r === true ? { ...t, n: 0, ll: 0, keep: 0, profit: 0, tip: 0 } : t; return { ...t, n: Math.max(0, t.n - r.n), ll: t.ll - r.ll, keep: t.keep - r.keep, profit: t.profit - r.profit, tip: t.tip - (r.tip || 0), part: true }; }
function drawerCard() {
  const from = S.settings.splitFrom; if (!from) return '';
  if (TODAY < from) return `<section class="card drawer"><div class="chead"><div class="ibox">🧺</div><h3>Split the drawer</h3></div><p class="muted sm" style="margin:0">Starts on ${fmtDay(from)}. Put all the money you sell for in the drawer; this tells you how much is 🟢 and how much is 🟡.</p></section>`;
  // the user (28 Dec): every day not split yet goes in ONE total
  const days = []; for (let d = from; d <= TODAY; d = addDays(d, 1)) { const t = drawerLeft(d); if (t.ll > 0) days.push(t); }
  const nd = days.some(t => t.d >= drawerFrom());
  const T = { n: sum(days, t => t.n), ll: sum(days, t => t.ll), keep: sum(days, t => t.keep), profit: sum(days, t => t.profit), tip: sum(days, t => t.tip) };
  const when = !days.length ? '' : days.length === 1 ? (days[0].d === TODAY ? 'Today' : fmtDay(days[0].d)) : `${fmtDM(days[0].d)} – ${fmtDM(days[days.length - 1].d)} · ${days.length} days`;
  return `<section class="card drawer"><div class="chead"><div class="ibox">🧺</div><h3>Split the drawer</h3>${days.length ? `<span class="pill">${when}</span>` : ''}</div>
    ${days.length ? `<div class="dday"><div class="dtop"><b>Not split yet</b><span class="muted sm">${T.n} sold · in the drawer <b style="color:var(--ink)">${fLL(T.ll)}</b></span></div>
      <div class="dsplit"><div class="side keep"><span class="muted sm">${nd ? '🟢 Take out → capital' : '🟢 Put aside to buy stock'}</span><b>${fLL(T.keep)}</b></div><div class="side prof"><span class="muted sm">${nd ? '🟡 Stays in the drawer (yours)' : '🟡 Put to profit'}</span><b class="pos">${fLL(T.profit)}</b>${T.tip ? `<span class="muted sm">with tip ${fLL(T.tip)}</span>` : ''}</div></div>
      <button class="btn lime wide" data-act="split-done" data-d="all">${ic('check', 16)} I split it</button></div>` : '<p class="muted sm" style="margin:0">All split ✓ — nothing new in the drawer.</p>'}
  </section>`;
}
function shopSellForm() {
  const items = SHOP().items;
  if (!items.length) return emptyBox('bag', 'Add your first item to start selling.', `<button class="btn sm mt8" data-act="shop-new">${ic('plus', 14)} New item</button>`);
  const names = SHOP_NAMES;   // the user (1 Jan): only these family names
  // the user (22 Dec): one person often takes many things: tap + on each, write the name once, press Sold once
  return `<form data-form="shopsell" class="sform" autocomplete="off">
    <label class="lbl">What did they take? <span class="muted sm">tap + for each piece</span></label>
    <input type="search" name="find" class="sellfind" placeholder="🔍 Search an item…" autocomplete="off" enterkeyhint="search">
    <div class="sellist">${items.map(it => { const st = shopStock(it.id); return `<div class="sellit" data-id="${it.id}" data-name="${esc(it.name.toLowerCase())}">
      <div class="t"><b>${esc(it.name)}</b><span>${native(+it.price, it.cur)}${+it.dealQty > 1 ? ' · ' + it.dealQty + ' for ' + native(+it.dealPrice, it.cur) : ''} · <span class="${st > 0 ? '' : 'neg'}">${st} left</span></span></div>
      <div class="step"><button type="button" class="stepbtn" data-act="cart" data-id="${it.id}" data-d="-1" aria-label="Less">−</button><input name="q_${it.id}" type="number" min="0" step="1" value="0" inputmode="numeric" aria-label="How many ${esc(it.name)}"><button type="button" class="stepbtn plus" data-act="cart" data-id="${it.id}" data-d="1" aria-label="More">+</button></div>
    </div>`; }).join('')}<p class="muted sm findnone" hidden style="margin:6px 2px">No item with that name.</p></div>
    <div class="cart" id="sellCart"><div class="muted sm">Nothing yet. Tap <b>+</b> on what they took.</div></div>
    <label class="lbl">Who bought it?</label>
    <input name="who" maxlength="30" placeholder="e.g. Mama" list="shopWho">
    <datalist id="shopWho">${names.map(n => `<option value="${esc(n)}">`).join('')}</datalist>
    ${names.length ? `<div class="quick">${names.map(n => `<button type="button" class="chipbtn" data-act="shop-who" data-v="${esc(n)}">${esc(n)}</button>`).join('')}</div>` : ''}
    <label class="lbl">Tip <span class="muted sm">(optional · extra they gave you → 🟡 profit)</span></label>
    <input name="tip" type="number" min="0" step="any" placeholder="0" inputmode="numeric">
    <label class="lbl">Paid?</label>
    <div class="achips">
      <label class="achip"><input type="radio" name="acct" value="cash" checked><span><i class="pdot" style="background:#7CC743"></i>Paid now</span></label>
      <label class="achip"><input type="radio" name="acct" value="later"><span><i class="pdot" style="background:#F5A524"></i>Pay later</span></label>
      <label class="achip"><input type="radio" name="acct" value="me"><span><i class="pdot" style="background:#F76B15"></i>🙋 For me</span></label>
    </div>
<label class="lbl">Date</label><div class="selldate"><label class="pickday">${ic('calendar', 16)}<span>${fmtDay(TODAY)}</span><b class="pdown">▾</b><input type="date" name="date" value="${TODAY}" max="${TODAY}" required></label></div>
    <style>.selldate{display:flex;gap:8px;flex-wrap:wrap;align-items:stretch}.selldate .chipbtn{padding:10px 16px}.selldate .chipbtn.on{background:var(--lime);color:var(--lime-ink);border-color:var(--lime)}.pickday{position:relative;flex:1;min-width:150px;display:flex;align-items:center;gap:10px;padding:13px 16px;font-size:16px;border:1px solid var(--line);border-radius:14px;background:var(--soft);font-weight:600;color:var(--ink);cursor:pointer}.pickday .pdown{margin-left:auto;color:var(--muted)}.pickday input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;border:0;padding:0;margin:0}</style>
        <button class="btn lime wide" style="margin-top:16px">${ic('bag', 16)} Sold</button>
  </form>`;
}
// the order list under the items: "2× Rimas 100,000" (each price can be changed), and the total
function sellCart(f) {
  const box = f.querySelector('#sellCart'); if (!box) return;
  const old = {};
  box.querySelectorAll('input[name^=t_]').forEach(i => { if (!i.dataset.auto) old[i.name] = i.value; });
  const lines = SHOP().items.map(it => ({ it, q: Math.max(0, Math.floor(+f['q_' + it.id]?.value || 0)) })).filter(l => l.q > 0);
  f.querySelectorAll('.sellit').forEach(r => r.classList.toggle('on', +f['q_' + r.dataset.id].value > 0));
  if (!lines.length) { box.innerHTML = '<div class="muted sm">Nothing yet. Tap <b>+</b> on what they took.</div>'; return; }
  box.innerHTML = '<div class="carthead">Their order</div>' + lines.map(({ it, q }) => {
    const k = 't_' + it.id, man = k in old;
    return `<div class="cline"><span><b>${q}×</b> ${esc(it.name)}</span><input name="${k}" type="number" min="0" step="any" value="${man ? old[k] : saleTotal(it, q)}" ${man ? '' : 'data-auto="1"'} aria-label="Price for ${esc(it.name)}"></div>`;
  }).join('') + `<div class="cline tot"><span>Total · ${sum(lines, l => l.q)} pieces</span><b id="sellTot"></b></div>`;
  sellTotal(f);
  const w = f.who, fw = lines.map(l => l.it.forWho).find(Boolean);
  if (fw && !w.value) w.value = fw;
}
function sellTotal(f) {
  const t = f.querySelector('#sellTot'); if (!t) return;
  const tip = Math.max(0, +f.tip?.value || 0);
  t.textContent = fLL(sum([...f.querySelectorAll('input[name^=t_]')], i => toLL(+i.value || 0, shopItem(i.name.slice(2))?.cur || 'LL')) + tip) + (tip ? ' (tip ' + fLL(tip) + ')' : '');
}
// the user (22 Dec): "like Rida, how much from the shop"
function shopBuyers() {
  const SPd = shopPer(), ppl = {};
  for (const x of SHOP().sales) {
    const who = (x.who || '').trim() || 'No name', v = toLL(+x.total, x.cur);
    const p = (ppl[who.toLowerCase()] ||= { who, ll: 0, n: 0, owes: 0, p2: 0, last: '' });
    p.ll += v; p.n += +x.qty; if (!x.paidOn) p.owes += v;
    if (x.date >= SPd.ps && x.date <= SPd.pe) p.p2 += v;
    if (x.date > p.last) p.last = x.date;
  }
  return Object.values(ppl).sort((x, y) => y.ll - x.ll);
}
function buyerRows(list) {
  const SPd = shopPer();
  return `<div class="people">${list.map(p => `<div class="prow">
      <div class="t"><b>${esc(p.who)}</b><span>${p.n} ${p.n === 1 ? "piece" : "pieces"} · last ${fmtDM(p.last)} · ${fmtDM(SPd.ps)} – ${fmtDM(SPd.pe)}: ${fLL(p.p2)}</span></div>
      <div class="pamt"><b>${fLL(p.ll)}</b><span>${p.owes ? `<span class="neg">owes ${fLL(p.owes)}</span>` : 'all paid'}</span></div>
    </div>`).join('')}<div class="prow ptot"><div class="t"><b>Total · ${list.length} ${list.length === 1 ? 'person' : 'people'}</b><span>${sum(list, p => p.n)} pieces</span></div><div class="pamt"><b>${fLL(sum(list, p => p.ll))}</b><span>${sum(list, p => p.owes) ? `<span class="neg">owes ${fLL(sum(list, p => p.owes))}</span>` : 'all paid'}</span></div></div></div>`;
}
const SMOKE_WORDS = ['cedars', 'marlboro', "mu'assel", 'muassel', 'cigar', 'tobacco', 'winston', 'gitanes', 'kent', 'davidoff', 'vape', 'shisha', 'argileh'];
const isSmoke = it => SMOKE_WORDS.some(w => (it.name || '').toLowerCase().includes(w));
// the user (2 Jan): My items in groups (by the name; a new item goes in Other until its word is added here)
const ITEM_GROUPS = [
  ['smoke', '🚬 Smoking', null],
  ['hot', '☕ Tea & coffee', ['coffee', 'tea', 'nescaf', 'fayma', 'domingo']],
  ['drink', '🥤 Drinks', ['juice', '7 up', '7up', 'kokteel', 'cocktail', 'cola', 'pepsi', 'water', 'drink']],
  ['snack', '🍪 Snacks', ['rimas', 'halley', 'noodel', 'noodle', 'wefer', 'wafer', 'potato', 'bezzer', 'chips', 'cake']],
];
const itemGroup = it => { if (isSmoke(it)) return 'smoke'; const n = (it.name || '').toLowerCase(); for (const [k, , W] of ITEM_GROUPS) if (W && W.some(w => n.includes(w))) return k; return 'other'; };
const SHOP_NAMES = ['Rida', 'Bilal', 'Hadi', 'Fatima', 'Siham', 'Ghadir', 'Zaynab'];
// the user (1 Jan): profit goal = all the money you put in the shop yourself (it grows when you put more); all profit since the start
function capGoalCard() {
  const sh = SHOP(), own = sum(sh.buys.filter(b => b.acct !== 'shop'), b => toLL(+b.total, b.cur)); if (!own) return '';
  const prof = sum(sh.sales, s => toLL(saleProfit(s), s.cur)), pct = Math.max(0, prof / own), done = prof >= own;
  return `<section class="card" style="margin-bottom:18px"><div class="chead"><div class="ibox">⚖️</div><h3>Profit = my money</h3><span class="pill ${done ? 'pos' : ''}">${Math.floor(pct * 100)}%</span></div>
    <div class="row between"><div class="bigfrac">${fLL(prof)}<span> / ${fLL(own)}</span></div><span class="muted sm">${done ? 'Done 🎉' : fLL(own - prof) + ' left'}</span></div>
    <div class="bar"><i style="width:${Math.min(1, pct) * 100}%;background:${done ? '#7CC743' : '#F5A524'}"></i></div>
    <p class="muted sm" style="margin:8px 0 0">All 🟡 profit since the start (${fUSD(Math.round(prof / rate() * 100) / 100)}) vs the money you put in the shop yourself (${fUSD(Math.round(own / rate() * 100) / 100)}).</p></section>`;
}
// the user (2 Jan): Shop history as the 4th part — split by day, one block for each person's purchase (items bought together)
function shopHistory() {
  const sh = SHOP(), days = {};
  for (const x of sh.sales) (days[x.date] ||= { sales: [], buys: [] }).sales.push(x);
  for (const b of sh.buys) (days[b.date] ||= { sales: [], buys: [] }).buys.push(b);
  const list = Object.keys(days).filter(d => d <= TODAY).sort().reverse().slice(0, 45);
  if (!list.length) return emptyBox('receipt', 'Nothing sold or bought yet');
  const iB = (act, id, kind, icon, t) => `<button class="iconbtn sm ${kind ? 'del' : ''}" data-act="${act}" data-id="${id}"${kind ? ` data-kind="${kind}"` : ''} title="${t}">${ic(icon, 14)}</button>`;
  return list.map(d => {
    const ss = days[d].sales.slice().sort((a, b) => (a.ts || 0) - (b.ts || 0)), blocks = [];
    for (const x of ss) { const L = blocks[blocks.length - 1], w = (x.who || '').trim(); if (L && L.who.toLowerCase() === w.toLowerCase() && (x.oid && L.oid ? x.oid === L.oid : (x.ts || 0) - L.last < 60000)) { L.list.push(x); L.last = x.ts || 0; } else blocks.push({ who: w, list: [x], last: x.ts || 0, oid: x.oid }); }
    blocks.reverse();
    const dayLL = sum(ss, x => toLL(+x.total, x.cur)), dayP = sum(ss, x => toLL(saleProfit(x), x.cur));
    const bl = blocks.map(B => {
      const tot = sum(B.list, x => toLL(+x.total, x.cur) + toLL(+x.tip || 0, x.cur) * 0), later = B.list.some(x => !x.paidOn), me = B.list.some(x => x.cover === 'me');
      const tm = B.list[0].ts ? new Date(B.list[0].ts).toTimeString().slice(0, 5) : '';
      return `<div class="hblock"><div class="row between"><b>${esc(B.who || 'No name')}</b><b>${fLL(tot)}</b></div>
        <div class="muted sm" style="margin:2px 0 6px">${tm ? tm + ' · ' : ''}${me ? 'For me' : later ? '<span class="neg">pay later</span>' : 'paid ✓'}${sum(B.list, x => +x.tip || 0) ? ' · tip ' + fLL(sum(B.list, x => toLL(+x.tip || 0, x.cur))) : ''} · 🟡 ${fLL(sum(B.list, x => toLL(saleProfit(x), x.cur)))}</div>
        ${B.list.map(x => `<div class="hline"><span>${x.qty}× ${esc(shopItem(x.item)?.name || '?')}</span><span class="row gap6"><span class="muted">${native(+x.total, x.cur)}</span>${iB('shop-edit-sale', x.id, '', 'edit', 'Edit')}${iB('shop-del', x.id, 'sale', 'trash', 'Delete')}</span></div>`).join('')}</div>`;
    }).join('');
    const by = days[d].buys.map(b => `<div class="hblock buy"><div class="hline"><span>📦 Bought ${b.qty}× ${esc(shopItem(b.item)?.name || '?')} <span class="muted sm">· ${b.acct === 'shop' ? '🟢 shop money' : b.acct === 'none' ? 'paid before' : 'my money'}</span></span><span class="row gap6"><b class="neg">-${native(+b.total, b.cur)}</b>${iB('shop-del', b.id, 'buy', 'trash', 'Delete')}</span></div></div>`).join('');
    return `<section class="card hday"><div class="chead"><div class="ibox">${ic('calendar')}</div><h3>${d === TODAY ? 'Today · ' : ''}${fmtDay(d)}</h3><span class="pill">${blocks.length} ${blocks.length === 1 ? 'sale' : 'sales'} · ${fLL(dayLL)}</span></div>
      ${ss.length ? `<div class="muted sm" style="margin:-4px 0 8px">🟡 profit ${fLL(dayP)}</div>` : ''}${bl}${by}</section>`;
  }).join('') + `<style>.hday{margin-bottom:14px}.hblock{border:1px solid var(--line);border-radius:14px;padding:10px 12px;margin-top:8px;background:var(--soft)}.hblock.buy{background:#fff}.hline{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:14px;padding:2px 0}.hline .iconbtn{width:28px;height:28px}</style>`;
}
// the user (1 Jan): the Shop in 3 parts (2 Jan: 4 with History)
function shopTabs(owes) {   // the user (2 Jan): the same look as the site menu (Home · Payments · Shop · My month), no numbers
  const t = UI.shopTab || 'main';
  const T = [['main', 'cash', 'Shop'], ['owes', 'hand', 'Family owes'], ['items', 'bag', 'My items'], ['hist', 'history', 'History']];
  return `<style>.shoptabs{display:flex;gap:4px;background:#fff;border-radius:999px;padding:4px;box-shadow:0 0 0 1px rgba(0,0,0,.05);margin:0 0 18px;width:max-content;max-width:100%}.shoptab{display:inline-flex;align-items:center;gap:7px;padding:10px 20px;border-radius:999px;border:0;background:transparent;color:var(--muted);font:inherit;font-weight:500;cursor:pointer;transition:background .15s,color .15s}.shoptab:hover{color:var(--ink)}.shoptab.on{background:var(--lime);color:var(--lime-ink);font-weight:600}@media (max-width:820px){.shoptabs{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;width:auto;border-radius:20px;padding:5px;gap:2px}.shoptab{flex-direction:column;gap:3px;padding:7px 0 6px;font-size:11.5px;font-weight:600;border-radius:15px;min-width:0}.shoptab .tl{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}}</style><div class="shoptabs">${T.map(([k, i, l]) => `<button class="shoptab ${t === k ? 'on' : ''}" data-act="shop-tab" data-v="${k}"><span class="ti">${ic(i, 19)}</span><span class="tl">${l}</span></button>`).join('')}</div>`;
}
function pageShop() {
  const sh = SHOP(), owes = shopOwes(), tab = UI.shopTab || 'main';
  const soldLL = sum(sh.sales, s => toLL(+s.total, s.cur));
  const profitLL = sum(sh.sales, s => toLL(saleProfit(s), s.cur));
  const stockLL = sum(sh.items, it => toLL(Math.max(0, shopStock(it.id)) * +it.cost, it.cur));
  // the two sides: money to buy again (from paid sales, less what you spent on new stock) and profit (paid sales)
  const paid = sh.sales; // every sale counts at once, paid or not
  const keepLL = shopKeepLL();
  const lowItems = sh.items.filter(it => shopStock(it.id) <= lowOf(it));
  const SPd = shopPer(), inP = d => d >= SPd.ps && d <= SPd.pe;
  const profitP = sum(paid.filter(s => inP(s.date)), s => toLL(saleProfit(s), s.cur));
  const owesLL = sum(owes, o => o.ll);
  const monthSales = sh.sales.filter(s => s.date.slice(0, 7) === YM);
  const itemRowsOf = L => L.map(it => {
    const st = shopStock(it.id), sold = sum(sh.sales.filter(s => s.item === it.id), s => +s.qty);
    const low = st <= lowOf(it), need = toLL(boxCostOf(it), it.cur);
    const lowTxt = low ? `<br><b class="neg">⚠ ${st > 0 ? 'Only ' + st + ' left' : 'None left'} — buy a new ${isBox(it) ? 'box' : 'one'}</b> · ${keepLL >= need ? `<b class="pos">🟢 enough ✓</b>` : `🟢 ${fLL(Math.max(0, keepLL))} of ${fLL(need)}`}` : '';
    return `<div class="ci shopit ${low ? 'late' : ''}">
      <div class="ibox" style="color:#F76B15">${ic('bag')}</div>
      <div class="t"><b>${esc(it.name)}${it.forWho ? ` <span class="forwho">for ${esc(it.forWho)}</span>` : ''}</b><span>${st > 0 ? st + ' left' : 'None left'} · sold ${sold}${lowTxt}<br>${isBox(it) ? `box of ${it.perBox}: ${native(+it.boxPrice, it.cur)} → ${native(r2(+it.cost), it.cur)} each` : `buy ${native(+it.cost, it.cur)}`} · sell ${native(+it.price, it.cur)}<br>Each sold: keep <b>${native(keepOf(it), it.cur)}</b> · <b class="pos">+${native(r2(+it.price - keepOf(it)), it.cur)} profit</b>${+it.dealQty > 1 ? `<br>Offer ${it.dealQty} for ${native(+it.dealPrice, it.cur)}: keep ${native(keepOf(it) * it.dealQty, it.cur)} · +${native(r2(+it.dealPrice - keepOf(it) * it.dealQty), it.cur)} profit` : ''}</span></div>
      <div class="itbtns"><button class="btn sm" data-act="shop-buy" data-id="${it.id}">${ic('plus', 14)} Bought more</button>
      <button class="iconbtn sm" data-act="shop-edit" data-id="${it.id}" title="Edit">${ic('edit', 15)}</button></div>
    </div>`;
  }).join('');
  // the user (2 Jan): My items in two groups — smoking and the rest
  const GT = Object.fromEntries([...ITEM_GROUPS, ['other', '🧺 Other']].map(([k, t]) => [k, t]));   // the user (2 Jan): order Smoking, Snacks, Drinks, Tea & coffee, Other
  const itemRows = ['smoke', 'snack', 'drink', 'hot', 'other'].map(k => [sh.items.filter(it => itemGroup(it) === k), GT[k]]).filter(([L]) => L.length).map(([L, t]) => `<div class="itgroup"><div class="row between" style="margin:14px 2px 8px"><b style="font-size:15px">${t}</b><span class="pill">${L.length} items</span></div><div class="items">${itemRowsOf(L)}</div></div>`).join('');
  const owesRows = owes.map(o => `<div class="ci">   <!-- the user (2 Jan): no red when late -->
      <div class="avatar xs" style="background:#F5A524">${esc(o.who[0].toUpperCase())}</div>
      <div class="t"><b>${esc(o.who)} <small class="muted">· ${o.days === 0 ? 'today' : o.days === 1 ? '1 day' : o.days + ' days'}</small></b><span>${o.list.map(s => `${s.qty}× ${esc(shopItem(s.item)?.name || '?')} (${native(+s.total, s.cur)})`).join(', ')}</span></div>
      <div class="amt">${fLL(o.ll)}${o.paidPart ? `<small class="muted" style="display:block;font-weight:500">paid ${fLL(o.paidPart)}</small>` : ''}</div>
      <button class="btn lime sm" data-act="shop-paid-ok" data-to="cash" data-who="${esc(o.who)}">${ic('check', 14)} Got paid</button>
    </div>`).join('');
  const hist = [
    ...sh.sales.map(s => ({ k: 'sale', d: s.date, ts: s.ts || 0, x: s })),
    ...sh.buys.map(b => ({ k: 'buy', d: b.date, ts: b.ts || 0, x: b })),
  ].sort((a, b) => b.d.localeCompare(a.d) || b.ts - a.ts).slice(0, 60);
  const histRows = hist.map(({ k, x }) => {
    const name = esc(shopItem(x.item)?.name || '?');
    const sub = k === 'sale'
      ? `${fmtDay(x.date)} · ${esc(x.who)} · ${x.paidOn ? 'paid' : 'not paid yet'} · keep ${native(saleKeep(x) * x.qty, x.cur)} · profit ${native(saleProfit(x), x.cur)}`
      : `${fmtDay(x.date)} · ${x.acct === 'none' ? 'paid before' : x.acct === 'shop' ? 'from 🟢 shop money' : 'from ' + (x.acct === 'whish' ? 'Whish' : 'Cash')}`;
    return `<div class="tx"><div class="ibox" style="color:${k === 'sale' ? '#7CC743' : '#F76B15'}">${ic(k === 'sale' ? 'bag' : 'plus')}</div>
      <div class="t"><div>${k === 'sale' ? 'Sold' : 'Bought'} ${x.qty}× ${name}</div><div>${sub}</div></div>
      <div class="amt ${k === 'sale' ? 'pos' : 'neg'}">${k === 'sale' ? '+' : '-'}${native(+x.total, x.cur)}</div>
      ${k === 'sale' ? `<button class="iconbtn sm" data-act="shop-edit-sale" data-id="${x.id}" title="Edit">${ic('edit', 15)}</button>` : ''}<button class="iconbtn sm del" data-act="shop-del" data-kind="${k}" data-id="${x.id}" title="Delete">${ic('trash', 15)}</button></div>`;
  }).join('');
  return `<div class="page-head"><div><h2>My Shop</h2><p>Your room market: what you have, what you sold, and who in the family still owes you.</p></div>
    <div class="row gap6"><a class="btn" href="#shopdays">${ic('calendar', 16)} Daily history</a><button class="btn dark" data-act="shop-new">${ic('plus', 16)} New item</button></div></div>
  ${shopTabs(owes)}${tab !== 'main' ? '' : `
  ${lowItems.length ? `<div class="ci late" style="margin-bottom:14px"><div class="ibox" style="color:var(--red)">${ic('bag')}</div><div class="t"><b>Buy soon</b><span>${lowItems.map(it => `${esc(it.name)}: ${Math.max(0, shopStock(it.id))} left`).join(' · ')}</span></div></div>` : ''}
  <section class="card span3" style="margin-bottom:18px">
    <div class="stats shopstats">
      <div class="side keep"><span class="muted sm">🟢 Money to buy stock again</span><b>${fLL(keepLL)}</b></div>
      <div class="side prof"><span class="muted sm">🟡 Profit today</span><b class="pos">${fLL(sum(SHOP().sales.filter(x => x.date === TODAY), x => toLL(saleProfit(x), x.cur)))}</b></div>
    </div>
  </section>
  ${drawerCard()}
  ${shopGoalCard()}
  <section class="card"><div class="chead"><div class="ibox">${ic('bag')}</div><h3>Sell</h3></div>${shopSellForm()}</section>`}
  ${tab !== 'owes' ? '' : `<section class="card owed"><div class="chead"><div class="ibox" style="color:#F5A524">${ic('hand')}</div><h3>Family owes me</h3>${owes.length ? `<span class="pill">${fLL(owesLL)}</span>` : ''}</div>
    ${(() => { const L = S.settings.lastPaid; return L && L.date === TODAY ? `<div class="row between sm" style="margin:0 0 12px;padding:10px 12px;border-radius:12px;background:var(--soft)"><span>✓ <b>${esc(L.who)}</b> paid ${fLL(L.amount)} → ${L.to === 'whish' ? 'Whish' : 'Cash'}</span><button class="btn sm" data-act="shop-paid-undo">Undo</button></div>` : ''; })()}
    ${owes.length ? `<div class="items">${owesRows}</div>` : emptyBox('hand', 'Nobody owes you for the shop.')}</section>`}
  ${tab !== 'items' ? '' : `<section class="card owed"><div class="chead"><div class="ibox" style="color:#F76B15">${ic('bag')}</div><h3>My items</h3><button class="iconbtn sm" data-act="shop-new" title="New item">${ic('plus', 15)}</button></div>
    ${sh.items.length ? itemRows : emptyBox('bag', 'No items yet.')}</section>`}
  ${tab !== 'hist' ? '' : shopHistory()}`;
}


/* ---------- Weeks ---------- */
/* ---------- My month (the user, 31 Dec) ----------
   Shop only: 🟡 profit, 📦 pieces, 💵 sales. Bar chart: year → month (weeks of 7 days + extra days) → week (7 days). Data starts 18 Dec 2026. */
const MM_FROM = '2026-12-18';
const DAYS_FULL = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const mmSales = (a, b) => (S.shop?.sales || []).filter(x => x.date >= a && x.date <= b && x.date >= MM_FROM && x.date <= TODAY && x.cover !== 'me');
function mmStat(a, b) {
  const ss = mmSales(a, b), by = {};
  for (const x of ss) { const k = x.item, r = (by[k] ||= { name: shopItem(k)?.name || '?', n: 0, ll: 0 }); r.n += +x.qty; r.ll += toLL(+x.total, x.cur); }
  return { profit: sum(ss, x => toLL(saleProfit(x), x.cur)), n: sum(ss, x => +x.qty), ll: sum(ss, x => toLL(+x.total, x.cur)), best: Object.values(by).sort((p, q) => q.n - p.n || q.ll - p.ll).slice(0, 3) };
}
const mmStart = ym => ym === '2026-12' ? MM_FROM : ym + '-01';
function mmWeeks(ym) {   // 7-day weeks inside the month; the days after 28 are "extra"
  const a = mmStart(ym), end = monthEnd(ym, 0), out = [];
  for (let d = a, i = 1; d <= end; i++) { const e = addDays(d, 6) > end ? end : addDays(d, 6); out.push({ a: d, b: e, extra: daysBetween(d, e) < 6, label: daysBetween(d, e) < 6 ? (daysBetween(d, e) + 1) + ' days' : 'Week ' + i }); d = addDays(e, 1); }
  return out;
}
// the user (1 Jan): shop profit goal $50 a month, split over the days of that month
const MM_GOAL_USD = 50;
const mmDayGoal = d => MM_GOAL_USD * rate() / toDate(monthEnd(d.slice(0, 7), 0)).getDate();
const mmGoal = (a, b) => { let g = 0; for (let d = a < MM_FROM ? MM_FROM : a; d <= b; d = addDays(d, 1)) g += mmDayGoal(d); return g; };   // no goal before the shop started (18 Dec)
// the user (31 Dec): My month can switch between L.L and dollars
const mmUSD = () => UI.mm.cur === 'usd';
const mmMoney = ll => mmUSD() ? fUSD(ll / rate()) : fLL(ll);
const mmShortUSD = v => { const a = Math.abs(v); return '$' + (a >= 1e3 ? (v / 1e3).toFixed(a >= 1e4 ? 0 : 1).replace(/\.0$/, '') + 'k' : a >= 10 ? String(Math.round(v)) : (Math.round(v * 10) / 10).toString()); };
const mmShort = v => { const a = Math.abs(v); return a >= 1e6 ? (v / 1e6).toFixed(a >= 1e7 ? 0 : 1).replace(/\.0$/, '') + 'M' : a >= 1e3 ? Math.round(v / 1e3) + 'k' : String(Math.round(v)); };
function mmChart() {
  const U = UI.mm, M = U.metric, val = st => M === 'n' ? st.n : (M === 'profit' ? st.profit : st.ll) / (mmUSD() ? rate() : 1);
  const curY = +TODAY.slice(0, 4), year = U.year || curY;
  let bars = [], title, back = '';
  if (U.week) {
    const w = U.week; title = `${fmtDM(w.a)} – ${fmtDM(w.b)}`; back = 'week';
    for (let d = w.a; d <= w.b; d = addDays(d, 1)) bars.push({ a: d, b: d, v: val(mmStat(d, d)), top: DAYS_FULL[toDate(d).getDay()], bot: String(toDate(d).getDate()), future: d > TODAY, today: d === TODAY });
  } else if (U.month) {
    const ym = U.month; title = MONTHS_FULL[+ym.slice(5) - 1] + ' ' + ym.slice(0, 4); back = 'month';
    bars = mmWeeks(ym).map(w => ({ a: w.a, b: w.b, v: val(mmStat(w.a, w.b)), top: w.label, bot: `${toDate(w.a).getDate()}–${toDate(w.b).getDate()}`, extra: w.extra, future: w.a > TODAY, today: w.a <= TODAY && TODAY <= w.b, act: `data-act="mm-week" data-a="${w.a}" data-b="${w.b}"` }));
  } else {
    title = String(year);
    for (let m = 1; m <= 12; m++) {
      const ym = year + '-' + String(m).padStart(2, '0');
      bars.push({ a: mmStart(ym), b: monthEnd(ym, 0), v: val(mmStat(mmStart(ym), monthEnd(ym, 0))), top: MONTHS[m - 1], bot: '', future: mmStart(ym) > TODAY, today: TODAY.slice(0, 7) === ym, act: `data-act="mm-month" data-v="${ym}"` });
    }
  }
  const showG = M === 'profit', cv = ll => ll / (mmUSD() ? rate() : 1);
  bars.forEach(b => { b.g = showG ? cv(mmGoal(b.a, b.b)) : 0; b.hit = showG && b.g > 0 && b.v >= b.g - 1e-9; });
  const raw = Math.max(1, ...bars.map(b => Math.max(b.v, b.g))), p10 = Math.pow(10, Math.floor(Math.log10(raw))), max = [1, 2, 4, 8, 10].map(k => k * p10).find(k => k >= raw) || raw, fmt = v => M === 'n' ? String(v) : mmUSD() ? mmShortUSD(v) : mmShort(v);
  const ticks = [4, 3, 2, 1, 0].map(i => max * i / 4);
  const head = U.week || U.month ? `<h3 style="margin:0">${title}</h3><button class="btn sm ghost" data-act="mm-back" data-v="${back}">‹ Back</button>`
    : `<div class="row gap6" style="align-items:center"><button class="iconbtn sm" data-act="mm-year" data-v="${year - 1}" ${year - 1 < 2026 ? 'disabled' : ''} aria-label="Year before">◀</button><h3 style="margin:0">${title}</h3><button class="iconbtn sm" data-act="mm-year" data-v="${year + 1}" ${year + 1 > curY + 1 ? 'disabled' : ''} aria-label="Next year">▶</button></div>`;
  return `<section class="card span3 mmchart">
    <div class="row between">${head}</div>
    <div class="row between mt8 mmsw" style="flex-wrap:wrap;gap:8px"><div class="seg">${[['profit', '🟡 Profit'], ['n', '📦 Pieces'], ['ll', '💵 Sales']].map(([k, l]) => `<button data-act="mm-metric" data-v="${k}" class="${M === k ? 'on' : ''}">${l}</button>`).join('')}</div><div class="seg mmcur"><button data-act="mm-cur" data-v="ll" class="${mmUSD() ? '' : 'on'}">L.L</button><button data-act="mm-cur" data-v="usd" class="${mmUSD() ? 'on' : ''}">$ Dollar</button></div></div>
    <div class="mmh">
      <div class="mmaxis">${ticks.map(t => `<span>${fmt(M === 'n' ? Math.round(t) : t)}</span>`).join('')}</div>
      <div class="mmplot">${ticks.map((t, i) => `<i class="mmgrid" style="bottom:${(4 - i) * 25}%"></i>`).join('')}
        <div class="mmbars">${bars.map(b => `<${b.act ? 'button' : 'div'} class="mmbar${b.extra ? ' extra' : ''}${b.future ? ' future' : ''}${b.today ? ' now' : ''}" ${b.act || ''} title="${b.top} ${b.bot}: ${fmt(b.v)}"><i style="height:${b.future ? 0 : Math.min(100, b.v / max * 100)}%">${!b.future && b.v > 0 ? `<em class="mmval${b.hit ? ' hit' : ''}">${b.hit ? '✓ ' : ''}${fmt(b.v)}</em>` : ''}</i>${showG && b.g > 0 ? `<s class="mmgoal${b.hit ? ' hit' : ''}" style="bottom:${Math.min(100, b.g / max * 100)}%"></s>` : ''}</${b.act ? 'button' : 'div'}>`).join('')}</div>
      </div>
      <div></div>
      <div class="mmlabels">${bars.map(b => `<span class="${b.today ? 'now' : ''}" style="${b.extra ? 'flex:.43' : ''}"><b>${b.top}</b>${b.bot ? `<small>${b.bot}</small>` : ''}</span>`).join('')}</div>
    </div>
    ${showG ? `<div class="mmlegend"><s></s> 🎯 Goal: <b>${mmUSD() ? fUSD(MM_GOAL_USD) : fLL(MM_GOAL_USD * rate())}</b> a month · <b>${mmMoney(mmDayGoal(TODAY))}</b> a day</div>` : ''}
    <p class="muted sm" style="margin:8px 0 0">${U.week ? '' : U.month ? 'Tap a week to see its days.' : 'Tap a month to see its weeks.'}</p>
  </section>`;
}
function mmCard(ym) {   // the user (31 Dec): one full-width rectangle, data in one clear line
  const a = mmStart(ym), b = monthEnd(ym, 0), st = mmStat(a, b), now = TODAY >= a && TODAY <= b;
  return `<section class="card span3 mmcard${now ? ' mmnow' : ''}">
    <div class="row between"><h3 style="margin:0">${MONTHS_FULL[+ym.slice(5) - 1]} ${ym.slice(0, 4)}</h3><span class="pill">${fmtDM(a)} – ${fmtDM(b)}</span></div>
    <div class="mmrow">
      <div class="mmcell"><div class="lbl">🟡 Shop profit</div><b class="pos">${mmMoney(st.profit)}</b></div>
      <div class="mmcell"><div class="lbl">📦 Pieces sold</div><b>${st.n}</b></div>
      <div class="mmcell"><div class="lbl">💵 Total sales</div><b>${mmMoney(st.ll)}</b></div>
      <div class="mmcell mmbest"><div class="lbl">🏆 Best sellers</div>${st.best.length ? st.best.map((x, i) => `<div class="sm">${['🥇', '🥈', '🥉'][i]} <b>${esc(x.name)}</b> <span class="muted">· ${x.n} sold</span></div>`).join('') : '<div class="muted sm">No sales yet</div>'}</div>
    </div>
    ${mmGoalRow(a, b, st, now)}
  </section>`;
}
function mmGoalRow(a, b, st, now) {   // the user (1 Jan): goal of the month + goal of today
  const g = mmGoal(a, b), pct = Math.round(st.profit / g * 100), td = now ? mmStat(TODAY, TODAY).profit : 0, tg = mmDayGoal(TODAY);
  return `<div class="mmgoalrow">
      <div class="mmgl"><span>🎯 Month goal</span><b>${mmMoney(st.profit)} <span class="muted">of ${mmMoney(g)}</span></b></div>
      <div class="mmprog"><i style="width:${Math.min(100, pct)}%" class="${pct >= 100 ? 'hit' : ''}"></i></div><b class="mmpct${pct >= 100 ? ' hit' : ''}">${pct >= 100 ? '✓ ' : ''}${pct}%</b>
      ${now ? `<div class="mmgl mmtoday"><span>📅 Today</span><b class="${td >= tg ? 'pos' : ''}">${mmMoney(td)} <span class="muted">of ${mmMoney(tg)}</span>${td >= tg ? ' ✓' : ''}</b></div>` : ''}
    </div>`;
}
function pageMyMonth() {
  const months = []; for (let ym = '2026-12'; ym <= TODAY.slice(0, 7); ym = monthEnd(ym, 1).slice(0, 7)) months.unshift(ym);
  return `<style>
    /* the user (31 Dec): modern chart in the site's own lime + green colors */
    .mmchart{background:var(--card)}
    .mmchart h3{color:var(--ink)}
    .mmchart .iconbtn{background:var(--soft);color:var(--dark);border:1px solid var(--line)}
    .mmchart .iconbtn:disabled{opacity:.35}
    .mmchart .seg{background:var(--soft)}
    .mmchart .seg button.on{background:var(--lime);color:var(--lime-ink);font-weight:600;box-shadow:none}
    .mmchart .btn.ghost{color:var(--lime-ink);border-color:var(--line);background:var(--soft)}
    .mmh{display:grid;grid-template-columns:auto 1fr;column-gap:8px;margin-top:16px}
    .mmaxis{display:flex;flex-direction:column;justify-content:space-between;height:220px;text-align:right;font-size:10px;font-weight:600;color:var(--muted);margin-top:16px;margin-bottom:-6px}
    .mmplot{position:relative;height:220px;margin-top:22px;border-bottom:2px solid var(--line)}
    .mmgrid{position:absolute;left:0;right:0;border-top:1px dashed var(--line)}
    .mmbars{position:absolute;inset:0 4px;display:flex;align-items:flex-end;gap:6px}
    .mmbar{flex:1;min-width:0;height:100%;display:flex;align-items:flex-end;background:none;border:0;padding:0;font:inherit;cursor:default}
    button.mmbar{cursor:pointer}
    .mmbar i{display:block;width:100%;background:linear-gradient(180deg,var(--lime) 0%,#8fd44f 100%);border-radius:8px 8px 3px 3px;box-shadow:0 4px 12px rgba(31,74,23,.12);transition:transform .15s,filter .15s}
    button.mmbar:hover i{filter:brightness(1.08);transform:translateY(-2px)}
    .mmbar.extra{flex:.43}.mmbar.extra i{background:var(--lime-2);box-shadow:none}
    .mmbar.now i{background:linear-gradient(180deg,#3f7a2a 0%,var(--dark) 100%);box-shadow:0 6px 16px rgba(31,74,23,.28)}
    .mmbar.future{opacity:.35}
    .mmbar i{position:relative}
    .mmval{position:absolute;left:50%;bottom:100%;transform:translateX(-50%);margin-bottom:4px;font-style:normal;font-size:11px;font-weight:700;color:var(--lime-ink);background:#fff;border:1px solid var(--line);border-radius:8px;padding:1px 6px;white-space:nowrap;box-shadow:0 1px 3px rgba(0,0,0,.08)}
    @media (max-width:640px){.mmval{font-size:9px;padding:0 3px}}
    .mmbar{position:relative}.mmgoal{position:absolute;left:-2px;right:-2px;height:0;border-top:2px dashed #f76b15;pointer-events:none;z-index:2}.mmgoal.hit{border-top-color:var(--dark)}
    .mmval.hit{background:var(--lime);border-color:var(--lime)}
    .mmlegend{margin-top:10px;font-size:12px;color:var(--muted);display:flex;align-items:center;gap:6px;flex-wrap:wrap}.mmlegend s{display:inline-block;width:18px;border-top:2px dashed #f76b15}.mmlegend b{color:var(--ink)}
    .mmgoalrow{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:8px 12px;margin-top:12px;padding:12px 14px;border:1px solid rgba(128,128,128,.22);border-radius:12px}
    .mmgl{display:flex;flex-direction:column;gap:2px;font-size:12px;color:var(--muted)}.mmgl b{font-size:14px;color:var(--ink)}
    .mmprog{height:12px;background:var(--soft);border-radius:99px;overflow:hidden}.mmprog i{display:block;height:100%;background:#f76b15;border-radius:99px}.mmprog i.hit{background:var(--lime)}
    .mmpct{font-size:15px;color:#f76b15}.mmpct.hit{color:var(--dark)}
    .mmtoday{grid-column:1/-1;flex-direction:row;justify-content:space-between;align-items:center;border-top:1px dashed var(--line);padding-top:8px}
    @media (max-width:640px){.mmgoalrow{grid-template-columns:1fr auto}.mmgoalrow .mmgl:first-child{grid-column:1/-1}}
    /* the user (1 Jan): on the phone the buttons fill the whole width, evenly */
    @media (max-width:640px){.mmchart .mmsw{flex-direction:column;align-items:stretch}.mmchart .mmsw>.seg{display:flex;width:100%}.mmchart .mmsw>.seg button{flex:1;justify-content:center;text-align:center;padding-left:4px;padding-right:4px}
      .mmcell{min-width:0}.mmcell>.lbl{font-size:11px;padding:8px 2px}.mmcell>b{word-break:break-word}}
    .mmlabels{display:flex;gap:6px;padding:0 4px}.mmlabels span{flex:1;min-width:0;text-align:center;font-size:10px;color:var(--muted);line-height:1.25;padding-top:6px;display:flex;flex-direction:column}
    .mmlabels b{font-weight:500}.mmlabels span.now b{font-weight:700;color:var(--dark)}.mmlabels small{font-size:9px;color:var(--muted)}
    .mmrow{display:grid;grid-template-columns:repeat(3,1fr) 1.6fr;margin-top:12px;border:1px solid rgba(128,128,128,.22);border-radius:12px;overflow:hidden}
    .mmcell{padding:0;border-right:1px solid rgba(128,128,128,.22);text-align:center;display:flex;flex-direction:column}.mmcell:last-child{border-right:0}
    .mmcell>.lbl{margin:0;padding:8px 6px;border-bottom:1px solid rgba(128,128,128,.22);background:rgba(128,128,128,.06)}
    .mmcell>b{flex:1;display:flex;align-items:center;justify-content:center;padding:12px 6px;font-size:16px}
    .mmbest>div.sm{padding:4px 8px}.mmbest>div.sm:nth-child(2){padding-top:8px}.mmbest>div.sm:last-child{padding-bottom:8px}.mmbest b{font-size:inherit}
    @media (max-width:640px){.mmrow{grid-template-columns:repeat(3,1fr)}.mmcell:nth-child(3){border-right:0}.mmbest{grid-column:1/-1;border-top:1px solid rgba(128,128,128,.22)}.mmcell>b{font-size:14px;padding:10px 4px}}
    .mmcard.mmnow{outline:2px solid #F5A524}
  </style>
  <div class="page-head"><div><h2>My month</h2><p>Your shop, month by month.</p></div></div>
  <div class="grid3">${mmChart()}${months.map(mmCard).join('')}</div>
  <div style="margin-top:18px">${capGoalCard()}</div>`;
}
function pageWeeks() {
  if (S.settings.hideMoney) return pageMyMonth();
  const t = totals(), first = firstWeek();
  return `<div class="page-head"><div><h2>Weeks</h2><p>Every 2 weeks together, Friday → Thursday (first: 4 – 17 Dec). When they end, choose what to do with the money left.</p></div>${currencySeg()}</div>
  <div class="kpis">
    <section class="card kpi"><div class="lbl">Total balance</div><div class="v">${money(t.total)}</div><div class="muted sm">≈ ${other(t.total)}</div></section>
    <section class="card kpi"><div class="lbl">Saved in Neo</div><div class="v">${fUSD(t.neoUSD)}</div><div class="muted sm">${S.pots.map(p => esc(p.name)).join(' · ')}</div></section>
    <section class="card kpi"><div class="lbl">Whish + Cash</div><div class="v">${money(t.total - t.neoUSD * rate())}</div><div class="muted sm">money for spending</div></section>
  </div>
  ${summaryBlock()}
  ${shopPerCard()}`;
}

function weekRow(w) {
  const ended = w.we < TODAY, d = S.weeks[w.ws];
  let dec;
  if (!ended) dec = `<span class="tag now">In progress</span>`;
  else if (d) {
    const tr = d.tid && S.transfers.find(x => x.id === d.tid);
    dec = `<span class="tag ${d.choice}">${d.choice === 'save' ? (tr ? `Saved ${native(tr.amount, tr.cur)} → ${esc(acctOf(tr.to)?.short || 'Neo')}` : 'Saved') : 'Kept'}</span><button class="link sm" data-act="unweek" data-w="${w.ws}">Change</button>`;
  } else if (w.left > 0) dec = `<button class="btn lime sm" data-act="week" data-w="${w.ws}" data-c="save">${ic('piggy', 15)} Save in Neo</button><button class="btn ghost sm" data-act="week" data-w="${w.ws}" data-c="keep">Keep it</button>`;
  else dec = `<span class="tag">Nothing left</span>`;
  return `<div class="wk">
    <div><b>${fmtDM(w.ws)} – ${fmtDM(w.we)}</b><div class="lbl">${w.ws <= TODAY && TODAY <= w.we ? 'These 2 weeks' : '2 weeks · Fri → Thu'}</div></div>
    <div><div class="lbl">Money in</div><b class="pos">+${money(w.inc)}</b></div>
    <div><div class="lbl">Spent</div><b class="${w.spent ? 'neg' : ''}">${w.spent ? '-' + money(w.spent) : money(0)}</b></div>
    <div><div class="lbl">Given to clients</div><b>${w.lent ? '-' + money(w.lent) : money(0)}</b></div>
    <div><div class="lbl">Left</div><b class="${w.left < 0 ? 'neg' : ''}">${money(w.left)}</b></div>
    <div class="dec">${dec}</div>
  </div>`;
}

/* ---------- Settings ---------- */
function acctSelect(name, value, { withBefore = false, b = null, keys = null } = {}) {
  return `<select name="${name}">${withBefore ? `<option value="before" ${value === 'before' ? 'selected' : ''}>Already given before (don't take from any account)</option>` : ''}
    ${accts().filter(a => !keys || keys.includes(a.key)).map(a => `<option value="${a.key}" ${a.key === value ? 'selected' : ''}>${esc(a.name)}${b ? ' — ' + a.curs.map(c => native(b[`${a.key}:${c}`] || 0, c)).join(' + ') : ''}</option>`).join('')}</select>`;
}
function pageSettings() {
  const s = S.settings, A = s.acct;
  return `<div class="page-head"><div><h2>Settings</h2><p>Your numbers and where your money goes.</p></div></div>
  <div class="set-grid">
    <section class="card">
      <form data-form="settings" autocomplete="off">
        <label class="lbl">Your name</label><input name="name" value="${esc(s.name)}" placeholder="Shown in the greeting">
        <label class="lbl">Dollar rate (L.L for $1)</label><input name="rate" type="number" min="1" step="any" value="${s.rate}" required>
        <div class="two">
          <div><label class="lbl">Daily income (L.L)</label><input name="dailyAmount" type="number" min="0" step="any" value="${dailyHistory().slice(-1)[0]?.amount || 0}"></div>
          <div><label class="lbl">From</label><input name="dailyFrom" type="date" value="${dailyHistory().slice(-1)[0]?.from || TODAY}"></div>
        </div>
        <label class="lbl"><input type="checkbox" name="sunDouble" ${s.sunDouble ? 'checked' : ''} style="width:auto;margin-right:6px">Sunday gets 2 days (Sunday + Monday), Monday gets nothing</label>
        <h4 class="sect">Where money goes</h4>
        <div class="two">
          <div><label class="lbl">Daily income goes to</label>${acctSelect('a_daily', A.daily)}</div>
          <div><label class="lbl">Client payments go to</label>${acctSelect('a_clients', A.clients)}</div>
          <div><label class="lbl">Bilal's loan goes to</label>${acctSelect('a_loan', A.loan)}</div>
          <div><label class="lbl">Money for clients comes from</label>${acctSelect('a_give', A.give)}</div>
          <div><label class="lbl">Spending usually from</label>${acctSelect('a_spend', A.spend, { keys: EVERYDAY })}</div>
          <div><label class="lbl">Extra income usually to</label>${acctSelect('a_income', A.income, { keys: EVERYDAY })}</div>
        </div>
        <h4 class="sect">Money you had at the start</h4>
        <div class="two">
          ${accts().flatMap(a => a.curs.map(c => `<div><label class="lbl">${esc(a.name)} (${c === 'LL' ? 'L.L' : '$'})</label><input name="st_${a.key}:${c}" type="number" step="any" value="${S.start[`${a.key}:${c}`] || 0}"></div>`)).join('')}
        </div>
        <div class="hint">What you had before you started using the site. To correct a balance later, use "Fix a balance" on the Payments page.</div>
        <button class="btn dark wide">Save settings</button>
      </form>
    </section>
    <div class="stack">
      ${cloudCard()}
      <section class="card">
        <div class="chead"><div class="ibox" style="color:var(--red)">${ic('trash')}</div><h3>Start over</h3></div>
        <p class="muted sm" style="margin-top:0">Deletes all clients, payments, spending and savings, and goes back to the start.</p>
        <button class="btn danger sm" data-act="reset">Delete everything</button>
      </section>
    </div>
  </div>`;
}

function pageShopDays() {
  const sh = SHOP(), SPd = shopPer();
  const days = {};
  for (const x of sh.sales) (days[x.date] ||= { sales: [], buys: [] }).sales.push(x);
  for (const b of sh.buys) if (b.acct === 'shop') (days[b.date] ||= { sales: [], buys: [] }).buys.push(b);
  const list = Object.keys(days).sort().reverse();
  const tot = ds => ({ n: sum(ds.sales, x => +x.qty), ll: sum(ds.sales, x => toLL(+x.total, x.cur)), keep: sum(ds.sales, x => toLL(saleKeep(x) * +x.qty, x.cur)), profit: sum(ds.sales, x => toLL(saleProfit(x), x.cur)), later: sum(ds.sales.filter(x => !x.paidOn), x => toLL(+x.total, x.cur)), bought: sum(ds.buys, b => toLL(+b.total, b.cur)) });
  const inP = list.filter(d => d >= SPd.ps && d <= SPd.pe), pT = inP.map(d => tot(days[d]));
  const pProfit = sum(pT, t => t.profit), pDays = Math.max(1, daysBetween(SPd.ps, TODAY < SPd.pe ? TODAY : SPd.pe) + 1);
  const bestDay = list.map(d => ({ d, t: tot(days[d]) })).sort((a, b) => b.t.profit - a.t.profit)[0];
  const t0 = days[TODAY] ? tot(days[TODAY]) : null;
  const tAll = tot({ sales: sh.sales, buys: sh.buys.filter(b => b.acct === 'shop') }), nPeople = shopBuyers().length;
  const cards = list.map(d => {
    const ds = days[d], t = tot(ds);
    const rows = [...ds.sales.sort((a, b) => (b.ts || 0) - (a.ts || 0)).map(x => `<div class="tx"><div class="ibox" style="color:#7CC743">${ic('bag')}</div>
        <div class="t"><div>${x.qty}× ${esc(shopItem(x.item)?.name || '?')} · ${esc(x.who)}</div><div>${x.paidOn ? 'paid' : '<span class="neg">pay later</span>'}${+x.tip ? ' · tip ' + native(+x.tip, x.cur) : ''} · keep ${native(saleKeep(x) * x.qty, x.cur)} · profit ${native(saleProfit(x), x.cur)}</div></div>
        <div class="amt pos">+${native(+x.total, x.cur)}</div><button class="iconbtn sm" data-act="shop-edit-sale" data-id="${x.id}" title="Edit">${ic('edit', 15)}</button><button class="iconbtn sm del" data-act="shop-del" data-kind="sale" data-id="${x.id}" title="Delete">${ic('trash', 15)}</button></div>`),
      ...ds.buys.map(b => `<div class="tx"><div class="ibox" style="color:#F76B15">${ic('plus')}</div>
        <div class="t"><div>Bought ${b.qty}× ${esc(shopItem(b.item)?.name || '?')}</div><div>from 🟢 money to buy stock again</div></div>
        <div class="amt neg">-${native(+b.total, b.cur)}</div><button class="iconbtn sm del" data-act="shop-del" data-kind="buy" data-id="${b.id}" title="Delete">${ic('trash', 15)}</button></div>`)].join('');
    // the user (22 Dec): see how much every person paid me that day
    const ppl = {};
    for (const x of ds.sales) { const p = (ppl[(x.who || '').trim() || 'No name'] ||= { ll: 0, paid: 0, later: 0, n: 0, what: {} }), v = toLL(+x.total, x.cur); p.ll += v; p.n += +x.qty; if (x.paidOn) p.paid += v; else p.later += v; const nm = shopItem(x.item)?.name || '?'; p.what[nm] = (p.what[nm] || 0) + +x.qty; }
    const people = Object.entries(ppl).sort((x, y) => y[1].ll - x[1].ll).map(([who, p]) => `<div class="prow">
        <div class="t"><b>${esc(who)}</b><span>${Object.entries(p.what).map(([nm, q]) => q + '× ' + esc(nm)).join(', ')}</span></div>
        <div class="pamt"><b>${fLL(p.ll)}</b><span>${p.later ? (p.paid ? `paid ${fLL(p.paid)} · <span class="neg">owes ${fLL(p.later)}</span>` : '<span class="neg">pay later</span>') : 'paid'}</span></div>
      </div>`).join('');
    return `<section class="card" style="margin-bottom:14px">
      <div class="chead"><div class="ibox">${ic('calendar')}</div><h3>${d === TODAY ? 'Today · ' : ''}${fmtDay(d)}</h3>${splitOn() && d >= S.settings.splitFrom ? (splitDone(d) ? `<button class="pill pos" data-act="split-undo" data-d="${d}" title="Tap to undo">✓ Split</button>` : '<span class="pill neg">Not split</span>') : ''}<span class="pill">${t.n} sold</span></div>
      <div class="stats shopstats" style="margin-bottom:10px">
        <div><span class="muted sm">Sold for</span><b>${fLL(t.ll)}</b></div>
        <div class="side keep"><span class="muted sm">🟢 To buy stock</span><b>${fLL(t.keep)}</b></div>
        <div class="side prof"><span class="muted sm">🟡 Profit</span><b class="pos">${fLL(t.profit)}</b></div>
        <div><span class="muted sm">Pay later</span><b>${fLL(t.later)}</b></div>
      </div>${people ? `<div class="people"><div class="carthead">Who bought · ${Object.keys(ppl).length} ${Object.keys(ppl).length === 1 ? 'person' : 'people'}</div>${people}</div>` : ''}${rows}</section>`;
  }).join('');
  return `<div class="page-head"><div><h2>Shop · Daily history</h2><p>Every day: what you sold, the money to buy stock again, and your profit.</p></div>
    <div class="row gap6"><a class="btn" href="#shop">← Back to Shop</a></div></div>
  <section class="card span3" style="margin-bottom:18px">
    <div class="stats shopstats">
      <div class="side prof"><span class="muted sm">🟡 Profit today</span><b class="pos">${fLL(t0 ? t0.profit : 0)}</b></div>
      <div class="side prof"><span class="muted sm">🟡 Profit ${fmtDM(SPd.ps)} – ${fmtDM(SPd.pe)}</span><b class="pos">${fLL(pProfit)}</b></div>
      <div><span class="muted sm">Average profit a day</span><b>${fLL(Math.round(pProfit / pDays / 1000) * 1000)}</b></div>
      <div><span class="muted sm">Best day</span><b>${bestDay ? fmtDM(bestDay.d) + ' · ' + fLL(bestDay.t.profit) : '—'}</b></div>
    </div>
  </section>
  <section class="card span3" style="margin-bottom:18px">
    <div class="chead"><div class="ibox">${ic('receipt')}</div><h3>Total of all days</h3><span class="pill">${list.length} ${list.length === 1 ? 'day' : 'days'} · ${tAll.n} sold · ${nPeople} ${nPeople === 1 ? 'person' : 'people'}</span></div>
    <div class="stats shopstats">
      <div><span class="muted sm">Sold for</span><b>${fLL(tAll.ll)}</b></div>
      <div class="side keep"><span class="muted sm">🟢 To buy stock</span><b>${fLL(tAll.keep)}</b></div>
      <div class="side prof"><span class="muted sm">🟡 Profit</span><b class="pos">${fLL(tAll.profit)}</b></div>
      <div><span class="muted sm">Still not paid</span><b class="${tAll.later ? 'neg' : ''}">${fLL(tAll.later)}</b></div>
    </div>
  </section>
  <div class="spend-grid">
    <section class="card sticky"><div class="chead"><div class="ibox" style="color:#F76B15">🏆</div><h3>Best sellers ${fmtDM(SPd.ps)} – ${fmtDM(SPd.pe)}</h3></div>
      ${(() => { const b = shopBest(SPd.ps, SPd.pe); return b.length ? bestRows(b) : emptyBox('bag', 'Nothing sold in this period yet'); })()}</section>
    <div>${cards || emptyBox('calendar', 'No sales yet')}</div>
  </div>`;
}

let SUMOFF = 0;   // 0 = these 4 weeks, 1 = the 4 weeks before, ...
function summaryBlock() {
  // the user (22 Dec): the summary is every 4 weeks (Neo saving stays every 2 weeks); 4-week blocks from the same Friday as the savings
  const len = 28, anchor = weekStart(S.settings.saveStart || '2026-11-20');
  const curPs = addDays(anchor, len * Math.floor(daysBetween(anchor, TODAY) / len));
  const per = off => { const ps = addDays(curPs, -len * off); return { ps, pe: addDays(ps, len - 1) }; };
  const P = per(SUMOFF), Q = per(SUMOFF + 1);
  const calc = ({ ps, pe }) => {
    const ev = events().filter(e => e.date >= ps && e.date <= pe && e.date <= TODAY);
    const ll = e => toLL(+e.amount, e.cur);
    const inc = [
      ['Daily income', sum(ev.filter(e => e.type === 'daily'), ll), '#1F4A17'],
      ['Clients', sum(ev.filter(e => e.type === 'client'), ll), '#5B8DEF'],
      ['Shop profit', sum(ev.filter(e => e.type === 'shopprofit'), ll) + sum(ev.filter(e => e.type === 'shopsale'), e => +e.profit || 0), '#F5A524'],
      ['Loans', sum(ev.filter(e => e.type === 'loan'), ll), '#F76B15'],
      ['Other income', sum(ev.filter(e => e.type === 'income'), ll), '#A970FF'],
      ['Mama', sum(ev.filter(e => e.type === 'mama'), ll), '#E5579A'],
      ['Paid back to you', sum(ev.filter(e => e.type === 'oweback'), ll), '#2BB5A0'],
    ].filter(r => r[1] > 0);
    const cats = CATS.map(c => [c.label, sum(ev.filter(e => e.type === 'spend' && (e.cat || 'other') === c.id), ll), c.color]).filter(r => r[1] > 0).sort((a, b) => b[1] - a[1]);
    const other = [['Paid for someone', sum(ev.filter(e => e.type === 'owe'), ll), '#F5A524'], ['New shop items', sum(ev.filter(e => e.type === 'shopbuy'), ll), '#F76B15']].filter(r => r[1] > 0);
    const neo = sum(ev.filter(e => e.type === 'transfer' && String(e.to || '').startsWith('neo.')), e => e.cur === 'USD' ? +e.amount : +e.amount / rate());
    const whish = (S.exchanges || []).filter(x => x.plan === 'whish' && !x.before && x.date >= ps && x.date <= pe && x.date <= TODAY);
    const sales = SHOP().sales.filter(x => x.date >= ps && x.date <= pe);
    const shop = { n: sum(sales, x => +x.qty), ll: sum(sales, x => toLL(+x.total, x.cur)), profit: sum(sales, x => toLL(saleProfit(x), x.cur)) };
    const tin = sum(inc, r => r[1]), tout = sum(cats, r => r[1]) + sum(other, r => r[1]);
    return { inc, cats, other, neo, whish, shop, tin, tout, spent: sum(cats, r => r[1]) };
  };
  const a = calc(P), b = calc(Q), net = a.tin - a.tout, bnet = b.tin - b.tout;
  const bar = (rows, total) => rows.map(([l, v, c]) => `<div class="sumrow"><div class="sumtop"><span><i class="pdot" style="background:${c}"></i>${l}</span><b>${money(v)}</b></div>
      <div class="sumbar"><i style="width:${total ? Math.max(3, Math.round(v / total * 100)) : 0}%;background:${c}"></i></div></div>`).join('');
  const diff = (x, y, goodUp = true) => { const d = x - y; if (!y && !x) return ''; const up = d >= 0; return `<small class="${up === goodUp ? 'pos' : 'neg'}">${up ? '▲' : '▼'} ${money(Math.abs(d))} vs before</small>`; };
  const now = SUMOFF === 0;
  return `<h3 class="sumtitle">4-week summary</h3>
  <div class="sumnav card">
    <button class="iconbtn" data-act="sum-prev" title="4 weeks before">‹</button>
    <div><b>${fmtDM(P.ps)} – ${fmtDM(P.pe)}</b><span class="muted sm">${now ? 'Now · ' + Math.max(0, daysBetween(TODAY, P.pe)) + ' days left' : SUMOFF === 1 ? 'Last 4 weeks' : SUMOFF * 4 + ' weeks ago'}</span></div>
    <button class="iconbtn" data-act="sum-next" title="4 weeks after" ${now ? 'disabled' : ''}>›</button>
  </div>
  <section class="card sumhead">
    <div class="stats">
      <div class="side keep"><span class="muted sm">Came in</span><b class="${a.tin ? 'pos' : ''}">${a.tin ? '+' : ''}${money(a.tin)}</b>${diff(a.tin, b.tin)}</div>
      <div class="side prof"><span class="muted sm">Went out</span><b class="${a.tout ? 'neg' : ''}">${a.tout ? '-' : ''}${money(a.tout)}</b>${diff(a.tout, b.tout, false)}</div>
      <div><span class="muted sm">Left over</span><b class="${net >= 0 ? 'pos' : 'neg'}">${net >= 0 ? '+' : '-'}${money(Math.abs(net))}</b>${diff(net, bnet)}</div>
      <div><span class="muted sm">Saved in Neo</span><b>${fUSD(a.neo)}</b>${a.whish.length ? `<small class="muted">+ Whish saving ×${a.whish.length}</small>` : ''}</div>
    </div>
    <p class="muted sm" style="margin:10px 2px 0">${net >= bnet ? '👍 Better than the 4 weeks before.' : '⚠️ Less left over than the 4 weeks before.'}</p>
  </section>
  <div class="grid2 sumgrid">
    <section class="card"><div class="chead"><div class="ibox" style="color:#3d8a1f">${ic('plus')}</div><h3>Came in</h3><span class="pill">${money(a.tin)}</span></div>
      ${a.inc.length ? bar(a.inc, a.tin) : emptyBox('plus', 'Nothing came in yet')}</section>
    <section class="card"><div class="chead"><div class="ibox" style="color:var(--red)">${ic('minus')}</div><h3>Spent on</h3><span class="pill">${money(a.spent)}</span></div>
      ${a.cats.length ? bar(a.cats, a.spent) : emptyBox('minus', 'No spending')}
      ${a.other.length ? `<div class="sumother">${a.other.map(([l, v]) => `<div class="sumtop"><span>${l}</span><b>${money(v)}</b></div>`).join('')}</div>` : ''}</section>
    <section class="card"><div class="chead"><div class="ibox" style="color:#F76B15">${ic('bag')}</div><h3>Shop</h3><a class="btn sm" href="#shopdays">Daily</a></div>
      <div class="stats shopstats">
        <div><span class="muted sm">Sold</span><b>${a.shop.n} pieces</b></div>
        <div><span class="muted sm">Sold for</span><b>${fLL(a.shop.ll)}</b></div>
        <div class="side prof"><span class="muted sm">🟡 Profit</span><b class="pos">${fLL(a.shop.profit)}</b></div>
        <div><span class="muted sm">4 weeks before</span><b>${fLL(b.shop.profit)}</b></div>
      </div></section>
  </div>`;
}

const PAGES = { shopdays: pageShopDays, overview: pageOverview, clients: pageClients, accounts: pageAccounts, inout: pageInOut, shop: pageShop, weeks: pageWeeks, settings: pageSettings };

/* =========================================================
   MODALS & TOAST
   ========================================================= */
function openModal(title, body, wide = false) {
  $('#modal').innerHTML = `<div class="mback" data-act="close-bg"><div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-label="${esc(title)}">
    <div class="mhead"><h3>${title}</h3><button class="iconbtn sm" data-act="close" title="Close">${ic('x', 16)}</button></div>${body}</div></div>`;
  const f = $('#modal input[name=amount], #modal input[name=what], #modal input[name=name], #modal input[name=real]');
  if (f) f.focus();
}
function closeModal() { $('#modal').innerHTML = ''; }
let toastT;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2400);
}

function clientForm(c) {
  const r = c ? roundOf(c) : null;
  return `<form data-form="client" data-id="${c ? c.id : ''}" autocomplete="off">
    <label class="lbl">Name</label><input name="name" value="${esc(c?.name || '')}" required maxlength="30">
    <div class="two">
      <div><label class="lbl">You give ($)</label><input name="give" type="number" min="0" step="any" value="${r?.give ?? 100}" required></div>
      <div><label class="lbl">They pay each week (L.L)</label><input name="pay" type="number" min="1" step="any" value="${r?.pay ?? 700000}" required></div>
    </div>
    <div class="two">
      <div><label class="lbl">Number of weeks</label><input name="weeks" type="number" min="1" max="200" step="1" value="${r?.weeks ?? 17}" required></div>
      ${r?.given ? `<div><label class="lbl">Day you gave the money</label><input name="start" type="date" value="${r.start}" required></div>` : '<div></div>'}
    </div>
    <div class="hint">${c ? (r.given ? 'The first payment is one week after the day you gave the money. Changes apply to the current round.' : 'Press "Give money" on the card when you give the money — the weeks start then.') : 'After adding, press "Give money" on the card when you give the money.'}</div>
    <div class="formbtns">
      ${c ? `<button type="button" class="btn danger" data-act="del-client" data-id="${c.id}">${ic('trash', 15)} Delete</button>` : ''}
      <button class="btn dark">${c ? 'Save' : 'Add client'}</button>
    </div>
  </form>`;
}

function giveForm(c, isNew) {
  const r = roundOf(c), b = balances();
  const amt = isNew ? c.give : r.give;
  return `<form data-form="give" data-id="${c.id}" data-new="${isNew ? 1 : ''}" autocomplete="off">
    <p class="muted" style="margin-top:0">${isNew ? `${esc(c.name)} finished round ${c.rounds.length}. ` : ''}The weeks start from the day you give the money. The first payment is one week later.</p>
    <div class="two">
      <div><label class="lbl">You give ($)</label><input name="give" type="number" min="0" step="any" value="${amt}" required></div>
      <div><label class="lbl">They pay each week (L.L)</label><input name="pay" type="number" min="1" step="any" value="${isNew ? c.pay : r.pay}" required></div>
    </div>
    <div class="two">
      <div><label class="lbl">Number of weeks</label><input name="weeks" type="number" min="1" max="200" step="1" value="${isNew ? c.weeks : r.weeks}" required></div>
      <div><label class="lbl">Day you give the money</label><input name="start" type="date" value="${TODAY}" required></div>
    </div>
    <label class="lbl">Money comes from</label>
    ${acctSelect('from', S.settings.acct.give, { withBefore: true, b })}
    <div class="formbtns"><button class="btn dark">${isNew ? `Start round ${c.rounds.length + 1}` : `Give ${esc(c.name)} the money`}</button></div>
  </form>`;
}

function loanForm(l) {
  return `<form data-form="loan" data-id="${l.id}" autocomplete="off">
    <div class="two">
      <div><label class="lbl">Name</label><input name="name" value="${esc(l.name)}" required></div>
      <div><label class="lbl">Label</label><input name="label" value="${esc(l.label)}" required></div>
    </div>
    <div class="two">
      <div><label class="lbl">Each payment ($)</label><input name="amount" type="number" min="0" step="any" value="${l.amount}" required></div>
      <div><label class="lbl">Number of payments</label><input name="count" type="number" min="1" max="120" step="1" value="${l.count}" required></div>
    </div>
    <label class="lbl">First payment (a Friday)</label><input name="firstDue" type="date" value="${l.firstDue || '2026-12-18'}" required>
    <div class="hint">Then every 4 weeks on the same day.</div>
    <div class="formbtns"><button class="btn dark">Save</button></div>
  </form>`;
}

function potForm(p) {
  return `<form data-form="pot" data-id="${p.id}" autocomplete="off">
    <label class="lbl">Name</label><input name="name" value="${esc(p.name)}" required maxlength="30">
    ${p.kind === 'weekly' ? `<div class="two">
      <div><label class="lbl">Save each week ($)</label><input name="weekly" type="number" min="0" step="any" value="${p.weekly}" required></div>
      <div><label class="lbl">Total goal ($, optional)</label><input name="target" type="number" min="0" step="any" value="${p.target || ''}" placeholder="no goal"></div></div>
      <div class="hint">Think in months? Divide by 4.33 — for example $25 a month = ${fUSD(perWeek(25))} a week.</div>` : ''}
    ${p.kind === 'clients' ? `<label class="lbl">Save each week ($)</label><input name="weekly" type="number" min="0" step="any" value="${p.weekly || ''}" required>
      <div class="hint">For the next rounds: ${activeClients().map(c => `${esc(c.name)} ${fUSD(c.give)}`).join(', ')}.</div>` : ''}
    <div class="formbtns"><button class="btn dark">Save</button></div>
  </form>`;
}

function transferForm(o = {}) {
  const b = balances();
  const from = o.from || 'cash', to = o.to || 'neo.general';
  return `<form data-form="transfer" class="sform" data-week="${o.week || ''}" autocomplete="off">
    <div class="two">
      <div><label class="lbl">From</label>${acctSelect('from', from, { b })}</div>
      <div><label class="lbl">To</label>${acctSelect('to', to, { b })}</div>
    </div>
    <label class="lbl">Amount</label>
    <div class="amount-row">
      <input class="amount" name="amount" type="number" min="0" step="any" placeholder="0" value="${o.amount ?? ''}" required>
      <div class="seg"><label><input type="radio" name="cur" value="LL" ${o.cur !== 'USD' ? 'checked' : ''}><span>L.L</span></label><label><input type="radio" name="cur" value="USD" ${o.cur === 'USD' ? 'checked' : ''}><span>$</span></label></div>
    </div>
    <div class="hint">L.L going into Whish is changed to $ at ${fLL(whishRate())} (Whish rate), into Neo at ${fLL(rate())}.</div>
    <div class="two">
      <div><label class="lbl">Fee (optional)</label><input name="fee" type="number" min="0" step="any" placeholder="0"></div>
      <div><label class="lbl">Date</label><input type="date" name="date" value="${TODAY}" max="${TODAY}" required></div>
    </div>
    <label class="lbl">Note (optional)</label><input name="note" maxlength="60" value="${esc(o.note || '')}" placeholder="e.g. cash-in at the shop">
    <button class="btn dark wide">${ic('swap', 16)} Move money</button>
  </form>`;
}

// change L.L into $ (or $ into L.L) inside Cash
function exchangeForm(cur = 'LL', acct = 'cash') {
  const b = balances(), nm = acct === 'whish' ? 'Whish' : 'Cash';
  return `<form data-form="exchange" class="xform" data-acct="${acct}" autocomplete="off">
    <div class="seg full"><label><input type="radio" name="cur" value="LL" ${cur === 'LL' ? 'checked' : ''}><span>L.L → $</span></label><label><input type="radio" name="cur" value="USD" ${cur === 'USD' ? 'checked' : ''}><span>$ → L.L</span></label></div>
    <p class="muted sm" style="margin:10px 0 0">In ${nm} now: <b>${fLL(b[acct + ':LL'] || 0)}</b> and <b>${fUSD(b[acct + ':USD'] || 0)}</b></p>
    <label class="lbl" data-give>You give (L.L)</label>
    <input class="amount" name="amount" type="number" min="0" step="any" placeholder="0" required>
    <label class="lbl" data-get>You get ($)</label>
    <input name="got" type="number" min="0" step="any" placeholder="0" required>
    <div class="hint">Filled in at ${fLL(acct === 'whish' ? whishRate() : rate())} per $1 — change it if you got a different amount.</div>
    <div class="two">
      <div><label class="lbl">Date</label><input type="date" name="date" value="${TODAY}" max="${TODAY}" required></div>
      <div><label class="lbl">Note (optional)</label><input name="note" maxlength="60" placeholder="e.g. exchange shop"></div>
    </div>
    <button class="btn dark wide">${ic('swap', 16)} Change money</button>
  </form>`;
}
function exchangeSync(f, changed) {
  const cur = f.querySelector('[name=cur]:checked').value;
  f.querySelector('[data-give]').textContent = `You give (${cur === 'LL' ? 'L.L' : '$'})`;
  f.querySelector('[data-get]').textContent = `You get (${cur === 'LL' ? '$' : 'L.L'})`;
  if (changed === 'got') return;
  const a = +f.querySelector('[name=amount]').value || 0;
  const r = f.dataset.acct === 'whish' ? whishRate() : rate();
  const got = cur === 'LL' ? Math.round(a / r * 100) / 100 : Math.round(a * r);
  f.querySelector('[name=got]').value = a ? got : '';
}
document.addEventListener('input', e => {
  const f = e.target.closest('form[data-form=exchange]');
  if (f) exchangeSync(f, e.target.name === 'got' ? 'got' : 'amount');
});
document.addEventListener('change', e => {
  const f = e.target.closest('form[data-form=exchange]');
  if (f && e.target.name === 'cur') exchangeSync(f, 'cur');
});

function fixForm() {
  const b = balances();
  const opts = accts().flatMap(a => a.curs.map(c => `<option value="${a.key}:${c}">${esc(a.name)} (${c === 'LL' ? 'L.L' : '$'}) — now ${native(b[`${a.key}:${c}`] || 0, c)}</option>`)).join('');
  return `<form data-form="fix" autocomplete="off">
    <p class="muted" style="margin-top:0">If the site and your real app or wallet don't match (fees, something you forgot), type the real amount here.</p>
    <label class="lbl">Account</label><select name="which">${opts}</select>
    <label class="lbl">Real amount now</label><input name="real" type="number" step="any" required>
    <div class="formbtns"><button class="btn dark">Fix balance</button></div>
  </form>`;
}

function historyHTML(c) {
  return c.rounds.map((r, k) => {
    const p = nPaid(r), back = r.pay * p;
    return `<div class="tx"><div class="avatar xs" style="background:${c.color}">${k + 1}</div>
      <div class="t"><div>Round ${k + 1} · ${r.given ? 'started ' + fmtDMY(r.start) : 'not started'}</div><div>${p} of ${r.weeks} weeks paid · gave ${fUSD(r.give)} · got back ${fLL(back)}</div></div>
      <div class="amt ${p >= r.weeks ? 'pos' : 'muted'}">${p >= r.weeks ? 'Done · +' + fUSD(r.pay * r.weeks / rate() - r.give) : 'Open'}</div></div>`;
  }).reverse().join('');
}

/* =========================================================
   ACTIONS
   ========================================================= */
function setPaid(kind, id, i, on, date = TODAY) {
  const o = kind === 'loan' ? findLoan(id) : roundOf(findClient(id));
  if (!o) return;
  if (on) o.paid[i] = date; else delete o.paid[i];
  save();
}

function refresh() {
  render();
  const box = $('#modal [data-checkin]');
  if (box) box.innerHTML = checkinHTML();
}

let PENDING = null;
function ask(title, text, okLabel, fn) {
  PENDING = fn;
  openModal(title, `<p class="muted" style="margin-top:0">${text}</p>
    <div class="formbtns"><button class="btn ghost" data-act="close">Cancel</button><button class="btn danger" data-act="confirm-yes">${okLabel}</button></div>`);
}

function openTransfer(o) { openModal('Move money', transferForm(o)); }

document.addEventListener('click', e => {
  const a = e.target.closest('[data-act]');
  if (!a) return;
  const act = a.dataset.act, d = a.dataset;
  if (act === 'close-bg' && e.target !== a) return;

  switch (act) {
    case 'close': case 'close-bg': PENDING = null; closeModal(); break;
    case 'confirm-yes': { const fn = PENDING; PENDING = null; closeModal(); if (fn) fn(); break; }

    case 'view':
      VIEW = d.v; try { localStorage.setItem(VIEW_KEY, VIEW); } catch { /* ignore */ }
      render(); break;
    case 'hist': UI.hist = d.v; render(); break;
    case 'mm-metric': UI.mm.metric = d.v; render(); break;
    case 'sell-day': { const i = a.closest('form')?.querySelector('input[name=date]'); if (i) { i.value = d.v; sellDayShow(i); } break; }
    case 'shop-tab': UI.shopTab = d.v; render(); window.scrollTo(0, 0); break;
    case 'mm-cur': UI.mm.cur = d.v === 'usd' ? 'usd' : 'll'; try { localStorage.setItem('mm.cur', UI.mm.cur); } catch (e) {} render(); break;
    case 'mm-year': UI.mm.year = +d.v; render(); break;
    case 'mm-month': UI.mm.month = d.v; UI.mm.week = null; render(); break;
    case 'mm-week': UI.mm.week = { a: d.a, b: d.b }; render(); break;
    case 'mm-back': if (d.v === 'week') UI.mm.week = null; else UI.mm.month = null; render(); break;
    case 'inout': UI.inout = d.v; render(); break;

    case 'checkin':
      openModal('Friday check-in', `<p class="muted" style="margin-top:0">Week ${fmtRange(WS)}. Tick each payment you received.</p><div class="checkin" data-checkin>${checkinHTML()}</div>`, true);
      break;

    case 'pay': case 'unpay':
      setPaid(d.kind, d.id, d.i, act === 'pay');
      toast(act === 'pay' ? `Payment saved ✓ (added to ${acctOf(d.kind === 'loan' ? S.settings.acct.loan : S.settings.acct.clients)?.short})` : 'Payment removed');
      refresh(); break;

    case 'box': {
      if (d.kind === 'client' && !roundOf(findClient(d.id)).given) { toast('Give the money first — press "Give money"'); return; }
      // a small window for this week: mark it paid (on any date) or undo it
      const o = d.kind === 'loan' ? findLoan(d.id) : roundOf(findClient(d.id));
      const due = d.kind === 'loan' ? loanDue(o, +d.i) : dueOf(o, +d.i);
      const who = d.kind === 'loan' ? `${o.name} · ${o.label}` : findClient(d.id).name;
      const what = d.kind === 'loan' ? `Payment ${d.i} of ${o.count}` : `Week ${d.i} of ${o.weeks}`;
      const amount = d.kind === 'loan' ? fUSD(o.amount) : fLL(o.pay);
      const paidOn = o.paid[d.i];
      openModal(`${esc(who)} · ${what}`, `<form data-form="paybox" data-kind="${d.kind}" data-id="${d.id}" data-i="${d.i}" autocomplete="off">
        <div class="paybox ${paidOn ? 'is-paid' : ''}">
          <div><div class="lbl">Due</div><b>${fmtDay(due)}</b></div>
          <div><div class="lbl">Amount</div><b>${amount}</b></div>
          <div><div class="lbl">Status</div><b class="${paidOn ? 'pos' : 'muted'}">${paidOn ? 'Paid ' + fmtDay(paidOn) : 'Not paid yet'}</b></div>
        </div>
        <label class="lbl">${paidOn ? 'Paid on (change the date if needed)' : 'Paid on'}</label>
        <input type="date" name="date" value="${paidOn || (due <= TODAY ? due : TODAY)}" max="${TODAY}" required>
        <div class="formbtns">
          ${paidOn ? `<button type="button" class="btn danger" data-act="unpay-box" data-kind="${d.kind}" data-id="${d.id}" data-i="${d.i}">${ic('x', 15)} Not paid (undo)</button>` : ''}
          <button class="btn dark">${ic('check', 16)} ${paidOn ? 'Save date' : 'Mark as paid'}</button>
        </div>
      </form>`);
      break;
    }
    case 'unpay-box':
      setPaid(d.kind, d.id, d.i, false); closeModal(); toast('Payment removed'); refresh(); break;

    case 'add-spend': openModal('Add spending', spendForm()); break;
    case 'add-owe': openModal('Paid for someone', oweForm()); break;
    case 'owe-back': {
      const x = (S.owed || []).find(o => o.id === d.id); if (!x) return;
      const into = a => (a === 'whish' && x.cur === 'LL' ? `Whish $ + ${fUSD(Math.round(+x.amount / whishRate() * 100) / 100)}` : `${a === 'whish' ? 'Whish' : 'Cash'} + ${native(+x.amount, x.cur)}`);
      openModal(`Did ${esc(x.who)} pay you back?`, `<p class="muted" style="margin-top:0">You paid <b style="color:var(--ink)">${native(+x.amount, x.cur)}</b>. How much did ${esc(x.who)} give you?</p>
        <label class="lbl">They gave me (${x.cur === 'LL' ? 'L.L' : '$'})</label>
        <input id="backAmt" type="number" min="0" step="any" value="${+x.amount}" inputmode="decimal">
        <p class="muted sm" style="margin:6px 0 12px">If they gave you more, the extra is added as <b>Delivery</b> income.</p>
        <label class="lbl">Where did the money go?</label>
        <div class="backpick">
          <button class="potbtn big" data-act="owe-back-ok" data-id="${x.id}" data-acct="cash" style="--pc:#2BB5A0"><span class="pcheck">${ic('cash', 18)}</span><span class="pb-txt"><span class="pb-t">To Cash</span><span class="pb-s">${into('cash')}</span></span></button>
          <button class="potbtn big" data-act="owe-back-ok" data-id="${x.id}" data-acct="whish" style="--pc:#A970FF"><span class="pcheck">${ic('phone', 18)}</span><span class="pb-txt"><span class="pb-t">To Whish</span><span class="pb-s">${into('whish')}${x.cur === 'LL' ? ' (at ' + fLL(whishRate()) + ')' : ''}</span></span></button>
        </div>
        <div class="formbtns"><button class="btn ghost" data-act="close">Cancel</button></div>`);
      break;
    }
    case 'owe-back-ok': {
      const x = (S.owed || []).find(o => o.id === d.id); if (!x) { closeModal(); return; }
      const got = Math.round((+($('#backAmt')?.value) || 0) * 100) / 100;
      if (got < +x.amount - 0.004) return toast(`Write at least ${native(+x.amount, x.cur)} (what you paid)`);
      x.back = TODAY; x.backTs = Date.now(); x.backAcct = d.acct === 'whish' ? 'whish' : 'cash';
      const extra = Math.round((got - +x.amount) * 100) / 100;
      S.incomes = S.incomes.filter(i => i.id !== x.id + '-x');
      if (extra > 0.004) S.incomes.push({ id: x.id + '-x', date: TODAY, amount: extra, cur: x.cur, acct: x.backAcct, ts: Date.now(), type: 'delivery', what: `Extra from ${x.who}`, owed: x.id });
      save(); closeModal(); toast(`Got it back from ${x.who} → ${x.backAcct === 'whish' ? 'Whish' : 'Cash'}${extra > 0.004 ? ` · +${native(extra, x.cur)} delivery` : ''} ✓`); render(); break;
    }
    case 'add-income': openModal('Add extra income', incomeForm()); break;
    case 'shop-new': openModal('New shop item', shopItemForm(null)); break;
    case 'shop-edit': {
      const it = shopItem(d.id); if (!it) return;
      openModal('Edit item', shopItemForm(it) + `<button class="btn ghost wide" style="margin-top:10px;color:var(--red)" data-act="shop-del-item" data-id="${it.id}">${ic('trash', 15)} Delete item</button>`);
      break;
    }
    case 'shop-del-item': {
      const it = shopItem(d.id); if (!it) return;
      ask(`Delete ${esc(it.name)}?`, 'Its sales and buys are deleted too, and your balances will update.', 'Delete', () => {
        const sh = SHOP(); sh.items = sh.items.filter(i => i.id !== it.id); sh.buys = sh.buys.filter(b => b.item !== it.id); sh.sales = sh.sales.filter(x => x.item !== it.id);
        save(); toast('Item deleted'); render();
      });
      break;
    }
    case 'shop-buy': { const it = shopItem(d.id); if (it) openModal(`Bought more ${esc(it.name)}`, shopBuyForm(it)); break; }
    case 'sum-prev': SUMOFF++; render(); break;
    case 'sum-next': SUMOFF = Math.max(0, SUMOFF - 1); render(); break;
    case 'shop-edit-sale': {
      const x = SHOP().sales.find(z => z.id === d.id); if (!x) return;
      openModal(`Edit sale · ${esc(shopItem(x.item)?.name || '?')}`, `<form data-form="shopsaleedit" class="sform" autocomplete="off">
        <input type="hidden" name="id" value="${x.id}">
        <div class="two">
          <div><label class="lbl">How many?</label><input name="qty" type="number" min="1" step="1" value="${x.qty}" required></div>
          <div><label class="lbl">Total price (${x.cur === 'LL' ? 'L.L' : '$'})</label><input name="total" type="number" min="0" step="any" value="${x.total}" required></div>
        </div>
        <label class="lbl">Who bought it?</label><input name="who" maxlength="30" value="${esc(x.who)}" required>
        <div class="hint">Normal price for ${x.qty}: ${native(saleTotal(shopItem(x.item) || { price: 0 }, +x.qty), x.cur)}</div>
        <div class="formbtns"><button type="button" class="btn ghost" data-act="close">Cancel</button><button class="btn dark">${ic('check', 16)} Save</button></div>
      </form>`);
      break;
    }
    case 'cart': {
      const f = a.closest('form'), i = f && f['q_' + d.id]; if (!i) return;
      i.value = Math.max(0, Math.floor(+i.value || 0) + +d.d); sellCart(f); break;
    }
    case 'fricount-undo': {
      ask('Undo this week\'s count?', 'The small spending / extra money it saved is removed.', 'Undo', () => {
        const C = (S.settings.counts || {})[WS]; const ids = new Set((C?.made || []).map(m => m.id));
        S.expenses = S.expenses.filter(x => !ids.has(x.id)); S.incomes = S.incomes.filter(x => !ids.has(x.id));
        delete S.settings.counts[WS]; EV = null; save(); toast('Undone'); render();
      });
      break;
    }
    case 'jar-add': {
      const J = S.settings.jar; if (!J) return;
      const left = Math.max(0, Math.round((J.goal - jarUSD()) * 100) / 100);
      openModal('Put money in the jar', `<form data-form="jaradd" class="sform" autocomplete="off">
        <p class="muted" style="margin-top:0">${esc(J.name)} jar: <b style="color:var(--ink)">${fUSD(jarUSD())} / ${fUSD(J.goal)}</b> · ${fUSD(left)} left.</p>
        <label class="lbl">How much ($)?</label><input name="usd" type="number" min="0" step="any" value="${left}" required>
        <label class="lbl">From</label>
        <div class="achips">
          <label class="achip"><input type="radio" name="from" value="cash" checked><span><i class="pdot" style="background:#2BB5A0"></i>Drawer (Cash)</span></label>
          <label class="achip"><input type="radio" name="from" value="whish"><span><i class="pdot" style="background:#A970FF"></i>Whish</span></label>
        </div>
        <div class="hint">Takes the dollars you have first, and the rest in L.L: drawer ${fLL(rate())} = $1, Whish ${fLL(whishRate())} = $1.</div>
        <div class="formbtns"><button type="button" class="btn ghost" data-act="close">Cancel</button><button class="btn lime">${ic('plus', 16)} Put in the jar</button></div></form>`);
      break;
    }
    case 'payout': {
      const p = S.pots.find(x => x.id === d.id); if (!p) return;
      ask(`Did you give ${p.who} ${fUSD(+p.target)}?`, `It comes out of Neo · ${p.name}.`, 'Yes, I gave it', () => {
        (S.settings.payouts ||= []).push({ id: uid(), date: TODAY, pot: p.id, who: p.who, usd: +p.target, ts: Date.now() }); EV = null; save(); toast(`Gave ${p.who} ${fUSD(+p.target)} ✓`); render();
      });
      break;
    }
    case 'payout-undo': {
      const x = (S.settings.payouts || []).find(y => y.id === d.id); if (!x) return;
      ask('Undo?', `${fUSD(+x.usd)} goes back into Neo.`, 'Undo', () => { S.settings.payouts = S.settings.payouts.filter(y => y !== x); EV = null; save(); toast('Undone'); render(); });
      break;
    }
    case 'aside-take': {
      const A = S.settings.aside; if (!A) return;
      const amt = +A.amount || 25, T = takeUSD('cash', amt);
      ask(`Take ${fUSD(amt)} aside?`, `From your drawer: ${[T.usdPart ? fUSD(T.usdPart) : '', T.llPart ? fLL(T.llPart) : ''].filter(Boolean).join(' + ')}. It goes in the "aside for Neo" box, not in the drawer.`, 'Yes, I took it', () => {
        (A.takes ||= []).push({ id: uid(), date: TODAY, usd: amt, from: 'cash', ...T, ts: Date.now() }); EV = null; save(); toast(`${fUSD(amt)} aside ✓`); render();
      });
      break;
    }
    case 'aside-dep': {
      const A = S.settings.aside, usd = asideUSD(); if (!A || !(usd > 0)) return;
      const parts = asideSplit(usd, TODAY);
      ask(`Put ${fUSD(usd)} in Neo?`, Object.entries(parts).map(([k, v]) => fUSD(v) + ' → ' + (acctOf('neo.' + k)?.short || k)).join(' · '), 'Yes, I put it', () => {
        (A.deps ||= []).push({ id: uid(), date: TODAY, usd, parts, ts: Date.now() }); EV = null; save(); toast('In Neo ✓'); render();
      });
      break;
    }
    case 'aside-undo': {
      const A = S.settings.aside; if (!A) return;
      const list = d.k === 'dep' ? 'deps' : 'takes', x = (A[list] || []).find(y => y.id === d.id); if (!x) return;
      ask('Undo this?', d.k === 'dep' ? 'The money comes out of Neo and goes back in the aside box.' : 'The money goes back to your drawer.', 'Undo', () => { A[list] = A[list].filter(y => y !== x); EV = null; save(); toast('Undone'); render(); });
      break;
    }
    case 'jar-del': {
      const J = S.settings.jar; const a = (J?.adds || []).find(x => x.id === d.id); if (!a) return;
      ask('Undo this?', `${fUSD(+a.usd)} comes out of the jar and goes back to ${acctOf(a.from)?.short || ''}.`, 'Undo', () => { J.adds = J.adds.filter(x => x !== a); EV = null; save(); toast('Undone'); render(); });
      break;
    }
    case 'jar-move': {
      const J = S.settings.jar; if (!J || jarUSD() < J.goal - 0.004) return;
      ask(`Move ${fUSD(J.goal)} to Neo?`, `${jarSplitTxt(J)}. The jar is done.`, 'Yes, I moved it', () => { J.movedOn = TODAY; J.movedTs = Date.now(); EV = null; save(); toast('Moved to Neo ✓'); render(); });
      break;
    }
    case 'jar-undo': {
      const J = S.settings.jar; if (!J) return;
      ask('Undo the move?', 'The money comes out of Neo and goes back in the jar.', 'Undo', () => { J.movedOn = null; EV = null; save(); toast('Undone'); render(); });
      break;
    }
    case 'mama-paid': {
      const I = mamaInfo(); if (!I) return;
      openModal(`Did ${esc(I.M.name)} pay you?`, `<form data-form="mamapaid" class="sform" autocomplete="off">
        <p class="muted" style="margin-top:0">She owes you <b style="color:var(--ink)">${fLL(I.owes)}</b> (${I.daysOwed} days). If she gave less, change the number — the rest stays on her.</p>
        <label class="lbl">She gave you (L.L)</label><input name="amount" type="number" min="0" step="any" value="${I.owes}" required>
        <div class="formbtns"><button type="button" class="btn ghost" data-act="close">Cancel</button><button class="btn lime">${ic('cash', 16)} Yes → Cash</button></div></form>`);
      break;
    }
    case 'mama-undo': {
      const I = mamaInfo(); if (!I?.last) return;
      ask('Undo the last payment?', `${fLL(+I.last.amount)} on ${fmtDay(I.last.date)} comes out of your Cash and goes back on ${esc(I.M.name)}.`, 'Undo', () => { I.M.pays = I.M.pays.filter(p => p !== I.last); EV = null; save(); toast('Undone'); render(); });
      break;
    }
    case 'shopmove': {
      const p = perInfo(d.ps); if (!p || !p.ended) return;
      const inp = (k, lbl) => `<div><label class="lbl">${lbl} (L.L)</label><input name="${k}" type="number" min="0" step="any" placeholder="0" data-mv></div>`;
      openModal(`Profit ${fmtDM(p.ps)} – ${fmtDM(p.pe)}`, `<form data-form="shopmove" data-ps="${p.ps}" data-total="${p.ll}" class="sform" autocomplete="off">
        <p class="muted" style="margin-top:0">Profit: <b style="color:var(--ink)">${fLL(p.ll)}</b> (${fUSD(Math.floor(p.usd * 100) / 100)} · ${Math.round(p.pct * 100)}% of ${fUSD(p.goal)}). Where does it go? Write the part for Whish or Neo — the rest goes to Cash.</p>
        <div class="two">${inp('whish', 'Whish')}${inp('general', 'Neo · General savings')}${inp('clients', 'Neo · Client payments')}</div>
        <p class="sm" style="margin:12px 0 0">💵 To Cash: <b id="mvCash">${fLL(p.ll)}</b></p>
        <div class="formbtns"><button type="button" class="btn ghost" data-act="close">Cancel</button><button class="btn lime">${ic('check', 16)} Move it</button></div></form>`);
      break;
    }
    case 'shopmove-undo': {
      ask('Undo this move?', 'The profit goes back to waiting in the shop, and comes out of where you moved it.', 'Undo', () => { delete S.settings.shopPlan.moves[d.ps]; EV = null; save(); toast('Undone'); render(); });
      break;
    }
    case 'split-done': {
      const from = S.settings.splitFrom, ds = [];
      if (d.d === 'all') { for (let x = from; x <= TODAY; x = addDays(x, 1)) if (drawerLeft(x).ll > 0) ds.push(x); } else ds.push(d.d);
      S.settings.splitDone ||= {}; for (const x of ds) { const t = drawerDay(x, true); S.settings.splitDone[x] = { n: t.n, ll: t.ll, keep: t.keep, profit: t.profit, tip: t.tip, on: TODAY, ts: Date.now() }; }
      EV = null; save(); toast(ds.length > 1 ? ds.length + ' days split ✓' : 'Split ✓'); render(); break;
    }
    case 'split-undo': {
      ask('Not split yet?', `${fmtDay(d.d)} goes back to "not split".`, 'Yes', () => { delete (S.settings.splitDone || {})[d.d]; EV = null; save(); render(); });
      break;
    }
    case 'goal-move': {
      const G = stockGoal(); if (!G || !G.reached) return;
      ask(`Did you move ${fUSD(G.target)} to Neo?`, `${goalSplit(G)[0].toUpperCase() + goalSplit(G).slice(1)}. It comes from the shop profit, not from your Cash.`, 'Yes, I moved it', () => {
        S.settings.stockGoal.doneOn = TODAY; EV = null; save(); toast('Stock money is back in Neo ✓'); render();
      });
      break;
    }
    case 'goal-undo': {
      ask('Undo the move to Neo?', 'The goal opens again and the profit stays in the shop.', 'Undo', () => { S.settings.stockGoal.doneOn = null; EV = null; save(); toast('Undone'); render(); });
      break;
    }
    case 'shop-who': { const i = $('[name=who]'); if (i) i.value = d.v; break; }
    case 'shop-paid': {
      const o = shopOwes().find(x => x.who === d.who); if (!o) return;
      const curs = [...new Set(o.list.map(s => s.cur))];
      const tot = curs.map(c => native(sum(o.list.filter(s => s.cur === c), s => owedOf(s)), c)).join(' + ');
      openModal(`Did ${esc(o.who)} pay you?`, `<p class="muted" style="margin-top:0"><b style="color:var(--ink)">${esc(o.who)}</b> owes you <b style="color:var(--ink)">${tot}</b> for ${o.list.map(s => `${s.qty}× ${esc(shopItem(s.item)?.name || '?')}`).join(', ')}.</p>
        <label class="lbl">How much did they give you? (L.L)</label><input id="paidAmt" type="number" min="0" step="any" value="${Math.round(o.ll)}">
        <p class="muted sm" style="margin:6px 0 8px">Gave less? Write it — the rest stays on them. It is already counted in 🟢 and 🟡. You paid it from your Cash, so the money comes back to you. How did they pay?</p>
        <div class="formbtns"><button class="btn ghost" data-act="close">Cancel</button><button class="btn" data-act="shop-paid-ok" data-to="whish" data-who="${esc(o.who)}">${ic('phone', 16)} Whish</button><button class="btn lime" data-act="shop-paid-ok" data-to="cash" data-who="${esc(o.who)}">${ic('cash', 16)} Cash</button></div>`);
      break;
    }
    case 'shop-paid-ok': {
      const to = d.to === 'whish' ? 'whish' : 'cash';
      const o = shopOwes().find(x => x.who === d.who); if (!o) { closeModal(); return; }
      let amt = Math.round(+($('#paidAmt')?.value ?? o.ll) || 0); if (!(amt > 0)) return toast('Write how much they gave');
      if (amt > Math.round(o.ll)) return toast('That is more than they owe (' + fLL(o.ll) + ')');
      const full = amt >= Math.round(o.ll), paidAmt = amt;
      // the user (30 Dec): keep how the sales were, so a wrong 'Got paid' can be undone
      S.settings.lastPaid = { who: d.who, amount: paidAmt, to, date: TODAY, ts: Date.now(), prev: o.list.map(x => ({ id: x.id, paidOn: x.paidOn ?? null, paidTs: x.paidTs ?? null, back: x.back ?? null, acct: x.acct ?? null, parts: JSON.parse(JSON.stringify(x.parts || [])) })) };
      for (const x of o.list.slice().sort((p, q) => p.date.localeCompare(q.date) || (p.ts || 0) - (q.ts || 0))) {
        if (amt <= 0) break;
        const rest = toLL(owedOf(x), x.cur);
        if (amt >= rest - 0.5) { x.paidOn = TODAY; x.paidTs = Date.now(); x.acct = x.acct || 'cash'; if (x.cover) x.back = to; amt -= rest; }
        else { (x.parts ||= []).push({ date: TODAY, amount: x.cur === 'LL' ? amt : Math.round(amt / rate() * 100) / 100, to: x.cover ? to : null, ts: Date.now() }); amt = 0; }
      }
      EV = null; save(); closeModal(); toast(full ? `${d.who} paid ✓ · back to your ${to === 'whish' ? 'Whish' : 'Cash'}` : `${d.who} paid a part ✓ · still owes ${fLL(shopOwes().find(x => x.who === d.who)?.ll || 0)}`); render(); break;
    }
    case 'shop-paid-undo': {
      const L = S.settings.lastPaid; if (!L) return;
      ask('Undo this payment?', `${L.who} owes you again ${fLL(L.amount)}, and it comes out of your ${L.to === 'whish' ? 'Whish' : 'Cash'}.`, 'Undo', () => {
        for (const p of L.prev) { const x = SHOP().sales.find(y => y.id === p.id); if (!x) continue; x.paidOn = p.paidOn; if (p.paidTs == null) delete x.paidTs; else x.paidTs = p.paidTs; if (p.back == null) delete x.back; else x.back = p.back; if (p.acct == null) x.acct = null; else x.acct = p.acct; x.parts = p.parts; if (!x.parts.length) delete x.parts; }
        delete S.settings.lastPaid; EV = null; save(); toast('Undone ✓'); render();
      });
      break;
    }
    case 'shop-del': {
      const sh = SHOP(), coll = d.kind === 'sale' ? 'sales' : 'buys';
      ask('Delete this?', 'This entry will be deleted and your balances and stock will update.', 'Delete', () => {
        sh[coll] = sh[coll].filter(x => x.id !== d.id); save(); toast('Deleted'); render();
      });
      break;
    }
    case 'transfer': openTransfer({ to: d.to }); break;
    case 'save-pot': {
      // ask first: show what moves where, then the person approves
      const p = S.pots.find(x => x.id === d.id), info = potInfo(p, balances());
      const usd = Math.round(Math.max(info.per - info.week, 0) * 100) / 100;
      if (!(usd > 0)) return;
      const SP = info.SP;
      const cashNow = balances()['cash:USD'] || 0;   // Neo saving comes from the Cash $ wallet
      openModal('How much did you move to Neo?', `<div class="approve">
          <div class="ap-row"><span class="muted">From</span><b>Cash $</b><span class="muted">→</span></div>
          <div class="ap-arrow">${ic('down', 20)}</div>
          <div class="ap-row"><span class="muted">To</span><b>Neo · ${esc(p.name)}</b><span class="muted"></span></div>
        </div>
        <label class="lbl">Amount ($)</label>
        <input id="potAmt" type="number" min="0.01" step="any" max="${usd}" value="${usd}" inputmode="decimal">
        <div class="row gap wrap mt8">${[10, 25, 30].filter(x => x < usd).map(x => `<button type="button" class="chip" data-act="pot-amt" data-v="${x}">$${x}</button>`).join('')}<button type="button" class="chip" data-act="pot-amt" data-v="${usd}">All ${fUSD(usd)}</button></div>
        <p class="muted sm">Saving for ${SP.name} (${fmtDM(SP.ps)} – ${fmtDM(SP.pe)}): <b>${fUSD(usd)}</b> left of ${fUSD(info.per)}. You can move part now and the rest later. Cash $ now: <b>${fUSD(cashNow)}</b></p>
        <div class="formbtns"><button class="btn ghost" data-act="close">Cancel</button><button class="btn dark" data-act="save-pot-ok" data-id="${p.id}" data-v="${usd}">${ic('check', 16)} Yes, I moved it</button></div>`);
      break;
    }
    case 'save-whish': {
      const W = whishSlot(); if (!W || W.done) return;
      const amt = +W.w.amount || 0, ll = Math.round(amt * whishRate()), b = balances();
      openModal('Did you move this in Whish?', `<div class="approve">
          <div class="ap-row"><span class="muted">From</span><b>Whish $ wallet</b><span class="neg">− ${fUSD(amt)}</span></div>
          <div class="ap-arrow">${ic('down', 20)}</div>
          <div class="ap-row"><span class="muted">To</span><b>Whish L.L wallet</b><span class="pos">+ ${fLL(ll)}</span></div>
        </div>
        <p class="muted sm">Time ${W.inRound} of ${W.times}. Whish $ after: <b>${fUSD((b['whish:USD'] || 0) - amt)}</b></p>
        <div class="formbtns"><button class="btn ghost" data-act="close">Cancel</button><button class="btn dark" data-act="save-whish-ok">${ic('check', 16)} Yes, I moved it</button></div>`);
      break;
    }
    case 'save-whish-ok': {
      const W = whishSlot(); if (!W || W.done) { closeModal(); return; }
      const amt = +W.w.amount || 0;
      (S.exchanges ||= []).push({ id: uid(), date: TODAY, acct: 'whish', cur: 'USD', amount: amt, got: Math.round(amt * whishRate()), note: 'Saving', plan: 'whish', slot: W.k, ts: Date.now() });
      save(); closeModal(); toast(`${fUSD(amt)} moved to the Whish L.L wallet ✓`); render(); break;
    }
    case 'unsave-whish': {
      ask('Undo this Whish saving?', 'The money goes back to the Whish $ wallet.', 'Undo', () => {
        const W = whishSlot(); S.exchanges = (S.exchanges || []).filter(x => !(x.plan === 'whish' && W && x.slot === W.k));
        save(); toast('Undone'); render();
      });
      break;
    }
    case 'pot-amt': { const i = $('#potAmt'); if (i) i.value = d.v; break; }
    case 'save-pot-ok': {
      const p = S.pots.find(x => x.id === d.id), left = +d.v;
      const usd = Math.round((+($('#potAmt')?.value) || 0) * 100) / 100;
      if (!(usd > 0)) return toast('Write an amount');
      if (usd > left + 0.004) return toast(`Only ${fUSD(left)} is left for this period`);
      S.transfers.push({ id: uid(), date: TODAY, from: 'cash', to: 'neo.' + p.id, amount: usd, cur: 'USD', fee: 0, note: 'Saving', pot: p.id, week: savePeriod().ps, ts: Date.now() });
      save(); closeModal(); toast(`${fUSD(usd)} saved in ${p.name} ✓`); render(); break;
    }
    case 'unsave': {
      ask('Undo this saving?', 'Undo the saving for this part in this period? The money goes back to Cash.', 'Undo', () => {
        const SP = savePeriod();
        S.transfers = S.transfers.filter(t => !(t.pot === d.id && t.week >= SP.ps && t.week <= SP.pe));
        save(); toast('Undone'); render();
      });
      break;
    }
    case 'fix': openModal('Fix a balance', fixForm()); break;
    case 'countall': {
      const b = balances();
      openModal('Count all my money', `<form data-form="countall" autocomplete="off">
        <p class="muted" style="margin-top:0">Count what you really have now and write it. Leave a box empty to keep it as it is. Nothing is deleted: Payments, Clients and the Shop stay as they are.</p>
        <div class="two">${accts().flatMap(ac => ac.curs.map(c => `<div><label class="lbl">${esc(ac.name)} (${c === 'LL' ? 'L.L' : '$'})</label><input name="c_${ac.key}:${c}" type="number" step="any" placeholder="now ${native(b[`${ac.key}:${c}`] || 0, c)}"></div>`)).join('')}</div>
        <div class="formbtns"><button class="btn dark">Save my money</button></div></form>`);
      break;
    }
    case 'exchange': openModal(`Change L.L ↔ $ (${d.acct === 'whish' ? 'Whish' : 'Cash'})`, exchangeForm('LL', d.acct === 'whish' ? 'whish' : 'cash')); break;
    case 'leftover-save': {
      const ll = +d.v;
      S.transfers.push({ id: uid(), date: TODAY, from: 'cash', to: 'neo.general', amount: ll, cur: 'LL', fee: 0, note: 'Leftover spending money', leftover: true, ts: Date.now() });
      (S.leftoverAsked ||= {})[WS] = 'saved';
      save(); toast(`${fLL(ll)} saved in General savings ✓`); render(); break;
    }
    case 'leftover-skip': (S.leftoverAsked ||= {})[WS] = 'skipped'; save(); render(); break;

    case 'quick': {
      const inp = a.closest('form').querySelector('[name=amount]');
      inp.value = d.v; inp.focus(); break;
    }

    case 'del-entry': {
      const coll = DELETABLE[d.kind];
      if (!coll) return;
      if (d.kind === 'oweback') {
        ask('Undo "paid back"?', 'They will show again in "Owed to me".', 'Undo', () => {
          const x = (S.owed || []).find(o => o.id === d.id); if (x) { delete x.back; delete x.backTs; delete x.backAcct; S.incomes = S.incomes.filter(i => i.id !== x.id + '-x'); }
          save(); toast('Undone'); render();
        });
        break;
      }
      ask('Delete this?', 'This entry will be deleted and your balances will update.', 'Delete', () => {
        S[coll] = S[coll].filter(x => x.id !== d.id);
        if (d.kind === 'owe') S.incomes = S.incomes.filter(i => i.id !== d.id + '-x');
        if (d.kind === 'transfer') for (const [k, w] of Object.entries(S.weeks)) if (w.tid === d.id) delete S.weeks[k];
        save(); toast('Deleted'); render();
      });
      break;
    }

    case 'add-client': openModal('Add client', clientForm(null)); break;
    case 'edit-client': openModal('Edit client', clientForm(findClient(d.id))); break;
    case 'edit-loan': openModal('Edit loan', loanForm(findLoan(d.id))); break;
    case 'edit-pot': openModal('Edit savings part', potForm(S.pots.find(p => p.id === d.id))); break;
    case 'give': { const c = findClient(d.id); openModal(`Give ${esc(c.name)} the money`, giveForm(c, false)); break; }
    case 'new-round': openModal('Start a new round', giveForm(findClient(d.id), true)); break;
    case 'history': { const c = findClient(d.id); openModal(`${esc(c.name)} · all rounds`, historyHTML(c)); break; }

    case 'del-client': {
      const c = findClient(d.id);
      ask('Delete client?', `Delete <b>${esc(c.name)}</b> and all their payments? This cannot be undone.`, 'Delete', () => {
        S.clients = S.clients.filter(x => x.id !== d.id); save(); toast('Client deleted'); render();
      });
      break;
    }

    case 'week': {
      if (d.c === 'save') {
        const w = weekSum(d.w, 7 * savePeriod().n);
        openTransfer({ from: 'cash', to: 'neo.general', amount: Math.max(Math.round(w.left), 0), cur: 'LL', week: d.w, note: `Saved from 2 weeks from ${fmtDM(d.w)}` });
      } else { S.weeks[d.w] = { choice: 'keep' }; save(); toast('Kept for spending'); render(); }
      break;
    }
    case 'unweek': {
      const w = S.weeks[d.w];
      const undoWeek = () => { if (w?.tid) S.transfers = S.transfers.filter(x => x.id !== w.tid); delete S.weeks[d.w]; save(); render(); };
      if (w?.tid) ask('Change these 2 weeks?', 'This also deletes the money move into Neo for these 2 weeks.', 'Continue', undoWeek); else undoWeek();
      break;
    }

    case 'backup': {
      const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob), link = document.createElement('a');
      link.href = url; link.download = `my-money-backup-${TODAY}.json`; link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000); break;
    }
    case 'restore': $('#restoreFile').click(); break;

    case 'reset':
      ask('Delete everything?', 'All payments, spending, income and money moves will be deleted. Your clients and settings go back to the start. <b>This cannot be undone.</b>', 'Delete everything', () => {
        S = defaults(); save(); toast('Started over'); render();
      });
      break;

    case 'cloud-connect': cloudConnect(); break;
    case 'signin': openModal('Online sync', signinForm()); setTimeout(() => $('#cl-mail')?.focus(), 50); break;
    case 'cloud-in': cloudAuth('in'); break;
    case 'cloud-up': cloudAuth('up'); break;
    case 'cloud-forgot': cloudForgot(); break;
    case 'cloud-now': cloudPull(true); break;
    case 'cloud-out': cloudSignOut(); break;
    case 'cloud-forget': try { localStorage.removeItem(CLOUD_KEY); } catch { /* ignore */ } CLOUD.status = 'off'; CLOUD.client = null; render(); break;
  }
});

document.addEventListener('change', e => {
  if (e.target.id !== 'restoreFile' || !e.target.files[0]) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = migrate(JSON.parse(reader.result));
      if (!data || !Array.isArray(data.clients)) throw new Error('bad file');
      ask('Restore backup?', 'Replace all your current data with this backup?', 'Restore', () => { S = data; save(); toast('Backup restored'); render(); });
    } catch { alert('This file is not a valid backup.'); }
  };
  reader.readAsText(e.target.files[0]);
  e.target.value = '';
});

document.addEventListener('submit', e => {
  const f = e.target;
  if (!f.dataset.form) return;
  e.preventDefault();
  const v = Object.fromEntries(new FormData(f));
  const num = k => +v[k];

  switch (f.dataset.form) {
    case 'spend': case 'income': {
      if (!(num('amount') > 0)) return toast('Write an amount');
      const isSpend = f.dataset.form === 'spend';
      const item = { id: uid(), date: v.date || TODAY, amount: num('amount'), cur: v.cur, acct: v.acct, ts: Date.now() };
      if (isSpend) S.expenses.push({ ...item, cat: v.cat, note: (v.note || '').trim() });
      else S.incomes.push({ ...item, type: v.type, what: (v.what || '').trim(), ...(v.forSpend === 'no' ? { keep: true } : {}) });
      save(); closeModal(); toast(`${isSpend ? 'Spending' : 'Income'} added: ${native(num('amount'), v.cur)}`); render();
      const amt = $('.sform [name=amount]'); if (amt && !isSpend) $('.sform [name=what]')?.focus(); else if (amt) amt.focus();
      break;
    }
    case 'shopitem': {
      const name = (v.name || '').trim();
      if (!name) return toast('Write the item name');
      if (!(num('price') > 0)) return toast('Write the selling price');
      const box = v.mode === 'box', per = Math.floor(num('perBox') || 0);
      if (box && !(per >= 2)) return toast('Write how many pieces are in a box');
      if (box && !(num('boxPrice') > 0)) return toast('Write the box price');
      const pr = box ? { boxPrice: num('boxPrice'), perBox: per, cost: num('boxPrice') / per } : { boxPrice: 0, perBox: 0, cost: num('cost') || 0 };
      const dq = Math.floor(num('dealQty') || 0), deal = dq > 1 && num('dealPrice') > 0 ? { dealQty: dq, dealPrice: num('dealPrice') } : { dealQty: 0, dealPrice: 0 };
      const sh = SHOP();
      if (v.id) {
        const it = shopItem(v.id); if (!it) return;
        // the user (2 Jan): the buy price changed but the 🟢 box was left as it was → the 🟢 follows the new buy price (else the profit is too big)
        const oldKeep = keepOf(it), costChanged = Math.abs(+pr.cost - +it.cost) > 0.5, keepSame = !(num('keep') > 0) || Math.abs(num('keep') - oldKeep) < 0.5;
        const newKeep = costChanged && keepSame ? round5k(pr.cost, v.cur) : num('keep') > 0 ? num('keep') : round5k(pr.cost, v.cur);
        Object.assign(it, { name, cur: v.cur, price: num('price'), low: v.warn ? Math.max(0, Math.floor(num('low') || 0)) : -1, ...deal, ...pr, keep: newKeep });
        save(); closeModal(); toast('Item saved'); render(); break;
      }
      const it = { id: uid(), name, cur: v.cur, price: num('price'), low: v.warn ? Math.max(0, Math.floor(num('low') || 0)) : -1, forWho: (v.forWho || '').trim(), ...deal, ...pr, keep: num('keep') > 0 ? num('keep') : round5k(pr.cost, v.cur) };
      sh.items.push(it);
      const nb = Math.floor(num('boxes') || 0);
      const q = box ? nb * per : Math.floor(num('qty') || 0);
      if (q > 0) sh.buys.push({ id: uid(), date: TODAY, item: it.id, qty: q, total: box ? r2(nb * it.boxPrice) : r2(q * it.cost), cur: it.cur, acct: v.acct === 'cash' ? 'cash' : 'none', ts: Date.now() });
      save(); closeModal(); toast(`Added ${name}${q > 0 ? ' · ' + q + ' in stock' : ''}`); render(); break;
    }
    case 'shopbuy': {
      const it = shopItem(v.item); if (!it) return;
      const n = Math.floor(num('qty') || 0);
      if (!(n > 0)) return toast('Write how many');
      const q = isBox(it) ? n * it.perBox : n;
      const total = v.total !== '' && num('total') >= 0 ? num('total') : isBox(it) ? r2(n * it.boxPrice) : r2(q * it.cost);
      SHOP().buys.push({ id: uid(), date: v.date || TODAY, item: it.id, qty: q, total, cur: it.cur, acct: 'shop', restock: true, ts: Date.now() });
      save(); closeModal(); toast(`+${q} ${it.name} · now ${shopStock(it.id)}`); render(); break;
    }
    case 'shopsaleedit': {
      const x = SHOP().sales.find(z => z.id === v.id); if (!x) return;
      const q = Math.floor(num('qty') || 0); if (!(q > 0)) return toast('Write how many');
      if (!(num('total') >= 0) || v.total === '') return toast('Write the total price');
      Object.assign(x, { qty: q, total: r2(num('total')), who: (v.who || '').trim() || x.who });
      save(); closeModal(); toast('Sale saved'); render(); break;
    }
    case 'shopsell': {
      const f = $('form[data-form=shopsell]');
      const lines = SHOP().items.map(it => ({ it, q: Math.max(0, Math.floor(+v['q_' + it.id] || 0)), t: v['t_' + it.id] })).filter(l => l.q > 0);
      if (!lines.length) return toast('Tap + on what they took');
      const isMe = n => /^(daniel|me|انا|أنا)$/i.test((n || '').trim());   // the user (30 Dec): buyer 'Daniel' = me → only the capital, no profit
      const me = v.acct === 'me' || isMe(v.who);
      const who = me ? 'Daniel' : (v.who || '').trim(); if (!who) { f?.who.focus(); return toast('Write who bought it'); }
      const date = v.date || TODAY, oid = uid(), ts = Date.now();
      if (me) {
        lines.forEach(({ it, q }, n) => SHOP().sales.push({ id: uid(), oid, date, item: it.id, qty: q, total: r2(keepOf(it) * q), cur: it.cur, costEach: +it.cost, keepEach: keepOf(it), who, me: true, paidOn: date, acct: 'cash', cover: 'me', ts: ts + n }));
        save(); toast(`For me: ${lines.map(l => l.q + '× ' + l.it.name).join(', ')} · ${lines.map(l => native(r2(keepOf(l.it) * l.q), l.it.cur)).join(' + ')} ${date >= ME_DRAWER ? 'in the drawer → Split the drawer' : 'from Cash → capital'}`); render(); break;
      }
      const later = v.acct === 'later';
      const tip = Math.max(0, +v.tip || 0);
      lines.forEach(({ it, q, t }, n) => {
        const total = (t !== undefined && t !== '' && +t > 0 ? +t : saleTotal(it, q)) + (n === 0 ? tip : 0);   // the tip goes on the first line → all of it is 🟡 profit
        SHOP().sales.push({ id: uid(), oid, date, item: it.id, qty: q, total: r2(total), ...(n === 0 && tip ? { tip } : {}), cur: it.cur, costEach: +it.cost, keepEach: keepOf(it), who, paidOn: later ? null : date, acct: later ? null : v.acct, cover: later ? 'cash' : undefined, ts: ts + n });
      });
      const neg = lines.filter(l => shopStock(l.it.id) < 0).map(l => l.it.name);
      save(); toast(`Sold to ${who}: ${lines.map(l => l.q + '× ' + l.it.name).join(', ')}${tip ? ' · tip ' + fLL(tip) : ''}${later ? ' · pays later' : ''}${neg.length ? ' · below 0: ' + neg.join(', ') : ''}`); render(); break;
    }
    case 'owe': {
      if (!(num('amount') > 0)) return toast('Write an amount');
      if (!(v.who || '').trim()) return toast('Write who you paid for');
      (S.owed ||= []).push({ id: uid(), date: v.date || TODAY, who: v.who.trim(), amount: num('amount'), cur: v.cur, acct: v.acct, note: (v.note || '').trim(), ts: Date.now() });
      save(); closeModal(); toast(`Added: ${v.who.trim()} owes you ${native(num('amount'), v.cur)}`); render();
      break;
    }
    case 'transfer': {
      if (v.from === v.to) {
        if (v.from === 'cash') { openModal('Change L.L ↔ $ (Cash)', exchangeForm(v.cur === 'USD' ? 'USD' : 'LL')); return; }
        return toast('Choose two different accounts');
      }
      if (!(num('amount') > 0)) return toast('Write an amount');
      const t = { id: uid(), date: v.date || TODAY, from: v.from, to: v.to, amount: num('amount'), cur: v.cur, fee: num('fee') || 0, note: (v.note || '').trim(), ts: Date.now() };
      S.transfers.push(t);
      if (f.dataset.week) S.weeks[f.dataset.week] = { choice: 'save', tid: t.id };
      save(); closeModal(); toast(`Moved ${native(t.amount, t.cur)} to ${acctOf(t.to)?.short}`); render(); break;
    }
    case 'paybox': {
      const d = f.dataset;
      setPaid(d.kind, d.id, d.i, true, v.date && v.date <= TODAY ? v.date : TODAY);
      closeModal(); toast('Payment saved ✓'); refresh(); break;
    }
    case 'exchange': {
      if (!(num('amount') > 0) || !(num('got') > 0)) return toast('Write both amounts');
      (S.exchanges ||= []).push({ id: uid(), date: v.date || TODAY, acct: f.dataset.acct || 'cash', cur: v.cur, amount: num('amount'), got: num('got'), note: (v.note || '').trim(), ts: Date.now() });
      save(); closeModal(); toast(`Changed ${native(num('amount'), v.cur)} → ${native(num('got'), v.cur === 'LL' ? 'USD' : 'LL')}`); render(); break;
    }
    case 'shopmove': {
      const tot = +f.dataset.total || 0, pick = k => Math.max(0, Math.round(+v[k] || 0));
      const m = { whish: pick('whish'), general: pick('general'), clients: pick('clients') };
      const rest = tot - m.whish - m.general - m.clients; if (rest < 0) return toast('That is more than the profit');
      S.settings.shopPlan.moves[f.dataset.ps] = { ...m, cash: rest, date: TODAY, ts: Date.now() };
      EV = null; save(); closeModal(); toast('Profit moved ✓'); render(); break;
    }
    case 'fricount': {
      const b = balances(), made = [];
      for (const [key, acct, cur] of [['cash:LL', 'cash', 'LL'], ['cash:USD', 'cash', 'USD'], ['whish:USD', 'whish', 'USD']]) {
        const raw = v['c_' + key]; if (raw === '' || raw == null) continue;
        const delta = Math.round((+raw - (b[key] || 0)) * 100) / 100; if (!isFinite(delta) || !delta) continue;
        const item = { id: uid(), date: TODAY, amount: Math.abs(delta), cur, acct, ts: Date.now() };
        if (delta < 0) S.expenses.push({ ...item, cat: 'other', note: 'Small spending (not written)', fricount: WS });
        else S.incomes.push({ ...item, type: 'other', what: 'Extra money (not written)', keep: true, fricount: WS });
        made.push({ id: item.id, acct, cur, delta });
      }
      (S.settings.counts ||= {})[WS] = { date: TODAY, made };
      EV = null; save(); toast('Counted ✓ — the site matches your money'); render(); break;
    }
    case 'jaradd': {
      const J = S.settings.jar; if (!J) return;
      const usd = Math.round(num('usd') * 100) / 100; if (!(usd > 0)) return toast('Write how much');
      const left = Math.max(0, Math.round((J.goal - jarUSD()) * 100) / 100);
      if (usd > left + 0.004) return toast('Only ' + fUSD(left) + ' left in the jar');
      const from = v.from === 'whish' ? 'whish' : 'cash', T = takeUSD(from, usd);
      const a = { id: uid(), date: TODAY, usd, from, cur: 'MIX', amt: 0, ...T, ts: Date.now() };
      (J.adds ||= []).push(a);
      EV = null;
      if (jarUSD() >= J.goal - 0.004) { J.movedOn = TODAY; J.movedTs = Date.now(); EV = null; save(); closeModal(); toast(`🎉 Jar full! ${fUSD(J.goal)} → Neo (${jarSplitTxt(J)})`); render(); break; }   // the user (30 Dec): when the jar is full it goes to Neo by itself
      save(); closeModal(); toast(`+${fUSD(usd)} in the jar · ${mixTxt(a)}`); render(); break;
    }
    case 'mamapaid': {
      const amt = Math.round(num('amount') || 0); if (!(amt > 0)) return toast('Write how much she gave');
      const M = S.settings.mama; (M.pays ||= []).push({ id: uid(), date: TODAY, amount: amt, ts: Date.now() });
      EV = null; save(); closeModal(); toast(`+${fLL(amt)} to Cash ✓`); render(); break;
    }
    case 'countall': {
      const b = balances(), done = [];
      for (const [k, raw] of Object.entries(v)) {
        if (!k.startsWith('c_') || raw === '' || raw == null) continue;
        const key = k.slice(2), [acct, cur] = key.split(':'), delta = Math.round((+raw - (b[key] || 0)) * 100) / 100;
        if (!isFinite(delta) || !delta) continue;
        S.adjusts.push({ id: uid(), date: TODAY, acct, cur, delta, ts: Date.now() }); done.push(acctOf(acct)?.short || acct);
      }
      EV = null; save(); closeModal(); toast(done.length ? 'Saved ✓ ' + [...new Set(done)].join(', ') : 'Nothing changed'); render(); break;
    }
    case 'fix': {
      const [acct, cur] = v.which.split(':');
      const now = balances()[v.which] || 0;
      const delta = Math.round((num('real') - now) * 100) / 100;
      if (!delta) { closeModal(); return toast('Already correct ✓'); }
      S.adjusts.push({ id: uid(), date: TODAY, acct, cur, delta, ts: Date.now() });
      save(); closeModal(); toast(`${acctOf(acct)?.short} fixed (${delta > 0 ? '+' : ''}${native(delta, cur)})`); render(); break;
    }
    case 'client': {
      const c = findClient(f.dataset.id);
      const vals = { give: num('give'), pay: num('pay'), weeks: Math.round(num('weeks')) };
      if (c) {
        const r = roundOf(c);
        const maxPaid = Math.max(0, ...Object.keys(r.paid).map(Number));
        if (vals.weeks < maxPaid) return toast(`Week ${maxPaid} is already paid — weeks can't be less`);
        Object.assign(c, { name: v.name.trim() }, vals);
        Object.assign(r, vals, v.start ? { start: v.start } : {});
      } else {
        S.clients.push({ id: uid(), name: v.name.trim(), color: PALETTE[S.clients.length % PALETTE.length], ...vals, rounds: [{ id: uid(), start: TODAY, ...vals, paid: {}, given: false, from: null }] });
      }
      save(); closeModal(); toast(c ? 'Saved' : 'Client added'); render(); break;
    }
    case 'give': {
      const c = findClient(f.dataset.id);
      const vals = { give: num('give'), pay: num('pay'), weeks: Math.round(num('weeks')) };
      Object.assign(c, vals);
      const round = { start: v.start, ...vals, given: true, from: v.from };
      if (f.dataset.new) c.rounds.push({ id: uid(), paid: {}, ...round });
      else Object.assign(roundOf(c), round);
      save(); closeModal();
      toast(`${c.name}: first payment ${fmtDay(addDays(v.start, 7))}`); render(); break;
    }
    case 'loan': {
      const l = findLoan(f.dataset.id);
      const count = Math.round(num('count'));
      const maxPaid = Math.max(0, ...Object.keys(l.paid).map(Number));
      if (count < maxPaid) return toast(`Payment ${maxPaid} is already paid`);
      Object.assign(l, { name: v.name.trim(), label: v.label.trim(), amount: num('amount'), count, firstDue: v.firstDue });
      save(); closeModal(); toast('Saved'); render(); break;
    }
    case 'pot': {
      const p = S.pots.find(x => x.id === f.dataset.id);
      p.name = v.name.trim();
      if (p.kind === 'weekly') Object.assign(p, { weekly: num('weekly') || 0, target: num('target') || 0 });
      if (p.kind === 'clients') p.weekly = num('weekly') || 0;
      save(); closeModal(); toast('Saved'); render(); break;
    }
    case 'settings': {
      const st = {};
      for (const [k, val] of Object.entries(v)) if (k.startsWith('st_')) st[k.slice(3)] = +val || 0;
      Object.assign(S.settings, {
        name: v.name.trim(), rate: num('rate') || 90000,
        acct: { daily: v.a_daily, clients: v.a_clients, loan: v.a_loan, give: v.a_give, spend: v.a_spend, income: v.a_income },
      });
      S.start = st;
      // daily income: a new amount (or date) is added as a change; earlier days keep their amount
      const hist = dailyHistory().map(h => ({ ...h })), last = hist[hist.length - 1];
      const amt = num('dailyAmount') || 0, from = v.dailyFrom || TODAY;
      if (!last) hist.push({ from, amount: amt });
      else if (from === last.from) last.amount = amt;
      else if (amt !== +last.amount || from !== last.from) { if (from > last.from) hist.push({ from, amount: amt }); else { last.from = from; last.amount = amt; } }
      S.settings.dailyHistory = hist.sort((a, b) => a.from.localeCompare(b.from));
      S.settings.sunDouble = !!v.sunDouble;
      save(); toast('Settings saved'); render(); break;
    }
  }
});

document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
window.addEventListener('hashchange', () => { closeModal(); render(); window.scrollTo(0, 0); });
// reload when the day changes so "today" is always right
if (!Q.get('today')) setInterval(() => { if (iso(new Date()) !== TODAY) location.reload(); }, 60000);

/* =========================================================
   ONLINE SYNC (Supabase) — same data on laptop and phone
   One row per user in the table "money_state". The newest version wins.
   ========================================================= */
const SUPA_JS = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js';
const CLOUD = { client: null, user: null, status: 'off', err: '', last: null, busy: false, t: null };
function cloudCfg() {
  // the local test/preview copies never sync, so they can't touch the real online data
  if (/^(localhost|127.0.0.1)$/.test(location.hostname) && location.port === '5201') return {};
  let c = {};
  try { c = JSON.parse(localStorage.getItem(CLOUD_KEY)) || {}; } catch { /* ignore */ }
  const d = window.MONEY_CLOUD || {};
  return c.url && c.key ? c : (d.url && d.key ? d : {});
}
function loadScript(src) {
  return new Promise((res, rej) => {
    if (window.supabase) return res();
    const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s);
  });
}
async function cloudInit() {
  const c = cloudCfg();
  if (!c.url || !c.key) { CLOUD.status = 'off'; return; }
  try {
    await loadScript(SUPA_JS);
    CLOUD.client = window.supabase.createClient(c.url, c.key, { auth: { persistSession: true, storageKey: 'moneysite.auth' } });
    // opened from the "reset password" email: ask for a new password
    CLOUD.client.auth.onAuthStateChange(event => { if (event === 'PASSWORD_RECOVERY') setTimeout(openNewPassword, 300); });
    const { data } = await CLOUD.client.auth.getSession();
    CLOUD.user = data.session ? data.session.user : null;
    CLOUD.status = CLOUD.user ? 'on' : 'signedout';
    if (CLOUD.user) await cloudPull();
  } catch { CLOUD.status = 'error'; CLOUD.err = 'Could not reach Supabase. Check the link, the key and your internet.'; }
  render();
}
async function cloudPull(manual = false) {
  if (!CLOUD.user || CLOUD.busy) return;
  CLOUD.busy = true;
  try {
    const { data, error } = await CLOUD.client.from('money_state').select('data, updated_at').eq('user_id', CLOUD.user.id).maybeSingle();
    if (error) throw error;
    const remote = data && migrate(data.data);
    if (remote && data.data.reset !== RESET_ID) {
      // the cloud still has data from before the fresh start: replace it with the clean data
      try { localStorage.setItem('moneysite.beforeReset.cloud', JSON.stringify(data.data)); } catch { /* ignore */ }
      if (S.reset !== RESET_ID || !S.updatedAt) S = remote;
      EV = null; writeLocal(); render();
      CLOUD.busy = false; await cloudPush(); return;
    }
    if (remote && (!S.updatedAt || data.updated_at > S.updatedAt)) {
      S = remote; S.updatedAt = data.updated_at; EV = null; writeLocal(); render(); toast('Synced from the cloud');
    } else if (!data || data.updated_at < S.updatedAt) {
      CLOUD.busy = false; await cloudPush(); if (manual) toast('Synced'); return;
    } else if (manual) toast('Already up to date ✓');
    CLOUD.last = new Date(); CLOUD.status = 'on';
  } catch (e) { CLOUD.status = 'error'; CLOUD.err = e.message || 'Sync failed'; render(); }
  CLOUD.busy = false;
}
async function cloudPush() {
  if (!CLOUD.user) return;
  if (!S.updatedAt) { S.updatedAt = new Date().toISOString(); writeLocal(); }
  try {
    const { error } = await CLOUD.client.from('money_state').upsert({ user_id: CLOUD.user.id, data: S, updated_at: S.updatedAt });
    if (error) throw error;
    CLOUD.last = new Date(); CLOUD.status = 'on';
  } catch (e) { CLOUD.status = 'error'; CLOUD.err = e.message || 'Upload failed'; }
  const el = $('#cloudStat'); if (el) el.innerHTML = cloudStatus();
}
function cloudSchedule() { if (CLOUD.user) { clearTimeout(CLOUD.t); CLOUD.t = setTimeout(cloudPush, 1500); } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && CLOUD.user) cloudPull(); });

function cloudStatus() {
  const t = CLOUD.last ? ' · last sync ' + CLOUD.last.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
  return {
    off: 'Not connected: your data is saved on this laptop only.',
    signedout: 'Connected to Supabase. Sign in to start syncing.',
    on: `<span class="pos">●</span> Syncing as <b>${esc(CLOUD.user?.email)}</b>${t}`,
    error: `<span class="neg">●</span> ${esc(CLOUD.err || 'Sync error')}`,
  }[CLOUD.status] || '';
}
function cloudCard() {
  const c = cloudCfg();
  let body;
  if (CLOUD.status === 'on') {
    body = `<div class="row gap wrap"><button class="btn sm" data-act="cloud-now">Sync now</button><button class="btn ghost sm" data-act="cloud-out">Sign out</button></div>`;
  } else if (!c.url) {
    body = `<label class="lbl">Supabase project link</label><input id="cl-url" placeholder="https://xxxx.supabase.co">
      <label class="lbl">Public (anon) key</label><input id="cl-key" placeholder="eyJ… or sb_publishable_…">
      <button class="btn dark sm mt8" data-act="cloud-connect">Connect</button>`;
  } else {
    body = `<div class="two"><div><label class="lbl">Email</label><input id="cl-mail" type="email" autocomplete="email"></div>
      <div><label class="lbl">Password</label><input id="cl-pass" type="password" autocomplete="current-password"></div></div>
      <div class="row gap wrap mt8"><button class="btn dark sm" data-act="cloud-in">Sign in</button><button class="btn sm" data-act="cloud-up">Create account</button><button class="link sm" data-act="cloud-forgot">Forgot password?</button></div>
      <div id="cloudMsg" class="cloudmsg" hidden></div>`;
  }
  return `<section class="card">
    <div class="chead"><div class="ibox">${ic('cloud')}</div><h3>Online sync</h3></div>
    <p class="sm" id="cloudStat" style="margin-top:0">${cloudStatus()}</p>
    ${body}
  </section>`;
}
function cloudConnect() {
  const url = ($('#cl-url')?.value || '').trim().replace(/\/$/, ''), key = ($('#cl-key')?.value || '').trim();
  if (!/^https:\/\/.+/.test(url) || key.length < 20) return toast('Paste the project link and the public key');
  try { localStorage.setItem(CLOUD_KEY, JSON.stringify({ url, key })); } catch { /* ignore */ }
  CLOUD.status = 'off'; cloudInit();
}
// show a message that stays under the sign-in buttons (not only a short pop-up)
function cloudMsg(text, kind = 'info') {
  const el = $('#cloudMsg');
  if (el) { el.hidden = false; el.className = 'cloudmsg ' + kind; el.innerHTML = text; }
  else toast(text.replace(/<[^>]+>/g, ''));
}
async function cloudAuth(kind) {
  const email = ($('#cl-mail')?.value || '').trim(), password = $('#cl-pass')?.value || '';
  if (!email || password.length < 6) return cloudMsg('Enter your email and a password (6 characters or more).', 'bad');
  cloudMsg(kind === 'up' ? 'Creating your account…' : 'Signing in…');
  if (!CLOUD.client) await cloudInit();
  if (!CLOUD.client) return cloudMsg('Could not reach the online service. Check your internet and try again.', 'bad');
  let data, error;
  try { ({ data, error } = kind === 'up' ? await CLOUD.client.auth.signUp({ email, password }) : await CLOUD.client.auth.signInWithPassword({ email, password })); }
  catch { return cloudMsg('Could not reach the online service. Check your internet and try again.', 'bad'); }
  if (error) {
    const m = (error.message || '').toLowerCase();
    if (m.includes('invalid login')) return cloudMsg('Wrong email or password. If you never made an account, press <b>Create account</b>.', 'bad');
    if (m.includes('not confirmed')) return cloudMsg('Your email is not confirmed yet. Open the email from Supabase (check <b>Spam</b> too), click the link, then press <b>Sign in</b>.', 'bad');
    if (m.includes('rate limit')) return cloudMsg('Too many emails were sent. Wait about 1 hour, then try again. If you already have an account, just press <b>Sign in</b>.', 'bad');
    if (m.includes('already registered')) return cloudMsg('This email already has an account. Press <b>Sign in</b> with your password.', 'bad');
    return cloudMsg(esc(error.message), 'bad');
  }
  if (!data.session) {
    // Supabase answers the same way for a new account and for an email that already has one
    return cloudMsg(`<b>Almost done.</b> We sent an email to <b>${esc(email)}</b> — open it (check <b>Spam</b> too) and click the confirm link, then come back and press <b>Sign in</b>.<br>If you already made an account before, no new email comes: just press <b>Sign in</b> with your password.`, 'ok');
  }
  CLOUD.user = data.session.user; CLOUD.status = 'on';
  closeModal(); await cloudPull(); render(); toast('Online sync is on');
}
// email a link to set a new password
async function cloudForgot() {
  const email = ($('#cl-mail')?.value || '').trim();
  if (!email.includes('@') || !email.split('@')[1].includes('.')) return cloudMsg('Type your <b>email</b> in the Email box first, then press <b>Forgot password?</b>', 'bad');
  if (!CLOUD.client) await cloudInit();
  if (!CLOUD.client) return cloudMsg('Could not reach the online service. Check your internet and try again.', 'bad');
  cloudMsg('Sending…');
  const { error } = await CLOUD.client.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
  if (error) {
    if ((error.message || '').toLowerCase().includes('rate limit')) return cloudMsg('Too many emails were sent. Wait about 1 hour, then try again.', 'bad');
    return cloudMsg(esc(error.message), 'bad');
  }
  cloudMsg(`If <b>${esc(email)}</b> has an account, a <b>reset password</b> email is on its way (check <b>Spam</b> too). Open it <b>on this device</b> and click the link — this site opens and asks for your new password.`, 'ok');
}
function openNewPassword() {
  openModal('Set a new password', `<form data-form="newpass" autocomplete="off">
      <p class="muted" style="margin-top:0">Choose a new password for your account (6 characters or more). Use it on your phone and laptop.</p>
      <label class="lbl">New password</label><input name="p1" type="password" autocomplete="new-password" required minlength="6">
      <label class="lbl">Type it again</label><input name="p2" type="password" autocomplete="new-password" required minlength="6">
      <div class="formbtns"><button class="btn dark">Save new password</button></div>
    </form>`);
}
document.addEventListener('submit', async e => {
  const f = e.target;
  if (f.dataset.form !== 'newpass') return;
  e.preventDefault();
  const p1 = f.p1.value, p2 = f.p2.value;
  if (p1.length < 6) return toast('Use 6 characters or more');
  if (p1 !== p2) return toast('The two passwords are not the same');
  const { data, error } = await CLOUD.client.auth.updateUser({ password: p1 });
  if (error) return toast(error.message);
  CLOUD.user = data.user; CLOUD.status = 'on';
  closeModal(); await cloudPull(); render(); toast('New password saved — you are signed in ✓');
});

async function cloudSignOut() {
  try { await CLOUD.client.auth.signOut(); } catch { /* ignore */ }
  CLOUD.user = null; CLOUD.status = 'signedout'; render();
}

/* =========================================================
   START
   ========================================================= */
(function start() {
  const raw = readLocal();
  const upgrade = !raw || raw.v !== 2 || !raw.m3 || !raw.m4 || !raw.m5 || !raw.m6 || !raw.m7 || !raw.m8 || !raw.m9 || !raw.m10 || !raw.m11 || !raw.m12 || !raw.m13 || !raw.m14 || !raw.m15 || !raw.m16 || !raw.m17 || !raw.m18 || !raw.m19 || !raw.m20 || !raw.m21 || !raw.m22 || !raw.m23 || !raw.m24 || !raw.m25 || !raw.m26 || !raw.m27 || !raw.m28 || !raw.m29 || !raw.m30 || !raw.m31 || !raw.m32 || !raw.m33 || !raw.m34 || !raw.m35 || !raw.m36 || !raw.m37 || !raw.m38 || !raw.m39 || !raw.m40 || !raw.m41 || !raw.m42 || !raw.m43 || !raw.m44 || !raw.m45 || raw.reset !== RESET_ID;
  // keep a copy of the old data on this device, just in case
  if (raw && raw.reset !== RESET_ID) try { localStorage.setItem('moneysite.beforeReset', JSON.stringify(raw)); } catch { /* ignore */ }
  S = migrate(raw);
  if (!S) S = migrate(defaults());
  if (upgrade) writeLocal();   // keep updatedAt empty so the cloud copy (if any) wins on first sync
  render();
  cloudInit();
})();

// build 30-dec-jar-auto-move: when the December jar is full it moves to Neo by itself (the user, 30 Dec). This comment also makes the file a different size so the upload is fresh.
